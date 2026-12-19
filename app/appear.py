"""She shows up only once she is ready: at start-up her window waits off screen (Live2D
loads and draws there all the same) until the heavy loading is done — the voice model,
the chat model's warm-up, her Live2D model — and her frames have come on time for a
moment; then she steps into her place. So the loading stutter is never seen.

The host says what "ready" means (ready()) and what to do once she is seen (shown()),
e.g. ask the start-up question or greet."""
import time

from PyQt5.QtCore import QObject, QPoint, QTimer

OFF_SCREEN = QPoint(-20000, -20000)


class Appear(QObject):
    def __init__(self, pet, place, ready, shown=None, least=1.0, most=60.0, calm=1.5, late=0.035):
        """pet: her window (already shown); place(): puts her where she belongs;
        ready(): whether the loading is over; shown(): called once she can be seen.
        least/most: seconds she waits at the least / at the most;
        calm: seconds of frames on time (none later than `late`) before she appears."""
        super().__init__()
        self.pet, self.place, self.ready, self.shown = pet, place, ready, shown
        self.least, self.most, self.calm, self.late = least, most, calm, late
        self.done = False
        self.start = self.last = time.time()
        self.calm_since = None
        pet.move(OFF_SCREEN)
        self.timer = QTimer(self)
        self.timer.timeout.connect(self._tick)
        self.timer.start(16)

    def _tick(self):
        now = time.time()
        gap, self.last = now - self.last, now
        if gap > self.late or not self.ready():  # a late frame (she would stutter), or still loading
            self.calm_since = None
        elif self.calm_since is None:
            self.calm_since = now
        waited = now - self.start
        if waited >= self.most or (waited >= self.least and self.calm_since and now - self.calm_since >= self.calm):
            self.reveal()

    def reveal(self):
        if self.done:
            return
        self.done = True
        self.timer.stop()
        print(f"[appear] she appears after {time.time() - self.start:.1f}s")
        self.place()
        if self.shown:
            self.shown()
