"""The computer on the desk of your flat in the tower (home/page/computer.js) shows this computer's own desktop: a small program of its own that
home/computer.js starts when you sit down there and ends when you get up.

- It answers only on 127.0.0.1, only the page that knows the word it was started with, and only one page. Nothing is kept, written down or sent
  anywhere else; what ATRI and the residents see of the room has a dark screen (home/page/her_eyes.js).
- Only what has changed goes over, as pictures of tiles. The window of Home itself is painted out, else it would show itself without end.
- While you work there the real pointer is on that screen and stays on it: your own mouse and keyboard do the rest, nothing is imitated. Holding Esc
  brings you back. For controllers without a mouse (VR) it moves the pointer, clicks and types what it is told, only in that time.

    python screen_feed.py <word> <address of the page> <title of Home's window>      prints {"port": n}
"""
import asyncio
import ctypes
import json
import struct
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from ctypes import wintypes

import cv2
import numpy as np
import websockets

TILE, FAST, SLOW, HOLD = 160, 1 / 30, 1 / 8, 0.7  # pixels; seconds between looks while something moves, and while nothing does; how long Esc
MOST = 24  # pictures on their way that the page has not drawn yet
HANDS = ThreadPoolExecutor(6)
cv2.setNumThreads(1)
user, gdi, dwm = ctypes.WinDLL("user32", use_last_error=True), ctypes.WinDLL("gdi32"), ctypes.WinDLL("dwmapi")
for f, back, args in ((user.GetDC, wintypes.HDC, [wintypes.HWND]), (user.ReleaseDC, ctypes.c_int, [wintypes.HWND, wintypes.HDC]),
                      (gdi.CreateCompatibleDC, wintypes.HDC, [wintypes.HDC]), (gdi.SelectObject, wintypes.HGDIOBJ, [wintypes.HDC, wintypes.HGDIOBJ]),
                      (gdi.DeleteObject, wintypes.BOOL, [wintypes.HGDIOBJ]), (gdi.DeleteDC, wintypes.BOOL, [wintypes.HDC]),
                      (gdi.BitBlt, wintypes.BOOL, [wintypes.HDC, *[ctypes.c_int] * 4, wintypes.HDC, ctypes.c_int, ctypes.c_int, wintypes.DWORD]),
                      (gdi.CreateDIBSection, wintypes.HBITMAP, [wintypes.HDC, ctypes.c_void_p, wintypes.UINT, ctypes.POINTER(ctypes.c_void_p), wintypes.HANDLE, wintypes.DWORD]),
                      (user.GetForegroundWindow, wintypes.HWND, []), (user.SetForegroundWindow, wintypes.BOOL, [wintypes.HWND]),
                      (user.WindowFromPoint, wintypes.HWND, [wintypes.POINT]), (user.GetAncestor, wintypes.HWND, [wintypes.HWND, wintypes.UINT])):
    f.restype, f.argtypes = back, args


def screens():
    """[(left, top, wide, high)], the main one first."""
    found = []

    def one(_, __, rect, ___):
        r = rect.contents
        found.append((r.left, r.top, r.right - r.left, r.bottom - r.top))
        return 1

    kind = ctypes.WINFUNCTYPE(ctypes.c_int, wintypes.HANDLE, wintypes.HDC, ctypes.POINTER(wintypes.RECT), wintypes.LPARAM)
    user.EnumDisplayMonitors(None, None, kind(one), 0)
    return sorted(found, key=lambda s: (s[0] != 0 or s[1] != 0, s))


def home(title):
    """Home's window: (handle, (left, top, right, bottom)) or (None, None)."""
    found = []

    def one(h, _):
        if user.IsWindowVisible(h) and not user.IsIconic(h):
            text = ctypes.create_unicode_buffer(200)
            user.GetWindowTextW(h, text, 200)
            if text.value == title:  # (not a page or a folder that is called something like it)
                found.append(h)
        return True

    user.EnumWindows(ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)(one), 0)
    if not found:
        return None, None
    r = wintypes.RECT()
    if dwm.DwmGetWindowAttribute(wintypes.HWND(found[0]), 9, ctypes.byref(r), ctypes.sizeof(r)):  # without its shadow
        user.GetWindowRect(wintypes.HWND(found[0]), ctypes.byref(r))
    return found[0], (r.left, r.top, r.right, r.bottom)


