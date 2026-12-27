"""What the residents think with: DeepSeek, the one of `modes: cloud` in config.yaml, or, while ATRI herself runs on a cloud model
over the same kind of address, that one. It sees pictures, and says in a few words what was on them (resident_sight.py). When it does
not answer, Gemini Helium takes over for a while, through the agy program you are signed in to (agy_acp.py), with the same pictures;
with "model": "gemini-helium-low" in home/residents/settings.json it is the other way round. Without either they keep to their day.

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

CLOUD = "deepseek"  # in settings.json: the cloud model first
HELIUM = "gemini-helium-low"
AGAIN = (requests.ConnectionError, requests.ConnectTimeout)  # as a rule nobody has heard the question then: it is asked once more
REST = 600   # s without a model after it failed (out of quota, signed out, no network)
IDLE = 900   # s after which the unused program is closed
FAILS = (CliError, OSError, requests.RequestException, KeyError, ValueError, TypeError, IndexError)


class Model:
    def __init__(self, config, folder):
        self.config, self.folder = config, folder
        self.set = {"model": CLOUD, "effort": "low"}
        self.choice = ""  # what you chose in 设置 → 居民模型: "api:<mode>", "agy:<mode>", or "" for what settings.json says
        self.cloud_rest = 0.0  # till then the cloud model is not asked
        self.lock, self.agy, self.rest_until, self.used = threading.RLock(), None, 0.0, 0.0
        self.web = requests.Session()  # the line stays open from one question to the next
        self.talks = {}  # key: [system, messages, whether Helium has it, what no longer fits (for DeepSeek)]

    # ----- which -----
    def choices(self):
        """[(what choose() takes, how it is called)]: the modes of config.yaml they can think with."""
        out, modes = [], self.config.get("modes") or {}
        for name, m in modes.items():
            if m.get("cli") == "agy":
                out.append((f"agy:{name}", m.get("label") or name))
            elif not m.get("cli") and m.get("api") == "openai":
                out.append((f"api:{name}", m.get("label") or name))
        if not any(k.startswith("agy:") for k, _ in out):
            out.append(("agy:", "Helium Low"))
        return out

    def now(self):
        """The one of choices() that counts."""
        known = [k for k, _ in self.choices()]
        if self.choice in known:
            return self.choice
        kind = "api:" if self.set["model"].startswith(CLOUD) else "agy:"
        return "api:cloud" if kind == "api:" and "api:cloud" in known else next((k for k in known if k.startswith(kind)), "")

    def missing(self, choice):
        """Why it cannot be used here, or ""."""
        if choice.startswith("agy:"):
            return "" if find("agy") else "没找到命令行程序 agy：先安装并登录 Antigravity"
        return "" if cloud_api_key(self.config) else "还没有云端 API key（config.yaml 里的 cloud_api_key）"

    def choose(self, choice):
        """From the next word on. A talk that is going on goes on, the new one is told what was said."""
        with self.lock:
            self.choice, self.cloud_rest, self.rest_until = choice, 0.0, 0.0
            for talk in self.talks.values():
                talk[2] = False
        self.close()

    def _by_cloud(self):
        return self.choice.startswith("api:") if self.choice else self.set["model"].startswith(CLOUD)

    def _agy_model(self):
        mode = (self.config.get("modes") or {}).get(self.choice[4:]) if self.choice.startswith("agy:") else None
        return (mode or {}).get("cli_model") or (HELIUM if self.set["model"].startswith(CLOUD) else self.set["model"])

    def cloud_first(self):
        return self._by_cloud() and time.time() > self.cloud_rest and bool(self.cloud())

    def helium(self):
        """The agy program, when it is its turn."""
        if self.cloud_first():
            return None
        with self.lock:
            if time.time() < self.rest_until or not find("agy"):
                return None
            if self.agy is None:
                self.agy = Agy(self._agy_model(), self.set["effort"], "residents")
            self.used = time.time()
            return self.agy

    def cloud(self):
        now = self.config
        mine = (now.get("modes") or {}).get(self.choice[4:]) if self.choice.startswith("api:") else None
        c = {**now, "cli": "", **mine} if mine else now if now.get("api") == "openai" and not now.get("cli") and now.get("chat_model") else {**now, **((now.get("modes") or {}).get("cloud") or {})}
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
        cloud = lambda: self._cloud(kind, [{"role": "system", "content": system}, {"role": "user", "content": text}], images, resident_sight.IN_JSON)
        if self.cloud_first():
            try:
                return cloud()
            except FAILS as e:
                self._cloud_failed(e)
        agy = self.helium()
        if agy:
            try:
                answer, usage = agy.once(system + (resident_sight.IN_JSON if images else ""), text, images)
                self.count(kind, usage, len(images))
                if answer:
                    return answer
            except (CliError, OSError) as e:
                self.failed(e)
        return cloud()

    def _helium_takes_over(self, key, text, images):
        """In the middle of a talk: it is told what was said so far."""
        talk, agy = self.talks[key], self.helium()
        if not agy:
            raise CliError("没有可用的模型")
        before = "\n".join(f"{'他' if m['role'] == 'user' else '你'}：{m['content'][:300]}" for m in talk[1][-13:-1])
        agy.begin(key, talk[0] + (f"\n\n【你们刚才说到】\n{before}" if before else ""))
        answer, usage = agy.say(key, text + (resident_sight.IN_TALK if images else ""), images)
        self.count("talk", usage, len(images))
        talk[2] = True
        return answer

    def _cloud_failed(self, e):
        """Helium in its place for a while, if it is there; else the error is whoever asked's."""
        print(f"[residents] cloud: {type(e).__name__}")
        if not find("agy") or time.time() < self.rest_until:
            raise e
        self.cloud_rest = time.time() + REST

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
        if not answer and not talk[2] and not self._by_cloud() and self.helium():  # chosen in the middle of a talk
            try:
                answer = self._helium_takes_over(key, text, images)
            except (CliError, OSError) as e:
                self.failed(e)
        if not answer:
            talk[2] = False
            earlier, last = talk[3].window(talk[1], 24)
            try:
                answer = self._cloud("talk", [{"role": "system", "content": talk[0] + folded(earlier)}, *last], images, resident_sight.IN_TALK)
            except FAILS as e:
                self._cloud_failed(e)
                answer = self._helium_takes_over(key, text, images)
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
        ask = lambda: self.web.post(c["chat_url"], json=body, headers={"Authorization": f"Bearer {cloud_api_key(self.config)}"}, timeout=(4, 40))
        try:
            r = ask()
        except AGAIN:
            r = ask()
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
