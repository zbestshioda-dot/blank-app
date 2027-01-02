#!/usr/bin/env python3
"""Codex's redrawn characters (tools/sheets/new/char/<id>.png, clear background) -> what the old cutters read (tools/art_src/newchar/<id>.jpg, pink-red
background), with what differs from sheet to sheet made the same: skin = SKIN, the white shine on a bald head soft again (it showed as a white spot under the fringe,
and the face cutter took it for skin, so the whites of the eyes went missing), eyes dark like before (not bright purple).
Usage: python3 tools/prep_char.py [out folder] [id ...]   (no ids: every sheet there)   Then build_newchar*.py as always (docs/design/characters_prompts.md)."""
import sys, os, glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd
SRC = 'tools/sheets/new/char/'; BG = np.array((197, 22, 88)); SKIN = np.array((254, 207, 177.)); IRIS = np.array((62, 22, 52.))

def prep(i):
  n = np.array(Image.open(f'{SRC}{i}.png').convert('RGBA')).astype(float); c = n[..., :3]; op = n[..., 3] > 128; face = i.startswith('face')
  R, G, B = c[..., 0], c[..., 1], c[..., 2]; mx = c.max(-1); mn = c.min(-1); s = (mx - mn) / np.maximum(mx, 1); h = 60 * (G - B) / np.maximum(mx - mn, 1)
  base = op & (R > 225) & (abs(R - G - 45) < 22) & (G - B > 8) & (B > 140)
  if base.sum() > 5000 and not i.startswith('hair'):
    sk = op & (R == mx) & (mx > 150) & (s > .13) & (s < .5) & (h > 6) & (h < 36)
    c = np.where(sk[..., None], np.clip(c * (SKIN / np.median(c[base], 0)), 0, 255), c)
    lb, k = nd.label(op & (mn > 190) & ~base)   # a bright spot with skin all round it, as big as the shine
    for j, sl in enumerate(nd.find_objects(lb), 1):
      sl = tuple(slice(max(0, a.start - 4), a.stop + 4) for a in sl); m = lb[sl] == j; ring = nd.binary_dilation(m, iterations=4) & ~nd.binary_dilation(m, iterations=2)
      if 12 < m.sum() < 3000 and (sk | base)[sl][ring].mean() > .93:
        m = nd.binary_dilation(m, iterations=2); q = c[sl]; q[m] = q[m] * .25 + SKIN * .75
  if face:
    L = c @ [.3, .59, .11]; p = op & (B > G + 14) & (B > R - 12) & (L > 30) & (L < 185) & (R > G)
    c = np.where(p[..., None], IRIS + (c - IRIS) * .22, c)
  if i == 'faces2': t = op[:322] & (B[:322] >= R[:322] - 4) & (mn[:322] > 120); c[:322][t] = SKIN   # its first face has plain dot eyes: no white round them
  al = n[..., 3:] / 255; return (c * al + BG * (1 - al)).round().clip(0, 255).astype(np.uint8)

if __name__ == '__main__':
  out = sys.argv[1] if len(sys.argv) > 1 else 'tools/art_src/newchar'; ids = sys.argv[2:] or [os.path.basename(f)[:-4] for f in sorted(glob.glob(SRC + '*.png'))]
  for i in ids: Image.fromarray(prep(i)).save(f'{out}/{i}.jpg', quality=100, subsampling=0); print(i)
