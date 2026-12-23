"""Voice chat (语音聊天): the microphone stays open, like a call. Each time you finish
a sentence it is recognised and sent; starting to talk while she speaks cuts her off.

Her voice comes out of the speakers and back into the microphone, so a loud microphone
is not enough to mean "you are talking". The controller tells the call what she is
playing (play()); from that clip's loudness and the measured speaker-to-mic gain the
call knows how much of what it hears is just her, and only counts what is clearly more.
On headphones there is no echo to be careful about: the bar then follows the room's own
noise, so a soft voice cuts in too, as long as it sounds like a voice (no keys, no clicks).

On a phone call (phone.py) the phone is the microphone: start(remote=True) opens no
device here, and the phone's audio arrives through feed()."""
import os
import threading
import time
from collections import deque

import numpy as np

from ears import RATE, open_mic, transcribe

BLOCK = RATE // 20            # 50 ms
PRE_ROLL = 0.8                # seconds kept from before speech was confirmed (slower over her voice)
SILENCE_TO_SEND = 0.6         # a pause this long ends what you were saying
MAX_UTTERANCE = 20.0
START_BLOCKS_QUIET = 4        # 0.2 s of voice to count as talking while she is quiet ...
START_BLOCKS_OVER_HER = 7     # ... and 0.35 s while she is talking (stricter: echo)
START_BLOCKS_HEADPHONES = 5   # ... or 0.25 s when none of her comes back into the microphone
HEADPHONES = 0.02             # echo gain below which she is heard on headphones only
QUIET_FLOOR = 0.003           # on headphones a voice this soft counts, if it is one (_voiced)
PLAYBACK_LATENCY = 0.12       # speaker -> microphone delay, roughly
ECHO_WINDOW = 60              # blocks (3 s of her talking) the echo gain is estimated from
LOG_FILE = "data/call_log.txt"  # levels only (no audio, no words), to tune the detector


