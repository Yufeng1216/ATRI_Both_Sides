"""Background Genie-TTS worker: synthesizes sentences one by one as they stream in."""

import glob
import hashlib
import random
import shutil
import os
import queue
import re
import tempfile
import threading
import time
import traceback

from brain import has_speakable, strip_tags

AUDIO_DIR = os.path.join(tempfile.gettempdir(), "atri_tts")
CACHE_DIR = os.path.join("data", "voice_cache")

# Short lines played the moment she starts a web search, so there is no dead air.
# Synthesised once in the background and cached.
FILLERS = ["等一下哦，萝卜子去查查~", "让我看看哦~", "唔，我找找看……", "稍等一下下，马上就好~"]

# Tone per expression. GPT-SoVITS copies the mood of its single reference clip, so every
# sentence used to sound equally calm. Two things vary it now:
#  1. emotion_refs in config.yaml: a reference clip per mood (the real fix, needs clips);
#  2. a light change of speed/pitch (resampling: faster also means higher) and volume.
# expression: (mood group, rate, gain dB)
TONES = {
    "开心": ("happy", 1.06, 1.0), "大笑": ("happy", 1.08, 1.5), "期待": ("happy", 1.06, 1.0),
    "得意": ("happy", 1.04, 1.5), "坏笑": ("happy", 1.03, 0.5), "微笑": ("calm", 1.02, 0.0),
    "害羞": ("shy", 1.03, -2.0), "撒娇": ("shy", 1.05, -1.0), "心动": ("shy", 1.02, -2.0),
    "温柔": ("shy", 0.98, -1.5),
    "难过": ("sad", 0.93, -2.0), "委屈": ("sad", 0.95, -1.5), "失落": ("sad", 0.93, -2.5),
    "哭泣": ("sad", 0.92, -1.5), "困倦": ("sad", 0.92, -3.0),
    "生气": ("angry", 1.05, 2.5), "气鼓鼓": ("angry", 1.04, 1.5), "吃醋": ("angry", 1.02, 1.0),
    "嫌弃": ("angry", 0.98, 0.5),
    "惊讶": ("surprised", 1.08, 1.5), "震惊": ("surprised", 1.09, 2.0), "害怕": ("surprised", 1.06, -1.0),
    "紧张": ("surprised", 1.05, -0.5),
    "病娇": ("dark", 0.95, -1.0), "黑化": ("dark", 0.92, -1.5),
    "平静": ("calm", 1.0, 0.0), "思考": ("calm", 0.98, 0.0), "认真": ("calm", 0.99, 0.5),
    "疑惑": ("calm", 1.01, 0.0), "好奇": ("happy", 1.04, 0.5), "无语": ("calm", 0.96, -1.0),
}

# What the sentence itself sounds like, for when the model tags it calm (or not at all):
# checked in order, first match wins. Voice only; the face keeps the model's tag.
TEXT_MOODS = [
    (re.compile(r"哼|讨厌|笨蛋|坏蛋|不许"), "气鼓鼓"),
    (re.compile(r"呜|哭|呜呜|好难过|伤心"), "委屈"),
    (re.compile(r"[诶欸咦哇][？?！!]|？！|！？|\?!|!\?"), "惊讶"),
    (re.compile(r"(\w)、\1|才、|害羞|脸红"), "害羞"),
    (re.compile(r"好耶|嘿嘿|哈哈|太好了|耶[！!~]"), "开心"),
    (re.compile(r"嘛[~～]|啦[~～]|呀[~～]|♡"), "撒娇"),
    (re.compile(r"[！!]"), "期待"),
]


def voice_mood(text, expression):
    """The expression the voice should use: the model's tag unless it is a calm one and the
    words themselves are clearly emotional ("哼！", "呜……", "诶？！")."""
    if TONES.get(expression or "", ("calm",))[0] != "calm":
        return expression
    for pattern, mood in TEXT_MOODS:
        if pattern.search(text or ""):
            return mood
    return expression


# GPT-SoVITS copies its reference clip's speaking pace as well as its mood. Mood clips
# much faster than the main one (e.g. 5.6 characters a second against 3.7) made her
# rush, so those are slowed to the main clip's pace first, keeping their pitch.
PACE_TOLERANCE = 1.15


def speech_rate(audio_path, text):
    import soundfile as sf
    info = sf.info(audio_path)
    chars = len(re.findall(r"[一-鿿぀-ヿ]", text))
    return chars / max(0.1, info.frames / float(info.samplerate))


