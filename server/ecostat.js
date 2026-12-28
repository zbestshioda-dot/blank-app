'use strict';
// 💰 the town's money per real day, for God → 📊 วัดผล → เงินในเมือง: what is new money, what leaves the town, what only changes hands.
// One day = { in, out: by ledger label, car: pay by career, cmin: minutes played by career, lv: the same by level band, p2p: player paid player,
// sh: shifts by grade, ms: missions finished, sup: cash + bank of everybody }. Sums only: no name, no login ever goes in here.
const KEEP = 30;
const day = (log, k) => { if (!log[k]) { log[k] = { in: {}, out: {}, car: {} }; const ks = Object.keys(log).sort(); while (ks.length > KEEP) delete log[ks.shift()]; } return log[k]; };
// money that only changes place: the bank, swaps between players, money given back, an admin's correction
const MOVE = /^(ธนาคาร$|🏦 (ธนาคาร|ผ่อนเงินกู้)|แลกของกับผู้เล่น|↩️ |คืน|🥚 คืน|🛠️ ยกเลิก|👑 )/;
// money put in and taken out of a game: only the difference is new (or gone)
const NET = [['📈 การ์ดบริษัท (กำไรหักขาดทุน)', ['ซื้อขายการ์ดบริษัท']], ['🎰 คาสิโน (ได้หักเสีย)', ['🎰 คาสิโน (แทง)', '🎰 คาสิโน (ได้)']]];
const GEM = /^💎 แลกเพชร/;
const add = (o, k, v) => { o[k] = (o[k] || 0) + v; };
const note = (E, d, what) => add(d > 0 ? E.in : E.out, String(what || 'อื่นๆ').slice(0, 40), Math.abs(d));
const band = L => ['1–9', '10–19', '20–29', '30–39', '40+'][Math.min(4, Math.floor((L || 1) / 10))];
const lvAt = (E, c, L) => ((E.lv ||= {})[c] ||= {})[band(L)] ||= [0, 0];
const pay = (E, c, L, v) => { add(E.car, c, v); lvAt(E, c, L)[0] += v; };
const minute = (E, c, L) => { add(E.cmin ||= {}, c, 1); lvAt(E, c, L)[1]++; };
const shift = (E, c, g, v, min) => { const r = (E.sh ||= {})[c] ||= { S: 0, A: 0, B: 0, C: 0, x: 0, pay: 0, min: 0 }; r[r[g] === undefined || !g ? 'x' : g]++; r.pay += v; r.min = +(r.min + min).toFixed(2); };
// how: 'ok' done, 'late' ran out of time, 'quit' given up; min = minutes it took, part = share of the time allowed
const mission = (E, c, how, min = 0, part = 0, v = 0, stars = 0, games = 0, skips = 0) => { const r = (E.ms ||= {})[c] ||= { ok: 0, late: 0, quit: 0, min: 0, part: 0, pay: 0, star: 0 }; r[how]++; if (how === 'ok') { r.min = +(r.min + min).toFixed(2); r.part = +(r.part + part).toFixed(3); r.pay += v; r.star += stars; r.gm = (r.gm || 0) + games; r.sk = (r.sk || 0) + skips; } };
// one day's labels -> [new money, gone, changed hands] as { label: LC }
function split(E) {
  const I = { ...E.in }, O = { ...E.out }, mv = {}; let p2p = E.p2p || 0;
  for (const [name, L] of NET) { let d = 0; for (const l of L) { d += (I[l] || 0) - (O[l] || 0); delete I[l]; delete O[l]; } if (d > 0) I[name] = d; if (d < 0) O[name] = -d; }
  for (const B of [I, O]) for (const l of Object.keys(B)) if (MOVE.test(l)) { add(mv, l, B[l]); delete B[l]; }
  const sum = o => Object.values(o).reduce((x, y) => x + y, 0), ni = sum(I), no = sum(O); p2p = Math.min(p2p, ni, no);
  return { I, O, mv, made: ni - p2p, gone: no - p2p, move: sum(mv) + p2p, p2p, gem: Object.entries(I).reduce((t, [l, v]) => GEM.test(l) ? t + v : t, 0) };
}
// people = { career: players of the last 7 days }, name(c) = the career's name, off = { career: [players, level shown, level the pay uses] }
function view(log, people, name, off) {
  const ks = Object.keys(log).sort(), wk = ks.slice(-7), src = {}, sink = {}, mv = {}, car = {}, sh = {}, ms = {}, top = (o, n = 12) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, n);
  const plus = (o, from) => { for (const [k, v] of Object.entries(from || {})) add(o, k, v); };
  for (const k of wk) {
    const E = log[k], s = split(E); plus(src, s.I); plus(sink, s.O); plus(mv, s.mv); if (s.p2p) add(mv, '🧑‍🤝‍🧑 ผู้เล่นจ่ายให้ผู้เล่น', s.p2p);
    for (const [c, v] of Object.entries(E.car || {})) { const r = car[c] ||= { v: 0, mv: 0, mn: 0, lv: {} }; r.v += v; if (E.cmin?.[c]) r.mv += v; }   // LC a minute: only days whose minutes were counted
    for (const [c, n] of Object.entries(E.cmin || {})) (car[c] ||= { v: 0, mv: 0, mn: 0, lv: {} }).mn += n;
    for (const [c, B] of Object.entries(E.lv || {})) for (const [b, [v, n]] of Object.entries(B)) { const q = (car[c] ||= { v: 0, mv: 0, mn: 0, lv: {} }).lv[b] ||= [0, 0]; q[0] += v; q[1] += n; }
    for (const [c, r] of Object.entries(E.sh || {})) plus(sh[c] ||= {}, r); for (const [c, r] of Object.entries(E.ms || {})) plus(ms[c] ||= {}, r);
  }
  return {
    days: ks.map(k => { const s = split(log[k]); return { k, in: s.made, out: s.gone, move: s.move, gem: s.gem, sup: log[k].sup ?? null }; }), src: top(src), sink: top(sink), move: top(mv, 6), n: wk.length, full: ks.filter(k => log[k].lv).length,
    car: Object.entries(car).sort((x, y) => y[1].v - x[1].v).map(([c, r]) => [name(c), r.v, people[c] || 0, r.mn ? Math.round(r.mv / r.mn) : 0, Object.entries(r.lv).filter(([, [, n]]) => n >= 30).sort((x, y) => parseInt(x[0]) - parseInt(y[0])).map(([b, [v, n]]) => [b, Math.round(v / n), n])]),
    sh: Object.entries(sh).map(([c, r]) => [name(c), r]).sort((x, y) => cnt(y[1]) - cnt(x[1])), ms: Object.entries(ms).map(([c, r]) => [name(c), r]).sort((x, y) => y[1].ok - x[1].ok), off,
  };
}
const cnt = r => r.S + r.A + r.B + r.C + r.x;
module.exports = { KEEP, day, note, band, pay, minute, shift, mission, split, view };
