"""The folder was renamed, moved or copied to another computer: its Python still looks for its parts at the old place
("home" in venv/pyvenv.cfg). Only for a venv that carries all of Python itself; one that setup.bat made needs the Python it was made with.
And Qt does not find its own plugins under a path with Chinese in it: it is told.
Import this before PyQt5: Qt brings an old C++ runtime (msvcp140.dll), and whichever is loaded first is everybody's. With the old one
onnxruntime (her voice, the residents') does not load; so Windows' own comes first. And before numpy: its and scipy's OpenBLAS each
set aside 30 MB for every core, 0.9 GB in all, for sums she never has."""
import ctypes
import os
import re

os.environ.setdefault("OPENBLAS_NUM_THREADS", "2")
if os.name == "nt":
    for _dll in ("vcruntime140.dll", "vcruntime140_1.dll", "msvcp140.dll", "msvcp140_1.dll"):
        try:
            ctypes.WinDLL(os.path.join(os.environ.get("SystemRoot", r"C:\Windows"), "System32", _dll))
        except OSError:  # Windows has none: Qt's then
            pass


def settle(venv):
    """True if the old place had to be put right."""
    here, cfg = os.path.join(venv, "Scripts"), os.path.join(venv, "pyvenv.cfg")
    try:
        with open(cfg, encoding="utf-8") as f:
            text = f.read()
        home = re.search(r"(?m)^home\s*=\s*(.*?)\s*$", text).group(1)
        whole = os.path.isfile(os.path.join(here, "_ssl.pyd")) and any(re.fullmatch(r"python3\d+\.zip", n) for n in os.listdir(here))
        if not whole or os.path.normcase(home) == os.path.normcase(here):
            return False
        old = home[:-len(r"\Scripts")] if home.lower().endswith(r"\scripts") else home
        with open(cfg + ".new", "w", encoding="utf-8") as f:
            f.write(text.replace(old, venv))
        os.replace(cfg + ".new", cfg)
        return True
    except (OSError, AttributeError, UnicodeDecodeError):
        return False


def application(args=()):
    """The QApplication, whatever the folder is called."""
    import PyQt5
    from PyQt5.QtCore import QCoreApplication
    from PyQt5.QtWidgets import QApplication
    QCoreApplication.addLibraryPath(os.path.join(os.path.dirname(PyQt5.__file__), "Qt5", "plugins"))
    return QApplication.instance() or QApplication(list(args))
