// 🕵️ ใครคือคนร้าย: hidden culprits steal 💎 by standing still; townsfolk pick up 🧩 clues and vote each round
const CU = { warn: 3 * 60e3, round: 5 * 60e3, vote: 30e3, rounds: 3, min: 6, per: 10, max: 4, gems: 5, spots: 8, clues: 14,
  still: 3000, reach: 1, see: 3, win: { town: 300, crook: 800, lose: 80, hit: 100 }, days: [], hour: 21 };   // 29 Dec: never starts by itself (12 players in a week, God → 📊); was [2, 5] = Tue/Fri. God can still start it.

// how many culprits for n players: 1 per 10 (at least 1), at most 4
const crookCount = n => Math.max(1, Math.min(CU.max, Math.floor(n / CU.per)));
function pickCrooks(ids, rnd = Math.random) {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, crookCount(ids.length));
}
// spots spread over the town: pick from walkable tiles, keep them at least `gap` apart
function spread(tiles, n, rnd = Math.random, gap = 6) {
  const out = [];
  for (let k = 0; k < tiles.length * 2 && out.length < n; k++) {
    const [x, y] = tiles[Math.floor(rnd() * tiles.length)];
    const center = { x: x + .5, y: y + .5 };
    if (out.every(p => Math.hypot(p.x - center.x, p.y - center.y) >= gap)) out.push(center);
  }
  return out;
}
const side = (p, c) => Math.abs(p.x - c.x) > Math.abs(p.y - c.y) ? (p.x > c.x ? 'ฝั่งตะวันออก' : 'ฝั่งตะวันตก') : (p.y > c.y ? 'ฝั่งใต้' : 'ฝั่งเหนือ');
// one true fact about a culprit; kinds: career, where they are now, name length
function clueText(c, kind, center, careerName) {
  if (kind === 'job') return `คนร้ายมีอาชีพ ${careerName(c.career)}`;
  if (kind === 'where') return `ตอนนี้คนร้ายอยู่${side(c, center)}ของน้ำพุ`;
  const n = [...String(c.name || '')].length;
  return `ชื่อคนร้ายยาว${n <= 5 ? 'ไม่เกิน 5' : n <= 8 ? ' 6–8' : 'เกิน 8'} ตัวอักษร`;
}
const KINDS = ['job', 'where', 'name'];
// votes: Map voter → target. Returns the caught id, or 0 on a tie / no votes
function tally(votes, alive) {
  const n = new Map();
  for (const [v, t] of votes) if (alive.has(v) && alive.has(t) && v !== t) n.set(t, (n.get(t) || 0) + 1);
  let best = 0, top = 0, tie = false;
  for (const [t, k] of n) { if (k > top) { top = k; best = t; tie = false; } else if (k === top) tie = true; }
  return tie ? 0 : best;
}
// who won (or '' if the game goes on): crooks = Set of culprits still free, alive = players still in
function winner(crooks, stolen, round, voteDone, alive = 99) {
  if (!crooks.size) return 'town';
  if (stolen >= CU.gems || alive - crooks.size <= crooks.size) return 'crook';
  if (round >= CU.rounds && voteDone) return 'crook';
  return '';
}
// money for one player at the end; did = collected a clue or stole something; hits = correct votes
function prize(isCrook, won, did, hits, paidToday) {
  if (paidToday) return 0;
  const base = won ? (isCrook ? CU.win.crook : CU.win.town) : did ? CU.win.lose : 0;
  return base + (isCrook ? 0 : hits * CU.win.hit);
}
module.exports = { CU, crookCount, pickCrooks, spread, side, clueText, KINDS, tally, winner, prize };
