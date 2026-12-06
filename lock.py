"""密码锁: only someone who knows the password can talk to her.

Only a salted PBKDF2 hash is kept (data/lock.json), never the password. This keeps
other people at your computer from chatting with her or opening the history, memory
and diary from her menu; it does not encrypt the files in data/. Forgot it? Quit her
and delete data/lock.json."""
import hashlib
import hmac
import json
import os
import time

LOCK_FILE = "data/lock.json"
ROUNDS = 200_000
MAX_TRIES = 3       # wrong passwords in a row ...
WAIT_AFTER = 30.0   # ... then wait this many seconds before the next try


def _hash(password, salt, rounds):
    return hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, rounds).hex()


class PasswordLock:
    def __init__(self, path=LOCK_FILE):
        self.path = path
        self.wrong = 0
        self.blocked_until = 0.0

    def _load(self):
        try:
            with open(self.path, encoding="utf-8") as f:
                data = json.load(f)
            return data if data.get("hash") and data.get("salt") else None
        except (OSError, ValueError):
            return None

    def is_set(self):
        return self._load() is not None

    def set(self, password):
        salt = os.urandom(16)
        data = {"salt": salt.hex(), "rounds": ROUNDS, "hash": _hash(password, salt, ROUNDS)}
        os.makedirs(os.path.dirname(self.path) or ".", exist_ok=True)
        with open(self.path, "w", encoding="utf-8") as f:
            json.dump(data, f)

    def clear(self):
        if os.path.exists(self.path):
            os.remove(self.path)

    def wait_left(self):
        """Seconds until another try is allowed (0: now)."""
        return max(0.0, self.blocked_until - time.time())

    def check(self, password):
        data = self._load()
        if data is None:
            return True
        if self.wait_left() > 0:
            return False
        ok = hmac.compare_digest(
            _hash(password, bytes.fromhex(data["salt"]), int(data.get("rounds", ROUNDS))), data["hash"])
        if ok:
            self.wrong = 0
        else:
            self.wrong += 1
            if self.wrong >= MAX_TRIES:
                self.wrong = 0
                self.blocked_until = time.time() + WAIT_AFTER
        return ok
