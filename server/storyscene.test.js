'use strict';
// 🎬 node server/storyscene.test.js: every scene of the three parts has its picture (a file), lines come out in the right shape, wishes for new drawings point to a picture we have
const assert = require('assert'), SC = require('./storyscene'), MS = require('./mainstory'), S3 = require('./season3');

// authored lines → lines for the page
assert.deepStrictEqual(SC.say(['ฝนตก', '@dam:เอาไงดี', '~n_town', '>ไปด้วย', '@choei:ขึ้นรถ'], 'ch1', id => 'N' + id),
  [{ x: 'ฝนตก', bg: 'ch1' }, { s: 'dam', nm: 'Ndam', x: 'เอาไงดี', bg: 'ch1' }, { me: 1, x: 'ไปด้วย', bg: 'n_town' }, { s: 'choei', nm: 'Nchoei', x: 'ขึ้นรถ', bg: 'n_town' }]);
assert.deepStrictEqual(SC.say(null, 'ch1'), []); assert.strictEqual(SC.say(['@:เสียงใครไม่รู้'], 'ch1', () => '')[0].s, null);
// a wish: the file we have wins, else the picture shown for now (remembered, so the list of prompts can be checked)
assert.strictEqual(SC.or('ch1', 'ch2'), 'ch1'); assert(!SC.WANT.has('ch1')); assert.strictEqual(SC.or('x_never', 'ch2'), 'ch2'); assert.strictEqual(SC.WANT.get('x_never'), 'ch2'); SC.WANT.delete('x_never');
assert.deepStrictEqual(SC.fin(3, 'ก', { money: 5 }), { n: 3, t: 'ก', pay: 5, gems: 0, next: '' }); assert.deepStrictEqual(SC.fin(3, 'ก', null, 'ข'), { n: 3, t: 'ก', pay: 0, gems: 0, next: 'ข' });

// every picture of every scene is a file
const used = new Set(), who = new Set();
const lines = (arr, bg, what) => { for (const l of SC.say((arr || []).map(x => Array.isArray(x) ? x[1] : x), bg)) { assert(l.bg, `${what}: a line with no picture`); used.add(l.bg); if (l.s) who.add(l.s); assert(String(l.x).trim() || l.me, `${what}: an empty line`); } };
MS.CH.forEach((c, i) => c.steps.forEach((s, k) => { const b = MS.bgOf(i, k), w = `part 1 ch ${i + 1} step ${k}`; assert(s.bg, `${w}: no picture of its own`); lines(s.lines, b, w); for (const o of s.opts || []) lines(o.lines, o.bg || b, w); used.add(b); }));
for (const [k, e] of Object.entries(MS.ENDS)) { lines(e.lines, 'end/' + k, 'ending ' + k); used.add('end/' + k); }
for (const c of MS.S2) { c.steps.forEach((s, k) => { const b = s.bg || c.bg, w = `part 2 ch ${c.ch} step ${k}`; lines(s.lines, b, w); for (const o of s.opts || []) lines(o.lines, o.bg || b, w); used.add(b); }); for (const o of c.choices || []) { lines(o.endLines, o.bg || c.bg, 'part 2 ' + o.id); used.add(o.bg || c.bg); } }
for (const d of MS.S2_DAILY) { assert(d.bg, 'letter ' + d.t); lines(d.lines, d.bg, 'letter ' + d.t); }
for (const c of S3.CH) c.steps.forEach((s, k) => { const b = s.bg || c.bg, w = `part 3 ch ${c.ch} step ${k}`; assert(b, w); used.add(b); lines(s.lines, b, w); lines(s.win, b, w); lines(s.lose, b, w); for (const o of s.opts || []) lines(o.lines, o.bg || b, w); });
for (const [k, e] of Object.entries(S3.ENDS)) { used.add(e.bg); lines(e.lines, e.bg, 'part 3 ending ' + k); }
for (const [k, l] of Object.entries(S3.LETTER)) lines(l.lines, l.bg, 'last letter of ' + k);
for (const c of MS.EPILOGUE) { lines(c.lines, 'epilogue', 'epilogue'); for (const o of c.choices || []) lines([o.endLine], 'epilogue', 'epilogue'); }
for (const k of used) assert(SC.has(k), 'no picture file: ' + SC.file(k));
for (const [w, now] of SC.WANT) { assert(/^x_\w+$/.test(w), w); assert(SC.has(now), `${w} → ${now}: no such file`); }
assert(used.size > 90, 'only ' + used.size + ' pictures');
module.exports = { used, who };
console.log(`ok: ${used.size} pictures behind the story${SC.WANT.size ? ' · still wished for: ' + [...SC.WANT.keys()].join(' ') : ''}`);
