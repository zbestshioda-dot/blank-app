'use strict';
// 🙂 the profile character picker: 16 townsfolk pictures × 8 pastel backgrounds, saved as 'n:b' in a.avp ('' = random from the name)
const N = 16, B = 8;
function parse(m) {   // → 'n:b', '' (back to random) or null (bad input)
  if (m && m.reset) return '';
  const n = Number(m?.n), b = Number(m?.b);
  if (!Number.isInteger(n) || !Number.isInteger(b) || n < 0 || n >= N || b < 0 || b >= B) return null;
  return `${n}:${b}`;
}
module.exports = { N, B, parse };
