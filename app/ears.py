"""Voice input: record from the microphone, stop on silence, recognize with SenseVoice
(sherpa-onnx, CPU only so the GPU stays free)."""
import glob
import os
import threading
import time

import numpy as np

import dictation
from speaker import bounded, shut

RATE = 16000
BLOCK = 1600  # 0.1 s
MAX_SECONDS = 20
SILENCE_TO_STOP = 1.3  # seconds of quiet after speech ends the recording
NO_SPEECH_TIMEOUT = 6.0  # give up if nothing was said at all


def _mics(sd):
    """(index, name) of each microphone, in the host API of the Windows default one."""
    api = sd.query_devices(kind="input")["hostapi"]
    return [(i, d["name"]) for i, d in enumerate(sd.query_devices())
            if d["hostapi"] == api and d["max_input_channels"] > 0
            and not any(w in d["name"] for w in ("声音映射器", "Sound Mapper"))]  # = the default


def mic_names(refresh=True):
    """Microphones to choose from (e.g. a Bluetooth headset's). refresh re-reads the
    list (PortAudio reads it once) but closes any open stream: only when none is open."""
    import sounddevice as sd
    if refresh:
        try:
            sd._terminate()
            sd._initialize()
        except Exception:  # noqa: BLE001
            pass
    names = []
    for _, name in _mics(sd):
        if name not in names:
            names.append(name)
    return names


def open_mic(config, **kw):
    """An InputStream on config["mic_device"] (part of its name), or on the Windows
    default mic when that one is not set, not connected, or will not open."""
    import sounddevice as sd
    want = (config.get("mic_device") or "").strip()
    if want:
        found = [i for i, name in _mics(sd) if want in name]
        if not found:
            mic_names()  # connected after start-up? (nothing is recording now)
            found = [i for i, name in _mics(sd) if want in name]
        for i in found[:1]:
            try:
                return sd.InputStream(device=i, **kw)
            except Exception as e:  # noqa: BLE001
                print(f"[mic] {want} did not open ({e}), using the default mic")
        if not found:
            print(f"[mic] {want} not found, using the default mic")
    return sd.InputStream(**kw)


def started(config, block, callback):
    """The microphone, listening."""
    stream = open_mic(config, samplerate=RATE, channels=1, dtype="float32", blocksize=block, callback=callback)
    stream.start()
    return stream


_shared = {"recognizer": None}
_load_lock = threading.Lock()
_decode_lock = threading.Lock()


def load_recognizer(config):
    """The SenseVoice recognizer, loaded once and shared by voice input and the TTS check."""
    with _load_lock:
        if _shared["recognizer"] is None:
            import sherpa_onnx
            model, tokens = _find_model(config.get("asr_model_dir", "models/asr"))
            if not (model and tokens):
                raise FileNotFoundError("找不到语音识别模型（models/asr 里需要 model.int8.onnx 和 tokens.txt）")
            _shared["recognizer"] = sherpa_onnx.OfflineRecognizer.from_sense_voice(
                model=model, tokens=tokens, num_threads=int(config.get("asr_threads", 4)),
                language=config.get("asr_language", "zh"), use_itn=True, provider="cpu")
        return _shared["recognizer"]


def transcribe(config, audio, rate=RATE):
    """Words in audio (float32 mono samples at `rate`)."""
    recognizer = load_recognizer(config)
    with _decode_lock:
        stream = recognizer.create_stream()
        stream.accept_waveform(rate, audio)
        recognizer.decode_stream(stream)
        return clean(stream.result.text)


def _find_model(directory):
    found = glob.glob(os.path.join(directory, "**", "model*.onnx"), recursive=True)
    found.sort(key=lambda p: ("int8" not in p, p))  # prefer the int8 model
    if not found:
        return None, None
    tokens = os.path.join(os.path.dirname(found[0]), "tokens.txt")
    return found[0], tokens if os.path.isfile(tokens) else None


