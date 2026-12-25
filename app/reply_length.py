"""How long she talks this time (萝卜子别每次都说一长串).

Told only once, in her character, "be brief" wears off: a model copies the length of its own
last replies, and each of them grows a little. So every turn gets its own measure, right behind
your words: mostly one short sentence, sometimes two or three, long only when you ask for something
that needs it. Only the model sees it; neither the history nor her memory does.
"""
import random
import re

TELL = re.compile(r"为什么|为啥|怎么(?!了|啦|样[？?]?$)|如何|解释|介绍|讲讲|讲个|讲一|说说|聊聊|故事|详细|具体|总结|翻译|分析|区别|步骤|推荐|建议|教我|帮我(写|想|查|看|算|列)|是什么|什么意思|有哪些|攻略|计划")
HEART = re.compile(r"难过|伤心|想哭|哭了|好累|累死|崩溃|焦虑|压力|失眠|睡不着|孤独|寂寞|害怕|委屈|烦死|心情不好|撑不住|分手|失败了")
LONG = 45  # characters, without tags: more than this feels like a speech
SHORT, SOME, FULL, WARM = (
    "这次只回一句短话，二十个字以内，照样带着你的脾气和小性子，说完就停。",
    "这次说两三句，加起来四十来个字，像平常聊天，把话接下去。",
    "他想听你讲：可以多说几句，把事情说清楚，但不绕弯、不重复。",
    "他心里不好受：慢慢说两三句，先接住他的心情，别讲道理。")


def _spoken(text):
    return len(re.sub(r"\[[^\[\]]{1,24}\]|<think>.*?</think>|\s", "", text or "", flags=re.S))


def measure(asked, history=(), dice=random.random):
    """asked: your own words; history: what was said before, oldest first. "" = no measure."""
    if not asked or asked.startswith("（"):  # the pet's own prompts say themselves how long
        return ""
    if TELL.search(asked) or len(asked) > 80:
        return FULL
    if HEART.search(asked):
        return WARM
    said = [_spoken(m["content"]) for m in history if m["role"] == "assistant"][-3:]
    if len(said) > 1 and min(said[-2:]) > LONG:  # two speeches in a row
        return SHORT
    if len(said) > 1 and max(said[-2:]) < 22:  # short twice: now she may say more
        return SOME
    return SHORT if dice() < (0.6 if len(asked) <= 10 else 0.45) else SOME


def add(messages, asked, history=()):
    """Puts the measure behind the last words of a request."""
    line = measure(asked, history)
    if line:
        messages[-1]["content"] += f"\n（{line}别提到这条提示。）"
    return messages
