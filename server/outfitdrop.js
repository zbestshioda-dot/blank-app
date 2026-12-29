'use strict';
// 👗 the island outfits go on sale by themselves (user, 29 Dec: timed, so nobody has to press anything): one round every Friday 18:00 Thai time, 12 outfits, cheap and dear together.
// Once out they stay on sale. The numbers = lines of island.json (1-120), each stands in exactly one round (outfitdrop.test.js). server/town_drop.js tells the town, public/dropview.js shows it
const START = Date.parse('2027-01-01T18:00:00+07:00'), WEEK = 7 * 864e5, DAY = 864e5, BKK = 7 * 3600e3;
const ROUNDS = [
  ['เปิดตัวปีใหม่', [112, 32, 97, 21, 104, 60, 44, 88, 13, 53, 18, 17]],
  ['ลมหนาว', [102, 119, 100, 35, 71, 72, 73, 74, 75, 78, 52, 57]],
  ['โรงเรียนเวทมนตร์', [95, 106, 38, 109, 20, 39, 96, 1, 10, 116, 63, 66]],
  ['นักผจญภัย', [33, 37, 34, 98, 2, 28, 31, 4, 5, 51, 8, 9]],
  ['เมืองอนาคต', [24, 108, 30, 101, 107, 77, 103, 105, 14, 15, 16, 82]],
  ['ตรุษจีนกับเอเชีย', [29, 90, 43, 46, 115, 40, 42, 45, 47, 7, 59, 86]],
  ['วาเลนไทน์', [93, 118, 23, 25, 111, 114, 76, 110, 11, 65, 68, 61]],
  ['คนเมืองย้อนยุค', [26, 113, 117, 49, 55, 64, 70, 54, 58, 62, 69, 56]],
  ['กีฬากับสายลุย', [36, 22, 27, 3, 6, 79, 80, 12, 19, 81, 83, 84]],
  ['รับซัมเมอร์', [94, 99, 91, 120, 41, 48, 50, 92, 67, 85, 87, 89]],
];
const LIST = ROUNDS.map(([nm, L], i) => ({ at: START + i * WEEK, nm, n: L.length })), at = {};
ROUNDS.forEach(([, L], i) => L.forEach(n => { at[n] = LIST[i].at; }));
const clock = { now: Date.now };   // (the town's own clock, set by town_drop.js: tests move it)
const last = t => LIST.filter(r => r.at <= t).length - 1;   // the newest round that is out, -1 = none yet
const sameDay = (a, b) => Math.floor((a + BKK) / DAY) === Math.floor((b + BKK) / DAY);
const ofRound = (O, i) => Object.values(O).filter(o => o.on === LIST[i].at).sort((a, b) => b.price - a.price);   // the dearest first
module.exports = { ROUNDS, LIST, at, clock, last, sameDay, ofRound };
