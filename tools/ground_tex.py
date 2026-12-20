#!/usr/bin/env python3
"""🗺️ Town ground textures from the ground tileset (tools/art_src/ground_sheet.jpg, AI art, not on an exact grid).

  python3 tools/ground_tex.py g_asphalt g_sidewalk          # put these into the game's atlases
  python3 tools/ground_tex.py --preview DIR g_grass g_water  # only write DIR/<name>.png (nothing in the game changes)

Each texture is a hand-picked box of the sheet (CROP, in the sheet's 1400 px preview coordinates), scaled to the atlas
cell (96 px = 2 map tiles), softened (SOFT) and made seamless (its edges blended with a half-shifted copy) unless RAW.
Writes the cell into public/assets/atlas_tex.webp (all screens). Afterwards: bump the tag after AV on atlas_tex.webp in
public/maptiles.js and run node tools/bake_curves.js (the phones' pre-baked curved shore/path tiles use these textures).
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(R, 'public', 'assets')
SRC = os.path.join(R, 'tools', 'art_src', 'ground_sheet.jpg')
CROP = {'g_asphalt': (100, 405, 205, 510), 'g_sidewalk': (3, 700, 103, 800), 'g_grass': (0, 0, 345, 172), 'g_water': (1210, 1105, 1395, 1200),
        'g_dirt': (10, 210, 190, 390), 'g_cobble': (1110, 1005, 1200, 1095),
        'g_terracotta': (803, 1002, 902, 1097),   # 🧱 basket-weave pavers (the town square + every 'k' paving)
        'g_grass3': (175, 0, 345, 172), 'g_grass_dots': (520, 0, 610, 172), 'g_grass_flowers': (350, 0, 520, 172)}   # lawn patches (blended over g_grass as soft blobs)
RAW = {'g_sidewalk', 'g_terracotta'}            # slabs already repeat cleanly: no edge blend (it would smear the grout lines)
FLAT = {'g_grass', 'g_grass3', 'g_grass_dots', 'g_grass_flowers'}   # lawns: big dark blotches squashed to the sheet's grass tone (they read as spots when repeated)


def seamless(a, e=.55):
  a = a.astype(float); h, w = a.shape[:2]; s = np.roll(np.roll(a, h // 2, 0), w // 2, 1)
  y = np.abs(np.linspace(-1, 1, h))[:, None]; x = np.abs(np.linspace(-1, 1, w))[None, :]
  m = np.clip((np.maximum(x, y) - e) / .4, 0, 1)[..., None]
  return (a * (1 - m) + s * m).astype(np.uint8)


def texture(n, size=96):
  im = Image.open(SRC).convert('RGB'); k = im.width / 1400
  global LAWN; LAWN = np.array(im.crop(tuple(round(v * k) for v in CROP['g_grass'])), float).reshape(-1, 3).mean(0)
  c = im.crop(tuple(round(v * k) for v in CROP[n])).resize((size, size), Image.LANCZOS)
  if n in FLAT:                 # keep the fine detail (55%), squash the blotchy low-frequency part (25%) toward one shared green
    a = np.array(c).astype(float); bl = np.array(c.filter(ImageFilter.GaussianBlur(6))).astype(float)
    c = Image.fromarray(np.clip(LAWN + (bl - LAWN) * .25 + (a - bl) * .55, 0, 255).astype(np.uint8))
  return c if n in RAW else Image.fromarray(seamless(np.array(c)))


def main():
  a = sys.argv[1:]; prev = None
  if a and a[0] == '--preview': prev = a[1]; a = a[2:]
  names = [n for n in a if n in CROP]
  if not names: raise SystemExit('names: ' + ' '.join(CROP))
  if prev:
    os.makedirs(prev, exist_ok=True)
    for n in names: texture(n).save(os.path.join(prev, n + '.png'))
    return print('preview ->', prev)
  for at in ('atlas_tex',):   # (every screen draws the ground from atlas_tex since 20 Dec: the big atlas is left alone)
    j = json.load(open(os.path.join(A, at + '.json'))); f = os.path.join(A, at + '.webp'); im = Image.open(f).convert('RGBA')
    for n in names:
      x, y, w, h = j['sprites'][n][:4]; im.paste(texture(n, w).convert('RGBA'), (x, y))
    im.save(f, quality=92, method=6)
  print('ground textures ->', ', '.join(names))


if __name__ == '__main__':
  main()
