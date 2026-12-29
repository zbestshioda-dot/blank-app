# the preview pictures chat apps show for a friend's link (server/invite.js): public/og_pot.jpg, public/og_card.jpg. Run again after a new logo or pot, then bump ?v= in invite.js
from PIL import Image, ImageDraw, ImageFilter
import os
P = os.path.join(os.path.dirname(__file__), '..', 'public'); W, H = 1200, 630
op = lambda f: Image.open(os.path.join(P, f)).convert('RGBA')
fit = lambda im, w: im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def cover(im, y=.6):
    im = fit(im, W); t = round((im.height - H) * y); return im.crop((0, t, W, t + H))
def put(a, im, x, y, blur=12):
    s = Image.new('RGBA', a.size); s.paste((40, 18, 4, 150), (x, y + 10), im.getchannel('A')); a.alpha_composite(s.filter(ImageFilter.GaussianBlur(blur))); a.alpha_composite(im, (x, y))
logo = op('assets/login/logo.webp')
b = op('assets/social/pot_bg.webp'); a = cover(b.crop((70, 0, 1082, 531)), 0)   # the stalls only: the picture has a pot of its own further down
pot = fit(op('assets/bld/nbpot_3.webp'), 440); put(a, pot, 690, H - pot.height - 20); put(a, fit(logo, 560), 60, 140)
a.convert('RGB').save(os.path.join(P, 'og_pot.jpg'), quality=86, optimize=True)
a = Image.new('RGBA', (W, H), (150, 98, 56, 255)); d = ImageDraw.Draw(a)
for i in range(0, H, 90): d.rectangle((0, i, W, i + 87), fill=(171 + i % 4 * 4, 113 + i % 3 * 4, 66, 255))
f = fit(op('og.jpg'), 860); c = Image.new('RGBA', (f.width + 48, f.height + 48), (255, 250, 240, 255)); c.paste(f, (24, 24))
q = ImageDraw.Draw(c); sx = c.width - 152
q.rectangle((sx, 40, sx + 112, 176), fill=(255, 250, 240)); q.rectangle((sx + 9, 49, sx + 103, 167), fill=(217, 100, 28)); st = fit(pot, 74); c.alpha_composite(st, (sx + 19, 62))
c = c.rotate(-4, Image.BICUBIC, expand=True); put(a, c, (W - c.width) // 2, (H - c.height) // 2)
a.convert('RGB').save(os.path.join(P, 'og_card.jpg'), quality=86, optimize=True)
