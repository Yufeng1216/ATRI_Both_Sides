"""The residents speak with the same engine as ATRI (GPT-SoVITS through Genie; the last step on the graphics card, voice_card.py), each in a voice of their own.

home/residents/voices/<id>.<mood>.flac are the clips a voice is made from: five or six seconds each, in six moods, designed by an AI
from a description (Qwen3-TTS VoiceDesign), nobody's real voice; said.json holds their words. The engine copies how a clip speaks;
what it sounds like it takes from the calm clip as well, so that somebody stays the same person in every mood.
The model is the untrained one, turned to ONNX into models/voices/residents-gsv (docs/ARCHITECTURE.md). Used by resident_voice.py."""
import hashlib
import json
import os
import re
import threading
from types import SimpleNamespace

import numpy as np

import genie_data

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL = os.path.join(ROOT, "models", "voices", "residents-gsv")
CLIPS = os.path.join(ROOT, "home", "residents", "voices")
RATE = 32000
SAME = 0.55  # how much of the sound of a voice comes from the calm clip
TAKES = 2
KEPT = ("phonemes_seq", "text_bert", "ssl_content", "audio_32k", "global_emb", "global_emb_advanced")  # what the engine takes from a clip

# what a reply feels like, by its own words; the first that fits
FEELS = [
    ("sad", r"难过|孤单|想哭|唉|可惜|舍不得|对不起|怪我|想妈妈|不在了"),
    ("soft", r"没关系|慢慢来|别急|别担心|不要紧|辛苦|早点(睡|休息)|小心(点|些)|歇一?会|注意身体|陪你"),
    ("shy", r"那个……|其实我……|(\w)、\1|不好意思|别笑我|有点(紧张|害羞)|才没有"),
    ("lively", r"[？?][！!]|[！!][？?]|哎[？?！!]|诶|等一下|真的假的|不会吧|快(来|看|走)|冲|超"),
    ("happy", r"哈哈|嘿嘿|太好了|好耶|真的吗|开心|喜欢|谢谢|耶|[！!]"),
]


def feel(text):
    return next((mood for mood, words in FEELS if re.search(words, text)), "calm")


def sentences(text, least=5):
    """Whole sentences, for the tune of one goes to its end; a very short one goes with the next."""
    out = []
    for part in re.findall(r"[^。！？!?…；;\n]*[。！？!?…；;\n]*", text):
        if out and len(re.sub(r"\W", "", out[-1])) < least:
            out[-1] += part
        elif part.strip():
            out.append(part)
    if len(out) > 1 and len(re.sub(r"\W", "", out[-1])) < 4:
        last = out.pop()
        out[-1] += last
    return out


def begin(parts, least=5, long=12):
    """The first sentence up to its comma, if it is a long one: so the voice begins sooner."""
    first = parts[0] if parts else ""
    if len(re.sub(r"\W", "", first)) > long:
        for comma in re.finditer(r"[，,、—]+", first):
            if len(re.sub(r"\W", "", first[:comma.end()])) >= least and len(re.sub(r"\W", "", first[comma.end():])) >= least:
                return [first[:comma.end()], first[comma.end():], *parts[1:]]
    return parts


