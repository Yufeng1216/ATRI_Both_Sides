"""The loudspeaker (pygame's mixer) and the microphone's stream, opened and closed away from the window's thread: a Bluetooth
headset that is just changing sides can keep whoever opens it waiting for a long time, and she must not stand still then."""
import threading
import time

import pygame

PATIENCE = 4.0  # s the window's thread waits for a microphone


class Speaker:
    """open() asks for it and says whether it is there yet; close() gives it back. Neither waits."""

    def __init__(self):
        self.lock = threading.Lock()
        self.want = False
        self.there = False
        self.busy = False      # a thread is opening or closing it
        self.opened_at = 0.0   # when it was opened last
        self.asked_at = 0.0
        self.problem = ""

    def open(self):
        with self.lock:
            if not self.want:
                self.want, self.asked_at, self.problem = True, time.time(), ""
            ready = self.there and not self.busy
        if not ready:
            self._work()
        return ready

    def close(self):
        with self.lock:
            self.want = False
            idle = not self.there and not self.busy
        if not idle:
            self._work()

    def waiting(self):
        """Seconds one has been waiting for it, 0 when it is there."""
        return 0.0 if self.there or not self.want else time.time() - self.asked_at

    def _work(self):
        with self.lock:
            if self.busy or self.want == self.there or self.problem:
                return
            self.busy = True
        threading.Thread(target=self._change, daemon=True).start()

    def _change(self):
        while True:
            with self.lock:
                if self.want == self.there or self.problem:
                    self.busy = False
                    return
                want = self.want
            try:
                if want:
                    pygame.mixer.init()
                    self.opened_at = time.time()
                else:
                    pygame.mixer.quit()
                self.there = want
            except pygame.error as e:
                print(f"[audio] the speaker did not {'open' if want else 'close'}: {e}")
                self.problem = str(e)


def bounded(make, undo, seconds=PATIENCE):
    """make() in a thread of its own: its result, or its error, or TimeoutError after `seconds` (what comes later goes to undo)."""
    box, done, late = {}, threading.Event(), threading.Event()

    def run():
        try:
            box["is"] = make()
        except Exception as e:  # noqa: BLE001 - handed to whoever waits
            box["error"] = e
        done.set()
        if late.is_set() and "is" in box:
            undo(box["is"])

    threading.Thread(target=run, daemon=True).start()
    if not done.wait(seconds):
        late.set()
        if not done.is_set():
            raise TimeoutError("设备没有回应")
    if "error" in box:
        raise box["error"]
    return box["is"]


def shut(stream):
    """Stops and closes a microphone's stream; nobody waits for it."""
    def run():
        try:
            stream.stop()
            stream.close()
        except Exception:  # noqa: BLE001 - it is gone anyway
            pass

    threading.Thread(target=run, daemon=True).start()
