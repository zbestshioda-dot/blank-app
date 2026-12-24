"""📔 The stamps of the town book (public/tour.js): 24 pictures the game already has, on two light sheets, + the book's tile on the phone.
    python3 tools/cut_tour.py      -> public/assets/tour.webp, tour_n.webp, phapp2/tour.webp   (then bump TB_V in public/tour.js)
6 columns x 4 rows in the order of ROWS in server/tour.js (row 1 = the first six keys). tour_n = the same 24 as a faint brown print, smaller: not tried yet.
"""
import json, os, subprocess
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); A = os.path.join(R, 'public/assets')
C, N, COLS = 176, 120, 6
DARK, PALE = np.array((150, 116, 72.)), np.array((236, 217, 180.))   # what is not tried yet: the page's own brown, light enough to be told apart at once

img = lambda n: Image.open(os.path.join(A, n + '.webp')).convert('RGBA')
bld = lambda n: img('bld/' + n)
town = lambda i: bld(SPR[i])       # a building as it stands in town now

def crop(im):
    b = im.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox(); return im.crop(b)

def ferris():
    J = json.load(open(os.path.join(A, 'rides.json')))['s']; sh = img('rides'); cut = lambda k: sh.crop((J[k][0], J[k][1], J[k][0] + J[k][2], J[k][1] + J[k][3]))
    st, wh, g = cut('fer_stand'), cut('fer_wheel'), cut('fer_gondola'); k = st.width / 7.7; W = Image.new('RGBA', (st.width, round(st.height + 3.5 * k)))   # the same measures as public/amusement.js (RG.fer)
    y = W.height - st.height; hx, hy = st.width // 2, y + round(st.height * .146); W.alpha_composite(st, (0, y)); d = round(7 * k); W.alpha_composite(wh.resize((d, d), Image.LANCZOS), (hx - d // 2, max(0, hy - d // 2)))
    gw = round(1.45 * k); g = g.resize((gw, round(g.height * gw / g.width)), Image.LANCZOS)
    for i in range(8):
        t = i * np.pi / 4 + .39; W.alpha_composite(g, (int(np.clip(hx + 3.35 * k * np.cos(t) - gw / 2, 0, W.width - gw)), int(np.clip(hy + 3.35 * k * np.sin(t) - g.height * .2, 0, W.height - g.height))))
    return W

def bus():   # the ghost bus: only what is solid, the mist round it keeps no pattern
    im = img('bus99_ghost'); a = np.asarray(im).copy(); a[..., 3] = np.where(a[..., 3] < 170, 0, 255); return Image.fromarray(a)

# (things rather than buildings where the buildings look alike when small)
def pair(l, r):   # two people of the town, side by side
    p, q = crop(img('folk/' + l)), crop(img('folk/' + r)); W = Image.new('RGBA', (330, 270)); W.alpha_composite(q, (330 - q.width, 270 - q.height)); W.alpha_composite(p, (0, 270 - p.height)); return W

