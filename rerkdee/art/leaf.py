# Gold leaf laid sheet by sheet over red lacquer, drawn from noise (no source picture). Tiles both ways.
#   python3 art/leaf.py   → leaf.webp
import numpy as np, os
from PIL import Image
W, H, N = 1600, 800, 160; rng = np.random.default_rng(9)
def noise(beta, seed, sx=1, sy=1):   # periodic, so the tile has no seam
    r = np.random.default_rng(seed); fy, fx = np.fft.fftfreq(H)[:, None] * H * sy, np.fft.fftfreq(W)[None] * W / 2 * sx
    f = np.hypot(fx, fy); f[0, 0] = 1; a = np.fft.ifft2(np.fft.fft2(r.normal(size=(H, W))) / f ** beta).real; a -= a.mean(); return a / a.std()
y, x = np.mgrid[0:H, 0:W].astype(float); wob = noise(1.6, 1) * 1.6; tone = np.zeros((H, W)); edge = np.full((H, W), 99.)
for j in range(H // N):          # each sheet lies a little crooked over the last one
    for i in range(W // N):
        cx, cy, t, s = (i + .5) * N + rng.uniform(-9, 9), (j + .5) * N + rng.uniform(-9, 9), rng.uniform(-.045, .045), N / 2 + 9
        dx, dy = (x - cx + W / 2) % W - W / 2, (y - cy + H / 2) % H - H / 2
        u, v = dx * np.cos(t) + dy * np.sin(t), dy * np.cos(t) - dx * np.sin(t); d = s - np.maximum(abs(u), abs(v)) + wob; m = d > 0
        tone[m] = rng.uniform(-.034, .034) + (u[m] * rng.uniform(-1, 1) + v[m] * rng.uniform(-1, 1)) / N * .05; edge[m] = d[m]
crease = np.exp(-(noise(1.5, 2, 1, .5) / .035) ** 2) * (noise(1.2, 3) > .5); fine = noise(.7, 4) * .010 + noise(1.7, 5) * .022
lit = 1 + tone + fine + np.exp(-(edge / 1.3) ** 2) * .11 - np.exp(-((edge - 5) / 4) ** 2) * .05 + crease * .09
gold = np.array([212, 166, 74]) * lit[..., None] + np.array([10, 12, 16]) * (lit[..., None] - 1) * 6
bare = np.clip((noise(1.0, 6) - 3.0) * 2, 0, 1) * .55 + np.clip((noise(.8, 7) - 1.7) * 1.4, 0, 1) * (edge < 3) * .5   # the red lacquer showing where the leaf broke
img = gold * (1 - bare[..., None]) + np.array([126, 58, 26]) * bare[..., None]
Image.fromarray(np.clip(img, 0, 255).astype('uint8')).save(os.path.join(os.path.dirname(__file__), '..', 'leaf.webp'), quality=72, method=6)
