# 🗺️ re-draw the big map / minimap pictures (public/assets/maps/<id>.webp) from the game's own data + the current art,
# so they show the new buildings, trees and props. Run: python3 tools/render_maps.py  (then bump ?v= in public/jobstaff.js mapArt)
import json, os, subprocess, sys
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(R, 'public', 'assets')
d = json.loads(subprocess.check_output(['node', os.path.join(R, 'tools', 'render_maps.js')]))
J = json.load(open(os.path.join(A, 'atlas.json'))); SP, TILE = J['sprites'], J['tile']
AT = Image.open(os.path.join(A, 'atlas.webp')).convert('RGBA')
TJ = json.load(open(os.path.join(A, 'atlas_tex.json'))); TI = Image.open(os.path.join(A, 'atlas_tex.webp')).convert('RGBA')
BJ = json.load(open(os.path.join(A, 'benches.json')))['s']; BI = Image.open(os.path.join(A, 'benches.webp')).convert('RGBA')
RJ = json.load(open(os.path.join(A, 'rides.json')))['s']; RI = Image.open(os.path.join(A, 'rides.webp')).convert('RGBA')
FJ = json.load(open(os.path.join(A, 'football.json')))['sprites']; FI = Image.open(os.path.join(A, 'football.webp')).convert('RGBA')
WJ = json.load(open(os.path.join(A, 'temple.json')))['s']; WI = Image.open(os.path.join(A, 'temple.webp')).convert('RGBA')
WAT_SPR = {'bot': (10.4, .15), 'chedi': (5.6, .3), 'sala': (5.8, .25), 'shop': (5.6, .3), 'bell': (3.3, .3)}
PITCH = Image.open(os.path.join(A, 'pitch.webp')).convert('RGBA')
T, dirt = d['tiles'], set()
for i in range(0, len(d['dirt']), 2): dirt.add((d['dirt'][i], d['dirt'][i + 1]))
def crop(name):
    if name in BJ: x, y, w, h = BJ[name][:4]; return BI.crop((x, y, x + w, y + h))
    if name[:2] in ('g_', 'tx') and name in TJ['sprites']: x, y, w, h = TJ['sprites'][name][:4]; return TI.crop((x + 1, y + 1, x + w - 1, y + h - 1))   # the ground of every screen (the big atlas still holds the old one)
    if name.startswith(('hu_', 'rb_', 'h_cottage', 'h_gable')) or name in ('d_slide', 'd_seesaw', 'd_springer', 'd_swing', 'd_volley', 'd_longtail', 'd_ferry0', 's_sail', 's_boat', 's_raft', 'd_swan', 'tx_cart', 'wheelbarrow', 'd_clock', 'postbox', 'd_dome', 'b_market', 'o_tunnel', 'tx_way', 'tx_arch', 'd_guard', 'd_lighthouse', 'd_windpump', 'hy_tent', 'kiosk', 'o_phonebooth', 'o_wedarch', 'v_gate', 'v_booth', 'rf_gate', 'o_cave', 'o_fountain', 'o_noticeboard') or SP[name][:2] == SP['hh_house'][:2]: return Image.open(os.path.join(A, 'bld', name + '.webp')).convert('RGBA').resize(SP[name][2:4], Image.LANCZOS)   # has no picture in the atlas (tools/cut_season.py)
    if name in SP: x, y, w, h = SP[name][:4]; return AT.crop((x, y, x + w, y + h))
    if name in TJ['sprites']: x, y, w, h = TJ['sprites'][name][:4]; return TI.crop((x, y, x + w, y + h))
    return None
TEXC = {}
def tex(name, k):   # one texture, scaled so it spans 2 tiles
    key = (name, k)
    if key not in TEXC:
        c = crop(name); TEXC[key] = c.convert('RGB').resize((2 * k, 2 * k), Image.LANCZOS) if c else None
    return TEXC[key]
GROUND = {'.': 'g_grass', 'g': 'g_grass', 'o': 'g_grass', 'T': 'g_grass', 'B': 'g_grass', 'f': 'g_grass', ',': 'g_sidewalk', '=': 'g_asphalt', 'k': 'g_terracotta',
          'c': 'g_cobble', 'm': 'g_dirt', 's': 'g_sand', 'w': 'g_water', 'p': 'g_planks'}
