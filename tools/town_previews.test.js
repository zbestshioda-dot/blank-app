'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '../public');
const names = require('../public/assets/props/town_previews.json');
const data = fs.readFileSync(path.join(root, 'assets/props/town_previews.webp'));
assert.equal(data.toString('ascii', 12, 16), 'VP8X');
assert.equal(data.readUIntLE(24, 3) + 1, 16 * 64);
assert.equal(data.readUIntLE(27, 3) + 1, Math.ceil(names.length / 16) * 64);
const townPreviewIndex = new Map(names.map((name, i) => [name, i]));
assert.equal(townPreviewIndex.size, names.length);
const src = fs.readFileSync(path.join(root, 'atlaspics.js'), 'utf8');
const keep = src.slice(src.indexOf('const picBigs'), src.indexOf('// draw atlas sprite'));   // (picDraw: here ctx is not the map's, so it draws the file itself)
const draw = 'const IOS = false, mainCtx = null;' + keep + src.slice(src.indexOf('function aDraw(')).split('\n}')[0] + '\n}';
const render = new Function('townPreviewIndex', 'townPreview', 'SEA', 'sharpImg', 'ctx', 'atlasImg', 'DPR', 'GARDEN_NEW', 'BLDI', 'FURN_NEW', draw + ';return aDraw;');
const sheet = { naturalWidth: 1024, complete: true }, season = { k: 'w' };
let hd = null, args; const BLDI = new Map();
const paint = render(townPreviewIndex, sheet, season, () => hd, { drawImage: (...a) => { args = a; } }, 'legacy', 1, new Set(['o_topiary', 'x_cafeset']), BLDI, new Set(['x_cafeset']));
const show = n => paint(n, [0, 0, 32, 32], 10, 20, 30, 40);
for (const key of ['w', 'h']) {
  season.k = key;
  for (const n of ['d_springer', 'd_longtail', 'd_swan', 'd_rowboat', 'd_ferry2', 'd_lighthouse', 'hu_1']) {
    const i = names.indexOf(key === 'w' && names.includes('w/' + n) ? 'w/' + n : n);
    assert(i >= 0);
    show(n);
    assert.deepEqual(args, [sheet, i % 16 * 64 + 1, Math.floor(i / 16) * 64 + 1, 62, 62, 10, 20, 30, 40]);
  }
}
sheet.naturalWidth = 0;
show('d_longtail'); assert.equal(args[0], 'legacy');
args = null; sheet.naturalWidth = 1024; show('x_cafeset'); assert.equal(args, null); sheet.naturalWidth = 0;   // redrawn furniture: not even the small stand-in
args = null; show('o_topiary'); assert.equal(args, null);   // a redrawn garden piece: nothing until its file is in, never the old picture
BLDI.set('o_topiary', { bad: true }); show('o_topiary'); assert.equal(args[0], 'legacy');   // its file cannot be had: better the old one than nothing
hd = { naturalWidth: 64 };
show('d_longtail'); assert.equal(args[0], hd);
console.log('ok town preview sheet, seasonal slots, fallback and HD replacement');
