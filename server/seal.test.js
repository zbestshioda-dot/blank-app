// node server/seal.test.js : 🏅 who gets the first-generation seal, which number, which colour
const assert = require('assert'), S = require('./seal');
const T = s => Date.parse(s + '+07:00'), day = s => Math.floor((T(s + 'T12:00:00') + 7 * 3600e3) / 864e5), NOW = T('2026-12-25T10:00:00');
const P = (login, created, o = {}) => ({ login, created: T(created), ...o });
// numbers: the order they joined, one each, kept for good
const a = P('a', '2026-10-01T10:00:00', { loginDays: 9 }), b = P('b', '2026-11-01T10:00:00', { loginDays: 1 }), c = P('c', '2026-11-01T10:00:00', { loginDays: 3 }), L = [c, b, a];
assert.strictEqual(S.number(L), 3); assert.deepStrictEqual([a, b, c].map(x => x.seal.no), [1, 2, 3]);
const d = P('d', '2026-09-01T10:00:00'); assert.strictEqual(S.number([d, ...L], 3), 4); assert.strictEqual(d.seal.no, 4, 'a number is never moved, not even for an older account found later');
assert.strictEqual(S.number([], 7), 7, 'a deleted account does not give its number back');
const late = P('l', '2027-01-01T00:00:01', { loginDays: 50 }); S.number([late], 4); assert(!late.seal && !S.give(late, NOW) && !S.view(late), 'joined in the new year: nothing');
// the seal: 3 days, once, before the new year
assert(S.give(a, NOW) && !S.give(a, NOW)); assert.strictEqual(a.seal.t, NOW); assert(!S.give(b, NOW)); assert.strictEqual(S.view(b), null);
assert(!S.give(c, S.END), 'midnight of the new year: closed'); assert(S.give(c, S.END - 1));
S.number(L, 4); assert.strictEqual(a.seal.t, NOW, 'numbering again keeps the seal');
// days: old saves counted differently, the best counts
assert.strictEqual(S.days(P('x', '2026-12-01T10:00:00', { lastLogin: '2026-12-05', seen: [day('2026-12-03')] })), 3);
assert.strictEqual(S.days(P('x', '2026-12-01T10:00:00', { loginStreak: 4, loginDays: 2, lastLogin: '' })), 4);
assert.strictEqual(S.days({ login: 'x' }), 0);
// colours
assert.deepStrictEqual(S.view({ created: 5, seal: { no: 100, t: 1 } }), { no: 100, g: 1, at: 5 }); assert.strictEqual(S.view({ seal: { no: 101, t: 1 } }).g, 0);
assert(S.view({ created: 5 }, true).adm && !('no' in S.view({ created: 5 }, true)));
// "n more days" only while it can still be done
assert.strictEqual(S.left(b, NOW), 2); assert.strictEqual(S.left(a, NOW), 0); assert.strictEqual(S.left(b, T('2026-12-29T10:00:00')), 2); assert.strictEqual(S.left(b, T('2026-12-30T10:00:00')), 0); assert.strictEqual(S.left(b, S.END + 1), 0);
assert.deepStrictEqual(S.mine(b, NOW), { left: 2, n: 2 }); assert.strictEqual(S.mine(a, NOW).v, 0); assert.strictEqual(S.mine(late, NOW), null); assert.strictEqual(S.mine({ seal: { v: 2 } }, NOW, true).v, 2);
console.log('ok seal');
