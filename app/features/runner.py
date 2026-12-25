"""无聊时自己玩小游戏: when you have ignored her for a while she opens a
little pixel runner beside her and plays a few rounds (bot in runner_game.py), pulling
faces as she goes. Click 我也要玩！ to take over: Space / Up to jump, Down to duck."""
import random
import time

from PyQt5.QtCore import QElapsedTimer, QPointF, QRectF, Qt, QTimer, pyqtSignal
from PyQt5.QtGui import QColor, QFont, QPainter, QPainterPath, QPen
from PyQt5.QtWidgets import QApplication, QWidget

from . import pixels
from .base import Behavior, guarded
from .runner_game import GROUND, HEIGHT, WIDTH, Bot, RunnerGame

FONT = "Microsoft YaHei UI"
MONO = "Consolas"


class RunnerWindow(QWidget):
    """The game in a small floating panel. mode "her": she plays; "you": you do."""

    finished = pyqtSignal(str, int)  # who played, score
    challenge = pyqtSignal()         # "我来！" clicked while she plays
    closed = pyqtSignal()

    def __init__(self):
        super().__init__(None, Qt.FramelessWindowHint | Qt.WindowStaysOnTopHint | Qt.Tool)
        self.setAttribute(Qt.WA_TranslucentBackground)
        self.setFixedSize(WIDTH, HEIGHT)
        self.setFocusPolicy(Qt.StrongFocus)
        self.game, self.bot, self.mode = RunnerGame(), None, "her"
        self.best = {"her": 0, "you": 0}
        self.frame = 0
        self.clock = QElapsedTimer()
        self.timer = QTimer(self)
        self.timer.timeout.connect(self._step)

    # ----- control -----
    def start(self, mode):
        self.mode = mode
        self.game = RunnerGame()
        self.bot = Bot(self.game) if mode == "her" else None
        self.clock.start()
        self.timer.start(16)
        self.show()
        if mode == "you":
            self.raise_()
            self.activateWindow()
            self.setFocus()
        self.update()

    def stop(self):
        self.timer.stop()
        self.hide()

    def _close_rect(self):
        return QRectF(WIDTH - 26, 6, 18, 18)

    def _challenge_rect(self):
        return QRectF(WIDTH - 86, HEIGHT - 20, 76, 17)

    @guarded
    def _step(self):
        dt = min(0.05, self.clock.restart() / 1000.0)
        if self.bot:
            self.bot.act()
        events = self.game.step(dt)
        self.frame += 1
        if "dead" in events:
            self.timer.stop()
            self.finished.emit(self.mode, self.game.score)
        self.update()

    # ----- input -----
    @guarded
    def keyPressEvent(self, e):
        if self.mode != "you":
            return
        if e.key() in (Qt.Key_Space, Qt.Key_Up, Qt.Key_W):
            if self.game.over:
                self.start("you")
            else:
                self.game.jump()
        elif e.key() in (Qt.Key_Down, Qt.Key_S):
            self.game.duck(True)
        elif e.key() == Qt.Key_R and self.game.over:
            self.start("you")
        elif e.key() == Qt.Key_Escape:
            self.stop()
            self.closed.emit()

    @guarded
    def keyReleaseEvent(self, e):
        if self.mode == "you" and e.key() in (Qt.Key_Down, Qt.Key_S):
            self.game.duck(False)

    @guarded
    def mousePressEvent(self, e):
        pos = QPointF(e.pos())
        if self._close_rect().contains(pos):
            self.stop()
            self.closed.emit()
        elif self.mode == "her" and self._challenge_rect().contains(pos):
            self.challenge.emit()
        elif self.mode == "you":
            self.activateWindow()
            self.setFocus()
            if self.game.over:
                self.start("you")
            else:
                self.game.jump()

    # ----- drawing (two-tone pixel style, see pixels.py) -----
    INK = QColor(83, 83, 83)
    FAINT = QColor(190, 190, 190)
    PAPER = QColor(247, 247, 247)

    @guarded
    def paintEvent(self, _):
        p = QPainter(self)
        panel = QPainterPath()
        panel.addRoundedRect(QRectF(0.5, 0.5, WIDTH - 1, HEIGHT - 1), 10, 10)
        p.setRenderHint(QPainter.Antialiasing)
        p.fillPath(panel, self.PAPER)
        p.setClipPath(panel)
        p.setRenderHint(QPainter.Antialiasing, False)  # crisp pixels from here on
        g = self.game
        span = WIDTH + 60
        for speed, y, offset in ((0.08, 28, 0), (0.08, 50, 260)):   # clouds drift slowly
            x = WIDTH - ((g.distance * speed + offset) % span)
            pixels.draw(p, pixels.CLOUD, x, y, self.FAINT)
        self._draw_ground(p)
        for ob in g.obstacles:
            self._draw_obstacle(p, ob)
        self._draw_her(p)
        self._draw_hud(p)
        p.setClipping(False)
        p.setRenderHint(QPainter.Antialiasing)
        p.setPen(QPen(self.FAINT, 1))
        p.setBrush(Qt.NoBrush)
        p.drawPath(panel)

    def _draw_ground(self, p):
        """The horizon line, with bumps and pebbles scrolling past."""
        g = self.game
        p.fillRect(0, GROUND - 1, WIDTH, 2, self.INK)
        shift = int(g.distance) % 480
        rng = random.Random(7)  # the same scenery every lap
        for _ in range(26):
            x = (rng.randrange(480) - shift) % 480
            kind = rng.random()
            if kind < 0.25:                                   # a bump in the line
                p.fillRect(x, GROUND - 3, 6, 2, self.INK)
            elif kind < 0.7:                                  # a pebble
                p.fillRect(x, GROUND + 3 + 2 * rng.randrange(2), 2 + 2 * rng.randrange(2), 2, self.INK)
            else:
                p.fillRect(x, GROUND + 4 + 2 * rng.randrange(2), 2, 2, self.FAINT)

    def _draw_obstacle(self, p, ob):
        x1, y1, x2, y2 = ob.box()
        if ob.kind == "crab":
            pixels.draw(p, pixels.CRAB, x1, y1, self.INK)
        elif ob.kind == "crate":
            pixels.draw(p, pixels.crate(11, 16), x1, y1, self.INK)
        elif ob.kind == "crates":
            box = pixels.crate(10, 16)
            pixels.draw(p, box, x1, y1, self.INK)
            pixels.draw(p, box, x1 + 20, y1, self.INK)
        else:
            pixels.draw(p, pixels.GULL[(self.frame // 10) % 2], x1, y1, self.INK)

    def _draw_her(self, p):
        g = self.game
        x1, y1, x2, y2 = g.player_box()
        step = self.frame // 6
        if g.ducking and g.on_ground() and not g.over:
            sprite = pixels.dog_duck(step)
        else:
            sprite = pixels.dog(step, jumping=not g.on_ground(), dead=g.over)
        x = x1 - pixels.DOG_TAIL * pixels.PIXEL
        pixels.draw(p, sprite, x, y2 - len(sprite) * pixels.PIXEL, self.INK, self.FAINT)

    def _draw_hud(self, p):
        p.setPen(self.INK)
        p.setFont(QFont(MONO, 10, QFont.Bold))
        best = max(self.best[self.mode], self.game.score)
        p.drawText(QRectF(WIDTH - 236, 6, 200, 18), Qt.AlignRight | Qt.AlignVCenter,
                   f"HI {best:05d}  {self.game.score:05d}")
        r = self._close_rect().adjusted(5, 5, -5, -5)
        p.setPen(QPen(self.INK, 2))
        p.drawLine(r.topLeft(), r.bottomRight())
        p.drawLine(r.topRight(), r.bottomLeft())
        p.setPen(self.INK)
        p.setFont(QFont(FONT, 8))
        who = "萝卜子在玩" if self.mode == "her" else "你在玩 · 空格跳 ↓蹲"
        p.drawText(QRectF(12, HEIGHT - 19, 220, 16), Qt.AlignLeft | Qt.AlignVCenter, who)
        if self.mode == "her" and not self.game.over:
            r = self._challenge_rect()
            p.setPen(QPen(self.INK, 2))
            p.setBrush(self.PAPER)
            p.drawRect(r.adjusted(1, 1, -1, -1))
            p.drawText(r, Qt.AlignCenter, "我也要玩！")
        if self.game.over:
            p.setFont(QFont(MONO, 13, QFont.Bold))
            p.drawText(QRectF(0, 34, WIDTH, 24), Qt.AlignCenter, "G A M E   O V E R")
            if self.mode == "you":
                p.setFont(QFont(FONT, 8))
                p.drawText(QRectF(0, 58, WIDTH, 18), Qt.AlignCenter, "空格 / 点击 再来一局")


class RunnerPlay(Behavior):
    key = "play_when_bored"
    label = "无聊时自己玩小游戏"
    at_desk = True
    interval = 10000
    default = True
    said_on = "开（你很久没理她时，她会在旁边自己玩跑酷）"
    said_off = "关"
    bubble_on = "嘿嘿，主人不理我的时候，萝卜子就自己玩小游戏~"
    bubble_off = "哼，不玩就不玩，无聊死了啦。"
    BORED_QUIET = 8 * 60      # you have been quiet this long ...
    SESSION_GAP = 45 * 60     # ... and she has not played for this long
    CHANCE = 0.35             # per tick once both hold

    asked = pyqtSignal(str)   # you asked her in chat ("her" or "you"); emitted from any thread

    def __init__(self, host, config):
        super().__init__(host)
        self.window = RunnerWindow()
        self.window.best = {"her": int(host.state.get("runner_best_her", 0)),
                            "you": int(host.state.get("runner_best_you", 0))}
        self.window.finished.connect(self._on_finished)
        self.window.challenge.connect(self.challenge)
        self.window.closed.connect(self._on_closed)
        self.asked.connect(self.play)
        self.rounds_left = 0
        self.session_best = 0
        self.requested = False  # this session was your idea: she keeps playing while she answers
        self.last_session = time.time() - self.SESSION_GAP + 10 * 60  # not right after start-up
        self.last_brag = 0.0

    def playing(self):
        return self.window.isVisible() and self.window.mode == "her"

    # ----- she plays on her own -----
    def tick(self):
        h = self.host
        if self.window.isVisible():
            interrupted = not h.visible() or (not self.requested and (h.busy() or h.on_call()))
            if self.window.mode == "her" and interrupted:
                self._put_away()  # you started talking to her: she stops playing
            return
        if time.time() - self.last_session < self.SESSION_GAP:
            return
        if not h.floor.free(quiet=self.BORED_QUIET) or random.random() > self.CHANCE:
            return
        self._start_session(requested=False)

    @guarded
    def play(self, mode):
        """Start the game because you asked for it in chat."""
        if mode == "you":
            self.challenge()
        else:
            self._start_session(requested=True)

    def _start_session(self, requested):
        self.last_session = time.time()
        self.requested = requested
        self.rounds_left = random.randint(2, 3) if requested else random.randint(1, 3)
        self.session_best = 0
        self._place()
        self.host.avatar.set_expression("认真", hold=8.0, flourish=False)
        self.window.start("her")

    def _place(self):
        """Beside her, at about her waist, on whichever side has room."""
        pg = self.host.avatar.geometry()
        screen = QApplication.screenAt(pg.center()) or QApplication.primaryScreen()
        area = screen.availableGeometry()
        x = pg.left() - WIDTH + int(pg.width() * 0.25)
        if x < area.left():
            x = pg.right() - int(pg.width() * 0.25)
        y = pg.top() + int(pg.height() * 0.5)
        x = min(max(x, area.left()), area.right() - WIDTH)
        y = min(max(y, area.top()), area.bottom() - HEIGHT)
        self.window.move(x, y)

    def _put_away(self):
        self.rounds_left = 0
        self.window.stop()

    @guarded
    def _on_finished(self, who, score):
        avatar, state = self.host.avatar, self.host.state
        key = "runner_best_her" if who == "her" else "runner_best_you"
        record = score > int(state.get(key, 0))
        if record:
            state[key] = score
            self.window.best[who] = score
            self.host.save_state()
        if who == "you":
            self._your_round(score, record)
            return
        self.session_best = max(self.session_best, score)
        if record:
            avatar.set_expression("得意", hold=6.0, flourish=False)
            avatar.play("蹦跳")
        else:
            avatar.set_expression(random.choice(["气鼓鼓", "委屈", "无语"]), hold=5.0, flourish=False)
            avatar.play(random.choice(["跺脚", "叹气", "摇头"]))
        self.rounds_left -= 1
        if self.rounds_left > 0:
            QTimer.singleShot(1800, self._next_round)
        else:
            QTimer.singleShot(2500, self._session_over)

    def _next_round(self):
        if self.window.isVisible() and self.window.mode == "her" and self.rounds_left > 0:
            self.window.start("her")

    @guarded
    def _session_over(self):
        if not (self.window.isVisible() and self.window.mode == "her"):
            return
        QTimer.singleShot(5000, lambda: self.window.isVisible() and self.window.mode == "her" and self.window.stop())
        state = self.host.state
        best, mine, yours = self.session_best, int(state.get("runner_best_her", 0)), int(state.get("runner_best_you", 0))
        if self.requested:
            if self.host.busy() or not self.host.visible():
                return
        elif not self.host.floor.free(quiet=60, gap=60):
            return
        about = f"刚才最好一局 {best} 分，你的历史最高是 {mine} 分"
        about += f"，主人的最高是 {yours} 分" if yours else "，主人还没玩过"
        why = "主人让你玩给他看，你" if self.requested else "你无聊，自己"
        self.host.floor.speak(
            f"（{why}在旁边玩了几局跑酷小游戏（沙滩上跑、跳过螃蟹和箱子、躲海鸥）。{about}。"
            "用一两句话跟主人说说：可以得意、懊恼、找借口，或者邀请主人来比一比。不要提到“系统提示”。）",
            record_as=f"（萝卜子自己玩了几局跑酷，最好 {best} 分）")

    # ----- you play -----
    @guarded
    def challenge(self, *_):  # *_: Qt may pass a 'checked' flag
        if not self.window.isVisible():
            self._place()
        self.rounds_left = 0
        self.host.last_activity = time.time()
        self.window.start("you")
        self.host.avatar.set_expression("期待", hold=6.0, flourish=False)

    def _your_round(self, score, record):
        avatar = self.host.avatar
        hers = int(self.host.state.get("runner_best_her", 0))
        self.host.last_activity = time.time()
        if score > hers and record and time.time() - self.last_brag > 120 and not self.host.busy():
            self.last_brag = time.time()
            self.host.send("", f"（主人在跑酷小游戏里拿了 {score} 分，超过了你的最高纪录 {hers} 分！"
                               "用一两句话反应：不服气、嘴硬或者偷偷佩服都可以。不要提到“系统提示”。）",
                           record_as=f"（主人跑酷拿了 {score} 分，超过了萝卜子的 {hers} 分）", from_user=False)
        elif score < hers // 3:
            avatar.set_expression("坏笑", hold=4.0, flourish=False)
        else:
            avatar.set_expression("惊讶" if score > hers else "微笑", hold=4.0, flourish=False)

    def _on_closed(self):
        self.rounds_left = 0

    def stop(self):
        super().stop()
        self.window.stop()
