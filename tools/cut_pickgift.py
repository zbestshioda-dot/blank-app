#!/usr/bin/env python3
"""The three characters of the year-end gift, large, for the select window (public/pickgift.js): assets/gift/pick.webp.
One row each (mnew, ajdang, jhong), four cells of 340: standing, step, other step, arms up. From the art tools/art_src/newchar/<id>.jpg; run again after it changes, then bump PG_V."""
import os, sys
ARGS_ = sys.argv; sys.argv = ['x']
exec(open('tools/build_newchar.py').read().split("if __name__ == '__main__'")[0])
C = 340; out = Image.new('RGBA', (C * 4, C * 3))
for r, a in enumerate(('mnew', 'ajdang', 'jhong')):
  RC = a in CRIMSON; oim, ofg = load(a)
  for k, i in enumerate((1, 0, 2, 10)):
    compose(oim, ofg, i, 'front', 'm_spiky', 0, 'M'); L = LAST; f = Image.fromarray(despill(np.array(L['full']))); x0, y0, x1, y1 = L['box']
    out.alpha_composite(f.crop((0, max(0, y1 - C + 4), f.size[0], y1)).crop((max(0, round(L['cx']) - C // 2), 0, round(L['cx']) + C // 2, C)), (max(0, C // 2 - round(L['cx'])) + k * C, r * C + max(0, C - 4 - y1)))
os.makedirs('public/assets/gift', exist_ok=True); out.save('public/assets/gift/pick.webp', quality=88, method=6); print(out.size, os.path.getsize('public/assets/gift/pick.webp'))
