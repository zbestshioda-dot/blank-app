'use strict';
// 🌱 what a newcomer of the town itself (town_mates.js) does like any newcomer: the first steps, the three signs, greeting people, the main story, medicine when ill. Goals of the same kind as mategoals.js (which joins them in).
// A step that does not work again and again is told to the admins (b.oops → town_mates.js 🐞).
const D = require('./data'), OB = require('./onboard'), NX = require('./nextgoal'), MS = require('./mainstory'), { REACH } = require('./befriend');
const rnd = (a, b) => a + Math.random() * (b - a), pick = L => L[Math.floor(Math.random() * L.length)], H = 3600e3, MED = Object.keys(D.ITEMS).filter(k => D.ITEMS[k].pharmacy), LIFE = ['fish', 'fish', 'job', 'job', 'home', 'pet', 'folk', 'veg'];
const inHours = (h, w) => !w || (w[0] < w[1] ? h >= w[0] && h < w[1] : h >= w[0] || h < w[1] % 24), held = (a, k) => a.inv?.[k] || 0;
// what in the bag (or on the pharmacy's shelf) helps: a cure for what they have, else something for a low health
const helps = (a, id) => { const x = D.ITEMS[id]; return (a.dz || []).length ? (x?.cures || []).some(d => a.dz.includes(d)) : a.health < 45 && x?.eat?.health >= 15; };
const foodIn = a => Object.keys(a.inv || {}).filter(k => a.inv[k] > 0 && D.ITEMS[k]?.eat?.hunger >= 8 && D.ITEMS[k].kind !== 'crop' && !D.ITEMS[k].dayMax);
// where a dish or a drink can be bought to carry: [shop type, command]
const soldAt = id => D.CSTORE.items.includes(id) ? 'cstore' : D.ITEMS[id]?.menu ? 'restaurant' : D.ITEMS[id]?.bake ? 'bakery' : '', shops = t => D.STATIONS.filter(s => s.type === t);
module.exports = GOALS => {
  // up to somebody of the town who walks about, or to the counter they stand behind. true = there
  function* meet(b, fid) {
    const def = b.def(fid); if (!def) return false; if (def.desk) { const s = def.sts.map(id => b.st(id)).find(s => s && b.open(s.area)); if (!s) return false; yield { st: s.id }; return b.area() === s.area; }
    for (let i = 0; i < 6; i++) { const n = b.npc(fid); if (!n || n.away || !b.open(n.area)) return false; if (b.area() === n.area && Math.hypot(n.x - b.a.x, n.y - b.a.y) < 3) return true; yield { go: [n.area, n.x, n.y], close: 2.2, max: i ? 12 : 120 }; }
    return false;
  }
  // still beside them? (they walk on while one reads; the server asks for befriend.js REACH)
  const beside = (b, fid) => { const def = b.def(fid), n = b.npc(fid); return !!def && (def.desk ? def.sts.some(id => b.st(id)?.area === b.area()) : !!n && !n.away && b.area() === n.area && Math.hypot(n.x - b.a.x, n.y - b.a.y) < REACH); };
  const stands = (b, id) => { const s = b.st(id); return !!s && b.area() === s.area && Math.hypot(s.x - b.a.x, s.y - b.a.y) < (s.r || 1.3) + 1.5; };
  function* carry(b, id, n) {   // buy it to take away
    const t = soldAt(id), s = t && shops(t).filter(s => b.open(s.area)), q = s?.length && b.nearest(s); if (!q || b.a.money < D.ITEMS[id].base * 1.4 * n) return; yield { st: q.id }; yield { wait: rnd(3, 9) }; b.act(q.id, 'buy', { item: id, qty: n }); yield { wait: rnd(1, 3) };
  }
  const at = (id, a, m) => function* (b) { yield { st: id }; if (!stands(b, id)) return 'no'; yield { wait: rnd(2, 8) }; b.act(id, a, typeof m === 'function' ? m() : m); yield { wait: rnd(3, 9) }; };
  const own = k => function* (b) { const g = GOALS[k]; if (g.ready && !g.ready(b.a, b.day())) return 'no'; return yield* g.run(b); };   // 'no' = not now (tired, no fish): the sign is not to blame
  const PROOF = { task: a => a.stats?.jobDone, 'q.fish': a => a.stats?.fish, 'q.eat': a => [a.cd?.eat, a.cd?.use], 'q.sell': (a, b) => b.fish(), ride: a => a.stats?.rides, hired: a => a.career, story: (a, b) => [b.ms().ch, b.ms().st],
    folktalk: a => Object.values(a.folk || {}).reduce((s, f) => s + (f.p || 0), 0), hplace: a => a.fpos, plant: a => Math.max(0, ...Object.values(a.ycrops || {}).map(c => c[1] || 0)) };   // it really got done (a job that ran out of time, a fish that got away, a shop that was shut, somebody who had walked on count for nobody): only then is a sign that did not move a bug
  // 🪧 a sign → how it is done
  const DO = { fish2: own('fish'), fish3: own('fish'), sell: own('sell'), eat: own('eat'), chat: own('chat'), job: own('job'), work1: own('work'), work2: own('work'), story: own('story'), veg: b => GOALS.farm.run(b),
    *egg(b) { yield { wait: rnd(4, 15) }; b.say({ t: 'nb.eggname', name: pick(['โมจิ', 'ข้าวปั้น', 'ถุงทอง', 'มะลิ', 'ปุยฝ้าย', 'เต้าหู้', 'ไข่ตุ๋น', 'โกโก้', 'ส้มจี๊ด', 'บัวลอย', 'ทองดี', 'ชาไทย', 'มันม่วง', 'นมเย็น']) }); yield { wait: 1 }; },
    *furn(b) { const a = b.a, k = (a.furniture || []).find(k => NX.GIFTS.includes(k.split('#')[0]) && !(a.fpos?.[k]?.length > 1)); if (k && !(a.ai.put || []).includes(k)) a.ai.put = [...(a.ai.put || []), k]; if (a.ai.put?.length) yield* GOALS.home.run(b); },
    *home(b) { b.a.ai.put ||= []; yield* GOALS.home.run(b); },
    pray: at('wat_pray', 'pray'), siamsi: at('wat_siamsi', 'shake'), tarot: at('fortune', 'read', () => ({ topic: pick(Object.keys(D.FORTUNE.topics)), bd: Math.floor(Math.random() * 7) })), ride: own('ride') };
  return { MED, helps, foodIn, soldAt, GOALS: {
    first: { ready: a => OB.on(a) && a.ob.v === 2, *run(b) {
      const a = b.a; if (!a.ob.s && !a.ob.w) { yield { wait: rnd(4, 15) }; b.say({ t: 'way', k: pick(LIFE) }); yield { wait: 1.5 }; if (!OB.on(a) || b.area() !== 'town') return; }
      const s = a.ob.s || 0, st = OB.FISH[s]; if (!st) return;
      if (st.id === 'pier') { yield { st: 'pier_l1' }; yield { wait: 2 }; } else if (st.id === 'fish') yield* GOALS.fish.run(b, 1); else if (b.fish()) { a.ai.know.sell = 1; yield* GOALS.sell.run(b); } else yield* GOALS.fish.run(b, 1);
      if (OB.on(a) && (a.ob.s || 0) === s) b.fail('first:' + st.id, `เควสผู้เล่นใหม่ "${st.text}" ทำแล้วไม่ผ่าน`); } },
    sign: { ready: a => !!a.nx && !a.nx.off && !(a.ai.sg > Date.now()) && (!!DO[a.nx.g] || a.nx.o.some(k => DO[k])), *run(b) {
      const a = b.a, x = a.nx; yield { wait: rnd(2, 8) }; if (x.bx) { b.say({ t: 'next', op: 'box', i: Math.floor(Math.random() * 3) }); yield { wait: 3 }; }
      if (!DO[x.g]) { b.say({ t: 'next', op: 'pick', i: x.o.indexOf(pick(x.o.filter(k => DO[k]))) }); yield { wait: 1 }; } const g = x.g, k = x.k, p = x.p, did = PROOF[NX.GOALS[g]?.ev], now = () => JSON.stringify(did(a, b)), was = did && now(); if (!DO[g]) return;
      if (g === 'job') a.ai.know.job = a.ai.know.work = 1; if (g === 'sell') a.ai.know.sell = 1; const no = yield* DO[g](b); yield { wait: 1 };
      if (x.g === g && x.k === k && x.p === p) { a.ai.sg = Date.now() + rnd(3, 15) * 60e3; if (no !== 'no' && (!did || now() !== was)) b.fail('sign:' + g, `ป้ายเป้าหมาย "${NX.GOALS[g].t}" ทำแล้วไม่นับ`); if (Math.random() < .5) { const i = x.o.findIndex(k => k !== g && DO[k]); if (i >= 0) b.say({ t: 'next', op: 'pick', i }); } } } },
    chat: { *run(b) { const L = b.folk(); for (const n of L.slice(0, Math.random() < .7 ? 1 : 2)) { if (!(yield* meet(b, n.fid))) continue; yield { wait: rnd(.5, 2) }; if (!beside(b, n.fid) && !(yield* meet(b, n.fid))) continue; b.say({ t: 'npctalk', id: n.id }); yield { wait: rnd(5, 20) }; } } },
    // 📕 the main story, a step or a few at a time
    story: { ready: a => !a.ms?.end && !(a.ai.st > Date.now()), *run(b) {
      const a = b.a, ms = b.ms(), later = min => { a.ai.st = Date.now() + min * 60e3; }; let n = 1 + Math.floor(Math.random() * 4);
      while (n-- > 0) {
        const ch = ms.ch, i = ms.st, s = MS.CH[ch]?.steps[i]; if (!s || ms.end) return; const key = `story:${ch}:${i}`; b.say({ t: 'ms', a: 'view' }); yield { wait: 1 };
        if (s.k === 'do') { const how = { fish: own('fish'), jobDone: own('work'), pray: DO.pray, merit: DO.pray }[s.stat], left = () => s.n - ((a.stats?.[s.stat] || 0) - (ms.bv || 0)); if (!how) return later(600); if (left() > 0) yield* how(b); if (left() > 0) return later(rnd(2, 20)); }
        if (s.k === 'give' && held(a, s.item) < s.n) { yield* carry(b, s.item, s.n - held(a, s.item)); if (held(a, s.item) < s.n) return later(rnd(60, 600)); }   // (nobody sells it: another day)
        if (s.k === 'go') { if (!inHours(b.hour(), s.h)) return later(rnd(5, 25)); yield { st: s.at }; } else if (s.npc && !(yield* meet(b, s.npc))) return later(rnd(10, 40));
        const need = s.npc && s.k !== 'choice'; if (need) { const n = b.npc(s.npc); if (n) b.say({ t: 'npctalk', id: n.id }); }   // like a player: says hello, so they stand still
        for (let j = 0; j < 6 && ms.ch === ch && ms.st === i; j++) { yield { wait: rnd(2, 9) }; if (need && !beside(b, s.npc) && !(yield* meet(b, s.npc)) || s.k === 'go' && !(stands(b, s.at) && inHours(b.hour(), s.h))) return later(rnd(5, 25)); b.say({ t: 'ms', a: 'adv', ...(s.k === 'choice' ? { c: Math.floor(Math.random() * s.opts.length) } : {}) }); yield { wait: .8 }; if (s.k !== 'choice' && j > 1) break; }
        if (ms.ch === ch && ms.st === i) { later(rnd(20, 90)); return void b.fail(key, `เนื้อเรื่องหลัก บท ${ch + 1} ขั้นที่ ${i + 1} ไปต่อไม่ได้`); }
        yield { wait: rnd(8, 30) };   // reads
      } } },
    // 💊 ill or hurt: what the bag has, else the hospital's pharmacy, else a nurse, else rest
    cure: { ready: a => ((a.dz || []).length > 0 || a.health < 45) && !(a.ai.cu > Date.now()), *run(b) {
      const a = b.a, use = function* () { for (const k of Object.keys(a.inv || {}).filter(k => a.inv[k] > 0 && helps(a, k)).slice(0, 2)) { yield { wait: rnd(1, 4) }; b.say({ t: 'use', item: k }); yield { wait: 1 }; } }, ill = () => (a.dz || []).length > 0 || a.health < 45;
      yield* use(); if (!ill()) return; a.ai.cu = Date.now() + rnd(4, 10) * 60e3; const buy = MED.filter(k => helps(a, k) && D.ITEMS[k].base <= a.money), rich = a.money > 6000;
      if (buy.length || rich) { yield { st: 'hospital' }; if (b.area() === 'r_hospital') { yield { wait: rnd(3, 9) }; const k = buy.length && pick(buy); if (k) { const had = held(a, k); b.act('hospital', 'medbuy', { item: k }); yield { wait: 1.5 }; if (held(a, k) <= had) b.fail('med:' + k, `ซื้อ${D.ITEMS[k].name}ที่โรงพยาบาลไม่ได้`); yield* use(); } else b.act('hospital', 'heal'); yield { wait: 2 }; } }
      if (ill()) yield* GOALS.nap.run(b); } },
  } };
};
Object.assign(module.exports, { inHours });
