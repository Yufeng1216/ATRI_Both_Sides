"""A tool call that came as text. DeepSeek writes its calls in marks of its own (<｜｜DSML｜｜ invoke name="…">); the service should turn
them into real ones and at times does not. Then they would be shown, read aloud, kept in the chat and imitated from there. Here they
are taken out of the text as it streams in, and handed over as the calls they are (brain.py)."""
import json
import re

BAR = r"[|｜]+\s*"
START = re.compile(rf"<{BAR}(?:DSML|tool)", re.IGNORECASE)
MAYBE = re.compile(r"<(?:[|｜][|｜\s]*(?:D(?:S(?:M)?)?|t(?:o(?:o)?)?)?)?$", re.IGNORECASE)  # the end of a piece that may become one
INVOKE = re.compile(rf"<{BAR}DSML\s*{BAR}invoke\s+name=\"([^\"]+)\"[^>]*>(.*?)(?=</?{BAR}DSML\s*{BAR}(?:invoke|\w*calls)|$)", re.S)
PARAMETER = re.compile(rf"<{BAR}DSML\s*{BAR}parameter\s+name=\"([^\"]+)\"(?:\s+string=\"(\w+)\")?[^>]*>(.*?)(?=</?{BAR}DSML|$)", re.S)


def calls_in(text):
    """The calls written in it, in the form the services send them."""
    out = []
    for i, (name, inside) in enumerate(INVOKE.findall(text)):
        args = {}
        for key, string, value in PARAMETER.findall(inside):
            if string != "true":
                try:
                    value = json.loads(value)
                except ValueError:
                    pass  # as it stands, then
            args[key] = value
        out.append({"id": f"spoken_{i}", "type": "function", "function": {"name": name.strip(), "arguments": args}})
    return out


def words(text):
    """What is left for people to read."""
    m = START.search(text or "")
    return text[:m.start()].rstrip() if m else text


def pieces(stream):
    """(text piece, finished calls) as they come → the same, with what was written as text taken for the call it is."""
    held, calling = "", False
    for text, calls in stream:
        if calls:
            yield "", calls
        held += text or ""
        if calling:
            continue
        m = START.search(held) or MAYBE.search(held)
        calling = bool(START.search(held))
        cut = m.start() if m else len(held)
        if held[:cut]:
            yield held[:cut], []
        held = held[cut:]
    if calling:
        found = calls_in(held)
        print(f"[tools] {len(found)} call(s) came as text")
        yield "", found
    elif held:
        yield held, []
