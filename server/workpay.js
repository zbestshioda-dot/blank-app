'use strict';
// 💼 pay for a job's OWN work (22 Dec play-test: missions paid 242–482 LC a minute, own work often 62–170): the score check and
// pay of the job mini-games, the office envelope fee, the "too fast" ceiling for deliveries, and 🔥 the back-to-back bonus.
// Rules only (plain functions); server/index.js does the toasts, sends and saving. Aim: ~200–250 LC a minute at Lv.1, waits included.
const GAP = 4 * 60e3, STEP = .05, MAX = .25;   // every next round within 4 minutes pays 5% more, at most +25% (the 6th round on)

// one more finished round: { c: career, n: rounds in a row, t: when }
const next = (s, car, t) => s && s.c === car && t - s.t <= GAP ? { c: car, n: s.n + 1, t } : { c: car, n: 1, t };
const bonus = s => Math.min(MAX, Math.max(0, (s?.n || 0) - 1) * STEP);
const words = s => bonus(s) ? `🔥 ทำต่อเนื่อง ${s.n} งาน +${Math.round(bonus(s) * 100)}%` : '';

// a mini-game round: what the client says it scored, held to what is possible in that time
const score = (J, said, secs) => Math.max(0, Math.min(J.max, Number.isFinite(+said) ? Math.floor(+said) : 0, Math.ceil(secs * J.rate) + 1));
const gamePay = (J, pts, mul = 1, s = null) => Math.round(pts * J.per * mul * (1 + bonus(s)));

// 📄 an office envelope: by distance, times the title's wage (wage0 = the first title's)
const docFee = (d, wage, wage0) => Math.round((55 + d * 1.8) * wage / wage0);
// a delivery done in a fast car pays at most this for the seconds it took (walking pace is never cut)
const fast = (fee, secs, mul = 1) => Math.min(fee, (45 + 5 * Math.max(0, secs)) * mul);

module.exports = { GAP, STEP, MAX, next, bonus, words, score, gamePay, docFee, fast };
