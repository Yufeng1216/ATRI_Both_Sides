"""她的记忆 (右键 → 记忆): what she knows about you, what she has lived through, what she means to bring up.

关于你 and 经历 are her_memory.py's, 约定和心事 is intentions.py's (features/thoughts.py brings each one up).
What you delete here never comes back; a double-click on 关于你 puts a line right."""
import html
import time

from PyQt5.QtCore import QRectF, QSize, Qt, QTimer
from PyQt5.QtGui import QPalette, QTextDocument
from PyQt5.QtWidgets import (QAbstractItemView, QHBoxLayout, QLabel, QListWidget, QListWidgetItem, QMessageBox, QPushButton,
                             QStyle, QStyledItemDelegate, QStyleOptionViewItem, QTabWidget, QVBoxLayout, QWidget)

from intentions import when_label

SMALL = Qt.UserRole + 1  # (above, below) the sentence, in small
MARGIN = 5


class Lines(QStyledItemDelegate):
    """A sentence, wrapped, with something small above and below it."""

    def _document(self, option, index, color, dim):
        above, below = index.data(SMALL)
        size = option.font.pointSizeF()
        small = f'<span style="font-size:{size - 1.5:.1f}pt; color:{dim}">%s</span>'
        parts = [small % html.escape(above) if above else "", html.escape(index.data()), small % html.escape(below) if below else ""]
        doc = QTextDocument()
        doc.setDocumentMargin(MARGIN)
        doc.setDefaultFont(option.font)
        doc.setHtml(f'<div style="color:{color}">{"<br>".join(filter(None, parts))}</div>')
        doc.setTextWidth(self.parent().viewport().width())
        return doc

    def sizeHint(self, option, index):
        return QSize(0, int(self._document(option, index, "#000", "#000").size().height()) + 1)

    def paint(self, painter, option, index):
        option = QStyleOptionViewItem(option)
        self.initStyleOption(option, index)
        option.text = ""
        option.widget.style().drawControl(QStyle.CE_ItemViewItem, option, painter, option.widget)
        chosen = option.state & QStyle.State_Selected
        color = option.palette.color(QPalette.HighlightedText if chosen else QPalette.Text).name()
        painter.save()
        painter.translate(option.rect.topLeft())
        self._document(option, index, color, color if chosen else "#888").drawContents(
            painter, QRectF(0, 0, option.rect.width(), option.rect.height()))
        painter.restore()


class Page(QWidget):
    """One list. entries() gives (what it is, sentence, small above, small below)."""

    def __init__(self, entries, delete, edit=None, clear=""):
        super().__init__()
        self.entries, self.delete, self.edit, self.clear = entries, delete, edit, clear
        self.shown = []  # row i shows shown[i]
        self.list = QListWidget()
        self.list.setSelectionMode(QAbstractItemView.ExtendedSelection)
        self.list.setEditTriggers(QAbstractItemView.DoubleClicked if edit else QAbstractItemView.NoEditTriggers)
        self.list.setHorizontalScrollBarPolicy(Qt.ScrollBarAlwaysOff)
        self.list.setVerticalScrollMode(QAbstractItemView.ScrollPerPixel)
        self.list.setResizeMode(QListWidget.Adjust)
        self.list.setItemDelegate(Lines(self.list))
        self.list.itemSelectionChanged.connect(self._buttons)
        self.list.itemChanged.connect(self._edited)
        self.note = QLabel()
        self.note.hide()
        self.delete_button = QPushButton("删除")
        self.delete_button.clicked.connect(self.delete_selected)
        self.clear_button = QPushButton("全部清空")
        self.clear_button.clicked.connect(self._clear)
        self.clear_button.setVisible(bool(clear))
        buttons = QHBoxLayout()
        buttons.addWidget(self.delete_button)
        buttons.addWidget(self.clear_button)
        buttons.addStretch()
        layout = QVBoxLayout(self)
        layout.setContentsMargins(6, 6, 6, 6)
        layout.addWidget(self.note)
        layout.addWidget(self.list)
        layout.addLayout(buttons)

    def fill(self):
        self.list.blockSignals(True)
        at = self.list.verticalScrollBar().value()
        self.list.clear()
        self.shown = []
        for what, text, above, below in self.entries():
            item = QListWidgetItem(text)
            item.setData(SMALL, (above, below))
            if self.edit:
                item.setFlags(item.flags() | Qt.ItemIsEditable)
            self.shown.append(what)
            self.list.addItem(item)
        self.list.doItemsLayout()
        self.list.verticalScrollBar().setValue(at)
        self.list.blockSignals(False)
        self._buttons()

    def _buttons(self):
        self.delete_button.setEnabled(bool(self.list.selectedItems()))
        self.clear_button.setEnabled(bool(self.shown))

    def delete_selected(self):
        chosen = [self.shown[self.list.row(item)] for item in self.list.selectedItems()]
        if chosen:
            self.delete(chosen)
            self.fill()

    def _edited(self, item):
        self.edit(self.shown[self.list.row(item)], item.text())
        QTimer.singleShot(0, self.fill)  # not while the line's editor is still closing

    def _clear(self):
        if QMessageBox.question(self, "全部清空", self.clear, QMessageBox.Yes | QMessageBox.No, QMessageBox.No) == QMessageBox.Yes:
            self.delete(list(self.shown))
            self.fill()


class MemoryView(QWidget):
    """The window. Closing it just hides it."""

    def __init__(self, mind, thoughts):
        super().__init__()
        self.thoughts = thoughts
        self.setWindowFlags(Qt.Tool | Qt.WindowStaysOnTopHint)
        self.setWindowTitle("她的记忆")
        self.resize(420, 440)
        self.about_you = Page(lambda: [(m["id"], m["text"], "", "") for m in mind.known()], mind.forget, edit=mind.edit)
        self.lived = Page(lambda: [(m["id"], m["text"], time.strftime("%Y-%m-%d", time.localtime(m["at"])), m["feeling"])
                                   for m in mind.experiences()], mind.forget)
        self.planned = Page(lambda: [(i, i["text"], when_label(i["due"]), "") for i in thoughts.list.snapshot()],
                            thoughts.list.remove, clear="把她记着的心事全部删掉吗？")
        self.planned.note.setText("“记着心事主动提起”已关")
        self.pages = QTabWidget()
        self.pages.setDocumentMode(True)
        for page, name in ((self.about_you, "关于你"), (self.lived, "经历"), (self.planned, "约定和心事")):
            self.pages.addTab(page, name)
        layout = QVBoxLayout(self)
        layout.setContentsMargins(6, 6, 6, 6)
        layout.addWidget(self.pages)

    def open(self):
        self.show()
        self.raise_()
        self.activateWindow()

    def showEvent(self, e):
        super().showEvent(e)
        self.planned.note.setVisible(not self.thoughts.enabled)
        for page in (self.about_you, self.lived, self.planned):
            page.fill()

    def keyPressEvent(self, e):
        if e.key() == Qt.Key_Escape:
            self.hide()
        elif e.key() == Qt.Key_Delete:
            self.pages.currentWidget().delete_selected()
        else:
            super().keyPressEvent(e)
