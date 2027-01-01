'use strict';
// 🪧 small things (lamps, bins, lone trees, pots) stop you at the foot you see, not at the whole tile (part of game.js: the server puts this file back at its `//#part posts.js` line; owner, 2 Jan).
// The list comes with the map (server/posts.js): o = tiles that are open although their letter is a closed one, b = the feet, w = the story cart's tiles (closed only while it stands there)
let PST = null;
function posts() {
  if (PST?.m === G.map) return PST;
  const { o = [], b = [], w = [] } = G.map.posts || {}, W = G.map.w, f = new Map(); PST = { m: G.map, o: new Set(o), f, w: new Map(w) };
  for (let i = 0; i < b.length; i += 4) { const q = [b[i] / 100, b[i + 1] / 100, b[i + 2] / 100, b[i + 3] / 100]; for (let y = Math.floor(q[2]); y <= Math.floor(q[3]); y++) for (let x = Math.floor(q[0]); x <= Math.floor(q[1]); x++) { const k = y * W + x; f.has(k) ? f.get(k).push(q) : f.set(k, [q]); } }
  return PST;
}
// a tile with a closed letter that lets you in all the same
const postOpen = (tx, ty) => { const p = posts(), k = ty * G.map.w + tx, id = p.w.get(k); return p.o.has(k) && (!id || wkHides({ type: 'week', id })); };
const postHit = (x, y, r = G.radius) => { const { f } = posts(), W = G.map.w; for (let ty = Math.floor(y - r); ty <= y + r; ty++) for (let tx = Math.floor(x - r); tx <= x + r; tx++) { const L = f.get(ty * W + tx); if (L) for (const b of L) if (x + r > b[0] && x - r < b[1] && y + r > b[2] && y - r < b[3]) return true; } return false; };
const postLaid = (x, y) => { const p = posts(); p.o.delete(y * G.map.w + x); };   // something bigger was built there
