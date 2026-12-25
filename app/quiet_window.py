"""Keeps the browser's note "press Esc to show your cursor" out of the Home window. No switch of the browser turns it off;
it is a little window of its own, owned by the big one, that a click goes through and that cannot be made active. Only what
is all of that is hidden: anything one could click, such as asking for the microphone, stays."""
import ctypes
import sys
import threading
from ctypes import wintypes

SHOWN = 0x8002  # EVENT_OBJECT_SHOW
OWNER, STYLE, LOOKS = 4, -16, -20
POPUP = 0x80000000
THROUGH, NO_FOCUS, TOOL = 0x20, 0x08000000, 0x80


def is_note(cls, title, style, looks, owner):
    """Whether a window that has these is the note."""
    want = THROUGH | NO_FOCUS | TOOL
    return bool(owner) and cls.startswith("Chrome_WidgetWin") and not title and bool(style & POPUP) and looks & want == want


def watch(proc):
    """For as long as the browser process `proc` runs."""
    if sys.platform == "win32":
        threading.Thread(target=_watch, args=(proc,), daemon=True).start()


def _watch(proc):
    user = ctypes.WinDLL("user32", use_last_error=True)
    called = ctypes.WINFUNCTYPE(None, wintypes.HANDLE, wintypes.DWORD, wintypes.HWND, wintypes.LONG, wintypes.LONG, wintypes.DWORD, wintypes.DWORD)
    user.SetWinEventHook.argtypes = [wintypes.DWORD, wintypes.DWORD, wintypes.HMODULE, called, wintypes.DWORD, wintypes.DWORD, wintypes.DWORD]
    user.SetWinEventHook.restype = wintypes.HANDLE
    user.UnhookWinEvent.argtypes = [wintypes.HANDLE]
    user.GetWindow.argtypes, user.GetWindow.restype = [wintypes.HWND, wintypes.UINT], wintypes.HWND
    user.GetWindowLongW.argtypes = [wintypes.HWND, ctypes.c_int]
    user.GetClassNameW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
    user.GetWindowTextLengthW.argtypes = [wintypes.HWND]
    user.ShowWindowAsync.argtypes = [wintypes.HWND, ctypes.c_int]

    def shown(_hook, _event, hwnd, thing, _child, _thread, _time):
        if thing or not hwnd:  # only windows themselves
            return
        name = ctypes.create_unicode_buffer(64)
        user.GetClassNameW(hwnd, name, 64)
        if is_note(name.value, user.GetWindowTextLengthW(hwnd), user.GetWindowLongW(hwnd, STYLE), user.GetWindowLongW(hwnd, LOOKS), user.GetWindow(hwnd, OWNER)):
            user.ShowWindowAsync(hwnd, 0)

    keep = called(shown)
    pid = proc.pid
    hook = user.SetWinEventHook(SHOWN, SHOWN, None, keep, pid, 0, 0)
    timer = user.SetTimer(None, 0, 1000, None)  # wakes the loop to see whether the browser is still there
    msg = wintypes.MSG()
    while not proc.over() and user.GetMessageW(ctypes.byref(msg), None, 0, 0) > 0:
        user.DispatchMessageW(ctypes.byref(msg))
        if proc.pid != pid:  # the browser has started itself anew
            user.UnhookWinEvent(hook)
            pid = proc.pid
            hook = user.SetWinEventHook(SHOWN, SHOWN, None, keep, pid, 0, 0)
    user.KillTimer(None, timer)
    user.UnhookWinEvent(hook)
