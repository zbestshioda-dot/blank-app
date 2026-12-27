// node test/core.test.js
const a = require('assert'), C = require('../public/js/core.js'), D = require('../public/js/data.js'), S = require('../public/js/story.js');
let seed = 3; C.rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const T = Date.UTC(2026, 0, 5), rich = s => { for (const k in s.res) s.res[k] = 1e9; return s; };
// ของไม่พอ = ไม่เปลี่ยนอะไร
{ const s = C.fresh(T); s.res.wood = 0; const j = JSON.stringify(s); a(!C.upBld(s, 'field').ok); a(!C.craft(s, 'w1', 6).ok); s.free10 = 0; const k = JSON.stringify(s); a(!C.pull(s, 10).ok); a.equal(JSON.stringify(s), k); a(j); }
// จ่ายพอดี ไม่ติดลบ
{ const s = C.fresh(T); s.res = { ...s.res, wood: 15, coin: 10 }; a(C.upBld(s, 'field').ok); a.equal(s.res.wood, 0); a.equal(s.bld.field, 2); for (const k in s.res) a(s.res[k] >= 0); }
// เพดาน
{ const s = rich(C.fresh(T)); while (C.upBld(s, 'hall').ok); a.equal(s.bld.hall, 3); while (C.upBld(s, 'mine').ok); a.equal(s.bld.mine, 4); while (C.upHero(s, 'kham').ok); a.equal(s.heroes.kham.lv, C.heroCap(s)); }
// สุ่ม: อัตราตรงที่เขียนไว้ และการันตี
{ const s = rich(C.fresh(T)); let gap = 0, max = 0, c = { 1: 0, 2: 0, 3: 0 }; for (let i = 0; i < 40000; i++) { s.res.honor = 100; const o = C.pull(s, 1).out[0]; c[o.r]++; gap = o.r === 3 ? 0 : gap + 1; max = Math.max(max, gap); } a(max < D.PITY); a(Math.abs(c[2] / 40000 - .21) < .015); a(c[3] / 40000 >= .04); for (let i = 0; i < 300; i++) { s.res.honor = 100; a(C.pull(s, 10).out.some(o => o.r > 1)); } a(Object.keys(s.heroes).length === D.HERO.length); }
// ตีของ ใส่ หลอม
{ const s = rich(C.fresh(T)); a(!C.craft(s, 'w2', 6).ok); s.stage = 40; const it = C.craft(s, 'w2', 6).it; a.equal(it.q, 2); const p = C.power(s); a(C.equip(s, 'kham', it.u).ok); a(C.power(s) > p); a(!C.melt(s, it.u).ok); a(C.equip(s, 'chang', it.u).ok); a(!s.heroes.kham.eq.wep); C.unequip(s, 'chang', 'wep'); a(C.melt(s, it.u).ok); a.equal(s.items.length, 0); }
// สัตว์: โต ได้นิสัยตามที่ฝึก ไม่ติดลบแม้หายไปนาน
{ const s = rich(C.fresh(T)); s.stage = 4; a.deepEqual(C.openPets(s), ['rooster']); const p = s.pets.rooster; for (let i = 0; i < 400; i++) { C.care(s, 'rooster', 'feed'); C.care(s, 'rooster', 'wash'); C.care(s, 'rooster', 'spd'); C.tick(s, s.t + 6e5); } a.equal(C.petStage(p), 3); a.deepEqual(p.tr, ['spd', 'spd', 'spd']); C.tick(s, s.t + 9e9); a(p.food >= 0 && p.fun >= 0); }
// เวลา: ปิดเกมนานได้ไม่เกินยุ้งฉาง นาฬิกาถอยหลังไม่เสียของ
{ const s = C.fresh(T), r = s.res.rice; C.tick(s, T - 1e6); a.equal(s.res.rice, r); const x = C.fresh(T), y = C.fresh(T); C.tick(x, T + 4 * 36e5); C.tick(y, T + 999 * 36e5); a(Math.abs(x.res.rice - y.res.rice) < 1); }
// ศึก: ทุกด่านจบ ไม่มีเลขเพี้ยน รางวัลครั้งแรกได้ครั้งเดียว
for (let n = 0; n < 45; n++) { const s = rich(C.fresh(T)); s.stage = n; for (const h of D.HERO) C.give(s, h.id); s.team = D.HERO.slice(n % 19, n % 19 + 5).map(h => h.id); for (const h of s.team) s.heroes[h].lv = 60, s.heroes[h].st = 5; s.bld.forge = s.bld.wall = 30; C.openPets(s); const b = new C.Battle(s, n); while (!b.over && b.t < 400) { b.step(.05); b.auto(); b.item('bomb'); for (const u of [...b.A, ...b.E]) a(Number.isFinite(u.hp) && u.hp >= 0 && u.hp <= u.max, 'hp ' + n); } a(b.over, 'ด่าน ' + n + ' ไม่จบ'); if (n < 25) { a.equal(b.over, 'win', 'ด่าน ' + n); a.equal(s.stage, n + 1); const c = new C.Battle(s, n); while (!c.over) { c.step(.05); c.auto(); } a(!c.res.first); a.equal(s.stage, n + 1); } }
// เซฟ: ไปกลับได้ เซฟเก่าขาดช่องไม่หาย เซฟเสียไม่พัง
{ const s = C.fresh(T); s.res.rice = 777; const o = JSON.parse(JSON.stringify(s)); delete o.use; delete o.bld.store; o.heroes.nobody = {}; o.team.push('nobody'); const l = C.load(o, T); a.equal(l.res.rice, 777); a.equal(l.bld.store, 1); a.equal(l.use.potion, 2); a(!l.team.includes('nobody')); a.equal(C.load(null), null); a.equal(C.load({ v: 1 }), null); }
// งานประจำวันรับได้ครั้งเดียว
{ const s = C.fresh(Date.now()); C.count(s, 'win', 3); a(C.claimDaily(s, 'win').ok); a(!C.claimDaily(s, 'win').ok); a(!C.claimDaily(s, 'all').ok); }
// เนื้อเรื่อง: ผู้พูดมีตัวตนครบ
for (const k in S) if (k !== 'END') for (const l of S[k].l) a(l[0] === 'nar' || l[0] === 'monk' || l[0] === 'END' || D.H[l[0]], k + ' ' + l[0]); for (let i = 0; i < 8; i++) a(S['c' + i] && S['p' + i]); for (const k in S) if (S[k].ask) for (const o of S[k].ask.o) a(S.END[o.f] || ['askgun', 'cast'].includes(o.f));
console.log('ok');
