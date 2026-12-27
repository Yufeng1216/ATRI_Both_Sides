"""The computer on the desk in the tower (app/screen_feed.py): what goes over, who may ask, and that nobody's hand is on the mouse but yours."""
import asyncio
import json
import os
import struct
import sys
import unittest
from unittest import mock

sys.path.insert(0, os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "app"))


@unittest.skipUnless(os.name == "nt", "Windows only")
class ScreenFeedTest(unittest.TestCase):
    def setUp(self):
        import numpy as np
        import screen_feed
        self.np, self.s = np, screen_feed
        test = self

        class Eye:  # a painted desktop
            def __init__(self, screen):
                self.news = [(0, 0, screen[2], screen[3])]

            def look(self, into):
                news, self.news = self.news, []
                for a, b, c, d in news:
                    into[b:d, a:c] = 0xFF336699 + len(test.looked)
                test.looked.append(news)
                return news

            def close(self):
                pass

        self.looked = []
        self.hands = mock.MagicMock()
        for name, new in (("Copy", Eye), ("user", self.hands), ("do", mock.MagicMock()), ("screens", lambda: [(0, 0, 800, 480), (800, 0, 640, 480)]),
                          ("pointer", lambda: (400, 200)), ("home", lambda title: (7, (0, 0, 800, 480)))):
            p = mock.patch.object(screen_feed, name, new)
            p.start()
            self.addCleanup(p.stop)

    def test_only_what_has_changed_goes_over(self):
        p = self.s.Picture((0, 0, 800, 480))
        first = p.look()
        self.assertEqual({(x, y) for x, y, _ in first}, {(0, 0), (640, 0), (0, 160), (640, 160), (0, 320), (640, 320)})
        self.assertTrue(all(jpg[:2] == b"\xff\xd8" for _, _, jpg in first))
        self.assertEqual(p.look(), [])
        p.eye.news = [(10, 10, 20, 20)]
        self.assertEqual([(x, y) for x, y, _ in p.look()], [(0, 0)])
        self.assertEqual([(x, y) for x, y, _ in p.look((160, 160, 320, 320))], [(160, 160)])  # Home's own window is painted out
        self.assertTrue((p.was[160:320, 160:320] == 0xFF1C2230).all())

    def test_nobody_has_a_hand_on_the_mouse_before_you_are_at_it(self):
        f = self.s.Feed("w", "o", "Home")
        self.assertEqual(f.choose()["screen"], 1)  # the one Home does not lie on
        for d in ({"move": [5, 5]}, {"button": "left", "down": True}, {"wheel": 1}, {"text": "x"}, {"key": "enter"}):
            f.told(d)
        self.hands.SetCursorPos.assert_not_called()
        self.s.do.assert_not_called()
        self.hands.SetForegroundWindow.assert_not_called()
        self.assertEqual(f.told({"enter": True}), {"held": True, "alone": False})
        self.hands.SetForegroundWindow.assert_called_once()  # and the keys go there too, before any click
        f.told({"move": [9000, 5]})
        self.assertEqual(self.hands.SetCursorPos.call_args[0], (1439, 205))  # it stays on that screen
        f.told({"button": "left", "down": True})
        f.leave()
        self.assertEqual(f.down, set())  # nothing stays pressed
        self.hands.ClipCursor.assert_called_with(None)
        f.choose(0)
        self.assertEqual(f.told({"enter": True}), {"held": False, "alone": True})  # under Home there is nothing to click

    def test_a_bad_picture_takes_neither_the_pointer_nor_esc_with_it(self):
        async def go():
            f, sent = self.s.Feed("w", "o", "Home"), []
            f.choose()
            f.told({"enter": True})
            self.hands.GetAsyncKeyState.return_value = 0x8000

            async def send(what):
                sent.append(what)
            with mock.patch.object(self.s.Picture, "look", side_effect=ValueError("size")), mock.patch.object(self.s, "HOLD", 0.2):
                at = [asyncio.ensure_future(g(mock.Mock(send=send))) for g in (f.watch, f.guard)]
                await asyncio.sleep(1)
                self.assertFalse(at[0].done())
                [a.cancel() for a in at]
            self.assertIn({"held": False}, [json.loads(s) for s in sent if isinstance(s, str)])

        asyncio.run(go())

    def test_a_busy_page_gets_no_heap_and_home_brought_forward_ends_it(self):
        async def go():
            f, sent = self.s.Feed("w", "o", "Home"), []
            f.choose()
            self.hands.GetAsyncKeyState.return_value = 0
            self.hands.GetAncestor.return_value = self.hands.GetForegroundWindow.return_value = 99
            f.told({"enter": True})

            async def send(what):
                sent.append(what)
            with mock.patch.object(self.s.Picture, "look", side_effect=lambda at: [(0, 0, b"x")] * 10):
                at = [asyncio.ensure_future(g(mock.Mock(send=send))) for g in (f.watch, f.guard)]
                await asyncio.sleep(0.5)
                self.assertEqual(sum(isinstance(s, bytes) for s in sent), 30)  # no more until some are drawn
                f.told({"drawn": 30})
                await asyncio.sleep(0.3)
                self.assertGreater(sum(isinstance(s, bytes) for s in sent), 30)
                self.assertTrue(f.held)
                self.hands.GetForegroundWindow.return_value = 7  # Alt+Tab
                await asyncio.sleep(0.2)
                self.assertFalse(f.held)
                [a.cancel() for a in at]

        asyncio.run(go())

    def test_only_the_page_that_knows_the_word(self):
        import websockets

        async def go():
            f = self.s.Feed("word", "http://127.0.0.1:1", "Home")
            server = await websockets.serve(f.serve, "127.0.0.1", 0, compression=None)
            at = f"ws://127.0.0.1:{server.sockets[0].getsockname()[1]}/"
            for path, origin in (("wrong", "http://127.0.0.1:1"), ("word", "http://example.com"), ("word", None)):
                async with websockets.connect(at + path, origin=origin) as ws:
                    with self.assertRaises(websockets.ConnectionClosed):
                        await asyncio.wait_for(ws.recv(), 3)
            over = asyncio.Event()
            f.over = over.set
            async with websockets.connect(at + "word", origin="http://127.0.0.1:1") as ws:
                self.assertEqual(json.loads(await ws.recv())["wide"], 640)
                while not isinstance(got := await asyncio.wait_for(ws.recv(), 3), bytes):
                    pass
                self.assertEqual(struct.unpack("<HHHH", got[:8])[0], 1)
            await asyncio.wait_for(over.wait(), 3)  # it ends when you get up
            server.close()
            await server.wait_closed()

        asyncio.run(go())


if __name__ == "__main__":
    unittest.main()
