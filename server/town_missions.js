'use strict';
// 📋 job missions, photographer, lost dogs, the thief: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), ECO = require('./ecostat'), GR = require('./gear'), JX = require('./jobxp'), MISBOOST = require('./misboost'),
  MISOFF = require('./misoffer'), PHOTO = require('./photo'), POSNET = require('./posnet'), RANK = require('./rank'), WPAY = require('./workpay');
module.exports = town => {
const {
  SPEED, ST, accounts, addItem, addVirtue, addXp, allJobs, areaId, boost, cd, clamp, credit, dayKey, deskShut, earn, ecoDay, ev, faceOf, feed, hourNow, isAdmin,
  jobPay, joy, lvXp, lvl, markMe, money, now, online, pay, pick, quest, rint, rkOk, rnd, send, spend, stat, toast, weekKey, workRow,
} = town;

// ---- job missions (server/missions.js): a short story per career played out in town, step by step
const ICUG = require('./icugame');   // 🏥 ICU CPR / surgery game
const MP = require('./misplay');   // 🎭 moods, warm and cold, company on the way, cargo
const MIS = require('./missions'), MISFUN = require('./misfun'), MISARC = require('./misstory');
const posSt = POSNET.make();
// reachable town tiles from (x, y): [x, y, steps] with min..max steps of walking and at least minE straight-line distance
function reachFrom(x0, y0, min, max, minE = 0) {
  const openAround = (x, y) => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && D.blocked(x + dx + .5, y + dy + .5)) return false; return true; };
  const A = D.AREAS.find(r => r.id === 'town'), sx = Math.floor(x0), sy = Math.floor(y0), out = [];
  const dist = new Map([[sy * 4096 + sx, 0]]), q = [[sx, sy]];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i], d = dist.get(y * 4096 + x);
    if (d >= min && d <= max && Math.hypot(x - sx, y - sy) >= minE && D.TILES[y][x] !== 'D' && !D.roomAt(x + .5, y + .5) && (min === 0 || openAround(x, y))) out.push([x, y, d]);   // 🐞 bug report 18 Dec: a patient sat in a gap between trees (hidden, player stuck) → mission spots only on open ground
    if (d >= max) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = ny * 4096 + nx;
      if (nx <= A.x || ny <= A.y || nx >= A.x + A.w - 1 || ny >= A.y + A.h - 1 || dist.has(k) || D.blocked(nx + .5, ny + .5)) continue;
      dist.set(k, d + 1); q.push([nx, ny]);
    }
  }
  return out;
}
const misLook = who => {
  const [kind, name] = who.includes(':') ? who.split(':') : ['m', who], h = [...name].reduce((s, c) => s * 31 + c.charCodeAt(0) >>> 0, 7);
  const hair = kind === 'o' ? 'silver' : ['brown', 'black', 'blonde', 'red', 'brown'][h % 5], shirt = D.SHIRTS[h % D.SHIRTS.length];
  return { name, g: kind === 'f' || (kind === 'o' && h % 2) || (kind === 'k' && h % 2) ? 'f' : 'm', lk: { hair, shirt, pants: ['gray', 'blue', 'black', 'brown'][(h >> 3) % 4] }, kid: kind === 'k', old: kind === 'o' };
};
let townReach = null;
function misPlace(where, prev) {
  if (where === 'here') return { x: prev.x, y: prev.y, d: 0 };
  if (where === 'far' || where === 'near') {
    const opts = where === 'far' ? reachFrom(prev.x, prev.y, 30, 90, 16) : reachFrom(prev.x, prev.y, 6, 18, 4);
    const c = opts.length ? pick(opts) : [Math.floor(prev.x), Math.floor(prev.y), 0];
    return { x: c[0] + .5, y: c[1] + .5, d: c[2] };
  }
  const st = ST[MIS.PLACES[where] || where]; if (!st) return { x: prev.x, y: prev.y, d: 0 };
  const [x, y] = MIS.spotAt(st, townReach ||= reachFrom(D.SPAWN.x, D.SPAWN.y, 0, 9999));
  return { x, y, d: Math.round(Math.hypot(x - prev.x, y - prev.y) * 1.4), label: st.label };
}
// build mission steps from raw step lists (see server/missions.js); returns { steps, est (s) }
function misSteps(raw, prev) {
  let est = 0; const steps = [];
  for (const r of raw) {
    const k = r[0], pl = misPlace(r[1], prev), st = { k, x: pl.x, y: pl.y };
    est += (pl.d || Math.hypot(pl.x - prev.x, pl.y - prev.y) * 1.4) / SPEED * 2.3;
    if (k === 'go') st.label = r[2];
    else if (k === 'find') { st.icon = r[2]; st.label = r[3]; st.hc = [Math.round(pl.x + rnd(-5, 5)), Math.round(pl.y + rnd(-5, 5)), 10]; est += 32; }
    else if (k === 'collect') {
      st.icon = r[3]; st.label = r[4]; const pool = reachFrom(pl.x, pl.y, 0, 10), items = [];
      for (let i = 0; i < 40 && items.length < r[2] && pool.length; i++) { const c = pick(pool); if (items.every(([x, y]) => Math.hypot(x - c[0] - .5, y - c[1] - .5) >= 2)) items.push([c[0] + .5, c[1] + .5, 0]); }
      st.items = items; st.hc = [Math.round(pl.x), Math.round(pl.y), 9]; est += items.length * 6;
    }
    else if (k === 'deliver') { st.who = misLook(r[2]); st.label = r[3]; }
    else if (k === 'work') { st.sec = r[2]; st.icon = r[3]; st.label = r[4]; st.prog = 0; est += r[2] * 1.3; }
    else if (k === 'chase') { st.animal = r[2]; st.label = r[3]; st.cx = pl.x; st.cy = pl.y; st.flee = 0; est += 40; }
    else if (k === 'escort') {
      st.who = misLook(r[3]); st.label = r[4]; const to = misPlace(r[2], pl); st.to = { x: to.x, y: to.y }; st.fx = pl.x; st.fy = pl.y; st.phase = 0;
      est += (to.d || Math.hypot(to.x - pl.x, to.y - pl.y) * 1.4) / 2.4 * 2 + 34; prev = to; steps.push(st); continue;
    }
    else if (k === 'talk') { st.who = misLook(r[2]); st.q = r[3]; const ord = r[4].map((_, i) => i).sort(() => Math.random() - .5); st.ans = ord.map(i => r[4][i]); st.right = ord.indexOf(r[5]); st.label = `คุยกับ${st.who.name}`; MP.talk(st, steps.some(s => s.k === 'talk') ? 1 : 2); est += 32; }   // answers in random order (the right one is written first)
    steps.push(st); prev = { x: st.x, y: st.y };
  }
  return { steps, est };
}
// def = [title, icon, story, raw] to play a set mission (exam, story episode) instead of a random one
const misDesk = a => { const l = MIS.M[a.career]; if (!l || a.mis) return null; if (a.misO?.car !== a.career) a.misO = { car: a.career, L: MISOFF.offers(l, a.misRecent) }; return a.misO.L; };   // 📋 the three on the desk (server/misoffer.js; not saved)
function misBuild(a, car, force, def) {
  const list = MIS.M[car]; if (!list) return null;
  let idx = -1;
  if (!def) {
    a.misRecent = (a.misRecent || []).filter(i => i < list.length);
    do idx = rint(0, list.length - 1); while (a.misRecent.includes(idx) && a.misRecent.length < list.length - 1);
    if (force != null && list[force]) idx = force;                    // picked at the desk (admins: any)
    a.misRecent = [...a.misRecent, idx].slice(-6);
  }
  const easy = !def && car === a.career && MISOFF.first(a), [title, icon, story, raw0] = def || list[idx], raw = easy ? MISOFF.short(raw0) : raw0;
  const out = D.roomAt(a.x, a.y)?.outside; let prev = out ? { x: out.x, y: out.y } : { x: a.x, y: a.y };
  if (D.areaAt(prev.x, prev.y)?.id === 'temple' && ST.gate_temple) prev = { x: ST.gate_temple.x, y: ST.gate_temple.y };   // plan the town steps from the temple gate
  const { steps, est } = misSteps(raw, prev), tw = !easy && now() - (a.twAt || 0) > 20 * 60e3 && MISFUN.twistRoll();   // 🔀 at most one surprise in 20 min
  if (tw) a.twAt = now();
  if (tw && steps.length) { const j = rint(1, steps.length), p = steps[j - 1]; steps.splice(j, 0, { k: 'twist', x: p.to?.x ?? p.x, y: p.to?.y ?? p.y, tw: tw[0], icon: tw[1], label: `🔀 ${tw[2]}` }); }   // 🔀 a surprise mid-way
  const limit = Math.round(clamp(est + 40, easy ? 240 : 120, 720) * 1000), t = now();
  return { car, idx, title, icon, story, steps, i: 0, t0: t, limit, until: t + limit, trail: [], mtAt: 0, acc: [], wrong: 0, pen: 0, bonus: 0 };
}
function icuCase(a, def, pay) {   // bed steps: the doctor stands beside the ICU bed, the patient lies on it
  const R = D.AREAS.find(r => r.id === 'r_hospital'), P = { cab: [1.6, 3.9], fridge: [5.6, 3.8], xray: [14.2, 4.6], iv: [13.6, 6.6], desk: [3.5, 3.6], monitor: [12.25, 4.0] };
  const at = w => { if (w === 'bed') return [ST.icu.x + 1.1, ST.icu.y - .3]; const [x, y] = P[w]; const n = D.blocked(R.x + x, R.y + y) ? town.standNear('r_hospital', R.x + x, R.y + y) : [R.x + x, R.y + y]; return n; };
  const [title, icon, story, raw] = def, steps = raw.map(r => { const [x, y] = at(r[1]); return r[0] === 'go' ? { k: 'go', x, y, label: r[2], area: 'r_hospital' } : { k: 'work', x, y, sec: r[2], icon: r[3], label: r[4], prog: 0, area: 'r_hospital', ...(r[1] === 'bed' ? { bed: 1 } : {}) }; });
  const limit = Math.round((25 + steps.reduce((s0, st) => s0 + (st.sec || 0) + 6, 0)) * 1.45 * 1000), t = now();
  const who = ICUG.patient(def, pick);
  return { kind: 'icu', car: 'doctor', idx: -1, title, icon, who, story: `${who} · ${story}`, steps, i: 0, t0: t, limit, until: t + limit, trail: [], mtAt: 0, payFixed: Math.round(pay) };
}
function misView(a) {
  const m = a.mis; if (!m) return null;
  const c = m.steps[m.i];
  const cur = c && { tw: c.k === 'twist' ? MISFUN.TWISTS.find(w => w[0] === c.tw)?.[3].map(x => x[0]) : undefined, area: c.area || 'town', k: c.k, x: c.x, y: c.y, label: c.label, icon: c.icon, who: c.who, items: c.items, sec: c.sec, prog: c.prog, hc: c.hc, animal: c.animal, to: c.to, phase: c.phase, fx: c.fx, fy: c.fy, cx: c.cx, cy: c.cy, co: c.co, fk: c.fk, ft: c.ft, cg: c.cg ? { k: c.cg.k, v: Math.round(c.cg.v), eyes: c.cg.eyes } : undefined };
  return { exam: m.exam || 0, arc: m.arc || 0, kind: m.kind || '', who: m.kind === 'icu' ? m.who : undefined, title: m.title, icon: m.icon, story: m.story, i: m.i, until: m.until, t0: m.t0, steps: m.steps.map((s, j) => ({ k: s.k, label: s.label, done: j < m.i })), cur };
}
const ecoMis = (a, m, ...r) => { if (!a.ai && !isAdmin(a)) ECO.mission(ecoDay(), m.car, ...r); };   // 📊 how missions end (server/ecostat.js)
function misNext(a) {
  const m = a.mis; m.i++;
  if (m.i < m.steps.length) { FX0(a, 'step'); markMe(a); return; }
  const t = now(), min = (t - m.t0) / 60000, early = t - m.t0 < m.limit * .5;
  const pay0 = m.payFixed ? Math.round(m.payFixed * 1.4 * (early ? 1.25 : 1) * jobPay(a) * (1 + boost(a, m.car))) : Math.round((115 + 75 * Math.min(min, m.limit / 60000 * .5)) * (MIS.PAY[m.car] || 1) * (early ? 1.25 : 1) * jobPay(a) * (1 + boost(a, m.car)));
  const sn = MISFUN.stars({ frac: (t - m.t0) / m.limit, acc: m.acc, wrong: m.wrong, pen: m.pen }), fans = a.misFan?.[m.car] || 0;   // ⭐ 1–3 stars, tips, regulars
  const pay1 = Math.round(pay0 * Math.max(.5, 1 + (m.bonus || 0)) * (m.arc ? 1.5 : m.exam ? 1.3 : 1)), tipv = MISFUN.tip(pay1, sn, fans), pay = pay1 + tipv;
  if (sn === 3 && !m.kind) { a.misFan = { ...a.misFan, [m.car]: fans + 1 }; const ft = MISFUN.fanTitle(fans + 1); if (ft && ft !== MISFUN.fanTitle(fans)) feed(`⭐ ${a.name} ${ft}แล้ว! (${G_CAR_NAME(m.car)})`); }
  a.mis = null; if (m.kind === 'icu') { a.icuNext = t + D.ICU.next; a.misNext = Math.max(a.misNext || 0, t + 18000); quest(a, 'treat'); stat(a, 'treated'); feed(`🚑 หมอ${a.name} ช่วยชีวิตคนไข้ในเคส "${m.title}" สำเร็จ`); } else { a.misNext = t + 18000; a.misOn = a.misNext + MISOFF.ON; if (m.car === 'doctor') a.icuNext = Math.max(a.icuNext || 0, t + 18000); quest(a, 'job_' + m.car); stat(a, 'jobmis'); if (m.car === 'detective') a.cases = [...(a.cases || []), { t: m.title, i: m.icon, d: t, c: m.steps.filter(s => s.k === 'talk' || s.k === 'find').map(s => s.label).slice(0, 4) }].slice(-40); }   /* 🕵️ the case notebook */ earn(a, pay); addXp(a, JX.misXp(m.car), m.car); stat(a, 'missions'); joy(a, 6); markMe(a);   // save-ok: the finished mission clears itself
  ecoMis(a, m, 'ok', min, (t - m.t0) / m.limit, a.lastDed?.gross ?? pay, sn, m.acc?.length, m.skip);   // 📊
  const dd = a.lastDed || { tax: 0, loan: 0, net: pay }, ded = [dd.tax ? `ภาษี ${money(dd.tax)}` : '', dd.loan ? `ผ่อนกู้ ${money(dd.loan)}` : ''].filter(Boolean).join(' · ');
  send(a, { t: 'mstar', icu: m.kind === 'icu' ? m.who || 1 : 0, title: m.title, icon: m.icon, pay: dd.gross ?? pay, net: ded ? dd.net : 0, ded, cap: dd.cap < 1 ? [dd.cap < .5 ? 5 : 3, Math.round(dd.cap * 100)] : 0, early, n: sn, tip: tipv, fans: sn === 3 && !m.kind ? fans + 1 : 0,
    why: MISFUN.starWhy({ frac: (t - m.t0) / m.limit, acc: m.acc, wrong: m.wrong, pen: m.pen, skip: m.skip }) });   // 💰 everything about the pay is on this one card (it was a long notice beside a card with only stars)
  if (m.exam) {   // 🎖️ promotion exam: 2+ stars to pass
    if (sn >= 2) { a.rkOk = { ...a.rkOk, [m.car]: m.exam }; const nt = RANK.titleOf(m.car, m.exam); feed(`🎖️ ${a.name} สอบผ่าน เลื่อนขั้นเป็น${nt}!`); toast(a, `🎖️ สอบผ่าน! เลื่อนขั้นเป็น${nt}${RANK.NO_SALARY.has(m.car) ? '' : ` เงินเดือนฐานเป็น ${RANK.RANKS[m.exam][2].toLocaleString()} LC/วัน`}`, '🎖️'); send(a, { t: 'mfx', kind: 'promo' }); }
    else toast(a, '😢 สอบเลื่อนขั้นไม่ผ่าน (ต้องได้ 2 ดาวขึ้นไป) ลองสอบใหม่ได้ที่ NPC อาชีพ', '🎖️', false);
  }
  if (m.arc) { a.arcEp = { ...a.arcEp, [m.car]: Math.max(a.arcEp?.[m.car] || 0, m.arc) }; if (m.arc >= 3) feed(`📖 ${a.name} เล่นเนื้อเรื่องอาชีพ${G_CAR_NAME(m.car)}จบครบ 3 ตอนแล้ว!`); }
}
const G_CAR_NAME = c => D.CAREERS?.[c]?.name || c;
const FX0 = (a, kind) => send(a, { t: 'mfx', kind });
// ⭐ stars on the way to g: they lie in c.co, what they bring adds up in m.stars -> how much more just now
function starWalk(a, c, m, g) {
  if (!c.co) { const A = D.AREAS.find(r => r.id === 'town'); c.co = CHASE.stars(a, g, (x, y) => x > A.x && y > A.y && x < A.x + A.w - 1 && y < A.y + A.h - 1 && !D.blocked(x + .5, y + .5), (x, y) => D.TILES[y][x] === 'D'); if (c.co.length) markMe(a); }
  const n = CHASE.pick(c.co, a); if (!n) return 0;
  const e = CHASE.pay(m.stars || 0, n); m.stars = (m.stars || 0) + e; send(a, { t: 'mfx', kind: 'star', x: a.x, y: a.y, p: Math.round(m.stars * 100), full: e < .001 ? 1 : 0 }); markMe(a); return e;
}
// 🎭 a mission's talk: the page gets the mood, then the question (rules: server/misplay.js)
const misSay = (a, c) => send(a, { t: 'mq', who: c.who, q: c.q, ans: c.ans, md: c.md ? { v: c.md.v, d: c.md.d, say: c.md.say, e: c.md.e, cue: c.md.cue, act: c.md.n > 0 ? MP.ACT : undefined } : undefined });
const misSpot = (x, y) => { const L = reachFrom(x, y, 3, 7, 3).filter(p => MP.clear(x, y, p[0] + .5, p[1] + .5, chaseOk)); if (!L.length) return null; const p = pick(L); return [p[0] + .5, p[1] + .5]; };
const misUp = (a, s, up, good = 1) => send(a, { t: 'mfx', kind: 'play', x: a.x, y: a.y, s, p: Math.round((up || 0) * 100), good });
function misTick(a, t, dt) {
  const m = a.mis, c = m.steps[m.i];
  if (t > m.until) ecoMis(a, m, 'late');   // 📊
  if (t > m.until) { a.mis = null; if (m.kind === 'icu') a.icuNext = t + D.ICU.next; else a.misNext = t + 36000; joy(a, -3); markMe(a); return toast(a, `⏰ หมดเวลา! ภารกิจ "${m.title}" ล้มเหลว`, '😢', false); }
  if (c && MIS.insideTarget(c, D.roomAt(a.x, a.y)?.outside)) return misNext(a);   // already inside that building
  if (!c || areaId(a) !== (c.area || 'town')) return;
  const d = Math.hypot(a.x - c.x, a.y - c.y);
  const last = m.trail[m.trail.length - 1]; if (!last || Math.hypot(a.x - last[0], a.y - last[1]) > .35) { m.trail.push([a.x, a.y]); if (m.trail.length > 80) m.trail.shift(); }
  if (!c.area && c.k !== 'twist') {   // ⭐ stars on the way of a long walk
    const g = c.k === 'escort' ? { x: c.fx, y: c.fy } : c.k === 'chase' ? { x: c.cx, y: c.cy } : c;
    const e = starWalk(a, c, m, g); if (e) m.bonus = (m.bonus || 0) + e;
  }
  let live = false;
  switch (c.k) {
    case 'go': if (d < 1.6) misNext(a); return;
    case 'deliver': {   // 📦 fragile, hot or secret: server/misplay.js
      if (c.cg === undefined) { const k = MP.cargoOf(m.car, c.label, m.title); if (k && !(m.cgN >= 2)) { MP.load(c, a, k, chaseOk); if (c.cg) { m.cgN = (m.cgN || 0) + 1; toast(a, `${MP.CARGO[k][0]} ${MP.CARGO[k][1]}`, MP.CARGO[k][0]); markMe(a); } } else c.cg = null; }
      if (d < 1.6) { const h = MP.handOver(m, c); if (h) misUp(a, h.s === 2 ? 'ของสมบูรณ์!' : h.s ? 'พอรับได้' : 'ของเยินไปหน่อย', h.up, h.s); return misNext(a); }
      if (!c.cg) return; const e = MP.carry(c, a, dt, t, chaseOk); if (e) misUp(a, e === 'bump' ? 'กระแทก! เดินช้าลงหน่อย' : 'โดนเห็น! หลบเร็ว', 0, 0); live = true; break;
    }
    case 'find': {   // 🔍 warm and cold
      if (!c.fk) { MP.hide(c, a, reachFrom(c.x, c.y, 4, 14, 3).filter(p => Math.hypot(p[0] + .5 - c.hc[0], p[1] + .5 - c.hc[1]) < c.hc[2] - 1), chaseOk); markMe(a); }
      if (d < 1.4) { misUp(a, 'เจอแล้ว!', c.fk.some(f => f[2]) ? 0 : MP.add(m, .04)); return misNext(a); }
      const f = MP.seek(c, a); if (f) { m.until -= 5000; misUp(a, f, 0, 0); markMe(a); } return;
    }
    case 'twist': m.until += dt * 1000; if (c.sentAt && t - c.sentAt > 30000) { toast(a, '🔀 ปล่อยเหตุการณ์ผ่านไป ทำภารกิจต่อ', '🔀'); return misNext(a); }   // ignored for 30 s: no effect, go on
      if (!c.sentAt) { c.sentAt = t; const w = MISFUN.TWISTS.find(x => x[0] === c.tw); send(a, { t: 'mtw', icon: w[1], text: w[2], ch: w[3].map(x => x[0]) }); } return;   // 🔀 the clock waits for the choice
    case 'talk':
      if (d < 1.8 && !c.asked && t > (c.askAt || 0)) { c.asked = true; misSay(a, c); }
      if (d > 4) c.asked = false;
      return;
    case 'collect': {
      let got = false;
      for (const it of c.items) if (!it[2] && Math.hypot(a.x - it[0], a.y - it[1]) < 1.2) { it[2] = 1; got = true; }
      if (got) { FX0(a, 'pick'); if (c.items.every(it => it[2])) misNext(a); else markMe(a); }
      return;
    }
    case 'work':
      if (m.kind === 'icu' && !c.gdone && d < 1.9 && ICUG.kindFor(c) && (!c.bed || Math.hypot(a.x - ST.icu.x, a.y - ST.icu.y) < 2.1)) { if (!m.game) { m.game = ICUG.make(ICUG.kindFor(c), lvl(a, 'doctor'), m.who || 'คนไข้'); markMe(a); } break; }   // 🏥 hands-on: the clock runs, the bar waits for the game
      if (d < 1.9 && !a.down && !MISBOOST.held(m.mini, m.i, t)) { c.prog = Math.min(c.sec, c.prog + dt * GR.speed(GR.level(a, m.car))); live = true; if (c.prog >= c.sec) { MISFUN.stood(m, c); return misNext(a); } }
      break;
    case 'chase': {
      const r = CHASE.flee(c, a, 'animal', dt, t, chaseOk); if (r === 'slip') FX0(a, 'slip');
      if (r === 'catch') { FX0(a, 'catch'); if (m.car === 'photographer') { phGot(a, PHOTO.CHASE[c.animal], 2); } return misNext(a); }
      live = true; break;
    }
    case 'escort': {
      if (c.phase === 0) { if (Math.hypot(a.x - c.fx, a.y - c.fy) < 1.6) { c.phase = 1; m.trail = [[a.x, a.y]]; markMe(a); } live = true; break; }
      { const w = MP.walk(c, a, dt, t, misSpot);   // 👫 a balloon, sore legs, a turning world: server/misplay.js
        if (w === 'good' || w === 'late') { m.trail = [[a.x, a.y]]; misUp(a, MP.EV[c.last].ok, w === 'good' ? MP.add(m, .04) : 0); } if (w === 'start') FX0(a, 'step'); if (w) { live = true; break; } }
      const fd = Math.hypot(a.x - c.fx, a.y - c.fy); c.wait = fd > 9;
      if (fd > 1.4) {                         // follow your footsteps (never through walls); far behind = still walks on (used to stand frozen: "ยายค้าง")
        while (m.trail.length > 1 && Math.hypot(m.trail[0][0] - c.fx, m.trail[0][1] - c.fy) < .3) m.trail.shift();
        // cut corners: head for the newest footstep in clear view, so backtracking / overshooting the customer does not make them walk the detour too
        const clear = (x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .3); for (let i = 1; i <= n; i++) if (D.blocked(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; };
        if (t > (c.losAt || 0)) { c.losAt = t + 400; for (let j = m.trail.length - 1; j > 0; j--) if (Math.hypot(m.trail[j][0] - c.fx, m.trail[j][1] - c.fy) < 12 && clear(c.fx, c.fy, m.trail[j][0], m.trail[j][1])) { m.trail.splice(0, j); break; } }
        const tgt = m.trail[0] || [a.x, a.y];
        const dx = tgt[0] - c.fx, dy = tgt[1] - c.fy, l = Math.hypot(dx, dy) || 1, st = Math.min(l, 2.5 * dt);
        c.fx += dx / l * st; c.fy += dy / l * st;
      }
      if (Math.hypot(c.fx - c.to.x, c.fy - c.to.y) < 2.2) return misNext(a);
      live = true; break;
    }
  }
  if (live && t > m.mtAt) { m.mtAt = t + 200; send(a, { t: 'mt', k: c.k, prog: c.prog, cx: c.cx, cy: c.cy, st: c.st, ti: c.ti || 0, g: c.g || 0, fx: c.fx, fy: c.fy, wait: c.wait ? 1 : 0, phase: c.phase, ev: c.ev ? { k: c.ev.k, m: c.ev.m, p: +c.ev.p.toFixed(2), ...MP.EV[c.ev.k] } : undefined, cg: c.cg ? { v: Math.round(c.cg.v), w: +(c.cg.k === 'frag' ? c.cg.w / 100 : c.cg.w / MP.EYE.hold).toFixed(2) } : undefined }); }
}

// 📸 photographer: free shots at photo spots, the album, hire-a-photographer (rules: server/photo.js)
const phAt = k => { const st = ST[MIS.PLACES[k] || k]; return st ? { x: st.x, y: st.y } : null; };
function phGot(a, id, st) {   // a photo for the album (+ weekly stars); toasts a new photo / a finished section
  if (!id || st < 1) return; const r = PHOTO.addPhoto(a, id, st); PHOTO.addStars(a, st, weekKey()); a.sd = true;
  if (r.section) { a.gems = (a.gems || 0) + PHOTO.SECTION_GEMS; toast(a, `📔 อัลบั้มหมวด ${PHOTO.CATS[r.section]} ครบแล้ว! ได้ 💎${PHOTO.SECTION_GEMS}`, '📔'); }
  else if (r.fresh) toast(a, `📔 รูปใหม่ในอัลบั้ม: ${PHOTO.BY[id].name} ${'⭐'.repeat(st)} (${PHOTO.count(a)}/${PHOTO.ALBUM.length})`, '📸');
  markMe(a);
}
function photoAct(a, m) {
  const t = now(), day = dayKey(), wk = weekKey(), isPh = a.career === 'photographer' || allJobs(a);
  const here = () => isPh && areaId(a) === 'town' && !a.down ? PHOTO.shotsHere(a, phAt, hourNow(), ev('rain')) : [];
  if (m.op === 'look') return send(a, { t: 'phlook', here: here().map(x => [x.id, PHOTO.shotToday(a, x.id, day) ? 1 : 0]), top: PHOTO.board(town.people().filter(o => !isAdmin(o)), wk, 5, faceOf), me: PHOTO.weekStars(a, wk) });
  if (m.op === 'shoot') {
    if (!isPh) return toast(a, 'ถ่ายรูปรับงานได้เฉพาะอาชีพช่างภาพ', '📸', false);
    const x = PHOTO.BY[m.id]; if (!x || !here().includes(x)) return toast(a, 'ต้องยืนอยู่ที่จุดถ่ายรูป (ดูจุดในอัลบั้ม 📔)', '📸', false);
    if (PHOTO.shotToday(a, x.id, day)) return toast(a, 'วันนี้ถ่ายรูปนี้ไปแล้ว พรุ่งนี้มาใหม่', '📸', false);
    if (a.phShot?.hire) return toast(a, 'ถ่ายรูปให้ผู้จ้างให้เสร็จก่อน', '📸', false);
    if (!cd(a, 'phshot', 1500) || !spend(a, PHOTO.SHOT_E)) return;
    const sp = PHOTO.spec(x.subj, x.id); a.phShot = { id: x.id, sp, t0: t };
    return send(a, { t: 'mini', ...sp, icon: '📸', hint: PHOTO.HINT, label: x.name, own: 1 });
  }
  if (m.op === 'snap') {
    const g = a.phShot; if (!g) return; a.phShot = null;
    const st = PHOTO.stars(PHOTO.judge(g.sp, m.taps, t - g.t0, m.call));
    if (g.hire) {   // 🤝 a hired portrait: the fee (held since accept) goes to the photographer, or back on a miss
      const c = [...accounts.values()].find(o => o.id === g.hire.from);
      if (!st) { if (c) { credit(c, g.hire.fee); toast(c, `📷 ${a.name} ถ่ายเบลอ คืนเงิน ${money(g.hire.fee)} แล้ว`, '📸', false); } return toast(a, '📷 ภาพเบลอ! คืนเงินให้ผู้จ้างแล้ว', '📸', false); }
      credit(a, g.hire.fee, c || a); PHOTO.addStars(a, st, wk); addXp(a, 1); stat(a, 'phhire'); a.sd = true;
      if (c) { PHOTO.portrait(c, a.name, st, t); c.sd = true; if (c.ws) { markMe(c); toast(c, `📸 ${a.name} ถ่ายรูปให้คุณแล้ว ${'⭐'.repeat(st)} · ดูได้ในโปรไฟล์`, '📸'); } }
      markMe(a); return toast(a, `📸 ถ่ายรูปให้ ${g.hire.name} ${'⭐'.repeat(st)} · ได้ค่าจ้าง ${money(g.hire.fee)}`, '📸');
    }
    if (!st) return toast(a, '📷 ภาพเบลอ! ลองใหม่ได้ (ไม่เสียโควต้าวันนี้)', '📸', false);
    PHOTO.daily(a, day).ids.push(g.id);
    const pay = Math.round(PHOTO.SHOT_PAY * st * jobPay(a) * (1 + (boost(a, 'photographer') || 0)));
    earn(a, pay); addXp(a, st / 3); phGot(a, g.id, st);
    return toast(a, `📸 ${PHOTO.BY[g.id].name} ${'⭐'.repeat(st)} · ได้ ${money(pay)}`, '📸');
  }
  if (m.op === 'hire') {
    const o = online.get(m.id), fee = Math.floor(+m.fee);
    if (!o || o === a || o.career !== 'photographer') return toast(a, 'คนนี้ไม่ใช่ช่างภาพ', '📸', false);
    if (!PHOTO.feeOk(fee)) return toast(a, `ค่าจ้าง ${money(PHOTO.FEE_MIN)}–${money(PHOTO.FEE_MAX)}`, '📸', false);
    if (o.phReq && o.phReq.until > t) return toast(a, 'ช่างภาพคนนี้มีคนจ้างรออยู่ ลองใหม่อีกสักครู่', '📸', false);
    if (!cd(a, 'phhire', 5000)) return;
    o.phReq = { from: a.id, fee, until: t + PHOTO.HIRE_MS }; send(o, { t: 'phreq', name: a.name, fee });
    return toast(a, `📸 ส่งคำขอจ้าง ${o.name} ${money(fee)} แล้ว · ยืนใกล้ๆ กันไว้นะ (เงินจะหักเมื่อเขารับงาน)`, '📸');
  }
  if (m.op === 'accept' || m.op === 'decline') {
    const q = a.phReq; a.phReq = null; const c = q && online.get(q.from);
    if (!q || q.until < t || !c) return toast(a, 'คำขอหมดอายุแล้ว', '📸', false);
    if (m.op === 'decline') return toast(c, `${a.name} ไม่สะดวกรับงานถ่ายรูปตอนนี้`, '📸', false);
    if (areaId(c) !== areaId(a) || Math.hypot(c.x - a.x, c.y - a.y) > PHOTO.HIRE_NEAR) { toast(c, `${a.name} อยากถ่ายให้ แต่อยู่ไกลเกินไป เดินไปใกล้ๆ แล้วจ้างใหม่`, '📸', false); return toast(a, 'ผู้จ้างอยู่ไกลเกินไป (ต้องห่างไม่เกิน 6 ช่อง)', '📸', false); }
    if (!pay(c, q.fee)) { toast(a, 'ผู้จ้างเงินไม่พอแล้ว', '📸', false); return; }
    const sp = PHOTO.spec('couple', null); a.phShot = { hire: { from: c.id, fee: q.fee, name: c.name }, sp, t0: t };
    const job = a.phShot; setTimeout(() => { if (a.phShot !== job) return; a.phShot = null; credit(c, q.fee); toast(c, `📷 ${a.name} ไม่ได้ถ่าย คืนเงิน ${money(q.fee)} แล้ว`, '📸', false); }, PHOTO.HIRE_MS).unref?.();   // never shot: the fee goes back
    toast(c, `📸 ${a.name} รับงานแล้ว กำลังถ่ายรูปให้คุณ... ยิ้ม!`, '📸');
    return send(a, { t: 'mini', ...sp, icon: '📸', hint: PHOTO.HINT, label: `ถ่ายรูป ${c.name}`, own: 1 });
  }
}
function misAct(a, m) {
  if (m.op === 'boost') {   // 💪 tapping on a work step speeds it up (rules: server/misboost.js)
    const c = a.mis?.steps[a.mis.i], p = !a.down && areaId(a) === (c?.area || 'town') && c ? MISBOOST.boost(c, Math.hypot(a.x - c.x, a.y - c.y)) : null;
    if (p != null && cd(a, 'misboost', 190, true)) c.prog = p; return;
  }
  if (m.op === 'big') return town.bigHelp(a);
  if (m.op === 'mini0') {   // ⚡ start the action mini-game of a work step (rules: server/misfun.js)
    const c = a.mis?.steps[a.mis.i]; if (c?.k !== 'work' || a.down || areaId(a) !== (c.area || 'town') || Math.hypot(a.x - c.x, a.y - c.y) > 2.2) return;
    const sp0 = a.mis.car === 'photographer' ? PHOTO.nearestPlace({ x: c.x, y: c.y }, phAt) : null;   // 📸 the viewfinder shows the spot (and its album photo if it is one)
    const spec = MISFUN.miniSpec(a.mis.car, Math.random, sp0 ? { bg: sp0.id, subj: sp0.subj } : { icon: c.icon }); a.mis.mini = { spec, t0: now(), i: a.mis.i, ph: sp0?.id }; c.mg = 1;
    return send(a, { t: 'mini', car: a.mis.car, ...spec.pub, icon: c.icon || spec.pub.icon, label: c.label });
  }
  if (m.op === 'mini') {
    const mm = a.mis?.mini; if (!mm || mm.i !== a.mis.i) return;
    if (m.skip === 2) { const c = a.mis.steps[a.mis.i]; a.mis.mini = null; if (c?.k !== 'work' || a.down) return; MISFUN.skipGame(a.mis, c); return misNext(a); }   // ⏩ done without playing
    if (m.skip) { a.mis.mini = null; return; }   // ✕: the bar goes on by itself
    const sc = MISFUN.miniScore(mm.spec, m, now() - mm.t0); a.mis.mini = null; if (sc == null) return;
    if (sc <= 0) return toast(a, '😅 พลาด! ลองใหม่อีกที (หรือยืนทำไปเรื่อยๆ ก็ได้)', '⚡', false);
    (a.mis.acc ||= []).push(sc); if (mm.spec.pub.g === 'hire') a.hireR = { t: now(), s: sc }; if (mm.spec.pub.g === 'photo') phGot(a, mm.ph, PHOTO.stars(sc)); toast(a, sc >= 1 ? '⚡ เป๊ะมาก! งานเสร็จ' : `⚡ งานเสร็จ (แม่น ${Math.round(sc * 100)}%)`, '⚡'); return misNext(a);
  }
  if (m.op === 'twist') {   // 🔀 the choice at a twist
    const ms = a.mis, c = ms?.steps[ms.i], tw = c?.k === 'twist' && MISFUN.TWISTS.find(w => w[0] === c.tw), ch = tw && tw[3][+m.i]; if (!ch) return;
    const e = ch[1]; ms.bonus = (ms.bonus || 0) + (e.pay || 0); ms.pen = (ms.pen || 0) + (e.pen || 0);
    if (e.virtue) addVirtue(a, e.virtue);
    if (e.time) ms.until -= e.time * 1000;
    if (e.hp) a.health = Math.max(1, (a.health || 100) + e.hp);
    if (e.add) { const ex = misSteps(e.add, { x: a.x, y: a.y }); ms.steps.splice(ms.i + 1, 0, ...ex.steps); ms.until += Math.round((ex.est + 20) * 1000); }
    toast(a, `${tw[1]} ${ch[0]}${e.pay > 0 ? ` · ค่าจ้าง +${Math.round(e.pay * 100)}%` : e.pay < 0 ? ` · ค่าจ้าง ${Math.round(e.pay * 100)}%` : ''}${e.virtue > 0 ? ` · ความดี +${e.virtue}` : e.virtue < 0 ? ` · ความดี ${e.virtue}` : ''}${e.pen ? ' · ดาวลด' : ''}`, tw[1]);
    return misNext(a);
  }
  if (m.op === 'start') {
    const car = allJobs(a) && MIS.M[m.car] ? m.car : a.career;
    if (!car || car === 'none' || !MIS.M[car]) return toast(a, 'ต้องมีอาชีพก่อน ถึงจะรับภารกิจได้', 'ℹ️', false);
    if (a.mis) return toast(a, 'คุณมีภารกิจค้างอยู่แล้ว', 'ℹ️', false);
    if (MISOFF.onward(a, car, now(), m.mode)) { if (deskShut(a, car)) return; }   // ⏭️ straight after the last one
    else if (!isAdmin(a)) {                                    // missions are handed out by the job's NPC
      const st = ST[m.st], ok = st && st.id === 'staff_' + car && areaId(a) === st.area && Math.hypot(a.x - st.x, a.y - st.y) < (st.r || 1.5) + 2.5;
      if (!ok) return toast(a, 'รับภารกิจได้ที่ NPC ของอาชีพคุณ', '📋', false);
      if (deskShut(a, car)) return;
    }
    if ((a.misNext || 0) > now() && !(isAdmin(a) && a.god?.nocd)) return toast(a, `ยังไม่มีงานใหม่ รออีก ${Math.ceil((a.misNext - now()) / 1000)} วินาที`, '⏳', false);
    const out = D.roomAt(a.x, a.y)?.outside, where = out ? D.areaAt(out.x, out.y)?.id : areaId(a);
    if (where !== 'town' && where !== 'temple') return toast(a, 'ภารกิจอาชีพทำในตัวเมือง กลับเข้าเมืองก่อนนะ', '🏙️', false);   // 🙏 monks / temple boys get their missions inside the temple grounds
    if (a.down) return;
    let def = null, exam = 0, arc = 0; const L = lvXp(car, a.xp[car] || 0), ok = rkOk(a, car, L);
    if (m.mode === 'exam') {   // 🎖️ promotion exam: two jobs back to back, 2+ stars to pass
      if (RANK.rankOf(L) <= ok) return toast(a, 'ยังไม่ถึงเลเวลสอบเลื่อนขั้น', '🎖️', false);
      const l = MIS.M[car], i1 = rint(0, l.length - 1), i2 = (i1 + rint(1, l.length - 1)) % l.length; exam = ok + 1;
      def = [`สอบเลื่อนขั้น: ${l[i1][0]}`, '🎖️', `ข้อสอบเป็น${RANK.titleOf(car, exam)} (ต้องได้ 2 ดาว) · ${l[i1][2]} · แล้วต่อด้วย: ${l[i2][2]}`, [...l[i1][3], ...l[i2][3]]];
    }
    if (m.mode === 'arc') {    // 📖 the career's story, one episode per rank
      const A = MISARC.ARC[car], ep = a.arcEp?.[car] || 0;
      if (!A || ep >= A.length) return toast(a, 'เล่นเนื้อเรื่องอาชีพนี้ครบทุกตอนแล้ว', '📖', false);
      if (RANK.held(L, ok) < ep) return toast(a, `ตอนที่ ${ep + 1} ปลดล็อกเมื่อได้ขั้น${RANK.titleOf(car, ep)} · สอบเลื่อนขั้นที่ NPC อาชีพให้ผ่านก่อน`, '📖', false);
      arc = ep + 1; def = [`📖 ตอนที่ ${arc}: ${A[ep][0]}`, A[ep][1], A[ep][2], A[ep][3]];
    }
    if (!spend(a, 5)) return;
    a.mis = misBuild(a, car, !def && m.idx != null && (isAdmin(a) || car === a.career && misDesk(a)?.includes(+m.idx)) ? +m.idx : null, def); a.misO = null; a.mis.exam = exam; a.mis.arc = arc; markMe(a);
    const hr = MP.hired(a.hireR, now(), a.mis); if (hr) { delete a.hireR; toast(a, `👔 ${hr}`, '👔'); }   // save-ok: told once
    return toast(a, `${a.mis.icon} ภารกิจใหม่: ${a.mis.title} — ${a.mis.story} (เวลา ${Math.round(a.mis.limit / 6000) / 10} นาที)${D.roomAt(a.x, a.y) ? ' · 🚪 เดินออกนอกอาคารเพื่อเริ่มทำภารกิจ' : ''}`, '📋');
  }
  if (!a.mis) return;
  if (m.op === 'quit') ecoMis(a, a.mis, 'quit');
  if (m.op === 'quit') { if (a.mis.kind === 'icu') a.icuNext = now() + D.ICU.next / 2; else a.misNext = now() + 30000; if (a.mis.car === 'doctor') { a.icuNext = Math.max(a.icuNext || 0, now() + 22500); a.misNext = Math.max(a.misNext || 0, now() + 22500); } a.mis = null; markMe(a); return toast(a, 'ยกเลิกภารกิจแล้ว', 'ℹ️', false); }   // save-ok: a quit case clears itself
  if (m.op === 'ask') { const c = a.mis.steps[a.mis.i]; if (c?.k !== 'talk' || a.down || Math.hypot(a.x - c.x, a.y - c.y) > 2.8 || !cd(a, 'misask', 700, true)) return; c.asked = true; return misSay(a, c); }   // 💬 the big button beside them: their window again, whenever it was closed or lost
  if (m.op === 'unask') { const c = a.mis.steps[a.mis.i]; if (c?.k === 'talk' && c.asked) { c.asked = false; c.askAt = now() + 2500; } return; }
  if (m.op === 'care') { const c = a.mis.steps[a.mis.i]; if (c?.k === 'escort' && !a.down && cd(a, 'miscare', 90, true)) MP.care(c, a); return; }   // 👫 the hand you give on the way
  if (m.op === 'feel') {   // 🎭 how you speak to them
    const c = a.mis.steps[a.mis.i]; if (c?.k !== 'talk' || !c.asked || !cd(a, 'misfeel', 250, true)) return; const r = MP.feel(c, +m.i); if (r === null) return;
    if (r === 'leave') { const p = misPlace('near', c); c.x = p.x; c.y = p.y; c.asked = false; c.askAt = now() + 1500; MP.talk(c, 1); a.mis.wrong = (a.mis.wrong || 0) + 1; a.mis.until += 8000; markMe(a); return toast(a, `${c.who.name} ไม่พอใจ เดินหนีไปแล้ว ตามไปคุยใหม่นะ`, '💨', false); }
    return misSay(a, c);
  }
  if (m.op === 'answer') {
    const c = a.mis.steps[a.mis.i]; if (!c || c.k !== 'talk' || !c.asked || c.md?.n > 0) return;
    if (+m.i === c.right) { const e = MP.talkEnd(a.mis, c); if (e) { misUp(a, 'ถูกใจมาก!', e.up); if (e.say) { toast(a, `💬 ${c.who.name}${e.say}`, '💬'); return misNext(a); } } toast(a, `✅ ${c.who.name}: ขอบคุณมาก เข้าใจแล้ว!`, '💬'); return misNext(a); }
    a.mis.until -= 20000; a.mis.wrong = (a.mis.wrong || 0) + 1; c.asked = false; c.askAt = now() + 2500; if (c.md) c.md.v = Math.max(20, c.md.v - 25), c.md.say = ''; markMe(a);
    return toast(a, `❌ ${c.who.name} ดูไม่ค่อยพอใจคำตอบนี้... (เสียเวลา 20 วิ) ลองคุยใหม่อีกครั้ง`, '💬', false);
  }
}
// ---- lost-dog cases (police): a dog hides somewhere reachable in town; find it (walk up to it) before the time limit
function dogSpot(a) {
  const A = D.AREAS.find(r => r.id === 'town'), sx = Math.floor(a.x), sy = Math.floor(a.y);
  if (areaId(a) !== 'town') return null;
  const dist = new Map([[sy * 4096 + sx, 0]]), q = [[sx, sy]], far = [];
  for (let i = 0; i < q.length; i++) {
    const [x, y] = q[i], d = dist.get(y * 4096 + x);
    if (d >= D.DOGQ.minSteps && d <= D.DOGQ.maxSteps && Math.hypot(x - sx, y - sy) >= 28 && D.TILES[y][x] !== 'D' && !D.roomAt(x + .5, y + .5)) far.push([x, y, d]);
    if (d >= D.DOGQ.maxSteps) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = ny * 4096 + nx;
      if (nx <= A.x || ny <= A.y || nx >= A.x + A.w - 1 || ny >= A.y + A.h - 1 || dist.has(k) || D.blocked(nx + .5, ny + .5)) continue;
      dist.set(k, d + 1); q.push([nx, ny]);
    }
  }
  return far.length ? pick(far) : null;
}
function almsTick(a, t) {
  const A = a.alms; if (a.career !== 'monk') { a.alms = null; markMe(a); return; }
  if (hourNow() >= D.TEMPLEQ.almsTo + 2) { a.alms = null; markMe(a); return toast(a, 'สายแล้ว จบการบิณฑบาตวันนี้ (ยังไม่ครบทุกจุด)', '🙏', false); }
  A.pts.forEach((p, i) => {   // distance only: on a laggy phone the server's position trails a little, so the reach is generous
    if (A.got[i] || Math.hypot(a.x - p[0], a.y - p[1]) > 3.2) return;
    A.got[i] = 1; const f = pick(D.TEMPLEQ.almsFood), tip = rint(...D.TEMPLEQ.almsTip);
    addItem(a, f, 1); earn(a, tip); quest(a, 'job_monk'); markMe(a); send(a, { t: 'tfx', kind: 'alms', x: p[0], y: p[1] });
    toast(a, `🙏 ญาติโยมหน้า${p[2]} ใส่บาตร ${D.ITEMS[f].icon}${D.ITEMS[f].name} + ปัจจัย ${money(tip)} (${A.got.filter(Boolean).length}/${A.pts.length})`, '🙏');
  });
  const w = ST.wat_pray;
  if (A.got.every(Boolean) && areaId(a) === 'temple' && Math.hypot(a.x - w.x, a.y - w.y) < 3) {
    const row = workRow(a, 'monk', t), pay = Math.round(D.TEMPLEQ.almsPay * jobPay(a) * (1 + WPAY.bonus(row))); a.alms = null; earn(a, pay); addXp(a, 1); joy(a, 8); markMe(a);   // save-ok
    feed(`🙏 ${a.name} บิณฑบาตครบทุกจุดแล้ว`);
    return toast(a, `🙏 กลับถึงวัด บิณฑบาตเสร็จเรียบร้อย ได้ปัจจัยจากวัด ${money(pay)} · อย่าลืมฉันเช้าก่อนเที่ยงนะ`, '🙏');
  }
}
// 🏃 the thief runs, the dog is shy (rules: server/chase.js); where they are goes out five times a second while you are near
const CHASE = require('./chase'), chaseOk = (x, y) => !D.blocked(x, y) && D.areaAt(x, y)?.id === 'town';
function dogMove(a, c, t, dt) {
  const q = c.ch ||= { cx: c.x, cy: c.y }, th = c.kind === 'thief';
  if (areaId(a) !== 'town' || Math.hypot(a.x - q.cx, a.y - q.cy) > 20) return '';
  const r = th ? CHASE.flee(q, a, 'thief', dt, t, chaseOk) : CHASE.coax(q, a, dt, t, chaseOk); c.x = q.cx; c.y = q.cy;
  if (r === 'slip' || r === 'shy' || t > (c.sAt || 0)) { c.sAt = t + 200; send(a, { t: 'ct', x: +c.x.toFixed(2), y: +c.y.toFixed(2), st: +(q.st ?? 1).toFixed(2), ti: q.ti || 0, g: q.g || 0, tr: +(q.tr || 0).toFixed(2), ev: r }); }
  return r;
}
function dogTick(a, t, dt) {
  const c = a.dogq, got = dogMove(a, c, t, dt);
  if (c.kind === 'thief') {
    if (got === 'catch') {
      const min = (t - c.t0) / 60000, early = t - c.t0 < c.limit * .5;
      const pay = Math.round((D.THIEFQ.base + D.THIEFQ.perMin * (c.wm ?? min / 2)) * (early ? 1.25 : 1) * jobPay(a) * (1 + boost(a, 'police')));
      a.dogq = null; a.thiefNext = t + D.THIEFQ.next; earn(a, pay); quest(a, 'job_police'); addXp(a, 1.2); stat(a, 'thieves'); joy(a, 8); markMe(a); send(a, { t: 'caught' });   // save-ok
      feed(`🚓 ${a.name} จับโจร "${c.name}" ได้แล้ว!`);
      return toast(a, `🚓 จับ "${c.name}" ได้แล้ว! ได้${c.stole}คืนเจ้าของ · รางวัล ${money(pay)}${early ? ' (จับไว โบนัส +25%)' : ''}`, '🚓');
    }
    if (t > c.until) { a.dogq = null; a.thiefNext = t + D.THIEFQ.next * 2; markMe(a); joy(a, -4); toast(a, `⏰ ช้าไป! "${c.name}" หนีออกนอกเมืองไปแล้ว`, '😤', false); }
    return;
  }
  if (got === 'home') {          // found!
    const min = (t - c.t0) / 60000, early = t - c.t0 < c.limit * .5;
    const pay = Math.round((D.DOGQ.base + D.DOGQ.perMin * (c.wm ?? min / 2)) * (early ? 1 + D.DOGQ.early : 1) * jobPay(a) * (1 + boost(a, 'police')));
    a.dogq = null; a.dogNext = t + D.DOGQ.next; earn(a, pay); quest(a, 'job_police'); addXp(a, 1); stat(a, 'dogs'); joy(a, 6); markMe(a);
    return toast(a, `🐕 เจอ "น้อง${c.name}" แล้ว! ส่งคืน${c.owner} ใช้เวลา ${Math.floor(min)} นาที ${Math.round((min % 1) * 60)} วิ${early ? ' · เจอเร็ว โบนัส +25%' : ''} · ได้ ${money(pay)}`, '🐕');
  }
  if (t > c.until) { a.dogq = null; a.dogNext = t + D.DOGQ.next * 2; markMe(a); toast(a, `⏰ หมดเวลา! ตามหา "น้อง${c.name}" ไม่ทัน ${c.owner}เสียใจมาก เคสล้มเหลว`, '😢', false); joy(a, -4); }
}
// a fish (or junk) landed: xp, the bag, the fish book, the news feed

return {
  FX0, G_CAR_NAME, almsTick, dogSpot, dogTick, icuCase, misAct, misDesk, misNext, misTick, misView, phAt, photoAct, posSt, reachFrom, starWalk,
};
};
