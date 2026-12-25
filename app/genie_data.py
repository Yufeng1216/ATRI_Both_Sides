"""What her voice needs besides her own model: GenieData, about 1 GB, from Genie-TTS's repository on Hugging Face (setup.bat runs this).
Genie's own download leaves out RoBERTa, with which her Chinese sounds natural. What is there already is kept; an interrupted
download may simply be run again. No account is used. HF_ENDPOINT may name a mirror."""
import hashlib
import os
import sys
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = (os.environ.get("HF_ENDPOINT") or "https://huggingface.co").rstrip("/")
REPO, VERSION = "High-Logic/Genie", "52b17272e0"
PARTS = {"GenieData/": "GenieData/", "GenieData(Optional)/": "GenieData/"}  # there -> here
NEEDED = ("chinese-hubert-base/chinese-hubert-base.onnx", "speaker_encoder.onnx", "G2P/ChineseG2P/opencpop-strict.txt")


def there(root=ROOT):
    """Enough of it to speak."""
    return all(os.path.isfile(os.path.join(root, "GenieData", p)) for p in NEEDED)


def words():
    """Genie cuts Chinese into words with jieba_fast, which needs a C++ compiler to install; jieba finds the same words."""
    try:
        import jieba_fast  # noqa: F401
    except ImportError:
        import jieba
        import jieba.posseg
        sys.modules["jieba_fast"], sys.modules["jieba_fast.posseg"] = jieba, jieba.posseg


def wanted(get):
    """(address, place, size, sha256 or "") of every file."""
    r = get(f"{SITE}/api/models/{REPO}/tree/{VERSION}?recursive=true", timeout=30)
    r.raise_for_status()
    for f in r.json():
        for far, near in PARTS.items():
            if f["type"] == "file" and f["path"].startswith(far):
                yield (f"{SITE}/{REPO}/resolve/{VERSION}/{quote(f['path'])}", near + f["path"][len(far):], f["size"], (f.get("lfs") or {}).get("oid", ""))


def fetch(get, address, path, size, sha):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    seen, n = hashlib.sha256(), 0
    with get(address, stream=True, timeout=60) as r, open(path + ".part", "wb") as f:
        r.raise_for_status()
        for piece in r.iter_content(1 << 20):
            f.write(piece)
            seen.update(piece)
            n += len(piece)
    if n != size or (sha and seen.hexdigest() != sha):
        os.remove(path + ".part")
        raise OSError(f"{os.path.basename(path)} arrived damaged")
    os.replace(path + ".part", path)


def complete(root=ROOT, get=None):
    """Fetch what is missing; how many files came."""
    if get is None:
        import requests
        get = requests.get
    came = 0
    for address, place, size, sha in list(wanted(get)):
        path = os.path.join(root, place)
        if os.path.isfile(path):
            continue
        print(f"  {place}  {size / 1e6:.1f} MB", flush=True)
        fetch(get, address, path, size, sha)
        came += 1
    return came


if __name__ == "__main__":
    try:
        print(f"  {complete()} files fetched, GenieData is complete.")
    except Exception as e:  # noqa: BLE001
        print(f"  [ERROR] {type(e).__name__}: {str(e)[:200]}")
        sys.exit(1)
