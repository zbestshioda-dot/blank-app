'use strict';
// 🎯 what a player of the town itself (town_mates.js) can want and how it is done, with the same commands a phone sends. Each goal is a walk-through:
// yield { go: [area, x, y] } = walk there · { st } = walk to a station · { wait: s } · { till: () => bool, max: s }. b = { a: account, say: m => command, ev: last messages by type }.
// Left out for good: chat, trading, market, auctions, lottery, votes, gangs, building the town: what touches other players' things.
const D = require('./data'), GR = require('./gear'), GACHA = require('./gacha'), HU = require('./homeup'), { M } = require('./missions'), MP = require('./misplay');
const ST = Object.fromEntries(D.STATIONS.map(s => [s.id, s])), JOBS = ['office', 'merchant', 'cashier', 'mechanic', 'photographer', 'courier', 'chef', 'teacher', 'detective'].filter(c => M[c] && ST['staff_' + c]);   // (the ranch has a gate of its own; whoever serves, heals or arrests real players: never)
const rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[Math.floor(Math.random() * L.length)], near = ids => ids.map(id => ST[id]).filter(Boolean);
const price = { car: k => D.VEHICLES[k].price, fit: k => D.OUTFITS[k].price, pet: k => D.PETS[k].price, furn: k => D.FURNITURE[k].price };
// what the shops sell for LC (no gems, no limited things)
const SHOP = {
  car: Object.keys(D.VEHICLES).filter(k => { const v = D.VEHICLES[k]; return v.price > 0 && !v.gem && !v.hidden && !v.admin && !v.locked && !v.until && !v.job && !v.rider && v.kind !== 'heli'; }),
  fit: Object.keys(D.OUTFITS).filter(k => { const o = D.OUTFITS[k]; return o.price > 0 && !o.gems && !o.nosale && !o.adm; }),
  pet: Object.keys(D.PETS).filter(k => { const p = D.PETS[k]; return p.price > 0 && !p.gem && !p.adm && !p.bred && !p.until; }),
  furn: Object.keys(D.FURNITURE).filter(k => { const f = D.FURNITURE[k]; return f.price > 0 && f.price <= 60000 && !f.gift && !f.craft && !f.nosale && !f.multi && !f.gems && !f.gem && !['garden'].includes(f.cat); }),
  plant: D.PLANT_INDOOR.filter(k => { const f = D.FURNITURE[k]; return f?.price > 0 && !f.gift && !f.craft && !f.nosale && !f.multi && !f.gems && !f.gem; }),
};
const OWN = { car: 'vehicles', fit: 'outfits', pet: 'pets', furn: 'furniture' }, WHERE = { car: ['dealer'], fit: ['fashion'], pet: ['petshop1', 'petshop2'], furn: ['furnshop'] };
const has = (a, k, id) => (a[OWN[k]] || []).includes(id), fishOf = a => Object.entries(a.inv || {}).filter(([k, n]) => n > 0 && D.ITEMS[k]?.kind === 'fish' && !D.ITEMS[k].nosell).reduce((s, [, n]) => s + n, 0);
// something to save for: what other people have, their own taste, and not out of reach. pop = { id: how many real players own it }
function wish(a, pop = {}, r = Math.random) {
  const T = a.ai.taste, kinds = Object.keys(OWN).filter(k => a.ai.know[k] && (k !== 'furn' || a.hown)), L = [];
  for (const k of kinds) for (const id of SHOP[k]) { const p = price[k](id); if (has(a, k, id) || p > Math.max(2500, (a.money || 0) * 4) || k === 'car' && (a.vehicles || []).some(v => (D.VEHICLES[v]?.price || 0) * 1.3 > p)) continue;
    L.push([{ k, id }, T[k] / (SHOP[k].length ** .6) * (1 + Math.sqrt(pop[k + ':' + id] || 0)) * Math.min(1, p / Math.max(300, (a.money || 0) * .15))]); }
  const sum = L.reduce((s, x) => s + x[1], 0); let q = r() * sum; for (const [w, n] of L) if ((q -= n) < 0) return w; return null;
}
const answerCar = b => { const qs = b.ev.dtest?.qs || []; return qs.map(q => Math.random() < .88 ? D.DRIVING_TEST.find(x => x.q === q.q)?.ok ?? 0 : 0); };
// a mission from its first step to the last, as tools/mission_bot.js does it: people have moods, games are played well but not perfectly
function* mission(b) {
  const a = b.a, skill = .72 + Math.min(.2, (a.ai.n?.work || 0) * .004); let gameAt = '', t0 = Date.now();
  while (a.mis && Date.now() - t0 < 12 * 60e3) {
    const m = a.mis, c = m.steps[m.i]; if (!c) return; const id = m.t0 + ':' + m.i, lv = b.ev.mt?.k === c.k ? b.ev.mt : c; let g = c;
    if (c.k === 'twist') { const w = b.take('mtw'); yield { wait: rnd(1.5, 4) }; if (w) b.say({ t: 'mission', op: 'twist', i: Math.floor(Math.random() * w.ch.length) }); continue; }
    const q = b.take('mq'); if (q) { yield { wait: rnd(1.5, 4) }; if (q.md?.act) { const by = MP.EMO[q.md.e].by; b.say({ t: 'mission', op: 'feel', i: Math.random() < skill ? by.indexOf(Math.max(...by)) : Math.floor(Math.random() * by.length) }); } else b.say({ t: 'mission', op: 'answer', i: Math.random() < skill && c.right != null ? c.right : Math.floor(Math.random() * (q.ans?.length || 1)) }); continue; }
    const mi = b.take('mini'); if (mi) { yield { wait: Math.min(8, (mi.ms || 3000) / 1000 + rnd(.5, 1.5)) }; b.say({ t: 'mission', op: 'mini', in: skill, pos: [50, 50, 50], ans: [0, 0, 0], taps: 50, hits: 10, ok: 4, skip: /^(tap|pick|photo)$/.test(mi.g) ? 1 : undefined }); yield { wait: .5 }; continue; }
    if (c.k === 'escort') { g = (lv.phase ?? c.phase) === 1 && !lv.ev ? c.to : { x: lv.fx ?? c.x, y: lv.fy ?? c.y }; if (lv.ev) { b.say({ t: 'mission', op: 'care' }); yield { wait: .3 }; } }
    else if (c.k === 'chase') g = { x: lv.cx ?? c.x, y: lv.cy ?? c.y }; else if (c.k === 'collect') { const i = (c.items || []).find(i => !i[2]); if (i) g = { x: i[0], y: i[1] }; }
    const d = Math.hypot(a.x - g.x, a.y - g.y), here = b.area() === (c.area || 'town');
    if (here && c.k === 'work' && d < 1.5) { if (gameAt !== id) { gameAt = id; b.say({ t: 'mission', op: 'mini0' }); } yield { wait: .5 }; continue; }
    if (here && c.k === 'talk' && d < 1.8 && !c.asked) b.say({ t: 'mission', op: 'ask' });
    if (here && d < .8) { yield { wait: .4 }; continue; }
    yield { go: [c.area || 'town', g.x, g.y], close: .5, max: /escort|chase/.test(c.k) ? .6 : 60 };
  }
  if (a.mis) { const c = a.mis.steps[a.mis.i]; b.fail(`mis:${a.career}:${c?.k}`, `งาน${D.CAREERS[a.career]?.name || a.career} ติดอยู่ที่ขั้น ${c?.k} ${c?.label || c?.t || ''} เกิน 12 นาที`); b.say({ t: 'mission', op: 'quit' }); }
}
const standAt = s => ({ st: s.id });
// 🛒 what a counter sells → [command, what, LC, 'kind of the lasting things'] that this player would pick there; small things only, the big wishes are `buy`
const some = (kind, a, max) => { const L = SHOP[kind].filter(k => price[kind](k) <= a.money * max && !has(a, kind, k)); return L.length ? pick(L) : ''; };
const dish = f => a => { const k = pick(Object.keys(D.ITEMS).filter(k => f(D.ITEMS[k]) && D.ITEMS[k].eat?.hunger && D.ITEMS[k].base <= a.money * .2)); return k && ['buy', { item: k, qty: 1 + Math.floor(Math.random() * 2) }, k]; };
const hairdo = (a, cats = ['hair', 'hair', 'hs', 'hs', 'hs', 'face']) => { const c = pick(cats), k = pick(Object.keys(D.LOOKS[c]).filter(k => { const x = D.LOOKS[c][k]; return !x.gems && !x.adm && k !== a.look?.[c] && (x.price || 0) <= a.money * .35; })); return k && ['buy', { cat: c, id: k }, k, c]; };   // 💇 colour, cut or face: paid for, or one they have
const SELL = {
  barber: a => hairdo(a),
  cstore: a => { const k = pick(D.CSTORE.items.filter(k => D.ITEMS[k].base * 3 <= a.money * .2 && !(k === 'umbrella' && a.inv?.umbrella))); return k && ['buy', { item: k, qty: k === 'umbrella' ? 1 : 1 + Math.floor(Math.random() * 3) }, k]; },
  bakery: dish(x => x.bake), restaurant: dish(x => x.menu),
  hospital: a => { const k = ['painkiller', 'medkit'].find(k => !a.inv?.[k] && D.ITEMS[k].base <= a.money * .2); return k && ['medbuy', { item: k }, k]; },   // one in the bag, just in case
  fashion: a => { const k = some('fit', a, .35); return k && ['outfit', { id: k }, k, 'fit']; }, petshop: a => { const k = !(a.pets || []).length && some('pet', a, .4); return k && ['buy', { pet: k }, k, 'pet']; },
  furnshop: a => { const k = a.hown && some('furn', a, .25); return k && ['buy', { item: k }, k, 'furn']; },
  plantshop: a => { const k = a.hown && pick(SHOP.plant.filter(k => D.FURNITURE[k].price <= a.money * .2 && !has(a, 'furn', k))); return k && ['buy', { item: k }, k, 'furn']; },
};
function* counter(b, s) {
  const a = b.a, w = SELL[s.type]?.(a); if (!w) return; const [act, m, id, kind] = w, n = () => D.LOOKS[kind] ? +(a.look?.[kind] === id) : kind ? +has(a, kind, id) : a.inv?.[id] || 0, had = n(), lc = a.money; b.act(s.id, act, m); yield { wait: rnd(1.2, 4) };
  if (n() > had) { if (kind === 'furn') a.ai.put = [...(a.ai.put || []), id].slice(-6); } else if (!had) b.fail('buy:' + s.type, `ซื้อ ${id} ที่${s.label || s.id}ไม่ได้${a.money < lc ? ' แต่เงินถูกหัก' : ''}`, a.money < lc - 20);
}
// name → { at: where it is found out, ready: can it be done now, run }
const GOALS = {
  walk: { *run(b) { const p = b.spot(); yield { go: ['town', ...p] }; yield { wait: rnd(3, 25) }; } },
  sit: { *run(b) { const s = b.bench(); if (!s) return; yield { st: s.id }; b.act(s.id, 'sit'); yield { wait: b.long('sit') }; } },
  fish: { ready: a => (a.rods || []).length && a.energy > 20, *run(b, few) {
    const a = b.a, p = b.shore(); if (!p) return; yield { go: ['town', ...p] }; const end = Date.now() + b.long('fish') * 1000, skill = Math.min(.96, .8 + (a.ai.n?.fish || 0) * .01); let casts = few ? 2 : 2 + Math.floor(Math.random() ** 1.5 * 7);   // a few casts, then something else
    while (casts-- > 0 && Date.now() < end && a.energy > 10) {
      b.act('water', 'cast'); yield { wait: .3 }; if (!a.cast) { b.fail('cast', 'ยืนริมน้ำแล้วเหวี่ยงเบ็ดไม่ได้'); yield { wait: 3 }; return; }
      yield { till: () => !a.cast || a.cast.state === 'bite', max: 25 }; if (!a.cast) continue; yield { wait: rnd(.25, .8) }; b.act('water', 'reel'); yield { wait: .2 };
      if (a.cast?.state === 'fight') { const end = a.cast.t0 + (a.cast.min || 3000) + rnd(600, 3000); yield { till: () => Date.now() > end, max: 90 }; b.act('water', Math.random() < skill ? 'land' : 'lose'); } else if (a.cast) b.act('water', 'lose', { why: 'cancel' }); yield { wait: rnd(1.5, 6) };
    } } },
  sell: { at: ['fishclub', 'fishclub2'], ready: a => fishOf(a) > 0, *run(b) { const s = b.nearest(near(this.at)); yield standAt(s); yield { wait: rnd(2, 7) }; b.act(s.id, 'sellall'); yield { wait: rnd(1, 4) }; } },
  eat: { at: ['restaurant', 'bakery'], ready: a => a.hunger < 75 && (a.money >= 60 || Q.foodIn(a).length > 0), *run(b) {
    const bag = Q.foodIn(b.a); if (bag.length) { yield { wait: rnd(1, 5) }; for (const k of bag.slice(0, 2)) { b.say({ t: 'use', item: k }); yield { wait: rnd(2, 5) }; } if (b.a.hunger > 60 || b.a.money < 60) return; }   // what is in the bag first
    const s = b.nearest(near(this.at).filter(s => b.open(s.area))); if (!s) return; yield standAt(s);
    for (let i = 0; i < 4 && b.a.hunger < 85; i++) { const L = Object.entries(D.ITEMS).filter(([, x]) => (s.type === 'bakery' ? x.bake : x.menu) && x.eat?.hunger && x.base <= b.a.money * .3).map(([k]) => k); if (!L.length) return; yield { wait: rnd(4.5, 9) }; b.act(s.id, 'eat', { item: pick(L) }); } yield { wait: 1 }; } },
  job: { at: ['toolshop'], ready: a => a.career === 'none' && a.money >= 400, *run(b) {
    const a = b.a, L = JOBS.filter(c => b.open(ST['staff_' + c].area)), c = b.job(L); if (!c) return;
    if (!GR.hasTool(a, c)) { yield standAt(ST.toolshop); yield { wait: rnd(3, 10) }; b.act('toolshop', 'gbuy', { g: c }); yield { wait: 1 }; }
    yield standAt(ST['staff_' + c]); yield { wait: rnd(3, 10) }; b.act('staff_' + c, 'apply', { career: c }); yield { wait: 2 }; } },
  work: { ready: a => JOBS.includes(a.career) && a.energy > 15, *run(b) {   // long at the counter: wait for the next job, do it, come back
    const a = b.a, id = 'staff_' + a.career, end = Date.now() + b.long('work') * 1000;
    while (Date.now() < end && a.energy > 12 && a.career !== 'none') {
      if (!b.open(ST[id].area)) return; yield { st: id }; yield { wait: rnd(4, 20) + Math.max(0, (a.misNext || 0) - Date.now()) / 1000 }; b.say({ t: 'mission', op: 'start', car: a.career, st: id }); yield { wait: 1 };
      if (a.mis) yield* mission(b); else return; yield { st: id }; yield { wait: rnd(30, 180) };
    } } },
  ride: { at: ['ride_carousel', 'ride_ferris', 'ride_coaster'], *run(b) { const s = pick(near(this.at)); yield standAt(s); yield { wait: rnd(1, 4) }; b.act(s.id, 'play'); yield { wait: 1 }; yield { till: () => !b.a.fun || b.a.energy >= 95 && b.a.happy >= 95, max: 240 }; if (b.a.fun) b.say({ t: 'rideoff' }); } },
  // 🛒 into a shop, a look around, then to the counter and something that is really bought (owner, 2 Jan)
  shop: { *run(b) {
    const r = b.room(); if (!r) return; yield { go: r }; if (b.area() !== r[0]) return; const end = Date.now() + b.long('shop') * 1000, s = D.STATIONS.find(s => s.area === r[0] && SELL[s.type]);
    yield { wait: rnd(4, 20) }; if (s && Math.random() < .85) { yield standAt(s); for (let i = 0; i < (Math.random() < .7 ? 1 : 2); i++) { yield { wait: rnd(3, 14) }; yield* counter(b, s); } }
    yield { till: () => Date.now() > end, max: 400 }; } },
  nap: { *run(b) { b.say({ t: 'rest' }); yield { wait: rnd(60, 240) }; b.say({ t: 'rest', on: false }); } },
  // 🛍️ the thing they saved for
  buy: { *run(b) {
    const a = b.a, w = a.ai.want, lc = a.money; if (!w) return; a.ai.want = null; const s = b.nearest(near(WHERE[w.k]).filter(s => b.open(s.area))); if (!s) return; yield standAt(s); yield { wait: rnd(6, 35) };
    if (w.k === 'car') {
      if (D.VEHICLES[w.id].license && !a.licenses.includes('driving')) { b.act(s.id, 'dtest'); yield { wait: rnd(12, 30) }; if (a.dtest) b.act(s.id, 'answer', { ans: answerCar(b) }); yield { wait: 2 }; if (!a.licenses.includes('driving')) { a.ai.want = w; yield { wait: 20 }; return; } }
      b.act(s.id, 'buy', { v: w.id });
    } else if (w.k === 'fit') b.act(s.id, 'outfit', { id: w.id }); else if (w.k === 'pet') b.act(s.id, 'buy', { pet: w.id }); else { b.act(s.id, 'buy', { item: w.id }); a.ai.put = [...(a.ai.put || []), w.id].slice(-6); }
    yield { wait: rnd(2, 6) }; if (!has(a, w.k, w.id)) b.fail('wish:' + w.k, `ซื้อ ${w.id} ไม่ได้ทั้งที่เงินพอ`, a.money < lc - price[w.k](w.id) * .9); } },
  // 🛋️ the new piece finds its place at home
  home: { ready: a => a.hown && a.ai.put?.length, *run(b) {
    const a = b.a; if (!QS.inHouse(b)) {
      const bus = b.nearest(D.STATIONS.filter(s => s.type === 'transit' && s.area === 'town')); yield { st: bus.id }; yield { wait: rnd(1, 4) }; b.say({ t: 'transit', from: bus.id, to: 'home' }); yield { wait: 2 };
      if (!(a.house >= 0) || b.area() !== 'yard' + a.house) return; const d = 'ydoor' + a.house; yield { st: d }; b.say({ t: 'enter', st: d }); yield { wait: 2 }; if (!QS.inHouse(b)) return void b.fail('home', 'กลับถึงบ้านแล้วเข้าประตูบ้านไม่ได้'); }
    const R = D.houseRect(HU.lvOf(a, D.HOME_LV)); for (const k of a.ai.put.splice(0)) for (let i = 0; i < 12 && !(a.fpos?.[k]?.length > 1); i++) { b.say({ t: 'hplace', k, fl: 1, x: rnd(R.x0 + .8, R.x1 - .8), y: rnd(R.y0 + 1.3, 9.4) }); yield { wait: rnd(.8, 2) }; }
    yield { wait: rnd(10, 120) }; yield { go: ['town', ...b.spot()] }; } },
  // 💇 the barber: a new colour or cut every few days; 👗 another outfit of their own, now and then
  hair: { at: ['barber'], ready: a => !(a.ai.hr > Date.now()) && a.money > 1500, *run(b) { const s = ST.barber; yield standAt(s); if (b.area() !== s.area) return; yield { wait: rnd(5, 25) }; yield* counter(b, s); b.a.ai.hr = Date.now() + rnd(8, 120) * 3600e3; } },
  dress: { menu: 1, ready: a => (a.outfits || []).length > 1 && !(a.ai.dr > Date.now()), *run(b) { const a = b.a; yield { wait: rnd(4, 15) }; b.say({ t: 'look', outfit: pick(a.outfits.filter(k => k !== a.outfit)) }); a.ai.dr = Date.now() + rnd(3, 40) * 3600e3; yield { wait: 1 }; } },
  // 📱 windows that open anywhere: found one after another by pressing around
  mail: { menu: 1, ready: a => (a.mail || []).some(x => !x.read || x.gift && !x.got), *run(b) { const a = b.a; yield { wait: rnd(2, 6) }; for (const x of [...(a.mail || [])]) if (x.gift && !x.got && !x.gift.pick) { b.say({ t: 'mailclaim', id: x.id }); yield { wait: rnd(1, 3) }; } b.say({ t: 'mailread' }); } },
  gems: { menu: 1, ready: a => (a.ach || []).some(x => !(a.achGot || []).includes(x)), *run(b) { yield { wait: rnd(2, 6) }; b.say({ t: 'achclaim', id: 'all' }); yield { wait: 1 }; } },
  title: { menu: 1, ready: a => (a.ach || []).length > (a.ai.tn || 0), *run(b) { const a = b.a, L = D.ACHIEVEMENTS.filter(x => a.ach.includes(x.id) && !x.nt).sort((p, q) => q.r - p.r); a.ai.tn = a.ach.length; yield { wait: rnd(4, 15) }; if (L.length) b.say({ t: 'title', id: pick(L.slice(0, 3)).id }); } },
  face: { menu: 1, ready: a => !a.avp || Math.random() < .01, *run(b) { yield { wait: rnd(5, 20) }; b.say({ t: 'avpick', n: Math.floor(Math.random() * 16), b: Math.floor(Math.random() * 8) }); } },
  gift: { menu: 1, ready: (a, day) => a.ai.gift !== day, *run(b) { b.a.ai.gift = b.day(); yield { wait: rnd(2, 6) }; b.say({ t: 'n3' }); yield { wait: 2 }; b.say({ t: 'ev7' }); yield { wait: 1 }; } },
  gacha: { menu: 1, ready: (a, day) => a.ai.spin !== day || (a.inv?.gticket || 0) > 0 || (a.gems || 0) >= GACHA.COST * (1.5 - a.ai.taste.luck), *run(b) {
    const a = b.a; b.say({ t: 'gacha', op: 'look' }); yield { wait: rnd(3, 8) }; if (a.ai.spin !== b.day()) { a.ai.spin = b.day(); b.say({ t: 'gacha', op: 'spin' }); yield { wait: rnd(4, 8) }; }
    for (let i = 0; i < 5 && ((a.inv?.gticket || 0) > 0 || (a.gems || 0) >= GACHA.COST); i++) { b.say({ t: 'gacha', op: 'pull', n: 1 }); yield { wait: rnd(4, 9) }; if (Math.random() > a.ai.taste.luck) break; } } },
  egg: { menu: 1, ready: a => (a.inv?.petegg || 0) > 0, *run(b) { yield { wait: rnd(2, 6) }; b.say({ t: 'use', item: 'petegg' }); yield { wait: 2 }; } },
  // things that are found out by going there
  car: { at: WHERE.car }, fit: { at: WHERE.fit }, pet: { at: WHERE.pet }, furn: { at: WHERE.furn },
};
const QS = require('./matequests'), Q = QS(GOALS); Object.assign(GOALS, Q.GOALS);
module.exports = { GOALS, JOBS, SELL, helps: Q.helps, foodIn: Q.foodIn, SHOP, ST, fishOf, has, price, wish, mission };
