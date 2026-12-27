// กติกาเกมล้วนๆ ไม่แตะหน้าจอ: รันใน node ได้ (test/core.test.js, test/sim.js)
// ทุกคำสั่งคืน { ok, msg } · ok=false = ไม่เปลี่ยนอะไรเลย
(root => {
const D = typeof module !== 'undefined' ? require('./data.js') : root.D;
const C = { rnd: Math.random };
const A = C.TUNE = { foe: 1.14 };
const no = msg => ({ ok: false, msg }), yes = (msg, x) => ({ ok: true, msg, ...x });
const pick = a => a[Math.floor(C.rnd() * a.length)];
C.day = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };

C.fresh = (now = Date.now()) => ({
  v: 1, t: now, lv: 1, xp: 0, stage: 0,
  res: { rice: 60, wood: 40, iron: 20, herb: 10, coin: 60, honor: 0, scrap: 0, cloth: 0, powder: 0, nampi: 0 },
  bld: { hall: 1, field: 1, yard: 1, mine: 1, garden: 1, wall: 1, forge: 1, store: 1 },
  heroes: { kham: hero(), chang: hero(), lamduan: hero() }, team: ['kham', 'chang', 'lamduan'],
  items: [], nid: 1, use: { potion: 2, bomb: 0, treat: 0 },
  pets: {}, pet: '', pity: 0, pulls: 0, free10: 1,
  day: '', did: {}, got: {}, guide: 0, seen: {}, flag: {}, cnt: {}, opt: { mute: 0, auto: 0, fast: 0 },
});
const hero = () => ({ lv: 1, st: 0, sh: 0, eq: {} });

// เซฟเก่าหรือเซฟที่ขาดช่อง: เติมช่องใหม่ให้ ไม่ลบของเดิม
C.load = (o, now = Date.now()) => {
  if (!o || typeof o !== 'object' || o.v !== 1 || !o.res || !o.heroes) return null;
  const s = C.fresh(now), out = { ...s, ...o };
  for (const k of ['res', 'bld', 'use', 'opt']) out[k] = { ...s[k], ...o[k] };
  for (const k in out.res) if (!Number.isFinite(out.res[k]) || out.res[k] < 0) out.res[k] = 0;
  for (const k in out.heroes) if (!D.H[k]) delete out.heroes[k];
  out.team = (Array.isArray(out.team) ? out.team : []).filter((h, i, a) => out.heroes[h] && a.indexOf(h) === i).slice(0, 5);
  if (!Array.isArray(out.items)) out.items = [];
  return out;
};

const can = (s, c, n = 1) => Object.keys(c).every(k => s.res[k] >= c[k] * n);
const pay = (s, c) => { for (const k in c) s.res[k] -= c[k]; };
const gain = (s, g) => { for (const k in g) s.res[k] = (s.res[k] || 0) + g[k]; };
C.can = can;
C.lack = (s, c) => Object.keys(c).filter(k => s.res[k] < c[k]).map(k => D.RES[k]).join(' ');
const short = (s, c) => no('ยังขาด' + C.lack(s, c));

// ---------- เลเวลค่าย ----------
C.xpNeed = lv => Math.round(40 * Math.pow(lv, 1.75));
C.addXp = (s, n) => { s.xp += n; let up = 0; while (s.xp >= C.xpNeed(s.lv)) { s.xp -= C.xpNeed(s.lv); s.lv++; up++; s.res.honor += 10; s.res.coin += 30 * s.lv; } s.up = (s.up || 0) + up; return up; };
C.count = (s, k, n = 1) => { C.newDay(s); s.did[k] = (s.did[k] || 0) + n; s.cnt[k] = (s.cnt[k] || 0) + n; };
C.newDay = (s, now) => { const d = C.day(now); if (s.day !== d) { s.day = d; s.did = {}; s.got = {}; } };
C.claimDaily = (s, id) => { C.newDay(s); const q = D.DAILY.find(x => x.id === id);
  if (id === 'all') { if (s.got.all || !D.DAILY.every(x => s.got[x.id])) return no('รับงานย่อยให้ครบก่อน'); s.got.all = 1; s.res.honor += 30; return yes('ครบทั้งวัน ได้เกียรติ 30'); }
  if (!q || s.got[id] || (s.did[id] || 0) < q.need) return no('งานนี้ยังไม่ครบ');
  s.got[id] = 1; s.res.honor += 12; C.addXp(s, 20 + s.lv * 4); return yes('ได้เกียรติ 12'); };

// ---------- ค่าย ----------
C.rate = (b, lv) => D.BLD[b].make ? D.BLD[b].make[1] * lv * Math.pow(1.09, lv - 1) : 0;
C.tapGain = (s, r) => { const w = D.WORK[r]; return Math.max(1, Math.round(w.tap + C.rate(w.b, s.bld[w.b]) * 1.6)); };
C.tap = (s, r) => { if (!D.WORK[r]) return no('ไม่มีงานนี้'); const crit = C.rnd() < .06, n = C.tapGain(s, r) * (crit ? 5 : 1); s.res[r] += n; C.count(s, 'tap'); C.addXp(s, 1); return yes('', { n, crit }); };
C.bldCost = (b, lv) => { const o = {}, c = D.BLD[b].cost; for (const k in c) o[k] = Math.round(c[k] * lv * Math.pow(1.31, lv - 1)); return o; };
C.bldCap = (s, b) => b === 'hall' ? Math.min(D.MAXB, 3 + Math.floor(s.stage * .7)) : Math.min(D.MAXB, s.bld.hall + 1);
C.upBld = (s, b) => { if (!D.BLD[b]) return no('ไม่มีอาคารนี้'); const lv = s.bld[b];
  if (lv >= D.MAXB) return no('ถึงขั้นสูงสุดแล้ว');
  if (lv >= C.bldCap(s, b)) return no(b === 'hall' ? 'ชนะศึกเพิ่มก่อน จึงขยายศาลาได้' : 'ต้องขยายศาลากลางค่ายก่อน');
  const c = C.bldCost(b, lv); if (!can(s, c)) return short(s, c);
  pay(s, c); s.bld[b]++; C.count(s, 'up'); C.addXp(s, 8 + lv * 6); return yes(D.BLD[b].n + ' ขั้น ' + s.bld[b]); };
C.offCap = s => (3 + s.bld.store) * 3600;

// เวลาเดิน: ของผลิตเอง + สัตว์โต · ปิดเกมไปนานได้ไม่เกินยุ้งฉาง
C.tick = (s, now = Date.now()) => { let dt = (now - s.t) / 1000; s.t = now; if (!(dt > 0)) return null; const away = dt; dt = Math.min(dt, C.offCap(s)); const got = {};
  for (const b in D.BLD) { const m = D.BLD[b].make; if (m) { const n = C.rate(b, s.bld[b]) * (dt > 300 ? 300 + (dt - 300) * .3 : dt); s.res[m[0]] += n; got[m[0]] = n; } }
  for (const k in s.pets) petTime(s, s.pets[k], dt);
  return away > 120 ? { away, dt, got } : null; };

// ---------- นักรบ ----------
C.heroCap = s => Math.min(60, 4 + s.bld.hall * 2);
C.heroCost = lv => ({ rice: Math.round(22 * Math.pow(lv, 1.75)), coin: Math.round(12 * Math.pow(lv, 1.7)) });
C.upHero = (s, id) => { const h = s.heroes[id]; if (!h) return no('ยังไม่มีคนนี้'); if (h.lv >= C.heroCap(s)) return no('เต็มเพดานแล้ว ขยายศาลากลางค่ายก่อน');
  const c = C.heroCost(h.lv); if (!can(s, c)) return short(s, c); pay(s, c); h.lv++; C.count(s, 'up'); C.addXp(s, 4 + h.lv * 2); return yes(D.H[id].n + ' เลเวล ' + h.lv); };
C.starNeed = st => [1, 2, 4, 6, 10][st] || 0;
C.starUp = (s, id) => { const h = s.heroes[id]; if (!h || h.st >= 5) return no('ดาวเต็มแล้ว'); const n = C.starNeed(h.st); if (h.sh < n) return no('ต้องมีตราซ้ำ ' + n + ' ดวง'); h.sh -= n; h.st++; return yes(D.H[id].n + ' ' + h.st + ' ดาว'); };
C.itemStat = it => { const d = D.I[it.id], m = D.QUAL[it.q].m * (1 + .12 * it.up); return { atk: Math.round(d.atk * m), hp: Math.round(d.hp * m), def: Math.round(d.def * m) }; };
C.itemOf = (s, uid) => s.items.find(i => i.u === uid);
C.stat = (s, id) => { const d = D.H[id], h = s.heroes[id], g = (1 + .13 * (h.lv - 1)) * Math.pow(1.018, h.lv - 1) * (1 + .18 * h.st);
  let hp = d.hp * g, atk = d.atk * g, def = d.def + h.lv * .8;
  for (const k in h.eq) { const it = C.itemOf(s, h.eq[k]); if (it) { const x = C.itemStat(it); hp += x.hp; atk += x.atk; def += x.def; } }
  const trait = C.petBonus(s);
  return { hp: Math.round(hp * (1 + .03 * (s.bld.wall - 1)) * (1 + trait.hp)), atk: Math.round(atk * (1 + .03 * (s.bld.forge - 1))), def: Math.round(def), iv: d.iv }; };
C.bonds = team => { const n = {}; for (const id of team) { const k = D.H[id].home; n[k] = (n[k] || 0) + 1; } return Object.keys(n).filter(k => D.BOND[k] && n[k] >= D.BOND[k].need); };
C.power = (s, team = s.team) => { let p = 0; for (const id of team) { const x = C.stat(s, id); p += x.atk * 5 / x.iv + x.hp * .55 * (1 + x.def / 100); } for (const b of C.bonds(team)) p *= 1 + (D.BOND[b].atk + D.BOND[b].hp) / 2; return Math.round(p / 3); };
C.toggleTeam = (s, id) => { if (!s.heroes[id]) return no('ยังไม่มีคนนี้'); const i = s.team.indexOf(id); if (i >= 0) { if (s.team.length < 2) return no('ต้องเหลืออย่างน้อย 1 คน'); s.team.splice(i, 1); return yes('พักรบ'); }
  if (s.team.length >= 5) return no('ทีมเต็ม 5 คนแล้ว แตะคนในทีมให้พักก่อน'); s.team.push(id); return yes('เข้าทีม'); };
C.bestTeam = s => { const all = Object.keys(s.heroes).sort((a, b) => C.power(s, [b]) - C.power(s, [a])), t = [];
  const first = r => { const x = all.find(i => D.H[i].role === r && !t.includes(i)); if (x) t.push(x); }; first('guard'); first('heal'); for (const i of all) if (t.length < 5 && !t.includes(i) && D.H[i].role !== 'heal') t.push(i); for (const i of all) if (t.length < 5 && !t.includes(i)) t.push(i);
  s.team = t; return yes('จัดทีมให้แล้ว'); };

// ---------- รวมพล (สุ่มการ์ด) ----------
C.give = (s, id) => { if (s.heroes[id]) { if (s.heroes[id].st >= 5 && s.heroes[id].sh >= 10) { s.res.coin += 200 * D.H[id].r; return 'coin'; } s.heroes[id].sh++; return 'dup'; } s.heroes[id] = hero(); if (s.team.length < 5) s.team.push(id); return 'new'; };
C.pull = (s, n) => { const free = n === 10 && s.free10, cost = n === 10 ? D.PULL10 : D.PULL; if (n !== 1 && n !== 10) return no('');
  if (!free && s.res.honor < cost) return no('เกียรติไม่พอ ชนะศึกด่านใหม่หรือทำงานประจำวัน'); if (free) s.free10 = 0; else s.res.honor -= cost;
  const out = []; let good = 0;
  for (let i = 0; i < n; i++) { s.pity++; s.pulls++; const x = C.rnd() * 100; let r = s.pity >= D.PITY || x < D.RATE[3] ? 3 : x < D.RATE[3] + D.RATE[2] ? 2 : 1;
    if (n === 10 && i === 9 && !good && r === 1) r = 2; if (r > 1) good = 1; if (r === 3) s.pity = 0;
    const id = pick(D.HERO.filter(h => h.r === r)).id; out.push({ id, r, how: C.give(s, id) }); }
  C.addXp(s, 5 * n); return yes('', { out }); };

// ---------- ตีของ ----------
C.craft = (s, id, hits) => { const d = D.I[id]; if (!d) return no('ไม่มีสูตรนี้'); if (s.stage < D.TIER_OPEN[d.t]) return no('ผ่านศึกให้ครบ ' + D.TIER_OPEN[d.t] + ' ด่านก่อน'); if (s.items.length >= 120) return no('คลังเต็ม หลอมของเก่าก่อน');
  if (!can(s, d.cost)) return short(s, d.cost); pay(s, d.cost); const q = hits >= 5 ? 2 : hits >= 3 ? 1 : 0, it = { u: s.nid++, id, q, up: 0 }; s.items.push(it); C.count(s, 'craft'); C.addXp(s, 15 * d.t * d.t); return yes(d.n + ' ' + D.QUAL[q].n, { it }); };
C.make = (s, k) => { const d = D.USE[k]; if (!d) return no(''); if (!can(s, d.cost)) return short(s, d.cost); pay(s, d.cost); s.use[k]++; C.count(s, 'craft'); C.addXp(s, 6); return yes('ได้' + d.n + ' 1 ชิ้น'); };
C.enhCost = it => { const t = D.I[it.id].t, m = Math.pow(3.1, t - 1) * (it.up + 1); return { iron: Math.round(18 * m), coin: Math.round(22 * m), scrap: Math.ceil(t * (it.up + 1) / 2) }; };
C.enhance = (s, u) => { const it = C.itemOf(s, u); if (!it) return no(''); if (it.up >= 10) return no('ลับจนสุดแล้ว'); const c = C.enhCost(it); if (!can(s, c)) return short(s, c); pay(s, c); it.up++; C.addXp(s, 6 * D.I[it.id].t); return yes(D.I[it.id].n + ' +' + it.up); };
C.wearer = (s, u) => Object.keys(s.heroes).find(h => Object.values(s.heroes[h].eq).includes(u));
C.equip = (s, id, u) => { const it = C.itemOf(s, u), h = s.heroes[id]; if (!it || !h) return no(''); const sl = D.I[it.id].slot, w = C.wearer(s, u); if (w) delete s.heroes[w].eq[sl]; h.eq[sl] = u; return yes('ใส่' + D.I[it.id].n + 'แล้ว'); };
C.unequip = (s, id, sl) => { delete s.heroes[id].eq[sl]; return yes('ถอดแล้ว'); };
C.melt = (s, u) => { const it = C.itemOf(s, u); if (!it) return no(''); if (C.wearer(s, u)) return no('มีคนใส่อยู่ ถอดก่อน'); const c = D.I[it.id].cost, g = {}; for (const k in c) g[k] = Math.floor(c[k] * .4); gain(s, g); s.items = s.items.filter(x => x !== it); return yes('หลอมคืนได้ 40%'); };
C.autoEquip = s => { for (const h in s.heroes) s.heroes[h].eq = {}; const val = i => { const x = C.itemStat(i); return x.atk * 4 + x.hp + x.def * 8; };
  for (const sl in D.SLOT) { const a = s.items.filter(i => D.I[i.id].slot === sl).sort((a, b) => val(b) - val(a)); const t = [...s.team].sort((x, y) => (sl === 'arm') === (D.H[x].role === 'guard') ? -1 : 1); t.forEach((h, i) => { if (a[i]) s.heroes[h].eq[sl] = a[i].u; }); } return yes('แจกของให้ทีมแล้ว'); };

// ---------- สัตว์ ----------
C.petStage = p => { let i = 0; while (i < 3 && p.g >= D.PGROW[i + 1]) i++; return i; };
function petTime(s, p, dt) { const mood = Math.max(0, (p.food + p.clean + p.fun) / 300); p.g += dt / 600 * mood; const h = dt / 3600;
  p.food = Math.max(0, p.food - 9 * h); p.clean = Math.max(0, p.clean - 7 * h); p.fun = Math.max(0, p.fun - 11 * h); p.en = Math.min(5, p.en + dt / 480); bloom(p); }
function bloom(p) { const st = C.petStage(p); let nw = null; while (p.tr.length < st) { const k = ['pow', 'spd', 'hrt'].sort((a, b) => p[b] - p[a])[0]; p.tr.push(k); nw = D.TRAIT[k][p.tr.length - 1]; p.news = p.tr.length; } return nw; }
C.openPets = s => { const out = []; for (const k in D.PET) if (s.stage >= D.PET[k].open && !s.pets[k]) { s.pets[k] = { g: 0, food: 60, clean: 50, fun: 50, en: 5, pow: 0, spd: 0, hrt: 0, tr: [], name: D.PET[k].name }; if (!s.pet) s.pet = k; out.push(k); } return out; };
C.care = (s, k, act) => { const p = s.pets[k]; if (!p) return no('ยังไม่มีสัตว์ตัวนี้'); let g = 0;
  const put = (f, n) => { const b = p[f]; p[f] = Math.min(100, p[f] + n); return (p[f] - b) / n; };
  if (act === 'feed') { const c = { rice: 30 + 25 * C.petStage(p) }; if (p.food > 95) return no('อิ่มแล้ว'); if (!can(s, c)) return short(s, c); pay(s, c); g = 5 * put('food', 30); }
  else if (act === 'treat') { if (!s.use.treat) return no('ต้องทำข้าวคลุกอ้อยที่หน้าตีของก่อน'); s.use.treat--; p.food = 100; p.fun = Math.min(100, p.fun + 30); g = 14; }
  else if (act === 'wash') { if (p.clean > 95) return no('สะอาดอยู่แล้ว'); g = 5 * put('clean', 35); }
  else if (act === 'play') { if (p.fun > 95) return no('เล่นจนหอบแล้ว'); g = 5 * put('fun', 30); }
  else if (D.TRAIN[act]) { if (p.en < 1) return no('เหนื่อยแล้ว พักสักครู่'); if (p.food < 20) return no('หิวจนไม่มีแรงฝึก'); p.en--; p[act] += 1; p.food = Math.max(0, p.food - 6); p.clean = Math.max(0, p.clean - 5); g = 7; }
  else return no('');
  const was = C.petStage(p); p.g += g; const nw = bloom(p), st = C.petStage(p); C.count(s, 'care'); C.addXp(s, 4);
  return yes(st > was ? p.name + ' โตเป็น' + D.PSTAGE[st] : '', { grew: st > was, trait: nw, g }); };
C.petBonus = s => { const o = { atk: 0, cd: 0, hp: 0 }, p = s.pets[s.pet]; if (p) { p.tr.forEach((k, i) => { const t = D.TRAIT[k][i]; for (const x of ['atk', 'cd', 'hp']) o[x] += t[x] || 0; }); o.hp += Math.min(.1, p.hrt * .002); o.atk += Math.min(.5, p.pow * .01); o.cd += Math.min(.2, p.spd * .004); } return o; };

// ---------- ศึก ----------
C.foePow = n => Math.pow(A.foe, n) * (1 + n * .055);
C.stageInfo = n => { const loop = n >= D.STAGES, ch = Math.floor(n / 5) % 8, no5 = n % 5; return { ch, no: no5, boss: no5 === 4, loop, last: n === 39, name: (loop ? 'ตำนานรอบ ' + (Math.floor(n / D.STAGES) + 1) + ' · ' : '') + 'บทที่ ' + (ch + 1) + ' ด่าน ' + (no5 + 1) }; };
C.need = n => Math.round(C.foePow(n) * (n === 4 ? 440 : 330 + n * 1.5));
C.waves = n => { const { ch, no: k, boss, last } = C.stageInfo(n), c = D.CH[ch], w = n === 0 ? 1 : n < 3 ? 2 : 3, out = [];
  for (let i = 0; i < w; i++) { const m = Math.min(5, (n < 2 ? 2 : 3) + (i === w - 1 && k > 1 ? 1 : 0) + (n > 14 && i ? 1 : 0)); const a = []; for (let j = 0; j < m; j++) a.push(c.foes[(j + i + k) % c.foes.length]); if (boss && i === w - 1) { a.length = Math.min(2, a.length); a.unshift('BOSS'); } out.push(a); }
  if (last) for (let i = 0; i < 12; i++) out.splice(1, 0, c.foes.concat('sword').slice(0, 4)); return out; };
C.reward = (s, n, first) => { const k = Math.pow(1.105, n), b = C.stageInfo(n).boss, ch = Math.floor(n / 5), r = v => Math.round(v * (.85 + C.rnd() * .3)); const g = { coin: r(38 * k), rice: r(40 * k), scrap: r(2 + n * .45), cloth: r(1.5 + n * .42) }; if (n > 12) g.powder = r(1 + n * .12); if (b && n >= 14) g.nampi = 1 + Math.floor(n / 14) + (first ? 2 : 0); if (first) g.honor = b ? 50 : 15; return { g, xp: Math.round((18 + n * 9) * (first ? 1.6 : 1)), ch }; };
C.sweepCost = n => ({ rice: Math.round(45 * Math.pow(1.105, n)) });
C.sweep = (s, n) => { if (n >= s.stage || n < 0) return no('ต้องชนะด่านนี้ก่อน'); const c = C.sweepCost(n); if (!can(s, c)) return short(s, c); pay(s, c); const r = C.reward(s, n, false); delete r.g.rice; gain(s, r.g); C.addXp(s, Math.round(r.xp * .6)); C.count(s, 'win'); return yes('ลาดตระเวนได้ของกลับมา', { r }); };

C.Battle = class {
  constructor(s, n) {
    this.s = s; this.n = n; this.info = C.stageInfo(n); this.waves = C.waves(n); this.w = -1; this.t = 0; this.ev = []; this.over = null; this.morale = 0; this.buff = 0; this.buffV = 0; this.guard = 0; this.guardCd = 0; this.petCd = 6; this.useCd = 0; this.focus = null; this.uid = 1; this.hold = this.info.last ? 75 : 0;
    const bs = C.bonds(s.team); let ba = 1, bh = 1; for (const b of bs) { ba += D.BOND[b].atk; bh += D.BOND[b].hp; }
    const line = { guard: 0, strike: 1, shoot: 2, heal: 3 }; this.A = [...s.team].sort((a, b) => line[D.H[a].role] - line[D.H[b].role]).map(id => { const x = C.stat(s, id), d = D.H[id]; return { u: this.uid++, side: 0, id, n: d.n, role: d.role, look: d.look, sk: d.sk, hp: Math.round(x.hp * bh), max: Math.round(x.hp * bh), atk: x.atk * ba, def: x.def, iv: x.iv, cd: C.rnd() * x.iv, en: 30, sh: 0, stun: 0, taunt: 0, back: d.role === 'shoot' || d.role === 'heal' }; });
    this.E = []; this.next();
  }
  next() { this.w++; const k = C.foePow(this.n), c = D.CH[this.info.ch]; this.E = this.waves[this.w].map(id => { const b = id === 'BOSS', f = b ? { ...c.boss, hp: 1150, atk: 46, iv: 2 } : D.FOE[id], hp = Math.round(f.hp * k); return { u: this.uid++, side: 1, id, n: f.n, look: f.look, boss: b, cannon: f.cannon, hp, max: hp, atk: f.atk * k * .82, def: 10 + this.n * 1.1, iv: f.iv, cd: .8 + C.rnd() * f.iv, sh: 0, stun: 0, back: f.back, wind: 0, big: b ? 6 : 0 }; }); this.focus = null; this.ev.push({ t: 'wave', w: this.w }); }
  live(a) { return a.filter(u => u.hp > 0); }
  hit(f, to, mul, o = {}) { if (!to || to.hp <= 0) return 0; const crit = !o.flat && C.rnd() < .1; let d = f.atk * mul * (100 / (100 + to.def)) * (.9 + C.rnd() * .2) * (crit ? 1.7 : 1); if (f.side === 0 && this.buff > 0) d *= 1 + this.buffV; if (to.side === 0 && this.guard > 0) d *= .3; d = Math.max(1, Math.round(d));
    const ab = Math.min(to.sh, d); to.sh -= ab; to.hp -= d - ab; if (to.side === 0) to.en = Math.min(100, to.en + 4); this.ev.push({ t: 'hit', f, to, d, crit, sk: o.sk, bl: to.side === 0 && this.guard > 0 });
    if (to.hp <= 0) { to.hp = 0; this.ev.push({ t: 'die', u: to }); if (this.focus === to) this.focus = null; } return d; }
  aim() { const e = this.live(this.E); return this.focus && this.focus.hp > 0 ? this.focus : e.find(u => !u.back) || e[0]; }
  heal(a, v) { for (const u of this.live(a)) { const g = Math.min(u.max - u.hp, Math.round(v)); u.hp += g; if (g) this.ev.push({ t: 'heal', to: u, d: g }); } }
  fire(f, k, m, sk) { const e = this.live(this.E), a = this.live(this.A);
    if (k === 'cleave') e.forEach(x => this.hit(f, x, m, { sk })); else if (k === 'charge') { const x = this.aim(); e.forEach(y => this.hit(f, y, 1.3, { sk })); if (x) x.stun = x.boss ? 1.2 : 2.5; }
    else if (k === 'strike') this.hit(f, this.aim(), m, { sk }); else if (k === 'drain') { const d = this.hit(f, this.aim(), m, { sk }); if (f.max) { const g = Math.min(f.max - f.hp, Math.round(d / 2)); f.hp += g; this.ev.push({ t: 'heal', to: f, d: g }); } }
    else if (k === 'volley') for (let i = 0; i < 5; i++) { const x = this.live(this.E); if (x.length) this.hit(f, pick(x), m, { sk }); }
    else if (k === 'stun') { const x = this.aim(); this.hit(f, x, m, { sk }); if (x) x.stun = x.boss ? 1.5 : 3; }
    else if (k === 'taunt') { f.sh += Math.round(f.max * m); f.taunt = 6; } else if (k === 'shield') a.forEach(x => { x.sh += Math.round(f.max * m); });
    else if (k === 'heal') this.heal(this.A, f.atk * m); else if (k === 'rally') { this.buff = 8; this.buffV = Math.max(m, this.buffV); a.forEach(x => { if (x !== f) x.en = Math.min(100, x.en + 20); }); } }
  skill(i) { const u = this.A[i]; if (this.over || !u || u.hp <= 0 || u.en < 100 || u.stun > 0 || !this.live(this.E).length) return false; u.en = 0; this.ev.push({ t: 'skill', u, n: u.sk.n }); this.fire(u, u.sk.k, u.sk.m, 1); return true; }
  petGo() { const p = this.s.pets[this.s.pet]; if (this.over || !p || this.petCd > 0 || !this.live(this.E).length) return false; const d = D.PET[this.s.pet], b = C.petBonus(this.s), a = this.A.reduce((x, u) => x + u.atk, 0) / this.A.length; this.petCd = this.petMax = 18 * (1 - Math.min(.6, b.cd)); this.ev.push({ t: 'pet', k: this.s.pet, n: d.sk }); this.fire({ side: 0, pet: 1, atk: a * (.55 + .2 * C.petStage(p)) * (1 + b.atk), def: 0 }, d.k, d.m, 1); return true; }
  cheer() { if (this.over) return false; this.morale += 3.2; if (this.morale >= 100) { this.morale = 0; this.buff = 7; this.buffV = .3; for (const u of this.live(this.A)) u.en = Math.min(100, u.en + 35); this.ev.push({ t: 'roar' }); } return true; }
  brace() { if (this.over || this.guardCd > 0) return false; this.guard = 1.6; this.guardCd = 5; this.ev.push({ t: 'brace' }); return true; }
  item(k) { const s = this.s; if (this.over || this.useCd > 0 || !s.use[k]) return false; if (k === 'potion') this.heal(this.A, 0), this.live(this.A).forEach(u => { const g = Math.min(u.max - u.hp, Math.round(u.max * .3)); u.hp += g; this.ev.push({ t: 'heal', to: u, d: g }); }); else if (k === 'bomb') this.live(this.E).forEach(u => this.hit({ side: 0, atk: 95 * C.foePow(this.n) }, u, 1, { sk: 1, flat: 1 })); else return false; s.use[k]--; this.useCd = 4; this.ev.push({ t: 'use', k }); return true; }
  step(dt) { if (this.over) return; this.t += dt; for (const k of ['buff', 'guard', 'guardCd', 'petCd', 'useCd']) this[k] = Math.max(0, this[k] - dt); if (!this.buff) this.buffV = 0; if (this.gap > 0) { this.gap -= dt; if (this.gap <= 0) this.next(); return; }
    for (const u of this.A) { if (u.hp <= 0) continue; u.taunt = Math.max(0, u.taunt - dt); u.en = Math.min(100, u.en + 4.2 * dt); if (u.stun > 0) { u.stun -= dt; continue; } u.cd -= dt; if (u.cd <= 0) { u.cd += u.iv; const hurt = u.role === 'heal' && this.live(this.A).filter(x => x.hp < x.max * .75).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (hurt) { const g = Math.min(hurt.max - hurt.hp, Math.round(u.atk * .9)); hurt.hp += g; this.ev.push({ t: 'act', u }, { t: 'heal', to: hurt, d: g }); } else this.hit(u, this.aim(), 1); u.en = Math.min(100, u.en + 9); } }
    for (const e of this.E) { if (e.hp <= 0) continue; if (e.stun > 0) { e.stun -= dt; continue; } const a = this.live(this.A); if (!a.length) break;
      if (e.boss) { if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { this.ev.push({ t: 'smash', u: e }); a.forEach(x => this.hit(e, x, e.cannon ? 1.9 : 1.6, { sk: 1 })); } continue; } e.big -= dt; if (e.big <= 0) { e.big = 9; e.wind = 1.7; this.ev.push({ t: 'wind', u: e }); continue; } }
      e.cd -= dt; if (e.cd <= 0) { e.cd += e.iv; const tau = a.filter(x => x.taunt > 0), g = a.filter(x => !x.back); this.hit(e, tau.length ? pick(tau) : g.length && C.rnd() < .7 ? g.find(x => x.role === 'guard') && C.rnd() < .6 ? g.find(x => x.role === 'guard') : pick(g) : pick(a), 1); } }
    if (!this.live(this.A).length) return this.end(false); if (this.hold && this.t >= this.hold) return this.end(true); if (!this.live(this.E).length) { if (this.w + 1 >= this.waves.length) { if (this.hold) { this.w = 0; this.gap = .9; } else this.end(true); } else this.gap = .9; } }
  auto() { const e = this.E.find(x => x.wind > 0 && x.wind < 1.2 && x.hp > 0); if (e) this.brace(); this.A.forEach((u, i) => { if (u.en >= 100 && (u.role !== 'heal' || u.sk.k === 'rally' || this.live(this.A).some(x => x.hp < x.max * .8))) this.skill(i); }); this.petGo(); }
  end(win) { this.over = win ? 'win' : 'lose'; const s = this.s, first = win && this.n === s.stage; if (win) { const r = C.reward(s, this.n, first); gain(s, r.g); if (first) s.stage++; C.addXp(s, r.xp); C.count(s, 'win'); this.res = { ...r, first, pets: C.openPets(s) }; } this.ev.push({ t: 'over', win }); }
};
C.STORY_HERO = { 0: 'taen', 2: 'chot', 9: 'in', 15: 'thongmen', 24: 'dok', 34: 'saengyai' }; // ชนะด่านนี้ครั้งแรก ได้ตัวนี้

