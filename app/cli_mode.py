"""A mode with `cli:` in config.yaml: everything she says and does with a model goes through a
subscription CLI (cli_backend.py) — chat, calls, touches, what she starts herself, memory.

brain.py keeps one CliMode and asks it first. It answers, or says it cannot; then brain.py
goes on with the mode's ordinary model, and the CLI is left alone for a while. Without a
cloud key there is no ordinary model to go to, so the problem is shown instead."""
import time

import cli_backend

MAX_CALLS = 6  # tool calls per reply
REST = 600     # s on the ordinary model after a failure (out of quota, signed out)
_FAILURES = (cli_backend.CliError, OSError)


class CliMode:
    def __init__(self, config, schemas, has_key):
        """schemas(): her tools in OpenAI form. has_key(): is there an ordinary model to fall back on?"""
        self.config, self.schemas, self.has_key = config, schemas, has_key
        self.talk = self.side = None
        self.switch()

    def switch(self):
        """Follow the mode now in config. Two backends, so a memory update never delays a reply."""
        old = (self.talk, self.side)
        self.talk = cli_backend.make(self.config, self.schemas)
        self.side = cli_backend.make(self.config, lambda: [], side=True)
        self.rest_until = 0.0
        for backend in old:
            if backend:
                backend.close()

    def active(self):
        return bool(self.talk)

    def ready(self):
        return self.active() and (time.time() >= self.rest_until or not self.has_key())

    def warm_up(self, messages):
        try:
            self.talk.warm_up(cli_backend.split_prompt(messages)[0])
        except _FAILURES as e:
            print(f"Warm-up failed: {e}")

    def _failed(self, problem):
        print(f"[cli] {problem}")
        if self.has_key():
            self.rest_until = time.time() + REST

    def complete(self, messages):
        """A task without tools (memory, 心事, a picture): the answer, or None if it failed."""
        try:
            answer = "".join(piece or "\n" for piece in self.side.stream(
                *cli_backend.split_prompt(messages), lambda name, args: ("现在不能用工具。", []), lambda: True))
            if answer.strip():
                return answer
            problem = "没有回答"
        except _FAILURES as e:
            problem = str(e)
        self._failed(problem)
        return None

    def reply(self, messages, use_tool, new_parser, on_event, is_current, on_seen=None):
        """Stream one reply: (text, answered?). use_tool(name, args) -> (text, images) does the
        checking; new_parser() -> brain.ReplyParser; on_seen(words): what was on the pictures."""
        calls = []
        self.talk.on_seen = on_seen

        def run_tool(name, args):
            calls.append(name)
            if not is_current():
                return "主人已经说了别的，不用继续了。", []
            if len(calls) > MAX_CALLS:
                return "不能再用工具了，直接回答主人。", []
            return use_tool(name, args)

        def emit(events):
            for event in events:
                on_event(*event)

        raw, parser, problem = "", new_parser(), "没有回答"
        try:
            for piece in self.talk.stream(*cli_backend.split_prompt(messages), run_tool, is_current):
                if not is_current():
                    break
                if piece is None:  # speak what she said before the tool
                    emit(parser.finish())
                    parser = new_parser()
                else:
                    raw += piece
                    emit(parser.feed(piece))
            if raw.strip() or not is_current():
                emit(parser.finish())
                return raw, True
        except _FAILURES as e:
            problem = str(e)
        self._failed(problem)
        label = self.config.get("label", self.config["cli"])
        if raw.strip() or not self.has_key():
            emit(parser.finish())
            on_event("error", f"{label}出错了：{problem}")
            return raw, True
        on_event("tool", "cli", f"{label}暂时用不了（{problem[:60]}），先用{self.config['chat_model']}")
        return "", False
