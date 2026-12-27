"""If she ever stands still: where, and a way out. The window's thread says every second that it is alive. When it has not
for a while, what every thread was at is written to data/hang.log (faulthandler does it without Python's own lock, so it
works even then). And once 退出 is chosen the program ends in any case, whatever still hangs."""
import faulthandler
import os
import time

from PyQt5.QtCore import QObject, QTimer

STILL = 12   # s without a sign of life: written down
LAST = 75    # s after 退出 the program is ended by force (the memory has 30 of them, gui.py QUIT_WAIT)
MOST = 400_000  # characters of the log that are kept


class Heartbeat(QObject):
    def __init__(self, path=os.path.join("data", "hang.log"), still=STILL):
        super().__init__()
        self.still, self.quitting = still, False
        os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
        if os.path.exists(path) and os.path.getsize(path) > MOST:
            os.remove(path)
        self.log = open(path, "a", encoding="utf-8")
        self.seen = time.time()
        self.timer = QTimer(self)
        self.timer.timeout.connect(self.beat)
        self.timer.start(1000)
        self.beat()

    def beat(self):
        if self.quitting:
            return
        now, was = time.time(), self.seen
        self.seen = now
        if now - was > self.still:  # (or the computer was asleep)
            self.log.write(f"^ {time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(was))}: stood still for {now - was:.0f} s\n\n")
            self.log.flush()
        faulthandler.dump_traceback_later(self.still, file=self.log)

    def last(self, seconds=LAST):
        """退出: from now on there is an end to it."""
        self.quitting = True
        self.timer.stop()
        faulthandler.dump_traceback_later(seconds, exit=True, file=self.log)

    def over(self):
        faulthandler.cancel_dump_traceback_later()
