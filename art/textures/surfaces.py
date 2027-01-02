"""Surface maps for the facility, computed from filtered noise and drawn wear. All tile.
Run: python -I art/textures/surfaces.py public/textures/facility
Every map is original work of this project: no photographs or third-party textures."""
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT = sys.argv[1]
rng = np.random.default_rng(7)

def noise(n, beta, lo=1, hi=None, ax=1.0, ay=1.0, seed=0):
    """Periodic noise with a 1/f^beta spectrum between `lo` and `hi` cycles per tile, 0..1."""
    r = np.random.default_rng(seed)
    f = np.fft.fft2(r.standard_normal((n, n)))
    k = np.fft.fftfreq(n) * n
    kx, ky = np.meshgrid(k * ax, k * ay)
    q = np.hypot(kx, ky); q[0, 0] = 1
    a = q ** (-beta / 2 - .5) * (q >= lo)
    if hi: a *= np.exp(-(q / hi) ** 4)
    v = np.real(np.fft.ifft2(f * a))
    v = (v - v.mean()) / v.std()
    return np.clip(v * .18 + .5, 0, 1)

def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def strokes(n, count, length, width, curve, seed, alpha=(40, 200), angle=None):
    """Thin scratches, drawn with wrap-around."""
    r = np.random.default_rng(seed); s = 2
    im = Image.new('L', (n * s, n * s), 0); acc = np.zeros((n, n), np.float32)
    d = ImageDraw.Draw(im)
    for _ in range(count):
        x, y = r.random(2) * n * s; a = r.random() * 6.283 if angle is None else angle + r.normal() * .12
        l = length * s * (.3 + r.random() * 1.2); k = r.normal() * curve; pts = []
        for t in np.linspace(0, 1, 14): pts.append((x, y)); x += math.cos(a) * l / 14; y += math.sin(a) * l / 14; a += k / 14
        v = int(r.integers(*alpha)); w = max(1, round(width * s * (.5 + r.random())))
        for ox in (-n * s, 0, n * s):
            for oy in (-n * s, 0, n * s):
                q = [(px + ox, py + oy) for px, py in pts]
                if max(p[0] for p in q) < 0 or min(p[0] for p in q) > n * s or max(p[1] for p in q) < 0 or min(p[1] for p in q) > n * s: continue
                d.line(q, fill=v, width=w)
    return np.asarray(im.resize((n, n), Image.BOX), np.float32) / 255

def normal(h, strength):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * strength; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * strength
    l = np.sqrt(gx * gx + gy * gy + 1)
    return np.stack([-gx / l, gy / l], -1) * .5 + .5

def save(name, a, q=86):
    Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{OUT}/{name}.webp', quality=q, method=6)

N = 1024
# ---- concrete, near: 2.5 m. RG relief, B tone, (roughness follows tone inverted)
fine = noise(N, .6, 40, 400, seed=1); mid = noise(N, 1.6, 3, 60, seed=2)
pores = smooth(.80, .9, noise(N, .1, 90, 260, seed=3)) * smooth(.45, .7, mid)
aggregate = smooth(.66, .8, noise(N, .3, 50, 110, seed=4))
scr = strokes(N, 260, 150, .7, .5, 5)
trowel = noise(N, 1.2, 6, 90, ax=.25, seed=6)
h = .5 * mid + .22 * fine - .9 * pores - .25 * scr + .18 * trowel
tone = .5 + (mid - .5) * .42 + (fine - .5) * .5 + (trowel - .5) * .3 - pores * .4 + (aggregate - .3) * .07 + scr * .18
save('concrete-near', np.dstack([normal(h, 2.2), tone]), 88)
# ---- concrete, far: 18 m. R tone, G wear (polish by wheels), B stains
big = noise(N, 2.1, 1, 30, seed=11); blot = noise(N, 1.5, 3, 200, seed=12)
arcs = strokes(N, 70, 420, 5, 1.6, 13, (30, 120)); arcs = np.asarray(Image.fromarray((arcs * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)), np.float32) / 255
marks = np.maximum(arcs, strokes(N, 300, 120, 1, .4, 14, (30, 150)) * .8)
spots = smooth(.72, .86, noise(N, 1.1, 8, 120, seed=15)) * smooth(.5, .75, noise(N, 1.8, 2, 20, seed=16))
mop = noise(N, 1.3, 2, 70, ax=.18, seed=17)
save('concrete-far', np.dstack([np.clip(.5 + (big - .5) * .7 + (blot - .5) * .55 + (mop - .5) * .25, 0, 1), marks * .9 + (blot - .5) * .2 + .12, spots]), 86)
# ---- asphalt: 4 m. RG relief, B tone
st = noise(N, -.4, 60, 330, seed=21); cr = noise(N, 1.7, 2, 60, seed=22)
save('asphalt', np.dstack([normal(smooth(.35, .8, st) * 1. + cr * .5, 1.7), .5 + (st - .5) * 1.1 + (cr - .5) * .5]), 84)
# ---- wear for paint and metal: 2.4 m. R blotch, G scratches, B dust, A streaks down the wall
bl = noise(N, 1.7, 1, 120, seed=31); sc = np.maximum(strokes(N, 420, 90, .6, .2, 32), strokes(N, 60, 380, .8, .1, 33) * .8)
du = np.clip(.5 + (noise(N, .7, 8, 300, seed=34) - .5) * 1.4, 0, 1)
run = noise(N, 1.2, 3, 200, ax=1., ay=.06, seed=35)
save('wear', np.dstack([bl, sc, du, run]), 86)
# ---- turf: 6 m. colour with blades
g1 = noise(N, .2, 120, 420, ax=.5, seed=51); g2 = noise(N, 1.5, 3, 80, seed=52); g3 = noise(N, 1.2, 10, 120, seed=53); dry = smooth(.52, .78, g2)
v = .34 + (g1 - .5) * .75 + (g3 - .5) * .42
col = np.dstack([v * .74, v * .84, v * .48]) * (1 - dry[..., None] * .55) + np.dstack([v * 1.06, v * .97, v * .68]) * dry[..., None] * .55
save('turf', col, 82)
