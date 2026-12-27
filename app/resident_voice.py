"""The residents' voices: what one of them says to you, spoken on this computer. With ATRI's engine, if it is there and knows them
(resident_gsv.py); else with Kokoro through sherpa-onnx ("voice" in home/residents/<id>.json); without either they are read, not heard.
The page plays it."""
import base64
import glob
import io
import os
import queue
import re
import threading
import wave
from concurrent.futures import ThreadPoolExecutor

import numpy as np

import resident_gsv

FOLDER = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "models", "voices")


def pieces(text, least=7):
    """In parts that can be spoken one after the other, so that the first is heard soon."""
    out = []
    for part in re.findall(r"[^。！？!?…；;，,、—]*[。！？!?…；;，,、—]*", re.sub(r"[（(<].*?[）)>]|[\"“”《》*~～]", "", text)):
        if out and (len(re.sub(r"\W", "", out[-1])) < least or not re.sub(r"\W", "", part)):
            out[-1] += part
        elif part:
            out.append(part)
    if len(out) > 1 and len(re.sub(r"\W", "", out[-1])) < 3:
        last = out.pop()
        out[-1] += last
    return [p for p in out if re.sub(r"\W", "", p)]


def packed(x, rate, text):
    """A sentence as a wav: no silence before it, a breath after it, everybody equally loud."""
    loud = np.flatnonzero(np.abs(x) > 0.01)
    if not len(loud):
        return b""
    x = x[max(0, loud[0] - 600):loud[-1] + int(rate * (0.28 if re.search(r"[。！？!?…]\W*$", text) else 0.12))]  # a breath, no long pause
    level = float(np.sqrt(np.mean(x[np.abs(x) > 0.02] ** 2))) if (np.abs(x) > 0.02).any() else 1.0
    x = np.clip(x * min(0.13 / level, 0.95 / float(np.abs(x).max())), -1, 1)
    out = io.BytesIO()
    with wave.open(out, "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(rate)
        f.writeframes((x * 32767).astype("<i2").tobytes())
    return out.getvalue()


class Voices:
    def __init__(self, tell):
        self.tell, self.on, self.threads = tell, True, 2  # tell(id=, n=, wav=, last=)
        self.n, self.jobs, self.tts, self.gsv, self.at_work = 0, queue.Queue(), None, None, None
        self.folder = next(iter(glob.glob(os.path.join(FOLDER, "*", "voices.bin"))), "")

    def ready(self):
        return bool(self.on and (self.folder or resident_gsv.Gsv.ready()))

    def warm(self, who=None):
        """Somebody is near: have it ready before the first word."""
        if self.ready() and not self.at_work:
            self.at_work = threading.Thread(target=self._work, daemon=True)
            self.at_work.start()
        if who and self.ready() and (self.gsv is None or (self.gsv and (who, "calm") not in self.gsv.clips)):
            self.jobs.put((0, who, "", {}))

    def say(self, who, text, voice):
        """Whatever was being said is over."""
        self.n += 1
        if self.ready() and text:
            self.warm()
            self.jobs.put((self.n, who, text, voice or {}))

    def hush(self):
        self.n += 1

    def _load(self):
        import sherpa_onnx
        d = os.path.dirname(self.folder)
        kokoro = sherpa_onnx.OfflineTtsKokoroModelConfig(
            model=glob.glob(os.path.join(d, "model*.onnx"))[0], voices=self.folder, tokens=os.path.join(d, "tokens.txt"), data_dir=os.path.join(d, "espeak-ng-data"),
            dict_dir=os.path.join(d, "dict"), lexicon=",".join(os.path.join(d, f"lexicon-{x}.txt") for x in ("us-en", "zh")))
        return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(
            model=sherpa_onnx.OfflineTtsModelConfig(kokoro=kokoro, num_threads=self.threads, provider="cpu"), rule_fsts=",".join(sorted(glob.glob(os.path.join(d, "*-zh.fst")))), max_num_sentences=1))

    def spoken(self, text, voice):
        a = self.tts.generate(text, sid=int(voice.get("sid", 3)), speed=float(voice.get("speed", 1)))
        return packed(np.asarray(a.samples, dtype=np.float32), a.sample_rate, text)

    def _part(self, n, part, voice, who="", mood=""):
        try:
            if n != self.n:
                return b""
            if not mood:
                return self.spoken(part, voice)
            x = self.gsv.speak(who, mood, part, lambda: n != self.n)
            return b"" if x is None else packed(x, resident_gsv.RATE, part)
        except Exception as e:  # noqa: BLE001
            print(f"[resident voice] {type(e).__name__}")
            return b""

    def _ready_for(self, who):
        """Which of the two speaks for somebody; loaded when first needed."""
        if self.gsv is not False and resident_gsv.Gsv.ready() and resident_gsv.Gsv.knows(who):
            try:
                if not self.gsv:
                    self.gsv = resident_gsv.Gsv().load()
                    self.gsv.speak(who, "calm", "你好。")  # to nobody: much of it is only loaded at the first word, and by whoever listens
                self.gsv.clip(who, "calm")
                return True
            except Exception as e:  # noqa: BLE001  then the other one speaks
                print(f"[resident voice] {type(e).__name__}")
                self.gsv = False
        if self.tts is None and self.folder:
            self.tts = self._load()
        return False

    def _work(self):
        pool = ThreadPoolExecutor(3)  # one part takes longer to make than to say, three at once do not
        one, near = ThreadPoolExecutor(1), None  # these come one after the other: the first is heard sooner so
        while True:
            try:
                n, who, text, voice = self.jobs.get(timeout=0.3 if near else None)
            except queue.Empty:
                mood = self.gsv and self.gsv.next_mood(near)
                if mood:
                    try:
                        one.submit(self.gsv.clip, near, mood).result()
                    except Exception as e:  # noqa: BLE001  they are calm then
                        print(f"[resident voice] {mood}: {type(e).__name__}")
                        near = None
                else:
                    near = None
                continue
            try:
                fine = self._ready_for(who)
                near = who if fine else None
                if not fine and voice.get("own"):  # no other voice would be theirs
                    continue
                if not text:  # somebody came near: their voice is ready now
                    continue
                if n != self.n:
                    continue
                if fine:
                    parts, mood = self.gsv.words(text)
                    ahead = [one.submit(self._part, n, p, voice, who, mood) for p in parts]
                elif self.tts:
                    parts = pieces(text)
                    ahead = [pool.submit(self._part, n, p, voice) for p in parts]
                else:
                    continue
            except Exception as e:  # noqa: BLE001  a damaged model must not stop the talk
                print(f"[resident voice] {type(e).__name__}")
                continue
            for i, wav in enumerate(a.result() for a in ahead):
                if n == self.n and wav:
                    self.tell(id=who, n=n, wav=base64.b64encode(wav).decode(), last=i == len(parts) - 1)
