"""Her words are shown when they are heard: held back until the first clip of the reply begins. Shown at once when there is
no voice, and after a while in any case, so that a voice that fails never swallows them."""
from PyQt5.QtCore import QObject, QTimer

from voice import MURMUR

PATIENCE = 8000  # ms


class Subtitles(QObject):
    def __init__(self, voice):
        super().__init__()
        self.voice, self.show, self.heard = voice, None, False
        self.timer = QTimer(self)
        self.timer.setSingleShot(True)
        self.timer.timeout.connect(self.release)

    def anew(self):
        """Another reply, or none: what was held back is dropped."""
        self.timer.stop()
        self.show, self.heard = None, False

    def put(self, show):
        """show() puts the words up: now, or when her voice begins."""
        if self.heard or not (self.voice.enabled and self.voice.ready):
            show()
            return
        self.show = show
        if not self.timer.isActive():
            self.timer.start(PATIENCE)

    def began(self, path):
        if MURMUR not in path:  # a word while she is patted is not the reply
            self.release()

    def release(self):
        self.timer.stop()
        show, self.show, self.heard = self.show, None, True
        if show:
            show()
