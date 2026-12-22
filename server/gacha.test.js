'use strict';
const assert = require('assert'), GC = require('./gacha'), D = require('./data'), FLY = require('./fly');
const none = () => false, seed = s => n => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 * n | 0; };   // the same dice every run
// the list: chances add up to exactly 100%, gold is 1.1%, every prize is a real thing in the game
assert.strictEqual(GC.PRIZES.reduce((t, p) => t + p.w, 0), 1000, 'chances add up to 100%');
assert.strictEqual(GC.GOLD.reduce((t, p) => t + p.w, 0), 11, 'gold = 1.1%'); assert.strictEqual(GC.TABLE.avg, 44, 'one gold in 44 spins, the sure one counted');
for (const p of GC.PRIZES) {
  const [k, id] = p.k.split(':'), def = { o: D.OUTFITS, p: D.PETS, v: D.VEHICLES, w: FLY.WINGS, i: D.ITEMS }[k];
  if (def) assert.ok(def[id], p.k + ' is in the game'); else assert.ok(k === 'm' || k === 's', p.k);
  if (k === 'i' && p.c > 0) assert.ok(D.ITEMS[id].nosell, p.k + ' cannot be sold or traded (no way to turn 💎 into money)');
  if (p.c === 3) { const d = def[id], gems = d.gems || d.gem; assert.ok('opvw'.includes(k) && p.n === 1 && !d.price && (!gems || gems >= 800), p.k + ' is worth a gold capsule: sold nowhere, or for 800 gems and up');
    assert.ok(!(k === 'o' && d.adm) && !(k === 'v' && (d.fly || d.mount || d.adm || d.admin)), p.k + ': no admin outfits, nothing that flies'); assert.strictEqual(p.st, p.k === 'w:angel' ? GC.TOP : GC.STARS); assert.strictEqual(p.dup, GC.DOUBLE); }
  else if (def && k !== 'i') { assert.ok(k === 'o' && p.c === 2 && p.n === 1 && !p.st && p.dup === GC.DOUBLE2 && def[id].gems >= 200 && !def[id].adm && !def[id].nosale, p.k + ': the second row = outfits the shop sells for gems'); assert.ok(p.w >= 10, p.k + ' comes far more often than a big one'); }
  else assert.ok(!p.dup, p.k + ' can come again and again');
}
{ const O = D.OUTFITS, top = Math.max(...Object.entries(O).filter(([k]) => k !== 'smilemask').map(([, o]) => o.full || o.gems || 0)); assert.ok(O.smilemask.gems > top, 'the smiling mask is the dearest outfit in the shop (user, 22 Dec)'); assert.deepStrictEqual(Object.keys(O).filter(k => O[k].rar), ['smilemask'], 'and the only one ranked above ตำนาน'); }
// the sure prize: 59 greys, then gold; the count starts again after it
{ const g = GC.state(), grey = n => n - 1, r = GC.pull(g, 59, none, grey, 1); assert.ok(r.every(x => x.c === 0)); assert.strictEqual(g.p, 59);
  const s = GC.pull(g, 1, none, () => 0, 2); assert.strictEqual(s[0].c, 3, 'the 60th is gold'); assert.strictEqual(g.p, 0); assert.strictEqual(g.n, 60); assert.strictEqual(g.h.length, 30); assert.deepStrictEqual(g.h[0], [2, GC.GOLD[0].k, 1, 0]); }
