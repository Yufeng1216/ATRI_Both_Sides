"""What she does only while she is on your desktop. In Home (features/home.py) she is away
from it: she cannot see your screen or the camera there, open programs, or play in the
small window, until she comes back. What one can do anywhere goes on: talking (she speaks up
by herself too while you are in there with her), searching the web, the weather, her thoughts.

- her tools: not offered to the model, and refused if it asks for one all the same (tools.py);
- what she does by herself there (peeking, camera, ...): Behavior.at_desk in features/base.py;
- the hotkeys and the 剪贴板助手 menu: here."""

import home_eyes

TOOLS = ("look_at_screen", "look_through_camera", "play_game", "open_app", "use_computer")


class AtDesk:
    def __init__(self, host):
        self.host = host
        self.items = []  # menu items greyed out while she is away
        host.home.went.connect(self.moved)
        if host.engine.tools:
            host.engine.tools.off = lambda: TOOLS if host.away() else (home_eyes.TOOL,)

    def only(self, item):
        """A menu (or menu item) for her desktop things."""
        self.items.append(item)
        return item

    def moved(self, away):
        for item in self.items:
            item.setEnabled(not away)
        if away:
            self.host.runner.window.stop()

    def key(self, combo, run):
        """A hotkey for something she does on the desktop."""
        if self.host.away():
            self.host.system_line(f"她在 Home，快捷键 {combo} 没有执行；点一下小图标叫她回来就能用")
        else:
            run()
