'use strict';
// 📡 who gets whose position. Before: every move went to every player (300 players ≈ 112 Mbit/s out).
// Now: players on (or just off) your screen come every tick as before; everyone else comes as one batch
// every 2 s with their latest spot (enough for the minimap, and a far player is already in place when you walk up).
// Pure: index.js gives the moves of this tick and sends what view() returns.
const NX = 30, NY = 18, FAR_MS = 2000, CELL = 8;   // half a wide desktop screen zoomed out is ~28 × 16 tiles

const make = () => ({ far: new Map(), at: 0 });

// ps = [[id, x, y, f], ...] moved this tick; hid = ids only they themselves may see. Returns view(o) → entries for viewer o.
function frame(st, ps, t, hid) {
  for (const q of ps) st.far.set(q[0], q);
  let all = null;
  if (t - st.at >= FAR_MS && st.far.size) { st.at = t; all = [...st.far.values()]; st.far.clear(); }
  const ok = (q, o) => !hid.has(q[0]) || q[0] === o.id, cache = new Map();
  return o => {
    if (all) return hid.size ? all.filter(q => ok(q, o)) : all;    // the batch tick: everyone's latest spot
    if (o.all) return ps.filter(q => ok(q, o));                    // admins watching the whole town
    // viewers in the same 8×8-tile cell share one list (same array → index.js stringifies it once); the box is a bit wider to cover the cell
    const cx = Math.floor(o.x / CELL), cy = Math.floor(o.y / CELL), k = cx + ',' + cy;
    let l = cache.get(k);
    if (!l) { const mx = (cx + .5) * CELL, my = (cy + .5) * CELL; l = ps.filter(q => Math.abs(q[1] - mx) < NX + CELL / 2 && Math.abs(q[2] - my) < NY + CELL / 2); cache.set(k, l); }
    return hid.size ? l.filter(q => ok(q, o)) : l;
  };
}

module.exports = { make, frame, NX, NY, FAR_MS };
