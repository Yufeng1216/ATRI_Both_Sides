"""The browser that shows the Home window, for as long as it runs. Edge at times starts itself anew just after it was started:
the process we began ends, and another one holds the window. It is known by the profile it has open, which is ours alone."""
import ctypes
import os
import sys
import threading
import time
from ctypes import wintypes

WINDOWS = sys.platform == "win32"
PATIENCE = 5  # seconds between the end of the one process and the window of the next
MESSAGES = -3  # HWND_MESSAGE: where windows are that nobody sees
MAY = 0x100000 | 0x1000 | 0x1  # SYNCHRONIZE, QUERY_LIMITED_INFORMATION, TERMINATE


def holder(profile):
    """The process that has this profile open, or 0. (The browser itself finds the one that runs already in the same way.)"""
    if not WINDOWS or not profile:
        return 0
    user = ctypes.WinDLL("user32")
    user.FindWindowExW.argtypes, user.FindWindowExW.restype = [wintypes.HWND, wintypes.HWND, wintypes.LPCWSTR, wintypes.LPCWSTR], wintypes.HWND
    user.GetWindowTextW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
    user.GetWindowThreadProcessId.argtypes = [wintypes.HWND, ctypes.POINTER(wintypes.DWORD)]
    text, pid, hwnd = ctypes.create_unicode_buffer(1024), wintypes.DWORD(), None
    while True:
        hwnd = user.FindWindowExW(wintypes.HWND(MESSAGES), hwnd, "Chrome_MessageWindow", None)
        if not hwnd:
            return 0
        user.GetWindowTextW(hwnd, text, 1024)
        if text.value and os.path.normcase(text.value) == os.path.normcase(profile):
            user.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
            return pid.value


def _kernel():
    k = ctypes.WinDLL("kernel32")
    k.OpenProcess.argtypes, k.OpenProcess.restype = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD], wintypes.HANDLE
    k.WaitForSingleObject.argtypes = [wintypes.HANDLE, wintypes.DWORD]
    k.TerminateProcess.argtypes, k.CloseHandle.argtypes = [wintypes.HANDLE, wintypes.UINT], [wintypes.HANDLE]
    return k


def end(profile, wait=3):
    """Closes a window that was left over from another time."""
    pid = holder(profile)
    if pid:
        k = _kernel()
        handle = k.OpenProcess(MAY, False, pid)
        if handle:
            k.TerminateProcess(handle, 0)
            k.WaitForSingleObject(handle, int(wait * 1000))
            k.CloseHandle(handle)


class Browser:
    """Like the process it was started as: pid, poll(), terminate()."""

    def __init__(self, proc, profile=""):
        self.proc, self.profile = proc, profile
        self.pid = proc.pid
        self.lock = threading.Lock()
        self.handle = None  # of the one that took over
        self.seen = time.time()

    def poll(self):
        """None while it runs."""
        with self.lock:
            code = self._poll()
            if code is None:
                self.seen = time.time()
            return code

    def _poll(self):
        code = self.proc.poll()
        if code is None:
            return None
        if self.handle:
            if _kernel().WaitForSingleObject(self.handle, 0):  # not yet ended
                return None
            _kernel().CloseHandle(self.handle)
            self.handle = None
        pid = holder(self.profile)
        if pid:
            self.handle = _kernel().OpenProcess(MAY, False, pid)
            if self.handle:
                self.pid = pid
                return None
        return code

    def over(self):
        """It has ended and no other has taken its place."""
        return self.poll() is not None and time.time() - self.seen > PATIENCE

    def terminate(self):
        if self.poll() is None:
            with self.lock:
                if self.handle:
                    _kernel().TerminateProcess(self.handle, 0)
                else:
                    self.proc.terminate()
                self.profile = ""  # whoever opens it next is not this one