def wsola(x, rate, sr, frame_s=0.04, tol_s=0.012):
    """Time-stretch speech without changing its pitch (rate < 1 = slower)."""
    import numpy as np
    n = int(frame_s * sr)
    hop_out = n // 2
    hop_in = max(1, int(hop_out * rate))
    tol = int(tol_s * sr)
    win = np.hanning(n).astype(np.float32)
    out_len = int(len(x) / rate) + n
    y = np.zeros(out_len, dtype=np.float32)
    norm = np.zeros(out_len, dtype=np.float32)
    pos_in = pos_out = 0
    prev = None
    while pos_in + n + tol < len(x) and pos_out + n < out_len:
        if prev is None:
            best = pos_in
        else:  # the input frame that continues the last one most smoothly
            target = x[prev + hop_out: prev + hop_out + n]
            lo, hi = max(0, pos_in - tol), min(len(x) - n, pos_in + tol)
            best = lo + 2 * int(np.argmax([np.dot(target, x[k:k + n]) for k in range(lo, hi, 2)]))
        y[pos_out:pos_out + n] += x[best:best + n] * win
        norm[pos_out:pos_out + n] += win
        prev, pos_in, pos_out = best, pos_in + hop_in, pos_out + hop_out
    norm[norm < 1e-3] = 1.0
    return (y / norm)[:pos_out]


def paced_reference(audio_path, text, target_rate):
    """The clip itself, or a cached slowed copy if it is much faster than target_rate."""
    import soundfile as sf
    rate = speech_rate(audio_path, text)
    if rate <= target_rate * PACE_TOLERANCE:
        return audio_path
    stamp = f"{audio_path}|{os.path.getmtime(audio_path)}|{target_rate:.2f}"
    out = os.path.join(CACHE_DIR, f"ref_{hashlib.md5(stamp.encode('utf-8')).hexdigest()[:10]}.wav")
    if not os.path.isfile(out):
        data, sr = sf.read(audio_path, dtype="float32")
        if data.ndim > 1:
            data = data.mean(axis=1)
        os.makedirs(CACHE_DIR, exist_ok=True)
        sf.write(out, wsola(data, target_rate / rate, sr), sr)
        print(f"[voice] {os.path.basename(audio_path)}: {rate:.1f} -> {target_rate:.1f} chars/s")
    return out


def apply_tone(path, expression, strength=1.0):
    """Rewrite the clip at `path` with the expression's rate and gain (in place)."""
    _, rate, gain_db = TONES.get(expression or "", ("calm", 1.0, 0.0))
    apply_rate_gain(path, 1.0 + (rate - 1.0) * strength, gain_db * strength)


def apply_rate_gain(path, rate, gain_db):
    if abs(rate - 1.0) < 0.005 and abs(gain_db) < 0.1:
        return
    import numpy as np
    import soundfile as sf
    import soxr
    data, sr = sf.read(path, dtype="float32")
    if abs(rate - 1.0) >= 0.005:
        # Fewer samples played at the same rate: shorter and higher, like a tape sped up.
        data = soxr.resample(data, sr, sr / rate, quality="HQ")
    if abs(gain_db) >= 0.1:
        data = data * (10 ** (gain_db / 20))
        peak = float(np.max(np.abs(data))) if data.size else 0.0
        if peak > 0.98:
            data = data * (0.98 / peak)
    sf.write(path, data, sr, subtype="PCM_16")

_ALLOWED = re.compile(
    r"[^一-鿿぀-ヿA-Za-z0-9，。！？、；：,.!?…—\s]"
)


def clean_for_tts(text):
    """Strip avatar tags, stage directions, emoticons and symbols TTS would mangle."""
    text = strip_tags(text)
    text = re.sub(r"(https?://|www\.)\S+", "", text)  # never read web addresses aloud
    text = re.sub(r"[（(][^）)]*[）)]", "", text)  # (动作描写)
    text = re.sub(r"[~～]+", "", text)
    text = _ALLOWED.sub("", text)
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"([，。！？、；：,.!?…])[，。！？、；：,.!?…]+", r"\1", text)
    text = text.strip(" ，、；：,;:")
    return text if has_speakable(text) else ""


# Genie stops a sentence after 500 steps (~20 s of speech) and cuts it off, so long text
# is spoken in pieces of at most this many characters.
MAX_TTS_CHARS = 40


