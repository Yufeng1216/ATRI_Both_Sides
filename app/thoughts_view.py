"""她的心事 (右键 → 记忆): the things she means to bring up later, to look at and delete.

Deleting a memory (记忆 → 查看长期记忆) does not touch these: a thought noted from that
talk would still come up when its time comes. Here you can take it off the list.
The list itself is intentions.py's; features/thoughts.py brings each one up."""
from PyQt5.QtCore import Qt
from PyQt5.QtWidgets import (QAbstractItemView, QDialog, QHBoxLayout, QLabel, QListWidget,
                             QListWidgetItem, QMessageBox, QPushButton, QVBoxLayout)

from intentions import when_label


class ThoughtsDialog(QDialog):
    def __init__(self, intentions, enabled):
        super().__init__()
        self.intentions = intentions
        self.setWindowFlags(self.windowFlags() & ~Qt.WindowContextHelpButtonHint)
        self.setWindowTitle("她的心事")
        self.resize(420, 300)

        layout = QVBoxLayout(self)
        note = "到时间她会主动跟你提起；不想让她再提的，选中后删掉。"
        if not enabled:
            note += "\n（“记着心事主动提起”已关：现在不会记新的，也不会主动提。）"
        hint = QLabel(note)
        hint.setWordWrap(True)
        layout.addWidget(hint)

        self.list = QListWidget()
        self.list.setSelectionMode(QAbstractItemView.ExtendedSelection)
        self.list.setWordWrap(True)
        layout.addWidget(self.list)

        buttons = QHBoxLayout()
        self.delete_button = QPushButton("删除选中")
        self.delete_button.clicked.connect(self._delete_selected)
        self.clear_button = QPushButton("全部清空")
        self.clear_button.clicked.connect(self._clear)
        close = QPushButton("关闭")
        close.clicked.connect(self.accept)
        buttons.addWidget(self.delete_button)
        buttons.addWidget(self.clear_button)
        buttons.addStretch()
        buttons.addWidget(close)
        layout.addLayout(buttons)
        self._fill()

    def _fill(self):
        self.list.clear()
        items = self.shown = self.intentions.snapshot()  # row i shows items[i]
        for item in items:
            self.list.addItem(QListWidgetItem(f"{when_label(item['due'])}　{item['text']}"))
        if not items:
            empty = QListWidgetItem("她现在没有记着什么心事。")
            empty.setFlags(Qt.NoItemFlags)
            self.list.addItem(empty)
        self.delete_button.setEnabled(bool(items))
        self.clear_button.setEnabled(bool(items))

    def _delete_selected(self):
        chosen = [self.shown[self.list.row(row)] for row in self.list.selectedItems()]
        if chosen:
            self.intentions.remove(chosen)
            self._fill()

    def _clear(self):
        sure = QMessageBox.question(self, "全部清空", "把她记着的心事全部删掉吗？",
                                    QMessageBox.Yes | QMessageBox.No, QMessageBox.No)
        if sure == QMessageBox.Yes:
            self.intentions.remove(self.intentions.snapshot())
            self._fill()
