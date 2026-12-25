"""The browser that starts itself anew is not lost (app/browser.py)."""
import os
import subprocess
import sys
import time
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))
import browser  # noqa: E402

PROFILE = os.path.join(os.path.abspath(os.sep), "a profile for the test", str(os.getpid()))
# the window by which a browser is known, and what starts it and ends at once
SECOND = r'''
import sys, time, win32api, win32gui
c = win32gui.WNDCLASS(); c.lpszClassName = "Chrome_MessageWindow"; c.lpfnWndProc = {}; c.hInstance = win32api.GetModuleHandle(None); win32gui.RegisterClass(c)
win32gui.CreateWindowEx(0, "Chrome_MessageWindow", sys.argv[1], 0, 0, 0, 0, 0, -3, 0, c.hInstance, None)
end = time.time() + 20
while time.time() < end: win32gui.PumpWaitingMessages(); time.sleep(0.01)
'''
FIRST = "import subprocess, sys; subprocess.Popen([sys.executable, '-c', sys.argv[1], sys.argv[2]])"


def until(what, secs=8):
    end = time.time() + secs
    while not what() and time.time() < end:
        time.sleep(0.02)
    return what()


@unittest.skipUnless(sys.platform == "win32", "Windows only")
class BrowserTest(unittest.TestCase):
    def tearDown(self):
        browser.end(PROFILE)

    def start(self):
        p = subprocess.Popen([sys.executable, "-c", FIRST, SECOND, PROFILE])
        b = browser.Browser(p, PROFILE)
        self.assertTrue(until(lambda: p.poll() is not None and b.poll() is None and b.pid != p.pid))
        return p, b

    def test_the_next_process_is_followed_and_ended(self):
        p, b = self.start()
        self.assertEqual(b.pid, browser.holder(PROFILE))
        self.assertFalse(b.over())
        b.terminate()
        self.assertTrue(until(lambda: b.poll() is not None))
        self.assertEqual(browser.holder(PROFILE), 0)
        self.assertFalse(b.over())  # another may still come
        b.seen -= browser.PATIENCE + 1
        self.assertTrue(b.over())

    def test_a_left_over_window_is_closed(self):
        _, b = self.start()
        browser.end(PROFILE)
        self.assertIsNotNone(b.poll())


if __name__ == "__main__":
    unittest.main()
