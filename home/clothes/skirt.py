"""Skirts: cut close to the waist and hips of the body that wears them, with real folds from there down. The same folds shape the
cloth here and shade its picture (skirt_art.py). The yukata keeps its own cut in sew.py."""
import numpy as np
from .body import rays
from .details import SIZE, solid
from .mesh import join, tube

# short: hem this far up from the knee to the hip; long: this far down from the knee to the ankle; flare: metres added at the hem
CUTS = {
    'summer': dict(short=.26, flare=.074, kind='gather', deep=.013),
    'knit': dict(short=.33, flare=.052, kind='knife', folds=22, deep=.015),
    'plum': dict(short=.38, flare=.050, kind='knife', folds=26, deep=.015),
    'rose': dict(short=.30, flare=.058, kind='godet', folds=7, deep=.012),
    'oven': dict(long=.26, flare=.058, kind='gather', deep=.011),
    'linen': dict(long=.50, flare=.104, kind='godet', folds=9, deep=.016),
    'river': dict(long=.46, flare=.07, kind='knife', folds=18, deep=.014),
    'books': dict(long=.36, flare=.074, kind='knife', folds=20, deep=.015),
}
BELTED = ('linen', 'books', 'plum', 'river', 'summer', 'rose')
MAIN, STRIP = (540, 1060), (1072, 1148)  # where on the sheet the skirt lies, and the lace below it
APRON = (806, 1060)
BAND = .035
clip = lambda v: np.clip(v, 0, 1)


def soft(v):
    v = clip(v)
    return v * v * (3 - 2 * v)


def fold(style, a, s):
    """How far out the cloth stands at angle a (nought in front) and s (0 waist .. 1 hem): -1..1, times how open the folds are there."""
    c = CUTS[style]
    if c['kind'] == 'knife':  # pressed pleats, each lying over the next
        q = (a / (2 * np.pi) * c['folds'] + c['folds'] / 2 + 1e-9) % 1
        return (np.where(q < .9, q / .9, (1 - q) / .1) * 2 - 1) * (.16 + .84 * soft((s - .03) / .9))
    if c['kind'] == 'gather':  # drawn together at the waist: many small folds that run into a few large ones
        big = .55 * np.cos(11 * a + .5 * np.sin(2 * a) + .25 * s) + .3 * np.cos(17 * a + 1.7 - .4 * s) + .15 * np.cos(29 * a + .6)
        return big * (.12 + .88 * soft(s / .95)) + .2 * np.cos(46 * a + np.sin(5 * a)) * clip(1 - s / .4) * clip(s / .06)
    n = c['folds']  # smooth over the hips, falling in wide waves below them
    wave = .5 + .5 * np.cos(n * a + np.pi + .35 * np.sin(3 * a) + .12 * s)
    return (2 * wave ** 1.5 - 1) * soft((s - .22) / .78)


def columns(style):
    c = CUTS[style]
    if c['kind'] != 'knife':
        return np.linspace(-np.pi, np.pi, 120, endpoint=False)
    n = c['folds']
    q = (np.arange(n)[:, None] + np.array([0, .3, .6, .9])).reshape(-1) / n  # corners just where the pleat turns
    return (q - .5) * 2 * np.pi


def hull(b, y, a, mid, shirt):
    pts = [b.slice(1, y)]
    if shirt is not None and y > b.hem + .001:
        pts.append(b.slice(1, y, shirt))
    q = np.concatenate(pts)
    q = q[np.abs(q[:, 0]) < .24]
    return rays(np.c_[mid - q[:, 2], q[:, 0]], a)


