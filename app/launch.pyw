"""Starts her without a black window: pythonw app/launch.pyw (gui.bat, the desktop shortcut). What she prints goes to data/gui.log.
The console python runs in is there but hidden, so that the programs she calls do not each open one of their own."""
import os
import subprocess
import sys

import moved

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
python = os.path.join(root, "venv", "Scripts", "python.exe")
moved.settle(os.path.join(root, "venv"))
os.makedirs(os.path.join(root, "data"), exist_ok=True)
with open(os.path.join(root, "data", "gui.log"), "w", encoding="utf-8") as log:
    subprocess.Popen([python if os.path.exists(python) else sys.executable, "-u", os.path.join("app", "gui.py"), *sys.argv[1:]],
                     cwd=root, stdin=subprocess.DEVNULL, stdout=log, stderr=subprocess.STDOUT, creationflags=0x08000000)  # CREATE_NO_WINDOW
