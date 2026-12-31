"""The memorial of bus line 99 (Codex sheets of 31 Dec, prompts in docs/design/memorial_prompts.md) -> the two pictures drawProj shows:
    python3 tools/cut_memorial.py     tools/sheets/memorial99.png       -> public/assets/proj/memorial_main.webp + its size in proj.json
                                      tools/sheets/memorial99_snow.png  -> public/assets/season/w/memorial.webp   (then bump ?v= in public/projart.js, SEA_V for the snow)
Both are cut with one box and one scale, so nothing moves when the snow comes. 120 stored pixels a tile, the town's edge, as the shops beside it.
"""
import json, os, re, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import all_edge as E
from cut_season import shrink, T, PX
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(R, 'public/assets')
TILES = float(re.search(r'memorial: \{ cx: [\d.]+, by: [\d.]+, w: ([\d.]+)', open(os.path.join(R, 'server/data_projects.js'), encoding='utf8').read()).group(1))

def main():
    P = [np.asarray(Image.open(os.path.join(R, 'tools/sheets', f'memorial99{s}.png')).convert('RGBA')).astype(float) for s in ('', '_snow')]
    ys, xs = np.nonzero((P[0][..., 3] > 110) | (P[1][..., 3] > 110)); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    w = round(TILES * T); h = round((y1 - y0) * w / (x1 - x0))
    for p, out in zip(P, ('proj/memorial_main.webp', 'season/w/memorial.webp')):
        im = Image.fromarray(E.edge(shrink(p[y0:y1, x0:x1], w, h), PX)); im.save(os.path.join(A, out), 'WEBP', quality=92, method=6); print(out, im.size, os.path.getsize(os.path.join(A, out)) // 1024, 'KB')
    j = os.path.join(A, 'proj/proj.json'); m = json.load(open(j)); m['memorial'] = {'main': {'w': im.width, 'h': im.height}}; json.dump(m, open(j, 'w'))

if __name__ == '__main__':
    main()
