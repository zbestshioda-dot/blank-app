'use strict';
// 🌊 พี่คลื่น, the stranger from another town (user 24 Dec): strolls up and down the town, likes the bar, runs off when someone talks to him.
// Plain rules; walking, doors and sending stay in index.js. He will have a part in the story later: until then nobody learns more than "from another town".
const WALK = 1.35, RUN = 4.3;                    // steps a second (a player walks 3, runs faster: he can be caught up with, and is off again)
const SAY = ['เอ่อ... ขอโทษที ผมรีบ!', 'หา? คุณจำคนผิดแล้วละ!', 'ไว้วันหลังนะครับ ไปก่อน!', 'อย่าเพิ่งถามอะไรผมเลย!', 'ผมแค่ผ่านมา... ไปละ!'];
const OWNER = 'คนนั้นน่ะเหรอ... เขามาจากเมืองอื่น';   // all the bar's owner ever says of him
const BAR = .45;                                 // how often a walk ends in the bar
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
// where he runs: away from the player (the angle counts most), 12 to 32 steps off; the farthest spot when none fits
function flee(spots, me, from, rnd = Math.random) {
  const ax = me[0] - from[0], ay = me[1] - from[1], al = Math.hypot(ax, ay) || 1;
  const ok = spots.filter(p => { const d = far(p, me); return d >= 12 && d <= 32 && ((p[0] - me[0]) * ax + (p[1] - me[1]) * ay) / (d * al) > .2; });
  if (ok.length) return ok[Math.floor(rnd() * ok.length)];
  return spots.reduce((b, p) => (!b || far(p, from) > far(b, from) ? p : b), null);
}
// what he does next: 'stay' (potter about in the bar) · 'out' · 'bar' · 'walk'
const next = (inside, left, rnd = Math.random) => inside ? (left > 0 ? 'stay' : 'out') : rnd() < BAR ? 'bar' : 'walk';
module.exports = { WALK, RUN, SAY, OWNER, BAR, flee, next };
