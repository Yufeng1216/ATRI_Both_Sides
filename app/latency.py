"""How long she takes to answer on a call, step by step, so the slow part can be found.

One line per turn goes to data/latency_log.txt (times only, no words), counted from the
moment you stopped talking:

    21:14:03  heard 0.60  asr 0.95  first_word 1.60  first_sentence 1.85  voice 2.40  play 2.45  phone 2.80

heard: the pause that ends your sentence; asr: speech recognised; first_word: the model's
first text; first_sentence: first chunk ready for her voice; voice: its audio made;
play: started here (or sent to the phone); phone: the phone started playing it.
Each step is kept once per turn; a new turn starts a new line."""
import threading
import time

LOG_FILE = "data/latency_log.txt"
STEPS = ("heard", "asr", "first_word", "first_sentence", "voice", "play", "phone")


class Trace:
    def __init__(self, path=LOG_FILE):
        self.path = path
        self.lock = threading.Lock()
        self.t0 = None
        self.phone = False
        self.marks = {}

    def begin(self, spoke_until, heard_at, asr_done, phone=False):
        """A new turn: you stopped talking at spoke_until, the pause was taken as the end
        at heard_at and recognition finished at asr_done (all time.time())."""
        with self.lock:
            self._write()
            self.t0 = spoke_until
            self.phone = phone
            self.marks = {"heard": heard_at - spoke_until, "asr": asr_done - spoke_until}

    def mark(self, step):
        with self.lock:
            if self.t0 is not None and step not in self.marks:
                self.marks[step] = time.time() - self.t0
                if step in ("play", "phone") and self._finished():
                    self._write()

    def cancel(self):
        """The turn was interrupted or dropped: write what there is."""
        with self.lock:
            self._write()

    def _finished(self):
        # On the phone the line ends when the phone says it is playing.
        return "phone" in self.marks or not self.phone

    def line(self):
        parts = [f"{s} {self.marks[s]:.2f}" for s in STEPS if s in self.marks]
        return f"{time.strftime('%H:%M:%S')}  " + "  ".join(parts)

    def _write(self):
        if self.t0 is None:
            return
        text = self.line()
        self.t0, self.marks = None, {}
        print(f"[latency] {text}")
        try:
            with open(self.path, "a", encoding="utf-8") as f:
                f.write(text + "\n")
        except OSError:
            pass