// it also comes in the middle of a ten, and the spins after it count towards the next one
{ const g = GC.state({ p: 55 }), r = GC.pull(g, 10, none, n => n - 1, 1); assert.deepStrictEqual(r.map(x => x.c), [0, 0, 0, 0, 3, 0, 0, 0, 0, 0]); assert.strictEqual(g.p, 5); }
// a gold one you have → ⭐, also when the same one falls twice in one ten; ⭐ capsules add up
{ const g = GC.state(), r = GC.pull(g, 1, k => k === GC.GOLD[0].k, () => 0, 1); assert.strictEqual(r[0].d, GC.DOUBLE); assert.strictEqual(g.s, GC.DOUBLE); assert.deepStrictEqual(g.w, []); }
{ const g = GC.state(), r = GC.pull(g, 2, none, () => 0, 1); assert.ok(!r[0].d && r[1].d); assert.deepStrictEqual(g.w, [GC.GOLD[0].k]); assert.strictEqual(g.s, GC.DOUBLE); }
// the second row's outfits: once each, ⭐ x15 for one you have; they never touch the count to the sure gold, and ⭐ do not buy them
{ const g = GC.state({ p: 7 }), at = GC.GOLD.length, k = GC.PRIZES[at].k, has = []; const r = GC.pull(g, 2, x => has.includes(x), () => at, 1); assert.strictEqual(r[0].k, k); assert.ok(r[0].c === 2 && !r[0].d); assert.strictEqual(r[1].d, GC.DOUBLE2); assert.strictEqual(g.s, 15); assert.deepStrictEqual(g.w, [k]); assert.strictEqual(g.p, 9);
  g.s = 500; assert.ok(GC.swap(g, k, none, 1).err); assert.strictEqual(g.s, 500); assert.ok(GC.ONCE.includes(k) && GC.ONCE.length === GC.GOLD.length + 4 && !GC.ONCE.includes('i:petegg3')); }
{ const g = GC.state({ s: 4 }); GC.pull(g, 1, none, () => 999, 1); assert.strictEqual(g.s, 5, 'the last prize in the list is ⭐ x1'); }
// ⭐ for the one you want: enough of them, once, only gold prizes
assert.strictEqual(GC.GOLD[0].k, 'w:angel', 'the wings are the top prize');
{ const g = GC.state({ s: 149 }); assert.ok(GC.swap(g, 'w:angel', none, 1).err); g.s = 150; assert.strictEqual(GC.swap(g, 'w:angel', none, 1).k, 'w:angel'); assert.strictEqual(g.s, 0); }
{ const g = GC.state({ s: 99 }), k = GC.GOLD[3].k; assert.ok(GC.swap(g, k, none, 1).err); g.s = 130; assert.ok(GC.swap(g, 'm', none, 1).err); assert.ok(GC.swap(g, k, () => true, 1).err); assert.strictEqual(g.s, 130);
  assert.strictEqual(GC.swap(g, k, none, 1).k, k); assert.strictEqual(g.s, 30); assert.deepStrictEqual(g.w, [k]); }
// the opening letter: once per account, not for guests, from the second day of a new one; its flags live through a spin and a swap
{ const D1 = 864e5, t = 100 * D1, old = { created: 0 }, g = GC.state({ l: 1, o: 1, s: 100 }); assert.ok(GC.letterDue(old, t) && GC.letterDue({ ...old, gc: GC.state({ n: 4 }) }, t) && GC.letterDue({}, t)); assert.ok(!GC.letterDue({ ...old, guest: 1 }, t)); assert.ok(!GC.letterDue({ ...old, gc: { l: 1 } }, t));
  assert.ok(!GC.letterDue({ created: t - D1 + 1 }, t) && GC.letterDue({ created: t - D1 }, t)); GC.pull(g, 10, none, seed(3), 1); g.s = 100; GC.swap(g, GC.GOLD[2].k, none, 1); assert.ok(g.l === 1 && g.o === 1); assert.ok(/ตั๋ว/.test(GC.LETTER) && /โอกาส/.test(GC.LETTER), 'the letter says what is in it and where the chances are'); }
// an old save keeps what it has
{ const o = { p: 12, s: 7, n: 99, w: ['v:ufo'], h: [[1, 'm', 3000, 0]] }; assert.deepStrictEqual(GC.state(o), o); }
// 300,000 spins: what comes out is what the list says
{ const g = GC.state(), rnd = seed(7), N = 300000, c = [0, 0, 0, 0]; let run = 0, top = 0; for (let i = 0; i < N; i++) { const r = GC.pull(g, 1, none, rnd, 1)[0]; c[r.c]++; run++; if (r.c === 3) { top = Math.max(top, run); run = 0; } }
  assert.ok(top <= GC.SURE, 'never more than 60 without gold'); assert.ok(Math.abs(N / c[3] - GC.TABLE.avg) < 1, 'gold every ' + N / c[3]); assert.ok(Math.abs(c[2] / N - .115) < .004); assert.ok(Math.abs(c[1] / N - .3) < .008); assert.ok(Math.abs(c[0] / N - .574) < .012); }
console.log('ok   gacha: chances 100%, gold 1.1% and sure at 60, second row outfits, doubles → ⭐, swap, nothing dear can be sold');
