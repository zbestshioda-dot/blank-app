'use strict';
// node server/befriend.test.js: 💞 a townsperson waits while you talk or pick a present, and what a present is worth
const assert = require('assert'), fs = require('fs'), path = require('path'), B = require('./befriend'), D = require('./data');
// levels: the steps of the game
for (const [p, lv] of [[0, 0], [2, 0], [3, 1], [9, 1], [10, 2], [24, 2], [25, 3], [50, 4], [75, 5], [99, 5], [100, 6], [500, 6]]) assert.strictEqual(B.level(D.FOLK_LV, p), lv, p + ' points');
// presents: loved, liked, anything; a birthday doubles it; nobody's list is missing
const james = D.FOLK.housing.find(f => f.id === 'james');
assert.deepStrictEqual(B.gift(james, james.love, false), { love: true, like: false, pts: 6 });
assert.deepStrictEqual(B.gift(james, james.likes[0], false), { love: false, like: true, pts: 3 });
assert.deepStrictEqual(B.gift(james, 'rice', false), { love: false, like: false, pts: 1 }); assert.strictEqual(B.gift(james, james.love, true).pts, 12);
for (const f of [...D.FOLK.town, ...D.FOLK.housing, ...require('./deskfolk')]) { assert(D.ITEMS[f.love], f.id + ' loves nothing real'); assert.strictEqual(B.gift(f, f.love, false).pts, 6); assert(f.likes.length && f.likes.every(i => D.ITEMS[i]), f.id); }
assert(B.birthday({ bday: [10, 2] }, { month: 9, day: 2 })); assert(!B.birthday({ bday: [10, 2] }, { month: 9, day: 3 })); assert(!B.birthday({}, { month: 9, day: 2 }));
// they stand still as long as your window is open …
const me = { x: 11, y: 10 }, walk = () => ({ x: 10, y: 10, f: 0 });
let n = walk(), t = 1e6; assert(B.wait(n, me, t)); assert.strictEqual(n.hold, t + B.TALK); assert.strictEqual(n.f, 4); assert.strictEqual(n.hf, 1); n.hf = 0;
const t0 = t; let still = 0; for (; t < t0 + 170e3; t += 5000) { B.wait(n, me, t, true); if (n.hold > t + 4900) still++; } assert.strictEqual(still, 34, 'someone who looks through a big bag is waited for (they walked off after 20 s)'); assert.strictEqual(n.hf, 0, 'nothing new to tell: same place, same look');
// … but not for ever: with the window left open they go on, and are free once they are away from you
let on = 0; for (; t < t0 + 235e3; t += 1000) { if (t % 5000 === 0) B.wait(n, me, t, true); if (n.hold > t) on = t; } assert(on - t0 < B.LONG + B.KEEP + 5000, `held ${(on - t0) / 1000} s: 3 minutes at the most`); n.x = 30; assert(!B.wait(n, me, t, true)); assert(!(n.hold > t));
// a new talk starts a new wait; too far away nobody stops; a zombie never does; a shorter ask never cuts a longer wait
n = walk(); B.wait(n, me, t); const h = n.hold; B.wait(n, me, t + 100, true); assert.strictEqual(n.hold, h); t += 400e3; assert(B.wait(n, me, t)); assert.strictEqual(n.h0, t);
assert(!B.wait(walk(), { x: 16.1, y: 10 }, t)); assert(!B.wait({ ...walk(), zb: 1 }, me, t)); assert(!B.wait(walk(), {}, t)); assert(B.NEAR > B.REACH);
// you walk round them: they turn to you
n = walk(); B.wait(n, me, t); n.hf = 0; B.wait(n, { x: 10, y: 12 }, t + 5000, true); assert.strictEqual(n.f, 6); assert.strictEqual(n.hf, 1);
// the commands really use these rules, and the page really asks: while the talk or the bag is open, and only for people who walk
const idx = fs.readFileSync(path.join(__dirname, 'cmd_story.js'), 'utf8'), page = fs.readFileSync(path.join(__dirname, '../public/folks.js'), 'utf8');
assert(/npctalk: \(a, m\) =>[^\n]*BEF\.wait\(n, a, now\(\)\)/.test(idx)); assert(/npchold: \(a, m\) =>[^\n]*BEF\.wait\(n, a, now\(\), true\)/.test(idx)); assert(/t: 'npchold'/.test(page));
const every = +(page.match(/npchold[\s\S]{0,60}?\}, (\d+)\);/) || [])[1]; assert(every && every * 2 < B.KEEP, `the page asks every ${every} ms, one lost ask must not let them go`);
console.log('ok   townsfolk wait while you talk or pick a present; presents +1 / +3 / +6, twice on a birthday');
