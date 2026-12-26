"""What the residents think with: Gemini Helium, low effort, through the agy program you are signed in to (agy_acp.py), whatever
ATRI herself runs on. It sees pictures, and says in a few words what was on them (resident_sight.py). When it does not answer, the DeepSeek model of `modes: cloud` takes over for a
while, with the same pictures; without that either they keep to their day.

    m.open("vivi", system); m.say("vivi", "text", [jpeg]); m.shut("vivi")     a conversation, remembered till it is shut
    m.once("decide", system, text)                                           one question"""
import json
import os
import re
import threading
import time

import requests

import resident_sight
import vision
from agy_acp import Agy
from brain import cloud_api_key
from cli_backend import CliError, find
from context_fold import Fold, told as folded

REST = 600   # s without Helium after a failure (out of quota, signed out)
IDLE = 900   # s after which the unused program is closed
FAILS = (CliError, OSError, requests.RequestException, KeyError, ValueError, TypeError, IndexError)


class Model:
    def __init__(self, config, folder):
        self.config, self.folder = config, folder
        self.set = {"model": "gemini-helium-low", "effort": "low"}
        self.lock, self.agy, self.rest_until, self.used = threading.RLock(), None, 0.0, 0.0
        self.talks = {}  # key: [system, messages, whether Helium has it, what no longer fits (for DeepSeek)]

    # ----- which -----
    def helium(self):
        with self.lock:
            if time.time() < self.rest_until or not find("agy"):
                return None
            if self.agy is None:
                self.agy = Agy(self.set["model"], self.set["effort"], "residents")
            self.used = time.time()
            return self.agy

    def cloud(self):
        c = {**self.config, **((self.config.get("modes") or {}).get("cloud") or {})}
        return c if c.get("api") == "openai" and cloud_api_key(self.config) else None

    def ready(self):
        return bool(self.helium() or self.cloud())

    def failed(self, e):
        print(f"[residents] Helium: {e}")
        self.rest_until = time.time() + REST
        self.close()

    def tidy(self):
        """Now and then: the program is not kept for nothing."""
        with self.lock:
            if self.agy and not self.talks and time.time() - self.used > IDLE:
                self.close()

    def close(self):
        with self.lock:
            agy, self.agy = self.agy, None
        if agy:
            threading.Thread(target=agy.close).start()  # not a daemon: quitting waits till agy has forgotten the talks

    # ----- asking -----
    def once(self, kind, system, text, images=()):
        agy = self.helium()
        if agy:
            try:
                answer, usage = agy.once(system + (resident_sight.IN_JSON if images else ""), text, images)
                self.count(kind, usage, len(images))
                if answer:
                    return answer
            except (CliError, OSError) as e:
                self.failed(e)
        return self._cloud(kind, [{"role": "system", "content": system}, {"role": "user", "content": text}], images, resident_sight.IN_JSON)

    def open(self, key, system):
        self.shut(key)
        self.talks[key] = [system, [], False, Fold(lambda messages: "\n".join(f"{'对方' if m['role'] == 'user' else '我'}：{m['content'][:300]}" for m in messages))]
        agy = self.helium()
        if agy:
            try:
                agy.begin(key, system)
                self.talks[key][2] = True
            except (CliError, OSError) as e:
                self.failed(e)

    def say(self, key, text, images=()):
        talk = self.talks[key]
        talk[1].append({"role": "user", "content": text})
        answer, agy = "", self.helium() if talk[2] else None
        if agy:
            try:
                answer, usage = agy.say(key, text + (resident_sight.IN_TALK if images else ""), images)
                self.count("talk", usage, len(images))
            except (CliError, OSError) as e:
                self.failed(e)
        if not answer:
            talk[2] = False
            earlier, last = talk[3].window(talk[1], 24)
            answer = self._cloud("talk", [{"role": "system", "content": talk[0] + folded(earlier)}, *last], images, resident_sight.IN_TALK)
            talk[3].later(talk[1], 24, lambda system, words: self._cloud("fold", [{"role": "system", "content": system}, {"role": "user", "content": words}]))
        talk[1].append({"role": "assistant", "content": answer})
        return answer

    def shut(self, key):
        talk = self.talks.pop(key, None)
        with self.lock:
            agy = self.agy
        if talk and talk[2] and agy:
            threading.Thread(target=agy.end, args=(key,)).start()

    def _cloud(self, kind, messages, images=(), ask=""):
        """images go with the last message only, and `ask` with them: what was on them is to be told."""
        c = self.cloud()
        if not c:
            raise CliError("没有可用的模型")
        if images:
            last = messages[-1]
            messages = [*messages[:-1], {**last, "content": [{"type": "text", "text": last["content"] + ask}, *({"type": "image_url", "image_url": {"url": vision.data_url(i)}} for i in images)]}]
        body = {"model": c["chat_model"], "messages": messages, "stream": False, "max_tokens": 3000, "thinking": {"type": "enabled"}, "reasoning_effort": self.set["effort"]}
        r = requests.post(c["chat_url"], json=body, headers={"Authorization": f"Bearer {cloud_api_key(self.config)}"}, timeout=(5, 40))
        r.raise_for_status()
        data = r.json()
        u = data.get("usage") or {}
        self.count(kind, {"inputTokens": u.get("prompt_tokens"), "outputTokens": u.get("completion_tokens"), "cachedReadTokens": u.get("prompt_cache_hit_tokens")}, len(images), "deepseek")
        return re.sub(r"<think>.*?</think>", "", data["choices"][0]["message"].get("content") or "", flags=re.S).strip()

    def count(self, kind, usage, pictures=0, model="helium"):
        """usage.json: day by day, how many questions of each kind and what they took."""
        path, day = os.path.join(self.folder, "usage.json"), time.strftime("%Y-%m-%d")
        with self.lock:
            try:
                with open(path, encoding="utf-8") as f:
                    days = json.load(f)
            except (OSError, ValueError):
                days = {}
            d = days.setdefault(day, {}).setdefault(model, {})
            for key, n in ((kind, 1), ("pictures", pictures), ("tokens_in", usage.get("inputTokens")), ("tokens_in_cached", usage.get("cachedReadTokens")), ("tokens_out", usage.get("outputTokens"))):
                d[key] = d.get(key, 0) + int(n or 0)
            os.makedirs(self.folder, exist_ok=True)
            with open(path, "w", encoding="utf-8") as f:
                json.dump(dict(list(days.items())[-60:]), f, ensure_ascii=False, indent=1)


def object_in(text):
    """The JSON object in a model's answer, or {}."""
    m = re.search(r"\{.*\}", text or "", re.S)
    try:
        out = json.loads(m.group(0)) if m else {}
    except ValueError:
        out = {}
    return out if isinstance(out, dict) else {}
