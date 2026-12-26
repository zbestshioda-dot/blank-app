#!/usr/bin/env python3
"""🗺️ Town ground textures from the ground tileset (tools/art_src/ground_sheet.jpg, AI art, not on an exact grid).

  python3 tools/ground_tex.py g_asphalt g_sidewalk          # put these into the game's atlases
  python3 tools/ground_tex.py --preview DIR g_grass g_water  # only write DIR/<name>.png (nothing in the game changes)
  python3 tools/ground_tex.py --mend g_sand g_dirt          # no new picture: the cell already in the game, its seams healed

Each texture is a hand-picked box of the sheet (CROP, in the sheet's 1400 px preview coordinates), scaled to the atlas
cell (96 px = 2 map tiles) and made seamless (mend()). The game never shows the cell's outer rim (tex() in
public/groundbake.js), so the pattern itself is 94 px and the rim is its wrap (wrap()). g_sidewalk and g_terracotta are laid from whole stones (slabs(), pavers()): a blend would smear their joints.
Writes the cell into public/assets/atlas_tex.webp (all screens). Afterwards: bump the tag after AV on atlas_tex.webp in
public/groundbake.js and run node tools/bake_curves.js (the phones' pre-baked curved shore/path tiles use these textures).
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
TOXIC = {'tx_g1': (200, 238, 828, 866), 'tx_g2': (973, 238, 1601, 866)}   # ☠️ poisoned lawn + dry cracked earth: tools/sheets/toxic_ground_rustic.jpg, in its own pixels (22 Dec: the big atlas's copy had the sheet's pink rim, a grid of lines in the forest)
PLAIN = {'g_asphalt'}                          # smoothed: its few specks came back every second tile (cracks and stains are drawn by streetDeco)
TONE = {'g_sand': (205, 182, 138)}            # --mend also brings these to this average colour: warm beach sand like the shore pieces of the sheet (it was as grey as the pavement)
FLAT = {'g_grass', 'g_grass3', 'g_grass_dots', 'g_grass_flowers'}   # lawns: big dark blotches squashed to the sheet's grass tone (they read as spots when repeated)


def cut(d, r=2):   # the cheapest top-to-bottom path through a cost picture (one column a row, moving at most r)
  h, w = d.shape; c = d.copy(); b = np.zeros((h, w), int)
  for y in range(1, h):
    for x in range(w):
      a = max(0, x - r); q = a + int(np.argmin(c[y - 1, a:x + r + 1])); b[y, x] = q; c[y, x] += c[y - 1, q]
  p = [int(np.argmin(c[-1]))]
  for y in range(h - 1, 0, -1): p.append(int(b[y, p[-1]]))
  return p[::-1]


def heal(a, band=22, soft=2.5):   # seamless left to right: the half-shifted copy, its middle (where the old edges meet) covered by the original along two cheapest cuts
  a = a.astype(float); h, w = a.shape[:2]; s = np.roll(a, w // 2, 1); m = np.zeros((h, w)); d = np.abs(a - s).sum(2); c0 = w // 2
  L = [c0 - band + v for v in cut(d[:, c0 - band:c0 - 3])]; R = [c0 + 3 + v for v in cut(d[:, c0 + 3:c0 + band])]; x = np.arange(w)
  for y in range(h): m[y] = np.clip((x - L[y]) / soft + .5, 0, 1) * np.clip((R[y] - x) / soft + .5, 0, 1)
  return s * (1 - m[..., None]) + a * m[..., None]


def wrap(p):   # 94 px pattern -> the 96 px cell (its outer rim is never drawn)
  i = (np.arange(96) - 1) % 94; return Image.fromarray(np.clip(p, 0, 255).astype(np.uint8)[i][:, i])


def mend(c):   # heal a 96 px cell both ways
  p = np.array(c.convert('RGB').crop((1, 1, 95, 95))).astype(float); return wrap(heal(heal(p).transpose(1, 0, 2)).transpose(1, 0, 2))


def tone(c, n):
  if n not in TONE: return c
  a = np.array(c.convert('RGB')).astype(float); return Image.fromarray((np.array(TONE[n]) + (a - a.mean((0, 1))) * 1.05).clip(0, 255).astype(np.uint8))


def slabs():   # the four paving slabs of one block, each filling its own tile, a thin joint between (the sheet's block has a wide road-grey gap round it)
  im = Image.open(SRC).convert('RGB'); X, Y = (6, 72), (1029, 1096); p = Image.new('RGB', (94, 94), (106, 90, 76))
  for j, y in enumerate(Y):
    for i, x in enumerate(X): p.paste(im.crop((x, y, x + 64, y + 66)).resize((45, 45), Image.LANCZOS), (i * 47, j * 47))
  return wrap(np.array(p))


def pavers():   # the plaza's basket weave: one block of the sheet without its wide outer joint, an ordinary joint added on two sides
  im = Image.open(SRC).convert('RGB'); k = im.width / 1400; x, y = round(791 * k) + 17, round(990 * k) + 19; b = im.crop((x, y, x + 143, y + 142)).resize((92, 92), Image.LANCZOS)
  p = Image.new('RGB', (94, 94), (112, 95, 80)); p.paste(b, (0, 0)); return wrap(np.array(p))


def texture(n, size=96):
  if n == 'g_sidewalk': return slabs()
  if n == 'g_terracotta': return pavers()
  if n in TOXIC:
    a = np.array(Image.open(os.path.join(R, 'tools', 'sheets', 'toxic_ground_rustic.jpg')).convert('RGB').crop(TOXIC[n]).resize((94, 94), Image.LANCZOS)).astype(float)
    return wrap(heal(heal(a).transpose(1, 0, 2)).transpose(1, 0, 2))
  im = Image.open(SRC).convert('RGB'); k = im.width / 1400
  global LAWN; LAWN = np.array(im.crop(tuple(round(v * k) for v in CROP['g_grass'])), float).reshape(-1, 3).mean(0)
  c = im.crop(tuple(round(v * k) for v in CROP[n])).resize((size, size), Image.LANCZOS)
  if n in FLAT:                 # keep the fine detail (85%), squash the blotchy low-frequency part (45%) toward one shared green
    a = np.array(c).astype(float); bl = np.array(c.filter(ImageFilter.GaussianBlur(6))).astype(float)
    c = Image.fromarray(np.clip(LAWN + (bl - LAWN) * .45 + (a - bl) * .85, 0, 255).astype(np.uint8))
  if n in PLAIN: a = np.array(c.filter(ImageFilter.MedianFilter(9))).astype(float); c = Image.fromarray((a.mean((0, 1)) + (a - a.mean((0, 1))) * .35 + np.random.default_rng(3).normal(0, 1.1, a.shape[:2])[..., None]).clip(0, 255).astype(np.uint8))
  return mend(c)


def main():
  a = sys.argv[1:]; prev = None; md = '--mend' in a; a = [v for v in a if v != '--mend']
  if a and a[0] == '--preview': prev = a[1]; a = a[2:]
  names = [n for n in a if n in CROP or n in TOXIC or md]
  if not names: raise SystemExit('names: ' + ' '.join([*CROP, *TOXIC]))
  if prev:
    os.makedirs(prev, exist_ok=True)
    for n in names: texture(n).save(os.path.join(prev, n + '.png'))
    return print('preview ->', prev)
  for at in ('atlas_tex',):   # (every screen draws the ground from atlas_tex since 20 Dec: the big atlas is left alone)
    j = json.load(open(os.path.join(A, at + '.json'))); f = os.path.join(A, at + '.webp'); im = Image.open(f).convert('RGBA')
    for n in names:
      if n not in j['sprites']:   # a new one: the next free cell of the last row
        x, y = max((v[0] for v in j['sprites'].values() if v[1] == 294), default=-98) + 98, 294; assert x + 96 <= im.width, 'no free cell left'
        j['sprites'][n] = [x, y, 96, 96]; json.dump(j, open(os.path.join(A, at + '.json'), 'w'), separators=(',', ':'))
      x, y, w, h = j['sprites'][n][:4]; im.paste((tone(mend(im.crop((x, y, x + w, y + h))), n) if md else texture(n, w)).convert('RGBA'), (x, y))
    im.save(f, quality=95, method=6)
  print('ground textures ->', ', '.join(names))


if __name__ == '__main__':
  main()