def skirt(b, style):
    c = CUTS[style]
    top = b.waist + .007
    hem = b.knee[1] + c['short'] * (b.hip[1] - b.knee[1]) if 'short' in c else b.knee[1] - c['long'] * (b.knee[1] - b.ankle[1])
    long = top - hem
    band = BAND / long
    mid = -.028
    even = np.linspace(-np.pi, np.pi, 96, endpoint=False)
    levels = np.linspace(top, max(hem, b.knee[1] + .02), 40)
    shirt = None if style == 'knit' else b.shirt  # the jumper hangs over it
    base = np.array([hull(b, y, even, mid, shirt) for y in levels])
    base = np.maximum.accumulate(base, 0)  # cloth hangs down from where the body is widest
    F = np.fft.rfft(base, axis=1)
    F[:, 7:] = 0
    low = np.fft.irfft(F, 96, axis=1)
    base = low + np.maximum(0, (base - low).max(1, keepdims=True)) * .8
    body = base.copy()
    for _ in range(24):  # an even line from the waist over the hips, never inside them
        base[1:-1] = (base[:-2] + 2 * base[1:-1] + base[2:]) / 4
        base = np.maximum(base, body)
    a = columns(style)
    ss = np.r_[0, band * .5, band, band + .01, np.linspace(band + .05, 1, 11 if 'short' in c else 17)]
    ease = .004 if style == 'knit' else .007

    def ring(s, inner=0.):
        y = top - s * long
        k = np.interp(-y, -levels, np.arange(len(levels)))
        i = min(int(k), len(levels) - 2)
        row = base[i] * (1 - k + i) + base[i + 1] * (k - i)
        r = np.interp(a, np.r_[even, np.pi], np.r_[row, row[0]], period=2 * np.pi)
        t = clip((s - band) / (1 - band))
        deep = c['deep'] * (b.hip[0] / .077) ** .5
        f = fold(style, a, np.full_like(a, t)) * deep if s > band else 0
        r = r + ease + .006 * soft(t / .2) + c['flare'] * t + f + deep * .35 * t - inner
        # a little rounder towards the hem than the body is
        z = mid - r * np.cos(a) * (1 + .16 * t)
        return np.c_[r * np.sin(a), np.full_like(a, y), z]
    rows = [ring(s) for s in ss]
    hems = [rows[-1] + np.c_[-.003 * np.sin(a), a * 0, .003 * np.cos(a)], ring(1 - .012 / long, .005)]
    sv = np.r_[ss, 1, 1 - .012 / long]
    lo, hi = (MAIN[0], 798) if style == 'oven' else MAIN

    def piece(rows, sv, v0, v1):
        wt = np.zeros((len(rows), len(a), b.bones))
        wt[:, :, b.index[b.human['hips']]] = 1
        p = tube(rows, wt, 0, a, sv)
        p.uv[:] = np.c_[12 + 1512 * (p.a + np.pi) / (2 * np.pi), v0 + (v1 - v0) * p.s] / SIZE
        return p
    p = piece(rows + hems, sv, lo, hi)
    b.skirt = dict(long=long, round=float(np.linalg.norm(np.diff(np.r_[rows[-4], rows[-4][:1]], axis=0), axis=1).sum()), band=band)
    parts = [p]
    if style == 'summer':  # the lace of a petticoat looks out below
        s = np.linspace(.62, 1 + .017 / long, 4)
        parts.append(piece([ring(min(v, 1.0), .008) - [0, max(0, v - 1) * long, 0] for v in s], np.linspace(0, 1, 4), *STRIP))
    if style == 'oven':  # an apron lies over the front
        reach = 1.02
        x = np.linspace(-reach, reach, 25)
        rr = []
        sa = np.linspace(band * .3, .86, 12)
        for s in sa:
            q = ring(s)
            order = np.argsort(a)
            rad = np.interp(x, a[order], np.hypot(q[:, 0], q[:, 2] - mid)[order])
            rad = np.maximum(rad, np.convolve(np.pad(rad, 2, 'edge'), np.ones(5) / 5, 'valid')) + .007 + .004 * s
            rr.append(np.c_[rad * np.sin(x), np.full_like(x, top - s * long), mid - rad * np.cos(x)])
        wt = np.zeros((len(rr), len(x), b.bones))
        wt[:, :, b.index[b.human['hips']]] = 1
        q = tube(rr, wt, 0, x, np.linspace(0, 1, len(rr)), closed=False)
        q.uv[:] = np.c_[12 + 748 * (q.a + reach) / (2 * reach), APRON[0] + (APRON[1] - APRON[0]) * q.s] / SIZE
        b.apron = dict(long=(.86 - band * .3) * long, wide=float(np.linalg.norm(np.diff(rr[6], axis=0), axis=1).sum()))
        parts.append(q)
    if style in BELTED:
        strap = p.cut(band - p.s)
        out = np.c_[np.sin(strap.a), strap.a * 0, -np.cos(strap.a)]
        strap.pos += out * .005
        parts.append(strap)
        for k in (-1, 1):
            loop = strap.cut(.052 - abs(strap.a - k * .71))
            loop.pos += .003 * np.c_[np.sin(loop.a), loop.a * 0, -np.cos(loop.a)]
            parts.append(solid(loop, 2))
        for axis, center, width in [(0, -.023, .0028), (0, .023, .0028), (1, top - .003, .0024), (1, top - BAND + .003, .0024)]:
            buckle = strap.cut(strap.pos[:, axis] - center + width)
            for f in (lambda q: center + width - q[:, axis], lambda q: .026 - q[:, 0], lambda q: .026 + q[:, 0], lambda q: -q[:, 2]):
                buckle = buckle.cut(f(buckle.pos))
            buckle.pos[:, 2] -= .004
            parts.append(solid(buckle, 3 if style not in ('summer', 'linen') else 5))
    return join(*parts)
