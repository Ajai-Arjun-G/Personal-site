"""Paints over the flat drawings from sketch.cjs with oil brush strokes, big ones first and small ones last.
Every stroke also leaves a ridge of paint, and the finished picture is lit from the upper left so the ridges show.

    python3 tools/gallery/oil.py SKETCH_DIR public/gallery
"""
import sys, os
from multiprocessing import Pool
import numpy as np, cv2

BRUSHES, ANGLES = 5, 48


def brush_set(w, l, seed):
    """Bristly brush marks at every angle: (coverage, ridge height), both 0..1."""
    r = np.random.default_rng(seed); out = []
    for _ in range(BRUSHES):
        s = 3; W, L = max(3, int(w * s)), int(l * s)
        bristle = np.interp(np.linspace(0, 1, W), np.linspace(0, 1, max(3, int(w / 1.6))), r.random(max(3, int(w / 1.6))))
        u = np.linspace(-1, 1, W)[:, None]; v = np.linspace(0, 1, L)[None]
        ends = .84 + .16 * bristle[:, None]
        cov = np.clip((1 - np.abs(u) ** 3) * 3, 0, 1) * np.clip((ends - v) * 9, 0, 1) * np.clip(v * 12, 0, 1)
        ridge = (.35 + .65 * bristle[:, None]) * (.55 + .45 * np.abs(u) ** 2) * (.65 + .5 * v)
        S = int(np.hypot(W, L)) + 4; size = int(np.ceil(S / s)) | 1; marks = []
        a0 = np.zeros((S, S), np.float32); h0 = a0.copy(); y, x = (S - W) // 2, (S - L) // 2
        a0[y:y + W, x:x + L] = cov; h0[y:y + W, x:x + L] = ridge
        for k in range(ANGLES):
            M = cv2.getRotationMatrix2D((S / 2, S / 2), -k * 360 / ANGLES, 1)
            marks.append(tuple(cv2.resize(cv2.warpAffine(z, M, (S, S)), (size, size), interpolation=cv2.INTER_AREA) for z in (a0, h0)))
        out.append(marks)
    return out


def direction(gray, soft):
    gx, gy = cv2.Sobel(gray, cv2.CV_32F, 1, 0), cv2.Sobel(gray, cv2.CV_32F, 0, 1)
    b = lambda z: cv2.GaussianBlur(z, (0, 0), soft)
    xx, yy, xy = b(gx * gx), b(gy * gy), b(gx * gy)
    return .5 * np.arctan2(2 * xy, xx - yy) + np.pi / 2, np.sqrt((xx - yy) ** 2 + 4 * xy ** 2)


def paint(rgb, flow, sizes, seed=1, jitter=9, relief=1.0):
    """rgb: float32 image 0..255. flow: stroke direction to use where the drawing itself has none."""
    H, W = rgb.shape[:2]; r = np.random.default_rng(seed)
    canvas = cv2.GaussianBlur(rgb, (0, 0), 30) * .86; height = np.zeros((H, W), np.float32)
    gray = rgb.mean(2)
    for n, w in enumerate(sizes):
        ref = cv2.GaussianBlur(rgb, (0, 0), max(.6, w * .22)); ang, power = direction(cv2.GaussianBlur(gray, (0, 0), max(1, w * .3)), max(2, w * .8))
        trust = np.clip(power / 700, 0, 1); a = .5 * np.arctan2(trust * np.sin(2 * ang) + (1 - trust) * np.sin(2 * flow), trust * np.cos(2 * ang) + (1 - trust) * np.cos(2 * flow))
        marks = {k: brush_set(w, w * k, seed + n) for k in (1.8, 4.2)}
        step = w * .52; gy, gx = np.mgrid[0:H + step:step, 0:W + step:step]; pts = np.stack([gx.ravel(), gy.ravel()], 1) + r.normal(0, step * .4, (gx.size, 2)); r.shuffle(pts)
        err = cv2.GaussianBlur(np.abs(canvas - ref).sum(2), (0, 0), w * .4)
        for px, py in pts:
            x, y = int(min(max(px, 0), W - 1)), int(min(max(py, 0), H - 1))
            if n and err[y, x] < (26 if n < 3 else 32) and r.random() > (.1 if n == 1 else .015): continue
            col = ref[y, x] + r.normal(0, jitter, 3) * .5 + r.normal(0, jitter)
            t = a[y, x] + r.normal(0, .12); dx, dy = np.cos(t) * w * 1.9, np.sin(t) * w * 1.9
            q = lambda s: ref[int(min(max(y + dy * s, 0), H - 1)), int(min(max(x + dx * s, 0), W - 1))]
            long = max(np.abs(q(1) - ref[y, x]).sum(), np.abs(q(-1) - ref[y, x]).sum()) < 60
            al, hi = marks[4.2 if long else 1.8][r.integers(BRUSHES)][int(round((t + (np.pi if r.random() < .5 else 0)) / (2 * np.pi) * ANGLES)) % ANGLES]
            s = al.shape[0]; x0, y0 = x - s // 2, y - s // 2; X0, Y0, X1, Y1 = max(x0, 0), max(y0, 0), min(x0 + s, W), min(y0 + s, H)
            if X1 <= X0 or Y1 <= Y0: continue
            m = al[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] * .94; g = hi[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0]
            c = canvas[Y0:Y1, X0:X1]; c += (col - c + (g[..., None] - .55) * 14) * m[..., None]
            z = height[Y0:Y1, X0:X1]; z += (z * .35 + g * (w ** .55) - z) * m
    height = cv2.GaussianBlur(height, (0, 0), .7)
    gx, gy = cv2.Sobel(height, cv2.CV_32F, 1, 0) / 8, cv2.Sobel(height, cv2.CV_32F, 0, 1) / 8
    lit = -(gx * -.6 + gy * -.8) * relief; light = 1 + np.clip(-lit * .2, -.24, .24)
    shine = np.clip(-lit - .55, 0, 1) * 26
    return np.clip(canvas * light[..., None] + shine[..., None], 0, 255)


