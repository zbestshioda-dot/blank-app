#!/usr/bin/env python3
"""🔥 the two fire scenes of season 3, chapter 25, made from night pictures without people (until x_fire_in / x_fire_out are drawn, docs/design/story_pictures.md):
s3_fire_in = Auntie Somjai's kitchen in smoke, s3_fire_out = the wooden houses at night with a glow and smoke. python3 tools/fire_scenes.py"""
import os, numpy as np
from PIL import Image, ImageFilter
D = os.path.join(os.path.dirname(__file__), '..', 'public/assets/ms/')
rng = np.random.default_rng(99)
def cloud(w, h, base):   # soft noise 0..1, a few sizes on top of each other
    out = np.zeros((h, w))
    for k in range(4):
        n = base * 2 ** k; im = Image.fromarray((rng.random((max(2, n * h // w), n)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC)
        out += np.asarray(im, float) / 255 / 2 ** k
    return (out - out.min()) / (out.max() - out.min())
def make(src, dst, fires, tint, smoke, top):
    a = np.asarray(Image.open(D + src + '.webp').convert('RGB'), float) / 255; h, w, _ = a.shape; y, x = np.mgrid[0:h, 0:w]; y = y / h; x = x / w
    lum = a.mean(2, keepdims=True); a = (a * .45 + lum * .55) * np.array(tint)
    glow = sum(p * np.exp(-(((x - fx) / rx) ** 2 + ((y - fy) / ry) ** 2)) for fx, fy, rx, ry, p in fires) * (.8 + .4 * cloud(w, h, 6))
    a = a + glow[..., None] * np.array([1, .42, .08]) + (glow[..., None] ** 3) * np.array([.3, .4, .15])
    s = np.clip(cloud(w, h, 4) * 1.7 - .2, 0, 1) * np.clip(1.35 - y / top, 0, 1) * smoke
    a = a * (1 - s[..., None]) + s[..., None] * (np.array([.12, .09, .10]) + glow[..., None] * np.array([.35, .14, .04]))
    Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6)).save(D + dst + '.webp', quality=82, method=6)
make('s2_somjai_home', 's3_fire_in', [(.72, .30, .26, .42, .95), (.05, .75, .22, .5, .6)], [.95, .62, .5], .95, 1.0)
make('s2_ch13', 's3_fire_out', [(.30, .52, .17, .26, 1.0), (.36, .30, .13, .2, .5)], [1.0, .72, .66], .9, .75)
