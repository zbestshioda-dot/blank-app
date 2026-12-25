'use strict';
const A = require('assert'), E = require('./ecostat');
{ // new money, gone, changed hands
  const L = {}, d = E.day(L, '2026-12-25'); for (const [v, w] of [[1000, 'รายได้'], [5000, 'ธนาคาร'], [-5000, 'ธนาคาร'], [-2000, 'ซื้อขายการ์ดบริษัท'], [2600, 'ซื้อขายการ์ดบริษัท'], [-90, '🧾 ภาษีกำไรการ์ดบริษัท'], [-300, '🎰 คาสิโน (แทง)'], [100, '🎰 คาสิโน (ได้)'], [50, 'คืนเงินของ (แอดมิน)'], [400, '💎 แลกเพชร 4 เม็ด'], [-70, '🏪 ตลาดกลาง · ซื้อ'], [66, 'อื่นๆ']]) E.note(d, v, w);
  d.p2p = 66; const s = E.split(d);
  A.equal(s.made, 1000 + 600 + 400); A.equal(s.gone, 90 + 200 + 70 - 66); A.equal(s.gem, 400); A.equal(s.move, 10000 + 50 + 66);
  A.equal(d.in['ธนาคาร'], 5000);   // the kept log is never changed by looking at it
  console.log('ok   the bank, swaps, refunds and both sides of a trade are not counted as new money');
}
{ // LC a minute counts only the days whose minutes were counted; logs of before this update still open
  const L = { '2026-12-20': { in: { x: 9000 }, out: {}, car: { rider: 9000 } }, '2026-12-22': { in: {}, out: {}, car: { rider: 1000 }, cmin: { rider: 10 }, sup: 5 } }, v = E.view(L, { rider: 2 }, c => c);
  A.deepEqual(v.car[0].slice(0, 4), ['rider', 10000, 2, 100]); A.equal(v.days[0].sup, null); A.equal(v.days[1].sup, 5); A.deepEqual(v.sh, []);
  console.log('ok   LC a minute: days without minutes left out, old logs readable');
}
{ const L = {}, d = E.day(L, 'a'); for (let i = 0; i < 40; i++) E.minute(d, 'office', 45); E.pay(d, 'office', 45, 800); E.pay(d, 'office', 3, 5); E.shift(d, 'office', 'S', 500, 1.5); E.shift(d, 'office', '', 20, .5); E.mission(d, 'office', 'ok', 2, .4, 300, 3); E.mission(d, 'office', 'quit');
  const v = E.view(L, {}, c => c); A.deepEqual(v.car[0][4], [['40+', 20, 40]]); A.equal(v.sh[0][1].S, 1); A.equal(v.sh[0][1].x, 1); A.equal(v.ms[0][1].ok, 1); A.equal(v.ms[0][1].quit, 1); A.equal(v.full, 1);
  console.log('ok   level bands, shift grades, mission times'); }
{ const L = {}; for (let i = 0; i < 40; i++) E.day(L, '2026-01-' + String(i).padStart(2, '0')); A.equal(Object.keys(L).length, E.KEEP); console.log('ok   keeps ' + E.KEEP + ' days'); }
