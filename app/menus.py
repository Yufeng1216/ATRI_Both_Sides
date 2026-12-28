"""The right-click and tray menus.

Three sets, and which one shows depends on where things stand:
- before the start-up question is answered: only the text box and 退出;
- out on a phone call: only 结束手机通话 and 退出 (phone_call.py builds that one);
- otherwise the full menu, in three parts: what you do with her now; her clothes, looks, company
  and memory, the clipboard and how she runs (设置); and hiding or leaving. In a submenu a line
  separates what belongs together, and what one looks at stands above what one switches.
When that changes, a menu still open from before is closed (sync()).

The host (the Atri controller) is used through: gated, on_phone(), call, ears, avatar,
phone, home, desk, behaviors, state, save_state(), history, set_outfit(name), modes (modes.py),
toggle_input(), toggle_call(), toggle_avatar(), show_mood(), edit_anniversaries(),
clipboard_task(kind), show_history(), memory_view (memory_view.py), clear_memory(),
show_preview(), quit(), status (status.py), form (form.py)."""
from PyQt5.QtGui import QIcon
from PyQt5.QtWidgets import QAction, QApplication, QMenu, QSystemTrayIcon

from ears import mic_names
import motions
import outfits


class Menus:
    def __init__(self, host, config, clip_tasks):
        self.host = host
        self.config = config
        self.clip_tasks = list(clip_tasks)
        self.call_actions = []  # 语音聊天 / 结束语音聊天, in every menu
        self.mode_actions = []  # (mode name, menu item) in every menu
        host.modes.changed.connect(lambda name, *_: self.check_mode(name))
        self.avatar = self._full()
        self.phone = host.phone.call_menu()
        self.gate = self._gate()
        self.tray = None

    def setup_tray(self, parent):
        h = self.host
        self.tray = QSystemTrayIcon(QIcon(self.config["icon_image"]), parent)
        self.tray.setToolTip(self.config["window_name"])
        self.tray_full = self._full()
        self.tray_phone = h.phone.call_menu()
        self.tray_gate = self._gate()
        self.tray.setContextMenu(self.tray_gate if h.gated else self.tray_full)
        self.tray.activated.connect(
            lambda reason: h.toggle_avatar() if reason == QSystemTrayIcon.Trigger else None)
        self.tray.show()

    def now(self):
        """Right-click: the quiz menu, the phone-call menu, or the full one."""
        if self.host.gated:
            return self.gate
        return self.phone if self.host.on_phone() else self.avatar

    def sync(self):
        """Which menus apply changed (a phone call began or ended, the start-up question was
        answered): a menu still open from before would offer the wrong things, so close it."""
        for _ in range(10):  # submenus first, then their parents
            popup = QApplication.activePopupWidget()
            if not isinstance(popup, QMenu):
                break
            popup.close()
        h = self.host
        self.tray.setContextMenu(self.tray_gate if h.gated else self.tray_phone if h.on_phone()
                                 else self.tray_full)

    def set_call(self, active):
        for act in self.call_actions:
            act.setText("结束语音聊天" if active else "语音聊天")

    def check_mode(self, name):
        for mode, action in self.mode_actions:
            action.setChecked(mode == name)

    # ----- building -----
    def _full(self):
        h, config = self.host, self.config
        menu = QMenu()
        keys = config.get("hotkeys") or {}
        menu.addAction("输入框", h.toggle_input)  # the voice island comes with it
        call = menu.addAction("结束语音聊天" if h.call.active else "语音聊天", h.toggle_call)
        self.call_actions.append(call)
        menu.addAction("进入 Home", h.home.visit)
        menu.addSeparator()

        menu.addMenu(self._outfit_menu(menu))
        menu.addMenu(self._form_menu(menu))

        company = menu.addMenu("陪伴")
        company.addAction("好感度与心情", h.show_mood)
        company.addAction("她现在的状态", h.status.show)
        company.addAction("纪念日…", h.edit_anniversaries)
        for part in self._parts(h.behaviors):
            company.addSeparator()
            for behavior in part:
                company.addAction(behavior.menu_action(company))
                for item in behavior.menu_items(company):
                    company.addAction(item)

        memory = menu.addMenu("记忆")
        memory.addAction("对话历史", h.show_history)
        memory.addAction("她的记忆", h.memory_view.open)
        memory.addSeparator()
        memory.addAction("清空聊天记录", h.clear_memory)

        clip = menu.addMenu("剪贴板助手")
        h.desk.only(clip)
        for kind in self.clip_tasks:  # (what follows a tab stands in a column of its own at the right)
            clip.addAction(f"{kind}\t{keys[kind]}" if kind in keys else kind, lambda k=kind: h.clipboard_task(k))

        settings_menu = menu.addMenu("设置")
        modes = settings_menu.addMenu("模式")
        for name, label in h.modes.labels():
            # A plain tick like 陪伴's (an exclusive group draws a round dot); check_mode keeps one ticked.
            act = QAction(label, modes, checkable=True)
            act.setChecked(name == config["mode"])
            act.triggered.connect(lambda _, n=name: h.modes.set(n))
            modes.addAction(act)
            self.mode_actions.append((name, act))
        settings_menu.addMenu(self._resident_menu(settings_menu))
        settings_menu.addSeparator()
        settings_menu.addMenu(self._mic_menu(settings_menu))
        settings_menu.addMenu(h.phone.menu(settings_menu))

        menu.addSeparator()
        menu.addAction("显示 / 隐藏亚托莉", h.toggle_avatar)
        menu.addAction("退出", h.quit)
        return menu

    @staticmethod
    def _parts(behaviors):
        """The switches of 陪伴, those of a kind together: she speaks first, she looks, and what she does by herself."""
        parts = [[b for b in behaviors if b.part == part] for part in ("speaks", "looks", "")]
        return [p for p in parts if p]

    def _gate(self):
        """While the start-up question is unanswered: only the text box to answer it, and a
        way to leave. Nothing is switched on before that: no microphone, no phone line."""
        menu = QMenu()
        menu.addAction("输入框", self.host.toggle_input)
        menu.addSeparator()
        menu.addAction("退出", self.host.quit)  # before the quiz: no memory update
        return menu

    # ----- 居民模型 -----
    def _resident_menu(self, parent):
        """What the residents of Home think with, whatever she herself runs on."""
        menu = QMenu("居民模型", parent)
        menu.aboutToShow.connect(lambda m=menu: self._fill_resident_menu(m))
        return menu

    def _fill_resident_menu(self, menu):
        menu.clear()
        home = self.host.home
        now = home.residents.model.now()
        for choice, label in home.residents.model.choices():
            act = QAction(label, menu, checkable=True)
            act.setChecked(choice == now)
            act.triggered.connect(lambda _, c=choice: home.choose_residents_model(c))
            menu.addAction(act)

    # ----- 麦克风 -----
    def _mic_menu(self, parent):
        """麦克风: which one she listens with (e.g. a Bluetooth headset's, to talk from
        across the room). Filled each time it opens, so a headset connected later shows."""
        menu = QMenu("麦克风", parent)
        menu.aboutToShow.connect(lambda m=menu: self._fill_mic_menu(m))
        return menu

    def _fill_mic_menu(self, menu):
        menu.clear()
        current = self.config.get("mic_device") or ""
        recording = self.host.ears.listening or self.host.call.active
        names = mic_names(refresh=not recording)  # a refresh would cut the mic off
        choices = [("跟随系统默认", "")] + [(n, n) for n in names]
        if current and not any(current in n for n in names):
            choices.append((f"{current}（没连上，先用默认的）", current))
        for label, value in choices:
            act = QAction(label, menu, checkable=True)
            act.setChecked(value == current or bool(value and current and current in value))
            act.triggered.connect(lambda _, v=value: self._choose_mic(v))
            menu.addAction(act)
        if recording:
            menu.addSeparator()
            menu.addAction("（正在收音：下次开麦时换）").setEnabled(False)

    def _choose_mic(self, name):
        self.config["mic_device"] = name
        self.host.state["mic_device"] = name
        self.host.save_state()
        self.host.history.add_line("系统", f"麦克风：{name or '跟随系统默认'}")

    # ----- 换装, 样子 -----
    def _outfit_menu(self, parent):
        """What hangs in the cupboard of the body she has now."""
        menu = QMenu("换装", parent)
        menu.aboutToShow.connect(lambda m=menu: self._fill_outfit_menu(m))
        return menu

    def _fill_outfit_menu(self, menu):
        for act in menu.actions():
            if act.menu():
                act.menu().deleteLater()  # (clear() leaves the shelves of the last time behind)
        menu.clear()
        current, have, shelves = self.host.avatar.outfit.name, outfits.hangs(), outfits.shelves()

        def hang(onto, name):
            act = QAction(name, onto, checkable=True)  # the same tick as the 陪伴 switches
            act.setChecked(name == current)
            act.setToolTip(have[name]["hint"])
            act.triggered.connect(lambda _, n=name: self._choose_outfit(n))
            onto.addAction(act)
        if len(shelves) > 1 and current in have:  # what she has on, then the rest by occasion
            hang(menu, current)
            menu.addSeparator()
        for title, names in shelves:
            onto = menu.addMenu(title) if title else menu
            for name in names:
                hang(onto, name)

    def _form_menu(self, parent):
        """样子: Live2D or 3D (form.py) and whether she walks about, where the files of the 3D model are; and all her faces and moves to look at."""
        menu = QMenu("样子", parent)
        menu.aboutToShow.connect(lambda m=menu: self._fill_form_menu(m))
        return menu

    def _fill_form_menu(self, menu):
        menu.clear()
        form = self.host.form
        for which, label in (("live2d", "Live2D"), ("3d", "3D")) if form.solid_there() else ():
            act = QAction(label, menu, checkable=True)
            act.setChecked(motions.form() == which)
            act.triggered.connect(lambda _, w=which: form.set(w))
            menu.addAction(act)
        if motions.form() == "3d":
            menu.addSeparator()
            act = QAction("自己在屏幕上走动", menu, checkable=True)
            act.setChecked(form.strolls())
            act.triggered.connect(lambda on: form.let_stroll(on))
            menu.addAction(act)
        menu.addSeparator()
        menu.addAction("表情动作预览", self.host.show_preview)

    def _choose_outfit(self, name):
        avatar = self.host.avatar
        self.host.set_outfit(name)
        avatar.play("摇摆")
        avatar.set_expression("开心", hold=4.0, flourish=False)
