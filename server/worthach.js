'use strict';
// 💰 wealth titles (เศรษฐีใหม่ 100k, มหาเศรษฐี 1M …): keep recording a player's worth while any of them is still locked.
// (bug 12 Dec: it stopped after the first one, so มหาเศรษฐี never moved)
const worthAchs = achs => achs.filter(x => x.stat === 'worth');
// true when the worth stat should be updated for this player at this worth
function shouldTrack(a, w, achs) {
  const got = new Set(a.ach || []), left = worthAchs(achs).filter(x => !got.has(x.id));
  if (!left.length) return false;
  return w >= Math.min(...left.map(x => x.n)) || w > ((a.stats && a.stats.worth) || 0);
}
module.exports = { shouldTrack, worthAchs };
