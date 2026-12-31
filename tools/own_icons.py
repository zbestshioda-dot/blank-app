#!/usr/bin/env python3
"""🖼️ The owner's 100 drawn icons (31 Dec, tools/sheets/own_icons_{a,b}.webp on magenta: 6 x 6 and 8 x 8) take the place of the older pictures.
   python3 tools/own_icons.py   writes them over the files of PUT + emotes, haunt_items, season/icons; then run tools/emoji_pics.py (own:<name> and OWN there) and bump the ?v= of what changed.
   cell(name) = one icon cut out, full size."""
import functools, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = R + '/public/assets/'
NA = 'durian fert plant trowel sd_chili sd_corn sd_durian sd_rice claw ticket tarot cave haunted cart paper rename shake bike extinguisher chatlove ricesack mappin chat mail naga chest nightstall ricefield lock stew scissors hook skullblood virus shoe pulse'.split()
NB = 'biohazard zombie vaccine medkit hazmat brain skull run key0 key1 key2 incense thread water photo yant e0 e1 e2 e3 e4 e5 e6 e7 e8 e9 e10 e11 e12 e13 e14 e15 e16 e17 e18 e19 e20 e21 e22 e23 sun rain leaves snow bus99 crest grab walk bell scroll book invite stall hall cycle horn night gift chair sunset camera film angel fishstall'.split()
@functools.lru_cache(None)
def sheet(k):   # magenta goes everywhere (finger holes, wheels), not only from the edges; purple in the drawings is darker or paler and stays
    a = np.asarray(Image.open(f'{R}/tools/sheets/own_icons_{k}.webp').convert('RGB')).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    bg = (g < 95) & (r > 175) & (b > 175) & (abs(r - b) < 60); rim = nd.binary_dilation(bg, iterations=3) & ~bg; pink = rim & (np.minimum(r, b) - g > 45) & (abs(r - b) < 90)
    ok = ~bg & ~pink; i = nd.distance_transform_edt(~ok, return_distances=False, return_indices=True); c = a[i[0], i[1]]   # the rim that took the ground's colour gets the colour beside it
    al = np.where(bg, 0, 255); return np.dstack([c, al]).astype(np.uint8)
