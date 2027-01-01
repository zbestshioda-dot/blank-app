#!/usr/bin/env python3
"""Codex's icon sheets of 1 Jan (transparent, equal cells; prompts in docs/design/profile_icons_prompts.md + hud_emoji_prompts.md) -> the game's icon files.
    python3 tools/cut_icons.py            (then bump: ?v=d<n> of assets/hud, ?v= of ui/pi_*, PF_V in profcard.js, phapp2 in phone.js)
    python3 tools/cut_icons.py look FILE  (only a sheet: old | new)
A redrawn file keeps its old width and height, so nothing on the screen moves; new ones are 128 x 128.
"""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import own_icons
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(R, 'public/assets/')
pre = lambda p, s: [p + n for n in s.split()]
SHEETS = {   # sheet: (cells a side, files under public/assets/ in the order of the cells)
 'hud_a': (6, pre('hud/', 'coin gem energy rice heart exp bag phone work qbook home story tales news krathong bus taxi invite pet wardrobe money moon eye settings trash bug alien tap') + pre('ui/pi_', 'crown hoe can ride sofa sleep wing dots')),
 'prof_a': (4, pre('prof/i_', 'money like gang rename title frame scene aura dream album photo share persona findjob nojob')),
 'prof_b': (5, pre('prof/g_', 'pick ppe reel office merchant doctor police beggar monk cashier templeboy undertaker mechanic thug photographer detective courier chef bartender teacher rancher rider brahmin shaman workshop')),
 'prof_c': (4, pre('prof/c_', 'brahmin office police beggar monk cashier templeboy thug detective courier chef teacher rancher rider')),
 'book_a': (6, pre('lbi/', 'id fish pet outfit story stamp mix toy tome secret end') + ['emo/🔏'] + pre('lbi/', 'dz_belly dz_cold dz_tired dz_hungry dz_sleepless lantern') + pre('emo/', '👫 👪 🗳 ⚔ ⌨') + pre('gemshop/', 'p50 p100 p300 p1000 first starter') + pre('gacha/', 'ticket star') + ['ui/c_month'] + pre('emo/', '🍼 ⛓ 🍃 🌷')),   # emo/ = only an emoji
 'app_rider2': (1, ['phapp2/rider']), 'app_tour': (1, ['phapp2/tour']), 'app_lifework': (1, ['phapp2/lifework']), 'app_gacha': (1, ['phapp2/gacha'])}
EMO = {   # one emoji a cell: they go into the emoji sheet (tools/emoji_pics.py), not into files of their own
 'emo_a': '⭐ 👑 ⏰ ⏳ 📅 💤 🔊 🎵 ✅ ❌ ➕ ➖ ⬆ ♻ ℹ ❓ ⚠ 🚨 🗺 📞 🚫 📶 👤 👥 ❗ 🔥 🎉 💔 💧 ☁ ⛈ 🌈 📈 📉 🛡 🎯',
 'emo_b': '🪪 🧾 💳 💵 🏦 🏆 🥇 🥈 🥉 📋 🏠 🏡 🏪 🏥 🏢 🏙 🛕 💒 🚑 🚗 🚁 🚧 🚪 🩹 💊 🌳 🌊 🏝 🪜 🛗 ⛽ 🏗 🔨 💾 🎓 🧰',
 'emo_c': '🍗 🥕 🐟 🦈 🌱 🥬 🌾 🟫 🍜 🍛 🍱 🥡 🥤 🍳 🍽 🍞 🥐 🍰 🧁 🎂 🧺 🍺 🍾 🍸 🥛 🍋 🍊 🥚 🌿 💐 🪷 🍡 🍯 🧧 🌼 🎄',
 'emo_d': '🎣 📦 🛍 🏷 🪧 👕 🕶 🛋 🛏 🪔 🧸 🐾 🐶 🐱 🏋 🌹 🗡 🔴 🎰 🎡 🕹 🎲 🎤 🎈 🏮 🏎 🏀 🐔 🐷 🕯 💍 🪟 🪵 🖼 📮 🗄',
 'emo_e': '😁 😓 🤒 🤢 🤤 😞 😐 🚰 💪 👊 ✋ 👶 👻 ☂ 🧽 🌐 🕰 🚔 🪞 🧪 🎆 🚿 🧊 🏺 🛞 🎩 🚩 🎭 ⚽ 🎱 🍨 🍖 🛁 🍵 🎸 🍷',
 'emo_f': '👵 👴 🧓 🧒 👧 👩 🧔 🧕 👱 🧑‍💼 👩‍⚕ 🦹 🔱 🧿 🔐 🌟 📡 🔋 🔌 🔗 🏳 📒 🧢 🧣 🧴 🧼 🧻 🎧 🚚 🛺 🚦 🛟 📺 🦴 🎢 🏊'}
