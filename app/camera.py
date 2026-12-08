"""偶尔用摄像头看看你: one frame now and then, turned into a short description on this
computer (OpenCV face, eye and smile detectors). With vision on (vision.py) the frame
itself goes to the chat model too, with that one request; it is never saved, and the
camera is opened only for the moment it takes to grab a frame.

Where your face usually is depends on where the camera sits, so "close to the screen" and
"head down" are judged against your own usual position, learned over the glances."""
import time

try:
    import cv2
except ImportError:  # optional: the menu item says it needs opencv-python
    cv2 = None

WARMUP_FRAMES = 8   # the first frames are dark while the camera adjusts its exposure
DARK = 50           # mean brightness (0-255) below which the room counts as dark
BASELINE_AFTER = 3  # glances with a face before "closer / lower than usual" is judged


def available():
    return cv2 is not None


def _cascade(name):
    return cv2.CascadeClassifier(cv2.data.haarcascades + name)


def grab(index=0):
    """One frame from camera `index` (BGR array), or raises RuntimeError."""
    if cv2 is None:
        raise RuntimeError("需要先安装 opencv-python")
    cap = cv2.VideoCapture(index, cv2.CAP_DSHOW)
    try:
        if not cap.isOpened():
            raise RuntimeError("打不开摄像头（没有摄像头，或者被别的程序占用了）")
        frame = None
        for _ in range(WARMUP_FRAMES):
            ok, img = cap.read()
            if ok:
                frame = img
            time.sleep(0.03)
        if frame is None:
            raise RuntimeError("摄像头没有画面")
        return frame
    finally:
        cap.release()


def look(frame):
    """Measurements of one frame: faces, the main face's size and height (fractions of the
    frame), eyes found, smiling, dark, profile, cat."""
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    h, w = gray.shape
    dark = float(gray.mean()) < DARK
    gray = cv2.equalizeHist(gray)
    size = (w // 12, w // 12)
    faces = _cascade("haarcascade_frontalface_default.xml").detectMultiScale(
        gray, scaleFactor=1.1, minNeighbors=6, minSize=size)
    seen = {"faces": len(faces), "dark": dark, "profile": False, "cat": False,
            "size": None, "height": None, "eyes": None, "smiling": False}
    if not len(faces):
        seen["profile"] = len(_cascade("haarcascade_profileface.xml").detectMultiScale(
            gray, scaleFactor=1.1, minNeighbors=6, minSize=size)) > 0
        seen["cat"] = len(_cascade("haarcascade_frontalcatface_extended.xml").detectMultiScale(
            gray, scaleFactor=1.1, minNeighbors=8, minSize=(w // 14, w // 14))) > 0
        return seen
    x, y, fw, fh = (int(v) for v in max(faces, key=lambda f: f[2] * f[3]))
    seen["size"], seen["height"] = fw / w, (y + fh / 2) / h
    face = gray[y:y + fh, x:x + fw]
    if not dark:  # in the dark the detectors miss eyes and smiles that are there
        seen["eyes"] = len(_cascade("haarcascade_eye_tree_eyeglasses.xml").detectMultiScale(
            face[: fh // 2], scaleFactor=1.1, minNeighbors=5, minSize=(fw // 10, fw // 10)))
        seen["smiling"] = len(_cascade("haarcascade_smile.xml").detectMultiScale(
            face[fh // 2:], scaleFactor=1.7, minNeighbors=22, minSize=(fw // 4, fh // 10))) > 0
    return seen


class Glancer:
    """Remembers your usual face size and height (in `state`, a dict saved by the caller)."""

    def __init__(self, state, index=0):
        self.state, self.index = state, index

    def glance(self, image=False):
        """Grab, look and describe: (description, seen). Raises RuntimeError.
        image: seen["image"] is the frame for the model (vision.py), else None."""
        frame = grab(self.index)
        seen = look(frame)
        if image:
            import vision
            seen["image"] = vision.camera_frame(frame)
        else:
            seen["image"] = None
        text = self.describe(seen)
        if seen["size"] is not None:
            self._learn(seen)
        return text, seen

    def _learn(self, seen):
        base = self.state.setdefault("camera_baseline", {"n": 0, "size": seen["size"], "height": seen["height"]})
        rate = 0.5 if base["n"] < BASELINE_AFTER else 0.15
        for key in ("size", "height"):
            base[key] = round((1 - rate) * base[key] + rate * seen[key], 4)
        base["n"] += 1

    def describe(self, seen):
        """The glance as words for the model (rough guesses, phrased as such)."""
        dark = "，房间里很暗，只有屏幕的光" if seen["dark"] else ""
        if not seen["faces"]:
            if seen["profile"]:
                return "主人在座位上，但侧着脸，没有在看屏幕" + dark
            if seen["cat"]:
                return "主人不在镜头前，但镜头前好像有一只猫"
            return "主人不在镜头前，可能离开座位了" + dark
        bits = ["主人在电脑前"]
        if seen["faces"] > 1:
            bits.append(f"镜头里有 {seen['faces']} 个人，主人旁边好像有别人")
        base = self.state.get("camera_baseline")
        if base and base["n"] >= BASELINE_AFTER:
            if seen["size"] > base["size"] * 1.35:
                bits.append("脸比平时离屏幕近很多，像是凑近了在盯着看")
            elif seen["size"] < base["size"] * 0.7:
                bits.append("比平时坐得远，可能靠在椅背上")
            if seen["height"] > base["height"] + 0.15:
                bits.append("头比平时低，可能在看手机或者趴着")
        if seen["eyes"] == 0:
            bits.append("好像没怎么睁眼，可能很困或者在闭眼休息")
        if seen["smiling"]:
            bits.append("好像在笑")
        return "，".join(bits) + dark
