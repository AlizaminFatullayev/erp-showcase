"""Daylight sky with fair-weather cloud and distant hills, ray marched on the CPU.
Run: python -I art/textures/sky.py out.webp [width]     Original work, no photograph used.
Rows run from the horizon (bottom) to the zenith (top) with elevation = 90 deg * v^1.6.
Pixels hold sqrt(radiance / 4), so the picture keeps the brightness of cloud edges."""
import sys, math
import numpy as np, numba as nb
from PIL import Image

W = int(sys.argv[2]) if len(sys.argv) > 2 else 4096
H = W // 4
SUN = np.array([.66, .5, .5]); SUN /= np.linalg.norm(SUN)
S = 128
rng = np.random.default_rng(3)
def tile(cells, seed):
    r = np.random.default_rng(seed); pts = r.random((cells, cells, cells, 3)).astype(np.float32); return pts
@nb.njit(parallel=True, fastmath=True, cache=False)
def worley(pts, n):
    c = pts.shape[0]; out = np.zeros((n, n, n), np.float32)
    for i in nb.prange(n):
        for j in range(n):
            for k in range(n):
                p = (i / n * c, j / n * c, k / n * c); b = 9.; a0, a1, a2 = int(p[0]), int(p[1]), int(p[2])
                for x in range(-1, 2):
                    for y in range(-1, 2):
                        for z in range(-1, 2):
                            q = pts[(a0 + x) % c, (a1 + y) % c, (a2 + z) % c]
                            d = (a0 + x + q[0] - p[0]) ** 2 + (a1 + y + q[1] - p[1]) ** 2 + (a2 + z + q[2] - p[2]) ** 2
                            if d < b: b = d
                out[i, j, k] = max(0., 1 - math.sqrt(b))
    return out
def fbm3(n, beta, lo, seed):
    r = np.random.default_rng(seed); f = np.fft.rfftn(r.standard_normal((n, n, n)).astype(np.float32))
    k = np.fft.fftfreq(n) * n; kz = np.fft.rfftfreq(n) * n
    q = np.sqrt(k[:, None, None] ** 2 + k[None, :, None] ** 2 + kz[None, None, :] ** 2); q[0, 0, 0] = 1
    v = np.fft.irfftn(f * q ** (-beta / 2 - 1) * (q >= lo), s=(n, n, n), axes=(0, 1, 2)); v = (v - v.mean()) / v.std()
    return np.clip(v * .2 + .5, 0, 1).astype(np.float32)
base = worley(tile(6, 1), S) * .5 + worley(tile(13, 2), S) * .3 + worley(tile(27, 3), S) * .2
base = (base * .62 + fbm3(S, 1.8, 2, 4) * .38).astype(np.float32)
det = (worley(tile(10, 5), S) * .5 + worley(tile(24, 6), S) * .5).astype(np.float32)
def fbm2(n, beta, lo, seed):
    r = np.random.default_rng(seed); f = np.fft.fft2(r.standard_normal((n, n))); k = np.fft.fftfreq(n) * n; kx, ky = np.meshgrid(k, k); q = np.hypot(kx, ky); q[0, 0] = 1
    v = np.real(np.fft.ifft2(f * q ** (-beta / 2 - .5) * (q >= lo))); return ((v - v.mean()) / v.std() * .2 + .5).astype(np.float32)
cover = fbm2(512, 3.4, 3, 9)
ridge = fbm2(1024, 2.3, 3, 10)[[10, 300, 620, 40, 350, 700]]

@nb.njit(fastmath=True)
def tri(v, x, y, z):
    n = v.shape[0]; x = (x % 1.) * n; y = (y % 1.) * n; z = (z % 1.) * n; i, j, k = int(x), int(y), int(z); a, b, c = x - i, y - j, z - k
    i %= n; j %= n; k %= n; i1, j1, k1 = (i + 1) % n, (j + 1) % n, (k + 1) % n
    return ((v[i, j, k] * (1 - c) + v[i, j, k1] * c) * (1 - b) + (v[i, j1, k] * (1 - c) + v[i, j1, k1] * c) * b) * (1 - a) + ((v[i1, j, k] * (1 - c) + v[i1, j, k1] * c) * (1 - b) + (v[i1, j1, k] * (1 - c) + v[i1, j1, k1] * c) * b) * a
@nb.njit(fastmath=True)
def bi(v, x, y):
    n, m = v.shape; x = (x % 1.) * n; y = (y % 1.) * m; i, j = int(x), int(y); a, b = x - i, y - j; i %= n; j %= m
    return (v[i, j] * (1 - b) + v[i, (j + 1) % m] * b) * (1 - a) + (v[(i + 1) % n, j] * (1 - b) + v[(i + 1) % n, (j + 1) % m] * b) * a
LO, HI = 1300., 2900.
@nb.njit(fastmath=True)
def dens(x, y, z, cover, base, det, fine):
    h = (y - LO) / (HI - LO)
    if h <= 0 or h >= 1: return 0.
    c = (bi(cover, x / 26000., z / 26000.) - .565) * 2.9
    if c <= -.1: return 0.
    top = .22 + .75 * min(1., max(0., c * 1.5))
    prof = min(1., h / .07) * max(0., 1 - (h / top) ** 2) if h < top else 0.
    if prof <= 0: return 0.
    d = tri(base, x / 5200., y / 5200., z / 5200.) + c * .55 - (1 - prof) * .62 - .42
    if d <= 0: return 0.
    if fine: d -= (1 - tri(det, x / 900., y / 900., z / 900.)) * .16 * (1 - min(1., d * 2.2))
    return max(0., d)
