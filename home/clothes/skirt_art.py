"""What is woven, printed and stitched on the skirts, drawn at the size it is worn; the folds of skirt.py shade it."""
from math import cos, pi, sin
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from .details import SIZE
from .skirt import APRON, CUTS, MAIN, STRIP, clip, fold, soft

WIDE = 3024  # points once round
MILK = '#fff6e6'


def rgb(c):
    return np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], float)


def mix(a, b, k):
    v = rgb(a) * (1 - k) + rgb(b) * k
    return '#%02x%02x%02x' % tuple(int(round(x)) for x in v)


def screened(im):
    """The page leaves out the last curve of the screen; most of it is given back here, as in ../dye_resident.py."""
    import pack_resident
    a = np.asarray(im).astype(float) / 255
    a[..., :3] = .2 * a[..., :3] + .8 * pack_resident.screen(a[..., :3])
    return Image.fromarray((clip(a) * 255 + .5).astype(np.uint8), im.mode)


class Pen:
    """Draws at twice the size with smooth edges."""
    def __init__(self, w, h, ground, k=2):
        self.w, self.h, self.k = w, h, k
        self.im = Image.new('RGBA', (w * k, h * k), ground)
        self.d = ImageDraw.Draw(self.im)

    def s(self, pts):
        return [(x * self.k, y * self.k) for x, y in pts]

    def poly(self, pts, c):
        self.d.polygon(self.s(pts), c)

    def line(self, pts, c, w=1.5):
        p, r = self.s(pts), w * self.k / 2
        self.d.line(p, c, max(1, round(2 * r)), joint='curve')
        if r > 1.5:
            for x, y in (p[0], p[-1]):
                self.d.ellipse((x - r, y - r, x + r, y + r), c)

    def disc(self, x, y, r, c, ry=None):
        ry = r if ry is None else ry
        self.d.ellipse([v * self.k for v in (x - r, y - ry, x + r, y + ry)], c)

    def stitch(self, pts, c, w=2.2, long=13, gap=9):
        p = np.array(pts, float)
        d = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
        for a in np.arange(0, d[-1] - long * .6, long + gap):
            t = np.linspace(a, min(d[-1], a + long), 3)
            self.line(list(zip(np.interp(t, d, p[:, 0]), np.interp(t, d, p[:, 1]))), c, w)

    def leaf(self, x, y, long, turn, c, vein=None):
        t = np.linspace(0, 1, 9)
        side = .27 * long * np.sin(pi * t ** .8)
        u, v = np.r_[t * long, t[::-1] * long], np.r_[side, -side[::-1]]
        self.poly([(x + a * cos(turn) - b * sin(turn), y + a * sin(turn) + b * cos(turn)) for a, b in zip(u, v)], c)
        if vein:
            self.line([(x + long * f * cos(turn), y + long * f * sin(turn)) for f in (.1, .8)], vein, max(1, long * .05))

    def berry(self, x, y, r, tilt=0.):
        t = np.linspace(0, 2 * pi, 40)
        at = lambda px, py: (x + r * (px * cos(tilt) - py * sin(tilt)), y + r * (px * sin(tilt) + py * cos(tilt)))
        body = lambda k, dx=0, dy=0: [at(dx + k * .86 * sin(v) * (1 + .3 * cos(v)), dy - k * cos(v)) for v in t]
        self.poly(body(1), '#b92a42')
        self.poly(body(.93, -.04, -.03), '#e2465a')
        self.poly(body(.62, -.17, -.17), '#ef6673')
        for px, py in [(-.42, -.2), (0, -.3), (.42, -.2), (-.22, .1), (.22, .1), (0, .42), (-.5, -.52), (.5, -.52)]:
            a, b = at(px, py)
            self.disc(a, b, r * .055, '#ffe9b0', r * .085)
        for i in range(5):
            a, b = at(0, -.86)
            self.leaf(a, b, r * .72, tilt + pi / 2 + (i - 2) * .72, '#5d9a5c' if i % 2 else '#79b56c')
        self.line([at(0, -.88), at(.1, -1.32)], '#5d9a5c', r * .13)

    def blossom(self, x, y, r, c, heart='#ffd36b'):
        for i in range(5):
            a = i * 2 * pi / 5 - pi / 2
            self.disc(x + .58 * r * cos(a), y + .58 * r * sin(a), r * .5, c)
        self.disc(x, y, r * .3, heart)

    def rose(self, x, y, r, c, turn=0.):
        dark, pale = mix(c, '#5a1030', .45), mix(c, '#fff0ea', .45)
        for n, far, size, k in ((5, .56, .56, .0), (5, .38, .46, .5), (3, .2, .34, 1.0)):
            for i in range(n):
                a = turn + k + i * 2 * pi / n
                px, py = x + far * r * cos(a), y + far * r * sin(a)
                self.disc(px, py, size * r, dark)
                self.disc(px + .02 * r, py - .02 * r, size * r * .92, mix(c, pale, .18 + .3 * (1 - far)))
                self.disc(px - .1 * r * cos(a), py - .1 * r * sin(a), size * r * .74, c)
        t = np.linspace(0, 3.6 * pi, 40)
        self.line([(x + r * .021 * v * cos(v + turn), y + r * .021 * v * sin(v + turn)) for v in t], dark, r * .055)

    def done(self):
        return self.im.resize((self.w, self.h), Image.LANCZOS)


