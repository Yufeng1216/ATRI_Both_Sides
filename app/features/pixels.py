"""Pixel sprites for 萝卜子跑酷, drawn in a two-tone, black-and-white pixel style.
All original: a shiba inu, crabs, crates and seagulls.
'#' is a dark pixel, '+' a light one, '.' empty; each is drawn PIXEL screen pixels wide."""

PIXEL = 2

# Her runner: an original pixel shiba inu, 20 x 19 side view ('+' = its light cheeks,
# chest, belly, socks and tail underside). The hitbox (26 x 38) covers columns
# DOG_TAIL.. DOG_TAIL+12: the tail is behind it and the snout pokes out in front.
DOG_TAIL = 4
DOG_TOP = [
    ".............#..#...",
    "............##.##...",
    "............######..",
    "...###.....#######..",
    "..#+++#....#####.##.",
    "..#+++#....#########",
    "...###.....####+++++",
    ".....##....###++++..",
    "....###########++...",
    "...############+++..",
    "...############+++..",
    "...#############++..",
    "...##############+..",
    "....##+++++++####...",
    "....###......###....",
]
DOG_LEGS = [  # two galloping frames
    ["...##.........##....",
     "..##...........##...",
     "..#+............#+..",
     ".++..............++."],
    [".....##.....##......",
     "......##...##.......",
     "......#+...#+.......",
     "......++...++......."],
]
DOG_DEAD_EYE = {3: "...###.....####.#...", 5: "..#+++#....####.#.##"}
DOG_DUCK_BODY = [
    "....................",
    "....................",
    "....................",
    "...............#.#..",
    "..###.........#####.",
    ".#+++#........###.##",
    ".#+++#.......#######",
    "..############++++..",
    "..##############++..",
    "...##+++++++####....",
]
DOG_DUCK_LEGS = [["..##+.........##+...", ".++............++..."],
                 ["...##+.......##+....", "...++.........++...."]]


def dog(frame, jumping=False, dead=False):
    """The running sprite (20 x 19)."""
    top = list(DOG_TOP)
    if dead:
        for i, row in DOG_DEAD_EYE.items():
            top[i] = row
    legs = DOG_LEGS[0] if jumping or dead else DOG_LEGS[frame % 2]
    return top + legs


def dog_duck(frame):
    """Lying low (20 x 12)."""
    return DOG_DUCK_BODY + DOG_DUCK_LEGS[frame % 2]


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


def draw(painter, sprite, x, y, color, light=None, pixel=PIXEL):
    """Paint sprite rows with the top-left corner at (x, y): '#' in color, '+' in light."""
    for r, row in enumerate(sprite):
        c = 0
        while c < len(row):
            ch = row[c]
            fill = color if ch == "#" else light if ch == "+" else None
            if fill is None:
                c += 1
                continue
            start = c
            while c < len(row) and row[c] == ch:
                c += 1
            painter.fillRect(int(x + start * pixel), int(y + r * pixel), (c - start) * pixel, pixel, fill)
