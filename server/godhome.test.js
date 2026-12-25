'use strict';
const assert = require('assert'), { home, DAY } = require('./godhome');
const now = Date.parse('2026-12-24T18:00:00Z'), d = '2026-12-25';   // 01:00 in Thailand: already the 25th
const people = [{ login: 'a', ws: 1, lastLogin: d, created: now - 36e5 / 2, s: 30 }, { login: 'b', lastLogin: '2026-12-24', created: now - 9 * DAY, s: 19 }, { login: 'c', lastLogin: d, created: 1, s: 50, ban: { until: 0 } }, { login: 'e', s: 50, ban: { until: now - 1 } }, { login: 'boss', ws: 1, lastLogin: d, s: 99, created: now }, { login: '__meta' }];
const r = home({ people, bugs: [{ t: 1 }, { t: 2, done: 1 }, { t: 3, rep: 'b' }], pay: [{ st: 'review', thb: 50 }, { st: 'paid', thb: 100, paidT: now }, { st: 'paid', thb: 70, paidT: now - DAY }, { st: 'exp' }], errs: 2, sus: a => a.s || 0, admin: a => a.login === 'boss', now });
assert.deepStrictEqual(r, { on: 1, today: 2, fresh: 1, thb: 100, todo: { pay: 1, rep: 1, bug: 1, sus: 2, err: 2 } });
const G = {}, { goal } = require('./godhome');
assert(goal(G, 'd1', '32.54') && goal(G, 'thb', 9000)); assert.deepStrictEqual(G, { d1: 32.5, thb: 9000 }); assert(goal(G, 'thb', 0) && !('thb' in G));
for (const [k, v] of [['d1', 101], ['x', 5], ['__proto__', 5], ['d7', 'a'], ['d7', -1]]) assert(!goal(G, k, v), k);
{ const s = require('fs').readFileSync(__dirname + '/index.js', 'utf8'); for (const w of ['👋 ${a.name} เข้าเมือง', '🎉 ${a.name} เข้าเกมครบ']) { const l = s.split('\n').filter(x => x.includes(w)); assert(l.length === 1 && l[0].includes('if (!isAdmin(a))'), 'admins come in without a word: ' + w); } }
console.log('ok god home');