def split_for_tts(text, limit=MAX_TTS_CHARS):
    """Break text into pieces Genie can say whole: at sentence ends, then commas, then spaces."""
    pieces, rest = [], text.strip()
    while len(rest) > limit:
        window = rest[:limit]
        cut = max(window.rfind(c) for c in "。！？!?…；;")
        if cut < limit // 3:
            cut = max(window.rfind(c) for c in "，,、：: ")
        if cut < limit // 3:
            cut = limit - 1
        pieces.append(rest[:cut + 1].strip())
        rest = rest[cut + 1:].strip()
    if rest:
        pieces.append(rest)
    return [p for p in pieces if has_speakable(p)]


def expected_seconds(text):
    """Roughly how long she takes to say text (Chinese ~4.5 characters a second)."""
    cjk = len(re.findall(r"[一-鿿぀-ヿ]", text))
    words = len(re.findall(r"[A-Za-z]+", text))
    digits = len(re.findall(r"[0-9]", text))
    return 0.3 + cjk * 0.26 + words * 0.35 + digits * 0.22


def clip_seconds(path):
    import soundfile as sf
    info = sf.info(path)
    return info.frames / float(info.samplerate)


class Voice:
    def __init__(self, config, on_audio, on_status):
        """on_audio(gen_id, path, expression, actions) and on_status(msg) are called from the worker thread.

        path is "" for items that only carry avatar tags (or when voice is off); they still
        go through the queue so animations stay in order with the spoken sentences.
        """
        self.config = config
        self.on_audio = on_audio
        self.on_status = on_status
        self.queue = queue.Queue()
        self.ready = False
        self.enabled = bool(config.get("tts_enabled", True))
        self.current_gen = 0
        self.tone_strength = float(config.get("tone_strength", 1.0))
        self.emotion_refs = config.get("emotion_refs") or {}
        self.current_ref = None
        self.base_rate = None  # the main reference clip's pace, set once the engine loads
        key = f"{config.get('character_name')}|{config.get('ref_audio_path')}"
        self.cache_tag = hashlib.md5(key.encode("utf-8")).hexdigest()[:8]
        os.makedirs(AUDIO_DIR, exist_ok=True)
        for f in glob.glob(os.path.join(AUDIO_DIR, "*.wav")):
            try:
                os.remove(f)
            except OSError:
                pass
        threading.Thread(target=self._run, daemon=True).start()

    def say(self, gen_id, text, expression, actions):
        cleaned = clean_for_tts(text) if self.enabled else ""
        if not self.enabled:
            self.on_audio(gen_id, "", expression or "", list(actions))
            return
        pieces = split_for_tts(cleaned) if cleaned else [""]
        for i, piece in enumerate(pieces):  # the avatar acts on the first piece only
            self.queue.put((gen_id, piece, expression or "", list(actions) if i == 0 else []))

    def _use_reference(self, expression):
        """Switch to the reference clip for this expression's mood, if one is configured.
        Genie caches each clip's features, so switching back and forth is cheap.
        Returns True when a mood-specific clip is in use."""
        group = TONES.get(expression or "", ("calm",))[0]
        ref = self.emotion_refs.get(group) or {}
        audio = ref.get("audio") if isinstance(ref, dict) else None
        mood_clip = bool(audio and os.path.isfile(audio) and ref.get("text"))
        if mood_clip:
            if self.base_rate:
                audio = paced_reference(audio, ref["text"], self.base_rate)
            wanted = (audio, ref["text"])
        else:
            wanted = (self.config["ref_audio_path"], self.config["ref_prompt_text"])
        if wanted != self.current_ref:
            self._genie.set_reference_audio(self.config["character_name"], wanted[0], wanted[1],
                                            language="chinese")
            self.current_ref = wanted
        return mood_clip

    def _synthesize(self, text, path):
        """Say text into path. GPT-SoVITS sometimes runs on into the reference clip's words
        (much too long) or stops early (much too short): check the length and, since every
        take comes out a little different, record the same text once more and keep the
        take that fits better. The text itself is never changed: an added 。 made her
        speak faster and end every comma-split piece with a full stop."""
        expected = expected_seconds(text)

        def say(t, out):
            self._client.stop_event.clear()
            self._genie.tts(self.config["character_name"], t, play=False, split_sentence=False, save_path=out)
            return clip_seconds(out) if os.path.isfile(out) else 0.0

        def off(seconds):  # how wrong the length looks, 0 = fine
            if seconds <= 0:
                return 99.0
            ratio = seconds / expected
            return max(0.0, ratio - 2.2) + max(0.0, 0.45 - ratio) * 3

        first = say(text, path)
        if off(first) == 0 or expected < 1.0:
            return
        retry = path[:-4] + "_retry.wav"
        second = say(text, retry)
        print(f"[voice] retake '{text[:20]}': {first:.1f}s -> {second:.1f}s (expected ~{expected:.1f}s)")
        if off(second) < off(first):
            os.replace(retry, path)
        else:
            _remove(retry)

    def _filler_path(self, i):
        return os.path.join(CACHE_DIR, f"filler_{self.cache_tag}_{i}.wav")

    def filler(self, gen_id):
        """Play a cached 'let me look that up' line right away. Returns True if one played."""
        if not (self.enabled and self.ready):
            return False
        ready = [p for p in (self._filler_path(i) for i in range(len(FILLERS))) if os.path.isfile(p)]
        if not ready:
            return False
        path = os.path.join(AUDIO_DIR, f"tts_filler_{int(time.time() * 1000)}.wav")
        shutil.copyfile(random.choice(ready), path)  # playback deletes its file when done
        self.on_audio(gen_id, path, "", [])
        return True

    def _make_missing_filler(self):
        """Synthesise one missing filler clip. Called only when nothing else is queued."""
        for i, text in enumerate(FILLERS):
            path = self._filler_path(i)
            if os.path.isfile(path):
                continue
            os.makedirs(CACHE_DIR, exist_ok=True)
            tmp = path + ".tmp.wav"
            try:
                self._use_reference("")
                self._client.stop_event.clear()
                self._genie.tts(self.config["character_name"], text,
                                play=False, split_sentence=False, save_path=tmp)
                os.replace(tmp, path)
            except Exception:  # noqa: BLE001 - fillers are optional
                traceback.print_exc()
                _remove(tmp)
            return True
        return False

    def cancel_before(self, gen_id):
        """Drop queued sentences from requests older than gen_id."""
        self.current_gen = gen_id

    def _init_engine(self):
        import genie_tts as genie
        from genie_tts.Core.Inference import tts_client
        self._genie = genie
        self._client = tts_client
        name = self.config["character_name"]
        genie.load_character(name, self.config["onnx_model_dir"], language="chinese")
        try:
            self.base_rate = speech_rate(self.config["ref_audio_path"], self.config["ref_prompt_text"])
        except Exception as e:  # noqa: BLE001
            print(f"[voice] could not measure the reference pace: {e}")
        self._use_reference("")
        self.ready = True
        print("TTS model loaded.")

    def _run(self):
        if not self.enabled:
            return
        try:
            self._init_engine()
        except Exception as e:  # noqa: BLE001
            traceback.print_exc()
            self.on_status(f"[语音] 初始化失败，将只显示文字：{e}")
            self.enabled = False

        while True:
            try:
                gen_id, text, expression, actions = self.queue.get(timeout=2.0)
            except queue.Empty:
                if self.enabled and self.ready:
                    self._make_missing_filler()
                continue
            if gen_id < self.current_gen:
                continue
            if not self.enabled or not text:
                self.on_audio(gen_id, "", expression, actions)
                continue
            path = os.path.join(AUDIO_DIR, f"tts_{int(time.time() * 1000)}.wav")
            try:
                tone = voice_mood(text, expression)  # each sentence gets its own mood clip
                mood_clip = self._use_reference(tone)
                self._synthesize(text, path)
                # The mood clip carries the emotion; only loudness is adjusted on top.
                # (Speeding up for happy moods made her sound rushed.)
                strength = self.tone_strength * (0.7 if mood_clip else 1.0)
                if strength > 0 and os.path.isfile(path):
                    _, _, gain_db = TONES.get(tone or "", ("calm", 1.0, 0.0))
                    apply_rate_gain(path, 1.0, gain_db * strength)
            except Exception as e:  # noqa: BLE001
                traceback.print_exc()
                self.on_status(f"[语音] 生成失败：{e}")
                self.on_audio(gen_id, "", expression, actions)
                continue
            if gen_id < self.current_gen:
                _remove(path)
                continue
            if os.path.isfile(path) and os.path.getsize(path) > 0:
                self.on_audio(gen_id, path, expression, actions)
            else:
                self.on_audio(gen_id, "", expression, actions)


def _remove(path):
    try:
        os.remove(path)
    except OSError:
        pass
