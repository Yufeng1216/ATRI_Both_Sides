"""Which body she has on the desktop: the Live2D picture or her 3D model (样子 in the right-click menu; remembered, Live2D unless chosen).

Everything else stays the same for either: the window, her voice, faces, touches, clothes, the things she does by herself. What differs
follows motions.form(): the list of what she can do and what she is told of it (motions.py), her clothes (outfits.py) and how she moves
(body3d/). Only the 3D one walks about on the screen. Nothing of 3D is read before it is chosen."""
import time

import motions
import outfits
from desk_life import DeskLife
from outfits import KEYS


class Form:
    def __init__(self, host, config):
        self.host, self.config = host, config
        self.told, self.told_at = "", 0.0   # what she has to know for this answer
        self.life = DeskLife(host, self)    # what she does there of her own accord
        self.puffs = None   # the smoke a friend comes and goes in
        host.avatar.broken.connect(self._broken)
        host.avatar.arrived.connect(self._arrived)

    def solid_there(self):
        from body3d import pack
        return pack.there()

    def begin(self):
        """At start: the body she had last. The start-up question is always asked by Live2D; once it is answered this is called again."""
        if self.host.state.get("form") == "3d" and not self.host.gated and self.solid_there():
            self._change("3d", night=False)
        else:
            self._dress()

    def set(self, which):
        """From the menu."""
        h = self.host
        if which == motions.form() or which == "3d" and not self.solid_there():
            return
        self._change(which)
        h.state["form"] = which
        h.save_state()
        h.system_line(f"样子换成 {motions.FORMS[which]}")

    def _change(self, which, night=None):
        h = self.host
        if night is None:
            night = outfits.is_for_night(h.avatar.outfit.name)
        motions.use(which)
        if h.avatar.solid is not None:
            h.avatar.room()
            h.avatar.solid.stroll.leave()
        solid = None
        if which == "3d":
            from smoke import SmokeCloud
            self.puffs = self.puffs or SmokeCloud()
            from body3d.avatar import Solid
            from body3d.ledges import windows
            solid = Solid(h.avatar, h._screen_area, self.may_walk, puff=self._puff, areas=lambda: [s.availableGeometry() for s in h.app.screens()], mouse=self._mouse,
                          seen=lambda: windows() if h.avatar.devicePixelRatioF() == 1 else [])  # (Windows counts in points of the screen)
        h.avatar.wear_body(solid)
        if h.preview is not None:
            h.preview.close()
            h.preview = None
        self._dress(night)

    def _dress(self, night=False):
        name = self.host.state.get(KEYS[motions.form()][0], "")
        if night:
            name = outfits.for_night()
        self.host.set_outfit(name, save=False, animate=False)

    def _arrived(self):
        """She has been read: out of a puff of smoke, as when she changes clothes."""
        a = self.host.avatar
        if self.config.get("outfit_smoke", True) and a.isVisible():
            self.host.smoke.play(lambda: a.place(coming=True), a.unveil)
        else:
            a.unveil()

    # ----- her clothes, kept apart for either body -----
    def wears(self, name):
        now, day = KEYS[motions.form()]
        self.host.state[now] = name
        if not outfits.is_for_night(name):
            self.host.state[day] = name

    def day(self):
        return self.host.state.get(KEYS[motions.form()][1], "") or outfits.everyday()

    def by_the_clock(self, hour):
        """In either form: from 23 to 7 something for the night, then what she wears by day. Only when the night begins or ends, so that what
        you choose in between stays; if that was while she was off, or before the start-up question was answered, she makes up for it."""
        h, night = self.host, hour >= 23 or hour < 7
        was = h.state.get("dressed_for_night")
        if h.gated or was == night:
            return
        h.state["dressed_for_night"] = night
        if (night or was is not None) and outfits.is_for_night(h.avatar.outfit.name) != night:
            h.set_outfit(outfits.for_night() if night else self.day(), save=False)
        h.save_state()

    # ----- walking about -----
    def strolls(self):
        return bool(self.host.state.get("strolls", True))

    def let_stroll(self, on):
        self.host.state["strolls"] = bool(on)
        self.host.save_state()
        self.life.switched(on)
        if not on and self.host.avatar.solid is not None:
            self.host.avatar.solid.stroll.stop()

    # ----- a friend who drops in (body3d/duet.py) -----
    def _puff(self, where, then):
        from PyQt5.QtCore import QRect

        def rect():
            x, low, w, h = where()
            return QRect(round(x - w / 2), round(low - h), round(w), round(h))
        if self.config.get("outfit_smoke", True) and self.host.avatar.isVisible():
            self.puffs.play(rect, then)
        else:
            then()

    def heard(self, words):
        """What you say: if you would like a friend to come she is told of it with these words, and how to do it. Whether she does is up to her."""
        self.told, self.told_at = "", time.time()
        from body3d import pack
        if not pack.there():
            return
        from body3d import acts, friends
        wish = friends.called(words)
        h, solid = self.host, self.host.avatar.solid
        if not wish or not friends.there() or h.home.at_home or not h.avatar.isVisible():
            return
        if solid is None or solid.body is None:
            self.told = "他想让你叫好朋友来桌面上，可是现在来不了：只有你是 3D 的样子时她们才来（右键 → 样子 → 3D）。如实告诉他"
            return
        if solid.company:
            who = solid.duet.who
            self.told = f"他想让你叫好朋友来。{friends.FRIENDS[who]}这会儿已经在你旁边了（{friends.LOOKS[who]}）"
            return
        kind, who = wish
        fits = [n for n, (k, w) in acts.DUETS.items() if kind in ("", k) and who in ("", w)]
        self.told = (f"他想让你叫{friends.FRIENDS.get(who, '好朋友')}来桌面上。叫不叫由你决定。她{'们' if not who else ''}这会儿有空，很乐意来，待十来秒就走。愿意就现在叫，不用先问他为什么：在这次回复里写上 {'、'.join(f'[{n}]' for n in fits)}{' 中的一个' if len(fits) > 1 else ''}，"
                     f"只有这个标签能让她出现，光嘴上说或写别的动作她都不会来；说到的人要和标签里的是同一位（{'；'.join(friends.LOOKS[w] for w in friends.there() if who in ('', w))}）。不想叫就直说，别装作她来了")

    def wish(self):
        """For her state, right beside your words (status.py)."""
        return self.told if time.time() - self.told_at < 60 else ""

    def context(self):
        """Who comes, or has just been here, so that she knows and calls her by the right name."""
        solid = self.host.avatar.solid
        lately = [(n, t) for n, t in solid.met if time.time() - t < 1800] if solid is not None and not self.host.home.at_home else []
        if not lately:
            return ""
        from body3d import acts, friends
        told = []
        for i, (name, t) in enumerate(lately):
            kind, who = acts.DUETS[name]
            ago = round((time.time() - t) / 60)
            when = "现在" if solid.company and i == len(lately) - 1 else f"{ago} 分钟前" if ago else "刚才"
            told.append(f"{when}{friends.FRIENDS[who]}来{friends.DID[kind]}")
        return f"来过桌面的好朋友：{'；'.join(told)}。{'；'.join(friends.LOOKS.values())}，别认错。主人提起时才说，不用主动讲。"

    def _mouse(self):
        from PyQt5.QtGui import QCursor
        p = QCursor.pos()
        return p.x(), p.y()

    def may_walk(self, alone):
        """alone: she sets out of her own accord, so only when nothing at all is going on; else whether she may go on."""
        h, a = self.host, self.host.avatar
        if not a.isVisible() or a._press_global is not None or h.typing() or h.home.at_home:
            return False
        return not alone or self.strolls() and self.at_leisure()

    def at_leisure(self):
        """Nothing at all is going on: time for things of her own (desk_life.py)."""
        h, a = self.host, self.host.avatar
        if not a.isVisible() or a._press_global is not None or h.typing() or h.home.at_home:
            return False
        return not (h.gated or a.solid is not None and a.solid.company or not self.config["idle_animations"] or h.busy() or h.on_call() or h.on_phone() or h.runner.playing()
                    or h.input_bar.isVisible() or h.ears.listening or a.underMouse() or a.anim.busy(time.time()) or h.preview is not None and h.preview.isVisible())

    def _broken(self, why):
        """Her 3D body could not be read or painted: she goes on as Live2D, and it says so in the history window."""
        if motions.form() != "3d":
            return
        print("3D body:", why)
        self._change("live2d")
        self.host.system_line(f"3D 模型显示不了，先换回 Live2D（{why}）")
