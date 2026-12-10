"""看屏幕 and 打开程序: what is in the window you are using, and opening a few allowed apps.

Reading a window: the text comes from Windows UI Automation (the accessibility interface
screen readers use: editors, browsers, chat apps, documents). If a window exposes almost
no text (games, images, some custom-drawn apps), it is screenshotted and read with the
OCR built into Windows. Both run locally through PowerShell; nothing is installed.
With image=True (vision.py) she also gets a screenshot of the window, and then the OCR
fallback is skipped: she reads the picture herself. Text and picture go to the model only
when you ask her to look or when she comes over to comment; nothing is saved.
"""
import ctypes
import os
import re
import subprocess
import tempfile
import time
import webbrowser
from ctypes import wintypes

MAX_CHARS = 3000          # text handed to the model
UIA_SECONDS = 4.0         # stop walking a huge window (a long web page) after this
MIN_UIA_CHARS = 80        # less than this: fall back to OCR
DEFAULT_SKIP = ["keepass", "1password", "bitwarden", "lastpass", "密码", "password", "银行", "支付宝"]

_user32 = ctypes.windll.user32 if os.name == "nt" else None
_kernel32 = ctypes.windll.kernel32 if os.name == "nt" else None

UIA_SCRIPT = r"""
param([int64]$h, [int]$max, [double]$seconds)
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
$A = [Windows.Automation.AutomationElement]
$root = $A::FromHandle([IntPtr]$h)
$sb = New-Object Text.StringBuilder
$seen = @{}
$deadline = (Get-Date).AddSeconds($seconds)
$walker = [Windows.Automation.TreeWalker]::ControlViewWalker
$stack = New-Object System.Collections.Stack
$stack.Push($root)
$named = 'ControlType.Text','ControlType.ListItem','ControlType.Hyperlink','ControlType.DataItem',
         'ControlType.TreeItem','ControlType.HeaderItem','ControlType.TabItem','ControlType.Edit','ControlType.Document'
while ($stack.Count -gt 0 -and (Get-Date) -lt $deadline -and $sb.Length -lt $max) {
  $e = $stack.Pop()
  try {
    $ct = $e.Current.ControlType.ProgrammaticName
    if ($ct -ne 'ControlType.Text') {  # editors and pages: their text in one piece
      $p = $null
      if ($e.TryGetCurrentPattern([Windows.Automation.TextPattern]::Pattern, [ref]$p)) {
        $t = ($p.GetVisibleRanges() | ForEach-Object { $_.GetText($max) }) -join "`n"
        if (-not $t.Trim()) { $t = $p.DocumentRange.GetText($max) }
        if ($t.Trim()) { [void]$sb.AppendLine($t); continue }
      }
    }
    if ($ct -eq 'ControlType.Document' -or $ct -eq 'ControlType.Edit') {
      $v = $null
      if ($e.TryGetCurrentPattern([Windows.Automation.ValuePattern]::Pattern, [ref]$v)) {
        $t = $v.Current.Value
        if ($t -and $t.Trim()) { [void]$sb.AppendLine($t); continue }
      }
    }
    $name = $e.Current.Name
    if ($name -and ($named -contains $ct) -and -not $seen.ContainsKey($name)) {
      $seen[$name] = 1
      [void]$sb.AppendLine($name)
    }
    $kids = New-Object System.Collections.ArrayList
    $c = $walker.GetFirstChild($e)
    while ($c -ne $null) { [void]$kids.Add($c); $c = $walker.GetNextSibling($c) }
    for ($i = $kids.Count - 1; $i -ge 0; $i--) { $stack.Push($kids[$i]) }
  } catch {}
}
$sb.ToString()
"""

OCR_SCRIPT = r"""
param([string]$path)
[Console]::OutputEncoding = [Text.Encoding]::UTF8
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType = WindowsRuntime]
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and
  $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($op, [Type]$t) {
  $task = $asTask.MakeGenericMethod($t).Invoke($null, @($op)); [void]$task.Wait(-1); $task.Result }
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($path)) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$dec = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bmp = Await ($dec.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage((New-Object Windows.Globalization.Language 'zh-Hans-CN'))
if ($engine -eq $null) { $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages() }
$result = Await ($engine.RecognizeAsync($bmp)) ([Windows.Media.Ocr.OcrResult])
$result.Lines | ForEach-Object { $_.Text }
"""