def emoji():   # emoji -> its new picture, of the sheets that have arrived
    out = {}
    for k, names in EMO.items():
        if os.path.exists(f'{R}/tools/sheets/{k}.png'): out.update({f[4:]: p for f, p in cells(k, (6, pre('emo/', names))).items()})
    out.update({f[4:]: p for f, p in cells('book_a').items() if f.startswith('emo/')}); return out
ALSO = {'ui/pi_heart': 'hud/heart', 'ui/pi_bag': 'hud/bag', 'ui/pi_phone': 'hud/phone', 'ui/pi_eye': 'hud/eye', 'ui/pi_bowl': 'prof/g_monk', 'hud/bowl': 'prof/g_monk', 'gemshop/gem': 'hud/gem', 'nlt/ic_gem_d': 'hud/gem', 'nlt/ic_phone_d': 'hud/phone'}
OWNER = {'nlt/ic_camera_d': 'camera', 'nlt/ic_chat_d': 'chat', 'nlt/ic_emoji_d': 'e0', 'nlt/ic_mega_d': 'horn'}   # the owner's 100 icons in the last dull places of the HUD   # the same thing in another place

def cells(name, spec=None):
    n, files = spec or SHEETS[name]; a = np.asarray(Image.open(f'{R}/tools/sheets/{name}.png').convert('RGBA')); z = a.shape[0] / n; out = {}
    lab, m = nd.label(a[..., 3] > 40, np.ones((3, 3))); idx = range(1, m + 1); cy, cx = np.array(nd.center_of_mass(a[..., 3] > 40, lab, idx)).T; size = nd.sum(a[..., 3] > 40, lab, idx)
    for i, f in enumerate(files):   # a piece belongs to the cell its middle is in
        keep = np.isin(lab, 1 + np.nonzero((cy // z == i // n) & (cx // z == i % n) & (size > 20))[0]); p = a.copy(); p[~keep] = 0; im = Image.fromarray(p); out[f] = im.crop(im.getbbox())
        if f == 'lbi/lantern': q = np.asarray(out[f]).copy(); r, g, b = (q[..., j].astype(int) for j in range(3)); q[(np.minimum(r, b) - g > 25) & (r > 110)] = 0; out[f] = Image.fromarray(q)   # the magenta ground left between glass and handle
    return out

def fit(p, w, h, pad=1):
    k = min((w - 2 * pad) / p.width, (h - 2 * pad) / p.height); q = p.convert('RGBa').resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS).convert('RGBA')
    o = Image.new('RGBA', (w, h)); o.paste(q, ((w - q.width) // 2, (h - q.height) // 2)); return o

def main():
    art = {}; [art.update({f: p for f, p in cells(s).items() if not f.startswith('emo/')}) for s in SHEETS]; art.update({k: art[v] for k, v in ALSO.items()}); new = {}; old = {}
    for f, p in art.items():
        o = Image.open(A + f + '.webp').convert('RGBA') if os.path.exists(A + f + '.webp') else None; old[f] = o; w, h = o.size if o else (128, 128); new[f] = fit(p, w, h, 0 if f.startswith('phapp2') else 1)
    q = Image.open(A + 'items2/hoe.webp').convert('RGBA')   # the hoe of the sheet reads as an axe: the farm's own one
    new['ui/pi_hoe'] = fit(q.crop(q.getbbox()), 120, 120)
    for f, n in OWNER.items(): old[f] = Image.open(A + f + '.webp').convert('RGBA'); new[f] = own_icons.fit(n, *old[f].size)
    if 'look' in sys.argv:
        L = list(new); s = Image.new('RGB', (12 * 150, -(-len(L) // 12) * 84), (251, 241, 220))
        for i, f in enumerate(L):
            for j, q in enumerate((old[f], new[f])):
                if q: q = q.copy(); q.thumbnail((68, 76)); s.paste(q, (i % 12 * 150 + 4 + j * 72, i // 12 * 84 + 4), q)
        return s.save(sys.argv[sys.argv.index('look') + 1])
    [os.makedirs(A + d, exist_ok=True) for d in ('prof', 'lbi')]
    for f, im in new.items(): im.save(A + f + '.webp', 'WEBP', quality=92, method=6)
    print(len(new), 'icons', sum(os.path.getsize(A + f + '.webp') for f in new) // 1024, 'KB')

if __name__ == '__main__': main()
