'use strict';
// 🏴 gang HQ decor: bought only from the gang bank (boss/vice), placed inside the HQ room (gi..) or its garden (gg..).
// Stored on the gang: g.gd = [keys] ('gi05', 'gi05#2' for a second one), g.gp = { key: [fl, x, y, flip] } (fl 1 = room, 9 = garden).
// [key, name, price, kind]  kind: 'flat' = lies on the floor (rugs, ponds), 'wall' = hangs on the wall; no kind = stands
const LIST = [
  ["gi01", "เก้าอี้หัวหน้าแก๊ง", 22000],
  ["gi02", "โซฟากำมะหยี่แก๊ง", 15000],
  ["gi03", "โต๊ะประชุมแก๊งยาว", 15000],
  ["gi04", "โต๊ะกลางชุดชาไทย", 11000],
  ["gi05", "โต๊ะพูลบิลเลียด", 15000],
  ["gi06", "เคาน์เตอร์บาร์เครื่องดื่ม", 15000],
  ["gi07", "ตู้เกมอาเขต", 7000],
  ["gi08", "โต๊ะคอมบัญชาการ", 11000],
  ["gi09", "เก้าอี้บาร์หนังแดง", 5000],
  ["gi10", "รูปปั้นเสือทองแท่นแดง", 22000],
  ["gi11", "มอเตอร์ไซค์ซิ่งตั้งโชว์", 30000],
  ["gi12", "หีบสมบัติทองคำและหยก", 22000],
  ["gi13", "ตู้เซิร์ฟเวอร์ไซเบอร์", 7000],
  ["gi14", "หอแชมเปญ VIP", 22000],
  ["gi15", "ต้นซากุระในกระถาง", 11000],
  ["gi16", "ตู้โชว์ถ้วยรางวัลแก๊ง", 11000],
  ["gi17", "ตู้เซฟกองกลางแก๊ง", 22000],
  ["gi18", "ชั้นวางอุปกรณ์และหมวกกันน็อก", 11000],
  ["gi19", "บอร์ดวางแผนและแผนที่เมือง", 11000, 'wall'],
  ["gi20", "ธงตราประจำแก๊งแขวนผนัง", 7000, 'wall'],
  ["gi21", "โคมไฟแดงจีน-ไทยแขวนผนัง", 9000, 'wall'],
  ["gi22", "ป้ายไฟนีออนมงกุฎสายฟ้า", 7000, 'wall'],
  ["gi23", "กระดานปาเป้าติดผนัง", 11000, 'wall'],
  ["gi24", "ทีวีจอยักษ์ติดผนัง", 15000, 'wall'],
  ["gi25", "ชั้นวางหนังสือและบัญชีแก๊ง", 11000],
  ["gi26", "ภาพวาดมังกรทองกรอบทอง", 11000, 'wall'],
  ["gi27", "แอร์ติดผนังสไตล์ไทย", 7000, 'wall'],
  ["gi28", "พรมแดงลายทองขนาดใหญ่", 15000, 'flat'],
  ["gi29", "พรมโมเดิร์นสีกรมท่า-เขียว", 15000, 'flat'],
  ["gi30", "โคมไฟตั้งพื้นทองเหลือง", 7000],
  ["gi31", "ต้นมอนสเตอร่าและปาล์มกระถาง", 11000],
  ["gi32", "ตู้กดน้ำและขนมอัตโนมัติ", 11000],
  ["gi33", "ตู้เพลงเรโทรมีไฟ", 11000],
  ["gi34", "ลังไม้และถังน้ำมันมุมห้อง", 11000],
  ["gi35", "ตู้น้ำดื่มและมุมชงกาแฟ", 11000],
  ["gi36", "หิ้งมงคลและแมวกวักสไตล์ไทย", 11000],
  ["gg01", "ศาลาไม้ทรงไทยในสวน", 42000],
  ["gg02", "ม้านั่งหินในสวน", 7000],
  ["gg03", "โต๊ะปิกนิกไม้ไผ่", 15000],
  ["gg04", "เตาปิ้งย่างหมูกระทะ", 11000],
  ["gg05", "ชิงช้าไม้ซุ้มเถาวัลย์", 15000],
  ["gg06", "กองไฟลานแก๊ง", 11000],
  ["gg07", "โต๊ะสนามร่มกันแดด", 15000],
  ["gg08", "เปลญวนพักผ่อน", 9000],
  ["gg09", "รถเข็นเครื่องดื่มในสวน", 11000],
  ["gg10", "ต้นราชพฤกษ์ดอกเหลือง", 42000],
  ["gg11", "ซุ้มประตูไม้เฟื่องฟ้า", 15000],
  ["gg12", "ต้นลีลาวดี", 42000],
  ["gg13", "พุ่มไม้ตัดแต่งประดับดอก", 7000],
  ["gg14", "แปลงดอกดาวเรือง", 7000],
  ["gg15", "กอไผ่เขียวประดับสวน", 11000],
  ["gg16", "ต้นกล้วยสวนไทย", 11000],
  ["gg17", "อ่างบัวดินเผา", 11000],
  ["gg18", "ต้นบอนไซบนแท่นหิน", 7000],
  ["gg19", "น้ำพุหินกลางสวน", 42000],
  ["gg20", "บ่อปลาคาร์ฟประดับหิน", 15000, 'flat'],
  ["gg21", "สะพานไม้โค้งข้ามบ่อ", 15000, 'flat'],
  ["gg22", "ศาลพระภูมิประจำแก๊ง", 30000],
  ["gg23", "รูปปั้นสิงห์เฝ้าหน้าสวน", 11000],
  ["gg24", "เสาธงประจำแก๊ง", 15000],
  ["gg25", "ซุ้มประตูทางเข้าสวนแก๊ง", 42000],
  ["gg26", "บอร์ดประกาศข่าวสารหน้าแก๊ง", 11000],
  ["gg27", "อนุสาวรีย์เกียรติยศแก๊ง", 30000],
  ["gg28", "โคมไฟหินตั้งสวน", 7000],
  ["gg29", "เสาไฟสวนคลาสสิก", 9000],
  ["gg30", "เสาไฟราวปาร์ตี้ในสวน", 15000],
  ["gg31", "รั้วไม้กั้นเขตสวน", 7000],
  ["gg32", "แผ่นหินทางเดินในสวน", 11000, 'flat'],
  ["gg33", "บ่อน้ำโบราณประดับสวน", 11000],
  ["gg34", "โรงเก็บอุปกรณ์ทำสวน", 21000],
  ["gg35", "ตู้ไปรษณีย์ประจำแก๊ง", 7000],
  ["gg36", "ที่จอดมอเตอร์ไซค์หน้าสวน", 15000],
];
const DEC = Object.fromEntries(LIST.map(([k, n, p, kind]) => [k, { k, n, p, kind: kind || '', out: k[1] === 'g' }]));
const MAX = 80, ROOM = { w: 26, h: 16 }, YARD = { w: 32, h: 26 };
const base = k => String(k).split('#')[0];
// why the gang can't buy this (null = it can). Only the boss spends the bank (like upgrades and the HQ itself)
function buyWhy(g, role, k) {
  const d = DEC[k]; if (!d) return 'ไม่มีของชิ้นนี้';
  if (role !== 'boss') return 'เฉพาะหัวหน้าแก๊งใช้เงินคลังได้';
  if ((g.gd || []).length >= MAX) return `ของแต่งฐานเต็มแล้ว (${MAX} ชิ้น)`;
  if ((g.bank || 0) < d.p) return `เงินคลังไม่พอ (ต้องใช้ ${d.p.toLocaleString()} LC)`;
  return null;
}
// the next free key for one more of k: 'gi05', 'gi05#2', ...
function newKey(gd, k) { let n = 1, key = k; while (gd.includes(key)) key = k + '#' + ++n; return key; }
// where a piece may stand: x, y relative to the room/garden; returns [fl, x, y] or null
function spot(k, rx, ry) {
  const d = DEC[base(k)]; if (!d || !Number.isFinite(rx) || !Number.isFinite(ry)) return null;
  const A = d.out ? YARD : ROOM, y0 = top(k);
  if (rx < 1 || rx > A.w - 1 || ry < 1 || ry > A.h - 1) return null;
  const r = v => Math.round(v * 4) / 4;
  return [d.out ? 9 : 1, r(Math.max(1.5, Math.min(A.w - 1.5, rx))), r(Math.max(y0, Math.min(A.h - (d.out ? 1.6 : 1.4), ry)))];
}
// sold back: half of the price into the gang bank
const back = k => Math.floor((DEC[base(k)]?.p || 0) / 2);
const fmt = n => n.toLocaleString('en-US') + ' LC', say = (t, ...v) => v.reduce((s, x) => s.replace('{}', x), t);   // say: '{}' slots (lang.js translates the same keys)
// one decor action (m.op gdbuy / gdput / gdstore / gdflip / gdsell, m.k) on gang g by a member with role.
// at: where the player stands { gs: HQ slot, out: in the garden, x, y relative } or null.
// returns { err } (err '' = ignore quietly) or { ok: toast text, '' for none }
function apply(g, role, m, at) {
  g.gd = g.gd || []; g.gp = g.gp || {};
  const k = String(m.k || '');
  if (m.op === 'gdbuy') { const err = buyWhy(g, role, k); if (err) return { err }; const d = DEC[k];
    const where = d.out ? ' (สวน)' : '';
    g.bank -= d.p; g.gd.push(newKey(g.gd, k)); return { ok: say('ซื้อ{}ด้วยเงินคลังแก๊ง ({}) · ไปวางในฐาน{}ได้เลย', d.n, fmt(d.p), where) }; }
  if (!g.gd.includes(k)) return { err: '' };
  if (role === 'mem') return { err: 'เฉพาะหัวหน้า/รองหัวหน้าแก๊งจัดฐานได้' };
  if (m.op === 'gdput') {
    const d = DEC[base(k)]; if (!at || g.hq?.sl == null || at.gs !== g.hq.sl || at.out !== d.out) return { err: d.out ? 'ของในสวน: เข้าไปยืนในสวนแก๊งก่อน' : 'ของในห้อง: เข้าไปยืนในฐานแก๊งก่อน' };
    const p = m.x != null ? spot(k, +m.x, +m.y) : spot(k, at.x, at.y - .6); if (!p) return { err: 'วางตรงนี้ไม่ได้' };
    g.gp[k] = [...p, m.flip ? 1 : 0]; return { ok: '' };
  }
  if (m.op === 'gdstore') { delete g.gp[k]; return { ok: '' }; }
  if (m.op === 'gdflip') { if (g.gp[k]) g.gp[k][3] = g.gp[k][3] ? 0 : 1; return { ok: '' }; }
  if (m.op === 'gdsell') { if (role !== 'boss') return { err: 'เฉพาะหัวหน้าแก๊งขายคืนได้' };
    const b = back(k); g.gd = g.gd.filter(x => x !== k); delete g.gp[k]; g.bank += b; return { ok: say('ขายคืน ได้เงินเข้าคลัง {}', fmt(b)) }; }
  return { err: '' };
}
// the room's top edge for a piece: wall pieces hang high, garden pieces stand on grass, the rest stand off the wall
const top = k => { const d = DEC[base(k)]; return d?.kind === 'wall' ? 1.4 : d?.out ? 1.6 : 2.2; };
// ✨ HQ luxury: 1 point per 10,000 LC of decor standing in the HQ (stored pieces don't count), up to LUX_MAX.
// Inside your own HQ / garden: happiness rises like at home, and 🛋️ gang rest gives +lux energy.
const LUX_MAX = 30;
const lux = g => Math.min(LUX_MAX, Math.floor(Object.keys(g?.gp || {}).reduce((s, k) => s + (DEC[base(k)]?.p || 0), 0) / 10000));
// 🪑 using a placed piece (any member, in their own HQ / garden, next to it): sit = a seat like a bench (energy trickle, happiness),
// drink / food = cheap, paid into the gang bank, fun = happiness (once per 10 min)
const USE = {};
for (const [u, ks] of [['sit', 'gi01 gi02 gi09 gg02 gg03 gg05 gg07 gg08'], ['drink', 'gi04 gi06 gi32 gi35 gg09'], ['food', 'gg04'], ['fun', 'gi14 gi24 gi33 gg06'],
  ['game', 'gi05 gi07 gi23'], ['plan', 'gi08 gi19'], ['board', 'gg26'], ['mail', 'gg35']]) for (const k of ks.split(' ')) USE[k] = u;
