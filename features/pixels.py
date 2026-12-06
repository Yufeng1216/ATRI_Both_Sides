"""Pixel sprites for 萝卜子跑酷, drawn in a two-tone, black-and-white pixel style.
All original: a little girl with a hair sprout, crabs, crates and seagulls.
'#' is a dark pixel, '.' is empty; each sprite pixel is drawn PIXEL screen pixels wide."""

PIXEL = 2

RUN_TOP = [  # her head and dress, 12 x 17 (the eye is the gap in row 5)
    "......#.....",
    ".....##.....",
    "...######...",
    "..########..",
    "..########..",
    "..#####.##..",
    "..########..",
    "..########..",
    "..#.#####...",
    "..#..###....",
    "..#.#####...",
    "...#######..",
    "...#######..",
    "..#########.",
    "..#########.",
    ".###########",
    ".###########",
]
RUN_LEGS = [  # 12 x 4, two frames
    ["....#..#....",
     "....#..#....",
     "...#....#...",
     "...#....#..."],
    ["....#..#....",
     ".....##.....",
     ".....##.....",
     ".....#.#...."],
]
JUMP_LEGS = ["....#..#....",
             "....#..#....",
             "....#..#....",
             "...##..##..."]
DEAD_EYE_ROWS = {4: "..####.#.#..", 5: "..#####.##..", 6: "..####.#.#.."}

DUCK = [  # 12 x 12, two frames (the legs differ)
    ["............",
     "......#.....",
     "....######..",
     "...########.",
     "...#####.##.",
     "...########.",
     ".##########.",
     "############",
     "############",
     ".##########.",
     "..#..#..#...",
     "..#..#..#..."],
    None,
]
DUCK[1] = DUCK[0][:10] + [".#..#..#....", ".#..#..#...."]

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


def girl(frame, jumping=False, dead=False):
    """Her running sprite (12 x 21)."""
    top = list(RUN_TOP)
    if dead:
        for i, row in DEAD_EYE_ROWS.items():
            top[i] = row
    legs = JUMP_LEGS if jumping or dead else RUN_LEGS[frame % 2]
    return top + legs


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