def noise(h, w, scale, seed, octaves=5):
    r = np.random.default_rng(seed); out = np.zeros((h, w), np.float32); amp = 1.0
    for _ in range(octaves):
        g = r.random((max(2, int(h / scale) + 3), max(2, int(w / scale) + 3))).astype(np.float32); out += amp * (cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC) - .5); amp *= .52; scale = max(2, scale / 2)
    return out


def ramp(t, stops):
    ps = [p for p, _ in stops]; cs = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for _, c in stops], np.float32)
    return np.stack([np.interp(t, ps, cs[:, i]) for i in range(3)], -1).astype(np.float32)


def nebula(W=1900, H=1300):
    """The night sky: slow eddies of blue and violet, painted along the way they turn."""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32); vx, vy = np.zeros((H, W), np.float32) + 1.0, np.zeros((H, W), np.float32) + .25; px, py = x.copy(), y.copy()
    for cx, cy, R, s in [(560, 430, 230, 1), (1230, 330, 170, -1), (1560, 700, 200, 1), (980, 760, 150, -1), (200, 830, 180, -1), (1700, 180, 120, 1), (120, 180, 130, 1)]:
        dx, dy = x - cx, y - cy; d = np.hypot(dx, dy); f = np.exp(-(d / R) ** 2) * 5; vx += -dy / R * f * s; vy += dx / R * f * s
        t = s * 4.2 * np.exp(-(d / R) ** 1.6); px, py = cx + (px - cx) * np.cos(t) + (py - cy) * np.sin(t), cy - (px - cx) * np.sin(t) + (py - cy) * np.cos(t)
    wx, wy = noise(H, W, 420, 1) * 90, noise(H, W, 420, 2) * 90
    samp = lambda n: cv2.remap(n, (px + wx) % W, (py + wy) % H, cv2.INTER_LINEAR)
    a, b, c = samp(noise(H, W, 330, 3)), samp(noise(H, W, 260, 4)), samp(noise(H, W, 150, 5, 4))
    band = np.exp(-((y - (760 - .34 * x)) / 250) ** 2)
    rgb = ramp(np.clip(.36 + a * .5 + band * .3, 0, 1), [(0, '#050a26'), (.25, '#0b1a4c'), (.5, '#17388a'), (.72, '#3a76c4'), (.9, '#8fc3e6'), (1, '#dbeeff')])
    v = ramp(np.clip(.4 + b * .7, 0, 1), [(0, '#120a35'), (.4, '#43207f'), (.7, '#8a3fae'), (1, '#e58ac0')]); k = np.clip(.15 + c * .9 + (y / H - .45) * .8, 0, .85)[..., None]
    rgb = rgb * (1 - k) + v * k
    for cx, cy, R in [(560, 430, 60), (1230, 330, 44), (1700, 180, 30)]: rgb += (np.array([255, 226, 150]) - rgb) * (np.exp(-(np.hypot(x - cx, y - cy) / R) ** 2) * .95)[..., None]
    r = np.random.default_rng(3)
    for _ in range(170): cv2.circle(rgb, (int(r.integers(W)), int(r.integers(H))), int(r.integers(2, 5)), (255, 246, 214), -1, cv2.LINE_AA)
    return rgb.astype(np.float32), np.arctan2(vy, vx)


