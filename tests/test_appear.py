"""出场 (appear.py): she waits off screen until loading is over and frames run on time."""
import os
import sys
import unittest

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))

from PyQt5.QtCore import QPoint  # noqa: E402
from PyQt5.QtWidgets import QApplication, QWidget  # noqa: E402

import appear  # noqa: E402

app = QApplication.instance() or QApplication(sys.argv)


class AppearTest(unittest.TestCase):
    def setUp(self):
        self.clock = [100.0]
        self.real = appear.time.time
        appear.time.time = lambda: self.clock[0]
        self.pet = QWidget()
        self.loaded = [False]
        self.seen = []
        self.home = QPoint(800, 400)
        self.a = appear.Appear(self.pet, lambda: self.pet.move(self.home), lambda: self.loaded[0],
                               shown=lambda: self.seen.append(self.clock[0]), least=1.0, most=60.0, calm=1.5)
        self.a.timer.stop()

    def tearDown(self):
        appear.time.time = self.real

    def frames(self, seconds, gap=0.016):
        end = self.clock[0] + seconds
        while self.clock[0] < end and not self.seen:
            self.clock[0] += gap
            self.a._tick()

    def test_waits_off_screen_until_loaded_and_smooth(self):
        self.assertEqual(self.pet.pos(), appear.OFF_SCREEN)
        self.frames(10)                     # smooth, but the voice is still loading
        self.assertEqual(self.seen, [])
        self.loaded[0] = True
        self.frames(1.0, gap=0.2)           # loaded, but frames still late
        self.assertEqual(self.seen, [])
        start = self.clock[0]
        self.frames(5)
        self.assertEqual(len(self.seen), 1)
        self.assertAlmostEqual(self.seen[0] - start, 1.5, delta=0.05)
        self.assertEqual(self.pet.pos(), self.home)

    def test_appears_anyway_after_the_longest_wait(self):
        self.frames(61)
        self.assertEqual(len(self.seen), 1)
        self.assertEqual(self.pet.pos(), self.home)

    def test_only_once(self):
        self.a.reveal()
        self.a.reveal()
        self.assertEqual(len(self.seen), 1)


if __name__ == "__main__":
    unittest.main()
