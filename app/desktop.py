"""Her hands on your computer, the mechanics: finding and starting installed programs, a
picture of the screen with the things she can click numbered on it, and the mouse and
keyboard. What to do with them is hands.py's business. Windows only; nothing to install
(ctypes, PowerShell and Pillow).

Everything works in physical pixels: the worker thread is made per-monitor DPI aware
before it measures or moves anything, so the screenshot, the UI Automation boxes and the
mouse all agree even with display scaling."""
import ctypes
import os
import re
import subprocess
import time
from ctypes import wintypes

import screen
import vision

_user32 = ctypes.windll.user32 if os.name == "nt" else None
SHOT_SIDE = 1280      # the screenshot she sees: big enough to read buttons
MAX_ELEMENTS = 90     # numbered things per look
ELEMENT_SECONDS = 6.0  # stop walking a huge window (a long web page) after this

# Get-StartApps lists what the Start menu lists: desktop programs and Store apps alike,
# each started the same way through shell:AppsFolder.
PROGRAMS_SCRIPT = r"""
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Get-StartApps | ForEach-Object { $_.Name + "`t" + $_.AppID }
"""

# The things in a window one can click or type into, with their boxes (physical pixels).
ELEMENTS_SCRIPT = r"""
param([int64]$h, [int]$max, [double]$seconds)
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
$A = [Windows.Automation.AutomationElement]
$root = $A::FromHandle([IntPtr]$h)
$types = 'Button','Edit','ListItem','MenuItem','TabItem','Hyperlink','CheckBox','RadioButton',
         'ComboBox','TreeItem','DataItem','SplitButton','MenuBarItem','Slider','Document'
$deadline = (Get-Date).AddSeconds($seconds)
$walker = [Windows.Automation.TreeWalker]::ControlViewWalker
$stack = New-Object System.Collections.Stack
$stack.Push($root)
$n = 0
while ($stack.Count -gt 0 -and (Get-Date) -lt $deadline -and $n -lt $max) {
  $e = $stack.Pop()
  try {
    $c = $e.Current
    $ct = $c.ControlType.ProgrammaticName -replace '^ControlType\.', ''
    if (-not $c.IsOffscreen -and ($types -contains $ct)) {
      $r = $c.BoundingRectangle
      if ($r.Width -gt 4 -and $r.Height -gt 4) {
        $name = ($c.Name -replace '[\t\r\n]+', ' ')
        if ($name.Length -gt 40) { $name = $name.Substring(0, 40) }
        "{0}`t{1}`t{2}`t{3}`t{4}`t{5}" -f $ct, $name, [int]$r.Left, [int]$r.Top, [int]$r.Right, [int]$r.Bottom
        $n++
      }
    }
    $kids = New-Object System.Collections.ArrayList
    $k = $walker.GetFirstChild($e)
    while ($k -ne $null) { [void]$kids.Add($k); $k = $walker.GetNextSibling($k) }
    for ($i = $kids.Count - 1; $i -ge 0; $i--) { $stack.Push($kids[$i]) }
  } catch {}
}
"""


def physical():
    """Make this thread per-monitor DPI aware (screen, boxes and mouse in the same pixels)."""
    try:
        _user32.SetThreadDpiAwarenessContext(ctypes.c_void_p(-4))  # PER_MONITOR_AWARE_V2
    except (AttributeError, OSError):
        pass


# ---------------------------------------------------------------- programs
_programs = None


def programs(refresh=False):
    """[(name, app id)] of what the Start menu lists (cached)."""
    global _programs
    if _programs is None or refresh:
        out = screen._powershell("startapps", PROGRAMS_SCRIPT, [], timeout=30)
        found = []
        for line in out.splitlines():
            name, _, app_id = line.partition("\t")
            if name.strip() and app_id.strip():
                found.append((name.strip(), app_id.strip()))
        _programs = found
    return _programs


def _norm(text):
    return re.sub(r"[\s\-_·.]", "", str(text or "")).lower()


def find_program(name, listing=None):
    """The installed program called (or most like) `name`, as (name, app id), or None.
    Uninstallers and help files are never picked."""
    key = _norm(name)
    if not key:
        return None
    usable = [(n, a) for n, a in (listing if listing is not None else programs())
              if not re.search(r"uninstall|卸载|help|帮助|readme|website|官网", n, re.I)]
    for n, a in usable:
        if _norm(n) == key:
            return n, a
    hits = [(n, a) for n, a in usable if key in _norm(n) or (len(_norm(n)) >= 2 and _norm(n) in key)]
    if not hits and len(key) >= 3:  # "notepad" -> 记事本 (Microsoft.WindowsNotepad_…!App)
        hits = [(n, a) for n, a in usable if key in _norm(a.split("!")[0].split("_")[0])]
    return min(hits, key=lambda p: len(p[0])) if hits else None


