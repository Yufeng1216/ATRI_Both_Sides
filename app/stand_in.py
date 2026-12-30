"""Her window changes its size while she herself stays where she is (gui.py: AtriWidget.room).

Windows moves the window at once, but what is painted in it is still the old picture until the next one is there: for a moment she, and whoever is
with her, would leap aside. So a still picture of her stands in, in a window of its own right behind hers, while hers is empty and changes."""
import ctypes

from PyQt5.QtCore import Qt
from PyQt5.QtGui import QPainter
from PyQt5.QtWidgets import QWidget

KEEP = 0x0001 | 0x0002 | 0x0010   # SetWindowPos: neither size nor place, and do not make it the active one


def shown():
    """Waits until what has been painted is on the screen."""
    try:
        ctypes.windll.dwmapi.DwmFlush()
    except (AttributeError, OSError):
        pass


class StandIn(QWidget):
    def __init__(self):
        super().__init__()
        self.setWindowFlags(Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool | Qt.WindowDoesNotAcceptFocus | Qt.WindowTransparentForInput)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.picture = None

    def ready(self, her):
        """Some time before it is needed: Windows lets a window paint only once it has been up for a moment. Until then nothing is seen of it."""
        self.setGeometry(her.geometry())
        self.show()

    def paintEvent(self, e):
        if self.picture is not None:
            QPainter(self).drawImage(self.rect(), self.picture)

    def change(self, her, how):
        """how(): changes her window. her: the window, which paints nothing while `her.blank` is set."""
        self.picture = her.grabFramebuffer()   # as she is this very moment
        self.ready(her)
        try:
            ctypes.windll.user32.SetWindowPos(ctypes.c_void_p(int(self.winId())), ctypes.c_void_p(int(her.winId())), 0, 0, 0, 0, KEEP)  # right behind her: smoke and words stay in front
        except (AttributeError, OSError):
            pass
        self.repaint()
        shown()
        her.blank = True
        her.repaint()
        shown()
        how()
        her.blank = False
        her.repaint()
        shown()
        her.repaint()   # hers comes up a picture later than it is painted: only the second time is the first surely there
        shown()
        shown()
        self.picture = None
        self.repaint()  # empty again
