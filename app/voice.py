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

import genie_data
from brain import has_speakable, strip_tags

AUDIO_DIR = os.path.join(tempfile.gettempdir(), "atri_tts")
CACHE_DIR = os.path.join("data", "voice_cache")

# Short lines played the moment she starts a web search, so there is no dead air.
# Synthesised once in the background and cached.
FILLERS = ["等一下哦，萝卜子去查查~", "让我看看哦~", "唔，我找找看……", "稍等一下下，马上就好~"]

# Tone per expression. GPT-SoVITS copies the mood of its single reference clip, so every
# sentence used to sound equally calm. Two things vary it now:
#  1. emotion_refs in config.yaml: a reference clip per mood (the real fix, needs clips);
#  2. a light change of volume, and the slow moods are a little slower (pitch kept).
#     Fast moods are never sped up: it made her rush.
# expression: (mood group, rate, gain dB)
TONES = {
    "开心": ("happy", 1.0, 1.0), "大笑": ("happy", 1.0, 1.5), "期待": ("happy", 1.0, 1.0),
    "得意": ("happy", 1.0, 1.5), "坏笑": ("happy", 1.0, 0.5), "微笑": ("calm", 1.0, 0.0),
    "害羞": ("shy", 1.0, -2.0), "撒娇": ("shy", 1.0, -1.0), "心动": ("shy", 1.0, -2.0),
    "温柔": ("shy", 0.98, -1.5),
    "难过": ("sad", 0.93, -2.0), "委屈": ("sad", 0.95, -1.5), "失落": ("sad", 0.93, -2.5),
    "哭泣": ("sad", 0.92, -1.5), "困倦": ("sad", 0.92, -3.0),
    "生气": ("angry", 1.0, 2.5), "气鼓鼓": ("angry", 1.0, 1.5), "吃醋": ("angry", 1.0, 1.0),
    "嫌弃": ("angry", 0.98, 0.5),
    "惊讶": ("surprised", 1.0, 1.5), "震惊": ("surprised", 1.0, 2.0), "害怕": ("surprised", 1.0, -1.0),
    "紧张": ("surprised", 1.0, -0.5),
    "病娇": ("dark", 0.95, -1.0), "黑化": ("dark", 0.92, -1.5),
    "平静": ("calm", 1.0, 0.0), "思考": ("calm", 0.98, 0.0), "认真": ("calm", 0.99, 0.5),
    "疑惑": ("calm", 1.0, 0.0), "好奇": ("happy", 1.0, 0.5), "无语": ("calm", 0.96, -1.0),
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


# One expression per mood group, used to pick that group's reference clip.
GROUP_EXPRESSION = {"happy": "开心", "shy": "害羞", "sad": "难过", "angry": "生气",
                    "surprised": "惊讶", "dark": "病娇", "calm": "平静"}


class ToneSmoother:
    """Keeps one reply sounding like one person in one breath.

    Switching the reference clip changes the whole delivery, so within a reply it may
    change only once: from calm into the reply's first real emotion, and then it stays.
    Speed and loudness follow each sentence's mood, but only step a little at a time."""
    MAX_RATE_STEP = 0.025
    MAX_GAIN_STEP = 1.0

    def __init__(self):
        self.gen = None
        self.group = "calm"
        self.rate = self.gain = None

    def reference(self, gen, tone):
        """The mood group whose clip this sentence should use."""
        group = TONES.get(tone or "", ("calm",))[0]
        if gen != self.gen:
            self.gen, self.group, self.rate, self.gain = gen, group, None, None
        elif self.group == "calm" and group != "calm":
            self.group = group
        return self.group

    def values(self, tone, strength):
        """(rate, gain_db) for this sentence, moved only a step from the last one."""
        _, rate, gain = TONES.get(tone or "", ("calm", 1.0, 0.0))
        rate, gain = 1.0 + (rate - 1.0) * strength, gain * strength
        if self.rate is not None:
            rate = self.rate + max(-self.MAX_RATE_STEP, min(self.MAX_RATE_STEP, rate - self.rate))
            gain = self.gain + max(-self.MAX_GAIN_STEP, min(self.MAX_GAIN_STEP, gain - self.gain))
        self.rate, self.gain = rate, gain
        return rate, gain


# Reference clips are tidied before use (cached in data/voice_cache):
#  - unusually long pauses are shortened. The sad clip had 1.3 s silences, and the model
#    copied them: half its takes went quiet after a word or two. Ordinary pauses (the
#    main clip's 0.8 s ones) are her rhythm: cutting those made her talk faster overall.
#  - clips much faster than the main one are slowed, keeping their pitch. GPT-SoVITS
#    copies a clip's pace too, and the happy and angry clips (5.1 and 5.6 characters a
#    second against 3.7) made her rush. Slower clips are left alone.
MAX_PACE = 1.05
MAX_PAUSE = 1.0  # seconds; only unusually long pauses inside a clip are cut, down to KEPT_PAUSE
KEPT_PAUSE = 0.7


def speech_rate(audio_path, text):
    """Characters a second in a reference clip."""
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
        elif prev + hop_out + n > len(x):
            break
        else:  # the input frame that continues the last one most smoothly
            target = x[prev + hop_out: prev + hop_out + n]
            lo, hi = max(0, pos_in - tol), min(len(x) - n, pos_in + tol)
            best = lo + 2 * int(np.argmax([np.dot(target, x[k:k + n]) for k in range(lo, hi, 2)]))
        y[pos_out:pos_out + n] += x[best:best + n] * win
        norm[pos_out:pos_out + n] += win
        prev, pos_in, pos_out = best, pos_in + hop_in, pos_out + hop_out
    norm[norm < 1e-3] = 1.0
    return (y / norm)[:pos_out]


def shorten_pauses(x, sr):
    """Cut every pause longer than MAX_PAUSE inside the clip down to KEPT_PAUSE."""
    import numpy as np
    hop = int(0.02 * sr)
    rms = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2)) for i in range(0, len(x) - hop, hop)])
    if not rms.size:
        return x
    quiet = rms < max(0.01, float(rms.max()) * 0.05)
    keep = np.ones(len(x), dtype=bool)
    start = None
    for i, q in enumerate(list(quiet) + [False]):
        if q and start is None:
            start = i
        elif not q and start is not None:
            if start > 0 and i < len(quiet) and (i - start) * 0.02 > MAX_PAUSE:  # inner pauses only
                drop = int(((i - start) * 0.02 - KEPT_PAUSE) * sr)
                middle = (start + i) * hop // 2
                keep[middle - drop // 2: middle + drop - drop // 2] = False
            start = None
    return x[keep]


def prepared_reference(audio_path, text, base_rate):
    """The clip itself, or a cached tidied copy (pauses shortened, slowed if too fast)."""
    import soundfile as sf
    stamp = f"{audio_path}|{os.path.getmtime(audio_path)}|{base_rate:.2f}|{MAX_PACE}|{MAX_PAUSE}"
    out = os.path.join(CACHE_DIR, f"ref_{hashlib.md5(stamp.encode('utf-8')).hexdigest()[:10]}.wav")
    if os.path.isfile(out):
        return out
    data, sr = sf.read(audio_path, dtype="float32")
    if data.ndim > 1:
        data = data.mean(axis=1)
    tidy = shorten_pauses(data, sr)
    changed = len(tidy) < len(data) - int(0.05 * sr)
    chars = len(re.findall(r"[一-鿿぀-ヿ]", text))
    rate, limit = chars / (len(tidy) / sr), (base_rate or 0) * MAX_PACE
    if limit and rate > limit:
        tidy, changed = wsola(tidy, limit / rate, sr), True
    if not changed:
        return audio_path
    os.makedirs(CACHE_DIR, exist_ok=True)
    sf.write(out, tidy, sr)
    print(f"[voice] {os.path.basename(audio_path)}: {len(data) / sr:.1f}s -> {len(tidy) / sr:.1f}s, "
          f"{chars / (len(data) / sr):.1f} -> {chars / (len(tidy) / sr):.1f} chars/s")
    return out


# ---- checking each take by listening to it
# Interjections (啊 诶 嗯 哼 哦 …) are what the recogniser most often mishears, so they
# are left out of the comparison.
INTERJECTIONS = {"a", "ai", "ei", "e", "o", "ou", "en", "n", "ng", "heng", "hm", "m", "yo", "wa", "hai"}


def _pinyin(text):
    from pypinyin import lazy_pinyin
    text = re.sub(r"[^一-鿿A-Za-z0-9]", "", text.translate(TTS_RESPELL)).lower()
    return [p for p in lazy_pinyin(text) if p and p not in INTERJECTIONS]


def take_fit(target, heard):
    """(coverage, extra, syllables): how much of target was heard and how much more than
    it, compared by sound (pinyin) so homophones the recogniser picks still match."""
    import difflib
    a, b = _pinyin(target), _pinyin(heard)
    if not a:
        return 1.0, 0.0, 0
    matched = sum(m.size for m in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks())
    return matched / len(a), (len(b) - matched) / len(a), len(a)


def take_badness(target, heard):
    """0 when the take says the text and nothing else; grows with missing or extra words.
    One misheard syllable is forgiven; a sentence of only interjections always passes."""
    coverage, extra, n = take_fit(target, heard)
    if n == 0:
        return 0.0
    need = min(0.8, (n - 1) / n)
    allow = max(0.4, 2 / n)
    return max(0.0, need - coverage) * 2 + max(0.0, extra - allow)


def without_opening_pause(text):
    """'哼，才不理你呢' -> '哼才不理你呢': after a one- or two-character opener the model
    sometimes takes the pause for the end and stops. Used only as a last try."""
    return re.sub(r"^(\w{1,2})[，,？?！!…、]+", r"", text)


# Genie's tone-sandhi step crashes on 嗯 (a syllable with no vowel); 恩 sounds the same.
TTS_RESPELL = str.maketrans({"嗯": "恩"})


# Extra pace per mood group on top of speech_speed. The surprised clip is a short,
# stammering burst ("哎哎哎？我、我没说吗？！"), and lines made from it come out rushed.
MOOD_SPEED = {"surprised": 0.9}


def change_speed(path, speed):
    """Make the clip at `path` faster (speed > 1) or slower, keeping its pitch (in place)."""
    import soundfile as sf
    data, sr = sf.read(path, dtype="float32")
    if data.ndim > 1:
        data = data.mean(axis=1)
    sf.write(path, wsola(data, speed, sr), sr, subtype="PCM_16")


def apply_rate_gain(path, rate, gain_db):
    if abs(rate - 1.0) < 0.005 and abs(gain_db) < 0.1:
        return
    import numpy as np
    import soundfile as sf
    data, sr = sf.read(path, dtype="float32")
    if data.ndim > 1:
        data = data.mean(axis=1)
    if abs(rate - 1.0) >= 0.005:
        # Slower without sounding lower: resampling used to drop the pitch as well,
        # which made the slow moods sound like a darker voice.
        data = wsola(data, rate, sr)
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
    text = text.strip(" ，、；：,;:").translate(TTS_RESPELL)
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


# ---- English inside Chinese replies
# Genie's Chinese text front end silently drops every Latin letter ("我喜欢Python" was
# spoken as "我喜欢"). The model itself can say English, so mixed text is split into
# Chinese and English runs, each turned into phones by its own front end, and joined,
# as the official GPT-SoVITS does.
_ENGLISH_RUN = re.compile(r"([A-Za-z][A-Za-z'’-]*(?:\s+[A-Za-z][A-Za-z'’-]*)*)")


def _load_english_tagger():
    """nltk 3.8 looks for the old pickled tagger; Genie ships the new JSON one."""
    import json
    from genie_tts.G2P.English import EnglishG2P
    from nltk.tag.perceptron import PerceptronTagger
    folder = os.path.join(EnglishG2P.English_G2P_DIR, "taggers", "averaged_perceptron_tagger_eng")
    name = os.path.join(folder, "averaged_perceptron_tagger_eng.")
    tagger = PerceptronTagger(load=False)
    with open(name + "weights.json", encoding="utf-8") as f:
        tagger.model.weights = json.load(f)
    with open(name + "tagdict.json", encoding="utf-8") as f:
        tagger.tagdict = json.load(f)
    with open(name + "classes.json", encoding="utf-8") as f:
        tagger.classes = tagger.model.classes = set(json.load(f))
    EnglishG2P.pos_tag = lambda words, *a, **k: tagger.tag(words)


def enable_mixed_english():
    import numpy as np
    import genie_tts.GetPhonesAndBert as front
    from genie_tts.Core import Inference
    from genie_tts.Audio import ReferenceAudio
    _load_english_tagger()
    original = front.get_phones_and_bert

    def mixed(text, language="japanese"):
        if language.lower() != "chinese" or not re.search(r"[A-Za-z]", text):
            return original(text, language)
        seqs, berts = [], []
        for i, part in enumerate(_ENGLISH_RUN.split(text)):
            if not part.strip():
                continue
            if i % 2:  # an English run
                seq, bert = original(part.lower() if part.isupper() and len(part) > 4 else part, "english")
            elif re.search(r"[一-鿿0-9。，！？、；：,.!?…]", part):
                seq, bert = original(part, "chinese")
            else:
                continue
            if seq.size:
                seqs.append(seq[0])
                berts.append(bert)
        if not seqs:
            return original(text, language)
        return np.array([np.concatenate(seqs)], dtype=np.int64), np.concatenate(berts).astype(np.float32)

    Inference.get_phones_and_bert = mixed
    ReferenceAudio.get_phones_and_bert = mixed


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
        self.speed = float(config.get("speech_speed", 1.05))  # overall pace, pitch unchanged
        self.same_timbre = bool(config.get("same_timbre", True))  # moods lean towards the main clip's voice
        self.timbre_blend = min(1.0, max(0.0, float(config.get("timbre_blend", 0.5))))
        self.checker_ok = bool(config.get("tts_check", True))  # listen to each take (SenseVoice)
        self.quick = False  # on a call: check takes by length only (listening adds ~0.5 s a clip)
        self.emotion_refs = config.get("emotion_refs") or {}
        self.current_ref = None
        self.smoother = ToneSmoother()
        self.base_rate = None  # the main reference clip's pace, measured once the engine loads
        self.lines = []  # (text, expression): fixed lines to keep ready in the cache (see keep_ready)
        key = f"{config.get('character_name')}|{config.get('ref_audio_path')}"
        self.cache_tag = hashlib.md5(key.encode("utf-8")).hexdigest()[:8]
        os.makedirs(AUDIO_DIR, exist_ok=True)
        for f in glob.glob(os.path.join(AUDIO_DIR, "*.wav")):
            try:
                os.remove(f)
            except OSError:
                pass
        threading.Thread(target=self._run, daemon=True).start()

    def say(self, gen_id, text, expression, actions, keep=False):
        """Speak text. keep: a fixed line, played from data/voice_cache when it is there
        (at once, even before the voice model has loaded) and saved there otherwise."""
        cleaned = clean_for_tts(text) if self.enabled else ""
        if not self.enabled:
            self.on_audio(gen_id, "", expression or "", list(actions))
            return
        if keep and cleaned:
            cached = self._line_path(cleaned, expression)
            if os.path.isfile(cached):
                path = os.path.join(AUDIO_DIR, f"tts_line_{int(time.time() * 1000)}.wav")
                shutil.copyfile(cached, path)  # playback deletes its file when done
                self.on_audio(gen_id, path, expression or "", list(actions))
                return
            self.queue.put((gen_id, cleaned, expression or "", list(actions), cached))
            return
        pieces = split_for_tts(cleaned) if cleaned else [""]
        for i, piece in enumerate(pieces):  # the avatar acts on the first piece only
            self.queue.put((gen_id, piece, expression or "", list(actions) if i == 0 else [], None))

    def _line_path(self, cleaned, expression):
        key = f"{self.cache_tag}|{cleaned}|{expression or ''}"
        return os.path.join(CACHE_DIR, f"line_{hashlib.md5(key.encode('utf-8')).hexdigest()[:12]}.wav")

    def has_line(self, text, expression):
        cleaned = clean_for_tts(text)
        return self.enabled and bool(cleaned) and os.path.isfile(self._line_path(cleaned, expression))

    def keep_ready(self, lines):
        """Synthesise these (text, expression) lines into the cache while she is idle."""
        self.lines = list(lines)

    def _use_reference(self, expression):
        """Switch to the reference clip for this expression's mood, if one is configured.
        Genie caches each clip's features, so switching back and forth is cheap.
        Returns True when a mood-specific clip is in use."""
        group = TONES.get(expression or "", ("calm",))[0]
        ref = self.emotion_refs.get(group) or {}
        audio = ref.get("audio") if isinstance(ref, dict) else None
        mood_clip = bool(audio and os.path.isfile(audio) and ref.get("text"))
        if mood_clip:
            wanted = (audio, ref["text"])
        else:
            wanted = (self.config["ref_audio_path"], self.config["ref_prompt_text"])
        try:
            wanted = (prepared_reference(wanted[0], wanted[1], self.base_rate), wanted[1])
        except Exception as e:  # noqa: BLE001 - fall back to the clip as it is
            print(f"[voice] could not prepare {wanted[0]}: {e}")
        if wanted != self.current_ref:
            self._genie.set_reference_audio(self.config["character_name"], wanted[0], wanted[1],
                                            language="chinese")
            self.current_ref = wanted
        if mood_clip and self.same_timbre:
            self._borrow_main_timbre(wanted)
        return mood_clip

    def _borrow_main_timbre(self, wanted):
        """Keep the mood clip's delivery but the main clip's voice.

        The model works in two steps: the first copies how the reference clip speaks
        (rhythm, emotion), the second (the vocoder) copies what the voice sounds like.
        The mood clips come from different scenes, some muffled, some much higher, so
        each mood used to sound like a different microphone. The second step now always
        gets the main clip. Done on every switch: Genie may drop and reload cached clips."""
        try:
            from genie_tts.Audio.ReferenceAudio import ReferenceAudio
            main_path, main_text = self.config["ref_audio_path"], self.config["ref_prompt_text"]
            main_path = prepared_reference(main_path, main_text, self.base_rate)
            import numpy as np
            main = ReferenceAudio(main_path, main_text, "chinese")
            mood = ReferenceAudio(wanted[0], wanted[1], "chinese")
            own = getattr(mood, "own_audio_32k", None)
            if own is None:
                own = mood.own_audio_32k = mood.audio_32k
            # The vocoder averages its reference over time, so a clip made of both voices
            # gives a voice in between: `timbre_blend` of it is the main clip.
            blend = self.timbre_blend
            if blend >= 0.99:
                mood.audio_32k = main.audio_32k
            elif blend <= 0.01:
                mood.audio_32k = own
            else:
                need = int(own.shape[1] * blend / (1 - blend))
                reps = -(-need // main.audio_32k.shape[1])
                part = np.tile(main.audio_32k, (1, reps))[:, :need]
                mood.audio_32k = np.concatenate([part, own], axis=1)
        except Exception as e:  # noqa: BLE001 - fall back to the mood clip's own voice
            print(f"[voice] could not use the main clip's timbre: {e}")
            self.same_timbre = False

    MAX_TAKES = 3

    def _synthesize(self, text, path, gen_id=None):
        """Say text into path. GPT-SoVITS sometimes runs on into the reference clip's own
        words, or stops after a word or two. Each take is transcribed (SenseVoice, CPU) and
        compared with the text; a bad take is recorded again, keeping the best of up to
        MAX_TAKES. Without the recogniser the clip's length is checked instead."""
        best, best_bad = None, None
        for n in range(self.MAX_TAKES):
            out = path if n == 0 else f"{path[:-4]}_take{n}.wav"
            said = without_opening_pause(text) if n == self.MAX_TAKES - 1 else text
            self._client.stop_event.clear()
            self._genie.tts(self.config["character_name"], said, play=False, split_sentence=False, save_path=out)
            if gen_id is not None and gen_id < self.current_gen:
                break  # interrupted: no point checking or retrying
            bad, heard = self._judge(text, out)
            if n:
                print(f"[voice] take {n + 1} of '{text[:20]}': heard '{heard[:30]}' (badness {bad:.2f})")
            if best_bad is None or bad < best_bad:
                if best and best != path:
                    _remove(best)
                best, best_bad = out, bad
            elif out != path:
                _remove(out)
            if bad == 0:
                break
        if best and best != path:
            os.replace(best, path)

    def _judge(self, text, path):
        """(badness, what was heard) for one take; badness 0 = good."""
        if not os.path.isfile(path):
            return 99.0, ""
        if self.checker_ok and not self.quick:
            try:
                import soundfile as sf
                from ears import transcribe
                data, sr = sf.read(path, dtype="float32")
                if data.ndim > 1:
                    data = data.mean(axis=1)
                heard = transcribe(self.config, data, sr)
                return take_badness(text, heard), heard
            except Exception as e:  # noqa: BLE001 - no recogniser: fall back to length
                print(f"[voice] cannot check takes by listening ({e}); checking length only")
                self.checker_ok = False
        ratio = clip_seconds(path) / expected_seconds(text)
        return max(0.0, ratio - 2.2) + max(0.0, 0.45 - ratio) * 3, ""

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

    def _render(self, text, expression, path, gen_id=None):
        """Synthesise one piece into path, with her mood's tone and pace."""
        tone = voice_mood(text, expression)
        group = self.smoother.reference(gen_id, tone)
        mood_clip = self._use_reference(GROUP_EXPRESSION.get(group, ""))
        self._synthesize(text, path, gen_id)
        # A mood clip already carries most of the emotion: only a light touch on top.
        strength = self.tone_strength * (0.7 if mood_clip else 1.0)
        if strength > 0 and os.path.isfile(path):
            apply_rate_gain(path, *self.smoother.values(tone, strength))
        speed = self.speed * MOOD_SPEED.get(group, 1.0)
        if abs(speed - 1.0) >= 0.01 and os.path.isfile(path):
            change_speed(path, speed)

    def _make_missing_line(self):
        """Synthesise one missing keep_ready line. Called only when nothing else is queued."""
        for text, expression in self.lines:
            cleaned = clean_for_tts(text)
            cached = self._line_path(cleaned, expression)
            if not cleaned or os.path.isfile(cached):
                continue
            tmp = os.path.join(AUDIO_DIR, f"tts_keep_{int(time.time() * 1000)}.wav")
            try:
                self._render(cleaned, expression, tmp)
                if os.path.isfile(tmp) and os.path.getsize(tmp) > 0:
                    os.makedirs(CACHE_DIR, exist_ok=True)
                    shutil.copyfile(tmp, cached + ".tmp")  # Temp may be on another drive
                    os.replace(cached + ".tmp", cached)
            except Exception:  # noqa: BLE001 - cached lines are optional
                traceback.print_exc()
            finally:
                _remove(tmp)
            return True
        return False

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
        if not (genie_data.there() or os.environ.get("GENIE_DATA_DIR")):  # Genie would ask on a console nobody sees
            raise FileNotFoundError("缺少 GenieData，运行一次 setup.bat 就会下载")
        genie_data.words()
        import genie_tts as genie
        import voice_card
        import voice_memory
        import voice_steps
        from genie_tts.Core.Inference import tts_client
        voice_memory.ease()
        self._genie = genie
        self._client = tts_client
        voice_steps.quicken(tts_client)
        name = self.config["character_name"]
        genie.load_character(name, self.config["onnx_model_dir"], language="chinese")
        voice_card.hers(name, self.config["onnx_model_dir"])
        try:
            enable_mixed_english()
        except Exception as e:  # noqa: BLE001 - English words are then skipped, as before
            print(f"[voice] English words will be skipped: {e}")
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
                gen_id, text, expression, actions, keep = self.queue.get(timeout=2.0)
            except queue.Empty:
                if self.enabled and self.ready:
                    self._make_missing_line() or self._make_missing_filler()
                continue
            if gen_id < self.current_gen:
                continue
            if not self.enabled or not text:
                self.on_audio(gen_id, "", expression, actions)
                continue
            path = os.path.join(AUDIO_DIR, f"tts_{int(time.time() * 1000)}.wav")
            try:
                self._render(text, expression, path, gen_id)
            except Exception as e:  # noqa: BLE001
                traceback.print_exc()
                self.on_status(f"[语音] 生成失败：{e}")
                self.on_audio(gen_id, "", expression, actions)
                continue
            if keep and os.path.isfile(path) and os.path.getsize(path) > 0:
                os.makedirs(CACHE_DIR, exist_ok=True)
                shutil.copyfile(path, keep)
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
