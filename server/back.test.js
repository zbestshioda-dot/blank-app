'use strict';
// 🌅 node server/back.test.js: coming back (server/back.js): the row of days, the welcome gift, what waits next, the line on the phone
const A = require('node:assert').strict, B = require('./back'), W = require('./townweek'), S3 = require('./season3');
const at = (d, h = 12) => Date.parse(`2027-01-${String(d).padStart(2, '0')}T00:00:00Z`) - 7 * 36e5 + h * 36e5, key = t => new Date(t + 7 * 36e5).toISOString().slice(0, 10);
const come = (a, t) => { const back = B.gift(a, t), r = B.streak(a, t); a.loginStreak = r.n; a.lastLogin = key(t); return { back, ...r }; };
// a missed day: forgiven once a week, two missed days are not; just before and after midnight Thai time
let a = { lastLogin: '', loginStreak: 0 }; A.equal(come(a, at(1, 23.9)).n, 1); A.equal(come(a, at(2, .1)).n, 2); A.equal(come(a, at(3)).n, 3);
let r = come(a, at(5)); A.deepEqual([r.n, r.saved], [4, 1]); A.equal(come(a, at(7)).n, 1, 'not twice in a week'); come(a, at(8)); come(a, at(9)); come(a, at(10)); come(a, at(11)); r = come(a, at(13)); A.equal(r.saved, 1, 'again after 7 days'); A.equal(come(a, at(16)).n, 1);
a = { lastLogin: key(at(1)), loginStreak: 1 }; A.equal(come(a, at(3)).saved, undefined, 'one day is no row yet');
a = { lastLogin: key(at(1)), loginStreak: 5, seen: [B.dayN(at(1)), B.dayN(at(2))] }; r = come(a, at(3)); A.deepEqual([r.n, r.saved], [6, undefined], 'played on past midnight');
console.log('ok   a missed day is forgiven once a week');
// the gift: after 7 days away, three days of it within a week, then not again for 30 days
a = { lastLogin: key(at(1)), loginStreak: 9 }; A.equal(B.gift({ lastLogin: key(at(1)) }, at(7)), null); r = come(a, at(8)); A.deepEqual(r.back, { n: 1, of: 3, lc: 1000, gems: 5, next: [1500, 5] }); A.equal(r.n, 1);
A.equal(come(a, at(9)).back.n, 2); A.deepEqual([come(a, at(12)).back.n, a.bk.n], [3, 3]); A.equal(come(a, at(13)).back, null); A.equal(come(a, at(25)).back, null, 'away again too soon'); A.equal(B.gift({ lastLogin: key(at(25)), bk: a.bk }, at(8) + 31 * 864e5).n, 1);
a = { lastLogin: key(at(1)) }; come(a, at(10)); A.equal(come(a, at(18)).back, null, 'the other days are gone after a week'); A.equal(B.gift({ lastLogin: '' }, at(3)), null, 'a new player is not coming back');
A(B.GIFT.reduce((s, x) => s + x[0], 0) <= 5000, 'less than the daily pay of the days they missed plus an hour of work');
console.log('ok   the welcome gift: three days, once in 30');
// what waits next
const pay = { n: 80, g: 2 }, from = W.startAt(at(4)), week = { ...W.fresh({ need: { fish: 1 } }, from) }; A.equal(from, at(4, 0));   // Monday 4 January 2027
let L = B.soon({}, { t: at(4), pay }); A.deepEqual(L, [{ k: 'pay', at: at(5, 0), n: 80, g: 2 }]);
L = B.soon({ brd: { egg: { t: at(4, 20) } }, nb: { egg: { at: at(4, 13), n: 'ปุย' } }, s2: { done: 'x' }, s3: { ch: 2, st: 0, cday: B.dayN(at(4)) }, bk: { d: B.dayN(at(4)), n: 1 } }, { t: at(4), s3: true, week, pay });
A.deepEqual(L.map(x => x.k), ['egg', 'egg', 'story', 'gift']); A.equal(L[0].n, 'ปุย'); A.equal(L[3].n, 1580);
A.deepEqual(B.soon({ s2: { dDay: key(at(4)) } }, { t: at(4), week, pay }).map(x => x.k), ['letter', 'pay', 'vote']); A.deepEqual(B.soon({}, { t: at(7), week, pay }).map(x => x.k), ['pay', 'party']); A.deepEqual(B.soon({}, { t: at(3), week, pay }).map(x => x.k), ['week', 'pay']);
A.deepEqual(B.soon({ brd: { egg: { t: 1 } }, nb: { egg: { at: 1 } } }, { t: at(4), pay }).length, 1, 'what is ready does not wait any more');
A.deepEqual(B.soon({ s2: { done: 'x' }, s3: { ch: 2, st: 1, cday: B.dayN(at(4)) } }, { t: at(4), s3: true, pay }).length, 1, 'half way through a chapter: go on now');
A.deepEqual(B.story({ s2: { done: 'x' }, s3: { ch: S3.CH.length, rd: B.dayN(at(4)) } }, at(4), true), ['wait', 'ride']); A.deepEqual(B.story({ s2: { done: 'x' } }, at(4), true).slice(0, 2), ['open', 'story']); A.deepEqual(B.story({ s2: { done: 'x' }, s3: {} }, at(4), false), ['', '']);
console.log('ok   what waits next, in order of time');
// the phone at 19:00
const N = (x, d, o = {}) => B.nudge(x, { t: at(d, 19), s3: true, story: 'ครัวดึก', login: 'me', ...o }), day = d => key(at(d));
A.equal(N({ lastLogin: day(5) }, 5), null); A.equal(N({ lastLogin: '' }, 5), null); A.equal(N({ lastLogin: day(4), loginStreak: 4 }, 5), null, 'nothing special: town_ideas.js says the row');
A.match(N({ lastLogin: day(3), loginStreak: 6 }, 5).t, /6 วัน/); A.equal(N({ lastLogin: day(3), loginStreak: 6, gr: B.dayN(at(2)) }, 5), null);
A.match(N({ lastLogin: day(1) }, 8).b, /1,000 LC/); A.equal(N({ lastLogin: day(1) }, 9), null); A.match(N({ lastLogin: day(1) }, 15).t, /ต้อนรับ/); A.equal(N({ lastLogin: day(1), bk: { d: B.dayN(at(1)), n: 1 } }, 8), null);
A.match(N({ lastLogin: day(8), bk: { d: B.dayN(at(8)), n: 1 } }, 9).b, /1,500 LC/); A.match(N({ lastLogin: day(4), s2: { dDay: day(4) } }, 5).t, /จดหมาย/); A.match(N({ lastLogin: day(4), s2: { done: 'x' }, s3: { ch: 2, st: 0, cday: B.dayN(at(4)) } }, 5).t, /บท.*เปิดให้อ่านแล้ว/);
const run = { ...week, id: 'late', goal: { fish: 1, dish: 1, wood: 1 }, got: { fish: 1, dish: 1, wood: 1 }, vote: {} }, w = { wkS: { id: 'late', r: 'fish' } };
A.match(N({ lastLogin: day(5), ...w }, 6, { week: run }).t, /ครัวดึก.*เสียง/); A.equal(N({ lastLogin: day(5), ...w }, 6, { week: { ...run, vote: { me: 1 } } }), null); A.match(N({ lastLogin: day(8) }, 9, { week: run }).t, /คืนนี้งานเปิด/);
A.deepEqual(B.stats([{ bk: { d: 1, n: 2 }, push: [1] }, { bk: { d: 1, n: 1 }, gr: B.dayN(at(5)) }, {}], at(6)), { gift: [2, 1, 0], saved: 1, push: 1 });
{ const n3 = { day: 1, got: [0], rw: [{}, { money: 1500, gems: 10 }] }; A.match(N({ lastLogin: day(4) }, 5, { n3 }).b, /1,500 LC กับ 10 เพชร/); A.equal(N({ lastLogin: day(4) }, 5, { n3: { ...n3, got: [0, 1] } }), null); }   // 🌱 the newcomer's gift of today
// 📅🃏 an appointment and the next part of แผนซ้อนแผน: among the things that wait, said on the phone on their day only
{ const M = require('./meet').MEETS, today = B.dayN(at(5)), nm = () => 'พี่ดำ', who = d => ({ lastLogin: day(4), apm: { f: 'dam', d, st: 0, n: {}, k: 0 } });
  A(B.soon(who(today + 1), { t: at(5), pay: { n: 1, g: 0 }, nm }).some(x => x.k === 'meet' && x.n === 'พี่ดำ' && x.w === M.dam.w)); A(!B.soon(who(today), { t: at(5), pay: { n: 1, g: 0 }, nm }).some(x => x.k === 'meet')); A.match(N(who(today), 5, { nm }).t, /พี่ดำรออยู่/); A.equal(N(who(today + 1), 5, { nm }), null);
  A(B.soon({ pl: { d: 1, st: 0, f: {}, c: today } }, { t: at(5), pay: { n: 1, g: 0 } }).some(x => x.k === 'plot')); A(!B.soon({}, { t: at(5), pay: { n: 1, g: 0 } }).some(x => x.k === 'plot')); A.match(N({ lastLogin: day(4), pl: { d: 1, st: 0, f: {}, c: today - 1 } }, 5).t, /แผนซ้อนแผน ตอนที่ 2/); }
console.log('ok   the phone says the real thing that waits');
