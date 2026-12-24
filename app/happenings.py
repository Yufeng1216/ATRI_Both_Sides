"""What really happened among the people of Home (data/home/world.db): the program writes it down when it is over, never a model.
Each happening has an id of its own; telling of it twice (a retry, a restart) changes nothing. What each of them makes of it
stands in their own memory, with the same id."""
import json
import os
import sqlite3
import threading
import time


class Happenings:
    def __init__(self, path):
        self.path, self.lock = path, threading.Lock()
        os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
        self._do("CREATE TABLE IF NOT EXISTS happening (id TEXT PRIMARY KEY, at REAL, kind TEXT, place TEXT, weather TEXT, who TEXT, what TEXT, result TEXT)")

    def _do(self, sql, args=()):
        with self.lock:
            db = sqlite3.connect(self.path, timeout=10)
            db.row_factory = sqlite3.Row
            try:
                with db:
                    c = db.execute(sql, args)
                    return c.fetchall() if c.description else c.rowcount
            finally:
                db.close()

    def add(self, event, kind, who, what, place="", weather="", result="", at=None):
        """True the first time."""
        return self._do("INSERT OR IGNORE INTO happening VALUES (?,?,?,?,?,?,?,?)",
                        (event, at or time.time(), kind, place, weather, json.dumps(list(who), ensure_ascii=False), what, result)) > 0

    def last(self, n=20):
        return [{**dict(r), "who": json.loads(r["who"])} for r in self._do("SELECT * FROM happening ORDER BY at DESC LIMIT ?", (n,))][::-1]
