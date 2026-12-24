'use strict';
const A = require('assert'), Q = require('./quiet'), SY = require('./stories'), MS = require('./mainstory');
const chs = (SY.STORIES || SY.S || SY).choei.ch, ms = MS.CH, i = chs.findIndex(c => c.t === Q.VOICE), j = ms.findIndex(c => c.t === Q.DRIVER);
A(i > 0 && j > 0, 'both chapters exist');
A(Q.mute({ ch: 0 }, null, chs, ms)); A(Q.mute({ ch: i }, { ch: j }, chs, ms), 'silent while the chapter is still running');
A(!Q.mute({ ch: i + 1 }, null, chs, ms)); A(!Q.mute(null, { ch: j + 1 }, chs, ms)); A(!Q.mute(null, { ch: 0, end: 'x' }, chs, ms)); A(!Q.mute(null, null, chs, ms, true));
A(Q.GEST.every(t => /^\(.*\)$/.test(t)), 'gestures are in brackets, never speech');
console.log('ok quiet');