FINE, SMALL = (46, 24, 13, 7, 4), (22, 11, 6, 3.4)
JOBS = {'wonderla-back': FINE, 'wonderla-front': (30, 14, 7, 4), 'wheel': (12, 6, 3.4), 'cabin': (9, 4.5, 2.6), 'canopy': (18, 9, 4.5, 3), 'train': (8, 4, 2.4), 'cloud': (34, 18, 9), 'township-back': (52, 28, 14, 7), 'island': (18, 9, 5, 3), 'island-front': (12, 6, 3),
        'car-red': (9, 5, 3), 'car-green': (9, 5, 3), 'puff': (24, 12, 6), 'balloon': (20, 10, 5, 3), 'islet': (18, 9, 5, 3), 'hill': (40, 20, 9, 4.5, 3), 'name-back': (64, 34, 18, 9), 'name-front': (26, 14, 7), 'still': (50, 26, 13, 7, 4), 'bust': (60, 30, 15, 8, 4.5), 'donut': (34, 16, 8, 4.5)}


def job(a):
    src, dst, name = a; cv2.setNumThreads(1); base = name.replace('-night', '')
    if name == 'nebula': rgb, flow = nebula(); alpha = None; sizes = (40, 22, 12, 7)
    else:
        im = cv2.imread(f'{src}/{name}.png', cv2.IMREAD_UNCHANGED); im = im if im.shape[2] == 4 else cv2.cvtColor(im, cv2.COLOR_BGR2BGRA)
        alpha = im[..., 3].astype(np.float32) / 255; rgb = im[..., 2::-1].astype(np.float32); sizes = JOBS.get(base); H, W = alpha.shape
        if base.startswith('page'):                       # pencil on paper stays as drawn, on a little paper tooth
            rgb = rgb + (noise(H, W, 5, 2, 2) * 13 + noise(H, W, 200, 4, 2) * 9)[..., None]; out = rgb
        flow = noise(H, W, 420, 11, 3) * 2.2
    if sizes:
        if alpha is not None and alpha.min() < 1:         # carry the colours past the edge so no stroke picks up black
            acc, wt = rgb * alpha[..., None], alpha.copy()
            for s in (3, 8, 24, 70):
                k = wt < .9; e, f = cv2.GaussianBlur(rgb * alpha[..., None], (0, 0), s), cv2.GaussianBlur(alpha, (0, 0), s); fill = k & (f > .004); acc[fill] = (e / np.maximum(f, 1e-4)[..., None])[fill]; wt[fill] = 1
            rgb = np.where(alpha[..., None] > .96, rgb, acc); H, W = alpha.shape
            y, x = np.mgrid[0:H, 0:W].astype(np.float32); d = 1.6 if W > 300 else .7; alpha = cv2.remap(alpha, x + noise(H, W, 14, 5, 2) * d * 2, y + noise(H, W, 14, 6, 2) * d * 2, cv2.INTER_LINEAR)
        out = paint(rgb, flow, sizes, relief=1.5 if base in ('name-front', 'nebula') else 1.1)
    out = np.clip(out, 0, 255).astype(np.uint8)[..., ::-1]
    if alpha is not None and alpha.min() < .99: out = np.dstack([out, (np.clip(alpha, 0, 1) * 255).astype(np.uint8)])
    cv2.imwrite(f'{dst}/{name}.webp', out, [cv2.IMWRITE_WEBP_QUALITY, 80]); return name


if __name__ == '__main__':
    src, dst = sys.argv[1:3]; os.makedirs(dst, exist_ok=True); names = sys.argv[3:] or ['nebula'] + sorted(f[:-4] for f in os.listdir(src) if f.endswith('.png'))
    with Pool(4) as p:
        for n in p.imap_unordered(job, [(src, dst, n) for n in names], 1): print(n, flush=True)
