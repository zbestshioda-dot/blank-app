#!/usr/bin/env python3
"""Reference boards for Codex's redraw of every pet, the town's own animals and the profile frames (docs/design/pets_frames_prompts.md), made from the pictures of the game.
    python3 tools/ref_art.py        -> tools/sheets/ref_new/{pets_01..,fish_01..,animals,hens,frames_1..5}.png (not in git) + prints which pet stands where
Pets: 8 x 6 cells, four pets a board (A top left, B top right, C bottom left, D bottom right), each 4 steps x front / back / side (facing right). Background = the key colour to draw on."""
import json, os
from PIL import Image
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = R + '/public/assets/'; OUT = R + '/tools/sheets/ref_new/'; Z = 128
KEYS = {'magenta': (255, 0, 255), 'cyan': (0, 255, 255), 'green': (0, 255, 0)}
FRAMES = [('magenta', range(9)), ('cyan', [9, 10, 11, 12, 16, 17, 18, 19, 20]), ('cyan', [21, 22, 24, 26, 29, 30, 33, 34, 36]), ('magenta', [13, 14, 15, 23, 25, 27, 28, 31, 35]), ('green', [32])]   # a sheet: key, frame numbers of D.FRAMES
ANIMALS = 'cow0 cow1 cow2 cow3 cow_eat pig0 pig1 pig2 pig3 pig4 pig_sleep chicken0 chicken1 chicken2 chicken3 chicken4 chicken_peck'.split()
ON = {k: c for c, t in dict(cyan='poodle rabbit piglet sphynx flamingo axolotl sakurabun galaxypanda starpanda nebulapanda moonpanda spacecat golem shadowcat cyberfox kratong panda reindeer dragoncat calico blackcat dalmatian babyele parrotpig',
  green='unicorn starunicorn rainbowunicorn candycorn crystalfox featherfox holopeng opalpeng').items() for k in t.split()}   # pink or violet ones on cyan, those with both pink and light blue on green, all others on magenta
def pets():   # -> [(key, [four pets])], in the order of the game
    P = json.load(open(A + 'pets.json'))['pets']; S = Image.open(A + 'pets.webp').convert('RGBA'); row = {k: S.crop((0, v['row'] * 64, 768, v['row'] * 64 + 64)) for k, v in P.items()}; by = {}
    for k in P: by.setdefault(ON.get(k, 'magenta'), []).append(k)
    return row, [(c, by[c][i:i + 4]) for c in KEYS if c in by for i in range(0, len(by[c]), 4)]
def main():
    os.makedirs(OUT, exist_ok=True); row, L = pets()
    for n, (c, ids) in enumerate(L, 1):
        o = Image.new('RGBA', (8 * Z, 6 * Z), KEYS[c] + (255,))
        for i, k in enumerate(ids):
            for f in range(12): o.alpha_composite(row[k].crop((f * 64, 0, f * 64 + 64, 64)).resize((Z, Z), 0), ((i % 2 * 4 + f % 4) * Z, (i // 2 * 3 + f // 4) * Z))
        o.convert('RGB').save(f'{OUT}pets_{n:02}.png'); print(f'| {n:02} | {c} |', ' | '.join(ids + ['-'] * (4 - len(ids))), '|')
    o = Image.new('RGBA', (5 * 240, 4 * 180), KEYS['cyan'] + (255,))
    for i, k in enumerate(ANIMALS): im = Image.open(f'{A}bld/an_{k}.webp').convert('RGBA'); im = im.resize((im.width * 2, im.height * 2), 0); i = 11 if k == 'chicken_peck' else i + (i > 10) * 4; o.alpha_composite(im, (i % 5 * 240 + (240 - im.width) // 2, i // 5 * 180 + 165 - im.height))
    o.convert('RGB').save(OUT + 'animals.png')
    for n, (c, ids) in enumerate(json.load(open(R + '/tools/ref_fish.json')), 1):   # 25 a sheet; the list is fixed, the cutting needs the same one
        o = Image.new('RGBA', (5 * 240, 5 * 240), KEYS[c] + (255,))
        for i, k in enumerate(ids): im = Image.open(f'{A}items2/{k}.webp').convert('RGBA').resize((192, 192), 0); o.alpha_composite(im, (i % 5 * 240 + 24, i // 5 * 240 + 24))
        o.convert('RGB').save(f'{OUT}fish_{n:02}.png')
    im = Image.open(A + 'hens.webp').convert('RGBA'); o = Image.new('RGBA', im.size, KEYS['cyan'] + (255,)); o.alpha_composite(im); o.resize((im.width * 2, im.height * 2), 0).convert('RGB').save(OUT + 'hens.png')
    S = Image.open(A + 'frames.webp').convert('RGBA')
    for n, (c, ids) in enumerate(FRAMES, 1):
        w = 3 if len(ids) > 1 else 1; o = Image.new('RGBA', (w * 384, w * 384), KEYS[c] + (255,))
        for i, f in enumerate(ids): o.alpha_composite(S.crop((f % 6 * 192, f // 6 * 192, f % 6 * 192 + 192, f // 6 * 192 + 192)).resize((384, 384), 0), (i % w * 384, i // w * 384))
        o.convert('RGB').save(f'{OUT}frames_{n}.png')
if __name__ == '__main__': main()
