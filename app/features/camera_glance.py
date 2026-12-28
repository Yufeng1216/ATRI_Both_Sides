"""偶尔用摄像头看看我: every 20-40 minutes one camera frame, described on this computer
(camera.py) and given to her as a sentence; with vision on (vision.py) she sees the frame
itself too. Nothing is saved."""
import random
import threading
import time

from PyQt5.QtCore import pyqtSignal

import camera
import vision

from .base import Behavior, guarded


class CameraGlance(Behavior):
    key = "camera_glance"
    label = "偶尔用摄像头看看我"
    part = "looks"
    at_desk = True
    interval = 30000
    said_on = "开（每二三十分钟看一眼，画面不保存）"
    said_off = "关"
    bubble_on = "那萝卜子偶尔会偷偷看主人一眼哦~"
    bubble_off = "好吧，不看了……"
    GLANCE_MINUTES = (20, 40)
    AWAY_MINUTES = 10  # gone this long, and she says welcome back

    seen = pyqtSignal(str, object)  # description, measurements (None: an error message)

    def __init__(self, host, config):
        super().__init__(host)
        self.glancer = camera.Glancer(host.state, int(config.get("camera_index", 0)))
        self.vision = vision.enabled(config)
        self.next_glance = time.time() + 120
        self.away_since = None  # when a glance last found the seat empty
        self.seen.connect(self._on_seen)

    def available(self):
        return camera.available()

    def missing(self):
        return "摄像头需要 opencv-python：在 venv 里运行 pip install opencv-python==4.10.0.84。"

    def on_switched(self):
        if self.enabled:
            self.next_glance = time.time() + 60

    def tick(self):
        h = self.host
        if h.on_call() or not h.visible() or h.busy():
            return
        now = time.time()
        if now < self.next_glance:
            return
        self.next_glance = now + random.uniform(*self.GLANCE_MINUTES) * 60

        def work():
            try:
                text, seen = self.glancer.glance(image=self.vision)
            except Exception as e:  # noqa: BLE001 - no camera, busy camera...
                text, seen = str(e), None
            self.seen.emit(text, seen)

        threading.Thread(target=work, daemon=True).start()

    @guarded
    def _on_seen(self, text, seen):
        if seen is None:
            print(f"[camera] {text}")
            return
        self.host.save_state()  # the learned usual position
        now = time.time()
        if not seen["faces"] and not seen["profile"]:
            self.away_since = self.away_since or now
            if not seen["cat"]:
                return  # nobody to talk to
        back = self.away_since is not None and seen["faces"] and now - self.away_since > self.AWAY_MINUTES * 60
        if seen["faces"] or seen["profile"]:
            self.away_since = None
        if not self.host.floor.free(quiet=90, during_call=True):
            return
        if text == "主人在电脑前" and not back and random.random() < 0.7:
            return  # nothing worth a remark
        if back:
            what = "主人离开了一阵子，刚刚回到电脑前。" + text
            ask = "欢迎主人回来，可以好奇地问问他刚才去干嘛了。"
        else:
            what = text
            ask = "根据看到的，用一两句话自然地关心、吐槽或者搭话（看到的不一定准，别说得太肯定）。"
        images = [seen["image"]] if seen.get("image") else None
        shot = "这一眼的画面附在后面，以画面为准，" if images else ""
        self.host.floor.speak(f"（你刚刚偷偷用摄像头看了主人一眼，粗略判断：{what}。{shot}{ask}"
                              "可以承认是偷看的，但不要说“检测”“系统提示”这类词。）",
                              record_as=f"（萝卜子偷偷看了主人一眼：{what}）", kind="camera", images=images)
