"""Background Genie-TTS worker: synthesizes sentences one by one as they stream in."""

import glob
import hashlib
import random
import shutil
import os
import queue
import re
import tempfile
import threading
import time
import traceback

from brain import has_speakable, strip_tags

AUDIO_DIR = os.path.join(tempfile.gettempdir(), "atri_tts")
CACHE_DIR = os.path.join("data", "voice_cache")

# Short lines played the moment she starts a web search, so there is no dead air.
# Synthesised once in the background and cached.
FILLERS = ["等一下哦，萝卜子去查查~", "让我看看哦~", "唔，我找找看……", "稍等一下下，马上就好~"]

_ALLOWED = re.compile(
    r"[^一-鿿぀-ヿA-Za-z0-9，。！？、；：,.!?…—\s]"
)


def clean_for_tts(text):
    """Strip avatar tags, stage directions, emoticons and symbols TTS would mangle."""
    text = strip_tags(text)
    text = re.sub(r"(https?://|www\.)\S+", "", text)  # never read web addresses aloud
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
        key = f"{config.get('character_name')}|{config.get('ref_audio_path')}"
        self.cache_tag = hashlib.md5(key.encode("utf-8")).hexdigest()[:8]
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

    def _filler_path(self, i):
        return os.path.join(CACHE_DIR, f"filler_{self.cache_tag}_{i}.wav")

    def filler(self, gen_id):
        """Play a cached 'let me look that up' line right away. Returns True if one played."""
        if not (self.enabled and self.ready):
            return False
        ready = [p for p in (self._filler_path(i) for i in range(len(FILLERS))) if os.path.isfile(p)]
        if not ready:
            return False
        path = os.path.join(AUDIO_DIR, f"tts_filler_{int(time.time() * 1000)}.wav")
        shutil.copyfile(random.choice(ready), path)  # playback deletes its file when done
        self.on_audio(gen_id, path, "", [])
        return True

    def _make_missing_filler(self):
        """Synthesise one missing filler clip. Called only when nothing else is queued."""
        for i, text in enumerate(FILLERS):
            path = self._filler_path(i)
            if os.path.isfile(path):
                continue
            os.makedirs(CACHE_DIR, exist_ok=True)
            tmp = path + ".tmp.wav"
            try:
                self._client.stop_event.clear()
                self._genie.tts(self.config["character_name"], text,
                                play=False, split_sentence=False, save_path=tmp)
                os.replace(tmp, path)
            except Exception:  # noqa: BLE001 - fillers are optional
                traceback.print_exc()
                _remove(tmp)
            return True
        return False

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
            try:
                gen_id, text, expression, actions = self.queue.get(timeout=2.0)
            except queue.Empty:
                if self.enabled and self.ready:
                    self._make_missing_filler()
                continue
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
