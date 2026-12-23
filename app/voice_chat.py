"""语音聊天 and 手机通话, as the pet sees them: starting and ending the call, what the
screen shows meanwhile, and what you say going to her.

call.py does the listening (the microphone here, or the phone's audio for a phone call);
phone_call.py does the phone's side. This module decides what changes on the pet:
- at the desk (语音聊天) the voice pill sits under her and the input bar steps aside;
- on a phone call you are away, so the screen shows nothing of the call (no pill, no
  bubble), and touches and hotkeys leave the call alone (see gui.py);
- after hanging up everything is as it was before.

The host (the AtriPet controller) is used through: gated, call, ears, voice, engine,
pet, phone, menus, history, input_bar, island, bubble, reply_text, last_activity, trace, home,
hush(), busy(), send(...), on_status(text), place_input(), gate_needs_typing()."""
import difflib
import time

from brain import MIN_SENTENCE, strip_tags
from phone_call import HINT as PHONE_HINT

# At the desk she is right there on the screen, so she must not act as if you could not see her.
DESK_HINT = ("（主人正在开着麦克风和你面对面语音聊天：你就在他的桌面上，他看得见你。"
             "像当面说话一样自然、口语地回答，一般一两句话就好。）")

HOME_HINT = ("（主人正在开着麦克风和你面对面语音聊天：你们在你家的小星球上，他看得见你。"
             "像当面说话一样自然、口语地回答，一般一两句话就好。）")


class VoiceChat:
    def __init__(self, host):
        self.host = host
        self.heard_her = ""  # what she was saying when you cut in (to recognise her own echo)
        self.input_after_call = False  # the input bar was open when the call started

    def toggle(self, remote=False):
        """语音聊天 / 结束: keep the microphone open and talk back and forth.
        remote: the call comes from the phone (手机通话), which is mic and speaker."""
        h = self.host
        if h.gated and not h.call.active:
            h.gate_needs_typing()
            return
        if h.call.active:
            self._end()
            return
        if not h.ears.available():
            h.on_status("还没有语音识别模型：把 SenseVoice 模型放进 models/asr（见 README）。")
            return
        if h.ears.listening:
            h.ears.cancel()
        if not h.pet.isVisible() and not (h.home.at_home and not remote):  # at home her window shows her
            h.pet.show()
        if remote:
            h.hush()  # what she was saying started on the computer's speakers
        if not h.call.start(remote=remote):
            return
        self.input_after_call = h.input_bar.isVisible()
        h.input_bar.hide()  # only the phone stays, under her
        self._quick(True)
        h.place_input()
        h.island.set_state("call")
        if remote:
            # You are away: nothing on the computer screen but her (no words, no pill).
            h.island.hide()
            h.bubble.hide()
            h.menus.sync()
            h.phone.started()
            h.history.add_line("系统", "主人用手机打来了电话")
            prompt, record_as = h.phone.greeting()
            h.send("", prompt, record_as=record_as, from_user=False)
            return
        if not h.home.at_home:
            h.island.show()
            h.island.raise_()
        h.history.add_line("系统", "开始语音聊天（戴耳机效果最好）")
        h.send("", f"（主人打开了语音聊天，想和你直接说话。你就在{'你家的小星球上' if h.home.at_home else '他桌面上'}，他看得见你；"
               "自然地打个招呼，一句话就好。）",
               record_as="（主人开始和你语音聊天）", from_user=False)

    def _end(self):
        h = self.host
        was_phone = h.call.remote
        if was_phone:  # the rest of what she was saying would come out of the computer
            h.hush()
        h.call.hang_up()
        if was_phone:
            h.phone.ended()
            h.menus.sync()
        h.island.set_state("idle")
        self._quick(False)
        h.history.add_line("系统", "手机通话结束了" if was_phone else "结束了语音聊天")
        h.place_input()
        if self.input_after_call:  # everything as it was before the call
            h.input_bar.show()
            h.island.show()  # a phone call hid it
        else:
            h.island.hide()

    def _quick(self, active):
        # A call wants quick answers: shorter first clip, takes checked by length, not by ear.
        h = self.host
        h.voice.quick = active
        h.engine.first_min = 3 if active else MIN_SENTENCE
        h.menus.set_call(active)

    def on_speech(self):
        """You started talking: she stops at once, like on a real call."""
        h = self.host
        if not h.call.active:
            return
        self.heard_her = h.reply_text
        h.last_activity = time.time()
        if h.busy():
            h.hush()

    def on_text(self, text):
        """A sentence you said on the call, recognised."""
        h = self.host
        if not h.call.active:
            return
        text = (text or "").strip()
        if not text or self._is_her_echo(text):
            return
        h.island.set_state("call")
        if h.call.remote:
            h.phone.heard(text)
        hint = PHONE_HINT if h.call.remote else HOME_HINT if h.home.at_home else DESK_HINT
        if h.call.timing:
            h.trace.begin(*h.call.timing, phone=h.call.remote)
        h.send(text, f"{text}\n{hint}", record_as=text)

    def _is_her_echo(self, text):
        """Her own voice, picked up by the microphone, recognised as if you had said it."""
        from voice import _pinyin
        her = strip_tags(self.heard_her or "") + strip_tags(self.host.reply_text or "")
        a, b = _pinyin(text), _pinyin(her)
        if len(a) < 3 or not b:
            return False
        # Echo comes back as whole runs of her words. Syllables scattered over a long reply
        # do not count: "等一下" would otherwise be "found" in almost anything she says.
        blocks = difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks()
        if sum(m.size for m in blocks if m.size >= 3) / len(a) >= 0.7:
            print(f"[call] ignored her own echo: {text}")
            return True
        return False