# ----- the picture: the graphics card hands over a copy of the screen and says where it has changed (DXGI desktop duplication, part of Windows) -----
def guid(text):
    a, b, c, d, e = text.split("-")
    return (ctypes.c_ubyte * 16)(*struct.pack("<IHH", int(a, 16), int(b, 16), int(c, 16)), *bytes.fromhex(d + e))


class Com:
    """A thing of DirectX: its functions are called by their places in its table."""

    def __init__(self, at):
        self.at = at

    def __call__(self, place, *args, kinds=(), fine=()):
        table = ctypes.cast(self.at, ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p))).contents
        code = ctypes.WINFUNCTYPE(ctypes.c_long, ctypes.c_void_p, *kinds)(table[place])(self.at, *args) & 0xFFFFFFFF
        if code and code not in fine:
            raise OSError(code, f"DirectX {code:08x}")
        return code

    def ask(self, name):
        got = ctypes.c_void_p()
        self(0, guid(name), ctypes.byref(got), kinds=(ctypes.c_void_p, ctypes.c_void_p))
        return Com(got)

    def free(self):
        if self.at:
            table = ctypes.cast(self.at, ctypes.POINTER(ctypes.POINTER(ctypes.c_void_p))).contents
            ctypes.WINFUNCTYPE(ctypes.c_ulong, ctypes.c_void_p)(table[2])(self.at)
            self.at = None


P, U = ctypes.c_void_p, wintypes.UINT
WAITED, LOST = 0x887A0027, 0x887A0026


class _Mapped(ctypes.Structure):
    _fields_ = [("data", ctypes.c_void_p), ("row", U), ("depth", U)]


