"""Three small pictures drawn here, dot by dot, into the last free cells of the icon sheet: 📤 share, 💾 save (also 📥), 📘 blue book. They were still the phone's own emoji.
    python3 tools/draw_icons3.py      (then bump icons ?v= in public/game.js and public/style.css)
"""
import json, os
from PIL import Image, ImageDraw
A = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public', 'assets'); N, D = 20, 3   # 20 x 20 dots of 3 px, like the others on the sheet
EDGE = (52, 24, 34, 255)

def edged(g):
    """one dark dot all the way round"""
    p = g.load(); out = g.copy(); q = out.load()
    for y in range(N):
        for x in range(N):
            if not p[x, y][3] and any(0 <= x + a < N and 0 <= y + b < N and p[x + a, y + b][3] for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): q[x, y] = EDGE
    return out

def new():
    g = Image.new('RGBA', (N, N)); d = ImageDraw.Draw(g); return g, lambda x0, y0, x1, y1, c: d.rectangle((x0, y0, x1, y1), fill=(*c, 255))

def share():
    g, r = new(); r(1, 13, 18, 18, (196, 122, 54)); r(1, 13, 18, 13, (240, 182, 100)); r(1, 17, 18, 18, (150, 84, 36)); r(4, 13, 15, 14, (86, 46, 26)); r(1, 11, 3, 13, (222, 152, 78)); r(16, 11, 18, 13, (222, 152, 78))
    r(8, 6, 11, 12, (214, 52, 44)); r(8, 6, 8, 12, (246, 112, 92))
    for i in range(5): r(9 - i, 1 + i, 10 + i, 1 + i, (226, 62, 50)); r(9 - i, 1 + i, 9 - i, 1 + i, (250, 130, 108))
    r(5, 6, 14, 6, (170, 34, 38)); r(8, 6, 11, 6, (214, 52, 44)); return g

def save():
    g, r = new(); r(1, 1, 18, 18, (58, 112, 200)); r(1, 1, 18, 1, (116, 172, 240)); r(1, 1, 1, 18, (116, 172, 240)); r(2, 18, 18, 18, (34, 70, 146)); r(18, 3, 18, 18, (34, 70, 146))
    for x, y in ((18, 1), (17, 1), (18, 2)): g.putpixel((x, y), (0, 0, 0, 0))
    r(5, 1, 14, 6, (206, 212, 224)); r(5, 6, 14, 6, (150, 158, 176)); r(10, 2, 12, 5, (62, 66, 84)); r(4, 10, 15, 18, (250, 244, 226)); r(4, 10, 15, 10, (222, 70, 60)); r(6, 13, 13, 13, (176, 164, 148)); r(6, 15, 11, 15, (176, 164, 148)); return g

def book():
    g, r = new(); r(3, 1, 16, 18, (52, 112, 208)); r(3, 1, 5, 18, (32, 72, 150)); r(6, 1, 16, 1, (112, 168, 242)); r(6, 1, 6, 15, (96, 152, 232)); r(5, 16, 16, 17, (250, 246, 232)); r(5, 17, 16, 17, (204, 196, 180)); r(3, 18, 16, 18, (32, 72, 150))
    r(9, 4, 14, 7, (246, 214, 110)); r(9, 7, 14, 7, (206, 160, 62)); return g

if __name__ == '__main__':
    JF, WF = (os.path.join(A, 'icons.' + e) for e in ('json', 'webp')); J = json.load(open(JF)); M, C, cols = J['map'], J['cell'], J['cols']; sh = Image.open(WF).convert('RGBA'); first = M.get('📤', max(M.values()) + 1)
    assert first + 2 < cols * J['rows']
    for i, (em, f) in enumerate((('📤', share), ('💾', save), ('📘', book))):
        im = edged(f()).resize((N * D, N * D), Image.NEAREST); n = first + i; x, y = n % cols * C, n // cols * C; sh.paste((0, 0, 0, 0), (x, y, x + C, y + C)); sh.paste(im, (x + 2, y + 2)); M[em] = n
    M['📥'] = M['💾']; sh.save(WF, 'WEBP', quality=92, method=6); json.dump(J, open(JF, 'w'), ensure_ascii=False, separators=(',', ':')); print('icons', first, first + 2, os.path.getsize(WF))