def woven(h, ground, stripes, sett, up=None):
    """A tartan: (from, to, colour, how much) across the sett, the same both ways, in twill."""
    y, x = np.mgrid[0:h, 0:WIDE]
    out = np.tile(rgb(ground), (h, WIDE, 1))
    twill = (((x + y) // 3) % 2).astype(float)
    for axis, v in enumerate((x, y if up is None else y * sett / up)):
        q = v % sett / sett
        for a, b, c, k in stripes:
            on = ((q >= a) & (q < b)) * k * (.72 + .28 * (twill if axis else 1 - twill))
            out += (rgb(c) - out) * on[..., None]
    return out


def lace(im, pen_colour, scallops, top=0):
    """Cuts a scalloped, pierced border into the lower edge of a picture."""
    w, h = im.size
    k = 2
    m = Image.new('L', (w * k, h * k), 255)
    d = ImageDraw.Draw(m)
    step = w * k / scallops
    r = step * .56
    d.rectangle((0, h * k - r * 1.02, w * k, h * k), 0)
    for i in range(scallops + 1):
        x = (i + .5) * step
        d.ellipse((x - r, h * k - 2 * r - 1, x + r, h * k - 1), 255)
    for i in range(scallops):
        x = (i + .5) * step
        for a in (-.9, 0, .9):
            px, py, s = x + r * .58 * sin(a), h * k - r + r * .5 * cos(a), r * .115
            d.ellipse((px - s, py - s * 1.3, px + s, py + s * 1.3), 0)
        px, py, s = i * step + step, h * k - 2.1 * r, r * .17
        d.ellipse((px - s, py - s, px + s, py + s), 0)
    im.putalpha(m.resize((w, h), Image.LANCZOS))
    return im


def shaded(a, style, band, strength=1., dye=(.62, .5, .72)):
    """Light and shadow of the folds, on an array of colours (h, WIDE, 3)."""
    h = a.shape[0]
    s = np.linspace(0, 1, h)[:, None]
    ang = np.linspace(-pi, pi, WIDE, endpoint=False)[None]
    t = clip((s - band) / (1 - band))
    c = CUTS[style]
    wob = ang + .004 * np.sin(7 * t + 5 * ang)
    f = fold(style, wob, t * np.ones_like(ang))
    # a little of how each fold turns to the light, a little of how deep it lies
    d = np.gradient(f, axis=1) * WIDE / 2 / pi
    n = {'knife': c.get('folds', 1) * .7, 'gather': 11, 'godet': c.get('folds', 1) * .75}[c['kind']]
    turn = np.clip(d / n, -1.6, 1.6)
    k = 1 - .13 * turn - .11 * clip(-f) + .07 * clip(f)
    if c['kind'] == 'knife':  # the edge of a pleat throws a narrow shadow on the next
        q = (wob / (2 * pi) * c['folds'] + c['folds'] / 2) % 1
        open_ = .35 + .65 * soft(t / .7)
        k = 1 - .34 * np.exp(-q / .085) * open_ - .07 * (1 - q) + .11 * np.exp(-((q - .74) / .13) ** 2) * open_ - .3 * np.exp(-((q - .955) / .022) ** 2)
        i = np.floor(wob / (2 * pi) * c['folds'] + c['folds'] / 2)
        k += .035 * np.sin(i * 2.4 + 1) + .02 * np.sin(i * 5.1)
    # drawn in at the band, and darker towards the hem
    k -= .2 * np.exp(-t / .035) * (s > band)
    k -= .10 * np.exp(-t / .16) * clip(np.sin(43 * ang + 2 * np.sin(9 * ang) + 6 * t)) * (s > band)
    k -= .06 * soft((t - .7) / .3)
    k = np.where(s < band, 1 - .10 * abs(s / band - .35) / .65, k)
    dark = np.clip(1 - k, 0, .75)[..., None] * strength
    a = a * (1 - dark) + a * np.array(dye) * dark * .55  # shadows keep some colour
    lift = np.clip(k - 1, 0, .4)[..., None] * strength
    return a + (255 - a) * lift * .9


def belt(pen, style, h, colour):
    pen.d.rectangle((0, 0, pen.w * pen.k, h * pen.k), colour)
    for y in (.17, .83):
        pen.stitch([(0, y * h), (pen.w, y * h)], mix(colour, '#ffffff', .4), 2, 12, 9)
    pen.line([(0, h - 1), (pen.w, h - 1)], mix(colour, '#000000', .4), 3)


def skirt(b, style):
    m = b.skirt
    h = int(WIDE * m['long'] / m['round'])
    band = m['band'] * h
    hem = lambda k: h - k * WIDE / m['round'] / 1000  # so many millimetres above the edge
    mm = WIDE / m['round'] / 1000
    raw = False
    if style in ('knit', 'plum', 'books', 'river', 'oven'):
        n = CUTS[style].get('folds', 24)
        pleat = WIDE / n
        if style == 'knit':
            base = woven(h, '#8c2f45', [(.0, .24, '#4b1c38', .8), (.42, .46, '#f6dfb2', .8), (.60, .82, '#5a2140', .45), (.70, .72, '#f0a08e', .8)], pleat, 46 * mm)
        elif style == 'plum':
            base = woven(h, '#34467a', [(.0, .3, '#1c2650', .75), (.44, .48, '#f3e6cc', .85), (.62, .67, '#d2475e', .85), (.80, .82, '#8fa7dc', .7)], pleat, 48 * mm)
        elif style == 'books':
            base = woven(h, '#a56a45', [(.0, .26, '#633a2c', .75), (.40, .435, '#f7e3b8', .85), (.56, .74, '#6f7a4e', .5), (.64, .665, '#d9583f', .7)], pleat, 58 * mm)
        elif style == 'river':
            base = woven(h, '#3f5c9c', [(.48, .495, '#7f9cd0', .45)], pleat / 2, 1e6)
        else:
            base = woven(h, '#fbf1da', [(0, .5, '#8dbb84', .62)], WIDE / 56)
    else:
        ground = {'summer': '#fbd9d6', 'linen': '#46866f', 'rose': '#22534b'}[style]
        base = np.tile(rgb(ground), (h, WIDE, 1))
        rng = np.random.default_rng(3)
        slub = np.asarray(Image.fromarray((rng.random((h // 2, WIDE // 30)) * 255).astype(np.uint8)).resize((WIDE, h), Image.BICUBIC)).astype(float) / 255 - .5
        base *= 1 + slub[..., None] * (.05 if style != 'rose' else .09)
    ink = Pen(WIDE, h, (0, 0, 0, 0))
    if style == 'summer':
        rows, n = 5, 15
        for j in range(rows):
            y = band + (h - 34 * mm - band) * (j + .62) / rows
            for i in range(n):
                x = (i + .25 + .5 * (j % 2)) * WIDE / n
                ink.berry(x, y, (12.5 if (i + j) % 3 else 15) * mm, .35 * sin(i * 2.1 + j))
                u, v = x + .5 * WIDE / n, y + 3 * mm * sin(i * 1.7 + j)
                if (i + 2 * j) % 2:
                    ink.blossom(u, v, 7 * mm, '#fffdf6')
                else:
                    ink.leaf(u, v, 10 * mm, i * 1.3, '#8dbb84', '#6fa069')
        for x in np.arange(0, WIDE, 14 * mm):  # a gingham ribbon above the hem
            ink.poly([(x, hem(25)), (x + 7 * mm, hem(25)), (x + 7 * mm, hem(9)), (x, hem(9))], '#ef8d92')
        ink.d.rectangle((0, hem(25) * 2, WIDE * 2, hem(9) * 2), '#f6b3b3')
        for x in np.arange(0, WIDE, 14 * mm):
            for j, (y0, y1) in enumerate(((25, 19.7), (19.7, 14.3), (14.3, 9))):
                ink.d.rectangle((x * 2, hem(y0) * 2, (x + 7 * mm) * 2, hem(y1) * 2), '#e76f7b' if j == 1 else '#fff1ec')
        for y in (25.5, 8.5):
            ink.line([(0, hem(y)), (WIDE, hem(y))], '#fffaf2', 5)
            ink.stitch([(0, hem(y)), (WIDE, hem(y))], '#e2707c', 2)
        belt(ink, style, band, '#d8404f')
    if style == 'linen':
        x = np.arange(0, WIDE + 1, 6.)
        vine = lambda v, n, up, big: hem(up) + big * mm * np.sin(n * 2 * pi * v / WIDE)
        ink.d.rectangle((0, hem(13) * 2, WIDE * 2, hem(4) * 2), '#fbe9cc')
        ink.stitch([(0, hem(8.5)), (WIDE, hem(8.5))], '#d9566e', 3, 16, 10)
        n = 9
        ink.line(list(zip(x, vine(x, n, 58, 17))), '#b9d39a', 7)
        for i in range(n * 2):
            v = (i + .5) * WIDE / n / 2
            up = 1 if i % 2 == 0 else -1  # where the vine lies low, a rose stands above it
            y = float(vine(v, n, 58, 17))
            for k in (-1, 1):
                for f, l in ((24, 21), (42, 15)):
                    u = v + k * f * mm
                    ink.leaf(u, float(vine(u, n, 58, 17)), l * mm, -pi / 2 * up + k * .7, '#a9cf8e' if f > 30 else '#8fbd7c', '#6fa069')
            if i % 2 == 0:
                ink.rose(v, y - 9 * mm, 21 * mm, '#e2607a', i)
            else:
                ink.rose(v, y + 6 * mm, 14 * mm, '#f7a99b', i)
            t = v + WIDE / n / 4
            for q in range(3):
                ink.disc(t + (q - 1) * 7 * mm, float(vine(t, n, 58, 17)) - (17 + 5 * (q % 2)) * mm, 3.2 * mm, '#ffe3a1')
        for j in range(3):  # and a few loose sprigs higher up
            for i in range(8):
                u, y = (i + .5 * (j % 2) + .25) * WIDE / 8, band + (h * .62 - band) * (j + .8) / 3
                ink.line([(u, y + 13 * mm), (u + 2 * mm, y)], '#a9cf8e', 4)
                for k in (-1, 1):
                    ink.leaf(u, y + 9 * mm, 10 * mm, -pi / 2 + k * .9, '#a9cf8e')
                ink.rose(u + 2 * mm, y - 2 * mm, 7.5 * mm, '#f0889a', i)
        belt(ink, style, band, '#b8475f')
    if style == 'rose':
        raw = True
        d, l = mix('#22534b', '#000000', .45), mix('#22534b', '#ffffff', .3)
        mid = WIDE / 2
        ink.line([(mid + 34 * mm, band), (mid + 34 * mm, h)], d, 5)  # the overlap
        ink.stitch([(mid + 29 * mm, band), (mid + 29 * mm, h)], l, 2.4)
        ink.line([(0, band), (0, h)], d, 6)
        for k in (-1, 1):
            for y in np.arange(band + 30 * mm, h - 30 * mm, 48 * mm):
                x = mid + k * 21 * mm
                ink.disc(x + 1.2 * mm, y + 1.6 * mm, 8.2 * mm, d)
                ink.disc(x, y, 7.8 * mm, '#c08a4e')
                ink.disc(x, y, 6.2 * mm, '#f1c98b')
                for q in (-1, 1):
                    ink.disc(x + q * 1.7 * mm, y, 1 * mm, '#7a5230')
            x = mid + k * 150 * mm
            y = band + 50 * mm
            ink.poly([(x - 48 * mm, y), (x + 48 * mm, y - k * 7 * mm), (x + 48 * mm, y + (17 - k * 7) * mm), (x - 48 * mm, y + 17 * mm)], mix('#22534b', '#ffffff', .09))
            ink.stitch([(x - 45 * mm, y + 13 * mm), (x + 45 * mm, y + (13 - k * 7) * mm)], l, 2.2)
            ink.line([(x - 48 * mm, y + 17 * mm), (x + 48 * mm, y + (17 - k * 7) * mm)], d, 5)
            for q, r in ((0, 19), (1, 14), (2, 10)):  # roses in the corners of the front
                u, v = mid + k * (74 + q * 38) * mm, hem(33 - 5 * q)
                ink.line([(u - k * 22 * mm, v + 10 * mm), (u, v + 5 * mm), (u + k * 24 * mm, v + 9 * mm)], '#b9d39a', 5)
                for w in (-1, 1):
                    ink.leaf(u + w * 8 * mm, v + 4 * mm, 17 * mm, pi / 2 - w * 1.25, '#a9cf8e', '#6fa069')
                ink.rose(u, v, r * mm, '#d95a76', q)
        for y in (5, 9):
            ink.stitch([(0, hem(y)), (WIDE, hem(y))], l, 2.4)
        belt(ink, style, band, mix('#22534b', '#000000', .3))
    if style == 'river':
        r = 15 * mm
        n = round(WIDE / (2 * r))
        r = WIDE / n / 2
        tones = ['#2f4a86', '#dfeef4', '#4f78b4', '#dfeef4', '#6fa0cd', '#eaf5f8']
        for j in range(9):  # waves, thinning out upwards
            y = hem(84) + j * r * .5
            for i in range(-1, n + 1):
                if j < 4 and (i * 5 + j * 3) % 7 < 4 - j:
                    continue
                x = (i + .5 * (j % 2) + .5) * 2 * r
                for q, c in enumerate(tones):
                    ink.disc(x, y + r, r * (1 - q * .17), c)
        ink.d.rectangle((0, hem(12) * 2, WIDE * 2, h * 2), '#2f4a86')
        ink.line([(0, hem(12)), (WIDE, hem(12))], '#dfeef4', 4)
        ink.stitch([(0, hem(6)), (WIDE, hem(6))], '#9fc4e2', 2.4)
        for i in range(12):  # plovers over the water
            x, y, k = (i + .3 + .2 * sin(i * 3)) * WIDE / 12, hem(118 + 30 * abs(sin(i * 1.9))), 1.25 * mm
            up = -.3 * cos(i)
            at = lambda px, py: (x + k * (px * cos(up) - py * sin(up)), y + k * (px * sin(up) + py * cos(up)))
            for pts in ([(-9, 1), (-4, -4), (3, -5), (8, -2), (11, -1), (7, 2), (0, 5), (-6, 4)], [(-1, -3), (-9, -14), (-1, -11), (5, -3)], [(2, -4), (6, -14), (9, -5)]):
                ink.poly([at(*p) for p in pts], MILK)
            ink.disc(*at(6.5, -2), 1 * mm, '#2f4a86')
        belt(ink, style, band, '#2b3f74')
    if style in ('knit', 'plum', 'books'):
        c = {'knit': '#4b1c38', 'plum': '#1c2650', 'books': '#5a3125'}[style]
        ink.stitch([(0, hem(7)), (WIDE, hem(7))], mix(c, '#ffffff', .45), 2.2)
        belt(ink, style, band, c)
    if style == 'oven':
        ink.line([(0, hem(9)), (WIDE, hem(9))], '#fffaf0', 6 * mm)
        ink.stitch([(0, hem(9)), (WIDE, hem(9))], '#d8404f', 3, 15, 10)
        belt(ink, style, band, '#6f9e69')
    top = np.asarray(ink.done()).astype(float)
    k = top[..., 3:] / 255
    a = shaded(base * (1 - k) + top[..., :3] * k, style, m['band'], 1. if style != 'rose' else 1.15)
    im = Image.fromarray(clip(a / 255).__mul__(255).astype(np.uint8), 'RGB').convert('RGBA')
    return im if raw else screened(im)


def apron(b, colour):
    m = b.apron
    w = 1400
    h = int(w * m['long'] / m['wide'])
    mm = w / m['wide'] / 1000
    p = Pen(w, h, (0, 0, 0, 0))

    def shape(inset):
        x0, x1, y1, r = inset * mm, w - inset * mm, h - inset * mm, (62 - inset * .6) * mm
        out = [(x0 + 12 * mm, 0)]
        for t in np.linspace(0, pi / 2, 14):
            out.append((x0 + r - r * cos(t), y1 - r + r * sin(t)))
        for t in np.linspace(0, pi / 2, 14):
            out.append((x1 - r + r * sin(t), y1 - r + r * cos(t)))
        return out + [(x1 - 12 * mm, 0)]
    edge = np.array(shape(9))  # lace all round: small discs side by side, pierced
    d = np.r_[0, np.cumsum(np.hypot(*np.diff(edge, axis=0).T))]
    n = int(d[-1] / (13 * mm))
    for v in np.linspace(0, d[-1], n):
        x, y = np.interp(v, d, edge[:, 0]), np.interp(v, d, edge[:, 1])
        p.disc(x, y, 8.4 * mm, '#fffaf0')
    for v in np.linspace(0, d[-1], n):
        x, y = np.interp(v, d, edge[:, 0]), np.interp(v, d, edge[:, 1])
        out = np.array([x - w / 2, max(0, y - h * .55)])
        out /= max(1e-6, np.hypot(*out))
        p.disc(x + out[0] * 3.6 * mm, y + out[1] * 3.6 * mm, 1.7 * mm, '#8fb585')
    p.poly(shape(10), colour)
    pale, deep = mix(colour, '#ffffff', .75), mix(colour, '#000000', .35)
    p.stitch(shape(16), pale, 3.2, 15, 10)
    x0, x1, y0, y1 = w * .27, w * .73, h * .30, h * .66  # a pocket with three strawberries
    r = 16 * mm
    pocket = [(x0, y0)] + [(x0 + r - r * cos(t), y1 - r + r * sin(t)) for t in np.linspace(0, pi / 2, 8)] + [(x1 - r + r * sin(t), y1 - r + r * cos(t)) for t in np.linspace(0, pi / 2, 8)] + [(x1, y0)]
    p.poly([(x + 3 * mm, y + 4 * mm) for x, y in pocket], deep)
    p.poly(pocket, mix(colour, '#ffffff', .1))
    p.stitch([(x * .97 + w * .015, y * .97 + (y0 + y1) / 2 * .03) for x, y in pocket], pale, 3)
    p.d.rectangle((x0 * 2, y0 * 2, x1 * 2, (y0 + 15 * mm) * 2), '#fffaf0')
    for x in np.arange(x0 + 5 * mm, x1 - 3 * mm, 11 * mm):
        p.disc(x + 2 * mm, y0 + 7.5 * mm, 2.4 * mm, '#d8404f')
    for i in (-1, 0, 1):
        p.berry(w / 2 + i * 39 * mm, (y0 + y1) / 2 + (8 if i else 11) * mm, (15 if i else 18) * mm, i * .25)
    im = p.done()
    a = np.asarray(im).astype(float)
    y, x = np.mgrid[0:h, 0:w]
    f = np.sin(x / w * 9 + .5 * np.sin(y / h * 3)) * soft(y / h)
    k = 1 - .10 * clip(-f) + .05 * clip(f) - .22 * np.exp(-y / (7 * mm)) - .12 * np.exp(-y / (45 * mm)) * clip(np.sin(x / mm / 5 + y / mm / 30))
    a[..., :3] *= k[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


def put(im, b, style, low):
    """Onto the sheet of paint.py."""
    k = 2
    im = im.convert('RGBA')
    v0, v1 = (MAIN[0], 798) if style == 'oven' else MAIN

    def lay(pic, x0, x1, v0, v1, bleed=6):
        pic = pic.resize(((x1 - x0) * k, (v1 - v0) * k), Image.LANCZOS)
        a = np.asarray(pic)
        im.paste(Image.fromarray(np.concatenate([a[:1]] * bleed + [a] + [a[-1:]] * bleed)), (x0 * k, v0 * k - bleed))
    strip = skirt(b, style)
    im.paste(strip.resize((1536 * k, 4)).crop((0, 0, 1536 * k, 2)).resize((1536 * k, 100)), (0, 512 * k))
    wide = Image.new('RGBA', (WIDE + 48, strip.height))
    for x in (24 - WIDE, 24, 24 + WIDE):
        wide.paste(strip, (x, 0))
    lay(wide, 0, 1536, v0, v1)
    if style == 'summer':
        w, h = 1536 * k, (STRIP[1] - STRIP[0]) * k
        cloth = np.full((h, w, 3), 255.) * np.array([1, .975, .945])
        x = np.arange(w)
        cloth *= (1 - .10 * clip(np.sin(x / w * 2 * pi * 40)) - .05)[None, :, None]
        pic = screened(Image.fromarray(cloth.astype(np.uint8), 'RGB').convert('RGBA'))
        d = ImageDraw.Draw(pic)
        for x in np.arange(0, w, 26):
            d.line([(x, h * .5), (x + 14, h * .5)], '#f0b9bd', 3)
        im.paste(lace(pic, None, 63), (0, STRIP[0] * k))
    if style == 'oven':
        lay(apron(b, low), 12, 760, *APRON, bleed=0)
    return im
