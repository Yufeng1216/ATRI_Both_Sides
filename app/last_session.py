"""The talk of a session that is over, until it has gone into her memory.

The chat is put here first and cleared at once; the remembering comes after. So whatever ends the
program (退出, a shutdown, a crash, a model that does not answer), the next start opens with an
empty chat, and what was not finished is finished then. The file is deleted when all is done."""
import json
import os
import threading


class LastSession:
    def __init__(self, path):
        self.path = path
        self.lock = threading.Lock()  # around the file
        self.busy = threading.Lock()  # one finish() at a time

    def _load(self):
        try:
            with open(self.path, "r", encoding="utf-8") as f:
                return json.load(f)
        except (OSError, ValueError):
            return []

    def _save(self, sessions):
        if not sessions:
            if os.path.exists(self.path):
                os.remove(self.path)
            return
        os.makedirs(os.path.dirname(self.path) or ".", exist_ok=True)
        tmp = self.path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(sessions, f, ensure_ascii=False, indent=1)
        os.replace(tmp, self.path)

    def add(self, messages):
        if messages:
            with self.lock:
                self._save(self._load() + [{"messages": messages}])

    def finish(self, update_memory):
        """update_memory takes the messages and returns whether it worked. Returns whether nothing is left to do."""
        with self.busy:
            while True:
                with self.lock:
                    sessions = self._load()
                if not sessions:
                    return True
                if not update_memory(sessions[0]["messages"]):
                    return False
                with self.lock:
                    self._save(self._load()[1:])
