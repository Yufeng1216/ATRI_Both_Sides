"""The browser's note about the Esc key is hidden, what one can click is not (app/quiet_window.py)."""
import os
import subprocess
import sys
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))
import browser  # noqa: E402
import quiet_window  # noqa: E402

# another program with three windows: a big one, a note like the browser's, and one that asks something
OTHER = r'''
import os, sys, time, win32api, win32gui
print(os.getpid(), flush=True)
c = win32gui.WNDCLASS(); c.lpszClassName = "Chrome_WidgetWin_1"; c.lpfnWndProc = {}; c.hInstance = win32api.GetModuleHandle(None); win32gui.RegisterClass(c)
make = lambda looks, style, title, owner: win32gui.CreateWindowEx(looks, "Chrome_WidgetWin_1", title, style, -3000, -3000, 200, 50, owner, 0, c.hInstance, None)
big = make(0, 0x00CF0000, "Home", 0); note = make(0x082000A8, 0x80000000, "", big); asks = make(0x88, 0x80000000, "", big)
sys.stdin.readline()
for h in (big, note, asks): win32gui.ShowWindow(h, 4)
end = time.time() + 1.5
while time.time() < end: win32gui.PumpWaitingMessages(); time.sleep(0.01)
print(*[int(win32gui.IsWindowVisible(h)) for h in (big, note, asks)], flush=True)
'''


class Quiet(unittest.TestCase):
    def test_only_the_note(self):
        looks = 0x082000A8  # as Edge makes it
        self.assertTrue(quiet_window.is_note("Chrome_WidgetWin_1", 0, -0x6A000000, looks, 5))
        self.assertFalse(quiet_window.is_note("Chrome_WidgetWin_1", 0, -0x6A000000, looks & ~0x20, 5))  # takes clicks
        self.assertFalse(quiet_window.is_note("Chrome_WidgetWin_1", 4, -0x6A000000, looks, 5))
        self.assertFalse(quiet_window.is_note("Chrome_WidgetWin_1", 0, 0x16CF0000, 0x200100, 0))  # the big one

    @unittest.skipUnless(sys.platform == "win32", "Windows only")
    def test_hidden_as_it_comes_up(self):
        p = subprocess.Popen([sys.executable, "-c", OTHER], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        time.sleep(0.7)
        b = browser.Browser(p)
        b.pid = int(p.stdout.readline())  # the python.exe of a venv only starts the real one
        quiet_window.watch(b)
        time.sleep(0.3)
        self.assertEqual(p.communicate("go\n", timeout=15)[0].split(), ["1", "0", "1"])


if __name__ == "__main__":
    unittest.main()
