'use strict';
// 🎬 public/popstage.js without a browser: no card ever lands on the player, town news stands low and waits for questions and fishing
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../public/popstage.js'), 'utf8').replace("'use strict';", ''), hidden = { classList: { contains: () => true } }, reqs = { firstChild: null };
let now = 0, busy = false; const TS = 48, at = { x: 40, y: 60, ox: 0, oy: 0 }, view = { x: 40, y: 60 };   // where the player is · what the view looks at
const c = vm.createContext({ console, TS, P: new Map([[1, at]]), myId: 1, me: {}, panel: null, dlgQ: null, msQ: null, camLift: 0, innerWidth: 0, innerHeight: 0, performance: { now: () => now }, clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  $: s => s === '#reqs' ? reqs : s === '#mapView' ? hidden : null, document: { getElementById: () => ({}), querySelectorAll: () => [], body: { className: '', appendChild(e) { e.isConnected = true; } } }, MutationObserver: class { observe() { } }, addEventListener() { }, setInterval() { }, setTimeout() { },
  gainSay() { }, bindSpr() { }, placeNotices() { }, fishingBusy: () => busy, camera: () => ({ x: view.x * TS - c.innerWidth / 2, y: view.y * TS - c.innerHeight / 2 + c.camLift }) });
vm.runInContext(src + '\nthis.T = { stage, stgTick, stgEnd, popSelf, STG };', c); const { stage, stgTick, stgEnd, popSelf, STG } = c.T; Object.defineProperty(at, 'rx', { get: () => at.x }); Object.defineProperty(at, 'ry', { get: () => at.y });
const card = (n, w, h) => ({ className: n, textContent: n, offsetWidth: w, offsetHeight: h, style: { setProperty() { } }, classList: { contains: () => false }, remove() { this.isConnected = false; } });
const clear = (b, who) => { const s = popSelf(); assert(!(s.right > b.left && s.left < b.right && s.bottom > b.top && s.top < b.bottom), who + ' lies on the player'); assert(b.left >= 0 && b.right <= c.innerWidth && b.top >= 0 && b.bottom <= c.innerHeight, who + ' is off the screen'); };
for (const [W, H] of [[390, 844], [360, 740], [320, 568], [844, 390], [640, 360], [1280, 720]]) {
  Object.assign(c, { innerWidth: W, innerHeight: H }); const wide = W > H, news = card('news', wide && H < 520 ? 330 : Math.min(384, W - 20), wide && H < 520 ? 70 : 88), who = `${W}x${H}`;
  c.camLift = wide ? 0 : H * .24; stage(news, 7000, { low: true }); assert(news.isConnected, who); c.camLift = 0; clear(news._box, who + ' news');   // a window just closed: the view still has to slide back
  assert(news._box.top > H / 2, who + ' news belongs below you');
  at.y = (news._box.top + 20 + c.camera().y) / TS; stgTick(); clear(news._box, who + ' news, walked under'); at.y = 60; stgEnd();   // at the edge of a map you move, the view does not
  const big = card('big', 260, 60); c.camLift = wide ? 0 : H * .24; stage(big, 1700); c.camLift = 0; clear(big._box, who + ' card'); stgEnd();
}
// a question or a fish first: the news waits, and steps aside for them
const n1 = card('n1', 300, 80); reqs.firstChild = {}; stage(n1, 7000, { low: true }); assert(!n1.isConnected && STG.q.length === 1); const k = card('k', 200, 50); stage(k, 1000); assert(k.isConnected, 'other cards do not wait behind it'); stgEnd();
reqs.firstChild = null; stgTick(); assert(n1.isConnected); busy = true; stgTick(); assert(!n1.isConnected && STG.q.length === 1); busy = false; stgTick(); assert(n1.isConnected);
now += 7001; stgTick(); assert(!n1.isConnected && !STG.q.length);
console.log('ok   pop-ups: never on the player, town news low, after questions and fishing');
