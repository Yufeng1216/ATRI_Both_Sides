"""Pixel sprites for 萝卜子跑酷, drawn in a two-tone, black-and-white pixel style.
All original: a chubby baby dinosaur, crabs, crates and seagulls.
'#' is a dark pixel, '.' is empty; each sprite pixel is drawn PIXEL screen pixels wide."""

PIXEL = 2

# Her runner: an original chubby baby dinosaur (big round head, back spikes), 15 x 21.
# The spikes (the first DINO_TAIL columns) stick out past the hitbox.
DINO_TAIL = 3
DINO_TOP = [
    ".......######..",
    ".....##########",
    "....###########",
    "....####..#####",
    "...#####.######",
    "..#############",
    "...############",
    "..##########.##",
    ".#.##########..",
    ".############..",
    "..###########..",
    "#.##########...",
    "############...",
    ".###########...",
    "..#########....",
    "...#######.....",
    "...##...##.....",
]
DINO_LEGS = [  # two running frames
    ["...##...##.....",
     "...##...##.....",
     "...##..........",
     "..###.........."],
    ["...##...##.....",
     "...##...##.....",
     "........##.....",
     "........###...."],
]
DINO_JUMP = ["...##...##.....",
             "...##...##.....",
             "...##...##.....",
             "..###..###....."]
DINO_DEAD_EYE = {2: "....####.#.####", 3: "....#####.#####", 4: "...#####.#.####"}
DINO_DUCK_BODY = [
    "...............",
    "...............",
    ".........#####.",
    "........#######",
    "..#.....###..##",
    ".##.##.########",
    "##############.",
    ".#############.",
    "..###########..",
    "...#########...",
]
DINO_DUCK_LEGS = [["...##....##....", "..###.........."],
                  ["...##....##....", "........###...."]]


def dino(frame, jumping=False, dead=False):
    """The running sprite (15 x 21)."""
    top = list(DINO_TOP)
    if dead:
        for i, row in DINO_DEAD_EYE.items():
            top[i] = row
    legs = DINO_JUMP if jumping or dead else DINO_LEGS[frame % 2]
    return top + legs


def dino_duck(frame):
    """Ducking (15 x 12)."""
    return DINO_DUCK_BODY + DINO_DUCK_LEGS[frame % 2]


CRAB = [  # 12 x 8
    "#..........#",
    "##........##",
    ".#..#..#..#.",
    "..########..",
    ".##########.",
    "############",
    "#.#.#..#.#.#",
    "#..#....#..#",
]

GULL = [  # 15 x 8, wings up / down
    ["#.............#",
     "##...........##",
     ".##.........##.",
     "..###.....###..",
     "....###.###....",
     ".....#####.....",
     "......###......",
     "..............."],
    ["...............",
     "...............",
     "......###......",
     "....#######....",
     "..###.....###..",
     ".##.........##.",
     "##...........##",
     "#.............#"],
]

CLOUD = [  # 23 x 7, outline only
    "..........#####........",
    "........##.....##......",
    "....####.........#.....",
    "..##..............###..",
    ".#...................#.",
    "#.....................#",
    "#######################",
]


def crate(w, h):
    """A crate w x h sprite pixels: a frame with one diagonal brace."""
    rows = []
    for y in range(h):
        row = []
        for x in range(w):
            edge = x in (0, w - 1) or y in (0, h - 1)
            brace = abs(x - (w - 1) * (h - 1 - y) / max(1, h - 1)) < 0.75
            row.append("#" if edge or brace else ".")
        rows.append("".join(row))
    return rows


def draw(painter, sprite, x, y, color, pixel=PIXEL):
    """Paint sprite rows with the top-left corner at (x, y)."""
    painter.setPen(color)  # no-op for fillRect; kept so callers' pens are not relied on
    for r, row in enumerate(sprite):
        c = 0
        while c < len(row):
            if row[c] != "#":
                c += 1
                continue
            start = c
            while c < len(row) and row[c] == "#":
                c += 1
            painter.fillRect(int(x + start * pixel), int(y + r * pixel), (c - start) * pixel, pixel, color)
