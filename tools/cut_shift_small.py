#!/usr/bin/env python3
"""Small pictures of the work-shift scenes for the job cards of the player page: assets/shift/<kind>_bg.webp -> assets/shift/s/<kind>.webp (320x192). Run after a scene is new or redrawn."""
import glob, os
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public/assets/shift/')
os.makedirs(D + 's', exist_ok=True)
for f in sorted(glob.glob(D + '*_bg.webp')):
    im = Image.open(f).convert('RGB'); w, h = im.size; top = int(h * .12)
    im.crop((int(w * .08), top, int(w * .92), top + int(w * .504))).resize((320, 192), Image.LANCZOS).save(D + 's/' + os.path.basename(f).replace('_bg', ''), quality=80, method=6)