class Gsv:
    def __init__(self, threads=7):
        self.threads, self.clips, self.lock, self.ears = threads, {}, threading.RLock(), threading.Lock()
        self.judge = True

    @staticmethod
    def ready():
        return os.path.isfile(os.path.join(MODEL, "t2s_stage_decoder_fp32.onnx"))

    @staticmethod
    def knows(who):
        return os.path.isfile(os.path.join(CLIPS, f"{who}.calm.flac"))

    def load(self):
        import onnxruntime as ort
        genie_data.words()
        from genie_tts.Core.Inference import GENIE
        from genie_tts.ModelManager import GSVModelFile as F
        import voice
        import voice_card
        import voice_memory
        import voice_steps
        voice_memory.ease()
        try:
            voice.enable_mixed_english()
        except Exception as e:  # noqa: BLE001  English words are then left out
            print(f"[resident voice] English: {type(e).__name__}")

        def session(file, weights=None, providers=voice_card.CPU):
            o = ort.SessionOptions()
            o.intra_op_num_threads, o.inter_op_num_threads = self.threads, 1
            path = os.path.join(MODEL, file)
            if weights:
                return voice_memory.load(path, os.path.join(MODEL, weights), providers, o)
            return ort.InferenceSession(path, o, providers=providers)

        self.engine = GENIE()  # one of its own: what stops ATRI does not stop them
        voice_steps.quicken(self.engine)
        self.parts = [session(F.T2S_ENCODER_FP32), session(F.T2S_FIRST_STAGE_DECODER_FP32, F.T2S_DECODER_WEIGHT_FP16),
                      session(F.T2S_STAGE_DECODER_FP32, F.T2S_DECODER_WEIGHT_FP16), voice_card.Sound(lambda p: session(F.VITS_FP32, F.VITS_WEIGHT_FP16, p)),
                      session(F.PROMPT_ENCODER, F.PROMPT_ENCODER_WEIGHT_FP16)]
        with open(os.path.join(CLIPS, "said.json"), encoding="utf-8") as f:
            self.said = {mood: words.translate(voice.TTS_RESPELL) for mood, words in json.load(f).items()}
        return self

    def clip(self, who, mood):
        """The clip of somebody in a mood, ready to be copied. Kept here, not among ATRI's (hers are looked up in a cache of ten)."""
        mood = mood if os.path.isfile(os.path.join(CLIPS, f"{who}.{mood}.flac")) else "calm"
        with self.lock:
            if (who, mood) not in self.clips and self._kept(who, mood):
                self.clips[who, mood] = self._kept(who, mood)
            if (who, mood) not in self.clips:
                from genie_tts.Audio.ReferenceAudio import ReferenceAudio
                path = os.path.join(CLIPS, f"{who}.{mood}.flac")
                kept = ReferenceAudio._prompt_cache
                kept.capacity += 1
                try:
                    words, language = self.told(who, mood)
                    a = ReferenceAudio(path, words, language)
                finally:
                    if path in kept:
                        del kept[path]
                    kept.capacity -= 1
                a.sound = (a.audio_32k, a.audio_16k)
                if mood != "calm":
                    both = []
                    for main, own in zip(self.clip(who, "calm").sound, a.sound):
                        need = int(own.shape[1] * SAME / (1 - SAME))
                        both.append(np.concatenate([np.tile(main, (1, -(-need // main.shape[1])))[:, :need], own], axis=1))
                    a.audio_32k, a.audio_16k = both
                a.update_global_emb(self.parts[4])
                self.clips[who, mood] = a
                self._keep(who, mood, a)
            return self.clips[who, mood]

    def _file(self, who, mood):
        """Where a clip made ready lies: another name as soon as anything it is made from changes."""
        h = hashlib.sha1(repr((self.told(who, mood), SAME, os.path.getsize(os.path.join(MODEL, "prompt_encoder_fp16.bin")))).encode())
        for m in (mood, "calm"):
            with open(os.path.join(CLIPS, f"{who}.{m}.flac"), "rb") as f:
                h.update(f.read())
        return os.path.join(MODEL, "ready", f"{who}.{mood}.{h.hexdigest()[:12]}.npz")

    def _keep(self, who, mood, a):
        """Seconds of work, the same every time: kept on this computer."""
        try:
            path = self._file(who, mood)
            os.makedirs(os.path.dirname(path), exist_ok=True)
            for old in os.listdir(os.path.dirname(path)):
                if old.startswith(f"{who}.{mood}."):
                    os.remove(os.path.join(os.path.dirname(path), old))
            part = path[:-4] + ".part.npz"
            np.savez(part, sound_32k=a.sound[0], sound_16k=a.sound[1], **{k: getattr(a, k) for k in KEPT if getattr(a, k, None) is not None})
            os.replace(part, path)
        except OSError as e:
            print(f"[resident voice] not kept: {type(e).__name__}")

    def _kept(self, who, mood):
        try:
            with np.load(self._file(who, mood), allow_pickle=False) as f:
                a = SimpleNamespace(**{k: f[k] if k in f.files else None for k in KEPT}, sound=(f["sound_32k"], f["sound_16k"]))
            a.update_global_emb = lambda **_: None
            return a
        except (OSError, ValueError, KeyError):
            return None

    def told(self, who, mood):
        """(what a clip says, in which language): said.json, or <who>.said.json for a voice that was not made for this."""
        try:
            with open(os.path.join(CLIPS, f"{who}.said.json"), encoding="utf-8") as f:
                own = json.load(f)
            return own[mood], own.get("language", "chinese")
        except (OSError, ValueError, KeyError):
            return self.said[mood], "chinese"

    def next_mood(self, who):
        """What of somebody's voice is not ready yet: done while nobody speaks."""
        return next((m for m in self.said if (who, m) not in self.clips), None)

    def words(self, text):
        """What can be spoken of a line, sentence by sentence, and the mood of the whole."""
        import voice
        said = voice.clean_for_tts(text)
        return begin([p for s in sentences(said) for p in voice.split_for_tts(s)]), feel(text)

    def speak(self, who, mood, text, stop=lambda: False):
        best = None
        for _ in range(TAKES):
            wav = self.engine.tts(text, self.clip(who, mood), *self.parts, language="chinese")
            if wav is None or stop():
                return None
            wav = np.asarray(wav, dtype=np.float32).reshape(-1)
            bad = self._bad(text, wav)
            if best is None or bad < best[0]:
                best = (bad, wav)
            if not bad:
                break
        return best[1]

    def _bad(self, text, wav):
        """The engine now and then swallows words or runs on: whether that is what was to be said (SenseVoice listens)."""
        import voice
        if self.judge:
            try:
                from ears import transcribe
                with self.ears:
                    return voice.take_badness(text, transcribe({}, wav, RATE))
            except Exception as e:  # noqa: BLE001  nobody to listen: by its length then
                print(f"[resident voice] cannot listen: {type(e).__name__}")
                self.judge = False
        long = len(wav) / RATE / voice.expected_seconds(text)
        return max(0.0, long - 2.2) + max(0.0, 0.45 - long) * 3


if __name__ == "__main__":  # once: python app/resident_gsv.py s1v3.ckpt s2Gv2ProPlus.pth (both from huggingface.co/lj1995/GPT-SoVITS)
    import sys
    import convert_voice
    args = [*sys.argv[1:3], MODEL]
    wrong = convert_voice.problem(args)
    if wrong:
        sys.exit(wrong)
    convert_voice.convert(*args)