def _script(name, body):
    """The PowerShell script, written once to the temp folder."""
    path = os.path.join(tempfile.gettempdir(), f"atri_{name}.ps1")
    try:
        with open(path, "r", encoding="utf-8-sig") as f:
            if f.read() == body:
                return path
    except OSError:
        pass
    with open(path, "w", encoding="utf-8-sig") as f:  # BOM: PowerShell 5 reads it as UTF-8
        f.write(body)
    return path


def _powershell(name, body, args, timeout):
    cmd = ["powershell", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass",
           "-File", _script(name, body)] + [str(a) for a in args]
    out = subprocess.run(cmd, capture_output=True, timeout=timeout,
                         creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
    return out.stdout.decode("utf-8", "replace").strip()


def window_info(hwnd):
    """(title, exe file name) of a window."""
    length = _user32.GetWindowTextLengthW(hwnd)
    buf = ctypes.create_unicode_buffer(length + 1)
    _user32.GetWindowTextW(hwnd, buf, length + 1)
    pid = wintypes.DWORD()
    _user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    exe = ""
    handle = _kernel32.OpenProcess(0x1000, False, pid.value)  # PROCESS_QUERY_LIMITED_INFORMATION
    if handle:
        size = wintypes.DWORD(1024)
        path = ctypes.create_unicode_buffer(1024)
        if _kernel32.QueryFullProcessImageNameW(handle, 0, path, ctypes.byref(size)):
            exe = os.path.basename(path.value)
        _kernel32.CloseHandle(handle)
    return buf.value, exe


class WindowTracker:
    """Remembers the last window you used that is not hers: when you ask her to look,
    her own input bar or menu is in front, not what you meant."""

    def __init__(self):
        self.hwnd = None

    def tick(self):
        if not _user32:
            return
        hwnd = _user32.GetForegroundWindow()
        if not hwnd:
            return
        pid = wintypes.DWORD()
        _user32.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
        if pid.value == os.getpid():
            return
        title, _ = window_info(hwnd)
        if title.strip() and title not in ("Program Manager", "任务切换", "Task Switching"):
            self.hwnd = hwnd


def _window_rect(hwnd):
    """The window's visible bounds in physical pixels (without the invisible resize border)."""
    rect = wintypes.RECT()
    try:
        ctypes.windll.dwmapi.DwmGetWindowAttribute(hwnd, 9, ctypes.byref(rect), ctypes.sizeof(rect))
    except OSError:
        _user32.GetWindowRect(hwnd, ctypes.byref(rect))
    return rect.left, rect.top, rect.right, rect.bottom


def _tidy(text):
    lines, seen = [], set()
    for line in text.splitlines():
        line = line.strip()
        if line and line not in seen:
            seen.add(line)
            lines.append(line)
    return "\n".join(lines)


def _ocr(hwnd):
    from PIL import ImageGrab
    left, top, right, bottom = _window_rect(hwnd)
    if right - left < 20 or bottom - top < 20:
        return ""
    image = ImageGrab.grab(bbox=(left, top, right, bottom), all_screens=True)
    path = os.path.join(tempfile.gettempdir(), "atri_screen.png")
    image.save(path)
    try:
        text = _powershell("ocr", OCR_SCRIPT, [path], timeout=30)
    finally:
        try:
            os.remove(path)  # the screenshot is not kept
        except OSError:
            pass
    # Windows OCR puts a space between Chinese characters.
    return re.sub(r"(?<=[一-鿿，。！？：；、“”（）]) (?=[一-鿿，。！？：；、“”（）])", "", text)


def read_window(hwnd, skip=None, image=False):
    """{"title", "exe", "text", "how", "image"} for the window, or {"error": ...}.
    image: also a screenshot of it (vision.py), else "image" is None."""
    if not _user32 or not hwnd or not _user32.IsWindow(hwnd):
        return {"error": "没找到主人正在用的窗口（先点一下想让我看的窗口）。"}
    title, exe = window_info(hwnd)
    for word in skip if skip is not None else DEFAULT_SKIP:
        if word and (word.lower() in title.lower() or word.lower() in exe.lower()):
            return {"error": f"「{title}」看起来是密码或付款之类的窗口，按设置不看。"}
    if _user32.IsIconic(hwnd):
        return {"error": f"「{title}」最小化了，看不到内容。"}
    how, text, shot = "窗口文字", "", None
    if image:
        import vision
        try:
            shot = vision.window_shot(_window_rect(hwnd))
        except (OSError, ValueError) as e:
            print(f"[screen] screenshot failed: {e}")
    try:
        text = _tidy(_powershell("uia", UIA_SCRIPT, [hwnd, MAX_CHARS * 2, UIA_SECONDS], timeout=UIA_SECONDS + 8))
    except (subprocess.TimeoutExpired, OSError) as e:
        print(f"[screen] UI Automation failed: {e}")
    if len(text) < MIN_UIA_CHARS and not shot:
        try:
            ocr = _tidy(_ocr(hwnd))
            if len(ocr) > len(text):
                how, text = "截图识字", ocr
        except (subprocess.TimeoutExpired, OSError, ValueError) as e:
            print(f"[screen] OCR failed: {e}")
    if len(text) > MAX_CHARS:
        text = text[:MAX_CHARS] + "\n……（后面省略）"
    return {"title": title, "exe": exe, "text": text, "how": how, "image": shot}


# ---------------------------------------------------------------- opening apps
DEFAULT_APPS = {
    "B站": {"open": "https://www.bilibili.com", "search": "https://search.bilibili.com/all?keyword={q}",
           "aliases": ["b站", "bilibili", "哔哩哔哩", "哔哩"]},
}


def find_app(apps, name):
    """The configured app whose name or alias matches, as (name, entry), or (None, None)."""
    key = re.sub(r"\s", "", str(name or "")).lower()
    for app, entry in apps.items():
        names = [app] + list((entry or {}).get("aliases") or [])
        if any(re.sub(r"\s", "", n).lower() == key for n in names):
            return app, entry or {}
    for app, entry in apps.items():  # "打开b站首页" -> B站
        names = [app] + list((entry or {}).get("aliases") or [])
        if any(re.sub(r"\s", "", n).lower() in key for n in names):
            return app, entry or {}
    return None, None


def web_address(url):
    """An http(s) address from what the model gave ("zhihu.com" -> "https://zhihu.com"),
    or "" if it is anything else (file:, javascript:, ms-settings: ... are never opened)."""
    import urllib.parse
    url = str(url or "").strip()
    if not url:
        return ""
    if not re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*://", url):
        if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:(?!\d)", url):
            return ""  # some other scheme, like ms-settings: or javascript:
        url = "https://" + url
    parts = urllib.parse.urlsplit(url)
    if parts.scheme not in ("http", "https") or not parts.hostname or " " in parts.netloc:
        return ""
    return url


def open_app(apps, name, query="", url="", any_program=False):
    """Open an app or site from the list (searching in it if it has a search address), or
    any web page by its address. Programs only ever come from the list."""
    import urllib.parse
    app, entry = find_app(apps, name)
    if not app:
        address = web_address(url) or web_address(name if "." in str(name or "") else "")
        if not address and any_program:  # only with computer_control on
            import desktop  # any program the Start menu lists
            found = desktop.find_program(name)
            if found:
                desktop.start_program(found[1])
                return (f"已经在主人的电脑上打开了「{found[0]}」。你看不到打开后的样子，只说打开好了就行；"
                        "要在里面做事得用 use_computer。")
        if not address:
            return (f"「{name}」不在程序列表里（{'、'.join(apps) or '无'}）。如果是网站，"
                    "请带上它的完整网址（url）再打开；程序只能打开列表里的，主人可以在 config.yaml 的 apps 里加。")
        webbrowser.open(address)
        time.sleep(0.2)
        return (f"已经在主人的浏览器里打开了 {address}。你看不到打开后的页面，"
                "不要说页面上有什么，只说打开好了就行。")
    target = entry.get("open", "")
    query = str(query or "").strip()
    if query and entry.get("search"):
        target = entry["search"].format(q=urllib.parse.quote(query))
    if not target:
        return f"{app} 没有设置要打开什么。"
    if re.match(r"https?://", target):
        webbrowser.open(target)
    else:
        os.startfile(os.path.expandvars(target))  # noqa: S606 - only targets from the user's config
    time.sleep(0.2)
    searched = f"，在里面搜索了「{query}」" if query and entry.get("search") else ""
    return (f"已经在主人的电脑上打开了{app}{searched}。你看不到打开后的页面，"
            "不要说搜到了什么或页面上有什么，只说打开好了就行。")
