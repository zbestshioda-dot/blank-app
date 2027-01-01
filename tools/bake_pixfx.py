#!/usr/bin/env python3
"""✨ bakes the seven effects of public/pixfx.js from the library in .claude/skills/pixelfx (MIT, see NOTICE.md there).

python3 tools/bake_pixfx.py            all of them -> public/assets/fx/<name>.webp + the table in public/pixfx.js
Every effect: which one, frames a second, from-to (s), the box kept (px from its origin), its options. Glow is turned
down (light) because the town is bright; the library's knight is never in the picture (a blank body tells it where the head is).
"""
import json, os, re, subprocess, sys, tempfile
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = ROOT + '/.claude/skills/pixelfx/'
GOLD = ["#2a1405", "#5c3008", "#9a5a0e", "#d48e18", "#f5b92c", "#ffd23e", "#ffe27a", "#fff4bc"]
COLOURS = 28   # a few colours each, like the rest of the town (tools/pixel_set.py check)
# body [w, h]: where the head is for the effects that go round one; origin of those = the top of the head
FX = {
    'confetti': dict(id='ui/confetti', fps=12, t=[.1, 2.7], box=[-84, -104, 84, 6]),
    'hearts': dict(id='status/charmed', fps=10, t=[0, 2.4], box=[-26, -28, 26, 30], body=[16, 16], light=.35),
    'zzz': dict(id='status/sleep', fps=10, t=[0, 2.4], box=[-16, -42, 30, 8], body=[24, 38], light=.3),
    'dizzy': dict(id='status/stunned', fps=10, t=[0, 2], box=[-28, -20, 28, 14], body=[24, 38], light=.35),
    'splash': dict(id='water/splash', fps=15, t=[.13, 1.9], box=[-62, -62, 62, 16], opt=dict(stone=False), light=.3),
    'gold': dict(id='pickups/collect-burst', fps=15, t=[0, 1.3], box=[-54, -82, 54, 22], opt=dict(palette=GOLD), light=.7),
    'poof': dict(id='spawn/poof', fps=15, t=[0, 1.5], box=[-54, -74, 54, 8], light=.5),
}
NODE = r'''
const A = JSON.parse(process.argv[1]), { loadEffect, renderFrames } = await import(A.lib + 'tools/lib/fxlib.mjs'), { encodePNG } = await import(A.lib + 'tools/lib/png.mjs');
const { stockActor } = await import(A.lib + 'src/core/index.js'), { writeFileSync } = await import('node:fs'), out = {};
for (const [n, c] of Object.entries(A.fx)) {
  const fx = await loadEffect(c.id), o = { light: c.light ?? 1, ...(c.opt || {}) };
  if (c.body) { const s = stockActor(2), [w, h] = c.body; o.actor = { ...s, mask: { ...s.mask }, w, h, x: -w / 2, y: -h, head: [0, -h], chest: [0, -h + 12], eyes: [] }; }
  const r = renderFrames(fx, { options: o, actor: false }), N = Math.round((c.t[1] - c.t[0]) * c.fps), f = [];
  for (let i = 0; i < N; i++) { const p = `${A.tmp}/${n}_${i}.png`; writeFileSync(p, encodePNG(r.w, r.h, r.frames[Math.min(r.n - 1 || r.frames.length - 1, Math.round((c.t[0] + i / c.fps) * r.fps))].clear)); f.push(p); }
  out[n] = { f, o: [fx.meta.origin[0], fx.meta.origin[1] - (c.body ? c.body[1] : 0)], loop: !!fx.meta.loop };
}
console.log(JSON.stringify(out));
'''

def main():
    with tempfile.TemporaryDirectory() as tmp:
        r = subprocess.run(['node', '--input-type=module', '-e', NODE, json.dumps(dict(lib=LIB, tmp=tmp, fx=FX))], capture_output=True, text=True)
        if r.returncode: sys.exit(r.stderr)
        got, table = json.loads(r.stdout), {}
        for n, c in FX.items():
            g, (bx, by, ex, ey) = got[n], c['box']; ox, oy = g['o']; ims = []
            for p in g['f']:
                im = Image.open(p).convert('RGBA'); cut = Image.new('RGBA', (ex - bx, ey - by)); cut.paste(im, (-(ox + bx), -(oy + by)))
                cut.putalpha(cut.getchannel('A').point(lambda a: 255 if a >= 110 else 0)); ims.append(cut)   # a pixel is there or not: no haze
            bb = [1e9, 1e9, 0, 0]
            for im in ims:
                b = im.getbbox()
                if b: bb = [min(bb[0], b[0]), min(bb[1], b[1]), max(bb[2], b[2]), max(bb[3], b[3])]
            while len(ims) > 1 and not ims[-1].getbbox(): ims.pop()
            w, h = bb[2] - bb[0], bb[3] - bb[1]; cols = max(1, min(len(ims), 2000 // w, round((len(ims) * h / w) ** .5) or 1)); rows = -(-len(ims) // cols)
            sh = Image.new('RGBA', (cols * w, rows * h))
            for i, im in enumerate(ims): sh.paste(im.crop(bb), (i % cols * w, i // cols * h))
            al = sh.getchannel('A'); sh = sh.convert('RGB').quantize(COLOURS, Image.Quantize.MAXCOVERAGE if n == 'confetti' else Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).convert('RGBA'); sh.putalpha(al); sh.paste((0, 0, 0, 0), mask=al.point(lambda a: 255 - a))
            f = f'{ROOT}/public/assets/fx/{n}.webp'; sh.save(f, lossless=True, quality=100, method=6)
            table[n] = [w, h, -(bx + bb[0]), -(by + bb[1]), cols, len(ims), c['fps']]
            print(f'{n:9} {w}x{h} {len(ims)} frames  {os.path.getsize(f) // 1024} KB  {sh.width * sh.height * 4 / 1e6:.1f} MB in memory')
    p = ROOT + '/public/pixfx.js'; s = open(p).read()
    line = 'const PFX_T = { ' + ', '.join(f'{k}: {json.dumps(v)}' for k, v in table.items()) + ' };'
    s2 = re.sub(r'const PFX_T = \{.*?\};', line, s, count=1, flags=re.S); assert 'const PFX_T' in s; open(p, 'w').write(s2)

if __name__ == '__main__': main()
