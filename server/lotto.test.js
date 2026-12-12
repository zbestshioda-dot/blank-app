'use strict';
// node server/lotto.test.js — lottery tickets, prizes and draw dates
const assert = require('node:assert/strict');
const L = require('./lotto'), D = require('./data');
const T = (name, fn) => { try { fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
T('numbers are 6 digits', () => { for (const r of [0, .5, .999999]) assert.match(L.num(() => r), /^\d{6}$/); });
T('typed ticket: 6 digits only', () => { assert.equal(L.ticket('12-34 56'), '123456'); assert.equal(L.ticket('12345'), null); assert.equal(L.ticket(null), null); });
const R = { first: '123456', l3: ['456', '999'], l2: '56' };
T('first prize stacks with last 3 and last 2', () => { const c = L.check(['123456'], R); assert.equal(c.won, L.LOTTO.first + L.LOTTO.l3 + L.LOTTO.l2); assert.ok(c.first); assert.equal(c.hits.length, 3); });
T('last 3 / last 2 only', () => { assert.equal(L.check(['000999'], R).won, L.LOTTO.l3); assert.equal(L.check(['000056'], R).won, L.LOTTO.l2); assert.equal(L.check(['000001'], R).won, 0); });
T('about 45% comes back (expected value)', () => { const ev = (L.LOTTO.first / 1e6 + 2 * L.LOTTO.l3 / 1e3 + L.LOTTO.l2 / 100) / L.LOTTO.price; assert.ok(ev > .35 && ev < .55, ev); });
T('next draw is later, the one after is later still', () => { const t = Date.now(), [k, at] = L.next(t, D), [k2, at2] = L.next(at, D); assert.ok(at > t && at2 > at && k !== k2); assert.match(k, /^\d{4}-\d\d-\d\d$/); });
T('Thai date in Buddhist year', () => { assert.equal(L.thDate('2026-12-05'), '5 ธ.ค. 2569'); assert.equal(L.thDate('2569-01-16'), '16 ม.ค. 2569'); });
