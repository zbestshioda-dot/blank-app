'use strict';
// 👻 leaderboard rivals: phantom rich folk who only exist on the leaderboard. Each one shadows a real player's rank like a rival with moods:
//  chase - creeps up (over a day or so, never in one jump) until it sits a few percent above that player
//  lead  - stays just ahead, following the player's growth
//  rest  - once the player overtakes it, it lets them enjoy the lead for 2-3 days (grows only a little), then chases again
// Ghosts never lose money (that would look fake), and each one's rest length is random so they don't all wake together.
// [name, career, rank slot, margin, title] - names and titles look like ordinary players'
const GHOST = [['Bankky', 'merchant', 0, .035, 'mer2'], ['มิ้นท์ชอบนอน', 'doctor', 1, .05, 'doc1'], ['KaoHom', 'merchant', 2, .03, 'far3'], ['NoeyNoey', 'merchant', 4, .06, 'gen2'], ['ต้นกล้า', 'rider', 6, .04, 'rid1'], ['Pond_zz', 'doctor', 9, .05, 'fis1']];
const GH = { tick: 5 * 60e3, restMin: 48 * 3600e3, restMax: 72 * 3600e3, restGrow: .02, chase: .012, follow: .04, lazy: .3 };
const perTick = r => Math.pow(1 + r, GH.tick / 86400e3) - 1;   // a daily rate spread over the 5-minute ticks
// R = real players' worth, richest first. Few players: the extra rivals sit below everyone
const want = (R, g) => R[g.k] !== undefined ? R[g.k] * (1 + g.m) : (R[R.length - 1] ?? 20000) * (.92 - g.k * .04);
// the saved list, rebuilt when the rival roster changed (keeps each slot's money)
const roster = (old, R) => GHOST.map(([n, c, k, m], i) => ({ n, c, k, m, w: old[i]?.w || Math.max(3000, want(R, { k, m })) }));
// one 5-minute step for one rival (t = now, rnd = Math.random)
function step(g, R, t, rnd = Math.random) {
  g.st = g.st || 'chase';
  const tgt = Math.max(3000, want(R, g)), p = R[g.k];
  if (p !== undefined && g.w > p) g.ahead = 1;
  if (p !== undefined && p > g.w && g.ahead && g.st !== 'rest') {   // the player just overtook: let them have it for a while
    g.st = 'rest'; g.ahead = 0; g.until = t + GH.restMin + rnd() * (GH.restMax - GH.restMin);
  }
  if (g.st === 'rest') {
    g.w *= 1 + perTick(GH.restGrow);
    if (t >= g.until) { if (rnd() < GH.lazy) g.until = t + 24 * 3600e3; else g.st = 'chase'; }   // sometimes it stays lazy one more day
  } else if (g.st === 'chase') {
    if (g.w < tgt) g.w += Math.max((tgt - g.w) * GH.chase, g.w * perTick(.05));
    if (g.w >= tgt * .995) g.st = 'lead';
  } else {                                                        // lead: keep a nose ahead, never pull away
    if (g.w < tgt) g.w += (tgt - g.w) * GH.follow;
    else g.w *= 1 + perTick(.01);
  }
  return g;
}
module.exports = { GHOST, GH, want, roster, step };