def start_program(app_id):
    subprocess.Popen(["explorer.exe", f"shell:AppsFolder\\{app_id}"])  # noqa: S603,S607


# ---------------------------------------------------------------- looking
class Look:
    """One look at the screen: the picture (with numbers on what can be clicked), the
    numbered elements, and how to turn picture pixels back into screen pixels."""

    def __init__(self, image, elements, origin, scale, title, exe):
        self.image, self.elements = image, elements  # elements: [(type, name, (l, t, r, b))]
        self.origin, self.scale = origin, scale
        self.title, self.exe = title, exe

    def listing(self):
        lines = [f"{i} {t} {n or '（无名）'}" for i, (t, n, _) in enumerate(self.elements, 1)]
        return "\n".join(lines) or "（这个窗口没有读到可点的东西，只能按截图上的坐标点）"

    def element_center(self, number):
        if not 1 <= int(number) <= len(self.elements):
            return None
        l, t, r, b = self.elements[int(number) - 1][2]
        return (l + r) // 2, (t + b) // 2

    def to_screen(self, x, y):
        """A point on the picture she saw -> the screen."""
        return int(self.origin[0] + float(x) / self.scale), int(self.origin[1] + float(y) / self.scale)


class _MonitorInfo(ctypes.Structure):
    _fields_ = [("cbSize", wintypes.DWORD), ("rcMonitor", wintypes.RECT),
                ("rcWork", wintypes.RECT), ("dwFlags", wintypes.DWORD)]


def _monitor_rect(hwnd):
    monitor = _user32.MonitorFromWindow(hwnd, 2)  # nearest
    info = _MonitorInfo()
    info.cbSize = ctypes.sizeof(info)
    if not _user32.GetMonitorInfoW(monitor, ctypes.byref(info)):  # the screen has just gone
        return 0, 0, _user32.GetSystemMetrics(0), _user32.GetSystemMetrics(1)
    r = info.rcMonitor
    return r.left, r.top, r.right, r.bottom


def elements(hwnd):
    out = screen._powershell("elements", ELEMENTS_SCRIPT,
                             [hwnd, MAX_ELEMENTS, ELEMENT_SECONDS], timeout=ELEMENT_SECONDS + 10)
    found = []
    for line in out.splitlines():
        parts = line.split("\t")
        if len(parts) != 6:
            continue
        try:
            box = tuple(int(v) for v in parts[2:])
        except ValueError:
            continue
        found.append((parts[0], parts[1].strip(), box))
    return found


def look(hwnd):
    """Screenshot of the monitor the window is on, with its clickable things numbered."""
    from PIL import Image, ImageDraw, ImageFont, ImageGrab
    physical()
    title, exe = screen.window_info(hwnd) if hwnd else ("", "")
    mon = _monitor_rect(hwnd) if hwnd else (0, 0, _user32.GetSystemMetrics(0), _user32.GetSystemMetrics(1))
    shot = ImageGrab.grab(bbox=mon, all_screens=True).convert("RGB")
    found = []
    if hwnd:
        try:
            found = [e for e in elements(hwnd) if e[2][2] > mon[0] and e[2][0] < mon[2]
                     and e[2][3] > mon[1] and e[2][1] < mon[3]]
        except (subprocess.TimeoutExpired, OSError) as e:
            print(f"[desktop] UI Automation failed: {e}")
    scale = min(1.0, SHOT_SIDE / max(shot.size))
    if scale < 1.0:
        shot = shot.resize((round(shot.width * scale), round(shot.height * scale)), Image.LANCZOS)
    draw = ImageDraw.Draw(shot)
    try:
        font = ImageFont.truetype(r"C:\Windows\Fonts\arialbd.ttf", 13)
    except OSError:
        font = ImageFont.load_default()
    for i, (_, _, (l, t, r, b)) in enumerate(found, 1):
        box = [(l - mon[0]) * scale, (t - mon[1]) * scale, (r - mon[0]) * scale, (b - mon[1]) * scale]
        draw.rectangle(box, outline=(255, 40, 120), width=1)
        label = str(i)
        w = draw.textlength(label, font=font) + 4
        draw.rectangle([box[0], box[1], box[0] + w, box[1] + 15], fill=(255, 40, 120))
        draw.text((box[0] + 2, box[1]), label, fill="white", font=font)
    return Look(vision.encode(shot, max_side=SHOT_SIDE), found, (mon[0], mon[1]), scale, title, exe)


def foreground(skip_pid=None):
    """The window you are in (not the pet's own)."""
    physical()
    hwnd = _user32.GetForegroundWindow()
    pid = wintypes.DWORD()
    _user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    if skip_pid and pid.value == skip_pid:
        return None
    return hwnd or None


def is_window(hwnd):
    return bool(hwnd) and bool(_user32.IsWindow(hwnd)) and bool(_user32.IsWindowVisible(hwnd))


