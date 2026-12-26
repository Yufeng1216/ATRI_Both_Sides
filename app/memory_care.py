"""Looking after a memory file (memories.py): it is whole, there is yesterday's copy of it, and what goes in is what was really said.

guard(path) before it is opened: a file that is broken (the power went while it was written) is put aside and the copy of the
last good day takes its place. The copy is only ever used for that: a file you deleted stays deleted, and its copy goes too."""
import contextlib
import os
import re
import sqlite3
import time

DAY = 86400
SMALL = set("的了是在我你他她们这那有和也都就不很说着个一上下到去来要会没吗呢吧啊呀嗯哦")


def whole(path):
    try:
        with contextlib.closing(sqlite3.connect(path, timeout=10)) as db:
            return db.execute("PRAGMA quick_check").fetchone()[0] == "ok"
    except sqlite3.OperationalError:
        return True  # only busy: nothing is known against it
    except sqlite3.DatabaseError:
        return False


def guard(path):
    """What it did: "" (nothing), "copied", "restored", "lost" (broken, and no good copy)."""
    copy = path + ".bak"
    try:
        if not os.path.exists(path):
            if os.path.exists(copy):
                os.remove(copy)
            return ""
        if not whole(path):
            os.replace(path, f"{path}.broken")
            print(f"[memory] {os.path.basename(path)} was damaged")
            if os.path.exists(copy) and whole(copy):
                with contextlib.closing(sqlite3.connect(copy)) as a, contextlib.closing(sqlite3.connect(path)) as b:
                    a.backup(b)
                return "restored"
            return "lost"
        if os.path.exists(copy) and time.time() - os.path.getmtime(copy) < DAY:
            return ""
        with contextlib.closing(sqlite3.connect(path, timeout=10)) as a, contextlib.closing(sqlite3.connect(copy + ".tmp")) as b:
            a.backup(b)
        os.replace(copy + ".tmp", copy)
        return "copied"
    except (OSError, sqlite3.Error) as e:
        print(f"[memory] {type(e).__name__}")  # no copy today; the memory itself goes on
        return ""


def grounded(text, said, least=0.4):
    """Whether what is to be remembered can be heard in what was said: most of its telling characters occur there."""
    marks = {c for c in re.sub(r"\W", "", str(text).lower()) if c not in SMALL}
    return not marks or len(marks & set(str(said).lower())) / len(marks) >= least