class Copy:
    """The desktop of one screen, copied by the card it hangs on."""

    def __init__(self, screen):
        x, y, self.w, self.h = screen
        make, got = ctypes.WinDLL("dxgi").CreateDXGIFactory1, ctypes.c_void_p()
        if make(guid("770aae78-f26f-4dba-a829-253c83d1b387"), ctypes.byref(got)):
            raise OSError("no DXGI")
        factory, self.all, n = Com(got), [], 0
        self.all.append(factory)
        while True:
            at = ctypes.c_void_p()
            if factory(12, n, ctypes.byref(at), kinds=(U, P), fine=(0x887A0002,)):
                raise OSError("no card has this screen")
            card, k = Com(at), 0
            self.all.append(card)
            while True:
                out = ctypes.c_void_p()
                if card(7, k, ctypes.byref(out), kinds=(U, P), fine=(0x887A0002,)):
                    break
                out, desc = Com(out), (ctypes.c_ubyte * 96)()
                self.all.append(out)
                out(7, desc, kinds=(P,))
                left, top = struct.unpack_from("<ii", bytes(desc), 64)
                if (left, top) == (x, y):
                    return self._begin(card, out)
                k += 1
            n += 1

    def _begin(self, card, out):
        dev, ctx, dup, tex = (ctypes.c_void_p() for _ in range(4))
        code = ctypes.WinDLL("d3d11").D3D11CreateDevice(P(card.at.value), 0, None, 0x20, None, 0, 7, ctypes.byref(dev), None, ctypes.byref(ctx))
        if code:
            raise OSError(code & 0xFFFFFFFF, "no device")
        self.dev, self.ctx = Com(dev), Com(ctx)
        one = out.ask("00cddea8-939b-4b83-a340-a685226666cc")
        one(22, dev, ctypes.byref(dup), kinds=(P, P))
        self.dup = Com(dup)
        self.dev(5, struct.pack("<11I", self.w, self.h, 1, 1, 87, 1, 0, 3, 0, 0x20000, 0), None, ctypes.byref(tex), kinds=(ctypes.c_char_p, P, P))  # one the processor may read
        self.tex = Com(tex)
        self.all += [self.dev, self.ctx, one, self.dup, self.tex]

    def look(self, into):
        """Copies what is new into `into`. → [(left, top, right, bottom)] of it"""
        info, res = (ctypes.c_ubyte * 48)(), ctypes.c_void_p()
        if self.dup(8, 8, info, ctypes.byref(res), kinds=(U, P, P), fine=(WAITED,)):
            return []
        res = Com(res)
        try:
            presented, *_, much, _ = struct.unpack_from("<qqIiiiiiII", bytes(info), 0)
            if not presented:
                return []  # only the pointer
            size, rects = U(), []
            room = ctypes.create_string_buffer(max(16, much))
            self.dup(10, len(room), room, ctypes.byref(size), kinds=(U, P, P))
            rects += [struct.unpack_from("<4i", room.raw, i + 8) for i in range(0, size.value, 24)]  # what was moved to somewhere
            self.dup(9, len(room), room, ctypes.byref(size), kinds=(U, P, P))
            rects += [struct.unpack_from("<4i", room.raw, i) for i in range(0, size.value, 16)]
            tex = res.ask("6f15aaf2-d208-4e89-9ab4-489535d34f9c")
            self.ctx(47, self.tex.at, tex.at, kinds=(P, P), fine=range(1, 2 ** 32))  # (says nothing)
            tex.free()
        finally:
            res.free()
            self.dup(14)
        m = _Mapped()
        self.ctx(14, self.tex.at, 0, 1, 0, ctypes.byref(m), kinds=(P, U, U, U, P))
        try:
            seen = np.ctypeslib.as_array(ctypes.cast(m.data, ctypes.POINTER(ctypes.c_uint32)), (self.h, m.row // 4))
            for a, b, c, d in rects:
                into[b:d, a:c] = seen[b:d, a:c]
        finally:
            self.ctx(15, self.tex.at, 0, kinds=(P, U), fine=range(1, 2 ** 32))
        return rects

    def close(self):
        for thing in reversed(self.all):
            thing.free()


class Slow:
    """The same through GDI, for a screen no card hands over."""

    def __init__(self, screen):
        self.screen = x, y, w, h = screen
        self.dc = user.GetDC(None)
        self.mem = gdi.CreateCompatibleDC(self.dc)
        bits = ctypes.c_void_p()
        self.bitmap = gdi.CreateDIBSection(self.dc, struct.pack("<IiiHHIIiiII", 40, w, -h, 1, 32, 0, 0, 0, 0, 0, 0), 0, ctypes.byref(bits), None, 0)
        self.old = gdi.SelectObject(self.mem, self.bitmap)
        self.now = np.ctypeslib.as_array(ctypes.cast(bits, ctypes.POINTER(ctypes.c_uint32)), (h, w))

    def look(self, into):
        x, y, w, h = self.screen
        if not gdi.BitBlt(self.mem, 0, 0, w, h, self.dc, x, y, 0x40CC0020):
            return []
        into[:] = self.now
        return [(0, 0, w, h)]

    def close(self):
        self.now = None
        gdi.SelectObject(self.mem, self.old)
        gdi.DeleteObject(self.bitmap)
        gdi.DeleteDC(self.mem)
        user.ReleaseDC(None, self.dc)


class Picture:
    """A screen, looked at again and again: only the tiles that are really other than before go over."""

    def __init__(self, screen):
        self.screen = screen
        self.now = np.zeros((screen[3], screen[2]), np.uint32)
        self.was, self.eye, self.retry, self.hid, self.rough = None, None, 0.0, None, set()

    def _look(self):
        if not self.eye:
            if time.perf_counter() < self.retry:
                return []
            try:
                self.eye = Copy(self.screen)
            except OSError as e:
                print(f"slowly: {e}", file=sys.stderr, flush=True)
                self.eye = Slow(self.screen)
        try:
            return self.eye.look(self.now)
        except OSError as e:  # another program had the whole screen, Windows asked for something, the screen was changed: anew in a moment
            if (e.errno or 0) & 0xFFFFFFFF != LOST:
                print(f"again: {e}", file=sys.stderr, flush=True)
            self.eye.close()
            self.eye, self.retry = None, time.perf_counter() + 0.5
            return []

    def look(self, hide=None):
        """[(x, y, picture)] of what has changed."""
        x, y, w, h = self.screen
        rects = self._look()
        box = None
        if hide:
            a, b, c, d = max(0, hide[0] - x), max(0, hide[1] - y), min(w, hide[2] - x), min(h, hide[3] - y)
            box = (a, b, c, d) if a < c and b < d else None
        if box != self.hid:
            rects = [*rects, *(r for r in (box, self.hid) if r)]
            self.hid = box
        if not rects:
            return self.sharpen() if self.rough else []
        whole, tiles = self.was is None, set()
        if whole:
            self.was, rects = np.zeros_like(self.now), [(0, 0, w, h)]
        for a, b, c, d in rects:
            tiles |= {(ty, tx) for ty in range(b // TILE, (d - 1) // TILE + 1) for tx in range(a // TILE, (c - 1) // TILE + 1)}
        fresh = {}
        for ty, tx in sorted(tiles):
            spot = (slice(ty * TILE, min(h, (ty + 1) * TILE)), slice(tx * TILE, min(w, (tx + 1) * TILE)))
            tile = self.now[spot]
            if box and box[0] < spot[1].stop and box[2] > spot[1].start and box[1] < spot[0].stop and box[3] > spot[0].start:
                tile = tile.copy()
                tile[max(0, box[1] - spot[0].start):box[3] - spot[0].start, max(0, box[0] - spot[1].start):box[2] - spot[1].start] = 0xFF1C2230
            if whole or not np.array_equal(tile, self.was[spot]):
                self.was[spot] = tile
                fresh.setdefault(ty, []).append(tx)
        much = sum(map(len, fresh.values())) * TILE * TILE / (w * h)
        plain = much > 0.3 and not whole  # a film, a page that scrolls: smooth first; sharp again as soon as it rests
        self.rough = self.rough | {(ty, tx) for ty, row in fresh.items() for tx in row} if plain else self.rough - {(ty, tx) for ty, row in fresh.items() for tx in row}
        return self._pack(fresh, plain)

    def _pack(self, fresh, plain):
        x, y, w, h = self.screen
        parts = []
        for ty, row in fresh.items():
            start = row[0]
            for tx, after in zip(row, [*row[1:], None]):
                if after != tx + 1 or tx - start >= 3:
                    parts.append((start * TILE, ty * TILE, self.was[ty * TILE:min(h, (ty + 1) * TILE), start * TILE:min(w, (tx + 1) * TILE)]))
                    start = after

        def one(part):
            tx, ty, dots = part
            seen = cv2.cvtColor(dots.view(np.uint8).reshape(*dots.shape, 4) if dots.flags.c_contiguous else np.ascontiguousarray(dots).view(np.uint8).reshape(*dots.shape, 4), cv2.COLOR_BGRA2BGR)
            ok, jpg = cv2.imencode(".jpg", seen, [cv2.IMWRITE_JPEG_QUALITY, 72 if plain else 90, cv2.IMWRITE_JPEG_SAMPLING_FACTOR,
                                                  cv2.IMWRITE_JPEG_SAMPLING_FACTOR_420 if plain else cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])
            return tx, ty, jpg.tobytes()

        return list(HANDS.map(one, parts))

    def sharpen(self):
        """What went over roughly, once more as it is; some of it at a time."""
        now, fresh = sorted(self.rough)[:24], {}
        self.rough -= set(now)
        for ty, tx in now:
            fresh.setdefault(ty, []).append(tx)
        return self._pack(fresh, False) if fresh else []

    def close(self):
        if self.eye:
            self.eye.close()
        self.eye, self.retry = None, float("inf")


# ----- the pointer and the keys -----
class _Mouse(ctypes.Structure):
    _fields_ = [("dx", wintypes.LONG), ("dy", wintypes.LONG), ("data", wintypes.DWORD), ("flags", wintypes.DWORD), ("time", wintypes.DWORD), ("extra", ctypes.c_size_t)]


class _Key(ctypes.Structure):
    _fields_ = [("vk", wintypes.WORD), ("scan", wintypes.WORD), ("flags", wintypes.DWORD), ("time", wintypes.DWORD), ("extra", ctypes.c_size_t)]


class _Either(ctypes.Union):
    _fields_ = [("mouse", _Mouse), ("key", _Key)]


class _Input(ctypes.Structure):
    _fields_ = [("kind", wintypes.DWORD), ("of", _Either)]


BUTTONS = {("left", True): 2, ("left", False): 4, ("right", True): 8, ("right", False): 16}
KEYS = {"enter": 13, "backspace": 8, "tab": 9, "escape": 27, "left": 37, "up": 38, "right": 39, "down": 40, "delete": 46}


def do(*steps):
    many = (_Input * len(steps))(*steps)
    user.SendInput(len(steps), many, ctypes.sizeof(_Input))


def mouse(flags, data=0):
    return _Input(0, _Either(mouse=_Mouse(0, 0, data & 0xFFFFFFFF, flags, 0, 0)))


def key(vk=0, scan=0, flags=0):
    return _Input(1, _Either(key=_Key(vk, scan, flags, 0, 0)))


def write(text):
    units = text[:500].encode("utf-16-le")
    for i in range(0, len(units), 2):
        n = struct.unpack_from("<H", units, i)[0]
        do(key(scan=n, flags=4), key(scan=n, flags=6))


def pointer():
    p = wintypes.POINT()
    user.GetCursorPos(ctypes.byref(p))
    return p.x, p.y


class Feed:
    def __init__(self, word, origin, title):
        self.word, self.origin, self.title = word, origin, title
        self.page, self.picture, self.which, self.held, self.before, self.esc = None, None, None, False, None, 0.0
        self.down = set()
        self.sent = self.drawn = 0
        self.there, self.gone = None, False  # the window that got the keys; whether it has had them
        self.over = lambda: asyncio.get_running_loop().stop()

    # ----- which screen, and being at it -----
    def choose(self, n=None):
        all_there = screens()
        if n is None:  # the one Home is not on
            _, at = home(self.title)
            over = [0 if not at else max(0, min(at[2], x + w) - max(at[0], x)) * max(0, min(at[3], y + h) - max(at[1], y)) for x, y, w, h in all_there]
            n = min(range(len(all_there)), key=lambda i: over[i])
        n %= len(all_there)
        if self.held:
            self.leave()
        if self.picture:
            self.picture.close()
        self.which, self.picture = n, Picture(all_there[n])
        return {"screen": n, "of": len(all_there), "wide": all_there[n][2], "high": all_there[n][3], "alone": self.covered()}

    def covered(self):
        """Whether Home lies over the screen that is shown: then the mouse has nowhere to go."""
        _, at = home(self.title)
        x, y, w, h = self.picture.screen
        return bool(at) and max(0, min(at[2], x + w) - max(at[0], x)) * max(0, min(at[3], y + h) - max(at[1], y)) > 0.25 * w * h

    def fence(self, on=True):
        x, y, w, h = self.picture.screen
        user.ClipCursor(ctypes.byref(wintypes.RECT(x, y, x + w, y + h)) if on else None)

    def enter(self, anyway=False):
        if self.held or (self.covered() and not anyway):
            return self.held
        self.before, self.held, self.esc = (pointer(), user.GetForegroundWindow()), True, 0.0
        x, y, w, h = self.picture.screen
        user.SetCursorPos(x + w // 2, y + h // 2)
        self.fence()
        self.there, self.gone = self.forward(x + w // 2, y + h // 2), False
        return True

    def forward(self, x, y):
        """The window under the pointer gets the keys, else they would still go to Home until you click."""
        there = user.GetAncestor(user.WindowFromPoint(wintypes.POINT(x, y)), 2)
        if there and there != home(self.title)[0]:
            do(key(vk=0x12), key(vk=0x12, flags=2))  # Windows lets only whoever was just typed to bring a window forward
            user.SetForegroundWindow(there)
            return there
        return None

    def leave(self):
        if not self.held:
            return
        self.held = False
        for button in list(self.down):
            do(mouse(BUTTONS[button, False]))
        self.down.clear()
        self.fence(False)
        if self.before:
            user.SetCursorPos(*self.before[0])
        window, _ = home(self.title)
        if window:
            do(key(vk=0x12), key(vk=0x12, flags=2))
            user.SetForegroundWindow(window)

    def told(self, d):
        """What the page says. → what to answer, or None"""
        if "drawn" in d:
            self.drawn = d["drawn"] if isinstance(d["drawn"], int) else self.drawn
            return None
        if "choose" in d:
            return self.choose(d["choose"] if isinstance(d["choose"], int) else None)
        if "enter" in d:
            return {"held": self.enter(d["enter"] == "anyway"), "alone": self.covered()}
        if "leave" in d:
            self.leave()
            return {"held": False}
        if not self.held:
            return None  # nobody is at it: no hand on the mouse
        x, y, w, h = self.picture.screen
        if isinstance(d.get("move"), list) and len(d["move"]) == 2:
            px, py = pointer()
            user.SetCursorPos(int(min(x + w - 1, max(x, px + d["move"][0]))), int(min(y + h - 1, max(y, py + d["move"][1]))))
        if d.get("button") in ("left", "right"):
            on = bool(d.get("down"))
            (self.down.add if on else self.down.discard)(d["button"])
            do(mouse(BUTTONS[d["button"], on]))
        if isinstance(d.get("wheel"), (int, float)):
            do(mouse(0x0800, int(max(-10, min(10, d["wheel"])) * 120)))
        if isinstance(d.get("text"), str):
            write(d["text"])
        if d.get("key") in KEYS:
            do(key(vk=KEYS[d["key"]]), key(vk=KEYS[d["key"]], flags=2))
        return None

    # ----- the page -----
    async def serve(self, ws, path):
        if path != "/" + self.word or ws.request_headers.get("Origin") != self.origin or self.page:
            await ws.close()
            return
        self.page = ws
        try:
            await ws.send(json.dumps(self.choose()))
            sees, guards = asyncio.ensure_future(self.watch(ws)), asyncio.ensure_future(self.guard(ws))
            async for text in ws:
                if isinstance(text, str) and len(text) < 4000:
                    answer = self.told(json.loads(text))
                    if answer:
                        await ws.send(json.dumps(answer))
            sees.cancel()
            guards.cancel()
        except (websockets.ConnectionClosed, ValueError, asyncio.CancelledError):
            pass
        finally:
            self.leave()
            self.page = None
            self.over()  # you have got up: this ends with it

    async def guard(self, ws):
        """The pointer, the fence and Esc: beside the pictures, never behind them in a queue."""
        last = None
        while True:
            if self.held:
                self.fence()  # Windows lets go of it whenever another window comes forward
                if user.GetAsyncKeyState(0x1B) & 0x8000:  # Esc, the only key that is looked at
                    self.esc = self.esc or time.perf_counter()
                else:
                    self.esc = 0.0
                front = user.GetForegroundWindow()
                back = self.gone and front and front == home(self.title)[0]  # Home brought forward by you (Alt+Tab, the taskbar)
                self.gone = self.gone or bool(front and front == self.there)
                if back or (self.esc and time.perf_counter() - self.esc > HOLD):
                    self.leave()
                    await ws.send(json.dumps({"held": False}))
            x, y, w, h = self.picture.screen
            px, py = pointer()
            here = [px - x, py - y] if x <= px < x + w and y <= py < y + h else None
            if here != last:
                last = here
                await ws.send(json.dumps({"pointer": here}))
            await asyncio.sleep(1 / 60 if self.held else FAST)

    async def watch(self, ws):
        loop, seen, pause = asyncio.get_running_loop(), None, FAST
        while True:
            if self.sent - self.drawn > MOST:  # the page is busy: nothing piles up, what changes meanwhile comes in one
                await asyncio.sleep(0.008)
                continue
            start = time.perf_counter()
            picture = self.picture
            _, at = home(self.title)
            try:
                changed = await loop.run_in_executor(None, picture.look, at)
            except Exception as e:  # one bad picture is not the end of them
                print(f"no picture: {type(e).__name__} {e}", file=sys.stderr, flush=True)
                changed, picture.was = [], None
                await asyncio.sleep(0.3)
            if picture is not self.picture:
                continue
            self.sent += len(changed)
            for x, y, jpg in changed:
                await ws.send(struct.pack("<HHHH", self.which, x, y, 0) + jpg)
            here = pointer()
            pause, seen = FAST if changed or here != seen else min(SLOW, pause * 1.15), here
            if self.held:
                pause = min(pause, 0.05)
            await asyncio.sleep(max(0.004, pause - (time.perf_counter() - start)))


async def main(word, origin, title):
    feed = Feed(word, origin, title)
    server = await websockets.serve(feed.serve, "127.0.0.1", 0, compression=None, max_size=8192, max_queue=64)
    print(json.dumps({"port": server.sockets[0].getsockname()[1]}), flush=True)
    await asyncio.sleep(20)
    if not feed.page:  # nobody came
        asyncio.get_running_loop().stop()
    await asyncio.Future()


if __name__ == "__main__":
    ctypes.windll.shcore.SetProcessDpiAwareness(2)  # real pixels
    try:
        asyncio.run(main(*sys.argv[1:4]))
    except (RuntimeError, KeyboardInterrupt):
        pass
    finally:
        user.ClipCursor(None)
