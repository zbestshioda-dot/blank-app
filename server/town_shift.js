'use strict';
// 🕒 a work shift: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), ECO = require('./ecostat'), JX = require('./jobxp'), SHIFT = require('./shift');
module.exports = town => {
const {
  ST, accounts, addXp, allJobs, areaId, boost, deskShut, earn, ecoDay, feed, godNoCd, isAdmin, jobPay, jobXp, markMe, now, pay, quest, send, spend, stat, toast,
  weekKey,
} = town;

// 🕒 a work shift (rules: server/shift.js): start beside the job's own person, one message per customer, the pay at the end
const shiftAt = (a, car) => { const s = ST[SHIFT.placeOf(car)]; return !!s && areaId(a) === s.area && (s.area !== 'town' || Math.hypot(a.x - s.x, a.y - s.y) < 12); };
function shiftAct(a, m) {
  const k = String(m.k || ''), car = Object.hasOwn(SHIFT.CAR, k) ? SHIFT.CAR[k] : '', s = a.shf, t = now();
  if (m.op === 'do' && s) { const r = SHIFT.done(s, +m.i, String(m.a || ''), +m.p, t); return r && send(a, { t: 'sh', op: 'pt', ...r }); }
  if (m.op === 'slip' && s) return SHIFT.slip(s, +m.i);
  if (m.op === 'lost' && s) return SHIFT.lost(s, +m.i);
  if (m.op === 'end') return shiftEnd(a);
  if (!car) return;
  if (m.op === 'info') return send(a, { t: 'sh', op: 'info', k, top: SHIFT.top([...accounts.values()].filter(o => !isAdmin(o)), k, weekKey()) });
  if (a.career !== car && !allJobs(a)) return toast(a, `กะนี้สำหรับ${D.CAREERS[car].name}`, '🚫', false);
  if (m.op === 'up') {   // a helper: bought in order, once
    const c = SHIFT.upPrice(a.shift, k, m.n); if (!c || !pay(a, c)) return send(a, { t: 'sh', op: 'upno', k, n: a.shift?.up?.[k] || 0 });
    a.shift = { ...(a.shift || {}), up: { ...(a.shift?.up || {}), [k]: (a.shift?.up?.[k] || 0) + 1 } }; a.sd = true; markMe(a);
    return send(a, { t: 'sh', op: 'up', k, n: a.shift.up[k] });
  }
  if (m.op !== 'start' || a.down) return;
  if (!shiftAt(a, car)) return toast(a, SHIFT.PLACE[car] ? `เข้ากะได้ที่${ST[SHIFT.PLACE[car]].label}` : 'เข้ากะได้ที่ที่ทำงานของคุณ เดินไปหาเจ้าหน้าที่ประจำอาชีพก่อนนะ', '📍', false);
  if (deskShut(a, car)) return;
  if (s) shiftEnd(a);
  const nx = (a.jgNext || {})['sh_' + k] || 0; if (nx > t && !godNoCd(a)) return toast(a, `พักก่อน อีก ${Math.ceil((nx - t) / 1000)} วินาทีค่อยเข้ากะใหม่`, '⏳', false);
  if (town.depressed(a)) return toast(a, 'ไม่มีจิตใจจะทำงาน... (ความสุขต่ำมาก)', '😞', false);
  if (!spend(a, SHIFT.ENERGY)) return;
  const n = a.shf = SHIFT.open(k, jobXp(a.xp[car] || 0).L, a.shift?.up?.[k] || 0, D.RECIPES, t + 2500); n.car = car; markMe(a);   // (3, 2, 1 on the page first)
  setTimeout(() => { if (a.shf === n) shiftEnd(a); }, SHIFT.MS + 8500);   // the page fell asleep or the line dropped: the work done so far is still paid (a player who comes back in time goes on)
  send(a, { t: 'sh', op: 'go', k, X: n.X, L: n.L, first: a.shift?.n?.[k] ? 0 : 1 });
}
function shiftEnd(a) {
  const s = a.shf; if (!s) return; a.shf = null;
  const t = now(), r = SHIFT.result(s, t), k = s.k, car = s.car;
  a.jgNext = { ...(a.jgNext || {}), ['sh_' + k]: t + SHIFT.CD * 1000 };
  const { rec, best, was } = SHIFT.record(a.shift, s, r.g, weekKey()), firstS = r.g === 'S' && a.shift?.g?.[k] !== 'S'; if (s.score > 0) a.shift = rec; a.sd = true;
  let net = 0; const xp0 = a.xp?.[car] || 0;
  if (r.pay > 0) {
    net = earn(a, Math.round(r.pay * jobPay(a) / D.JOB_PAY_MUL * (1 + boost(a, car) || 1))); addXp(a, JX.misXp(car) * r.part, car); town.joy(a, r.g ? 6 : 1); quest(a, 'play');
    if (r.g && r.part > .6) { quest(a, 'work'); quest(a, 'job_' + car); stat(a, 'jobmis'); stat(a, 'missions'); }   // a shift takes as long as one mission
  }
  if (!isAdmin(a)) ECO.shift(ecoDay(), car, r.g, net, Math.max(0, t - s.t0) / 60000);   // 📊
  if (firstS && !isAdmin(a)) feed(`🏅 ${a.name} เข้ากะ${D.CAREERS[car].name}ได้เกรด S ครั้งแรก!`);
  markMe(a); send(a, { t: 'sh', op: 'end', k, g: r.g, score: s.score, best: best ? 1 : 0, was, n: s.n, miss: s.miss, row: s.best, pay: net, xp: Math.round(((a.xp?.[car] || 0) - xp0) * 10) / 10, next: a.jgNext['sh_' + k] });
}

return {
  shiftAct, shiftEnd,
};
};