class Ears:
    """start() begins listening; it stops by itself after a pause (or call stop()).
    Callbacks run in worker threads: on_level(0..1), on_state("listening"|"thinking"|"idle"),
    on_text(text) with "" when nothing was understood, on_error(message)."""

    def __init__(self, config, on_level, on_state, on_text, on_error):
        self.config = config
        self.on_level, self.on_state, self.on_text, self.on_error = on_level, on_state, on_text, on_error
        self.stream = None
        self.frames = []
        self.listening = False
        self.speech_started = 0.0
        self.last_voice = 0.0
        self.started = 0.0
        self.noise = 0.004
        self.stop_lock = threading.Lock()
        self.stop_requested = False
        self.loud_blocks = 0

    # ----- model -----
    def available(self):
        model, tokens = _find_model(self.config.get("asr_model_dir", "models/asr"))
        return bool(model and tokens)

    def loaded(self):
        return _shared["recognizer"] is not None

    def _load(self):
        return load_recognizer(self.config)

    def preload(self):
        threading.Thread(target=self._try_load, daemon=True).start()

    def _try_load(self):
        dictation.shared(self.config).preload()
        try:
            self._load()
        except Exception as e:  # noqa: BLE001
            print(f"ASR model not loaded: {e}")

    # ----- recording -----
    def start(self):
        if self.listening:
            return
        self.frames = []
        self.stop_requested = False
        self.speech_started = 0.0
        self.loud_blocks = 0
        self.started = self.last_voice = time.time()
        try:
            self.stream = bounded(lambda: started(self.config, BLOCK, self._callback), shut)
        except Exception as e:  # noqa: BLE001
            self.stream = None
            self.on_error(f"打不开麦克风：{e}")
            self.on_state("idle")
            return
        self.listening = True
        self.on_state("listening")

    def _callback(self, data, _frames, _time, _status):
        if not self.listening or self.stop_requested:
            return
        block = data[:, 0].copy()
        self.frames.append(block)
        rms = float(np.sqrt(np.mean(block * block)) + 1e-9)
        now = time.time()
        if not self.speech_started and now - self.started < 0.4:
            self.noise = max(0.002, 0.7 * self.noise + 0.3 * rms)  # learn the room's noise
        loud = rms > max(float(self.config.get("asr_threshold", 0.02)), self.noise * 4.0)
        if loud:
            self.last_voice = now
            self.loud_blocks += 1
            # Speech, not a click or a cough: loud for 0.3 s or more.
            if not self.speech_started and self.loud_blocks >= 3:
                self.speech_started = now
        elif not self.speech_started:
            self.loud_blocks = max(0, self.loud_blocks - 1)
        self.on_level(min(1.0, rms * 12))
        recognize = None
        if self.speech_started and now - self.last_voice > SILENCE_TO_STOP:
            recognize = True
        elif not self.speech_started and now - self.started > NO_SPEECH_TIMEOUT:
            recognize = False
        elif now - self.started > MAX_SECONDS:
            recognize = True
        if recognize is not None:
            self.stop_requested = True  # ask once; the stream keeps calling us until it stops
            threading.Thread(target=self.stop, args=(recognize,), daemon=True).start()

    def stop(self, recognize=True):
        with self.stop_lock:
            if not self.listening:
                return
            self.listening = False
        stream, self.stream = self.stream, None
        if stream is not None:
            shut(stream)
        audio = np.concatenate(self.frames) if self.frames else np.zeros(0, dtype=np.float32)
        self.frames = []
        if not recognize or not self.speech_started or len(audio) < RATE * 0.3:
            self.on_state("idle")
            self.on_text("")
            return
        self.on_state("thinking")
        threading.Thread(target=self._recognize, args=(audio,), daemon=True).start()

    def cancel(self):
        self.stop(recognize=False)

    def _recognize(self, audio):
        try:
            text = dictation.shared(self.config).fix(self.transcribe(audio))
        except Exception as e:  # noqa: BLE001
            self.on_error(f"语音识别失败：{e}")
            text = ""
        self.on_state("idle")
        self.on_text(text)

    def transcribe(self, audio, rate=RATE):
        return transcribe(self.config, audio, rate)


def clean(text):
    """SenseVoice may add tags like <|zh|><|NEUTRAL|>; keep only the words. Noise often
    comes back as a lone "。" or "嗯": anything without a real word counts as nothing."""
    import re
    text = re.sub(r"<\|[^|]*\|>", "", text or "").strip()
    words = re.sub(r"[嗯啊呃哦唔额噢喔哼]", "", text)
    if not re.search(r"[\u4e00-\u9fffA-Za-z0-9\u3040-\u30ff\uac00-\ud7af]", words):
        return ""
    return text
