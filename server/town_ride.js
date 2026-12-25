'use strict';
// 🛵 passengers, games of a job: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), HOP = require('./hop'), WPAY = require('./workpay');
module.exports = town => {
const {
  addXp, allJobs, boost, deskShut, dist, earn, godNoCd, inJail, isAdmin, jobPay, markMe, money, now, online, place, quest, riding, rint, send, spend, standUp, sus,
  toast, workRow,
} = town;

// 🛵 passengers: ride pillion on a friend's bike, or in their car. The passenger just follows the driver around.
const seatsOf = k => HOP.seatsOf(D.VEHICLES, k);   // rules: server/hop.js
const passengersOf = d => [...online.values()].filter(p => p.pass === d.id);
// driver d, rider f: f hops on if a seat is free (no asking)
function hopOn(d, f) {
  const why = HOP.hopWhy({ seats: riding(d) ? seatsOf(d.ride) : 0, taken: passengersOf(d).length, far: dist(d, f), busy: !!(f.pass || f.down || inJail(f) || f.hgI != null), driverBusy: !!(inJail(d) || d.hgI != null) });
  if (why) return toast(f, { noseat: `${d.name} ไม่ได้ขี่มอไซค์หรือขับรถที่มีที่นั่งให้ซ้อนอยู่`, busy: 'ตอนนี้ขึ้นรถไม่ได้', gone: 'ขึ้นรถไม่ได้แล้ว (รถออกไปแล้ว)', full: 'รถคันนั้นเต็มแล้ว', far: `เดินเข้าไปใกล้ ${d.name} ก่อน` }[why], '🛵', false);
  standUp(f); f.ride = ''; f.cast = null; f.pass = d.id; f.passOut = { x: f.x, y: f.y }; place(f, d.x, d.y, true); markMe(f); markMe(d); town.sendRoster();
  const moto = D.VEHICLES[d.ride].kind === 'moto';
  toast(f, `${moto ? '🛵 ซ้อนท้าย' : '🚗 ขึ้นรถ'} ${d.name} แล้ว! กดปุ่ม "ลงรถ" เพื่อลง`, moto ? '🛵' : '🚗');
  toast(d, `${f.name} ${moto ? 'ซ้อนท้าย' : 'ขึ้นรถ'}คุณแล้ว · ไม่อยากให้ซ้อน กดปุ่ม 😌 พัก เพื่อเหวี่ยงลง`, moto ? '🛵' : '🚗');
}
// driver d flings every passenger off (rest button while riding with passengers)
function flingOff(d) {
  passengersOf(d).forEach((p, i) => {
    p.pass = null; const to = HOP.flingTo(d.x, d.y, i), ok = D.areaAt(to.x, to.y)?.kind !== 'room' && !D.blocked(to.x, to.y + .5);
    const o = ok ? to : p.passOut || { x: d.x, y: d.y + .9 }; place(p, o.x, o.y, true); markMe(p);
    toast(p, `🤸 ${d.name} เหวี่ยงคุณลงจากรถ!`, '🤸', false);
  });
  markMe(d); town.sendRoster(); toast(d, '🤸 เหวี่ยงคนซ้อนลงแล้ว', '🤸');
}
function hopOff(p, why) {
  const d = online.get(p.pass); p.pass = null;
  const out = d && D.areaAt(d.x, d.y)?.kind !== 'room' && !D.blocked(d.x, d.y + .9) ? { x: d.x, y: d.y + .9 } : p.passOut || { x: p.x, y: p.y };
  place(p, out.x, out.y, true); markMe(p); town.sendRoster();
  if (why) toast(p, why, '🚶', false);
}
function passTick() {           // passengers sit where their driver is; off when the driver stops riding or leaves
  for (const p of online.values()) {
    if (!p.pass) continue;
    const d = online.get(p.pass);
    if (!d || !d.ws || !riding(d) || d.down || p.down) { hopOff(p, d ? `${d.name} ลงจากรถแล้ว` : 'คนขับออกจากเกมแล้ว'); continue; }
    if (p.x !== d.x || p.y !== d.y) { p.x = d.x; p.y = d.y; p.f = d.f; p.moved = true; town.dirty = true; p.lastMoveT = now(); p.passOut = { x: d.x, y: d.y }; }
  }
}
// job mini-games: start (energy, cooldown) -> play on the client -> end (score checked against time, then paid)
function jobGame(a, m) {
  const k = String(m.k || ''), J = D.JOBGAMES[k]; if (!J) return;
  if (m.op === 'start') {
    if (a.down) return;
    if (J.career && a.career !== J.career && !allJobs(a)) return toast(a, `เกมนี้สำหรับ${D.CAREERS[J.career].name}`, '🚫', false);
    const nx = (a.jgNext || {})[k] || 0; if (nx > now() && !godNoCd(a)) return toast(a, `พักก่อน อีก ${Math.ceil((nx - now()) / 1000)} วินาทีค่อยเล่นรอบใหม่`, '⏳', false);
    if (a.jg && now() - a.jg.t0 < 120000) return send(a, { t: 'jg', k: a.jg.k, seed: a.jg.seed });   // still playing
    if (J.career && deskShut(a, J.career)) return;
    if (town.depressed(a)) return toast(a, 'ไม่มีจิตใจจะทำงาน... (ความสุขต่ำมาก)', '😞', false);
    if (!spend(a, J.energy)) return;
    a.jg = { k, t0: now(), seed: rint(1, 1e9) }; markMe(a);
    return send(a, { t: 'jg', k, seed: a.jg.seed });
  }
  if (m.op === 'end') {
    const g = a.jg; if (!g || g.k !== k) return;
    a.jg = null; a.jgNext = { ...(a.jgNext || {}), [k]: now() + J.cd * 1000 };
    const secs = (now() - g.t0) / 1000;
    const score = WPAY.score(J, m.score, secs), row = J.career && score >= J.max * .3 ? workRow(a, J.career) : null;   // 🔥 a real round (not opened and closed) keeps the back-to-back bonus going
    if (!isAdmin(a) && J.max >= 10 && score >= J.max) { a._jgMax = (a._jgMax || 0) + 1; if (a._jgMax >= 5) { sus(a, 'jg_max'); a._jgMax = 0; } } else a._jgMax = 0;
    let pay = WPAY.gamePay(J, score, J.career ? jobPay(a) * (1 + boost(a, J.career) || 1) : 1, row);
    if (J.dayCap) {   // the side gig anyone can play: capped per real day so it never beats a real job
      const d = new Date(now() + 7 * 3600e3).toISOString().slice(0, 10), u = a.jgDay?.d === d ? a.jgDay : (a.jgDay = { d, paid: 0 });
      pay = Math.max(0, Math.min(pay, J.dayCap - (u.paid || 0))); u.paid = (u.paid || 0) + pay; a.sd = true;
      if (!pay && score > 0) toast(a, `วันนี้ได้เงินจาก${J.name}ครบ ${money(J.dayCap)} แล้ว พรุ่งนี้มาใหม่ (ไปทำอาชีพหลักได้เงินมากกว่า)`, J.icon, false);
    }
    if (score > 0) quest(a, 'play');
    let net = 0;
    if (pay > 0) { net = earn(a, pay); addXp(a, score >= J.max * .5 ? 1 : .5); town.joy(a, score >= J.max * .7 ? 4 : 1); if (J.career) { quest(a, 'work'); if (J.career !== 'office') quest(a, 'job_' + J.career); } }
    markMe(a);
    return send(a, { t: 'jgr', k, score, pay: net, row: WPAY.words(row), more: !!J.career });   // the end card shows the real pay (it guessed "about X+")
  }
}

return {
  flingOff, hopOff, hopOn, jobGame, passTick, passengersOf,
};
};
