"""Background Genie-TTS worker: synthesizes sentences one by one as they stream in."""

import glob
import os
import queue
import re
import tempfile
import threading
import time
import traceback

from brain import has_speakable, strip_tags

AUDIO_DIR = os.path.join(tempfile.gettempdir(), "atri_tts")

_ALLOWED = re.compile(
    r"[^一-鿿぀-ヿA-Za-z0-9，。！？、；：,.!?…—\s]"
)


def clean_for_tts(text):
    """Strip avatar tags, stage directions, emoticons and symbols TTS would mangle."""
    text = strip_tags(text)
    text = re.sub(r"[（(][^）)]*[）)]", "", text)  # (动作描写)
    text = re.sub(r"[~～]+", "", text)
    text = _ALLOWED.sub("", text)
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"([，。！？、；：,.!?…])[，。！？、；：,.!?…]+", r"\1", text)
    text = text.strip(" ，、；：,;:")
    return text if has_speakable(text) else ""


class Voice:
    def __init__(self, config, on_audio, on_status):
        """on_audio(gen_id, path, expression, actions) and on_status(msg) are called from the worker thread.

        path is "" for items that only carry avatar tags (or when voice is off); they still
        go through the queue so animations stay in order with the spoken sentences.
        """
        self.config = config
        self.on_audio = on_audio
        self.on_status = on_status
        self.queue = queue.Queue()
        self.ready = False
        self.enabled = bool(config.get("tts_enabled", True))
        self.current_gen = 0
        os.makedirs(AUDIO_DIR, exist_ok=True)
        for f in glob.glob(os.path.join(AUDIO_DIR, "*.wav")):
            try:
                os.remove(f)
            except OSError:
                pass
        threading.Thread(target=self._run, daemon=True).start()

    def say(self, gen_id, text, expression, actions):
        cleaned = clean_for_tts(text) if self.enabled else ""
        if not self.enabled:
            self.on_audio(gen_id, "", expression or "", list(actions))
            return
        self.queue.put((gen_id, cleaned, expression or "", list(actions)))

    def cancel_before(self, gen_id):
        """Drop queued sentences from requests older than gen_id."""
        self.current_gen = gen_id

    def _init_engine(self):
        import genie_tts as genie
        from genie_tts.Core.Inference import tts_client
        self._genie = genie
        self._client = tts_client
        name = self.config["character_name"]
        genie.load_character(name, self.config["onnx_model_dir"], language="chinese")
        genie.set_reference_audio(name, self.config["ref_audio_path"],
                                  self.config["ref_prompt_text"], language="chinese")
        self.ready = True
        print("TTS model loaded.")

    def _run(self):
        if not self.enabled:
            return
        try:
            self._init_engine()
        except Exception as e:  # noqa: BLE001
            traceback.print_exc()
            self.on_status(f"[语音] 初始化失败，将只显示文字：{e}")
            self.enabled = False

        while True:
            gen_id, text, expression, actions = self.queue.get()
            if gen_id < self.current_gen:
                continue
            if not self.enabled or not text:
                self.on_audio(gen_id, "", expression, actions)
                continue
            path = os.path.join(AUDIO_DIR, f"tts_{int(time.time() * 1000)}.wav")
            try:
                self._client.stop_event.clear()
                self._genie.tts(self.config["character_name"], text,
                                play=False, split_sentence=False, save_path=path)
            except Exception as e:  # noqa: BLE001
                traceback.print_exc()
                self.on_status(f"[语音] 生成失败：{e}")
                self.on_audio(gen_id, "", expression, actions)
                continue
            if gen_id < self.current_gen:
                _remove(path)
                continue
            if os.path.isfile(path) and os.path.getsize(path) > 0:
                self.on_audio(gen_id, path, expression, actions)
            else:
                self.on_audio(gen_id, "", expression, actions)


def _remove(path):
    try:
        os.remove(path)
    except OSError:
        pass
