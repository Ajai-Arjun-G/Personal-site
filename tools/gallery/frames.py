"""Carves the picture frames, the plaster wall and the floor. A frame is a height map lit from the upper left;
the file keeps the opening clear and carries its own shadows, on the wall outside and on the painting inside.

    python3 tools/gallery/frames.py public/gallery
"""
import sys, os
from multiprocessing import Pool
import numpy as np, cv2
from scipy.spatial import cKDTree
from oil import noise, ramp

PAD = 60
# name: shape, width, height, moulding width, finish, ornament. Keep in step with src/scripts/gallery/wall.js.
FRAMES = {'name': ('rect', 860, 580, 80, 'gilt', 'leaf'), 'wonderla': ('oval', 720, 720, 74, 'gilt', 'bulb'), 'township': ('rect', 840, 630, 66, 'walnut', 'bead'),
          'your-sky': ('arch', 620, 800, 64, 'ebony', 'star'), 'blog': ('rect', 430, 520, 50, 'oak', 'plain'), 'me': ('oval', 450, 570, 60, 'gilt', 'leaf')}
WOODS = {'walnut': [(0, '#2a1409'), (.45, '#5a3018'), (.8, '#84502a'), (1, '#a86f3f')], 'oak': [(0, '#6b4018'), (.45, '#a56d30'), (.8, '#cb954e'), (1, '#e3b673')], 'ebony': [(0, '#0b0a10'), (.5, '#1b1922'), (1, '#383444')]}
GOLD = [(0, '#1f0f02'), (.22, '#5b3509'), (.45, '#a87420'), (.66, '#dcab46'), (.84, '#f8dd8c'), (1, '#fff7d6')]
# the moulding, from the outer edge (0) to the opening (1)
PROFILE = {'leaf': [(0, 0), (.02, 12), (.07, 16), (.12, 13), (.16, 22), (.28, 30), (.45, 27), (.62, 17), (.7, 13), (.74, 17), (.8, 18), (.84, 12), (.9, 13), (1, 3)],
           'bulb': [(0, 0), (.02, 12), (.08, 18), (.15, 20), (.2, 14), (.25, 11), (.7, 11), (.75, 16), (.82, 18), (.88, 12), (1, 3)],
           'bead': [(0, 0), (.02, 14), (.1, 21), (.25, 26), (.42, 25), (.5, 18), (.56, 12), (.68, 12), (.72, 17), (.9, 9), (1, 3)],
           'star': [(0, 0), (.02, 12), (.09, 16), (.13, 11), (.18, 14), (.62, 14), (.68, 19), (.76, 20), (.82, 12), (.9, 11), (1, 3)],
           'plain': [(0, 0), (.03, 16), (.12, 22), (.5, 22), (.58, 15), (.64, 14), (.85, 9), (1, 3)]}


def outline(shape, w, h):
    n = 4000
    if shape == 'rect': corners = [(0, 0), (w, 0), (w, h), (0, h), (0, 0)]; pts = np.concatenate([np.linspace(a, b, n // 4, endpoint=False) for a, b in zip(corners, corners[1:])])
    elif shape == 'oval': t = np.linspace(-np.pi / 2, 1.5 * np.pi, n, endpoint=False); pts = np.stack([w / 2 + np.cos(t) * w / 2, h / 2 + np.sin(t) * h / 2], 1)
    else:
        r = w / 2; t = np.linspace(np.pi, 2 * np.pi, n // 2); pts = np.concatenate([np.stack([r + np.cos(t) * r, r + np.sin(t) * r], 1), np.linspace((w, r), (w, h), n // 6, endpoint=False), np.linspace((w, h), (0, h), n // 6, endpoint=False), np.linspace((0, h), (0, r), n // 6, endpoint=False)])
    s = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(pts, axis=0).T))]); return pts, s, s[-1] + np.hypot(*(pts[0] - pts[-1]))