def stage():   # the karaoke stage with its microphone
    st, mic = crop(bld('br_stage')), crop(bld('br_mic')); k = 210 / mic.height; mic = mic.resize((round(mic.width * k), 210), Image.LANCZOS); W = Image.new('RGBA', (st.width, st.height + 175)); W.alpha_composite(st, (0, 175)); W.alpha_composite(mic, ((st.width - mic.width) // 2, 10)); return W

SPR = json.loads(subprocess.check_output(['node', '-p', "JSON.stringify(Object.fromEntries(require('./server/data').BUILDINGS.map(b => [b.id, b.sprite])))"], cwd=R))

def gang():   # its flags carry the gang's colour (magenta in the sheet): red here
    a = np.asarray(img('gang_hq').crop((0, 0, 348, 338))).copy(); m = (a[..., 0] > 120) & (a[..., 2] > 120) & (a[..., 1] < a[..., 0] * .6); v = a[..., 0].astype(float)
    a[m] = np.stack([v * .84, v * .2, v * .2, a[..., 3]], -1).astype(np.uint8)[m]; return Image.fromarray(a)

PIC = {
    'fish': lambda: img('fish/goldfish'), 'job': lambda: town('office'), 'market': lambda: bld('b_market2'), 'lotto': lambda: img('lotto_seller').crop((96, 0, 192, 112)),
    'home': lambda: bld(json.loads(subprocess.check_output(['node', '-p', "JSON.stringify(require('./server/data').HOME_LV[4].spr)"], cwd=R))), 'veg': lambda: img('crops').crop((192, 8 * 112, 288, 9 * 112)),
    'cook': lambda: bld('f_stove_pot'), 'pet': lambda: img('hud/pet'), 'ride': ferris, 'claw': lambda: town('clawbooth'), 'arcade': lambda: bld('ad_dance'), 'sing': stage,
    'pray': lambda: (lambda J: img('temple').crop((J[0], J[1], J[0] + J[2], J[1] + J[3])))(json.load(open(os.path.join(A, 'temple.json')))['s']['bot']), 'tarot': lambda: town('fortune'), 'cave': lambda: bld('o_cave'), 'haunt': lambda: bld('hh_house'),
    'gift': lambda: pair('somjai_h', 'tonkla_h'), 'friend': lambda: img('hud/invite'), 'story': bus, 'gang': gang,
    'uni': lambda: town('school'), 'gym': lambda: bld('x_treadmill'), 'dress': lambda: bld('x_mannequin2'), 'car': lambda: img('vshop/sedan'),
}
keys = json.loads(subprocess.check_output(['node', '-p', "JSON.stringify(require('./server/tour').KEYS)"], cwd=R)); assert set(keys) == set(PIC), set(keys) ^ set(PIC)
rows = -(-len(keys) // COLS); sh = Image.new('RGBA', (COLS * C, rows * C)); pale = Image.new('RGBA', (COLS * N, rows * N))
def put(on, p, i, c, m):   # they all stand on the same line
    s = min((c - m * 2) / p.width, (c - m * 2) / p.height); p = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS if s < 1 or s % 1 else Image.NEAREST)
    on.alpha_composite(p, (i % COLS * c + (c - p.width) // 2, i // COLS * c + c - m - p.height)); return p
art = {k: crop(PIC[k]()) for k in keys}
for i, k in enumerate(keys):
    put(sh, art[k], i, C, 5); a = np.asarray(art[k]).copy(); g = np.clip((a[..., :3] @ (.3, .59, .11) - 20) / 200, 0, 1)[..., None]; a[..., :3] = (DARK + (PALE - DARK) * g ** .8).astype(np.uint8); a[..., 3] = (a[..., 3] * .72).astype(np.uint8); put(pale, Image.fromarray(a), i, N, 4)
def save(im, n, q=88): f = os.path.join(A, n + '.webp'); im.save(f, 'WEBP', quality=q, method=6); print(n, im.size, os.path.getsize(f))
save(sh, 'tour'); save(pale, 'tour_n', 80)

# the phone's tile, drawn like its neighbours: a dark rim, a glossy colour, the big wheel on a stamp with its postmark
K = 8; S = 128 * K; t = Image.new('RGBA', (S, S)); d = ImageDraw.Draw(t); d.rounded_rectangle((0, 0, S - 1, S - 1), 27 * K, (32, 18, 14, 255)); m = Image.new('L', (S, S)); ImageDraw.Draw(m).rounded_rectangle((4 * K, 4 * K, S - 4 * K, S - 4 * K), 23 * K, fill=255)
g = np.linspace(0, 1, S)[:, None, None]; bg = np.broadcast_to(np.array((108, 214, 196.)) * (1 - g) + np.array((22, 128, 122.)) * g, (S, S, 3)); t.paste(Image.fromarray(bg.astype(np.uint8)).convert('RGBA'), (0, 0), m)
gl = Image.new('RGBA', (S, S)); ImageDraw.Draw(gl).rounded_rectangle((8 * K, 7 * K, S - 8 * K, 40 * K), 18 * K, fill=(255, 255, 255, 70)); t.alpha_composite(gl)
st = Image.new('RGBA', (S, S)); e = ImageDraw.Draw(st); x0, y0, x1, y1, n = 27 * K, 20 * K, 101 * K, 108 * K, 4 * K
e.rectangle((x0, y0, x1, y1), fill=(255, 250, 236, 255))
for x in np.linspace(x0, x1, 9): e.ellipse((x - n * .8, y0 - n * .8, x + n * .8, y0 + n * .8), fill=(0, 0, 0, 0)); e.ellipse((x - n * .8, y1 - n * .8, x + n * .8, y1 + n * .8), fill=(0, 0, 0, 0))
for y in np.linspace(y0, y1, 11): e.ellipse((x0 - n * .8, y - n * .8, x0 + n * .8, y + n * .8), fill=(0, 0, 0, 0)); e.ellipse((x1 - n * .8, y - n * .8, x1 + n * .8, y + n * .8), fill=(0, 0, 0, 0))
e.rectangle((x0 + 7 * K, y0 + 7 * K, x1 - 7 * K, y1 - 7 * K), fill=(150, 214, 240, 255)); e.rectangle((x0 + 7 * K, y1 - 20 * K, x1 - 7 * K, y1 - 7 * K), fill=(126, 190, 92, 255))
w = art['ride']; k = 72 * K / w.height; w = w.resize((round(w.width * k), 72 * K), Image.LANCZOS); st.alpha_composite(w, ((S - w.width) // 2, y1 - 10 * K - w.height)); st = st.rotate(7, Image.BICUBIC)
sil = Image.new('RGBA', (S, S), (32, 18, 14, 255)); al = np.asarray(st.getchannel('A')) > 128; rim = Image.fromarray((ndimage.binary_dilation(al[::4, ::4], iterations=6) * 255).astype(np.uint8)).resize((S, S)); t.paste(sil, (0, 0), rim); t.alpha_composite(st)
pm = Image.new('RGBA', (S, S)); e = ImageDraw.Draw(pm); c = (91 * K, 38 * K)
for r0, q in ((20, 4), (13, 2.4)): e.ellipse((c[0] - r0 * K, c[1] - r0 * K, c[0] + r0 * K, c[1] + r0 * K), outline=(206, 44, 36, 255), width=round(q * K))
e.line([(c[0] - 6 * K, c[1]), (c[0] - 1 * K, c[1] + 5 * K), (c[0] + 7 * K, c[1] - 5 * K)], fill=(206, 44, 36, 255), width=4 * K, joint='curve'); t.alpha_composite(pm)
save(t.resize((128, 128), Image.LANCZOS), 'phapp2/tour', 92)
