// node suriya.test.js: minutes at which a planet changes sign, as printed by Thai almanacs, against ours. No packages.
// Found through web search, Dec 2026: myhora.com and, for เสาร์, พฤหัส and ราหู of 2026, other Thai sites. L = Bangkok local time (UTC+6:42), W = clock time (UTC+7)
const { stars, sunrise, lagna } = require('./suriya'), D = require('./data'), assert = require('assert');
const L = [
  [0, 4, 1970, 8, 17, 9, 51], [5, 5, 1970, 8, 3, 16, 21], [2, 2, 1970, 5, 23, 19, 5], [2, 4, 1970, 8, 23, 20, 14], [8, 0, 1970, 2, 1, 10, 46], [8, 11, 1970, 3, 30, 0, 46], [8, 10, 1970, 5, 25, 14, 46], [8, 9, 1970, 7, 21, 4, 46], [8, 8, 1970, 9, 15, 18, 46],
  [0, 9, 1997, 1, 14, 11, 10], [0, 0, 1997, 4, 13, 22, 38], [0, 4, 1997, 8, 17, 9, 31], [0, 5, 1997, 9, 17, 11, 32], [7, 4, 1997, 6, 12, 8, 35], [8, 3, 1997, 7, 4, 16, 46], [8, 1, 1997, 10, 25, 20, 46], [8, 0, 1997, 12, 21, 10, 46],
  [3, 4, 1997, 7, 21, 16, 21], [3, 7, 1997, 10, 29, 14, 41], [5, 7, 1997, 10, 4, 18, 24], [5, 8, 1997, 10, 31, 15, 20], [2, 7, 1997, 9, 18, 3, 54], [1, 0, 2026, 12, 19, 9, 50], [1, 1, 2026, 12, 21, 14, 54], [1, 2, 2026, 12, 23, 18, 20], [6, 11, 2026, 2, 13, 10, 16], [4, 3, 2026, 5, 31, 21, 45],
], W = [[7, 9, 2026, 11, 22, 5, 23]], sg = x => Math.floor(x / 30) % 12;
for (const [list, off] of [[L, 402], [W, 420]]) for (const [p, s, y, m, d, h, mi] of list) {
  const t = Date.UTC(y, m - 1, d, h, mi) - off * 6e4, at = k => sg(stars(t + k * 6e4)[p]), near = [-1, 0, 1].some(k => at(k - 1) !== s && at(k) === s) || (at(-2) !== s && at(1) === s);
  assert(near, `${D.DAO[p]} ${D.RASI[s]} ${y}-${m}-${d} ${h}:${mi}`);
}
// ลัคนา: on the sun at sunrise; one whole turn a day; the worked example of the table (sun 15° เมษ, 17 h 20 min after sunrise → ธนู 17°)
const bkk = Date.UTC(2026, 3, 29, 5), up = sunrise(bkk, 13.75, 100.5), t0 = Date.UTC(2026, 3, 28, 17) + up * 6e4, gap = (a, b) => Math.abs((a - b + 540) % 360 - 180);
assert(up > 5.8 * 60 && up < 6.1 * 60); assert(gap(lagna(t0, 13.75, 100.5), stars(t0)[0]) < .05);
assert(gap(sunrise(Date.UTC(2026, 11, 29, 5), 13.75, 100.5) / 60, 6.67) < .03);   // กรุงเทพฯ, end of December: about 06:40
assert.equal(sg(lagna(t0 + 1040 * 6e4, 13.75, 100.5)), 8);
// ดวงเมือง: 21 Apr 1782, 06:54 local time → ลัคนา and อาทิตย์ in เมษ, อังคาร in พฤษภ
const city = Date.UTC(1782, 3, 21, 6, 54) - 402 * 6e4, c = stars(city); assert.equal(sg(lagna(city, 13.75, 100.5)), 0); assert.equal(sg(c[0]), 0); assert.equal(sg(c[2]), 1); assert.equal(D.birthDay(city), 0);
assert.equal(D.taksa(0, 5), 'กาลกิณี'); assert.equal(D.birthDay(Date.UTC(2026, 11, 30, 13)), 7); assert.equal(D.birthDay(Date.UTC(2026, 11, 30, 5)), 3); assert.equal(D.birthDay(Date.UTC(2026, 11, 30, 21)), 7); assert.deepEqual(D.rank(3, 5), ['เกษตร', 'อุจ']);
console.log(`ok: ${L.length + W.length} printed times`);
