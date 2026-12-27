"""Lines to another program, without ever waiting for it. A pipe that nobody empties is full after a few thousand
characters, and whoever writes into it then stands still: if that is the window's own thread, she freezes, and nothing
can be clicked or closed any more. Here a thread of its own does the writing."""
import queue
import threading

MOST = 2000  # lines that may wait; a program that far behind is not coming back


class Pipe:
    def __init__(self, stream):
        self.stream, self.lines = stream, queue.Queue(MOST)
        threading.Thread(target=self._write, daemon=True).start()

    def send(self, line):
        """False: it is hopelessly behind."""
        try:
            self.lines.put_nowait(line)
            return True
        except queue.Full:
            return False

    def close(self):
        """What is waiting still goes out, then the stream is closed. Does not wait either."""
        try:
            self.lines.put_nowait(None)
        except queue.Full:
            threading.Thread(target=self._shut, daemon=True).start()

    def _shut(self):
        try:
            self.stream.close()
        except (OSError, ValueError):
            pass

    def _write(self):
        while True:
            line = self.lines.get()
            if line is None:
                break
            try:
                self.stream.write(line)
                self.stream.flush()
            except (OSError, ValueError):
                break  # it is ending
        self._shut()