def _voiced(block):
    """Does it hum like a voice (70-400 Hz, regular), not click or hiss?"""
    x = block - block.mean()
    power = float(np.dot(x, x))
    if power <= 0:
        return False
    spectrum = np.fft.rfft(x, 2 * len(x))
    like = np.fft.irfft(spectrum * np.conj(spectrum))[:len(x)]
    lags = np.arange(RATE // 400, RATE // 70)
    return float((like[lags] / (1 - lags / len(x))).max()) > 0.5 * power


class Call:
    """start() opens the microphone; hang_up() closes it. Callbacks run in worker threads:
    on_level(0..1), on_speech() as soon as you start talking (to interrupt her),
    on_text(text) for each finished sentence ("" if nothing was understood), on_error(msg)."""

    def __init__(self, config, on_level, on_speech, on_text, on_error):
        self.config = config
        self.on_level, self.on_speech, self.on_text, self.on_error = on_level, on_speech, on_text, on_error
        self.stream = None
        self.active = False
        self.remote = False     # the phone is the microphone
        self.pending = np.zeros(0, dtype=np.float32)
        self.lock = threading.Lock()
        self._reset()
        # what she is playing: loudness per block, and when it started
        self.play_env = None
        self.play_started = 0.0
        self.echo_gain = 0.3   # mic level / her clip's level, learned while she talks
        self.ratios = deque(maxlen=ECHO_WINDOW)
        self.noise = 0.004
        self.room = 0.004       # the same without a lower limit, for headphones
        self.log = None
        self.stats = []
        self.timing = None

    def _reset(self):
        self.ring = []          # recent blocks, for the pre-roll
        self.frames = []        # the sentence being said
        self.loud_blocks = 0
        self.talking = False
        self.last_voice = 0.0
        self.talk_started = 0.0

    # ----- control -----
    def start(self, remote=False):
        if self.active:
            return True
        self._reset()
        self.remote = remote
        self.pending = np.zeros(0, dtype=np.float32)
        if remote:
            self.active = True
            self._open_log()
            return True
        try:
            self.stream = open_mic(self.config, samplerate=RATE, channels=1, dtype="float32",
                                   blocksize=BLOCK, callback=self._callback)
            self.stream.start()
        except Exception as e:  # noqa: BLE001
            self.stream = None
            self.on_error(f"打不开麦克风：{e}")
            return False
        self.active = True
        self._open_log()
        return True

    def _open_log(self):
        try:
            os.makedirs(os.path.dirname(LOG_FILE), exist_ok=True)
            self.log = open(LOG_FILE, "w", encoding="utf-8")
            self.log.write("t  mic_max  her  threshold  echo_gain  noise  loud_blocks  talking\n")
        except OSError:
            self.log = None

    def hang_up(self):
        self.active = False
        self.remote = False
        stream, self.stream = self.stream, None
        if stream is not None:
            try:
                stream.stop()
                stream.close()
            except Exception:  # noqa: BLE001
                pass
        self._reset()
        log, self.log = self.log, None
        if log:
            log.close()

    def pause(self):
        """Forget anything half-heard (the phone went away, or came back)."""
        self.pending = np.zeros(0, dtype=np.float32)
        self._reset()

    def play(self, path):
        """She starts playing `path` now (None: she stopped)."""
        if not path:
            self.play_env = None
            return
        try:
            import soundfile as sf
            data, sr = sf.read(path, dtype="float32")
            if data.ndim > 1:
                data = data.mean(axis=1)
            hop = max(1, sr // 20)
            n = len(data) // hop
            env = np.sqrt(np.mean(data[:n * hop].reshape(n, hop) ** 2, axis=1)) if n else np.zeros(1)
            self.play_env, self.play_started = env.astype(np.float32), time.time()
        except Exception as e:  # noqa: BLE001 - without it, echo is judged by loudness alone
            print(f"[call] could not read {path}: {e}")
            self.play_env = None

    # ----- listening -----
    def _her_level(self, now):
        """How loud her voice is right now (max over a small window, for timing slack)."""
        env = self.play_env
        if env is None:
            return 0.0
        i = int((now - self.play_started - PLAYBACK_LATENCY) * 20)
        if i < -2 or i > len(env) + 4:
            return 0.0
        lo, hi = max(0, i - 2), min(len(env), i + 3)
        return float(env[lo:hi].max()) if hi > lo else 0.0

    def feed(self, samples):
        """Audio from the phone: float32 mono at RATE, any length."""
        if not (self.active and self.remote):
            return
        self.pending = np.concatenate([self.pending, np.asarray(samples, dtype=np.float32)])
        while len(self.pending) >= BLOCK:
            block, self.pending = self.pending[:BLOCK], self.pending[BLOCK:]
            self._block(block)

    def _callback(self, data, _frames, _time, _status):
        if self.active:
            self._block(data[:, 0].copy())

    def _block(self, block):
        now = time.time()
        rms = float(np.sqrt(np.mean(block * block)) + 1e-9)
        her = self._her_level(now)
        threshold = usual = max(float(self.config.get("asr_threshold", 0.02)), self.noise * 4.0)
        headphones = len(self.ratios) >= 6 and self.echo_gain < HEADPHONES
        if headphones:
            threshold = min(usual, max(QUIET_FLOOR, self.room * 6.0))
        if her > 0.01:
            if not self.talking:
                # The echo is what is left when you are silent, so a low percentile of the
                # recent ratios: your own voice must not count as echo, or the bar keeps
                # rising above it and you can never cut in (headphones: ratio ~ 0).
                self.ratios.append(min(rms / her, 3.0))
                if len(self.ratios) >= 6:
                    self.echo_gain = float(np.percentile(self.ratios, 20))
            # Anything up to ~2.5x the expected echo is still her.
            threshold = max(threshold, 2.5 * self.echo_gain * her + (self.room if headphones else self.noise) * 2)
        elif not self.talking and rms < threshold:
            self.noise = max(0.002, 0.95 * self.noise + 0.05 * rms)  # the room, when nobody talks
        if not self.talking and rms < usual:  # a noise that stays (a fan) becomes the room, a word does not
            self.room += (rms - self.room) * (0.1 if rms < self.room else 0.01)
        loud = rms > threshold and (rms > usual or self.talking or _voiced(block))
        self.on_level(min(1.0, rms * 12))
        self._log(now, rms, her, threshold)

        if not self.talking:
            self.ring = (self.ring + [block])[-int(PRE_ROLL * 20):]
            self.loud_blocks = self.loud_blocks + 1 if loud else max(0, self.loud_blocks - 1)
            need = (START_BLOCKS_QUIET if her <= 0.01 else
                    START_BLOCKS_HEADPHONES if headphones else START_BLOCKS_OVER_HER)
            if self.loud_blocks >= need:
                self.talking, self.talk_started, self.last_voice = True, now, now
                self.frames = list(self.ring)
                self.ring = []
                threading.Thread(target=self.on_speech, daemon=True).start()
            return

        self.frames.append(block)
        if loud:
            self.last_voice = now
        if now - self.last_voice > SILENCE_TO_SEND or now - self.talk_started > MAX_UTTERANCE:
            audio = np.concatenate(self.frames)
            spoke_until = self.last_voice
            self._reset()
            threading.Thread(target=self._recognize, args=(audio, spoke_until, now), daemon=True).start()

    def _log(self, now, rms, her, threshold):
        """Once a second: the loudest block and the bar it had to beat."""
        if not self.log:
            return
        self.stats.append((rms, her, threshold))
        if len(self.stats) < 20:
            return
        i = max(range(len(self.stats)), key=lambda k: self.stats[k][0])
        rms, her, threshold = self.stats[i]
        self.stats = []
        try:
            self.log.write(f"{time.strftime('%H:%M:%S')}  {rms:.4f}  {her:.4f}  {threshold:.4f}  "
                           f"{self.echo_gain:.3f}  {self.noise:.4f}  {self.loud_blocks}  {int(self.talking)}\n")
            self.log.flush()
        except (OSError, ValueError):
            self.log = None

    def _recognize(self, audio, spoke_until, heard_at):
        try:
            text = transcribe(self.config, audio, RATE)
        except Exception as e:  # noqa: BLE001
            self.on_error(f"语音识别失败：{e}")
            text = ""
        # for latency.py: you stopped talking, the pause ended it, it was recognised
        self.timing = (spoke_until, heard_at, time.time())
        self.on_text(text)