// 🕹️ game pieces play a town mini-game for free: score -> gang points (5 plays a day), and a weekly gang record per game
const GAME = { gi05: 'hockey', gi07: 'race', gi23: 'darts' }, GP = { day: 5, per: 40 };
// the checked score of a mini-game G0 (an ARCADE game has rate, a FAIR one not) played for secs: { sc, ok }
function gameScore(G0, secs, score) {
  const cap = G0.rate ? Math.floor(G0.rate * secs) + 1 : G0.max;
  return { sc: Math.max(0, Math.min(G0.max, cap, Math.floor(+score) || 0)), ok: secs >= G0.min && secs < 180 };
}
// gang points for a score: 1..5
const gamePts = (G0, sc) => 1 + Math.round(4 * Math.min(1, sc / G0.max));
// 🎉 gang BBQ party: the boss/vice pays from the bank (once a day, needs a grill or campfire standing in the garden).
// Members who come into the HQ during it get more job pay until an hour after it ends: 5% + 1% per guest, max 15%
const PARTY = { cost: 5000, ms: 30 * 60e3, after: 60 * 60e3, base: .05, per: .01, max: .15 };
function partyWhy(g, role, day) {
  if (role === 'mem') return 'เฉพาะหัวหน้า/รองหัวหน้าแก๊ง';
  if (!Object.keys(g.gp || {}).some(k => ['gg04', 'gg06'].includes(base(k)))) return 'ต้องวางเตาหมูกระทะหรือกองไฟในสวนแก๊งก่อน';
  if (g.party?.day === day) return 'วันนี้จัดปาร์ตี้ไปแล้ว พรุ่งนี้จัดใหม่ได้';
  if ((g.bank || 0) < PARTY.cost) return say('เงินคลังไม่พอ (ต้องใช้ {})', fmt(PARTY.cost));
  return null;
}
// extra job pay for a member (login) at time t: 0 when not at today's party
function partyPay(g, login, t) {
  const p = g?.party; if (!p || t > p.until + PARTY.after || !p.who.includes(login)) return 0;
  return Math.min(PARTY.max, PARTY.base + PARTY.per * p.who.length);
}
const UC = { drink: { p: 30, energy: 10 }, food: { p: 40, hunger: 20 }, near: 2.2 };
// at: as in apply. Returns { err } ('' = ignore quietly) or { u, x, y, n } (x, y relative, n = name)
function useOf(g, k, at) {
  const u = USE[base(k)], p = g?.gp?.[k];
  if (!u || !p || !at || g.hq?.sl == null || at.gs !== g.hq.sl || (p[0] === 9) !== !!at.out) return { err: '' };
  if (Math.hypot(at.x - p[1], at.y - p[2]) > UC.near + (DEC[base(k)].kind === 'wall' ? .8 : 0)) return { err: 'เดินเข้าไปใกล้ๆ ก่อน' };
  return { u, x: p[1], y: p[2], n: DEC[base(k)].n };
}
module.exports = { LIST, DEC, MAX, LUX_MAX, USE, UC, GAME, GP, PARTY, gameScore, gamePts, partyWhy, partyPay, base, buyWhy, newKey, spot, back, apply, top, lux, useOf };
