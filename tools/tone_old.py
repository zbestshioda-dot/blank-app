#!/usr/bin/env python3
"""Pull the code-drawn pictures that have no new art yet (temple, temple gate, rides, pitch) into the new calm palette:
colour 30% toward grey and a little warm, like the 13 Dec outdoor sheets. Originals are kept in tools/art_src/tone_orig/
(copied on the first run), so running again never stacks. Run: python3 tools/tone_old.py  (then bump ?v= of these files)
"""
from pathlib import Path
import shutil
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
A, ORIG = ROOT / 'public/assets', ROOT / 'tools/art_src/tone_orig'
FILES, S, WARM = ['temple.webp', 'watgate.webp', 'rides.webp', 'pitch.webp'], 0.70, np.array([1.03, 1.0, .94])

ORIG.mkdir(parents=True, exist_ok=True)
for f in FILES:
    src = ORIG / f
    if not src.exists(): shutil.copy(A / f, src)
    a = np.asarray(Image.open(src).convert('RGBA')).astype(float)
    g = (a[..., :3] * [0.299, 0.587, 0.114]).sum(-1, keepdims=True)
    rgb = (g + (a[..., :3] - g) * S) * WARM
    rgb = rgb * .94 + 10   # lift the darkest darks a touch, soften the brightest whites (no pure black / white)
    a[..., :3] = rgb
    Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8), 'RGBA').save(A / f, 'WEBP', quality=90, method=6)
    print(f, (A / f).stat().st_size)
