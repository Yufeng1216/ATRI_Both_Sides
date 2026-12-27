"""One icon of hers in the taskbar (app/taskbar.py): the window of another program is taken out of it and found again."""
import os
import subprocess
import sys
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))
import moved  # noqa: E402  before Qt
from PyQt5.QtCore import Qt  # noqa: E402

import browser  # noqa: E402
import taskbar  # noqa: E402

OTHER = r'''
import os, sys, time, win32api, win32gui
c = win32gui.WNDCLASS(); c.lpszClassName = "ATRITest"; c.lpfnWndProc = {}; c.hInstance = win32api.GetModuleHandle(None); win32gui.RegisterClass(c)
h = win32gui.CreateWindowEx(0, "ATRITest", "Home", 0x00CF0000, -3000, -3000, 200, 50, 0, 0, c.hInstance, None); win32gui.ShowWindow(h, 4); print(h, os.getpid(), flush=True)
end = time.time() + 20
while time.time() < end: win32gui.PumpWaitingMessages(); time.sleep(0.01)
'''


@unittest.skipUnless(sys.platform == "win32", "Windows only")
class Taskbar(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = moved.application()

    def test_joins_and_forgets(self):
        p = subprocess.Popen([sys.executable, "-c", OTHER], stdout=subprocess.PIPE, text=True)
        try:
            hwnd, pid = map(int, p.stdout.readline().split())
            b = browser.Browser(p)
            b.pid = pid  # the python.exe of a venv only starts the real one
            taskbar.join(b)
            end = time.time() + 6
            while not taskbar.found and time.time() < end:
                time.sleep(0.05)
            self.assertEqual(taskbar.found, [hwnd])
        finally:
            p.kill()
            p.stdout.close()
        end = time.time() + 5
        while taskbar.found and time.time() < end:
            time.sleep(0.05)
        self.assertFalse(taskbar.raise_home())

    def test_never_more_than_an_icon(self):
        b = taskbar.Button("ATRI")
        hits, shut = [], []
        b.clicked.connect(lambda: hits.append(1))
        b.closed.connect(lambda: shut.append(1))
        self.assertTrue(b.isMinimized() and not b.windowIcon().isNull())
        b.setWindowState(Qt.WindowNoState)
        for _ in range(20):
            self.app.processEvents()
            time.sleep(0.02)
        self.assertEqual((len(hits), b.isMinimized()), (1, True))
        b.close()
        self.assertEqual((len(shut), b.isVisible()), (1, True))
        b.hide()


if __name__ == "__main__":
    unittest.main()