@nb.njit(fastmath=True)
def clear(dy, mu):
    """Rayleigh and haze, one scattering, plane layers."""
    out = np.zeros(3); beta = (5.8e-6, 13.5e-6, 33.1e-6); hz = 9e-6
    m = 1 / (max(dy, 0.) + .07 * math.exp(-max(dy, 0.) * 9.))
    ms = 1 / .5
    for i in range(3):
        tr = beta[i] * 8000 * m; tm = hz * 1300 * m; t = tr + tm
        ph = .0597 * (1 + mu * mu) * tr + .08 * (1 - .74 ** 2) / (1 + .74 ** 2 - 2 * .74 * mu) ** 1.5 * tm
        sun = math.exp(-(beta[i] * 8000 * ms + hz * 1300 * ms) * .75)
        out[i] = ((1 - math.exp(-t)) / t * ph * 21. + (1 - math.exp(-t)) * .16) * sun
    out[1] *= .935; out[0] *= 1.0
    return out
@nb.njit(parallel=True, fastmath=True)
def render(W, H, sun, cover, base, det, ridge):
    img = np.zeros((H, W, 3), np.float32)
    for r in nb.prange(H):
        el = math.pi / 2 * ((H - r - .5) / H) ** 1.6; dy = math.sin(el); ce = math.cos(el)
        for c in range(W):
            az = (c + .5) / W * 2 * math.pi; dx = math.cos(az) * ce; dz = math.sin(az) * ce
            mu = dx * sun[0] + dy * sun[1] + dz * sun[2]
            sky = clear(dy, mu); T = 1.; L = np.zeros(3); far = 0.; wsum = 0.
            if dy > .012:
                t0, t1 = LO / dy, HI / dy; t1 = min(t1, t0 + 14000.); n = 96 if dy > .2 else 190; dt = (t1 - t0) / n
                j = ((r * 7919 + c * 104729) % 997) / 997.; g = .6
                p1 = (1 - g * g) / (1 + g * g - 2 * g * mu) ** 1.5 * .5 + .5 * (1 - .09) / (1 + .09 + .6 * mu) ** 1.5
                for s in range(n):
                    t = t0 + (s + j) * dt; x, y, z = dx * t + 4200., dy * t, dz * t + 900.
                    d = dens(x, y, z, cover, base, det, True)
                    if d <= 0: continue
                    sg = d * .030; od = 0.; st = 55.
                    l = 0.
                    for q in range(6):
                        l += st; od += dens(x + sun[0] * l, y + sun[1] * l, z + sun[2] * l, cover, base, det, False) * .030 * st; st *= 1.6
                    lit = math.exp(-od) * p1 + .45 * math.exp(-od * .25) * .8 + .12 * math.exp(-od * .07)
                    h = (y - LO) / (HI - LO); a = math.exp(-sg * dt)
                    amb = .22 + .40 * h
                    for k in range(3):
                        sc = (1.95, 1.84, 1.66)[k]; am = (.66, .80, 1.)[k]
                        L[k] += T * (1 - a) * (lit * sc + amb * am * .9)
                    far += T * (1 - a) * t; wsum += T * (1 - a); T *= a
                    if T < .01: break
            # air between the eye and the cloud
            if wsum > 0:
                f = math.exp(-(far / wsum) / 15000.)
                hz = clear(.0, mu)
                for k in range(3): L[k] = L[k] * f + wsum * (1 - f) * (hz[k] * .55 + sky[k] * .45)
            T = max(T, 0.)
            for k in range(3): img[r, c, k] = sky[k] * T + L[k]
            # thin high veil
            if dy > .02:
                v = bi(cover, dx / (dy + .12) * .11 + .3, dz / (dy + .12) * .045 + .7); w = min(1., max(0., (v - .55) * 2.)) * .28 * T * min(1., dy * 6)
                for k in range(3): img[r, c, k] += w * (.8 - img[r, c, k] * .5)
            # three ranges of hills closing the horizon
            u = (c + .5) / W
            for q in range(3):
                top = math.radians((2.6, 1.7, .95)[q]) * (.35 + 1.15 * max(0., ridge[q, int(u * ridge.shape[1])] * (1 - (u * ridge.shape[1]) % 1) + ridge[q, (int(u * ridge.shape[1]) + 1) % ridge.shape[1]] * ((u * ridge.shape[1]) % 1) - .18))
                e = min(1., max(0., (top - el) / .0009))
                if e > 0:
                    f = (.20, .36, .55)[q]; hz = clear(.01, mu)
                    for k in range(3):
                        g = (.07, .085, .066)[k] * (1 + .5 * (ridge[3 + q, int(u * ridge.shape[1] * 4) % ridge.shape[1]] - .5))
                        img[r, c, k] = img[r, c, k] * (1 - e) + e * (g * f + hz[k] * .62 * (1 - f))
    return img
img = render(W, H, SUN, cover, base, det, ridge)
np.save(sys.argv[1] + '.npy', img.astype(np.float16))
Image.fromarray((np.clip(np.sqrt(img / 4), 0, 1) * 255 + .5).astype(np.uint8)).save(sys.argv[1], quality=88, method=6)
print('mean', img.mean((0, 1)), 'max', img.max())
