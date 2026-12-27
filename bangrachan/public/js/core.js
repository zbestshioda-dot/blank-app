// กติกาเกมล้วนๆ ไม่แตะหน้าจอ: รันใน node ได้ · ศึกอยู่ battle.js
// ทุกคำสั่งคืน { ok, msg } · ok=false = ไม่เปลี่ยนอะไรเลย
(root => {
const D = typeof module !== 'undefined' ? require('./data.js') : root.D;
const E = typeof module !== 'undefined' ? require('./events.js') : root.EVENTS;
const C = { rnd: Math.random };
const no = C.no = msg => ({ ok: false, msg }), yes = C.yes = (msg, x) => ({ ok: true, msg, ...x });
const pick = C.pick = a => a[Math.floor(C.rnd() * a.length)];
C.day = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

const hero = () => ({ lv: 1, st: 0, sh: 0, eq: {}, bond: 0 });
C.fresh = (now = Date.now()) => ({
  v: 2, t: now, me: { n: '', f: 0, o: 'farm' }, lv: 1, xp: 0, stage: 0, star: {},
  res: { rice: 60, wood: 40, iron: 20, herb: 10, coin: 60, honor: 0, scrap: 0, cloth: 0 },
  bld: { hall: 1, field: 1, yard: 1, mine: 1, garden: 1, wall: 1, forge: 1, store: 1 }, jobs: [], post: {}, fx: {}, prop: {},
  heroes: { kham: hero(), chang: hero(), lamduan: hero() }, team: ['kham', 'chang', 'lamduan'],
  items: [], nid: 1, use: { potion: 2, bomb: 1 }, pets: {}, pet: '', pity: 0, pulls: 0, free10: 1,
  day: '', did: {}, got: {}, ev: { day: '', id: '', done: 0, seen: [], next: null }, sell: { k: '', n: 0 }, guide: 0, seen: {}, flag: {}, cnt: {}, opt: { mute: 0, music: 1, auto: 0, fast: 0 },
  log: { born: now, sess: [], mark: {}, ask: {} },
});

// เซฟที่ขาดช่อง: เติมช่องใหม่ให้ ไม่ลบของเดิม
C.load = (o, now = Date.now()) => {
  if (!o || typeof o !== 'object' || o.v !== 2 || !o.res || !o.heroes) return null;
  const s = C.fresh(now), out = { ...s, ...o };
  for (const k of ['me', 'res', 'bld', 'use', 'opt', 'ev', 'log', 'sell']) out[k] = { ...s[k], ...o[k] };
  for (const k in out.res) if (!Number.isFinite(out.res[k]) || out.res[k] < 0) out.res[k] = 0;
  for (const k in out.heroes) if (!D.H[k]) delete out.heroes[k]; else out.heroes[k] = { ...hero(), ...out.heroes[k] };
  out.team = (Array.isArray(out.team) ? out.team : []).filter((h, i, a) => out.heroes[h] && a.indexOf(h) === i).slice(0, 5); if (!out.team.length) out.team = Object.keys(out.heroes).slice(0, 1);
  out.items = (Array.isArray(out.items) ? out.items : []).filter(i => D.I[i.id]); if (!Array.isArray(out.jobs)) out.jobs = [];
  return out;
};

const can = C.can = (s, c) => Object.keys(c).every(k => s.res[k] >= c[k]);
const pay = C.pay = (s, c) => { for (const k in c) s.res[k] -= c[k]; };
const gain = C.gain = (s, g) => { for (const k in g) s.res[k] = Math.max(0, (s.res[k] || 0) + g[k]); };
C.lack = (s, c) => Object.keys(c).filter(k => s.res[k] < c[k]).map(k => D.RES[k]).join(' ');
const short = (s, c) => no('ยังขาด' + C.lack(s, c));

// ---------- เลเวลค่าย: เปิดช่องคนประจำอาคาร ----------
C.xpNeed = lv => Math.round(40 * Math.pow(lv, 1.75));
C.addXp = (s, n) => { s.xp += n; while (s.xp >= C.xpNeed(s.lv)) { s.xp -= C.xpNeed(s.lv); s.lv++; s.res.coin += 20 * s.lv; s.up = (s.up || 0) + 1; } };
C.count = (s, k, n = 1) => { s.did[k] = (s.did[k] || 0) + n; s.cnt[k] = (s.cnt[k] || 0) + n; };
C.newDay = (s, now) => { const d = C.day(now); if (s.day === d) return false; s.day = d; s.did = {}; s.got = {}; for (const id in s.post) if (s.heroes[s.post[id]]) s.heroes[s.post[id]].bond++; return true; };
C.claimDaily = (s, id) => { const q = D.DAILY.find(x => x.id === id);
  if (id === 'all') { if (s.got.all || !D.DAILY.every(x => s.got[x.id])) return no('รับงานย่อยให้ครบก่อน'); s.got.all = 1; s.res.honor += 18; return yes('ครบทั้งวัน ได้เกียรติ 18'); }
  if (!q || s.got[id] || (s.did[id] || 0) < q.need) return no('งานนี้ยังไม่ครบ');
  s.got[id] = 1; s.res.honor += 8; C.addXp(s, 15 + s.lv * 3); return yes('ได้เกียรติ 8'); };

// ---------- ค่าย ----------
C.posts = s => [2, 4, 7, 10, 13].filter(l => s.lv >= l).length;
C.postBonus = (s, b) => { const h = s.post[b]; return !h ? 0 : D.JOB[h] !== b ? .05 : D.H[h].r === 1 ? .2 : .12; };
C.setPost = (s, b, id) => { if (!D.BLD[b] || !D.BLD[b].make) return no('อาคารนี้ไม่ต้องมีคนประจำ'); if (!id) { delete s.post[b]; return yes('ให้กลับไปพัก'); } if (!s.heroes[id]) return no('ยังไม่มีคนนี้');
  if (!s.post[b] && Object.keys(s.post).filter(k => s.post[k] !== id).length >= C.posts(s)) return no('ช่องคนประจำเต็ม เลเวลค่ายสูงขึ้นจะได้เพิ่ม'); for (const k in s.post) if (s.post[k] === id) delete s.post[k]; s.post[b] = id; return yes(D.H[id].n + 'ไปประจำ' + D.BLD[b].n); };
C.petFx = (s, k) => Object.keys(s.pets).reduce((a, p) => a + (C.petStage(s.pets[p]) > 0 && D.PET[p].fx[k] || 0), 0);
C.rate = (s, b) => { const m = D.BLD[b].make, lv = s.bld[b]; return m ? m[1] * lv * Math.pow(1.13, lv - 1) * (1 + C.postBonus(s, b) + (s.fx[m[0]] || 0) + C.petFx(s, m[0])) : 0; };
C.tapGain = (s, r) => { const w = D.WORK[r]; return Math.max(1, Math.round(w.tap + C.rate(s, w.b) * 3)); };
C.tap = (s, r) => { if (!D.WORK[r]) return no(''); if ((s.did.tap || 0) >= D.TAPS) return no('วันนี้ลงแรงเต็มที่แล้ว ปล่อยให้ค่ายทำต่อ'); const crit = C.rnd() < .06, n = C.tapGain(s, r) * (crit ? 5 : 1); s.res[r] += n; C.count(s, 'tap'); C.addXp(s, .5); return yes('', { n, crit }); };
C.bldCost = (b, lv) => { const o = {}, c = D.BLD[b].cost; for (const k in c) o[k] = Math.round(c[k] * lv * Math.pow(2.05, lv - 1)); return o; };
C.bldCap = (s, b) => b === 'hall' ? Math.min(D.MAXB, 3 + Math.floor(s.stage * .7)) : Math.min(D.MAXB, s.bld.hall + 1);
// เวลาก่อสร้าง (วินาที) เพื่อขึ้นถึงขั้น lv · GDD 4.5
C.bldTime = lv => { const P = [[2, 5], [5, 60], [10, 600]]; for (let i = 1; i < P.length; i++) if (lv <= P[i][0]) { const [a, x] = P[i - 1], [b, y] = P[i]; return Math.round(x * Math.pow(y / x, Math.max(0, lv - a) / (b - a))); } return 600; };
C.job = (s, b) => s.jobs.find(j => j.b === b);
C.upBld = (s, b, now = s.t) => { if (!D.BLD[b]) return no(''); const lv = s.bld[b];
  if (C.job(s, b)) return no('กำลังสร้างอยู่'); if (lv >= D.MAXB) return no('ถึงขั้นสูงสุดของตัวทดลองแล้ว');
  if (lv >= C.bldCap(s, b)) return no(b === 'hall' ? 'ชนะศึกเพิ่มก่อน จึงขยายศาลาได้' : 'ต้องขยายศาลากลางค่ายก่อน');
  if (s.jobs.length >= D.CREW) return no('ช่างทั้งสองชุดยังไม่ว่าง'); const c = C.bldCost(b, lv); if (!can(s, c)) return short(s, c);
  pay(s, c); s.jobs.push({ b, t0: now, end: now + C.bldTime(lv + 1) * 1e3 }); C.count(s, 'up'); return yes('เริ่มสร้าง' + D.BLD[b].n); };
C.form = s => { let i = 0; while (i < 2 && s.bld.hall >= D.FORM[i + 1][0]) i++; return i; };
C.offCap = s => (4 + (s.bld.store - 1) * 12 / 29) * 3600 * (1 + C.petFx(s, 'store') + (s.fx.store || 0));

// เวลาเดิน: ผลิตเต็ม 100% จนยุ้งเต็ม · อาคารที่สร้างเสร็จระหว่างนั้นนับขั้นใหม่ทันที
C.tick = (s, now = Date.now()) => { const away = (now - s.t) / 1000; if (!(away > 0)) { s.t = now; return null; } let left = C.offCap(s), at = s.t; const got = {}, done = [];
  const run = to => { const dt = Math.min(left, (to - at) / 1000); at = to; if (dt <= 0) return; left -= dt; for (const b in D.BLD) { const m = D.BLD[b].make; if (m) { const n = C.rate(s, b) * dt; s.res[m[0]] += n; got[m[0]] = (got[m[0]] || 0) + n; } } };
  for (const j of [...s.jobs].sort((a, b) => a.end - b.end)) if (j.end <= now) { run(Math.max(at, j.end)); s.jobs = s.jobs.filter(x => x !== j); const f = C.form(s); s.bld[j.b]++; C.addXp(s, 8 + s.bld[j.b] * 6); done.push({ b: j.b, lv: s.bld[j.b], form: C.form(s) > f }); }
  run(now); s.t = now; return away > 120 || done.length ? { away, got, done, full: left <= 0 } : null; };

// พ่อค้าเร่: วันละ 2 รอบ รอบละ 3 ครั้ง ราคาต่ำ
C.sellSlot = now => C.day(now) + (new Date(now).getHours() < 12 ? 'a' : 'b');
C.sellAmt = (s, r) => { const b = D.WORK[r].b; return { take: Math.round(20 + C.rate(s, b) * 900), coin: Math.round(8 + C.rate(s, 'hall') * 600) }; };
C.sellLeft = (s, now = s.t) => s.sell.k === C.sellSlot(now) ? 3 - s.sell.n : 3;
C.sellRes = (s, r, now = s.t) => { if (!D.WORK[r]) return no(''); if (C.sellLeft(s, now) < 1) return no('พ่อค้าเร่ไปแล้ว มาใหม่รอบหน้า'); const x = C.sellAmt(s, r); if (s.res[r] < x.take) return no(D.RES[r] + 'ยังไม่พอขาย'); if (s.sell.k !== C.sellSlot(now)) s.sell = { k: C.sellSlot(now), n: 0 }; s.sell.n++; s.res[r] -= x.take; s.res.coin += x.coin; return yes('ขายได้เบี้ย ' + x.coin); };

// ---------- เรื่องในค่าย: วันละ 1 เรื่อง ผลเห็นวันถัดไป ----------
C.event = (s, now = s.t) => { const d = C.day(now); if (s.stage < 2) return null; if (s.ev.day !== d && !s.ev.next) { const l = E.filter(x => !s.ev.seen.includes(x.id)); if (!l.length) return null; s.ev.day = d; s.ev.id = l[0].id; s.ev.done = 0; } return s.ev.day === d && !s.ev.done ? E.find(x => x.id === s.ev.id) : null; };
C.eventPick = (s, i, now = s.t) => { const e = C.event(s, now), o = e && e.o[i]; if (!o) return no(''); const c = C.scale(s, o.cost); if (!can(s, c)) return short(s, c); pay(s, c); s.ev.done = 1; s.ev.seen.push(e.id); s.ev.next = { id: e.id, i, day: C.day(now) }; return yes(o.r); };
C.eventResult = (s, now = s.t) => { const n = s.ev.next; if (!n || n.day === C.day(now)) return null; const o = E.find(x => x.id === n.id).o[n.i], g = C.scale(s, o.g); s.ev.next = null; gain(s, g); for (const k in o.fx) s.fx[k] = (s.fx[k] || 0) + o.fx[k]; if (o.prop) s.prop[o.prop] = 1; return { n: E.find(x => x.id === n.id).n, t: o.next, g, fx: o.fx }; };
// เลขในเหตุการณ์ = "นาทีของการผลิต" ยกเว้นเกียรติ
C.scale = (s, g = {}) => { const o = {}; for (const k in g) { const b = Object.keys(D.BLD).find(x => D.BLD[x].make && D.BLD[x].make[0] === k); o[k] = b ? Math.round(g[k] * 60 * C.rate(s, b)) : g[k]; } return o; };

// ---------- นักรบ ----------
C.heroCap = s => 4 + s.bld.hall * 2;
C.heroCost = lv => ({ rice: Math.round(22 * Math.pow(lv, 2.5)), coin: Math.round(9 * Math.pow(lv, 2.45)) });
C.upHero = (s, id) => { const h = s.heroes[id]; if (!h) return no('ยังไม่มีคนนี้'); if (h.lv >= C.heroCap(s)) return no('เต็มเพดานแล้ว ขยายศาลากลางค่ายก่อน');
  const c = C.heroCost(h.lv); if (!can(s, c)) return short(s, c); pay(s, c); h.lv++; C.count(s, 'up'); C.addXp(s, 3 + h.lv); return yes(D.H[id].n + ' เลเวล ' + h.lv); };
C.resetHero = (s, id) => { const h = s.heroes[id]; if (!h || h.lv < 2) return no('ยังไม่มีเลเวลให้คืน'); for (let l = 1; l < h.lv; l++) gain(s, C.heroCost(l)); h.lv = 1; return yes('คืนข้าวและเบี้ยครบทุกหน่วย'); };
C.starNeed = st => [1, 2, 4, 6, 10][st] || 0;
C.starUp = (s, id) => { const h = s.heroes[id]; if (!h || h.st >= 5) return no('ดาวเต็มแล้ว'); const n = C.starNeed(h.st); if (h.sh < n) return no('ต้องมีตรา ' + n + ' ดวง'); h.sh -= n; h.st++; return yes(D.H[id].n + ' ' + h.st + ' ดาว'); };
C.itemStat = it => { const d = D.I[it.id], m = D.QUAL[it.q].m * (1 + .12 * it.up); return { atk: Math.round(d.atk * m), hp: Math.round(d.hp * m), def: Math.round(d.def * m) }; };
C.itemOf = (s, u) => s.items.find(i => i.u === u);
C.gifts = (s, id) => Object.values(s.heroes[id].eq).map(u => C.itemOf(s, u)).filter(i => i && i.gift).map(i => i.gift);
C.stat = (s, id) => { const d = D.H[id], h = s.heroes[id], g = (1 + .13 * (h.lv - 1)) * Math.pow(1.018, h.lv - 1) * (1 + .18 * h.st); let hp = d.hp * g, atk = d.atk * g, def = d.def + h.lv * .8;
  for (const k in h.eq) { const it = C.itemOf(s, h.eq[k]); if (it) { const x = C.itemStat(it); hp += x.hp; atk += x.atk; def += x.def; } }
  return { hp: Math.round(hp * (1 + .03 * (s.bld.wall - 1)) * (1 + (s.fx.hp || 0))), atk: Math.round(atk * (1 + .03 * (s.bld.forge - 1)) * (1 + (s.fx.atk || 0))), def: Math.round(def), iv: d.iv }; };
C.bonds = team => { const n = {}; for (const id of team) { const k = D.H[id].home; n[k] = (n[k] || 0) + 1; } return Object.keys(n).filter(k => D.BOND[k] && n[k] >= D.BOND[k].need); };
C.power = (s, team = s.team) => { let p = 0; for (const id of team) { const x = C.stat(s, id); p += x.atk * 5 / x.iv + x.hp * .55 * (1 + x.def / 100); } for (const b of C.bonds(team)) p *= 1 + (D.BOND[b].atk + D.BOND[b].hp) / 2; return Math.round(p / 3); };
C.toggleTeam = (s, id) => { if (!s.heroes[id]) return no('ยังไม่มีคนนี้'); const i = s.team.indexOf(id); if (i >= 0) { if (s.team.length < 2) return no('ต้องเหลืออย่างน้อย 1 คน'); s.team.splice(i, 1); return yes('พักรบ'); }
  if (s.team.length >= 5) return no('ทีมเต็ม 5 คนแล้ว ให้ใครพักก่อน'); s.team.push(id); return yes('เข้าทีม'); };
C.bestTeam = s => { const all = Object.keys(s.heroes).sort((a, b) => C.power(s, [b]) - C.power(s, [a])), t = [], first = r => { const x = all.find(i => D.H[i].role === r && !t.includes(i)); if (x) t.push(x); };
  first('guard'); first('heal'); first('shoot'); for (const i of all) if (t.length < 5 && !t.includes(i) && D.H[i].role !== 'heal') t.push(i); for (const i of all) if (t.length < 5 && !t.includes(i)) t.push(i); s.team = t; return yes('จัดทีมให้แล้ว'); };

// ---------- รวมพล ----------
C.give = (s, id) => { if (s.heroes[id]) { s.heroes[id].sh++; return 'dup'; } s.heroes[id] = hero(); if (s.team.length < 5) s.team.push(id); return 'new'; };
C.STORY_HERO = { 0: 'taen', 2: 'chot', 4: 'in', 9: 'phanrueang' }; // ได้ฟรีตามบท จึงไม่ออกจากการสุ่มจนกว่าจะได้แล้ว
C.pull = (s, n) => { const free = n === 10 && s.free10, cost = n === 10 ? D.PULL10 : D.PULL; if (n !== 1 && n !== 10) return no('');
  if (!free && s.res.honor < cost) return no('เกียรติไม่พอ ได้จากด่านใหม่และงานประจำวัน'); if (free) s.free10 = 0; else s.res.honor -= cost; const out = [];
  for (let i = 0; i < n; i++) { s.pity++; s.pulls++; const x = C.rnd() * 100, sure = s.pity >= D.PITY, r = sure || x < D.RATE[3] ? 3 : x < D.RATE[3] + D.RATE[2] ? 2 : 1; if (r === 3) s.pity = 0;
    let l = D.HERO.filter(h => h.r === r && (s.heroes[h.id] || !Object.values(C.STORY_HERO).includes(h.id))); const nw = l.filter(h => !s.heroes[h.id]); if (sure && nw.length) l = nw; const id = pick(l).id; out.push({ id, r, how: C.give(s, id) }); }
  C.addXp(s, 3 * n); return yes('', { out }); };

// ---------- ตีของ ----------
C.craft = (s, id, hits, by) => { const d = D.I[id]; if (!d) return no(''); if (s.stage < D.TIER_OPEN[d.t]) return no('ชนะศึกด่าน ' + D.TIER_OPEN[d.t] + ' ก่อน'); if (s.items.length >= 80) return no('คลังเต็ม หลอมของเก่าก่อน');
  if (!can(s, d.cost)) return short(s, d.cost); pay(s, d.cost); const q = hits >= 5 ? 2 : hits >= 3 ? 1 : 0, it = { u: s.nid++, id, q, up: 0, by: by || s.me.n }; if (d.t >= 3) it.gift = pick(Object.keys(D.GIFT)); s.items.push(it); C.count(s, 'craft'); C.addXp(s, 12 * d.t * d.t); return yes(d.n + ' ' + D.QUAL[q].n, { it }); };
C.regiftCost = () => ({ scrap: 10, coin: 150 });
C.regift = (s, u) => { const it = C.itemOf(s, u), c = C.regiftCost(); if (!it || !it.gift) return no(''); if (!can(s, c)) return short(s, c); pay(s, c); it.offer = pick(Object.keys(D.GIFT).filter(g => g !== it.gift)); return yes('ได้แบบใหม่มาให้เลือก'); };
C.regiftTake = (s, u, take) => { const it = C.itemOf(s, u); if (!it || !it.offer) return no(''); if (take) it.gift = it.offer; delete it.offer; return yes(take ? 'เปลี่ยนเป็น ' + D.GIFT[it.gift].n : 'เก็บของเดิมไว้'); };
C.make = (s, k) => { const d = D.USE[k]; if (!d) return no(''); if (!can(s, d.cost)) return short(s, d.cost); pay(s, d.cost); s.use[k]++; C.addXp(s, 4); return yes('ได้' + d.n + ' 1 ชิ้น'); };
C.enhCost = it => { const t = D.I[it.id].t, m = Math.pow(3, t - 1) * (it.up + 1); return { iron: Math.round(18 * m), coin: Math.round(14 * m), scrap: Math.ceil(t * (it.up + 1) / 2) }; };
C.enhance = (s, u) => { const it = C.itemOf(s, u); if (!it) return no(''); if (it.up >= 10) return no('ลับจนสุดแล้ว'); const c = C.enhCost(it); if (!can(s, c)) return short(s, c); pay(s, c); it.up++; C.addXp(s, 4 * D.I[it.id].t); return yes(D.I[it.id].n + ' +' + it.up); };
C.wearer = (s, u) => Object.keys(s.heroes).find(h => Object.values(s.heroes[h].eq).includes(u));
C.fits = (id, it) => !D.I[it.id].role || D.I[it.id].role === D.H[id].role;
C.equip = (s, id, u) => { const it = C.itemOf(s, u), h = s.heroes[id]; if (!it || !h) return no(''); if (!C.fits(id, it)) return no('อาวุธนี้ของสาย' + D.ROLE[D.I[it.id].role]); const sl = D.I[it.id].slot, w = C.wearer(s, u); if (w) delete s.heroes[w].eq[sl]; h.eq[sl] = u; return yes('ใส่' + D.I[it.id].n + 'แล้ว'); };
C.unequip = (s, id, sl) => { delete s.heroes[id].eq[sl]; return yes('ถอดแล้ว'); };
C.melt = (s, u) => { const it = C.itemOf(s, u); if (!it) return no(''); if (C.wearer(s, u)) return no('มีคนใส่อยู่ ถอดก่อน'); const c = D.I[it.id].cost, g = {}; for (const k in c) g[k] = Math.floor(c[k] * .4); gain(s, g); s.items = s.items.filter(x => x !== it); return yes('หลอมคืนได้ 40%'); };
// ช่องที่ยังว่าง (หรือของต่ำขั้นกว่า) ของคนในทีม ซึ่งตีของให้ได้ทันที
C.gearGap = s => { for (const empty of [1, 0]) for (const id of s.team) for (const i of [...D.ITEM].sort((a, b) => b.t - a.t)) { const cur = C.itemOf(s, s.heroes[id].eq[i.slot]); if (s.stage >= 3 && s.stage >= D.TIER_OPEN[i.t] && C.fits(id, i) && C.can(s, i.cost) && (empty ? !cur : cur && D.I[cur.id].t < i.t)) return { id, item: i.id }; } return null; };
C.autoEquip = s => { for (const h in s.heroes) s.heroes[h].eq = {}; const val = i => { const x = C.itemStat(i); return x.atk * 4 + x.hp + x.def * 8; };
  for (const sl in D.SLOT) { const a = s.items.filter(i => D.I[i.id].slot === sl).sort((a, b) => val(b) - val(a)); for (const h of s.team) { const i = a.findIndex(x => C.fits(h, x)); if (i >= 0) s.heroes[h].eq[sl] = a.splice(i, 1)[0].u; } } return yes('แจกของให้ทีมแล้ว'); };

// ---------- สัตว์: โตตามวันที่ดูแล ----------
C.petStage = p => { let i = 0; while (i < 3 && p.d >= D.PDAY[i + 1]) i++; return i; };
C.openPets = (s, now = s.t) => { const out = []; for (const k in D.PET) if (s.stage >= D.PET[k].open && !s.pets[k]) { s.pets[k] = { d: 0, last: '', day: '', act: {}, pow: 0, spd: 0, hrt: 0, tr: [], ev: 0, name: D.PET[k].name, got: C.day(now) }; if (!s.pet) s.pet = k; out.push(k); } return out; };
C.ACTS = { feed: 'ป้อนข้าว', wash: 'อาบน้ำ', play: 'เล่นด้วย' };
C.petToday = (s, k, now = s.t) => { const p = s.pets[k]; return p.day === C.day(now) ? p.act : {}; };
C.petSad = (s, k, now = s.t) => { const p = s.pets[k]; return !!p.last && now - Date.parse(p.lastT || 0) > 3 * 864e5; };
// ดูแลครบ 2 อย่าง = นับ 1 วัน · ฝึกได้วันละ 1 ด้าน
C.care = (s, k, a, now = s.t) => { const p = s.pets[k], d = C.day(now); if (!p) return no('ยังไม่มีสัตว์ตัวนี้'); if (p.day !== d) { p.day = d; p.act = {}; }
  if (C.ACTS[a]) { if (p.act[a]) return no('วันนี้ทำแล้ว พรุ่งนี้มาใหม่'); if (a === 'feed') { const c = { rice: Math.round(20 + C.rate(s, 'field') * 60) }; if (!can(s, c)) return short(s, c); pay(s, c); } p.act[a] = 1; }
  else if (D.TNAME[a]) { if (p.act.train) return no('วันนี้ฝึกแล้ว ให้พักก่อน'); p.act.train = a; p[a]++; }
  else return no('');
  C.count(s, 'care'); C.addXp(s, 4); let grew = false, trait = null; const n = ['feed', 'wash', 'play'].filter(x => p.act[x]).length;
  if (n >= 2 && p.last !== d) { const was = C.petStage(p); p.last = d; p.lastT = new Date(now).toISOString(); p.d++; const st = C.petStage(p); if (st > was) { grew = true; const t = ['pow', 'spd', 'hrt'].sort((x, y) => p[y] - p[x])[0]; p.tr.push(t); trait = D.PET[k].tr[t][st - 1]; } }
  return yes(grew ? p.name + 'โตเป็น' + D.PSTAGE[C.petStage(p)] + ' ได้นิสัย "' + trait + '"' : '', { grew, trait, day: p.last === d && n === 2 && !!C.ACTS[a] }); };
C.petEvent = (s, k) => { const p = s.pets[k]; return p && p.ev < D.PET[k].ev.length && p.d >= [1, 3][p.ev] ? D.PET[k].ev[p.ev] : null; };
C.petAnswer = (s, k, i) => { const e = C.petEvent(s, k); if (!e || !e.o[i]) return no(''); const p = s.pets[k]; p[e.o[i][0]] += 2; p.ev++; return yes(e.o[i][2].replace(/{p}/g, p.name)); };
C.petReady = (s, k = s.pet) => !!s.pets[k] && C.petStage(s.pets[k]) >= 2;

// ---------- ความผูกพัน: ครบแล้วเปิดเรื่องส่วนตัว ----------
C.BONDN = 8;

// ---------- ป้ายบอกทาง ----------
const g = (n, tab, v, r, z, go) => ({ n, tab, v, g: r, z, go }); // z = ย่านหรือหมวด, go = หน้าที่ต้องเปิดให้เลย (call หรือรหัสนักรบ)
C.GUIDE = [
  g('เกี่ยวข้าว 8 ครั้ง', 'camp', s => [s.cnt.tap || 0, 8], { rice: 40 }, 'field'), g('สร้างนาข้าวให้เป็นขั้น 2', 'camp', s => [s.bld.field, 2], { coin: 40 }, 'field'), g('ชนะศึกด่านแรก', 'war', s => [s.stage, 1], { rice: 80 }),
  g('ให้อ้ายขามถึงเลเวล 3', 'team', s => [s.heroes.kham ? s.heroes.kham.lv : 0, 3], { coin: 60 }, 0, 'kham'), g('ชนะศึกด่าน 2', 'war', s => [s.stage, 2], { wood: 60 }), g('ตีกลองรวมพล 10 ครั้ง ครั้งแรกฟรี', 'camp', s => [s.pulls, 10], { coin: 60 }, 'sq', 'call'),
  g('จัดทีมให้ครบ 5 คน', 'team', s => [s.team.length, 5], { rice: 120 }), g('ตัดสินใจเรื่องในค่ายวันนี้', 'camp', s => [s.ev.seen.length, 1], { honor: 10 }, 'sq'), g('ดูแลไก่ชน 2 อย่าง', 'bag', s => [s.cnt.care || 0, 2], { rice: 120 }, 'pet'), g('ชนะศึกด่าน 3', 'war', s => [s.stage, 3], { iron: 80, wood: 60 }),
  g('ตีของชิ้นแรก', 'bag', s => [s.cnt.craft || 0, 1], { iron: 50, coin: 60 }, 'craft'), g('ให้นักรบใส่ของ', 'team', s => [Object.values(s.heroes).some(h => Object.keys(h.eq).length) ? 1 : 0, 1], { rice: 120 }, 0, 'wear'), g('ให้คนไปประจำอาคาร 1 หลัง', 'camp', s => [Object.keys(s.post).length, 1], { coin: 80 }, 'field', 'post'),
  g('ล้มงาจุนหวุ่น จบบทที่ 1', 'war', s => [s.stage, 5], { honor: 30 }), g('ขยายศาลาเป็นขั้น 5 ค่ายจะเปลี่ยนร่าง', 'camp', s => [s.bld.hall, 5], { honor: 20 }, 'sq'), g('ชนะศึกด่าน 7', 'war', s => [s.stage, 7], { scrap: 20, cloth: 20 }), g('ตีของขั้น 3 ที่มีความสามารถพิเศษ', 'bag', s => [s.items.some(i => i.gift) ? 1 : 0, 1], { honor: 20 }, 'craft'),
  g('ล้มเยกิหวุ่น จบบทที่ 2', 'war', s => [s.stage, 10], { honor: 40 }), g('ขยายศาลาเป็นขั้น 10 ให้เป็นค่ายไม้', 'camp', s => [s.bld.hall, 10], { honor: 50 }, 'sq'),
];
C.guideNow = s => { const q = C.GUIDE[s.guide]; if (!q) return null; const [a, b] = q.v(s); return { ...q, a: Math.min(a, b), b, done: a >= b }; };
C.guideTake = s => { const q = C.guideNow(s); if (!q || !q.done) return no(''); s.guide++; gain(s, q.g); C.addXp(s, 12 + s.guide * 4); return yes('ได้ ' + Object.keys(q.g).map(k => D.RES[k] + ' ' + q.g[k]).join(' ')); };

// ---------- บันทึกผลทดสอบ (อยู่ในเครื่องผู้เล่นเท่านั้น ผู้เล่นคัดลอกส่งเอง) ----------
C.logPlay = (s, sec, now = s.t) => { const l = s.log.sess, x = l.at(-1); if (x && now - x[1] < 10 * 60e3) { x[1] = now; x[2] += sec; } else l.push([now, now, sec]); if (l.length > 200) l.shift(); };
C.logMark = (s, k, now = s.t) => { if (!s.log.mark[k]) s.log.mark[k] = Math.round((s.log.sess.reduce((a, x) => a + x[2], 0)) / 6) / 10 || .1; };
C.report = s => { const d = {}; for (const [a, , n] of s.log.sess) { const k = C.day(a); (d[k] = d[k] || []).push(Math.round(n / 6) / 10); } const days = Object.keys(d), m = s.log.mark, q = s.log.ask;
  return ['บางระจัน ตัวทดลองรุ่น 2', 'เริ่มเล่น ' + C.day(s.log.born), ...days.map((k, i) => `วันที่ ${i + 1} (${k}) ${d[k].length} รอบ: ${d[k].join(', ')} นาที`), `ครั้งแรกเล่น ${s.log.sess[0] ? Math.round(s.log.sess[0][2] / 6) / 10 : 0} นาที`,
    `ถึงด่าน ${s.stage}/10 · ดาว ${Object.values(s.star).reduce((a, x) => a + (x & 1) + (x >> 1 & 1) + (x >> 2 & 1), 0)}/30 · ศาลาขั้น ${s.bld.hall} · คน ${Object.keys(s.heroes).length} · แพ้ ${s.cnt.lose || 0} ครั้ง · เปิดสู้เอง ${s.cnt.autow || 0}/${s.cnt.fight || 0} ศึก`,
    'นาทีที่ถึง: ' + Object.keys(m).map(k => k + '=' + m[k]).join(' '), 'อยากเล่นบทต่อไป: ' + (q.next || 'ยังไม่ตอบ'), 'สนุกสุด: ' + (q.best || 'ยังไม่ตอบ'), 'เบื่อสุด: ' + (q.dull || 'ยังไม่ตอบ')].join('\n'); };
root.C = C; if (typeof module !== 'undefined') { module.exports = C; require('./battle.js'); }
})(typeof window !== 'undefined' ? window : globalThis);
