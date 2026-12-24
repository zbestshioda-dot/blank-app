'use strict';
// 🔐 the memory box: four dials, six symbols, five tries. Each dial tells for itself: 2 = right, 1 = that symbol belongs on another dial, 0 = not in the code.
const DIALS = 4, SYMS = 6, TRIES = 5;
const open = rint => ({ code: Array.from({ length: DIALS }, () => rint(0, SYMS - 1)), tries: [], left: TRIES, won: 0 });
function marks(code, g) {
  const m = g.map((x, i) => x === code[i] ? 2 : 0), rest = code.filter((x, i) => m[i] !== 2);
  g.forEach((x, i) => { if (m[i]) return; const j = rest.indexOf(x); if (j >= 0) { m[i] = 1; rest.splice(j, 1); } });
  return m;
}
function guess(b, g) {   // -> { won } or null when this is not a try
  if (b.won || b.left <= 0 || !Array.isArray(g) || g.length !== DIALS || !g.every(x => Number.isInteger(x) && x >= 0 && x < SYMS)) return null;
  const m = marks(b.code, g); b.tries.push({ g: g.slice(), m }); b.left--; b.won = m.every(x => x === 2) ? 1 : 0;
  return { won: b.won };
}
const view = b => ({ tries: b.tries, left: b.left, max: TRIES, won: b.won, ans: !b.left && !b.won ? b.code : null });   // (the code leaves the server only when it is lost)
module.exports = { DIALS, SYMS, TRIES, open, marks, guess, view };
