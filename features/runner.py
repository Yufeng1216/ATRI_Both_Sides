"""无聊时自己玩小游戏 / 和她比跑酷: when you have ignored her for a while she opens a
little beach runner beside her and plays a few rounds (bot in runner_game.py), pulling
faces as she goes. You can also challenge her: Space / Up to jump, Down to duck."""
import random
import time

from PyQt5.QtCore import QElapsedTimer, QPointF, QRectF, Qt, QTimer, pyqtSignal
from PyQt5.QtGui import QColor, QFont, QLinearGradient, QPainter, QPainterPath, QPen
from PyQt5.QtWidgets import QAction, QApplication, QWidget

from .base import Behavior, guarded
from .runner_game import GROUND, HEIGHT, WIDTH, Bot, RunnerGame

FONT = "Microsoft YaHei UI"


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
        return QRectF(WIDTH - 86, HEIGHT - 26, 76, 20)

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

    # ----- drawing -----
    @guarded
    def paintEvent(self, _):
        p = QPainter(self)
        p.setRenderHint(QPainter.Antialiasing)
        panel = QPainterPath()
        panel.addRoundedRect(QRectF(0.5, 0.5, WIDTH - 1, HEIGHT - 1), 14, 14)
        p.setClipPath(panel)
        sky = QLinearGradient(0, 0, 0, GROUND)
        sky.setColorAt(0, QColor(150, 205, 245))
        sky.setColorAt(1, QColor(225, 242, 252))
        p.fillRect(0, 0, WIDTH, HEIGHT, sky)
        sand = GROUND - 12  # things stand a little into the beach, not on the water line
        p.fillRect(0, sand - 24, WIDTH, 24, QColor(110, 180, 220))   # the sea
        shift = (self.game.distance * 0.3) % 60
        p.setPen(QPen(QColor(235, 248, 255), 2))
        for x in range(-60, WIDTH + 60, 60):                          # waves
            p.drawArc(QRectF(x - shift, sand - 20, 30, 8), 0, 180 * 16)
        p.fillRect(0, sand, WIDTH, HEIGHT - sand, QColor(240, 222, 175))  # sand
        p.setPen(Qt.NoPen)
        p.setBrush(QColor(255, 255, 255, 220))
        cloud = (self.game.distance * 0.1) % (WIDTH + 120)
        for cx, cy in ((WIDTH - cloud, 26), ((WIDTH * 1.6 - cloud) % (WIDTH + 120), 44)):
            p.drawEllipse(QRectF(cx, cy, 46, 14))
            p.drawEllipse(QRectF(cx + 12, cy - 8, 26, 16))
        for ob in self.game.obstacles:
            self._draw_obstacle(p, ob)
        self._draw_her(p)
        self._draw_hud(p)
        p.setClipping(False)
        p.setPen(QPen(QColor(255, 255, 255, 200), 1.5))
        p.setBrush(Qt.NoBrush)
        p.drawPath(panel)

    def _draw_obstacle(self, p, ob):
        x1, y1, x2, y2 = ob.box()
        w, h = x2 - x1, y2 - y1
        if ob.kind == "crab":
            p.setPen(Qt.NoPen)
            p.setBrush(QColor(225, 80, 60))
            p.drawEllipse(QRectF(x1 + 3, y1 + 5, w - 6, h - 5))
            p.drawEllipse(QRectF(x1 - 2, y1 + 1, 8, 7))       # claws
            p.drawEllipse(QRectF(x2 - 6, y1 + 1, 8, 7))
            p.setBrush(Qt.black)
            p.drawEllipse(QRectF(x1 + w / 2 - 5, y1 + 6, 3, 3))
            p.drawEllipse(QRectF(x1 + w / 2 + 2, y1 + 6, 3, 3))
        elif ob.kind.startswith("crate"):
            p.setPen(QPen(QColor(120, 80, 40), 1.5))
            p.setBrush(QColor(190, 140, 85))
            count = 2 if ob.kind == "crates" else 1
            for i in range(count):
                r = QRectF(x1 + i * w / count, y1, w / count, h)
                p.drawRect(r)
                p.drawLine(r.topLeft(), r.bottomRight())
        else:  # a seagull, flapping
            up = (self.frame // 8) % 2 == 0
            p.setPen(QPen(QColor(90, 90, 100), 2.2, cap=Qt.RoundCap))
            mid_y = y1 + h / 2
            wing = -6 if up else 5
            p.drawLine(QPointF(x1, mid_y + wing), QPointF(x1 + w / 2, mid_y))
            p.drawLine(QPointF(x1 + w / 2, mid_y), QPointF(x2, mid_y + wing))
            p.setPen(Qt.NoPen)
            p.setBrush(Qt.white)
            p.drawEllipse(QRectF(x1 + w / 2 - 6, mid_y - 3, 12, 7))

    def _draw_her(self, p):
        """A small original chibi girl: brown hair with a sprout, white dress, running."""
        x1, y1, x2, y2 = self.game.player_box()
        w, h = x2 - x1, y2 - y1
        ducking = h < 30
        head = 15 if not ducking else 13
        cx = x1 + w / 2
        legs_y = y2 - (6 if not ducking else 3)
        p.setPen(QPen(QColor(90, 70, 60), 2.4, cap=Qt.RoundCap))
        swing = 4 if (self.frame // 5) % 2 and self.game.on_ground() and not self.game.over else -4
        p.drawLine(QPointF(cx - 3, legs_y), QPointF(cx - 3 + swing, y2))
        p.drawLine(QPointF(cx + 3, legs_y), QPointF(cx + 3 - swing, y2))
        p.setPen(QPen(QColor(200, 200, 215), 1))
        p.setBrush(QColor(255, 255, 255))
        dress = QPainterPath()
        top = y1 + head - 2
        dress.moveTo(cx - 5, top)
        dress.lineTo(cx + 5, top)
        dress.lineTo(cx + 10, legs_y)
        dress.lineTo(cx - 10, legs_y)
        dress.closeSubpath()
        p.drawPath(dress)
        p.setPen(Qt.NoPen)
        p.setBrush(QColor(255, 226, 205))
        p.drawEllipse(QRectF(cx - head / 2, y1, head, head))
        p.setBrush(QColor(140, 100, 80))                    # hair
        p.drawChord(QRectF(cx - head / 2 - 1, y1 - 1, head + 2, head + 2), 20 * 16, 140 * 16)
        p.drawPie(QRectF(cx - head / 2 - 3, y1 + 1, 7, head), 90 * 16, 180 * 16)
        p.setPen(QPen(QColor(140, 100, 80), 1.6))
        p.drawLine(QPointF(cx, y1), QPointF(cx + 3, y1 - 4))  # the sprout
        p.setPen(Qt.NoPen)
        p.setBrush(QColor(200, 60, 70))
        p.drawEllipse(QRectF(cx + head / 2 - 4, y1 + 1, 5, 5))  # ribbon
        p.setBrush(QColor(60, 50, 50))
        if self.game.over:
            p.setPen(QPen(QColor(60, 50, 50), 1.2))
            for ex in (cx + 1, cx + 5):
                p.drawLine(QPointF(ex - 1.5, y1 + 6), QPointF(ex + 1.5, y1 + 9))
                p.drawLine(QPointF(ex + 1.5, y1 + 6), QPointF(ex - 1.5, y1 + 9))
        else:
            p.drawEllipse(QRectF(cx + 1, y1 + 6, 2.4, 3))
            p.drawEllipse(QRectF(cx + 5, y1 + 6, 2.4, 3))

    def _draw_hud(self, p):
        p.setPen(QColor(40, 60, 90))
        p.setFont(QFont(FONT, 9, QFont.Bold))
        who = "萝卜子在玩" if self.mode == "her" else "你在玩 · 空格跳 ↓蹲"
        p.drawText(QRectF(12, HEIGHT - 26, 220, 20), Qt.AlignLeft | Qt.AlignVCenter, who)
        best = self.best[self.mode]
        p.drawText(QRectF(WIDTH - 230, 6, 196, 18), Qt.AlignRight | Qt.AlignVCenter,
                   f"{self.game.score:05d}   最高 {max(best, self.game.score):05d}")
        p.setPen(QPen(QColor(40, 60, 90), 1.6))
        r = self._close_rect().adjusted(5, 5, -5, -5)
        p.drawLine(r.topLeft(), r.bottomRight())
        p.drawLine(r.topRight(), r.bottomLeft())
        if self.mode == "her" and not self.game.over:
            p.setPen(Qt.NoPen)
            p.setBrush(QColor(255, 255, 255, 200))
            p.drawRoundedRect(self._challenge_rect(), 9, 9)
            p.setPen(QColor(40, 60, 90))
            p.setFont(QFont(FONT, 8))
            p.drawText(self._challenge_rect(), Qt.AlignCenter, "我也要玩！")
        if self.game.over:
            p.setFont(QFont(FONT, 12, QFont.Bold))
            p.setPen(QColor(200, 60, 70))
            text = "撞到啦！" + ("  空格 / 点击 再来" if self.mode == "you" else "")
            p.drawText(QRectF(0, 40, WIDTH, 30), Qt.AlignCenter, text)


class RunnerPlay(Behavior):
    key = "play_when_bored"
    label = "无聊时自己玩小游戏"
    interval = 10000
    default = True
    said_on = "开（你很久没理她时，她会在旁边自己玩跑酷）"
    said_off = "关"
    bubble_on = "嘿嘿，主人不理我的时候，萝卜子就自己玩小游戏~"
    bubble_off = "好吧，那我乖乖待着。"
    BORED_QUIET = 8 * 60      # you have been quiet this long ...
    SESSION_GAP = 45 * 60     # ... and she has not played for this long
    CHANCE = 0.35             # per tick once both hold

    def __init__(self, host, config):
        super().__init__(host)
        self.window = RunnerWindow()
        self.window.best = {"her": int(host.state.get("runner_best_her", 0)),
                            "you": int(host.state.get("runner_best_you", 0))}
        self.window.finished.connect(self._on_finished)
        self.window.challenge.connect(self.challenge)
        self.window.closed.connect(self._on_closed)
        self.rounds_left = 0
        self.session_best = 0
        self.last_session = time.time() - self.SESSION_GAP + 10 * 60  # not right after start-up
        self.last_brag = 0.0

    def menu_items(self, menu):
        act = QAction("和她比跑酷", menu)
        act.triggered.connect(self.challenge)
        return [act]

    # ----- she plays on her own -----
    def tick(self):
        h = self.host
        if self.window.isVisible():
            if self.window.mode == "her" and (h.busy() or h.on_call() or not h.visible()):
                self._put_away()  # you started talking to her: she stops playing
            return
        if time.time() - self.last_session < self.SESSION_GAP:
            return
        if not h.floor.free(quiet=self.BORED_QUIET, gap=0) or random.random() > self.CHANCE:
            return
        self.last_session = time.time()
        self.rounds_left = random.randint(1, 3)
        self.session_best = 0
        self._place()
        self.host.pet.set_expression("认真", hold=8.0, flourish=False)
        self.window.start("her")

    def _place(self):
        """Beside her, at about her waist, on whichever side has room."""
        pg = self.host.pet.geometry()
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
        pet, state = self.host.pet, self.host.state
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
            pet.set_expression("得意", hold=6.0, flourish=False)
            pet.play("蹦跳")
        else:
            pet.set_expression(random.choice(["气鼓鼓", "委屈", "无语"]), hold=5.0, flourish=False)
            pet.play(random.choice(["跺脚", "叹气", "摇头"]))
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
        if not self.host.floor.free(quiet=60, gap=60):
            return
        about = f"刚才最好一局 {best} 分，你的历史最高是 {mine} 分"
        about += f"，主人的最高是 {yours} 分" if yours else "，主人还没玩过"
        self.host.floor.speak(
            f"（你无聊，自己在旁边玩了几局跑酷小游戏（沙滩上跑、跳过螃蟹和箱子、躲海鸥）。{about}。"
            "用一两句话跟主人说说：可以得意、懊恼、找借口，或者邀请主人来比一比。不要提到“系统提示”。）",
            record_as=f"（萝卜子自己玩了几局跑酷，最好 {best} 分）")

    # ----- you play -----
    @guarded
    def challenge(self):
        if not self.window.isVisible():
            self._place()
        self.rounds_left = 0
        self.host.last_activity = time.time()
        self.window.start("you")
        self.host.pet.set_expression("期待", hold=6.0, flourish=False)

    def _your_round(self, score, record):
        pet = self.host.pet
        hers = int(self.host.state.get("runner_best_her", 0))
        self.host.last_activity = time.time()
        if score > hers and record and time.time() - self.last_brag > 120 and not self.host.busy():
            self.last_brag = time.time()
            self.host.send("", f"（主人在跑酷小游戏里拿了 {score} 分，超过了你的最高纪录 {hers} 分！"
                               "用一两句话反应：不服气、嘴硬或者偷偷佩服都可以。不要提到“系统提示”。）",
                           record_as=f"（主人跑酷拿了 {score} 分，超过了萝卜子的 {hers} 分）", from_user=False)
        elif score < hers // 3:
            pet.set_expression("坏笑", hold=4.0, flourish=False)
        else:
            pet.set_expression("惊讶" if score > hers else "微笑", hold=4.0, flourish=False)

    def _on_closed(self):
        self.rounds_left = 0

    def stop(self):
        super().stop()
        self.window.stop()
