"""她的家: what stays from one visit to the next (data/home/life.json): the dress she wears, the
last picture on the easel, her letters, and whether she has been there before. All she wrote is also kept to read in data/home/小本子.md."""
import json
import os
import time

import safe_file

NAMES = {"letter": "给主人的信", "bottle": "漂流瓶"}


class Life:
    def __init__(self, folder):
        self.folder = folder
        self.path = os.path.join(folder, "life.json")
        self.outfit, self.picture, self.title, self.letters = "sailor", None, "", []
        self.seen = False  # she has been there before
        self.last = 0.0    # when she was there last (passing.py)
        try:
            with open(self.path, encoding="utf-8") as f:
                d = json.load(f)
            self.outfit, self.picture = d.get("outfit", "sailor"), d.get("picture")
            self.title, self.letters = d.get("title", ""), list(d.get("letters", []))
            self.seen, self.last = bool(d.get("seen")), float(d.get("last") or 0)
        except (OSError, ValueError, AttributeError):
            pass

    def save(self):
        safe_file.write_json(self.path, {"outfit": self.outfit, "picture": self.picture, "title": self.title, "letters": self.letters[-5:],
                                         "seen": self.seen, "last": self.last})

    def made(self, what, more):
        """Something she wrote or painted is finished."""
        if more.get("picture"):
            self.picture, self.title = more["picture"], more.get("title", "")
        text = more.get("text", "")
        if text and what in NAMES:
            stamp = time.strftime("%Y-%m-%d %H:%M")
            if what == "letter":
                self.letters = [*self.letters, f"{text}\n\n{stamp}"][-5:]
            os.makedirs(self.folder, exist_ok=True)
            with open(os.path.join(self.folder, "小本子.md"), "a", encoding="utf-8") as f:
                f.write(f"## {stamp} {NAMES[what]}\n\n{text}\n\n")
        self.save()
