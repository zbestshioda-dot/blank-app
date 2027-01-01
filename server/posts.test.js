'use strict';
// node server/posts.test.js — 🪧 small things stop a player at their foot: every way through town stays open, no closed square without a picture, townspeople's ground unchanged
const A = require('node:assert/strict'), D = require('./data'), P = require('./posts'), { W, POSTS: S } = D, STEPS = require('./steps');
const B = new Map(); for (const b of S.boxes) for (let y = Math.floor(b[2]); y <= Math.floor(b[3]); y++) for (let x = Math.floor(b[0]); x <= Math.floor(b[1]); x++) { const k = y * W + x; (B.get(k) || B.set(k, []).get(k)).push(b); }
const r = D.RADIUS, hit = (x, y) => { for (const [i, j] of [[-r, -r], [r, -r], [-r, r], [r, r]]) for (const b of B.get(Math.floor(y + j) * W + Math.floor(x + i)) || []) if (x + r > b[0] && x - r < b[1] && y + r > b[2] && y - r < b[3]) return true; return false; };
const week = new Set(S.week.map(w => w[0])), inWeek = (x, y) => [[-r, -r], [r, -r], [-r, r], [r, r]].some(([i, j]) => week.has(Math.floor(y + j) * W + Math.floor(x + i)));
const stop = (x, y, wk) => D.blockedMe(x, y) || hit(x, y) || wk && inWeek(x, y);   // as public/game.js blockedAt does
// 1. a box: the foot of its picture, never more than a tile wide; a fence stays whole
const lamp = P.box('o_lamp', 10, 20); A(lamp[0] > 9.7 && lamp[1] < 10.3 && lamp[2] < 19.6 && lamp[3] < 20); A.equal(P.box('fence_white', 10, 20), null); A.equal(P.box('o_fountain', 10, 20), null); A.equal(P.box('nothing', 1, 1), null);
for (const b of S.boxes) A(b[1] - b[0] < 1.03 && b[1] - b[0] > .17 && b[3] > b[2], String(b));
A(S.open.size > 150, 'most small things count: ' + S.open.size);
// 2. where everybody could walk before, they still can (a fine walk over each map, story cart standing there)
const STEP = .1, walk = (a, ok) => { const w = Math.round(a.w / STEP), h = Math.round(a.h / STEP), seen = new Uint8Array(w * h), at = (i, j) => [a.x + i * STEP, a.y + j * STEP], q = []; const go = (i, j) => { const k = j * w + i; if (i < 0 || j < 0 || i >= w || j >= h || seen[k]) return; seen[k] = ok(...at(i, j)) ? 1 : 2; if (seen[k] === 1) q.push([i, j]); };
  const g = D.STATIONS.filter(s => s.area === a.id && /^(gate|door)$/.test(s.type)); for (const s of g) for (let dy = 0; dy < 5; dy++) go(Math.round((s.x - a.x) / STEP), Math.round((s.y - a.y) / STEP) + dy);
  for (let n = 0; n < q.length; n++) { const [i, j] = q[n]; go(i + 1, j); go(i - 1, j); go(i, j + 1); go(i, j - 1); } return (x, y, d = 0) => { for (let j = Math.ceil((y - d - a.y) / STEP); j <= (y + d - a.y) / STEP; j++) for (let i = Math.ceil((x - d - a.x) / STEP); i <= (x + d - a.x) / STEP; i++) if (i >= 0 && j >= 0 && i < w && j < h && seen[j * w + i] === 1) return true; return false; }; };
let lost = 0, was = 0, more = [];
for (const a of D.AREAS.filter(x => x.kind === 'map' && !/^g?yard/.test(x.id))) {
  const old = walk(a, (x, y) => !D.blocked(x, y)), now = walk(a, (x, y) => !stop(x, y, 1));
  for (let y = a.y; y < a.y + a.h; y++) for (let x = a.x; x < a.x + a.w; x++) { const o = old(x + .5, y + .5), n = now(x + .5, y + .5, .5); if (o) { was++; if (!n) { lost++; console.log('   shut off:', a.id, x, y); } } else if (now(x + .5, y + .5) && !S.at(x, y)) more.push(a.id + ' ' + x + ',' + y); }
  for (const s of D.STATIONS) if (s.area === a.id && s.x > 0 && old(s.x, s.y, Math.min(1, s.r || 1))) A(now(s.x, s.y, Math.min(1, s.r || 1)), 'a stand cannot be reached any more: ' + s.id);
}
A(was > 5000); A.equal(lost, 0); A.deepEqual(more, [], 'a place that was closed is open now');
// 3. less empty ground is closed than before
{ let full = 0, foot = 0; for (const k of S.open) if (!week.has(k)) full++; for (const b of S.boxes) foot += (b[1] - b[0]) * (b[3] - b[2]); A(foot < full * .35, `${foot.toFixed(1)} of ${full}`); console.log(`   ${full} squares opened, ${S.boxes.length} feet, ${Math.round(foot / full * 100)}% of the ground they closed`); }
// 4. the server lets players over the freed ground, townspeople keep off it, and a square laid anew closes again
{ const b = S.boxes.find(q => { const k = Math.floor(q[2]) * W + Math.floor(q[0]); return S.open.has(k); }), k = [...S.open].find(k => !week.has(k)), x = k % W + .5, y = Math.floor(k / W) + .5;
  A(b && D.blocked(x, y)); A(!D.WALK.blocked(x, y, .1)); A(!STEPS.pathClear(D, x, y, x, y)); A(STEPS.pathClear(D.WALK, x, y, x, y) || D.blockedMe(x, y)); D.setTile(x - .5, y - .5, 'o'); A(D.blockedMe(x, y)); }
A(JSON.stringify(S.view()).length < 12000, 'small enough to send with the map');
console.log('ok   posts: feet instead of whole squares, nothing shut off, nothing opened by mistake');