def carve(name, out):
    cv2.setNumThreads(1); shape, w, h, bw, finish, orn = FRAMES[name]; W, H = w + PAD * 2, h + PAD * 2
    pts, arc, total = outline(shape, w, h); y, x = np.mgrid[0:H, 0:W].astype(np.float32); q = np.stack([x.ravel() - PAD + .5, y.ravel() - PAD + .5], 1)
    dist, idx = cKDTree(pts).query(q, workers=1); d = dist.reshape(H, W).astype(np.float32); s = arc[idx].reshape(H, W).astype(np.float32)
    mask = np.zeros((H, W), np.uint8); cv2.fillPoly(mask, [np.round((pts + PAD) * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); outer = mask.astype(np.float32) / 255; d = np.where(mask > 127, d, -d)
    inner = np.clip(d - bw + .5, 0, 1); t = d / bw; p = PROFILE[orn]; hgt = np.interp(t, [a for a, _ in p], [b for _, b in p]).astype(np.float32); gilt = np.full((H, W), finish == 'gilt', np.float32)
    def rep(step, off=0.): n = max(1, round(total / step)); u = ((s / total * n + off) % 1 - .5) * total / n; return u
    def beads(at, r, step, k=1.): u = rep(step); return np.sqrt(np.maximum(0, r * r - u * u - (d - at * bw) ** 2)) * k
    if orn == 'leaf':
        u = rep(46); v = (t - .16) / .5; inside = (v > 0) & (v < 1); lobe = np.abs(u) / 23
        leaf = np.clip(1 - (lobe / np.sqrt(np.clip(np.sin(np.pi * np.clip(v, 0, 1) ** .7), 1e-3, 1))) ** 2.4, 0, 1); ribs = .5 + .5 * np.cos((lobe * 1.6 + v * 1.1) * 9)
        hgt += inside * (leaf ** .6 * 8 + leaf * ribs * 3.4 - np.exp(-(u / 1.7) ** 2) * 4 * leaf); hgt += beads(.79, 4.6, 11, .9)
    if orn == 'bulb': hgt += beads(.475, 12, 46, .95) + (np.abs(np.hypot(rep(46), d - .475 * bw) - 15) < 2.2) * 2.5
    if orn == 'bead': b = beads(.62, 4.4, 11.4); hgt += b; gilt = np.maximum(gilt, ((t > .535) & (t < .7)).astype(np.float32)); gilt = np.maximum(gilt, (t > .9).astype(np.float32))
    if orn == 'star':
        n = round(total / 74); u = rep(74); v = d - .4 * bw; a = np.arctan2(v, u); r = np.hypot(u, v); star = np.clip(1 - r / (5.5 + 7.5 * np.abs(np.cos(2.5 * (a - np.pi / 2))) ** 3), 0, 1); hgt += star * 9; dots = np.sqrt(np.maximum(0, 6.5 - rep(74, .5) ** 2 - v * v)); hgt += dots
        gilt = np.maximum(gilt, ((star > 0) | (dots > 0)).astype(np.float32)); gilt = np.maximum(gilt, ((t > .64) & (t < .81)).astype(np.float32)); gilt = np.maximum(gilt, (t > .9).astype(np.float32))
    if orn == 'plain': gilt = np.maximum(gilt, (t > .84).astype(np.float32))
    along = cv2.remap(noise(2400, 400, 40, 3, 4), (d * 3.2 + noise(H, W, 90, 9, 2) * 16 + 40) % 399, (s * .5) % 2399, cv2.INTER_LINEAR)       # grain runs the length of each side
    hgt = cv2.GaussianBlur(hgt, (0, 0), .8) + along * (.5 if finish != 'gilt' else .3) + noise(H, W, 7, 4, 2) * .5
    gx, gy = cv2.Sobel(hgt, cv2.CV_32F, 1, 0) / 8, cv2.Sobel(hgt, cv2.CV_32F, 0, 1) / 8; nz = 1 / np.sqrt(gx * gx + gy * gy + 1); nx, ny = -gx * nz, -gy * nz
    L = np.array([-.42, -.62, .66]); L /= np.linalg.norm(L); lam = np.clip(nx * L[0] + ny * L[1] + nz * L[2], 0, 1); hv = L + [0, 0, 1]; hv /= np.linalg.norm(hv); spec = np.clip(nx * hv[0] + ny * hv[1] + nz * hv[2], 0, 1)
    ao = np.clip(1 + (hgt - cv2.GaussianBlur(hgt, (0, 0), 6)) * .055, .5, 1.14)
    patina = np.clip(.5 + noise(H, W, 60, 7, 4) * .5, 0, 1)
    gold = ramp(np.clip((lam ** 1.25 * .74 + spec ** 26 * .5) * ao + (patina - .5) * .1, 0, 1), GOLD) * (1 - .1 * patina[..., None])
    wood = ramp(np.clip(.55 + along * .75, 0, 1), WOODS.get(finish, WOODS['oak'])) * ((.34 + lam * .86) * ao)[..., None] + (spec ** 34 * (70 if finish == 'ebony' else 44))[..., None]
    g = cv2.GaussianBlur(gilt, (0, 0), .6)[..., None]; rgb = np.clip(gold * g + wood * (1 - g), 0, 255)
    body = outer * (1 - inner)
    # shadows: a soft one on the wall, and the lip's shadow falling on the picture
    move = lambda z, dx, dy, b: cv2.GaussianBlur(cv2.warpAffine(z, np.float32([[1, 0, dx], [0, 1, dy]]), (W, H)), (0, 0), b)
    wall = np.maximum(move(outer, 5, 9, 5) * .5, move(outer, 9, 20, 15) * .42) * (1 - outer); lip = np.clip(move(body, 5, 9, 6) * .62 + move(body, 1, 2, 2) * .3, 0, .8) * inner
    alpha = np.clip(body + wall + lip, 0, 1); rgb = rgb * (body / np.maximum(alpha, 1e-4))[..., None] + np.array([26, 14, 22]) * (1 - body / np.maximum(alpha, 1e-4))[..., None]
    cv2.imwrite(f'{out}/frame-{name}.webp', np.dstack([rgb[..., ::-1], alpha * 255]).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82]); return name


def room(out):
    n = 512; r = np.random.default_rng(2); z = np.zeros((n, n), np.float32)
    for k, a in ((3, 1.), (9, .5), (30, .34), (90, .3)): g = r.random((k, k)).astype(np.float32); z += a * cv2.resize(np.tile(g, (3, 3)), (n * 3, n * 3), interpolation=cv2.INTER_CUBIC)[n:2 * n, n:2 * n]
    e = np.roll(z, 1, 0) + np.roll(z, 1, 1) - 2 * z; v = 236 + (z - z.mean()) * 5 - e * 60                    # near white, so the page can tint it
    cv2.imwrite(f'{out}/plaster.webp', np.clip(np.dstack([v - 4, v, v + 1]), 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80])
    W, H, top = 2048, 420, 74; y, x = np.mgrid[0:H, 0:W].astype(np.float32); img = np.zeros((H, W, 3), np.float32)
    depth = np.clip((y - top) / (H - top), .0, 1); zed = 1 / (.32 + depth); u = (x - W / 2) * zed; row = zed * 9; plank = np.floor(u / 74); end = np.floor(row * .9 + plank * .37 % 1 * 3)
    rnd = (np.sin(plank * 91.7 + end * 37.3) * 4375.5) % 1; grain = cv2.remap(noise(1200, 1200, 50, 8, 4), (u * 3 + plank * 131) % 1199, (row * 60 + plank * 77) % 1199, cv2.INTER_LINEAR)
    fl = ramp(np.clip(.3 + rnd * .35 + grain * .4, 0, 1), [(0, '#6d3f1f'), (.5, '#9b6233'), (1, '#c58d52')]); seam = np.minimum(np.abs((u / 74) % 1 - .5) * -2 + 1, 1) < .035; fl[seam] *= .55
    fl *= (.62 + depth * .5)[..., None]; img[:] = fl
    prof = np.interp(np.arange(top), [0, 3, 8, 14, 60, 66, top - 1], [.8, 1.1, .82, 1, .95, .7, .5]); img[:top] = np.array([238, 226, 206]) * prof[:, None, None]
    cv2.imwrite(f'{out}/floor.webp', np.clip(img[..., ::-1], 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 74]); return 'room'


if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    with Pool(4) as p: jobs = [p.apply_async(room, (out,))] + [p.apply_async(carve, (n, out)) for n in FRAMES]; [print(j.get()) for j in jobs]
