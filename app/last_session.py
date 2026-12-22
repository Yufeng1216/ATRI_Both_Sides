"""The talk of a session that is over, until it has gone into her diary and long-term memory.

The chat is put here first and cleared at once; the writing comes after. So whatever ends the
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
                self._save(self._load() + [{"messages": messages, "diary": False}])

    def finish(self, write_diary, update_memory):
        """Both take the messages; update_memory returns whether it worked, write_diary
        the entry ("" = none: tried again only if the memory update failed too). Returns whether nothing is left to do."""
        with self.busy:
            while True:
                with self.lock:
                    sessions = self._load()
                if not sessions:
                    return True
                first = sessions[0]
                diary = None
                if not first["diary"]:
                    diary = threading.Thread(target=self._diary, args=(write_diary, first["messages"]), daemon=True)
                    diary.start()
                ok = update_memory(first["messages"])
                if diary:
                    diary.join()
                if not ok:
                    return False
                with self.lock:
                    self._save(self._load()[1:])

    def _diary(self, write_diary, messages):
        if not write_diary(messages):
            return
        with self.lock:  # noted at once, so a retry does not write the same day twice
            sessions = self._load()
            if sessions:
                sessions[0]["diary"] = True
                self._save(sessions)
