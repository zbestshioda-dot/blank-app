"""Make a 9-slice piece tile without seams (user 11 Dec: never stretch, join pieces instead).
The middle columns (between the left/right slices) become  M + mirror(M), the middle rows  M over flip(M),
so with border-image-repeat:round every join meets its own mirror image. Corner/edge slice numbers stay the same.
Run once AFTER the cutters (a second run would double the middles again; pass names to redo only some) (hud_wood.py, panel_wood.py, btn_wood.py, prof_wood.py, board_split.py): python3 tools/tile_fix.py"""
import numpy as np
from PIL import Image
D = 'public/assets/hudw/'
# name: (top, right, bottom, left) slices as used in public/css/; 0 = that axis is not tiled
PIECES = {'p_tab': (40, 50, 40, 50), 'p_tab_on': (40, 50, 40, 50), 'p_tab_dk': (40, 50, 40, 50),
          'p_sub_w': (40, 45, 40, 45), 'p_sub_g': (40, 45, 40, 45), 'p_green': (45, 60, 45, 60),
          'p_sq': (50, 50, 50, 50), 'p_sq_red': (32, 32, 32, 32), 'p_pill': (50, 55, 50, 55), 'p_show': (70, 90, 70, 90),
          'p_divider': (0, 90, 0, 90), 'b_red': (0, 30, 0, 30), 'field': (26, 34, 26, 34), 'sq': (26, 26, 26, 26),
          'square': (44, 44, 44, 44), 'tab_off': (0, 28, 0, 28), 'tab_on': (0, 28, 0, 28), 'title': (0, 40, 0, 40),
          'bar': (14, 16, 14, 16), 'slot': (24, 24, 24, 24), 'slot_on': (24, 24, 24, 24), 'p_wealth': (62, 95, 62, 95), 'p_name': (48, 48, 48, 48)}
import sys
ONLY = sys.argv[1:]   # names to redo (after re-cutting just those); default all
for n, (t, r, b, l) in PIECES.items():
    if ONLY and n not in ONLY: continue
    a = np.asarray(Image.open(D + n + '.webp').convert('RGBA'))
    H, W = a.shape[:2]
    if l or r:
        m = a[:, l:W - r]; a = np.concatenate([a[:, :l], m, m[:, ::-1], a[:, W - r:]], 1)
    if t or b:
        m = a[t:H - b]; a = np.concatenate([a[:t], m, m[::-1], a[H - b:]], 0)
    Image.fromarray(a).save(D + n + '.webp', quality=92, method=6)
    print(n, (W, H), '->', a.shape[1::-1])
