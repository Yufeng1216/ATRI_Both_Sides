"""Home: the small round icon she leaves on the desktop while she is at home. Click it to
call her back; drag it where you like; right-click for the rest."""
from PyQt5.QtCore import QPoint, QRectF, Qt, pyqtSignal
from PyQt5.QtGui import QColor, QImage, QPainter, QPainterPath, QPen, QPixmap, QRegion
from PyQt5.QtWidgets import QApplication, QMenu, QWidget

SIZE = 76
FIT = 0.9  # how much of the circle her head takes


def head(path):
    """Only what is drawn in the picture, without the clear edges round it."""
    image = QImage(path)
    if image.isNull() or not image.hasAlphaChannel():
        return QPixmap.fromImage(image)
    small = image.scaled(256, 256, Qt.IgnoreAspectRatio, Qt.SmoothTransformation)
    box = QRegion(QPixmap.fromImage(small).mask()).boundingRect()
    kx, ky = image.width() / 256, image.height() / 256
    return QPixmap.fromImage(image.copy(int(box.x() * kx), int(box.y() * ky), int(box.width() * kx), int(box.height() * ky)))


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
        self.actions_ = actions
        self.pressed = None

    def show_at(self, center):
        area = (QApplication.screenAt(center) or QApplication.primaryScreen()).availableGeometry()
        x = min(max(center.x() - SIZE // 2, area.left()), area.right() - SIZE)
        y = min(max(center.y() - SIZE // 2, area.top()), area.bottom() - SIZE)
        self.move(x, y)
        self.show()

    def paintEvent(self, _):
        p = QPainter(self)
        p.setRenderHints(QPainter.Antialiasing | QPainter.SmoothPixmapTransform)
        circle = QRectF(3, 3, SIZE - 6, SIZE - 6)
        path = QPainterPath()
        path.addEllipse(circle)
        p.setClipPath(path)
        p.fillPath(path, QColor("#eef3f8"))
        if not self.picture.isNull():
            w, h = self.picture.width(), self.picture.height()
            k = circle.width() * FIT / max(w, h)
            p.drawPixmap(QRectF(circle.center().x() - w * k / 2, circle.center().y() - h * k / 2, w * k, h * k), self.picture, QRectF(0, 0, w, h))
        p.setClipping(False)
        p.setPen(QPen(QColor(255, 255, 255, 230), 2.5))
        p.drawEllipse(circle)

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
