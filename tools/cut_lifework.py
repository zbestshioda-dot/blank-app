#!/usr/bin/env python3
"""🧰 the phone tile of LifeWork: the game's own briefcase on the chat app's tile (bubble painted over, green turned blue), like cut_gacha.py does.
    python3 tools/cut_lifework.py      -> public/assets/phapp2/lifework.webp"""
import os
import numpy as np
from PIL import Image
from scipy import ndimage
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'assets')
t = np.asarray(Image.open(f'{A}/phapp2/chat.webp').convert('RGBA')).astype(np.float32); T = t.shape[0]
soft = np.zeros((T, T), np.float32); soft[22:T - 14, 12:T - 12] = 1; soft = ndimage.gaussian_filter(soft, 2.5)[..., None]
t[..., :3] = t[..., :3] * (1 - soft) + ndimage.gaussian_filter1d(t[:, 9:12, :3].mean(1), 2, axis=0)[:, None] * soft
hsv = np.asarray(Image.fromarray(t[..., :3].astype(np.uint8)).convert('HSV')).copy(); g = (hsv[..., 0] > 40) & (hsv[..., 0] < 130); hsv[..., 0][g] = 142; t[..., :3] = np.asarray(Image.fromarray(hsv, 'HSV').convert('RGB'))
m = Image.open(f'{A}/hud/work.webp').convert('RGBA'); m = np.asarray(m.crop(m.getbbox()).resize((84, 74), Image.LANCZOS)).astype(np.float32).copy(); m[..., :3] = np.clip((m[..., :3] - 100) * 1.2 + 122, 0, 255)
h, w = m.shape[:2]; pad = np.zeros((T, T, 4), np.float32); oy, ox = (T - h) // 2, (T - w) // 2; pad[oy:oy + h, ox:ox + w] = m
line = ndimage.gaussian_filter(ndimage.grey_dilation(pad[..., 3], size=5), .6)[..., None] / 255; k = pad[..., 3:] / 255
t[..., :3] = (t[..., :3] * (1 - line) + np.array([38, 16, 24]) * line) * (1 - k) + pad[..., :3] * k
Image.fromarray(np.clip(t, 0, 255).astype(np.uint8)).save(f'{A}/phapp2/lifework.webp', 'WEBP', quality=92, method=6)
