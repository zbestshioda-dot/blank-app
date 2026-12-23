'use strict';
// 🎬 public/popstage.js without a browser: no card ever lands on the player, town news stands low and waits for questions and fishing
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../public/popstage.js'), 'utf8').replace("'use strict';", ''), hidden = { classList: { contains: () => true } }, reqs = { firstChild: null };
let hud = [], now = 0, busy = false, way = false; const TS = 48, at = { x: 40, y: 60, ox: 0, oy: 0 }, view = { x: 40, y: 60 };   // where the player is · what the view looks at
const c = vm.createContext({ console, TS, P: new Map([[1, at]]), myId: 1, me: {}, panel: null, dlgQ: null, msQ: null, camLift: 0, innerWidth: 0, innerHeight: 0, performance: { now: () => now }, clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  $: s => s === '#reqs' ? reqs : s === '#mapView' ? hidden : null, document: { getElementById: () => ({}), querySelectorAll: q => q.startsWith('#card,') ? hud : [], body: { className: '', appendChild(e) { e.isConnected = true; } } }, MutationObserver: class { observe() { } }, addEventListener() { }, setInterval() { }, setTimeout() { },
  gainSay() { }, bindSpr() { }, placeNotices() { }, fishingBusy: () => busy, wayOn: () => way, camera: () => ({ x: view.x * TS - c.innerWidth / 2, y: view.y * TS - c.innerHeight / 2 + c.camLift }) });
vm.runInContext(src + '\nthis.T = { stage, stgTick, stgEnd, popSelf, popPlace, STG };', c); const { stage, stgTick, stgEnd, popSelf, popPlace, STG } = c.T; Object.defineProperty(at, 'rx', { get: () => at.x }); Object.defineProperty(at, 'ry', { get: () => at.y });
const card = (n, w, h) => ({ className: n, textContent: n, offsetWidth: w, offsetHeight: h, style: { setProperty() { } }, classList: { contains: () => false }, contains: () => false, remove() { this.isConnected = false; } });
const clear = (b, who) => { const s = popSelf(); assert(!(s.right > b.left && s.left < b.right && s.bottom > b.top && s.top < b.bottom), who + ' lies on the player'); assert(b.left >= 0 && b.right <= c.innerWidth && b.top >= 0 && b.bottom <= c.innerHeight, who + ' is off the screen'); };
for (const [W, H] of [[390, 844], [360, 740], [320, 568], [844, 390], [640, 360], [1280, 720]]) {
  Object.assign(c, { innerWidth: W, innerHeight: H }); const wide = W > H, news = card('news', wide && H < 520 ? 330 : Math.min(384, W - 20), wide && H < 520 ? 70 : 88), who = `${W}x${H}`;
  c.camLift = wide ? 0 : H * .24; stage(news, 7000, { low: true }); assert(news.isConnected, who); c.camLift = 0; clear(news._box, who + ' news');   // a window just closed: the view still has to slide back
  assert(news._box.top > H / 2, who + ' news belongs below you');
  at.y = (news._box.top + 20 + c.camera().y) / TS; stgTick(); clear(news._box, who + ' news, walked under'); at.y = 60; stgEnd();   // at the edge of a map you move, the view does not
  const big = card('big', 260, 60); c.camLift = wide ? 0 : H * .24; stage(big, 1700); c.camLift = 0; clear(big._box, who + ' card'); stgEnd();
}
// 📋 a notice under your feet: just below them, but clear of the yellow arrow and its distance while you are being shown the way (bug 22 Dec)
for (const [W, H] of [[420, 933], [390, 844], [360, 640], [844, 390], [1280, 720]]) for (const on of [false, true]) {
  Object.assign(c, { innerWidth: W, innerHeight: H }); way = on; const n = card('notice', Math.min(340, W * .86), 74), s = popSelf(true), who = `${W}x${H} arrow ${on}`; popPlace(n, W / 2, s.bottom + 12 + 37, { top: true, way: true }); clear(n._box, who);
  const feet = (at.y * TS) - c.camera().y, ring = { left: W / 2 - TS * 1.57, right: W / 2 + TS * 1.57, top: feet - TS * 1.57, bottom: feet + TS * 1.57 }, b = n._box;
  if (on) assert(!(ring.right > b.left && ring.left < b.right && ring.bottom > b.top && ring.top < b.bottom), who + ': the notice covers the arrow'); else assert(b.top - feet < TS * .5, who + ': without the arrow it stays close to you');
}
way = false;
// 🎣 a fish on a small phone: the tall card has no empty place between the buttons, so it takes its short form (23 Dec: it lay on the chat, the map and your bars)
for (const [W, H, short] of [[360, 640, true], [390, 844, false]]) {
  Object.assign(c, { innerWidth: W, innerHeight: H }); let slim = 0; const d = H - 640;
  hud = [[0, 28, 230, 142], [8, 150, 84, 174], [8, 180, 68, 234], [W - 88, 45, W, 126], [W - 86, 138, W, 206], [W - 92, 216, W, 257], [W - 80, 268, W - 48, 302], [20, 498 + d, 130, 606 + d], [W - 68, 446 + d, W, H], [W - 144, 505 + d, W, H]]
    .map(([left, top, right, bottom]) => ({ _box: { left, top, right, bottom }, isConnected: true, classList: { contains: () => false }, contains: () => false }));
  const fish = Object.assign(card('fish', 227, 192), { _slim() { slim++; this.offsetWidth = 250; this.offsetHeight = 98; } }); stage(fish, 3000, { now: true, first: true });
  const b = fish._box; assert.strictEqual(!!slim, short, `${W}x${H} short form`); clear(b, 'fish'); assert(!hud.some(({ _box: r }) => r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom), `${W}x${H}: the fish card lies on a button`); stgEnd();
}
hud = [];
// a question or a fish first: the news waits, and steps aside for them
const n1 = card('n1', 300, 80); reqs.firstChild = {}; stage(n1, 7000, { low: true }); assert(!n1.isConnected && STG.q.length === 1); const k = card('k', 200, 50); stage(k, 1000); assert(k.isConnected, 'other cards do not wait behind it'); stgEnd();
reqs.firstChild = null; stgTick(); assert(n1.isConnected); busy = true; stgTick(); assert(!n1.isConnected && STG.q.length === 1); busy = false; stgTick(); assert(n1.isConnected);
now += 7001; stgTick(); assert(!n1.isConnected && !STG.q.length);
console.log('ok   pop-ups: never on the player, town news low, after questions and fishing');
