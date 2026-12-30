"""What every proactive behaviour shares.

A behaviour is one thing she does on her own (talk when you are quiet, peek at your
screen, glance through the camera, play a game when bored). Each lives in its own module
with its own switch, timer and state, and talks to the rest of the program only through
the host (the Atri controller), using this small interface:

    host.state, host.save_state()       saved settings (data/state.json)
    host.floor                          the Floor below: whether she may speak up now
    host.visible(), host.busy()         she is on screen / talking or thinking
    host.on_call(), host.typing()       a voice chat at the desk is on / you are typing to her
    host.away()                         she is in Home, not on the desktop
    host.with_you()                     on screen, or you are in Home too
    host.on_phone()                     a phone call is on (you are out; behaviours carry on)
    host.last_activity                  when you last did something with her
    host.send(display, prompt, ...)     have her say something (through the chat model)
    host.system_line(text)              a line in the history window
    host.show_history()                 open the history window
    host.quick_note(text, ms)           a short line in her bubble
    host.say_line(text, expression)     the same, spoken
    host.avatar                         the Live2D widget (expressions, actions, geometry)
    host.engine                         the chat engine: ask(), memory, tools, review_hooks

A behaviour that fails only stops itself: its errors are printed, not raised into Qt
(PyQt5 aborts the whole program on an exception in a slot)."""
import functools
import time
import traceback

from silence import with_leave
from PyQt5.QtCore import QObject, QTimer
from PyQt5.QtWidgets import QAction


MOOD = {True: "开心", False: "气鼓鼓"}   # how she says what she has to say when she is allowed something, or no more


class Floor:
    """Who may speak up uninvited, and when. All proactive talk goes through here, so two
    behaviours never talk over each other, over her own reply, or over you."""

    def __init__(self, host, max_in_a_row):
        self.host = host
        self.max_in_a_row = max_in_a_row
        self.in_a_row = 0    # remarks since you last said something
        self.last = 0.0      # when the last one was made
        self.last_by = {}    # kind -> when that behaviour last spoke
        self.master = None   # a callable: is proactive talk switched on at all

    def user_spoke(self):
        self.in_a_row = 0

    def free(self, quiet=90.0, gap=0.0, during_call=False):
        """True if she may speak up now: proactive talk is on, she is with you (on screen, or
        you are in Home with her) and idle,
        you are not typing, you have been quiet for `quiet` seconds and no proactive remark
        was made in the last `gap` seconds. During a voice chat only if `during_call`."""
        h = self.host
        if getattr(h, "gated", False):
            return False  # the start-up question is not answered yet
        if self.master is not None and not self.master():
            return False
        if not getattr(h, "with_you", h.visible)() or h.busy() or h.typing():
            return False
        if getattr(h, "asleep", lambda: False)():
            return False  # you lie asleep in Home: nobody wakes you to chat
        if h.on_call() and not during_call:
            return False
        if self.in_a_row >= self.max_in_a_row:
            return False  # wait for you before saying more
        now = time.time()
        if now - h.last_activity < quiet:
            return False
        return now - self.last >= gap

    def since(self, *kinds):
        """Seconds since any of these behaviours last spoke."""
        return time.time() - max([self.last_by.get(k, 0.0) for k in kinds] or [0.0])

    def speak(self, prompt, record_as, kind="", images=None):
        self.in_a_row += 1
        self.last = self.last_by[kind] = time.time()
        self.host.send("", with_leave(prompt), record_as=record_as, from_user=False, images=images)


def guarded(method):
    """For timer ticks and signal handlers: print an error instead of raising into Qt."""
    @functools.wraps(method)
    def wrapper(self, *args, **kwargs):
        try:
            return method(self, *args, **kwargs)
        except Exception:  # noqa: BLE001 - one behaviour must not take the others down
            print(f"[{type(self).__name__}] error:")
            traceback.print_exc()
            return None
    return wrapper


class Behavior(QObject):
    """A switchable behaviour with its own timer. Subclasses set the class attributes and
    override tick(); context() adds a line to the chat model's 【当前信息】."""

    key = ""            # state.json key for the switch ("" = not saved)
    label = ""          # menu item
    name = ""           # how the history window names it (default: label)
    part = ""           # which switches it stands with in the menu: "speaks", "looks", or what she does by herself
    interval = 5000     # ms between ticks while enabled
    default = False
    at_desk = False     # only while she is on the desktop, not while she is in Home (at_desk.py)
    said_on = said_off = ""      # history window line when switched
    bubble_on = bubble_off = ""  # what she says when switched

    def __init__(self, host):
        super().__init__()
        self.host = host
        self.actions = []  # its menu items (her menu and the tray menu)
        saved = host.state.get(self.key, self.default) if self.key else self.default
        self.enabled = bool(saved) and self.available()
        self.timer = QTimer(self)
        self.timer.timeout.connect(self._tick)
        self.timer.start(self.interval)

    # ----- for subclasses -----
    def available(self):
        """False if something it needs is missing (then it cannot be switched on)."""
        return True

    def missing(self):
        """What to tell the user when available() is False."""
        return ""

    def on_switched(self):
        """Called after the switch changed."""

    def tick(self):
        """Called every `interval` ms while enabled."""

    def context(self):
        return ""

    def menu_items(self, menu):
        """Extra menu items besides the switch (none by default)."""
        return []

    def lines(self):
        """[(what she says when switched, how)]: her voice makes them ready while she is idle."""
        return [(text, MOOD[on]) for on, text in ((True, self.bubble_on), (False, self.bubble_off)) if text]

    # ----- shared -----
    def menu_action(self, menu):
        act = QAction(self.label, menu, checkable=True)
        act.setChecked(self.enabled)
        act.triggered.connect(self.set_enabled)
        self.actions.append(act)
        return act

    @guarded
    def set_enabled(self, enabled):
        if enabled and not self.available():
            enabled = False
            self.host.system_line(self.missing())
            self.host.show_history()
        self.enabled = bool(enabled)
        for act in self.actions:
            act.setChecked(self.enabled)
        if self.key:
            self.host.state[self.key] = self.enabled
            self.host.save_state()
        line = self.said_on if self.enabled else self.said_off
        if line:
            self.host.system_line(f"{self.name or self.label}：{line}")
        bubble = self.bubble_on if self.enabled else self.bubble_off
        if bubble:
            self.host.say_line(bubble, MOOD[self.enabled])
        self.on_switched()

    @guarded
    def _tick(self):
        if self.on() and not getattr(self.host, "gated", False):
            self.tick()

    def on(self):
        """Whether it applies now: one bound to the desktop rests while she is in Home."""
        away = getattr(self.host, "away", None)
        return self.enabled and not (self.at_desk and away is not None and away())

    def stop(self):
        self.timer.stop()
