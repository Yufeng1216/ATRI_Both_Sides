"""One small icon of hers in the taskbar, from the start to the end, whatever is open: she herself has no window there, and the
Home window, which belongs to Edge, is taken out of it. A click on the icon brings to the front what there is."""
import ctypes
import os
import sys
import threading
import time
import uuid
from ctypes import wintypes

from PyQt5.QtCore import QEvent, Qt, QTimer, pyqtSignal
from PyQt5.QtGui import QIcon
from PyQt5.QtWidgets import QWidget

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ICON = os.path.join(ROOT, "assets", "icons", "duo.ico")  # the one of the shortcut too
APP = "ATRI.Desktop"  # by this name Windows puts windows of different programs under one icon
WINDOWS = sys.platform == "win32"
found = []  # the Home windows there are


def claim():
    """Before the first window: this program goes by its own name, not by Python's."""
    if WINDOWS:
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID(APP)


def join(proc):
    """For as long as the browser process `proc` runs its window has no icon of its own."""
    if WINDOWS:
        threading.Thread(target=_join, args=(proc,), daemon=True).start()


def _windows(pid):
    user = ctypes.windll.user32
    user.GetWindow.argtypes, user.GetWindow.restype = [wintypes.HWND, wintypes.UINT], wintypes.HWND
    out = []

    @ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    def each(hwnd, _):
        its = wintypes.DWORD()
        user.GetWindowThreadProcessId(wintypes.HWND(hwnd), ctypes.byref(its))
        if its.value == pid and user.IsWindowVisible(wintypes.HWND(hwnd)) and not user.GetWindow(hwnd, 4) and user.GetWindowTextLengthW(wintypes.HWND(hwnd)):
            out.append(hwnd)
        return True

    user.EnumWindows(each, 0)
    return out


def _name(hwnd, title="ATRI"):
    """Under her icon and her name, and when it is pinned there, gui.bat is what it starts. (The browser may put its own name back.)"""
    try:
        import pythoncom
        from win32com.propsys import propsys, pscon
        store = propsys.SHGetPropertyStoreForWindow(hwnd, propsys.IID_IPropertyStore)
        if store.GetValue(pscon.PKEY_AppUserModel_ID).GetValue() == APP:
            return True
        for key, value in ((pscon.PKEY_AppUserModel_RelaunchCommand, f'"{os.path.join(ROOT, "gui.bat")}"'), (pscon.PKEY_AppUserModel_RelaunchDisplayNameResource, title),
                           (pscon.PKEY_AppUserModel_RelaunchIconResource, ICON), (pscon.PKEY_AppUserModel_ID, APP)):
            store.SetValue(key, propsys.PROPVARIANTType(value, pythoncom.VT_LPWSTR))
        store.Commit()
        return True
    except Exception as e:
        print("[taskbar] no common name:", e)
        return False


class _Bar:
    """ITaskbarList of the shell, as much of it as is needed."""

    def __init__(self):
        guid = lambda s: (ctypes.c_byte * 16).from_buffer_copy(uuid.UUID(s).bytes_le)
        ctypes.windll.ole32.CoInitialize(None)
        self.it = ctypes.c_void_p()
        ctypes.oledll.ole32.CoCreateInstance(guid("56FDF344-FD6D-11d0-958A-006097C9A090"), None, 1, guid("56FDF342-FD6D-11d0-958A-006097C9A090"), ctypes.byref(self.it))
        self._call(3)

    def _call(self, n, *args):
        table = ctypes.cast(ctypes.cast(self.it, ctypes.POINTER(ctypes.c_void_p))[0], ctypes.POINTER(ctypes.c_void_p))
        return ctypes.WINFUNCTYPE(ctypes.c_long, ctypes.c_void_p, *[wintypes.HWND] * len(args))(table[n])(self.it, *args)

    def without(self, hwnd):
        self._call(5, hwnd)


def _join(proc):
    try:
        bar = _Bar()
    except OSError as e:
        print("[taskbar]", e)
        return
    failed, start, pid = {}, time.time(), proc.pid
    while not proc.over():
        now = _windows(proc.pid)
        if proc.pid != pid:
            start, pid = time.time(), proc.pid
        found[:] = now
        for hwnd in now:
            if failed.get(hwnd, 0) < 3 and not _name(hwnd):  # a window that is only just coming up may still refuse it
                failed[hwnd] = failed.get(hwnd, 0) + 1
            bar.without(hwnd)
        time.sleep(0.05 if time.time() - start < 15 else 1)  # as it comes up at once, later only now and then
    found.clear()


def raise_home():
    """The Home window to the front; False: there is none."""
    if not found:
        return False
    user, hwnd = ctypes.windll.user32, wintypes.HWND(found[0])
    if user.IsIconic(hwnd):
        user.ShowWindow(hwnd, 9)
    user.SetForegroundWindow(hwnd)
    return True


class Button(QWidget):
    """The icon itself: a window that is never more than its place in the taskbar."""
    clicked = pyqtSignal()
    closed = pyqtSignal()

    def __init__(self, title, icon=ICON):
        super().__init__(None, Qt.Window | Qt.FramelessWindowHint)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setAttribute(Qt.WA_ShowWithoutActivating)
        self.setWindowTitle(title)
        self.setWindowIcon(QIcon(icon))
        self.setGeometry(-4000, -4000, 1, 1)
        if WINDOWS:
            _name(int(self.winId()), title)
        self.showMinimized()

    def changeEvent(self, e):
        if e.type() == QEvent.WindowStateChange and not self.isMinimized():
            QTimer.singleShot(0, self._again)
        super().changeEvent(e)

    def _again(self):
        if self.isMinimized():  # Windows may tell of one click twice
            return
        self.showMinimized()
        self.clicked.emit()

    def closeEvent(self, e):  # "close window" of the taskbar
        e.ignore()
        self.closed.emit()
