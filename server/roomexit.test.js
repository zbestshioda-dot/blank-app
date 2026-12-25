'use strict';
// 🚪 every room: the spot where you come in is free floor, and from there you can walk to the way out (a pack of water stood in the auction house's doorway, bug 25 Dec)
const assert = require('assert'), D = require('./data');
let n = 0;
for (const A of D.AREAS) {
  if (A.kind !== 'room' || !A.exit || !A.spawn || !(D.STATIONS || []).some(s => s.type === 'exit' && Math.hypot(s.x - A.exit.x, s.y - A.exit.y) < .6)) continue;
  assert(!D.blocked(A.spawn.x, A.spawn.y), `${A.id}: something stands where players come in`);
  const seen = new Set(), q = [[0, 0]]; let best = 99;
  while (q.length) {
    const [i, j] = q.pop(), k = i + ',' + j, x = A.spawn.x + i * .25, y = A.spawn.y + j * .25;
    if (seen.has(k) || x < A.x || x > A.x + A.w || y < A.y || y > A.y + A.h || D.blocked(x, y)) continue;
    seen.add(k); best = Math.min(best, Math.hypot(x - A.exit.x, y - A.exit.y)); q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
  }
  assert(best < 1, `${A.id}: no way to the exit (${best.toFixed(1)} away)`); assert(seen.size > 60, `${A.id}: players are walled in where they come in`); n++;
}
assert(n > 30); console.log(`ok   ${n} rooms: free floor inside the door, a way out from there`);
