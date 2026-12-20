#!/usr/bin/env python3
"""🌱 Cut the farming sprite sheets (AI pixel art on a magenta #C51658 background) into named PNGs + a preview.

  python3 tools/cut_farmtools.py                       # defaults below
  python3 tools/cut_farmtools.py --tile 32 --tol 90 --out tools/art_out/farmtool

Sheet 1 (tools/art_src/farmtools.jpg), 6 rows x 4 columns:
  hoe_{down,up,left,right} · spade_{down,up,left,right} · vfx_dirt_{0..3} · vfx_grass_dirt_{0..3}
  tile_{grass,grass_cracked,tilled_dry,tilled_wet} · tile_{seed_hole,seeded,sprout_1,sprout_2}
Sheet 2 (tools/art_src/farmvfx.jpg, optional), 3 rows x 4 columns: vfx_burst_{0..3} · vfx_dust_{0..3} · rock_{0..3}
Sheet 3 (tools/art_src/hoe_sheet.jpg, optional), 2 x 4: hoe_{down,up,left,right} (replaces sheet 1's) · hoe_sw_{0..3}
Sheet 4 (tools/art_src/wcan_sheet.jpg, optional), 2 x 4: can_{down,up,left,right} · can_pour_{0..3} (facing right: hold, tip, pour, back)
  (sheets 3 + 4 are scaled to a set height: FIT below, so the hoe stays the size the game's grip numbers expect)

Steps per cell: magenta key (colour distance <= --tol) -> de-spill (pink cast pulled off edge pixels) -> hard alpha
(no half-transparent pixels) -> scaled with NEAREST so a tile is exactly --tile px (the same factor for every cell,
so tools and effects keep their size next to the tiles) -> cropped to the drawn pixels (tiles stay tile x tile).
Writes <out>/<name>.png, <out>/farmtools.json (size + where the art sits in the cell) and <out>/preview.png.
The source pictures are only read, never written.
"""
import argparse, json, os
import numpy as np
from PIL import Image

KEY = np.array([0xC5, 0x16, 0x58])
NAMES1 = [['hoe_down', 'hoe_up', 'hoe_left', 'hoe_right'], ['spade_down', 'spade_up', 'spade_left', 'spade_right'],
          [f'vfx_dirt_{i}' for i in range(4)], [f'vfx_grass_dirt_{i}' for i in range(4)],
          ['tile_grass', 'tile_grass_cracked', 'tile_tilled_dry', 'tile_tilled_wet'], ['tile_seed_hole', 'tile_seeded', 'tile_sprout_1', 'tile_sprout_2']]
NAMES3 = [['hoe_down', 'hoe_up', 'hoe_left', 'hoe_right'], [f'hoe_sw_{i}' for i in range(4)]]
NAMES4 = [['can_down', 'can_up', 'can_left', 'can_right'], [f'can_pour_{i}' for i in range(4)]]
FIT = {'hoe_sheet': ('hoe_down', 30), 'wcan_sheet': ('can_left', 19)}   # sheet -> (sprite, its height in px)
NAMES2 = [[f'vfx_burst_{i}' for i in range(4)], [f'vfx_dust_{i}' for i in range(4)], [f'rock_{i}' for i in range(4)]]


def spans(proj, gap):
  """runs of non-empty rows/columns, joined when the empty gap between them is shorter than `gap`"""
  out = []
  for i, v in enumerate(proj):
    if not v: continue
    if out and i - out[-1][1] <= gap: out[-1][1] = i + 1
    else: out.append([i, i + 1])
  return out


