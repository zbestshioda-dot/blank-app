"""🛕 temple art for the wood HUD theme (user sheets, 13 Dec):
  tools/sheets/props_hud_W.jpg  3x2: bot · chedi · bell · shop · entrance · sala  -> public/assets/temple.webp/json (monk frames kept)
  tools/sheets/watgate_hud.jpg  one wide picture: the temple front seen from town -> public/assets/watgate.webp
Run: python3 tools/add_wat_hud.py  (then bump temple.json/temple.webp/watgate.webp ?v= in public/temple.js, watgate.js)
"""
import json, os
import numpy as np
from PIL import Image
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = os.path.join(R, 'public', 'assets')
src = open(os.path.join(R, 'tools', 'add_props_hud.py')).read(); exec(src[:src.index('J = json.load')])   # cut() and its helpers
def sheet(f):
    S = Image.open(os.path.join(R, 'tools', 'sheets', f)).convert('RGB'); a = np.asarray(S).astype(int)
    return S, a, np.median(np.concatenate([a[:6].reshape(-1, 3), a[-6:].reshape(-1, 3)]), 0)
S, a, bg = sheet('props_hud_W.jpg'); W, H = S.size; cw, ch = W / 3, H / 2
new = {}
for i, n in enumerate(['bot', 'chedi', 'bell', 'shop', 'entrance', 'sala']):
    r, c = divmod(i, 3); p = cut(a[int(r * ch):int((r + 1) * ch), int(c * cw):int((c + 1) * cw)], bg, n)
    if p.width > 620: p = p.resize((620, round(p.height * 620 / p.width)), Image.LANCZOS)
    new[n] = p
for n in ('chedi', 'bell', 'shop'): new[n + '2'] = new[n]   # the game prefers <k>2 when it exists
# keep the monk frames from the old sheet
OJ = json.load(open(os.path.join(A, 'temple.json'))); OI = Image.open(os.path.join(A, 'temple.webp')).convert('RGBA')
x, y, w, h = OJ['s']['monk'][:4]; new['monk'] = OI.crop((x, y, x + w, y + h))
# pack in rows
order = ['monk', 'bot', 'sala', 'entrance', 'chedi', 'bell', 'shop']; MAXW = 1300; pos = {}; cx = cy = rh = 0
for n in order:
    p = new[n]
    if cx and cx + p.width > MAXW: cx, cy, rh = 0, cy + rh + 2, 0
    pos[n] = [cx, cy, p.width, p.height]; cx += p.width + 2; rh = max(rh, p.height)
TW, TH = max(v[0] + v[2] for v in pos.values()), cy + rh
out = Image.new('RGBA', (TW, TH)); [out.paste(new[n], tuple(pos[n][:2])) for n in order]
for n in ('chedi', 'bell', 'shop'): pos[n + '2'] = pos[n]
out.save(os.path.join(A, 'temple.webp'), 'WEBP', quality=90, method=6)
json.dump({'w': TW, 'h': TH, 's': pos, 'monk': OJ['monk']}, open(os.path.join(A, 'temple.json'), 'w'), separators=(',', ':'))
print('temple', out.size, os.path.getsize(os.path.join(A, 'temple.webp')))
# the front seen from town
S, a, bg = sheet('watgate_hud.jpg'); g = cut(a, bg, 'watgate')
if g.width > 1200: g = g.resize((1200, round(g.height * 1200 / g.width)), Image.LANCZOS)
g.save(os.path.join(A, 'watgate.webp'), 'WEBP', quality=90, method=6); print('watgate', g.size)
