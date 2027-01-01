'use strict';
// node tools/rowdrag.test.js — ↔️ sideways rows pulled with the mouse / turned with the wheel (public/rowdrag.js), on a tiny pretend page
const assert = require('assert'), fs = require('fs'), path = require('path');
const on = {}, win = {}, add = o => (ev, f) => (o[ev] ||= []).push(f), fire = (ev, e) => { const x = { pointerType: 'mouse', button: 0, buttons: 1, deltaX: 0, deltaMode: 0, preventDefault() { this.no = 1; }, stopPropagation() { }, ...e }; (on[ev] || []).forEach(f => f(x)); return x; };
const body = {}, el = (o = {}) => Object.assign({ cls: new Set(o.c || []), style: {}, isConnected: true, scrollLeft: 0, scrollWidth: 100, clientWidth: 100, scrollHeight: 50, clientHeight: 50, ov: 'visible', oy: 'visible', parentElement: body, own: 0, closest(q) { return q.startsWith('input') ? this.inp || null : this.own || null; } }, o, {});
const mk = o => { const e = el(o); e.classList = { add: c => e.cls.add(c), remove: c => e.cls.delete(c), contains: c => e.cls.has(c) }; return e; };
new Function('document', 'addEventListener', 'removeEventListener', 'getComputedStyle', 'setTimeout', fs.readFileSync(path.join(__dirname, '../public/rowdrag.js'), 'utf8'))({ body, addEventListener: add(on) }, add(win), () => { win.click = []; }, e => ({ overflowX: e.ov, overflowY: e.oy }), () => { });
const sheet = mk({ oy: 'auto', ov: 'auto', scrollHeight: 900, clientHeight: 500 }), row = mk({ c: ['psR'], ov: 'auto', scrollWidth: 2500, clientWidth: 600, parentElement: sheet }), cell = mk({ parentElement: row });
fire('pointerdown', { target: cell, clientX: 500 }); assert(fire('selectstart', {}).no, 'no blue words'); fire('pointermove', { clientX: 497 }); assert.equal(row.scrollLeft, 0); fire('pointermove', { clientX: 300 }); assert.equal(row.scrollLeft, 200); fire('pointerup', {});
assert.equal(win.click.length, 1, 'a pull is not a tap'); assert(!row.cls.has('rwDrag')); win.click = [];
fire('pointerdown', { target: cell, clientX: 500 }); fire('pointerup', {}); assert.equal(win.click.length, 0, 'a tap stays a tap'); assert(!fire('selectstart', {}).no);
fire('pointerdown', { target: cell, clientX: 500 }); fire('pointermove', { clientX: 300, buttons: 0 }); assert.equal(row.scrollLeft, 200, 'let go outside the window');
fire('pointerdown', { target: cell, clientX: 500, pointerType: 'touch' }); fire('pointermove', { clientX: 300 }); assert.equal(row.scrollLeft, 200, 'a finger scrolls by itself');
assert(fire('wheel', { target: cell, deltaY: 100 }).no); assert.equal(row.scrollLeft, 300); row.scrollLeft = 1900; assert(!fire('wheel', { target: cell, deltaY: 100 }).no, 'at the end the window scrolls on');
const tabs = mk({ ov: 'auto', scrollWidth: 900, clientWidth: 400, parentElement: sheet }), tab = mk({ parentElement: tabs }); assert(!fire('wheel', { target: tab, deltaY: 100 }).no, 'tabs never catch the wheel of a long window');
fire('pointerdown', { target: tab, clientX: 300 }); fire('pointermove', { clientX: 200 }); assert.equal(tabs.scrollLeft, 100); fire('pointerup', {});
const plain = mk({ parentElement: sheet }); fire('pointerdown', { target: plain, clientX: 300 }); fire('pointermove', { clientX: 100 }); assert.equal(sheet.scrollLeft, 0); assert(!fire('selectstart', {}).no, 'other words can still be marked');
for (const o of [{ own: 1 }, { inp: 1 }]) { const x = mk({ parentElement: tabs, ...o }); fire('pointerdown', { target: x, clientX: 300 }); fire('pointermove', { clientX: 100 }); assert.equal(tabs.scrollLeft, 100); fire('pointerup', {}); }
console.log('ok   sideways rows: pull, wheel, taps, fingers, rows with their own way');
