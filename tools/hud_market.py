"""Cut the Thai-market HUD sheet (tools/sheets/hud_market.jpg, see hud_market_prompt.md) -> public/assets/market/*.webp
Same names as public/assets/farm (the CSS swaps them under body.mkt).   Usage: python3 -I tools/hud_market.py"""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from matte import matte, bbox
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(R, 'public', 'assets', 'market'); os.makedirs(OUT, exist_ok=True)
S = np.array(Image.open(os.path.join(R, 'tools', 'sheets', 'hud_market.jpg')).convert('RGB'))
bg = np.median(S[5:40, 5:40].reshape(-1, 3), 0)
m = ndimage.binary_closing(np.abs(S.astype(int) - bg).sum(2) > 40, iterations=6)
lab, _ = ndimage.label(m)
boxes = [(s[1].start, s[0].start, s[1].stop, s[0].stop) for s in ndimage.find_objects(lab) if (s[0].stop - s[0].start) * (s[1].stop - s[1].start) > 5000]
boxes.sort(key=lambda b: (b[1] // 300, b[0]))   # rows, then left to right
NAMES = ['bar5', 'sq1', 'gold', 'plate', 'ring', 'disc', 'sign2', 'pill', 'board', 'slot']   # sheet order (row 3: red sign is right of the green one but taller)
row3 = sorted(boxes[6:], key=lambda b: b[0]); boxes = boxes[:6] + [row3[1], row3[0], row3[2], row3[3]]
WIDTH = {'bar5': 444, 'sq1': 61, 'gold': 114, 'plate': 342, 'ring': 154, 'disc': 204, 'sign2': 180, 'pill': 192, 'board': 260, 'slot': 105}
HOLLOW = {'slot'}   # the portrait shows through the frame

def hollow(a):
    h, w = a.shape[:2]; rgb = a[..., :3].astype(np.float32); c = rgb[h // 2, w // 2]
    lab, _ = ndimage.label(np.abs(rgb - c).sum(2) < 60); mm = lab == lab[h // 2, w // 2]
    soft = ndimage.gaussian_filter(ndimage.binary_dilation(mm, iterations=2).astype(np.float32), 1)
    a = a.copy(); a[..., 3] = (a[..., 3] * (1 - soft)).astype(np.uint8); return a

for name, (x0, y0, x1, y1) in zip(NAMES, boxes):
    p = 8; a = matte(S[max(0, y0 - p):y1 + p, max(0, x0 - p):x1 + p], bg=bg)
    b = bbox(a); a = a[b[1]:b[3], b[0]:b[2]]
    if name in HOLLOW: a = hollow(a)
    if name == 'board':   # pegs on top would smear in a 9-slice frame: the top half is the bottom half mirrored
        h = a.shape[0]; a = np.concatenate([a[h // 2:][::-1], a[h // 2:]])
    if name == 'sign2':   # the paper showing through the hanging string's triangle (above the red plate) goes see-through
        red = (a[..., 0].astype(int) - a[..., 1] > 60) & (a[..., 3] > 200); top = int(np.argmax(red.sum(1) > red.shape[1] * .5))
        d = np.abs(a[:top, :, :3].astype(int) - bg).sum(2); a = a.copy(); a[:top, :, 3] = np.where(d < 45, 0, a[:top, :, 3])
    im = Image.fromarray(a, 'RGBA'); k = WIDTH[name] / im.width
    im = im.resize((WIDTH[name], round(im.height * k)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), quality=90, method=6); print(name, im.size)
