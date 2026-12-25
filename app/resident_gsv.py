"""The residents speak with the same engine as ATRI (GPT-SoVITS through Genie, CPU only), each in a voice of their own.

home/residents/voices/<id>.<mood>.flac are the clips a voice is made from: five or six seconds each, in six moods, designed by an AI
from a description (Qwen3-TTS VoiceDesign), nobody's real voice; said.json holds their words. The engine copies how a clip speaks;
what it sounds like it takes from the calm clip as well, so that somebody stays the same person in every mood.
The model is the untrained one, turned to ONNX into models/voices/residents-gsv (docs/ARCHITECTURE.md). Used by resident_voice.py."""
import json
import os
import re
import threading

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL = os.path.join(ROOT, "models", "voices", "residents-gsv")
CLIPS = os.path.join(ROOT, "home", "residents", "voices")
RATE = 32000
SAME = 0.55  # how much of the sound of a voice comes from the calm clip
TAKES = 2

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
        from genie_tts.Core.Inference import GENIE
        from genie_tts.ModelManager import GSVModelFile as F, load_session_with_fp16_conversion
        import voice
        try:
            voice.enable_mixed_english()
        except Exception as e:  # noqa: BLE001  English words are then left out
            print(f"[resident voice] English: {type(e).__name__}")

        def session(file, weights=None):
            o = ort.SessionOptions()
            o.intra_op_num_threads, o.inter_op_num_threads = self.threads, 1
            path = os.path.join(MODEL, file)
            if weights:
                return load_session_with_fp16_conversion(path, os.path.join(MODEL, weights), ["CPUExecutionProvider"], o)
            return ort.InferenceSession(path, o, providers=["CPUExecutionProvider"])

        class Engine(GENIE):
            def t2s_cpu(self, ref_seq, ref_bert, text_seq, text_bert, ssl_content, encoder, first_stage_decoder, stage_decoder):
                """As in Genie, only that what the model remembers from step to step is handed on instead of copied (a fifth faster)."""
                x, prompts = encoder.run(None, {"ref_seq": ref_seq, "text_seq": text_seq, "ref_bert": ref_bert, "text_bert": text_bert, "ssl_content": ssl_content})
                give = [ort.OrtValue.ortvalue_from_numpy(v) for v in (x, prompts)]
                state = first_stage_decoder.run_with_ort_values(None, dict(zip(("x", "prompts"), give)))
                names, wanted, i = [v.name for v in stage_decoder.get_inputs()], [v.name for v in stage_decoder.get_outputs()], 0
                for i in range(500):
                    if self.stop_event.is_set():
                        return None
                    y, emb, stop, *kept = stage_decoder.run_with_ort_values(wanted, dict(zip(names, state)))
                    state = [y, emb, *kept]
                    if stop.numpy():
                        break
                y = state[0].numpy().copy()
                y[0, -1] = 0
                return np.expand_dims(y[:, -i:], axis=0)
        self.engine = Engine()  # one of its own: what stops ATRI does not stop them
        self.parts = [session(F.T2S_ENCODER_FP32), session(F.T2S_FIRST_STAGE_DECODER_FP32, F.T2S_DECODER_WEIGHT_FP16),
                      session(F.T2S_STAGE_DECODER_FP32, F.T2S_DECODER_WEIGHT_FP16), session(F.VITS_FP32, F.VITS_WEIGHT_FP16),
                      session(F.PROMPT_ENCODER, F.PROMPT_ENCODER_WEIGHT_FP16)]
        with open(os.path.join(CLIPS, "said.json"), encoding="utf-8") as f:
            self.said = {mood: words.translate(voice.TTS_RESPELL) for mood, words in json.load(f).items()}
        return self

    def clip(self, who, mood):
        """The clip of somebody in a mood, ready to be copied. Kept here, not among ATRI's (hers are looked up in a cache of ten)."""
        mood = mood if os.path.isfile(os.path.join(CLIPS, f"{who}.{mood}.flac")) else "calm"
        with self.lock:
            if (who, mood) not in self.clips:
                from genie_tts.Audio.ReferenceAudio import ReferenceAudio
                path = os.path.join(CLIPS, f"{who}.{mood}.flac")
                kept = ReferenceAudio._prompt_cache
                kept.capacity += 1
                try:
                    a = ReferenceAudio(path, self.said[mood], "chinese")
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
            return self.clips[who, mood]

    def next_mood(self, who):
        """What of somebody's voice is not ready yet: done while nobody speaks."""
        return next((m for m in self.said if (who, m) not in self.clips), None)

    def words(self, text):
        """What can be spoken of a line, sentence by sentence, and the mood of the whole."""
        import voice
        said = voice.clean_for_tts(text)
        return [p for s in sentences(said) for p in voice.split_for_tts(s)], feel(text)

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
    import genie_tts
    os.makedirs(MODEL, exist_ok=True)
    genie_tts.convert_to_onnx(*sys.argv[1:3], MODEL)