TOX = {'.': 'tx_g1', 'm': 'tx_g2', 'c': 'tx_g2', 'w': 'tx_g1'}
U = d['und']   # the real ground under posts, trees and buildings (server/townplan.js, villageplan.js, templeplan.js, toxicplan.js)
def ground(tx, ty):   # like groundCh in public/groundbake.js
    ch = T[ty][tx]
    if ch in 'ogBT.' and ty < len(U) and tx < len(U[ty]) and U[ty][tx] != ' ': return U[ty][tx]
    if ch not in 'oBT': return ch
    at = lambda x, y: T[y][x] if 0 <= y < len(T) and 0 <= x < len(T[y]) else '.'
    n = [at(tx - 1, ty), at(tx + 1, ty), at(tx, ty + 1), at(tx, ty - 1)]
    for c in ',kcp':
        if n[0] == c == n[1] or n[2] == c == n[3]: return c
    if ch == 'o':
        soft = [c for c in n if c in 'ms.f']
        if soft: return max(soft, key=soft.count)
        for c in ',kcp':
            if c in n: return c
    return '.'
for a in d['areas']:
    if len(sys.argv) > 1 and a['id'] not in sys.argv[1:]: continue   # python3 tools/render_maps.py temple = only that one
    f = os.path.join(A, 'maps', a['id'] + '.webp'); old = Image.open(f); k = round(old.width / a['w'])
    img = Image.new('RGB', (a['w'] * k, a['h'] * k), (90, 140, 70))
    for ty in range(a['y'], a['y'] + a['h']):
        for tx in range(a['x'], a['x'] + a['w']):
            ch = ground(tx, ty); name = TOX.get(ch, 'tx_g1') if a['id'] == 'toxic' else ('g_dirt' if (tx, ty) in dirt and ch == 'c' else GROUND.get(ch, 'g_grass'))
            t = tex(name, k) or tex('g_grass', k); ox, oy = (tx % 2) * k, (ty % 2) * k
            img.paste(t.crop((ox, oy, ox + k, oy + k)), ((tx - a['x']) * k, (ty - a['y']) * k))
    if a['id'] != 'toxic':   # 🌊 water as the game paints it: light by the shore, deep blue in the middle
        import numpy as np
        W0 = np.array([[ground(a['x'] + x, a['y'] + y) == 'w' for x in range(a['w'])] for y in range(a['h'])]); m, dep = W0.copy(), np.zeros(W0.shape)
        for _ in range(4): e = np.pad(m, 1, mode='edge'); m = e[1:-1, 1:-1] & e[2:, 1:-1] & e[:-2, 1:-1] & e[1:-1, 2:] & e[1:-1, :-2]; dep += m
        c = np.array([104, 186, 226]) + (np.array([58, 122, 184]) - np.array([104, 186, 226])) * (dep / 4)[..., None]
        sz = (a['w'] * k, a['h'] * k); img.paste(Image.fromarray(c.astype(np.uint8)).resize(sz, Image.BICUBIC), (0, 0), Image.fromarray((W0 * 255).astype(np.uint8)).resize(sz, Image.NEAREST))
    img = img.convert('RGBA'); ents = []
    inside = lambda x, y: a['x'] <= x < a['x'] + a['w'] and a['y'] <= y < a['y'] + a['h']
    for tr in d['trees']:
        if inside(tr[0], tr[1]): ents.append((tr[1] + .95, tr[2], tr[0] + .5, tr[1] + 1.05, 1))
    for p in d['props']:
        if inside(p['x'], p['y'] - .01): ents.append((p['y'] - (100 if p['z'] else 0), p['s'], p['x'], p['y'], p['sc']))
    for b in d['bld']:
        if inside(b['x'] + b['w'] / 2, b['y'] + b['h'] - .5): ents.append((b['y'] + b['h'], b['s'], b['x'] + b['w'] / 2, b['y'] + b['h'] + .02, b['sc']))
    # the football pitch + the painted rides (the game draws these in code, not from the tile map)
    P = d['pitch']
    if inside(P['x'], P['y']):
        W, H = P['w'] / .955, P['h'] / .9408
        img.alpha_composite(PITCH.resize((round(W * k), round(H * k)), Image.LANCZOS), (round((P['x'] - .0225 * W - a['x']) * k), round((P['y'] - .0296 * H - a['y']) * k)))
    def rpiece(n, wT):
        J, I = (WJ, WI) if n.startswith('W:') else (FJ, FI) if n.startswith('F:') else (RJ, RI); n = n[2:] if n[1:2] == ':' else n
        x, y, w, h = J[n][:4]; return I.crop((x, y, x + w, y + h)), wT * h / w
    for s0 in d['wat']:
        if s0['k'] in WAT_SPR and inside(s0['cx'], s0['cy']):
            wT, dy = WAT_SPR[s0['k']]; n = s0['k'] + '2' if s0['k'] + '2' in WJ else s0['k']; b = s0['cy'] + s0['h'] / 2 + dy
            ents.append((b, ('R', 'W:' + n, wT, .5, 1), s0['cx'], b, 1))
    RW = {'carousel': ('car_base', 6.6), 'coaster': ('coaster', 11), 'pool': ('pool', 11), 'bumper': ('bumper', 10)}
    for r in d['rides']:
        if not inside(r['cx'], r['cy']): continue
        b = r['cy'] + r['h'] / 2
        if r['k'] == 'ferris':
            ents.append((b, ('R', 'fer_stand', 7.7, .5, 1), r['cx'], b, 1))
            ents.append((b + .001, ('R', 'fer_wheel', 7, .5, .5), r['cx'], None, 1))
        elif r['k'] in RW:
            n, wT = RW[r['k']]; ents.append((b - (100 if n in ('pool', 'bumper') else 0), ('R', n, wT, .5, 1), r['cx'], b, 1))   # (the pool and the arena lie flat)
            if r['k'] == 'carousel': ents.append((b + .001, ('R', 'car_roof', 7.2, .5, .93), r['cx'], b - rpiece('car_base', 6.6)[1] + .8, 1))
    for n, x, y in d['fb']:
        if inside(x, y): ents.append((y, ('R', 'F:' + n, FJ[n][4], .5, 1), x, y, 1))
    if inside(P['x'], P['y']):   # the goals: drawFb in public/football.js
        g = rpiece('F:goal', 1)[0]; q = k / TILE; g = g.resize((round(g.width * q), round(g.height * q)), Image.LANCZOS); y = P['y'] + P['h'] / 2 + 1.55
        ents.append((y, ('IMG', g), P['x'] - g.width / k + 4.5 / TILE, y, 1)); ents.append((y, ('IMG', g.transpose(Image.FLIP_LEFT_RIGHT)), P['x'] + P['w'] - 4.5 / TILE, y, 1))
    F = d.get('facade')
    if F and inside(F['x0'] + 1, F['by'] - 1):
        G = Image.open(os.path.join(A, 'watgate.webp')).convert('RGBA'); w = round(F['w'] * k); h = round(w * G.height / G.width)
        ents.append((F['by'], ('IMG', G.resize((w, h), Image.LANCZOS)), F['x0'], F['by'], 1))
    A2 = d['arch']
    if inside(A2['x'], A2['y']): ents.append((A2['y'] + .8, ('R', 'park_gate', 7.2, .5, 1), A2['x'], A2['y'] + .8, 1))
    for _, s, cx, by, sc in sorted(ents, key=lambda e: e[0]):
        if isinstance(s, tuple) and s[0] == 'IMG':
            img.alpha_composite(s[1], (round((cx - a['x']) * k), round((by - a['y']) * k) - s[1].height)); continue
        if isinstance(s, tuple):
            _, n, wT, ax, ay = s; c, hT = rpiece(n, wT)
            if by is None:   # ferris wheel: hub over the stand
                sb = [e for e in ents if isinstance(e[1], tuple) and e[1][1] == 'fer_stand' and abs(e[2] - cx) < .01][0]
                st_h = rpiece('fer_stand', 7.7)[1]; by = sb[3] - st_h * (1 - .146)
            w, h = round(wT * k), round(hT * k)
            img.alpha_composite(c.resize((w, h), Image.LANCZOS), (round((cx - a['x']) * k - w * ax), round((by - a['y']) * k - h * ay)))
            continue
        c = crop(s)
        if not c: continue
        w, h = max(1, round(c.width / TILE * k * sc)), max(1, round(c.height / TILE * k * sc))
        img.alpha_composite(c.resize((w, h), Image.LANCZOS), (round((cx - a['x']) * k - w / 2), round((by - a['y']) * k - h)))
    img.convert('RGB').save(f, 'WEBP', quality=88, method=6); print(a['id'], img.size, os.path.getsize(f))
