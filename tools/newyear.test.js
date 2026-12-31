'use strict';
// 🎄🎆 public/newyear.js + public/fireworks.js without a browser: the season by the calendar, the board's words, the digits in the sky, the midnight show's length
const assert = require('node:assert/strict'), read = f => require('node:fs').readFileSync(require.resolve('../public/' + f), 'utf8');
const L = new Function('S', `
  let T0 = 0; const performance = { now: () => S.t }, Date = Object.assign(function (x) { return new globalThis.Date(x); }, { now: () => S.now, parse: globalThis.Date.parse });
  const clockOff = 0, wd = S.wd, window = { LT_LANG: 'th' }, FX_LOW = false, townMotion = { matches: false }, FX = { play: k => S.snd.push(k) }, toast = m => S.toast.push(m), G = { fireworks: { m: { n: 12, dur: 7, name: 'กลาง' } } };
  const P = new Map([[1, { rx: 50, ry: 30 }]]), myId = 1, hgIn = () => false, TS = 40, VW = 400, VH = 800, clamp = (n, a, b) => Math.max(a, Math.min(b, n)); let drawArea = { id: 'town' };
  const artSheet = () => {}, document = { createElement: () => ({ getContext: () => new Proxy({}, { get: (o, k) => k in o ? o[k] : () => ({ addColorStop() {} }), set: (o, k, v) => (o[k] = v, true) }) }) };
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'fillText' ? s => S.text.push(s) : k === 'measureText' ? s => ({ width: s.length * 5 }) : () => {}, set: (o, k, v) => (o[k] = v, true) });
  ${read('newyear.js')}\n${read('fireworks.js')}
  return { year: nyYear, clock: () => nyClock(0, 0, 1), show: fwShow, draw: drawFw, text: fwText, left: () => FWQ.length + FWB.length, shape: k => fwShape(k), kinds: () => FW_MIX.map(m => m[0]), cols: () => FW_MIX.every(m => FW_COL[m[1]] && FW_COL[m[2]]) };`);
const S = { t: 1e6, now: 0, wd: {}, snd: [], toast: [], text: [] }, C = L(S), at = s => { S.now = Date.parse(s + '+07:00'); S.text = []; };
// the town is dressed up 20 Dec - 5 Jan, whatever the year; the admin's preview at any time
for (const [d, y] of [['2026-12-19T23:59:50', 0], ['2026-12-20T00:00:00', 2027], ['2026-12-31T23:59:50', 2027], ['2027-01-01T00:00:00', 2027], ['2027-01-05T23:59:50', 2027], ['2027-01-06T00:00:00', 0], ['2031-12-25T10:00:00', 2032], ['2027-07-01T10:00:00', 0]]) { at(d); assert.equal(C.year(), y, d); }
S.wd.fest = { id: 'newyear' }; at('2026-07-03T10:00:00'); assert.equal(C.year(), 2027); S.wd.fest = null;
// the countdown board
const board = d => { at(d); C.clock(); return S.text; };
assert.deepEqual(board('2026-12-22T09:00:00'), ['นับถอยหลังปีใหม่', 'อีก 10 วัน']); assert.deepEqual(board('2026-12-31T00:00:00'), ['นับถอยหลังปีใหม่', '24:00:00']); assert.deepEqual(board('2026-12-31T22:58:57'), ['นับถอยหลังปีใหม่', '01:01:03']);
assert.deepEqual(board('2027-01-01T00:00:00'), ['สวัสดีปีใหม่', '2570']); assert.deepEqual(board('2027-01-04T12:00:00'), ['สวัสดีปีใหม่', '2570']);
// ten different digits; every kind of burst has a shape and a colour
assert.equal(new Set([...'0123456789'].map(d => JSON.stringify(C.text(d)))).size, 10); for (const k of C.kinds()) assert.ok(C.shape(k).length > 20, k); assert.ok(C.cols());
// the midnight show plays through and leaves nothing behind; the last ten seconds are counted
const play = (ms, clock) => { let most = 0; for (let i = 0; i < ms; i += 50) { S.t += 50; if (clock) S.now += 50; C.draw(-1800, -900, .4, null); most = Math.max(most, C.left()); } return most; };
S.snd = []; S.wd.fest = { id: 'newyear', ny: Date.parse('2027-01-01T00:00:00+07:00') }; at('2026-12-31T23:59:45'); play(15e3, true); assert.equal(S.snd.filter(k => k === 'fwtick').length, 10); S.wd.fest = { id: 'newyear' };
C.show({ k: 'ny', y: 2570 }); assert.match(S.toast.pop(), /2570/); assert.ok(play(40e3) > 60); assert.ok(C.left() > 0); play(8e3); assert.equal(C.left(), 0); assert.ok(S.snd.includes('fwboom') && S.snd.includes('fwup'));
C.show({ k: 'm', n: 'a 💞 b' }); assert.equal(C.left(), 12); play(12e3); assert.equal(C.left(), 0);   // a wedding
console.log('ok New Year: season, board, digits, countdown, midnight show, wedding');
