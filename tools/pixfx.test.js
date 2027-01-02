'use strict';
// node tools/pixfx.test.js — ✨ the seven pixel effects: the table fits the pictures, they stay light for phones, every name used exists, and the right moments fire them
const fs = require('fs'), path = require('path'), A = require('assert'), R = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const src = rd('public/pixfx.js'), T = new Function(src.match(/const PFX_T = \{.*?\};/s)[0] + 'return PFX_T;')(), names = Object.keys(T).sort();
A.deepEqual(names, ['confetti', 'dizzy', 'gold', 'hearts', 'poof', 'splash', 'zzz']); let mb = 0;
for (const [n, [w, h, , , cols, num]] of Object.entries(T)) {
  const b = fs.readFileSync(path.join(R, `public/assets/fx/${n}.webp`)); A.equal(b.toString('latin1', 12, 16), 'VP8L', n + ' is lossless');
  const v = b.readUInt32LE(21), W = (v & 0x3fff) + 1, H = (v >>> 14 & 0x3fff) + 1; A.equal(W, cols * w, n); A.equal(H, Math.ceil(num / cols) * h, n); mb += W * H * 4 / 1e6; A(W * H * 4 < 2.2e6, n + ' is too big for a phone');
}
A(mb < 6, 'all sheets together'); A(rd('public/game.js').includes('//#part pixfx.js'));
const used = new Set(); for (const f of fs.readdirSync(R + '/public')) if (f.endsWith('.js') && f !== 'pixfx.js') for (const m of rd('public/' + f).matchAll(/PFX\.(?:at|loop)\('(\w+)'/g)) { A(T[m[1]], f + ': no effect ' + m[1]); used.add(m[1]); }
A.deepEqual([...used].sort(), names, 'every effect is used');
// what you got → which effect (the real onMeDiff)
const glue = rd('public/sfxglue.js'), k = glue.indexOf('function onMeDiff('), body = glue.slice(k, glue.indexOf('\n}', k) + 2);
const run = (a, b) => { const got = [], no = () => { }, FX = new Proxy({}, { get: () => no }), base = { money: 0, energy: 50, health: 50, gems: 0, lv: 1, career: 'x', inv: {} };
  new Function('a', 'b', 'FX', 'PFX', 'P', 'G', 'itemGrade', `const myId = 1, tr = s => s, no = () => {}, [queueDream99, toast, gain, flashScreen, kBanner, money, itemIco, closePanel, juHit] = Array(9).fill(no), $ = () => ({ appendChild() {} }), document = { createElement: () => ({ style: {}, remove() {} }) }, setTimeout = no; let bobber = null, castT, FG, reelHold, holdAfterTp; ${body}; onMeDiff(a, b);`)({ ...base, ...a }, { ...base, ...b }, FX, { at: n => got.push(n) }, new Map([[1, { x: 1, y: 1 }]]), { items: { leaf: { name: 'l' }, gem: { name: 'g' } } }, i => i === 'gem' ? 5 : 1); return got.join(); };
A.equal(run({}, { lv: 2 }), 'confetti'); A.equal(run({}, { lv: 2, career: 'y' }), '', 'a new job is no level up');
A.equal(run({}, { money: 999 }), ''); A.equal(run({}, { money: 1000 }), 'gold'); A.equal(run({}, { money: 5e6, monInf: 1 }), '', "the admin's wallet refilling");
A.equal(run({}, { inv: { leaf: 1 } }), ''); A.equal(run({}, { inv: { gem: 1 } }), 'gold'); A.equal(run({ money: 9e5 }, { money: 0, inv: { gem: 1 } }), '', 'bought: no fireworks');
// plays once, never piles up, waits for its picture
{ let t = 0, ok = false; const put = [], ctx = { drawImage: (...q) => put.push(q) };
  const X = new Function('performance', 'Image', 'ctx', 'let TS = 54, VW = 900, VH = 640;' + src.replace("'use strict';", '') + 'return PFX;')({ now: () => t }, function () { return { get complete() { return ok; }, naturalWidth: 9 }; }, ctx);
  X.at('gold', 5, 5); X.at('gold', 5.2, 5); A.equal(X.on.length, 1); X.draw(0, 0); A.equal(put.length, 0); ok = true; t = 400; X.draw(0, 0); A.equal(put.length, 1); t = 400 + T.gold[5] / T.gold[6] * 1000 + 1; X.draw(0, 0); A.equal(X.on.length, 0);
  for (let i = 0; i < 40; i++) X.at('poof', i * 3, 0); A(X.on.length <= 12); put.length = 0; X.loop('zzz', -500, 50, 0); A.equal(put.length, 0, 'off the screen = not drawn'); X.loop('zzz', 50, 50, 1e6, 3); A.equal(put.length, 1); }
console.log(`ok   7 pixel effects, ${mb.toFixed(1)} MB in memory when all are loaded`);
