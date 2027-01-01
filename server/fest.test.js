const assert = require('assert'), F = require('./fest'), { FESTS } = require('./data');
const at = s => Date.parse(s + '+07:00'), id = s => F.current(FESTS, at(s))?.f.id;
assert.equal(id('2026-12-30T23:59:59'), undefined); assert.equal(id('2026-12-31T00:00:00'), 'newyear'); assert.equal(id('2027-01-02T23:59:59'), 'newyear'); assert.equal(id('2027-01-03T00:00:00'), undefined);   // 3 days, over the turn of the year
assert.equal(id('2027-02-05T10:00:00'), 'cny'); assert.equal(id('2028-02-05T10:00:00'), undefined); assert.equal(id('2028-02-14T10:00:00'), 'valentine');   // the lunar one moves every year
const v = (s, force) => F.view(F.current(FESTS, at(s), force), at(s));
assert.equal(v('2026-12-31T00:00:00').ny, at('2027-01-01T00:00:00')); assert.equal(v('2027-01-01T00:00:00').ny, undefined); assert.equal(v('2026-12-25T00:00:00'), null);
const t = '2026-12-22T12:00:00', force = { id: 'newyear', until: at(t) + 600e3, ny: at(t) + 13e3 };   // the admin's preview has its own countdown, and leaves by itself
assert.equal(v(t, force).ny, at(t) + 13e3); assert.equal(F.current(FESTS, at(t), force).test, 1); assert.equal(v('2026-12-22T12:00:14', force).ny, undefined); assert.equal(v('2026-12-22T12:10:00', force), null);
// the show starts on the second: every look at the clock 15 s apart finds exactly one midnight
let n = 0; for (let ms = at('2026-12-31T23:00:07'); ms < at('2027-01-01T01:00:00'); ms += 15e3) { const s = F.show(ms, 16e3); if (s && s.wait && n !== s.mid) { n = s.mid; assert.equal(ms + s.wait, at('2027-01-01T00:00:00')); assert.equal(s.year, 2027); } }
assert.ok(n); assert.equal(F.show(at('2026-12-31T23:59:30'), 16e3), null); assert.deepEqual(F.show(at('2027-01-01T00:05:00'), 16e3), { mid: at('2027-01-01T00:00:00'), year: 2027, wait: 0 }); assert.equal(F.show(at('2027-01-01T00:10:01'), 16e3), null);
// the card of the days after midnight no longer invites to the fireworks of the 31st
assert.match(v('2026-12-31T20:00:00').text, /พลุ/); for (const d of ['2027-01-01T00:00:00', '2027-01-02T12:00:00']) assert.doesNotMatch(v(d).text, /พลุ|31/);
console.log('ok festivals: calendar, preview, midnight on the second');