// ---------- ป้ายบอกทาง ----------
C.GUIDE = [
  { n: 'เกี่ยวข้าว 5 ครั้ง', tab: 'camp', v: s => [s.cnt.tap || 0, 5], g: { rice: 60 } },
  { n: 'ขยายนาข้าวเป็นขั้น 2', tab: 'camp', v: s => [s.bld.field, 2], g: { coin: 60 } },
  { n: 'ชนะศึกด่านแรก', tab: 'war', v: s => [s.stage, 1], g: { rice: 120 } },
  { n: 'ให้อ้ายขามถึงเลเวล 3', tab: 'team', v: s => [s.heroes.kham ? s.heroes.kham.lv : 0, 3], g: { coin: 80 } },
  { n: 'ชนะศึกด่าน 2', tab: 'war', v: s => [s.stage, 2], g: { rice: 100 } },
  { n: 'ตีกลองรวมพล 10 ครั้ง ครั้งแรกฟรี', tab: 'call', v: s => [s.pulls, 10], g: { coin: 100 } },
  { n: 'จัดทีมให้ครบ 5 คน', tab: 'team', v: s => [s.team.length, 5], g: { rice: 150 } },
  { n: 'ชนะศึกด่าน 3', tab: 'war', v: s => [s.stage, 3], g: { iron: 60, wood: 40 } },
  { n: 'ตีดาบหรือของชิ้นแรก', tab: 'craft', v: s => [s.items.length || s.cnt.craft ? 1 : 0, 1], g: { iron: 40, coin: 60 } },
  { n: 'ให้นักรบใส่ของ', tab: 'team', v: s => [Object.values(s.heroes).some(h => Object.keys(h.eq).length) ? 1 : 0, 1], g: { rice: 150 } },
  { n: 'ชนะศึกด่าน 4', tab: 'war', v: s => [s.stage, 4], g: { herb: 40 } },
  { n: 'ดูแลไก่ชน 3 ครั้ง', tab: 'pet', v: s => [s.cnt.care || 0, 3], g: { rice: 200 } },
  { n: 'ล้มงาจุนหวุ่น จบบทที่ 1', tab: 'war', v: s => [s.stage, 5], g: { honor: 30 } },
  { n: 'ขยายศาลากลางค่ายเป็นขั้น 5', tab: 'camp', v: s => [s.bld.hall, 5], g: { honor: 20 } },
  { n: 'เลี้ยงสัตว์ให้โตเป็น "กำลังซน"', tab: 'pet', v: s => [Math.max(0, ...Object.values(s.pets).map(C.petStage)), 1], g: { honor: 20 } },
  ...[1, 2, 3, 4, 5, 6, 7].map(c => ({ n: 'จบบทที่ ' + (c + 1) + ' ' + D.CH[c].n, tab: 'war', v: s => [Math.min(s.stage, c * 5 + 5), c * 5 + 5], g: { honor: 40 } })),
];
C.guideNow = s => { const g = C.GUIDE[s.guide]; if (!g) return null; const [a, b] = g.v(s); return { ...g, a: Math.min(a, b), b, done: a >= b }; };
C.guideTake = s => { const g = C.guideNow(s); if (!g || !g.done) return no(''); s.guide++; gain(s, g.g); C.addXp(s, 15 + s.guide * 5); return yes('ได้ ' + Object.keys(g.g).map(k => D.RES[k] + ' ' + g.g[k]).join(' ')); };
C.gain = gain;
root.C = C; if (typeof module !== 'undefined') module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