def cell(name):
    k, N, n = ('a', NA, 6) if name in NA else ('b', NB, 8); i = N.index(name); s = sheet(k); al = s[..., 3] > 0; z = s.shape[0] / n
    lab, m = _lab(k); cy, cx = np.array(nd.center_of_mass(al, lab, range(1, m + 1))).T; keep = np.isin(lab, 1 + np.nonzero((cy // z == i // n) & (cx // z == i % n) & (nd.sum(al, lab, range(1, m + 1)) > 12))[0])
    o = s.copy(); o[~keep] = 0; im = Image.fromarray(o, 'RGBA'); return im.crop(im.getbbox())
@functools.lru_cache(None)
def _lab(k): return nd.label(sheet(k)[..., 3] > 0, np.ones((3, 3)))
def fit(name, w, h=None, pad=2):
    h = h or w; p = cell(name); k = min((w - 2 * pad) / p.width, (h - 2 * pad) / p.height); q = p.convert('RGBa').resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS).convert('RGBA')
    o = Image.new('RGBA', (w, h)); o.paste(q, ((w - q.width) // 2, (h - q.height) // 2)); return o
PUT = {   # file under public/assets/ : icon (an old file keeps its size, a new one is 128)
 'hud/chat': 'chat', 'hud/mail': 'mail', 'hud/gift': 'gift', 'hud/hand': 'e20', 'hud/welcome': 'e19', 'hud/scroll': 'scroll', 'hud/where': 'mappin', 'hud/rest': 'e12', 'hud/smile': 'e0', 'hud/laugh': 'e1', 'hud/run': 'shoe',
 'hud/book': 'book', 'hud/sun': 'sun', 'hud/rain': 'rain', 'hud/update': 'cycle', 'hud/voice': 'horn', 'hud/shake': 'shake', 'hud/walk': 'walk', 'hud/health': 'pulse',
 'phapp/ads': 'film', 'phapp/bus99': 'bus99', 'phapp/god': 'angel', 'phapp/quest': 'scroll', 'phapp/stall': 'stall', 'phapp/lifebook': 'book', 'phapp/mail': 'mail',
 'nlt/act/barber': 'scissors', 'nlt/act/cart': 'cart', 'nlt/act/chest': 'chest', 'nlt/act/gift': 'gift', 'nlt/act/grab': 'grab', 'nlt/act/horn': 'horn', 'nlt/act/pray': 'e19', 'nlt/act/run': 'shoe', 'nlt/act/scroll': 'scroll',
 'nlt/act/ticket': 'ticket', 'nlt/act/walk': 'walk', 'nlt/act/bell': 'bell', 'nlt/act/hall': 'hall', 'nlt/act/pot': 'stew', 'nlt/act/fishshop': 'fishstall', 'nlt/act/map': 'mappin',
 'nlt/act/key': 'key0', 'nlt/act/cave': 'cave', 'nlt/act/tarot': 'tarot', 'nlt/act/claw': 'claw', 'nlt/act/haunted': 'haunted',
 'ui/pi_walk': 'walk', 'ui/pi_run': 'shoe', 'ui/pi_mail': 'mail', 'ui/pi_fling': 'grab', 'ui/pi_smile': 'e0', 'ui/pi_camera': 'camera', 'ui/pi_pot': 'stew', 'ui/c_rename': 'rename',
 'farmtool/fertilizer': 'fert', 'it/medkit': 'medkit', 'items2/fertilizer': 'fert', 'items2/medkit': 'medkit', 'items2/durian': 'durian', 'items2/sd_rice': 'sd_rice', 'items2/sd_corn': 'sd_corn', 'items2/sd_chili': 'sd_chili', 'items2/sd_durian': 'sd_durian' }
def packets():   # 🌱 every other seed: the same packet with its own crop on it
    p = cell('sd_corn'); a = np.asarray(p).copy(); h, w = a.shape[:2]; y0, y1, x0, x1 = round(h * .24), round(h * .9), round(w * .2), round(w * .9)
    paper = a[round(h * .3), round(w * .26)].copy(); 
    for y in range(y0, y1): a[y, round(w * (.2 - .11 * (y - y0) / (y1 - y0))):x1] = paper   # its left side slants
    x0 = round(w * .15); blank = Image.fromarray(a, 'RGBA')
    for f in sorted(os.listdir(A + 'items2')):
        if not f.startswith('sd_') or f[:-5] in NA: continue
        c = Image.open(A + 'items2/' + f[3:]).convert('RGBA'); c = c.crop(c.getbbox()); k = min((x1 - x0) * .92 / c.width, (y1 - y0) * .92 / c.height); c = c.resize((round(c.width * k), round(c.height * k)), Image.NEAREST)
        o = blank.copy(); o.alpha_composite(c, ((x0 + x1 - c.width) // 2, (y0 + y1 - c.height) // 2)); s = Image.open(A + 'items2/' + f).size; k = min((s[0] - 4) / o.width, (s[1] - 4) / o.height)
        o = o.convert('RGBa').resize((round(o.width * k), round(o.height * k)), Image.LANCZOS).convert('RGBA'); q = Image.new('RGBA', s); q.paste(o, ((s[0] - o.width) // 2, (s[1] - o.height) // 2)); q.save(A + 'items2/' + f, 'WEBP', quality=92, method=6)
def main():
    for f, n in PUT.items():
        p = f'{A}{f}.webp'; w, h = Image.open(p).size if os.path.exists(p) else (128, 128); fit(n, w, h).save(p, 'WEBP', quality=92, method=6)
    o = Image.new('RGBA', (576, 384)); [o.paste(fit(f'e{i}', 96), (i % 6 * 96, i // 6 * 96)) for i in range(24)]; o.save(A + 'emotes.webp', quality=92, method=6)   # the order of EMO_KEYS
    o = Image.open(A + 'haunt_items.webp').convert('RGBA'); [o.paste(fit(n, 64, pad=1), (i * 64, 0)) for i, n in enumerate(('key0', 'key1', 'key2', 'incense', 'thread', 'water', 'photo', None, 'yant')) if n]; o.save(A + 'haunt_items.webp', lossless=True)   # 7 = the candle, as it was
    o = Image.new('RGBA', (384, 96)); [o.paste(fit(n, 96), (i * 96, 0)) for i, n in enumerate(('sun', 'rain', 'leaves', 'snow'))]; o.save(A + 'season/icons.webp', quality=92, method=6)
if __name__ == '__main__': main(); packets()
