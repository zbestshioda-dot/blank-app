'use strict';
// ⛵ the hooded man's boat at the lighthouse pier: what runs in town (a part, joined by server/cmd.js `join`). Rules and words = boat.js. Message `hboat`, ops view / put / sail.
// Shut together with the village on the water (SEA.open in seaplan.js): until then only admins see it broken, everybody else sees the boat as it always was.
const D = require('./data'), B = require('./boat'), { SEA } = require('./seaplan');
module.exports = town => {
const {
  addItem, areaId, dist, isAdmin, markMe, send, sendRoster, stat, teleport, toast,
} = town;
const ST = D.STATIONS.find(s => s.type === 'hoodboat'), mine = a => a.boat ||= {}, boatOpen = a => !!SEA.open || isAdmin(a);
const boatState = a => boatOpen(a) ? { i: a.boat?.i || {}, st: B.stage(a.boat), w: a.boat?.w || 0 } : 0;   // in the login message too: 0 = nothing to mend for this one yet
const view = (a, more) => { const b = a.boat || {}, st = B.stage(b); return { t: 'hboat', ...boatState(a), need: B.NEED, n: B.count(b), all: B.TOTAL, marks: B.MARKS, say: B.SAY[st], ...more }; };
function hboat(a, m) {
  if (!boatOpen(a)) return; if (areaId(a) !== 'town' || dist(a, ST) > ST.r + 1.5) return toast(a, 'เดินไปที่เรือก่อนนะ', '⛵', false); if (a.guest) return toast(a, 'สมัครไอดีก่อน ของที่ใส่เรือจะได้ไม่หาย', '⛵', false);
  const b = mine(a), save = () => { a.sd = true; markMe(a); };
  if (m.op === 'put') {
    const was = B.stage(b), L = (Array.isArray(m.L) ? m.L : []).slice(0, 10).filter(x => Array.isArray(x) && typeof x[0] === 'string'), take = B.put(b, a.inv, L), n = Object.values(take).reduce((x, y) => x + y, 0);
    if (!n) return toast(a, 'เลือกของก่อนนะ', '⛵', false); for (const [k, q] of Object.entries(take)) addItem(a, k, -q); stat(a, 'boatPut', n); save();
    const st = B.stage(b), L2 = st > was ? B.STORY.slice(b.s || 0, st).flat() : null; if (L2) b.s = st; return send(a, view(a, { put: n, ...(L2 ? { up: st, L: L2 } : {}) }));
  }
  if (m.op === 'sail') {
    if (!B.done(b)) return send(a, view(a)); if (a.down || a.cast) return; const first = !b.w; if (first && !m.go) return send(a, view(a, { sail: 1, L: B.SAIL }));   // the first crossing is a scene, then the page asks again
    b.w = (b.w || 0) + 1; save(); stat(a, 'boatSail', 1); const g = D.GATES.sea_in; teleport(a, g.x, g.y); return sendRoster();
  }
  if (!b.t) { b.t = 1; save(); return send(a, view(a, { L: B.intro(m.met === 1), then: 1 })); }
  send(a, view(a));
}
// 👑 the admins' trial: see any stage without the goods
function boatStep(a) { const b = mine(a), s = (B.stage(b) + 1) % 5; let left = s ? B.MARKS[s - 1] : 0; b.i = {}; for (const k in B.NEED) { const q = Math.min(left, B.NEED[k]); if (q) b.i[k] = q; left -= q; } b.s = s; b.w = 0; if (!s) delete b.t; a.sd = true; markMe(a); send(a, view(a, { quiet: 1 })); return s; }
return {
  boatState, boatStep, hboat,
};
};
