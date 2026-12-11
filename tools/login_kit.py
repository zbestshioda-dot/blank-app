"""Cut the wood/vine login UI sheet into webp pieces -> public/assets/login/.
Usage: python3 -I tools/login_kit.py <sheet.jpg> <garden.jpg>
Boxes are in sheet pixels (1752x2336). Off-white paper around each piece is flood-filled to transparent."""
import sys, os
from PIL import Image, ImageDraw
sheet, garden = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(__file__), '..', 'public', 'assets', 'login'); os.makedirs(OUT, exist_ok=True)
S = Image.open(sheet).convert('RGB'); k = S.width / 1500  # boxes measured on a 1500-wide view
def cut(name, x0, y0, x1, y1, scale=1.0):
    pad = 6; b = [int(v * k) for v in (x0, y0, x1, y1)]
    im = S.crop((b[0]-pad, b[1]-pad, b[2]+pad, b[3]+pad)).convert('RGBA')
    W, H = im.size; px = im.load(); bg = (250, 246, 235)
    near = lambda c: sum(abs(c[i]-bg[i]) for i in range(3)) < 34
    seen = set(); st = [(x, y) for x in range(W) for y in (0, H-1)] + [(x, y) for y in range(H) for x in (0, W-1)]
    while st:
        p = st.pop()
        if p in seen: continue
        seen.add(p); x, y = p
        if not (0 <= x < W and 0 <= y < H) or not near(px[x, y]): continue
        px[x, y] = (0, 0, 0, 0); st += [(x+1, y), (x-1, y), (x, y+1), (x, y-1)]
    im = im.crop(im.getbbox())
    if scale != 1: im = im.resize((round(im.width*scale), round(im.height*scale)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), 'WEBP', quality=86, method=6); print(name, im.size)
    return im
cut('frame', 62, 68, 1434, 792, .6)
cut('tab_on', 415, 846, 748, 945, .6); cut('tab_off', 750, 846, 1086, 945, .6)
cut('field', 86, 1010, 1412, 1144, .6)
cut('btn_red', 86, 1358, 724, 1492, .6); cut('btn_wood', 775, 1358, 1412, 1492, .6)
for r, y in enumerate((1556, 1690, 1823)):
    for c, x in enumerate((495, 641, 775, 908, 1040, 1173, 1305)):
        n = [['slot','plain','key','door','pad','eye','bow'],['gear','plus','minus','left','right','up','down'],['ok','no','help','pot','flowers','swap','acorn']][r][c]
        if n in ('plain','key','door','pad','eye','gear','help','ok','no'): cut('i_' + n, x, y, x + 107, y + 110, .6)
# red button without the door: copy plank texture over the door area
r = Image.open(os.path.join(OUT, 'btn_red.webp')); w = r.width
d0, d1 = round(w*.055), round(w*.17); r.paste(r.crop((d1, 0, d1 + (d1-d0), r.height)), (d0, 0))
r.save(os.path.join(OUT, 'btn_red.webp'), 'WEBP', quality=86, method=6)
g = Image.open(garden).convert('RGB'); g.thumbnail((1400, 1400), Image.LANCZOS)
g.save(os.path.join(OUT, 'garden.webp'), 'WEBP', quality=74, method=6); print('garden', g.size)
