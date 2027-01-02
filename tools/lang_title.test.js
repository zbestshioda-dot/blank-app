'use strict';
// 🌐 English mode: window titles lose the picture of their text, and the fixed texts of index.html are read before lang_en.js is in
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const R = f => fs.readFileSync(path.join(__dirname, '../public', f), 'utf8');
const load = () => {
  const nop = () => {}, c = { Map, Set, localStorage: { getItem: () => 'en' }, CanvasRenderingContext2D: class {}, MutationObserver: class { observe() {} }, alert: nop, confirm: nop, prompt: nop };
  Object.assign(c.CanvasRenderingContext2D.prototype, { fillText: nop, strokeText: nop, measureText: nop });
  c.window = c; c.document = { readyState: 'loading', documentElement: {}, body: null, title: '', write: nop, getElementById: () => null, addEventListener: nop };
  vm.runInNewContext(R('lang.js'), c); c.tr('รู้จักเมืองนี้'); vm.runInNewContext(R('lang_en.js'), c);
  return c.tr;
};
const tr = load();
test('a title without its picture is English too', () => { for (const [a, b] of [['ตลาดนัดกลางคืน', 'Night Market'], ['🏮 ตลาดนัดกลางคืน', '🏮 Night Market'], ['งานในคุก', 'Prison Work']]) assert.equal(tr(a), b); });
test('dates, distances and ranges', () => { for (const [a, b] of [['เสร็จ 2 ม.ค. 2570', 'done 2 Jan 2027'], ['12 ม.', '12 m'], ['350 ถึง 600 LC', '350 to 600 LC'], ['บ้านไม้มีระเบียง · ขั้น 2/10', 'Wooden House with Porch · Step 2/10']]) assert.equal(tr(a), b); });
test('a loose template never turns half a sentence', () => assert.equal(tr('ที่ซึ่งผู้คนซื้อขายกันทั้งวัน'), 'ที่ซึ่งผู้คนซื้อขายกันทั้งวัน'));
test('no fixed text of the page stays Thai', () => {
  const h = R('index.html').replace(/<(script|style)[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, ''), b = h.slice(h.indexOf('<body')), left = [];
  for (const m of b.matchAll(/>([^<]*[ก-๙][^<]*)<|(?:placeholder|title|aria-label)="([^"]*[ก-๙][^"]*)"/g)) { const s = (m[1] || m[2]).replace(/&amp;/g, '&').replace(/&quot;/g, '"').trim(); if (/[ก-๙]/.test(tr(s)) && !['ภาษาไทย', 'ไทย', 'ปิด'].includes(s)) left.push(s); }
  assert.deepEqual(left, []);
  assert.match(R('lang.js'), /DOMContentLoaded', \(\) => \{ window\.LT_RESET\(\); doNode\(document\.body\)/);
});
