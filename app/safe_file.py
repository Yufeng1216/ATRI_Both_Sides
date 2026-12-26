"""Writing a file so that a power cut finds either the old one or the new one, never half of it: the new text is on the disk itself
(fsync) before it takes the old one's place. Without that Windows may keep the name and lose the content: a file full of zeros."""
import json
import os


def write(path, text):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path + ".tmp", "w", encoding="utf-8") as f:
        f.write(text)
        f.flush()
        os.fsync(f.fileno())
    os.replace(path + ".tmp", path)


def write_json(path, data):
    write(path, json.dumps(data, ensure_ascii=False, indent=1))


def damaged(text):
    """Cut off by the power going, not emptied by anybody."""
    return "\0" in text
