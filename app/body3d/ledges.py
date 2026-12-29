"""The windows on your screen as places for her: their upper edges to sit on, their sides to walk up to. Only where they are is looked at,
not what they are called or what is in them, and none of them is ever moved."""
import ctypes
import os
import sys

LEAST = 260, 120                       # a window smaller than this is none
THROUGH, TOOL, TOPMOST, LAYERED, NO_FOCUS = 0x20, 0x80, 0x8, 0x80000, 0x08000000
DESKTOP = {"Progman", "WorkerW", "Windows.UI.Core.CoreWindow"}


def is_one(cls, looks, wide, high):
    """Whether a window that has these is one you work in: not the desktop, no overlay, no little helper."""
    return cls not in DESKTOP and wide >= LEAST[0] and high >= LEAST[1] and not looks & (THROUGH | TOOL | NO_FOCUS) and looks & (TOPMOST | LAYERED) != TOPMOST | LAYERED


def _rect(d, hwnd):
    from ctypes import wintypes
    r = wintypes.RECT()
    if d.DwmGetWindowAttribute(wintypes.HWND(hwnd), 9, ctypes.byref(r), 16):  # as it is seen, without its shadow
        return None
    return r.left, r.top, r.right, r.bottom


def windows():
    """[(which, (left, top, right, bottom))], the foremost first."""
    if sys.platform != "win32":
        return []
    from ctypes import wintypes
    u, d, out, me = ctypes.WinDLL("user32"), ctypes.WinDLL("dwmapi"), [], os.getpid()

    @ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    def one(hwnd, _):
        if not u.IsWindowVisible(wintypes.HWND(hwnd)) or u.IsIconic(wintypes.HWND(hwnd)):
            return True
        pid, away, cls = wintypes.DWORD(), wintypes.DWORD(), ctypes.create_unicode_buffer(64)
        u.GetWindowThreadProcessId(wintypes.HWND(hwnd), ctypes.byref(pid))
        d.DwmGetWindowAttribute(wintypes.HWND(hwnd), 14, ctypes.byref(away), 4)  # on another desktop
        r = _rect(d, hwnd)
        u.GetClassNameW(wintypes.HWND(hwnd), cls, 64)
        if pid.value != me and not away.value and r and is_one(cls.value, u.GetWindowLongW(wintypes.HWND(hwnd), -20), r[2] - r[0], r[3] - r[1]):
            out.append((hwnd, r))
        return True

    u.EnumWindows(one, 0)
    return out


def where(which):
    """Where this window is now; None once it is gone or put away."""
    from ctypes import wintypes
    u, h = ctypes.WinDLL("user32"), wintypes.HWND(which)
    return _rect(ctypes.WinDLL("dwmapi"), which) if u.IsWindow(h) and u.IsWindowVisible(h) and not u.IsIconic(h) else None


def _left(whole, covers):
    """What is left of a stretch when others lie over it."""
    free = [whole]
    for a, b in covers:
        free = [p for x, y in free for p in ((x, min(y, a)), (max(x, b), y)) if p[1] > p[0]]
    return free


def tops(seen):
    """[(which, y, from x, to x)]: the parts of upper edges that nothing lies over. seen: as windows() gives them"""
    return [(who, r[1], a, b) for i, (who, r) in enumerate(seen)
            for a, b in _left((r[0], r[2]), [(o[0], o[2]) for _, o in seen[:i] if o[1] < r[1] + 6 and o[3] > r[1] - 6])]


def sides(seen, y):
    """[(x, which way the window is from there: 1 right, -1 left)] of the edges to be seen at this height."""
    out = []
    for i, (_, r) in enumerate(seen):
        if r[1] < y < r[3]:
            out += [(x, way) for x, way in ((r[0], 1), (r[2], -1)) if not any(o[0] - 6 < x < o[2] + 6 and o[1] < y < o[3] for _, o in seen[:i])]
    return out
