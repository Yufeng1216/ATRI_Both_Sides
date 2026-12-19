"""换装烟雾 (smoke.py): the clothes change once, while she is hidden, and to the newest choice."""
import os
import sys
import unittest

os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))

from PyQt5.QtCore import QRect  # noqa: E402
from PyQt5.QtWidgets import QApplication  # noqa: E402

import smoke  # noqa: E402

app = QApplication.instance() or QApplication(sys.argv)


class SmokeTest(unittest.TestCase):
    def setUp(self):
        self.cloud = smoke.SmokeCloud()
        self.changed = []

    def run_to(self, t):
        self.cloud.t0 = smoke.time.time() - t
        self.cloud._step()

    def play(self, name):
        self.cloud.play(lambda: QRect(100, 100, 360, 480), lambda: self.changed.append(name))

    def test_changes_once_while_hidden(self):
        self.play("校服")
        self.run_to(0.1)
        self.assertEqual(self.changed, [])
        self.run_to(smoke.COVER_AT + 0.01)
        self.run_to(0.5)
        self.assertEqual(self.changed, ["校服"])
        self.run_to(smoke.DURATION + 0.1)
        self.assertIsNone(self.cloud.t)
        self.assertFalse(self.cloud.isVisible())

    def test_newest_choice_wins(self):
        self.play("校服")
        self.run_to(0.1)
        self.play("睡衣")           # changed her mind before the smoke was thick
        self.run_to(smoke.COVER_AT + 0.01)
        self.assertEqual(self.changed, ["睡衣"])
        self.play("泳装")           # and again while she is hidden: changes at once
        self.assertEqual(self.changed, ["睡衣", "泳装"])

    def test_cloud_covers_her_middle_at_the_peak(self):
        self.play("校服")
        circles, opacity = self.cloud.frame(smoke.COVER_AT)
        self.assertEqual(opacity, 1)
        cx, cy = self.cloud.width() / 2, self.cloud.height() / 2
        self.assertTrue(any((x - cx) ** 2 + (y - cy) ** 2 <= r * r for x, y, r in circles))

    def test_held_cloud_waits_then_clears(self):
        self.cloud.play(lambda: QRect(0, 0, 360, 480), lambda: None, hold=True, full=True)
        self.assertEqual(self.cloud.t, smoke.HOLD_AT)   # thick from the first frame
        self.assertEqual(self.cloud.bits, [])           # and nothing flying about
        still = self.cloud.frame(self.cloud.t)
        self.run_to(5.0)                                # loading takes long: still waiting
        self.assertEqual(self.cloud.t, smoke.HOLD_AT)
        self.assertEqual(self.cloud.frame(self.cloud.t), still)  # not a puff has moved
        self.assertTrue(self.cloud.isVisible())
        self.cloud.release()
        self.cloud.t0 = smoke.time.time() - smoke.HOLD_AT  # as the held clock leaves it
        self.cloud._step()
        self.run_to(smoke.DURATION + 0.1)
        self.assertFalse(self.cloud.isVisible())

    def test_says_when_she_can_be_seen(self):
        seen = []
        smoke.cover_start(self.cloud, mock_pet(), cleared=lambda: seen.append(1))
        self.run_to(5.0)
        self.assertEqual(seen, [])                      # still hidden: no question yet
        self.cloud.release()
        self.cloud.t0 = smoke.time.time() - smoke.HOLD_AT
        self.cloud._step()
        self.run_to(smoke.DURATION + 0.1)
        self.assertEqual(seen, [1])                     # once, after the cloud is gone


class StartTimeTest(unittest.TestCase):
    def test_clears_after_the_fixed_time(self):
        from PyQt5.QtTest import QTest
        cloud = smoke.SmokeCloud()
        old, smoke.START_SECONDS = smoke.START_SECONDS, 0.05
        try:
            smoke.cover_start(cloud, mock_pet())
            self.assertTrue(cloud.holding)
            QTest.qWait(150)
            self.assertFalse(cloud.holding)
        finally:
            smoke.START_SECONDS = old


def mock_pet():
    class Pet:
        @staticmethod
        def geometry():
            return QRect(0, 0, 360, 480)
    return Pet()


if __name__ == "__main__":
    unittest.main()