def grid(mask, rows, cols):
  """the cell boxes: row bands from the picture, column bands split halfway between the column clusters"""
  r = [s for s in spans(mask.sum(1) > 0, 40) if s[1] - s[0] > 8]
  c = [s for s in spans(mask.sum(0) > 0, 60) if s[1] - s[0] > 8]
  if len(r) != rows or len(c) != cols: raise SystemExit(f'expected {rows}x{cols} cells, found {len(r)} rows x {len(c)} columns: raise/lower the gaps or --tol')
  def cuts(sp, n):
    m = [0] + [(sp[i][1] + sp[i + 1][0]) // 2 for i in range(n - 1)] + [None]
    return [(m[i], m[i + 1]) for i in range(n)]
  return cuts(r, rows), cuts(c, cols)


def clean(rgb, tol):
  """magenta key + de-spill + hard alpha -> RGBA (full size)"""
  d = np.sqrt(((rgb - KEY) ** 2).sum(2))
  a = (d > tol)
  out = rgb.copy()
  # de-spill: on kept pixels, the magenta cast is how far red and blue both stand above green; pull them back
  sp = np.clip(np.minimum(out[..., 0], out[..., 2]) - out[..., 1], 0, None)
  near = d < tol * 2.2                                               # only pixels close to the key colour (the edge blend)
  out[..., 0] = np.where(near, out[..., 0] - sp * .85, out[..., 0])
  out[..., 2] = np.where(near, out[..., 2] - sp * .85, out[..., 2])
  rgba = np.dstack([np.clip(out, 0, 255), np.where(a, 255, 0)]).astype(np.uint8)
  return rgba


def shrink(rgba, k):
  """NEAREST down-scale by k (sampling each block's centre); keeps hard alpha"""
  h, w = rgba.shape[:2]
  return np.array(Image.fromarray(rgba).resize((max(1, round(w * k)), max(1, round(h * k))), Image.NEAREST))


def cut(path, names, tile, tol, out, meta, tile_src=None, fit=None):
  rgb = np.array(Image.open(path).convert('RGB')).astype(float)
  mask = np.sqrt(((rgb - KEY) ** 2).sum(2)) > tol
  R, C = grid(mask, len(names), 4)
  if fit:                                                            # scale so sprite fit[0] is fit[1] px tall
    ri, ci = next((i, row.index(fit[0])) for i, row in enumerate(names) if fit[0] in row)
    ys, xs = np.nonzero(mask[R[ri][0]:R[ri][1] or None, C[ci][0]:C[ci][1] or None]); tile_src = tile * (ys.max() - ys.min() + 1) / fit[1]
  if tile_src is None:                                               # the tile row sets the scale: one tile -> `tile` px
    ri = next(i for i, row in enumerate(names) if row[0].startswith('tile_'))
    ys, xs = np.nonzero(mask[R[ri][0]:R[ri][1], C[0][0]:C[0][1]]); tile_src = max(xs.max() - xs.min(), ys.max() - ys.min()) + 1
  k = tile / tile_src
  for ri, row in enumerate(names):
    for ci, n in enumerate(row):
      y0, y1 = R[ri]; x0, x1 = C[ci]; y1 = y1 or rgb.shape[0]; x1 = x1 or rgb.shape[1]
      sub = clean(rgb[y0:y1, x0:x1], tol); al = sub[..., 3] > 0
      ys, xs = np.nonzero(al)
      if not len(xs): print('empty cell', n); continue
      box = sub[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
      img = shrink(box, k)
      if n.startswith('tile_'): img = np.array(Image.fromarray(box).resize((tile, tile), Image.NEAREST))   # tiles: exactly tile x tile
      if n.startswith('tile_'):                                    # ground squares: no see-through holes or frayed corners (they'd show the map under them)
        on = img[..., 3] > 0; img[~on, :3] = np.median(img[on, :3], 0).astype(np.uint8); img[..., 3] = 255
      Image.fromarray(img).save(os.path.join(out, n + '.png'))
      # size + where the cell's centre line falls (output px): lets the game line an effect up with its tile
      meta[n] = {'w': int(img.shape[1]), 'h': int(img.shape[0]), 'ax': round(((x1 - x0) / 2 - xs.min()) * k, 1)}   # ax: the cell's middle, from the art's left edge
  return tile_src


def pink_left(img):
  """kept pixels that still look magenta (a fringe check): red and blue well above green"""
  a = np.array(img.convert('RGBA')).astype(int); on = a[..., 3] > 0
  return int((on & (a[..., 0] - a[..., 1] > 60) & (a[..., 2] - a[..., 1] > 30) & (a[..., 0] > 150)).sum())


def preview(out, names, tile, path):
  """the tiles and tools on a field of the cut grass tile, x4, to check edges and sizes by eye"""
  Z = 4; cols, rows = 10, 6; W, H = cols * tile, rows * tile
  grass = Image.open(os.path.join(out, 'tile_grass.png')).convert('RGBA')
  bg = Image.new('RGBA', (W, H))
  for y in range(rows):
    for x in range(cols): bg.paste(grass, (x * tile, y * tile))
  def put(n, x, y):
    f = os.path.join(out, n + '.png')
    if os.path.exists(f): im = Image.open(f).convert('RGBA'); bg.alpha_composite(im, (int(x), int(y)))
  for i, n in enumerate(['tile_grass_cracked', 'tile_tilled_dry', 'tile_tilled_wet', 'tile_seed_hole', 'tile_seeded', 'tile_sprout_1', 'tile_sprout_2']):
    put(n, (i + 1) * tile, 0)
  for i, n in enumerate(names[0] + names[1]):                       # hoes and spades, each on its own tile
    f = os.path.join(out, n + '.png'); im = Image.open(f)
    put(n, (i % 8) * tile + (tile - im.width) // 2 + tile // 2, (2 + i // 8) * tile + (tile - im.height) // 2)
  for i, n in enumerate(names[2] + names[3]):                       # effects sitting on a tilled tile
    put('tile_tilled_dry', (i % 8) * tile + tile // 2, 4 * tile + (i // 8) * tile)
    im = Image.open(os.path.join(out, n + '.png')); put(n, (i % 8) * tile + tile - im.width // 2, 4 * tile + (i // 8 + 1) * tile - im.height)
  bg.resize((W * Z, H * Z), Image.NEAREST).save(path)


def main():
  ap = argparse.ArgumentParser()
  ap.add_argument('src', nargs='?', default='tools/art_src/farmtools.jpg')
  ap.add_argument('--src2', default='tools/art_src/farmvfx.jpg', help="the dirt/dust/rock sheet ('' to skip)")
  ap.add_argument('--tile', type=int, default=32, help='game tile size in px (the art is drawn at ~32 px a tile)')
  ap.add_argument('--tol', type=float, default=90, help='colour distance from #C51658 that counts as background')
  ap.add_argument('--out', default='tools/art_out/farmtool')
  a = ap.parse_args()
  os.makedirs(a.out, exist_ok=True)
  for s in (a.src, a.src2):
    if s and os.path.abspath(os.path.dirname(s)) == os.path.abspath(a.out): raise SystemExit('pick an --out folder away from the source picture')
  meta = {}
  ts = cut(a.src, NAMES1, a.tile, a.tol, a.out, meta)
  if a.src2 and os.path.exists(a.src2): cut(a.src2, NAMES2, a.tile, a.tol, a.out, meta, ts)   # same scale as sheet 1
  for sh, names in (('hoe_sheet', NAMES3), ('wcan_sheet', NAMES4)):
    f = os.path.join(os.path.dirname(a.src), sh + '.jpg')
    if os.path.exists(f): cut(f, names, a.tile, a.tol, a.out, meta, fit=FIT[sh])
  json.dump({'tile': a.tile, 'sprites': meta}, open(os.path.join(a.out, 'farmtools.json'), 'w'), indent=1)
  preview(a.out, NAMES1, a.tile, os.path.join(a.out, 'preview.png'))
  pink = {n: pink_left(Image.open(os.path.join(a.out, n + '.png'))) for n in meta}
  bad = {n: v for n, v in pink.items() if v}
  print(f'{len(meta)} sprites -> {a.out} (tile {a.tile} px, source tile {ts} px) · pink pixels left: {bad or "none"}')


if __name__ == '__main__':
  main()
