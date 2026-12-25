"""Home: her small chibi head, on the desktop only while she is at home alone and you closed the window: the way back in.
Click it to call her back; drag it where you like; right-click for the rest."""
import numpy as np
from PyQt5.QtCore import QPoint, QPointF, Qt, pyqtSignal
from PyQt5.QtGui import QImage, QPainter, QPixmap, QRegion
from PyQt5.QtWidgets import QApplication, QMenu, QWidget

SIZE = 96
CRISP = 0.35  # how much of the edges lost in making it small is put back


def head(path):
    """Only what is drawn in the picture, without the clear edges round it."""
    image = QImage(path)
    if image.isNull() or not image.hasAlphaChannel():
        return QPixmap.fromImage(image)
    small = image.scaled(256, 256, Qt.IgnoreAspectRatio, Qt.SmoothTransformation)
    box = QRegion(QPixmap.fromImage(small).mask()).boundingRect()
    kx, ky = image.width() / 256, image.height() / 256
    return QPixmap.fromImage(image.copy(int(box.x() * kx), int(box.y() * ky), int(box.width() * kx), int(box.height() * ky)))


def small(picture, size):
    """The picture as large as it is shown and no larger, its edges drawn sharp again."""
    image = picture.toImage().scaled(size, size, Qt.KeepAspectRatio, Qt.SmoothTransformation).convertToFormat(QImage.Format_RGBA8888_Premultiplied)
    w, h, row = image.width(), image.height(), image.bytesPerLine()
    bits = image.constBits()
    bits.setsize(row * h)
    a = np.frombuffer(bits, np.uint8).reshape(h, row)[:, :w * 4].reshape(h, w, 4).astype(np.float32)
    p = np.pad(a, ((1, 1), (1, 1), (0, 0)), mode="edge")
    soft = (p[:-2, 1:-1] + p[2:, 1:-1] + p[1:-1, :-2] + p[1:-1, 2:] + 4 * a) / 8
    out = np.clip(a + (a - soft) * CRISP * 4, 0, 255)
    out[..., 3] = a[..., 3]
    out[..., :3] = np.minimum(out[..., :3], out[..., 3:])
    data = out.astype(np.uint8).tobytes()
    return QPixmap.fromImage(QImage(data, w, h, w * 4, QImage.Format_RGBA8888_Premultiplied).copy())


class HomeIcon(QWidget):
    clicked = pyqtSignal()

    def __init__(self, image, actions):
        """actions: [(label, callable)] for the right-click menu."""
        super().__init__(None, Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.setFixedSize(SIZE, SIZE)
        self.setCursor(Qt.PointingHandCursor)
        self.picture = head(image)
        self.shown = None  # (how large, the picture made that small)
        self.actions_ = actions
        self.pressed = None

    def put(self, center):
        area = (QApplication.screenAt(center) or QApplication.primaryScreen()).availableGeometry()
        x = min(max(center.x() - SIZE // 2, area.left()), area.right() - SIZE)
        y = min(max(center.y() - SIZE // 2, area.top()), area.bottom() - SIZE)
        self.move(x, y)

    def paintEvent(self, _):
        if self.picture.isNull():
            return
        r = self.devicePixelRatioF()
        side = round(SIZE * r)
        if self.shown is None or self.shown[0] != side:
            self.shown = side, small(self.picture, side)
        image = self.shown[1]
        image.setDevicePixelRatio(r)
        # on whole pixels, or all of it is blurred once more
        QPainter(self).drawPixmap(QPointF((side - image.width()) // 2 / r, (side - image.height()) // 2 / r), image)

    def mousePressEvent(self, e):
        if e.button() == Qt.LeftButton:
            self.pressed = (e.globalPos(), self.pos(), False)

    def mouseMoveEvent(self, e):
        if self.pressed:
            start, at, moved = self.pressed
            by = e.globalPos() - start
            if moved or by.manhattanLength() > 6:
                self.pressed = (start, at, True)
                self.move(at + QPoint(by.x(), by.y()))

    def mouseReleaseEvent(self, e):
        pressed, self.pressed = self.pressed, None
        if pressed and not pressed[2] and e.button() == Qt.LeftButton:
            self.clicked.emit()

    def contextMenuEvent(self, e):
        menu = QMenu(self)
        for label, run in self.actions_:
            menu.addAction(label, run)
        menu.exec_(e.globalPos())
