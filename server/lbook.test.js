const assert = require('assert'); const L = require('./lbook');
const d = { items: { f1: { kind: 'fish', rar: 1, spr: 's' }, f2: { kind: 'fish', rar: 2, spr: 's' }, junk: { kind: 'fish' }, x: { kind: 'food' } },
  pets: { p1: {}, ev: { until: 100 }, ad: { adm: 1 }, m1: { bred: 1 }, m2: { bred: 1 } }, prizes: { t1: 5 },
  outfits: { o1: {}, of: { g: 'f' }, old: { nosale: 1 }, gift: { how: 'ของขวัญ (ไม่มีขาย)' }, lim: { sale: 100 }, ad: { adm: 1 } },
  eggBook: [{ id: 'e1' }, { id: 'e2' }], endOrder: ['a', 'b'] };
const C = (a, t = 50) => Object.fromEntries(L.cats(a, d, t).map(c => [c.k, [c.got, c.n]]));
const a = { gender: 'm' };
assert.deepStrictEqual(C(a), { fish: [0, 2], pet: [0, 2], mix: [0, 2], toy: [0, 1], of: [0, 2], tome: [0, 10], egg: [0, 2], end: [0, 2] });
// limited pet / outfit drop out once their sale ended, unless owned · pulled and gift outfits count only when owned · other gender's skipped
assert.deepStrictEqual(C(a, 200).pet, [0, 1]); assert.deepStrictEqual(C(a, 200).of, [0, 1]);
assert.deepStrictEqual(C({ gender: 'm', pets: ['ev'], outfits: ['old', 'gift'] }, 200), { ...C(a, 200), pet: [1, 2], of: [2, 3] });
assert.deepStrictEqual(C({ gender: 'f' }).of, [0, 3]);
// secret mixes: their own section, always all of them; owning one changes nothing in the pets' section
assert.deepStrictEqual([C({ gender: 'm', pets: ['p1', 'm1'] }, 200).pet, C({ gender: 'm', pets: ['p1', 'm1'] }, 200).mix], [[1, 1], [1, 2]]);
assert.strictEqual(L.claim({ pets: ['p1', 'm1', 'm2'], lbc: { pet: 1 } }, 'mix', d, 200).gems, L.REWARD.mix);
// claim: only when complete, only once
const b = { gender: 'm', fishdex: { f1: 1 } };
assert(L.claim(b, 'fish', d, 50).err); b.fishdex.f2 = 3;
assert.deepStrictEqual(L.claim(b, 'fish', d, 50), { gems: L.REWARD.fish }); assert(L.claim(b, 'fish', d, 60).err && b.lbc.fish === 2);
assert(L.claim(b, 'nope', d, 50).err);
// a new fish added later: stamp stays, not claimable till caught, then 30% once
d.items.f3 = { kind: 'fish', rar: 1, spr: 's' }; assert(L.claim(b, 'fish', d, 70).err && b.lbc.fish === 2); b.fishdex.f3 = 1;
assert.deepStrictEqual(L.claim(b, 'fish', d, 80), { gems: Math.ceil(L.REWARD.fish * L.AGAIN), again: 1 }); assert(L.claim(b, 'fish', d, 90).err && b.lbc.fish === 3); delete d.items.f3;
const e = { egg: { x: { e1: 1 } }, eggs: { e2: 1 }, endings: { a: {}, b: {} }, tome: new Array(12).fill({}) };
assert.deepStrictEqual([C(e).egg, C(e).end, C(e).tome], [[2, 2], [2, 2], [10, 10]]);
assert.strictEqual(L.claim(e, 'end', d, 1).gems, L.REWARD.end);
// the book on screen (public/lbook.js): it writes the same gem prizes, and has a light picture of every fish and outfit
{ const fs = require('fs'), D = require('./data'), dir = __dirname + '/../public/', src = fs.readFileSync(dir + 'lbook.js', 'utf8'), has = f => fs.existsSync(dir + f + '.webp');
  assert.deepStrictEqual(eval(`(${/LB_GEMS = (\{[^}]*\})/.exec(src)[1]})`), L.REWARD, 'LB_GEMS in public/lbook.js = REWARD');
  const no = [...new Set(Object.values(D.ITEMS).filter(it => it.kind === 'fish' && it.spr?.startsWith('fish_')).map(it => 'assets/fish/s/' + it.spr.slice(5))), ...fs.readdirSync(dir + 'assets/pchar').filter(f => f.endsWith('.webp') && !/^(hair|face|rider)/.test(f)).map(f => 'assets/pchar/s/' + f.slice(0, -5))].filter(f => !has(f));
  assert.deepStrictEqual(no, [], 'no small picture: run python3 tools/cut_book.py'); }
console.log('ok lbook');