def window_at(x, y):
    """The top-level window under a screen point."""
    physical()
    _user32.WindowFromPoint.argtypes = [wintypes.POINT]
    hwnd = _user32.WindowFromPoint(wintypes.POINT(int(x), int(y)))
    return _user32.GetAncestor(hwnd, 2) if hwnd else None  # GA_ROOT


def bring_front(hwnd):
    """Put the window in front so keys go to it. True if it is in front now."""
    if not is_window(hwnd):
        return False
    if _user32.IsIconic(hwnd):
        _user32.ShowWindow(hwnd, 9)  # SW_RESTORE
    if _user32.GetForegroundWindow() != hwnd:
        _send_key(0x12, 0, 0)        # a tap of Alt lets a background process take the foreground
        _send_key(0x12, 0, 0x0002)
        _user32.SetForegroundWindow(hwnd)
        time.sleep(0.2)
    return _user32.GetForegroundWindow() == hwnd


def wait_new_window(before, seconds=10.0, skip_pid=None):
    """After starting a program: wait until a different window is in front, then a moment
    more for it to draw. Returns it, or None."""
    end = time.time() + seconds
    while time.time() < end:
        hwnd = foreground(skip_pid)
        if hwnd and hwnd != before:
            time.sleep(1.5)
            return foreground(skip_pid) or hwnd
        time.sleep(0.3)
    return None


# ---------------------------------------------------------------- mouse and keyboard
class _KeyInput(ctypes.Structure):
    _fields_ = [("wVk", wintypes.WORD), ("wScan", wintypes.WORD), ("dwFlags", wintypes.DWORD),
                ("time", wintypes.DWORD), ("dwExtraInfo", ctypes.c_size_t)]


class _Input(ctypes.Structure):
    class _U(ctypes.Union):
        _fields_ = [("ki", _KeyInput), ("pad", ctypes.c_byte * 32)]
    _fields_ = [("type", wintypes.DWORD), ("u", _U)]


def _send_key(vk=0, scan=0, flags=0):
    inp = _Input(type=1)
    inp.u.ki = _KeyInput(vk, scan, flags, 0, 0)
    _user32.SendInput(1, ctypes.byref(inp), ctypes.sizeof(inp))


def click(x, y, button="left", double=False):
    physical()
    _user32.SetCursorPos(int(x), int(y))
    time.sleep(0.05)
    down, up = (0x0008, 0x0010) if button == "right" else (0x0002, 0x0004)
    for _ in range(2 if double else 1):
        _user32.mouse_event(down, 0, 0, 0, 0)
        _user32.mouse_event(up, 0, 0, 0, 0)
        time.sleep(0.08)


def scroll(x, y, clicks):
    """Mouse wheel at (x, y): positive scrolls up, negative down."""
    physical()
    _user32.SetCursorPos(int(x), int(y))
    _user32.mouse_event(0x0800, 0, 0, int(clicks) * 120, 0)


def type_text(text):
    """Type text into whatever has the keyboard (any language: sent as Unicode)."""
    for ch in str(text):
        if ch == "\n":
            press("enter")
            continue
        code = ord(ch)
        units = [code] if code < 0x10000 else [0xD800 + ((code - 0x10000) >> 10), 0xDC00 + ((code - 0x10000) & 0x3FF)]
        for u in units:
            _send_key(0, u, 0x0004)            # KEYEVENTF_UNICODE
            _send_key(0, u, 0x0004 | 0x0002)   # ... key up
        time.sleep(0.01)


VK = {"enter": 0x0D, "return": 0x0D, "esc": 0x1B, "escape": 0x1B, "tab": 0x09, "space": 0x20,
      "backspace": 0x08, "delete": 0x2E, "del": 0x2E, "up": 0x26, "down": 0x28, "left": 0x25,
      "right": 0x27, "home": 0x24, "end": 0x23, "pageup": 0x21, "pagedown": 0x22,
      "ctrl": 0x11, "control": 0x11, "alt": 0x12, "shift": 0x10, "win": 0x5B,
      "volumeup": 0xAF, "volumedown": 0xAE, "mute": 0xAD,
      "playpause": 0xB3, "nexttrack": 0xB0, "prevtrack": 0xB1, "f5": 0x74}
VK.update({chr(c): c - 32 for c in range(ord("a"), ord("z") + 1)})
VK.update({str(d): 0x30 + d for d in range(10)})
VK.update({f"f{n}": 0x6F + n for n in range(1, 13)})


def keys_valid(combo):
    return bool(combo) and all(k.strip().lower() in VK for k in str(combo).split("+"))


def press(combo):
    """A key or a combination like "ctrl+l" or "enter"."""
    names = [k.strip().lower() for k in str(combo).split("+")]
    codes = [VK[n] for n in names]
    for c in codes:
        _send_key(c, 0, 0)
    for c in reversed(codes):
        _send_key(c, 0, 0x0002)
