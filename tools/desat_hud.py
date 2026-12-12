#!/usr/bin/env python3
"""Calmer HUD colours baked into the pictures (user ask 12 Dec: CSS saturate() cost frames on phones).

public/assets/{farm,hud,hudw}/*.webp -> same files, colour pulled 22% toward grey (like CSS saturate(.78)).
The untouched originals live in tools/art_src/hud_orig/ (copied there on the first run), so running again
never stacks the effect. New art for these folders: put the original in hud_orig too, then run this.
After a run, bump DV below and run again only if you changed the amount (the script rewrites ?v= in the code).
Run: python3 tools/desat_hud.py
"""
import re
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PUB, ORIG = ROOT / 'public', ROOT / 'tools/art_src/hud_orig'
DIRS, S, DV = ['farm', 'hud', 'hudw'], 0.78, 'd1'


def desat(im):
    a = np.asarray(im.convert('RGBA')).astype(float)
    g = (a[..., :3] * [0.299, 0.587, 0.114]).sum(-1, keepdims=True)
    a[..., :3] = g + (a[..., :3] - g) * S
    return Image.fromarray(np.clip(a + .5, 0, 255).astype(np.uint8), 'RGBA')


def main():
    for d in DIRS:
        (ORIG / d).mkdir(parents=True, exist_ok=True)
        for f in sorted((PUB / 'assets' / d).glob('*.webp')):
            o = ORIG / d / f.name
            if not o.exists(): o.write_bytes(f.read_bytes())
            lossless = b'VP8L' in o.read_bytes()   # keep each file's own kind, so the download stays the same size
            desat(Image.open(o)).save(f, **({'lossless': True} if lossless else {'quality': 82, 'method': 6, 'alpha_quality': 90}))
    # phones cache the old pictures: every ?v= on these folders becomes ?v=DV
    pat = re.compile(r"(assets/(?:farm|hud|hudw)/[A-Za-z0-9_\-]+\.webp)\?v=[A-Za-z0-9]+")
    for f in list(PUB.glob('*.js')) + list(PUB.glob('*.css')) + list(PUB.glob('*.html')):
        s = f.read_text(); n = pat.sub(rf'\1?v={DV}', s)
        if n != s: f.write_text(n); print('v ->', f.name)


if __name__ == '__main__':
    main()
