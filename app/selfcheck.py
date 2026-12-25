"""Start-up check for installed versions that are known to break her.

Installing one package can quietly upgrade a shared one: opencv-python 4.11+ pulls in
numpy 2, and onnxruntime 1.18 (speech synthesis) then fails to load, so she goes silent.
This reads the installed packages' own requirements (no imports, takes milliseconds)."""
from importlib import metadata

# Packages whose numpy requirement matters, and what stops working without them.
NEEDS_NUMPY = {
    "onnxruntime": "语音合成",
    "onnxruntime-gpu": "语音合成",
    "sherpa-onnx": "语音识别",
    "opencv-python": "摄像头",
}


def problems():
    """Readable lines, one per conflict; empty when everything fits."""
    try:
        from packaging.requirements import Requirement
        numpy = metadata.version("numpy")
    except Exception:  # noqa: BLE001 - nothing to compare against
        return []
    found = []
    for dist, feature in NEEDS_NUMPY.items():
        try:
            requires = metadata.requires(dist) or []
        except metadata.PackageNotFoundError:
            continue
        for line in requires:
            req = Requirement(line)
            if req.name.lower() != "numpy" or (req.marker and not req.marker.evaluate()):
                continue
            if not req.specifier.contains(numpy, prereleases=True):
                found.append(f"{feature}可能用不了：{dist} 需要 numpy{req.specifier}，但现在装的是 {numpy}。"
                             f"在 venv 里运行 pip install --no-deps -r requirements.txt 可以恢复。")
    return found


if __name__ == "__main__":
    print("\n".join(problems()) or "ok")
