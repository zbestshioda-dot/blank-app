'use strict';
// 🍞 node tools/notices.test.js: a notice without an empty place waits for one and is really shown later; warnings never wait (noticeRoom in public/toasts.js)
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../public/toasts.js'), 'utf8'); let now = 1000, timers = [], room = () => ({ q: 3 }); const log = [];
const box = { children: [], prepend(d) { d.isConnected = true; this.children.unshift(d); log.push([now, d.text]); }, get firstChild() { return this.children[0]; }, get lastChild() { return this.children.at(-1); } };
const el = () => { const k = new Set(); return { style: {}, isConnected: false, set className(v) { v.split(' ').forEach(x => k.add(x)); }, classList: { add: x => k.add(x), contains: x => k.has(x) }, set innerHTML(h) { this.text = h.replace(/<[^>]+>/g, ''); }, remove() { this.isConnected = false; box.children = box.children.filter(x => x !== this); } }; };
const STG = { cur: null, q: [] }, puts = [];
const c = vm.createContext({ STG, me: {}, panel: null, phoneOrigin: false, tr: s => s, esc: s => s, fsOn: () => false, fsMute: () => false, gainSay() { }, isGain: () => false, stgBlocked: () => false, performance: { now: () => now }, $: s => s === '#notices' ? box : null, document: { createElement: el },
  setTimeout: (f, ms) => { timers.push([now + ms, f]); return timers.length; }, clearTimeout() { }, setInterval() { }, stgPause() { STG.q.unshift(STG.cur); STG.cur = null; }, stgPut: x => puts.push(x.shapes.length), placeNotices: () => box.children.length ? room() : undefined, popMoved: () => c.noticeRoom() });
vm.runInContext(src.slice(0, src.indexOf('const heads')) + ';this.T={toast,noticeRoom,recentToasts}', c); const { toast, noticeRoom, recentToasts } = c.T;
const on = () => box.children.map(d => d.text), run = ms => { for (const end = now + ms; now < end;) { now += 50; const due = timers.filter(t => t[0] <= now); timers = timers.filter(t => t[0] > now); due.forEach(t => t[1]()); } }, reset = () => { box.children = []; timers = []; toast.q = []; toast.drainT = 0; recentToasts.clear(); STG.cur = null; STG.q = []; };
// two at once, room for one: the newer shows, the older comes back by itself when that one is gone
room = () => ({ q: box.children.length > 1 ? 1 : 3, wait: true });
toast('ก่อน', '1'); toast('หลัง', '2'); assert.deepStrictEqual(on(), ['2หลัง']); const look = []; for (let i = 0; i < 280; i++) { run(50); if (on()[0] !== look.at(-1)) look.push(on()[0]); }
assert.deepStrictEqual(look, ['2หลัง', undefined, '1ก่อน', undefined], 'one after the other, no flicker: ' + look); reset();
// a card holds the only place for 5 s: the notice waits unseen, then shows for its whole time
let busy = now + 5000; room = () => ({ q: now < busy ? 1 : 3, wait: true }); toast('ร้านเปิด', '☕'); assert.deepStrictEqual(on(), []); run(4500); assert.deepStrictEqual(on(), []); let seen = 0; for (let i = 0; i < 160; i++) { run(50); seen += on().length * 50; } assert(seen > 3000, 'shown for ' + seen + ' ms'); assert.strictEqual(toast.q.length, 0); reset();
// the place never comes: after 12 s it shows all the same (over your own bars), it is not lost
room = () => ({ q: 2, wait: true }); toast('ข่าว', '🗞️'); run(11e3); assert.deepStrictEqual(on(), []); run(3e3); assert.deepStrictEqual(on(), ['🗞️ข่าว'], 'not lost'); reset();
// no other pop-up in the way, the screen is simply full: waiting is no use
room = () => ({ q: 2, wait: false }); toast('เต็มจอ', '1'); assert.deepStrictEqual(on(), ['1เต็มจอ']); reset();
// a warning never waits: the card of the moment gets smaller, town news steps aside
room = () => ({ q: puts.length ? 3 : 2, wait: true }); STG.cur = { shapes: ['', 'low', 'flat'] }; toast('พลังงานไม่พอ', '⚡', false); assert.deepStrictEqual(on(), ['⚡พลังงานไม่พอ']); assert.deepStrictEqual(puts, [1], 'the card takes its smallest shape'); reset();
room = () => ({ q: STG.cur ? 2 : 3, wait: true }); STG.cur = { low: true }; toast('พลังงานไม่พอ', '⚡', false); assert(on().length === 1 && !STG.cur && STG.q.length === 1, 'the town news waits instead'); reset();
// three at once: the warning stays, the oldest ordinary one makes way and comes back
room = () => ({ q: 3 }); log.length = 0; toast('พลังงานไม่พอ', '⚡', false); toast('ข่าวหนึ่ง', '1'); toast('ข่าวสอง', '2'); assert.deepStrictEqual(on(), ['2ข่าวสอง', '⚡พลังงานไม่พอ']); run(9e3); assert.strictEqual(log.filter(l => l[1] === '1ข่าวหนึ่ง').length > 1, true, 'the third comes later'); reset();
// read long enough already: a new one takes its place and it does not come back
room = () => ({ q: box.children.length > 1 ? 1 : 3, wait: true }); log.length = 0; toast('อ่านแล้ว', '1'); run(2500); toast('ใหม่', '2'); run(12e3); assert.strictEqual(log.filter(l => l[1] === '1อ่านแล้ว').length, 1); reset();
console.log('ok   notices: wait for an empty place, come back, never get lost; warnings show at once');
