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
        self.cloud.watch.timer.stop()
        self.run_to(5.0)
        self.assertEqual(seen, [])                      # still hidden: no question yet
        self.cloud.release()
        self.cloud.t0 = smoke.time.time() - smoke.HOLD_AT
        self.cloud._step()
        self.run_to(smoke.DURATION + 0.1)
        self.assertEqual(seen, [1])                     # once, after the cloud is gone


def mock_pet():
    class Pet:
        @staticmethod
        def geometry():
            return QRect(0, 0, 360, 480)
    return Pet()


class SmoothWatchTest(unittest.TestCase):
    def test_waits_for_frames_on_time(self):
        clock = [100.0]
        done = []
        real = smoke.time.time
        smoke.time.time = lambda: clock[0]
        try:
            watch = smoke.SmoothWatch(lambda: done.append(clock[0]), least=1.0, most=10.0, calm=0.8)
            watch.timer.stop()

            def frames(seconds, gap):
                end = clock[0] + seconds
                while clock[0] < end and not done:
                    clock[0] += gap
                    watch._tick()
            frames(2.0, 0.3)        # loading: frames late
            self.assertEqual(done, [])
            smooth_from = clock[0]
            frames(0.5, 0.016)      # smooth, but not for long enough yet
            self.assertEqual(done, [])
            frames(1.0, 0.016)
            self.assertEqual(len(done), 1)
            self.assertAlmostEqual(done[0] - smooth_from, 0.8, delta=0.05)
        finally:
            smoke.time.time = real

    def test_waits_until_loaded(self):
        clock, done, loaded = [100.0], [], [False]
        real = smoke.time.time
        smoke.time.time = lambda: clock[0]
        try:
            watch = smoke.SmoothWatch(lambda: done.append(clock[0]), ready=lambda: loaded[0],
                                      least=0.0, most=60.0, calm=1.5)
            watch.timer.stop()
            for _ in range(500):    # 8 s of smooth frames, but the voice is still loading
                clock[0] += 0.016
                watch._tick()
            self.assertEqual(done, [])
            loaded[0] = True
            start = clock[0]
            while not done:
                clock[0] += 0.016
                watch._tick()
            self.assertAlmostEqual(done[0] - start, 1.5, delta=0.05)
        finally:
            smoke.time.time = real

    def test_gives_up_waiting(self):
        done = []
        watch = smoke.SmoothWatch(lambda: done.append(1), most=0.0)
        watch.timer.stop()
        watch._tick()
        self.assertEqual(done, [1])


if __name__ == "__main__":
    unittest.main()
