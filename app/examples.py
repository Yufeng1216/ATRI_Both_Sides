"""Shown rather than told: a few short exchanges stand in the prompt, for ATRI (personas/*.md) and for the residents (`talks` in
home/residents/<id>.json) alike. Not all of them at once and not always the same, or they come back word for word."""
import random
import re
import time

BLOCK = re.compile(r"^(【例子[^】\n]*】[^\n]*?)每次 (\d+) 组([^\n]*)\n((?:- [^\n]*(?:\n|$))+)", re.M)


def some(items, n, seed):
    """n of them, in their own order; the same ones for the same seed."""
    chosen = sorted(random.Random(str(seed)).sample(range(len(items)), min(n, len(items))))
    return [items[i] for i in chosen]


def persona(text, day=None):
    """The persona with the examples of the day: one choice a day, so the prompt the model has cached stays good till tomorrow."""
    day = day or time.strftime("%Y-%m-%d")
    return BLOCK.sub(lambda m: f"{m[1]}{m[3]}\n" + "\n".join(some(m[4].strip().split("\n"), int(m[2]), day)) + "\n", text + "\n").strip()
