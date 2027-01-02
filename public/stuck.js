'use strict';
// 🧭 is a newcomer stuck? Pure rules (test: server/stuck.test.js; drawn and spoken by firststeps.js), fed four times a second
// (part of game.js: the server puts it back at its `//#part stuck.js` line)
// The clock runs only while nothing is going on (calm): no window, talk, fish, card, and nobody walking you there (an arrow you don't follow counts). Three signs of being lost, in this order:
//   tap   the big button pressed 3 times within 9 s where it does nothing for this goal
//   away  12 s on the move without getting nearer. Who shut the arrow themselves is looking around: 45 s
//   long  the same goal for 75 s (25 s standing right at the place) without any of the above: gave up quietly
// Help comes twice a goal at most, 30 s apart; whoever shuts it is left alone for that goal. A new goal = a clean start
const STK = { taps: 3, tapIn: 9, away: 12, look: 45, long: 75, here: 25, gap: 30, max: 2, near: 1 };
const stkNew = () => ({ g: '', c: 0, best: 1e9, at: 0, tap: [], n: 0, last: -99, moved: 0, x: 0, y: 0, hush: 0, own: 0 });
// o: { g goal, calm, dt s, x, y, left steps to the place (null: none), here, tap pressed for nothing since the last look, shut: the arrow was closed by hand }
function stkStep(s, o) {
  if (o.g !== s.g) Object.assign(s, stkNew(), { g: o.g, x: o.x, y: o.y });
  if (!o.g) return '';
  if (o.shut) s.own = 1;
  if (!o.calm) { s.best = o.left ?? 1e9; s.at = s.c; s.moved = 0; s.x = o.x; s.y = o.y; return ''; }   // led there, or busy: counted afresh from where that ends
  s.c += o.dt;
  if (o.tap) s.tap.push(s.c); s.tap = s.tap.filter(t => s.c - t <= STK.tapIn);
  s.moved += Math.hypot(o.x - s.x, o.y - s.y); s.x = o.x; s.y = o.y;
  if (o.left != null && o.left < s.best - STK.near) { s.best = o.left; s.at = s.c; s.moved = 0; }   // nearer than ever: fine
  if (s.hush || s.n >= STK.max || s.c - s.last < STK.gap) return '';
  const why = s.tap.length >= STK.taps && !o.here ? 'tap' : o.left != null && !o.here && s.moved > 4 && s.c - s.at >= (s.own ? STK.look : STK.away) ? 'away' : s.c - Math.max(0, s.last) >= (o.here ? STK.here : STK.long) ? 'long' : '';
  if (why) { s.n++; s.last = s.c; s.tap = []; s.at = s.c; s.moved = 0; }
  return why;
}
