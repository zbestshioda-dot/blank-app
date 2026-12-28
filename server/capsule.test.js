'use strict';
// 📮 node server/capsule.test.js: the time capsule's rules
const A = require('node:assert/strict'), C = require('./capsule'), { shut, open } = C.T, DAY = 864e5;
A.deepEqual([shut - 1, shut, open - 1, open].map(C.phase), ['write', 'shut', 'shut', 'open']);
const a = {}, t = shut - DAY / 2, F = i => ({ l: 'f' + i, n: 'F' + i });
A(C.put(a, '', 'hello', t, { lv: 3 }).ok && a.cap.me.s.lv === 3); C.put(a, '', '', t); A.equal(a.cap.me, undefined, 'taken out again');
for (let i = 0; i < C.FRIENDS; i++) A(C.put(a, F(i), 'x' + i, t).ok); A(C.put(a, F(9), 'one too many', t).err); A(C.put(a, F(1), 'changed', t).ok); A.equal(a.cap.fr[1].x, 'changed'); A.equal(a.cap.fr.length, C.FRIENDS);
C.put(a, F(0), '', t); A(C.put(a, F(9), 'now there is room', t).ok); C.put(a, '', 'me', t, {});
A(C.put(a, '', 'late', shut, {}).err); A.equal(a.cap.me.x, 'me', 'buried: nothing changes any more'); A(C.put(a, F(1), '', shut).err); A.equal(a.cap.fr.length, C.FRIENDS);
const b = C.box([a, { cap: { me: { x: 1 }, fr: [{ to: 'f1', x: 'y' }] }, ban: 1 }, {}]); A.equal(b.n, 1 + C.FRIENDS); A.equal(b.M.get('f1').length, 1, 'nothing from somebody who is banned');
A.match(C.nudge({}, shut - 5 * 36e5, 0).t, /คืนนี้/); A.equal(C.nudge(a, shut - 5 * 36e5, 1), null); A.equal(C.nudge({}, shut - 2 * DAY, 0), null); A.equal(C.nudge(a, open - 1, 2), null);
A.match(C.nudge(a, open, 2).t, /2 ฉบับ/); A.equal(C.nudge(a, open + DAY, 2), null, 'not every evening'); A.equal(C.nudge({ cap: { op: 1 } }, open, 2), null); A.equal(C.nudge({}, open, 0), null);
console.log('ok   write until midnight, one to yourself and three to friends, buried = nothing changes, a line for the phone only when it matters');
