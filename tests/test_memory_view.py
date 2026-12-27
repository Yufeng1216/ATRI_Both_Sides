"""The window 她的记忆, offscreen, on a temp folder."""
import os
import sys
import tempfile
import time
import types
import unittest
from unittest import mock

os.environ["QT_QPA_PLATFORM"] = "offscreen"
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))

import moved  # noqa: E402  before Qt
from PyQt5.QtCore import Qt
from PyQt5.QtTest import QTest
from PyQt5.QtWidgets import QLineEdit, QMessageBox  # noqa: E402

from her_memory import HerMemory
from intentions import Intentions
from memory_view import MemoryView

app = moved.application()


class MemoryViewTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.mind = HerMemory(os.path.join(folder.name, "memory.md"))
        self.mind.save("- 喜欢：猫\n- 喜欢：狗\n- 住在：上海")
        for n, day in (("旧的事情", 9), ("新的事情", 1)):
            self.mind.lived(n, at=time.time() - day * 86400, feeling="开心")
        self.list = Intentions(os.path.join(folder.name, "intentions.json"))
        now = time.time()
        self.list.items = [{"due": now + 3600 * n, "text": f"问问第{n}件事", "made": now} for n in (1, 2, 3)]
        self.thoughts = types.SimpleNamespace(list=self.list, enabled=True)
        self.view = MemoryView(self.mind, self.thoughts)
        self.addCleanup(self.view.close)
        self.view.open()
        app.processEvents()

    @staticmethod
    def rows(page):
        return [page.list.item(i).text() for i in range(page.list.count())]

    def test_pages(self):
        self.assertEqual([self.view.pages.tabText(i) for i in range(3)], ["关于你", "经历", "约定和心事"])
        self.assertEqual(self.rows(self.view.about_you), ["住在：上海", "喜欢：猫", "喜欢：狗"])
        self.assertEqual(self.rows(self.view.lived), ["新的事情", "旧的事情"])
        self.assertEqual(len(self.rows(self.view.planned)), 3)
        self.assertTrue(self.view.about_you.clear_button.isHidden())
        self.assertTrue(self.view.lived.clear_button.isHidden())
        self.assertFalse(self.view.planned.clear_button.isHidden())

    def test_delete_several(self):
        for page, left in ((self.view.about_you, ["喜欢：狗"]), (self.view.lived, []), (self.view.planned, ["问问第3件事"])):
            self.assertFalse(page.delete_button.isEnabled())
            for i in (0, 1):
                page.list.item(i).setSelected(True)
            page.delete_button.click()
            self.assertEqual(self.rows(page), left)
        self.assertEqual([m["text"] for m in self.mind.known()], ["喜欢：狗"])
        self.assertEqual(self.mind.experiences(), [])
        self.assertEqual(len(self.list.snapshot()), 1)

    def test_delete_key(self):
        page = self.view.about_you
        page.list.setCurrentRow(0)
        QTest.keyClick(page.list, Qt.Key_Delete)
        self.assertEqual(self.rows(page), ["喜欢：猫", "喜欢：狗"])

    def test_double_click_edits(self):
        page = self.view.about_you
        at = page.list.visualItemRect(page.list.item(1)).center()
        QTest.mouseClick(page.list.viewport(), Qt.LeftButton, pos=at)
        QTest.mouseDClick(page.list.viewport(), Qt.LeftButton, pos=at)
        editor = page.list.viewport().findChild(QLineEdit)
        editor.setText("喜欢：鱼")
        QTest.keyClick(editor, Qt.Key_Return)
        QTest.qWait(50)
        self.assertEqual(sorted(self.rows(page)), ["住在：上海", "喜欢：狗", "喜欢：鱼"])
        self.assertIn("喜欢：鱼", self.mind.facts())

    def test_clear_thoughts(self):
        for answer, left in ((QMessageBox.No, 3), (QMessageBox.Yes, 0)):
            with mock.patch.object(QMessageBox, "question", return_value=answer):
                self.view.planned.clear_button.click()
            self.assertEqual(len(self.list.snapshot()), left)

    def test_shown_again(self):
        self.view.hide()
        self.mind.lived("刚刚发生的")
        self.thoughts.enabled = False
        self.view.open()
        self.assertEqual(self.rows(self.view.lived)[0], "刚刚发生的")
        self.assertFalse(self.view.planned.note.isHidden())


if __name__ == "__main__":
    unittest.main()
