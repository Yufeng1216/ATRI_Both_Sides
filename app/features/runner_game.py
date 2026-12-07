"""萝卜子跑酷: a small endless runner (black-and-white pixel art, see pixels.py). Pure game rules, no Qt, so it can be
tested and driven by a bot (bot.py) or by you (the window in runner.py)."""
import random

WIDTH, HEIGHT = 480, 150
GROUND = 122          # y of the sand line
PLAYER_X = 46
STAND_H, DUCK_H, PLAYER_W = 38, 24, 26  # the shiba's hitbox (pixels.py)
GRAVITY = 2300.0      # px/s^2
JUMP_V = 530.0        # px/s: a jump peaks about 61 px up
START_SPEED, MAX_SPEED, SPEED_UP = 270.0, 620.0, 7.0  # px/s, px/s, px/s per second

# kind: (width, height, height of its bottom above the sand)
OBSTACLES = {
    "crab": (24, 16, 0),
    "crate": (22, 32, 0),
    "crates": (40, 32, 0),
    "gull_low": (30, 16, 12),    # jump over it
    "gull_high": (30, 16, 30),   # duck under it
}


class Obstacle:
    __slots__ = ("kind", "x", "w", "h", "lift", "passed")

    def __init__(self, kind, x):
        self.kind, self.x = kind, x
        self.w, self.h, self.lift = OBSTACLES[kind]
        self.passed = False

    def box(self):
        """(left, top, right, bottom) in screen coordinates."""
        bottom = GROUND - self.lift
        return self.x, bottom - self.h, self.x + self.w, bottom

    @property
    def flying(self):
        return self.kind.startswith("gull")


class RunnerGame:
    def __init__(self, seed=None):
        self.rng = random.Random(seed)
        self.reset()

    def reset(self):
        self.y = 0.0          # height of her feet above the sand
        self.vy = 0.0
        self.ducking = False
        self.speed = START_SPEED
        self.distance = 0.0
        self.time = 0.0
        self.obstacles = []
        self.next_gap = 260.0
        self.over = False

    # ----- controls -----
    def jump(self):
        if not self.over and self.y <= 0.0:
            self.vy = JUMP_V
            self.ducking = False

    def duck(self, down):
        self.ducking = bool(down) and not self.over
        if self.ducking and self.y > 0:
            self.vy = min(self.vy, -JUMP_V * 0.6)  # drop faster

    # ----- state -----
    @property
    def score(self):
        return int(self.distance / 10)

    def on_ground(self):
        return self.y <= 0.0

    def player_box(self):
        h = DUCK_H if self.ducking and self.on_ground() else STAND_H
        bottom = GROUND - self.y
        return PLAYER_X, bottom - h, PLAYER_X + PLAYER_W, bottom

    def ahead(self):
        """The nearest obstacle not yet behind her, or None."""
        for ob in self.obstacles:
            if ob.x + ob.w > PLAYER_X:
                return ob
        return None

    # ----- simulation -----
    def step(self, dt):
        """Advance dt seconds. Returns events: "dead", or ("passed", obstacle)."""
        if self.over:
            return []
        events = []
        self.time += dt
        self.speed = min(MAX_SPEED, self.speed + SPEED_UP * dt)
        moved = self.speed * dt
        self.distance += moved
        if self.y > 0.0 or self.vy > 0.0:
            self.vy -= GRAVITY * dt
            self.y = max(0.0, self.y + self.vy * dt)
            if self.y == 0.0:
                self.vy = 0.0
        for ob in self.obstacles:
            ob.x -= moved
            if not ob.passed and ob.x + ob.w < PLAYER_X:
                ob.passed = True
                events.append(("passed", ob))
        self.obstacles = [ob for ob in self.obstacles if ob.x + ob.w > -10]
        self.next_gap -= moved
        if self.next_gap <= 0:
            self._spawn()
        if self._hit():
            self.over = True
            events.append("dead")
        return events

    def _spawn(self):
        kinds = ["crab", "crab", "crate", "crates"]
        if self.score > 150:
            kinds += ["gull_low", "gull_high"]
        if self.score > 500:
            kinds += ["gull_high", "crates"]
        self.obstacles.append(Obstacle(self.rng.choice(kinds), WIDTH + 10))
        # Room to land and jump again grows with speed, so it stays fair.
        least = self.speed * 0.62 + 60
        self.next_gap = self.rng.uniform(least, least * 1.9)

    def _hit(self):
        px1, py1, px2, py2 = self.player_box()
        inset = 4  # a little forgiving at the edges
        for ob in self.obstacles:
            ox1, oy1, ox2, oy2 = ob.box()
            if px1 + inset < ox2 - inset and ox1 + inset < px2 - inset and py1 + inset < oy2 and oy1 + inset < py2:
                return True
        return False


class Bot:
    """How she plays: watches the next obstacle and jumps or ducks in time, with human
    reaction jitter and the odd mistake, more of them as it speeds up."""

    def __init__(self, game, skill=1.0, seed=None):
        self.game, self.skill = game, skill
        self.rng = random.Random(seed)
        self.plan = {}  # obstacle -> distance at which she reacts (None: she fumbles it)

    def slip_chance(self):
        """Chance to fumble the next obstacle: about 1% at the start, 4% at top speed."""
        fast = (self.game.speed - START_SPEED) / (MAX_SPEED - START_SPEED)
        return (0.01 + 0.03 * fast) / self.skill

    def _trigger(self, ob):
        g = self.game
        key = ob
        if key not in self.plan:
            # Take off so the top of the jump is over the middle of the obstacle (for a
            # high gull: duck a little before it arrives), plus reaction jitter; now and
            # then she just misses it.
            if ob.kind == "gull_high":
                ideal = g.speed * 0.12 + 10
            else:
                ideal = g.speed * (JUMP_V / GRAVITY) - (ob.w + PLAYER_W) / 2
            if self.rng.random() < self.slip_chance():
                self.plan[key] = None
            else:
                self.plan[key] = ideal * self.rng.uniform(0.9, 1.1)
        return self.plan[key]

    def act(self):
        g = self.game
        ob = g.ahead()
        if ob is None:
            g.duck(False)
            return
        gap = ob.x - (PLAYER_X + PLAYER_W)
        trigger = self._trigger(ob)
        if trigger is None:  # she did not see this one coming
            g.duck(False)
            return
        if ob.kind == "gull_high":
            g.duck(gap < trigger + ob.w)
            return
        g.duck(False)
        if gap <= trigger and g.on_ground():
            g.jump()
        if len(self.plan) > 20:  # forget the ones already behind her
            self.plan = {o: v for o, v in self.plan.items() if o in g.obstacles}
