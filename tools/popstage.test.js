'use strict';
// 🎬 public/popstage.js without a browser: no card ever lands on the player, town news stands low and waits for questions and fishing
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../public/popstage.js'), 'utf8').replace("'use strict';", ''), hidden = { classList: { contains: () => true } }, reqs = { firstChild: null }; let chip = null, asks = null;
let safe = { t: 0, l: 0 }; const hudEl = {}; let hud = [], now = 0, busy = false, way = false; const TS = 48, at = { x: 40, y: 60, ox: 0, oy: 0 }, view = { x: 40, y: 60 };   // where the player is · what the view looks at
const c = vm.createContext({ console, TS, P: new Map([[1, at]]), myId: 1, me: {}, panel: null, dlgQ: null, msQ: null, camLift: 0, innerWidth: 0, innerHeight: 0, performance: { now: () => now }, clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  $: s => s === '#reqs' ? asks || reqs : s === '#mapView' ? hidden : s === '#misChip' ? chip : s === '#hud' ? hudEl : null, getComputedStyle: e => e === hudEl ? { paddingTop: safe.t + 'px', paddingLeft: safe.l + 'px', paddingRight: safe.l + 'px' } : { visibility: 'visible' }, localStorage: { getItem: () => null }, document: { getElementById: () => ({}), querySelectorAll: q => q.startsWith('#card,') ? hud : [], body: { className: '', appendChild(e) { e.isConnected = true; } } }, MutationObserver: class { observe() { } }, addEventListener() { }, setInterval() { }, setTimeout() { },
  gainSay() { }, bindSpr() { }, placeNotices() { }, fishingBusy: () => busy, wayOn: () => way, camera: () => ({ x: view.x * TS - c.innerWidth / 2, y: view.y * TS - c.innerHeight / 2 + c.camLift }) });
vm.runInContext(src + '\nthis.T = { stage, stgTick, stgEnd, popSelf, popPlace, STG, chipSync, reqSync };', c); const { stage, stgTick, stgEnd, popSelf, popPlace, STG, chipSync, reqSync } = c.T; Object.defineProperty(at, 'rx', { get: () => at.x }); Object.defineProperty(at, 'ry', { get: () => at.y });
const card = (n, w, h) => ({ className: n, textContent: n, offsetWidth: w, offsetHeight: h, style: { setProperty() { } }, classList: { contains: () => false }, contains: () => false, remove() { this.isConnected = false; } });
const clear = (b, who) => { const s = popSelf(); assert(!(s.right > b.left && s.left < b.right && s.bottom > b.top && s.top < b.bottom), who + ' lies on the player'); assert(b.left >= 0 && b.right <= c.innerWidth && b.top >= 0 && b.bottom <= c.innerHeight, who + ' is off the screen'); };
const hits = (a, b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom, hudAt = (W, H) => { const d = H - 640; return [[0, 28, 230, 142], [8, 150, 84, 174], [8, 180, 68, 234], [W - 88, 45, W, 126], [W - 86, 138, W, 206], [W - 92, 216, W, 257], [W - 80, 268, W - 48, 302], [20, 498 + d, 130, 606 + d], [W - 68, 446 + d, W, H], [W - 144, 505 + d, W, H]]
  .map(([left, top, right, bottom]) => ({ _box: { left, top, right, bottom }, isConnected: true, classList: { contains: () => false }, contains: () => false })); };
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
  Object.assign(c, { innerWidth: W, innerHeight: H }); let slim = 0;
  hud = hudAt(W, H);
  const fish = Object.assign(card('fish', 227, 192), { _slim() { slim++; this.offsetWidth = 250; this.offsetHeight = 98; } }); stage(fish, 3000, { now: true, first: true });
  const b = fish._box; assert.strictEqual(!!slim, short, `${W}x${H} short form`); clear(b, 'fish'); assert(!hud.some(({ _box: r }) => r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom), `${W}x${H}: the fish card lies on a button`); stgEnd();
}
// 🔵 the job's chip, wherever you stand (middle of the view, edges of a map, a room): never on you, on the arrow or its distance (bug 23 Dec: it was put while you stood in a room and stayed there)
way = true; for (const [W, H, ts] of [[384, 656, 40], [360, 740, 38], [390, 844, 41], [412, 915, 43]]) {
  Object.assign(c, { innerWidth: W, innerHeight: H, TS: ts }); hud = hudAt(W, H); chip = card('chip', Math.round(W * .53), 41); chip.getBoundingClientRect = function () { return this._box || { left: 0, right: 200, top: 88, bottom: 129, width: 200, height: 41 }; };
  for (const [px, py] of [[.5, .72], [.5, .5], [.5, .27], [.33, .27], [.5, .5], [.33, .5], [.5, .69], [.67, .5]]) {   // where you are on the screen, one after the other: the chip stays where it was put unless it is in the way
    c.camera = () => ({ x: at.x * ts - W * px, y: at.y * ts - H * py }); chipSync(); const b = chip._box, x = W * px, fy = H * py, who = `${W}x${H} you at ${px},${py}: the chip`;
    if (b.width === undefined) Object.assign(b, { width: b.right - b.left, height: b.bottom - b.top });
    assert(!hits(b, { left: x - ts * 1.98, right: x + ts * 1.98, top: fy - ts * 1.57, bottom: fy + ts * 2.05 }), who + ' covers the arrow'); assert(b.left >= 0 && b.right <= W && b.top >= 0 && b.bottom <= H, who + ' is off the screen'); assert(!hud.some(h => hits(h._box, b)), who + ' lies on a button');
  }
}
// 📷 an iPhone's camera, upright and sideways: the job's chip and a big card keep off it and off the clock line (bug 24 Dec: the chip took the empty strip above the HUD, right under the camera)
way = false; for (const [W, H, t, l] of [[402, 874, 62, 0], [390, 844, 47, 0], [874, 402, 0, 62]]) {
  Object.assign(c, { innerWidth: W, innerHeight: H, TS: 41, camera: () => ({ x: at.x * 41 - W / 2, y: at.y * 41 - H / 2 }) }); safe = { t, l }; hud = hudAt(W, H).map(h => (h._box.bottom < H / 2 && (h._box.top += t, h._box.bottom += t), h));
  chip = card('chip', 213, 41); chip.getBoundingClientRect = function () { return this._box || { left: 95, right: 308, top: 30, bottom: 71, width: 213, height: 41 }; }; chipSync(); const n = card('news', 300, 60); popPlace(n, W / 2, 20, { top: true });
  for (const [k, b] of [['the chip', chip._box], ['a card', n._box]]) assert(b.top >= t && b.left >= l && b.right <= W - l, `${W}x${H}: ${k} lies under the camera: ` + JSON.stringify(b));
}
safe = { t: 0, l: 0 }; way = true;
chip = null;
// 🗺️ the name of a place while you are shown the way: above you where there is room, clear of the arrow, the chip and the buttons; no room = not shown (at 384x656 it stood at your feet, on the spot the arrow led to)
{ let shown = 0; const shot = {};
  for (const [W, H, ts] of [[384, 656, 40], [320, 568, 34], [390, 844, 41], [844, 390, 41], [1280, 720, 48]]) for (const py of [.27, .4, .5, .7]) for (const on of [true, false]) {
    Object.assign(c, { innerWidth: W, innerHeight: H, TS: ts }); way = on; c.camera = () => ({ x: at.x * ts - W * .5, y: at.y * ts - H * py });
    hud = hudAt(W, H); hud.push({ _box: { left: W * .25, right: W * .75, top: 198, bottom: 224 }, isConnected: true, classList: { contains: () => false }, contains: () => false });
    const sign = card('kBan place', 124, 52), x = W / 2, fy = H * py, who = `${W}x${H} you at ${py}, arrow ${on}: the place name`; stage(sign, 2200, { top: true, brief: true, high: true }); if (!sign.isConnected) { assert(!STG.cur && !STG.q.length, who); continue; }
    shown++; shot[W] = 1; const b = sign._box, r = on ? { left: x - ts * 1.98, right: x + ts * 1.98, top: fy - ts * 1.57, bottom: fy + ts * 2.05 } : popSelf(); assert(!hits(b, r), who + ' lies on you or your arrow'); assert(b.bottom <= popSelf().top, who + ' stands at your feet'); assert(!hud.some(h => hits(h._box, b)), who + ' lies on a button'); assert(b.left >= 0 && b.right <= W && b.top >= 0 && b.bottom <= H, who + ' is off the screen'); stgEnd();
  }
  assert(shown > 15 && Object.keys(shot).length === 5, 'place names still show on every screen: ' + shown + ' ' + Object.keys(shot)); way = true; }
// 📝 news from the game while a job is on, no room beside the arrow (384x656): it waits and lets a friend's question go first; it shows when the job is over
{ const box = (n, soft) => ({ n, dataset: {}, style: { visibility: '' }, classList: { contains: k => k === 'soft' && !!soft } }), news = box('news', 1), ask = box('ask');
  asks = Object.assign(card('reqs', 292, 133), { children: [], append(...l) { for (const e of l) { this.children = this.children.filter(k => k !== e); this.children.push(e); } }, querySelector() { return this.children.find(k => !k.classList.contains('soft')); } }); Object.defineProperty(asks, 'firstChild', { get() { return this.children[0] || null; } });
  const top = Object.assign(card('reqTop', 0, 0), { children: [], firstChild: null }), $0 = c.$; c.$ = s => s === '#reqTop' ? top : $0(s);
  Object.assign(c, { innerWidth: 384, innerHeight: 656, TS: 40, me: { mis: {} }, camera: () => ({ x: at.x * 40 - 192, y: at.y * 40 - 328 }) }); hud = hudAt(384, 656);
  asks.children = [news]; reqSync(); assert.strictEqual(news.style.visibility, 'hidden', 'the news waits');
  asks.append(ask); reqSync(); reqSync(); assert(asks.firstChild === ask && ask.style.visibility === '', 'the friend goes first'); asks.children = [news]; reqSync(); assert.strictEqual(news.style.visibility, 'hidden');
  c.me = {}; way = false; reqSync(); assert.strictEqual(news.style.visibility, '', 'the job is over: the news shows'); asks = null; c.$ = $0;
}
Object.assign(c, { TS, me: {}, camera: () => ({ x: view.x * TS - c.innerWidth / 2, y: view.y * TS - c.innerHeight / 2 + c.camLift }) }); way = false;
hud = [];
// a question or a fish first: the news waits, and steps aside for them
const n1 = card('n1', 300, 80); reqs.firstChild = {}; stage(n1, 7000, { low: true }); assert(!n1.isConnected && STG.q.length === 1); const k = card('k', 200, 50); stage(k, 1000); assert(k.isConnected, 'other cards do not wait behind it'); stgEnd();
reqs.firstChild = null; stgTick(); assert(n1.isConnected); busy = true; stgTick(); assert(!n1.isConnected && STG.q.length === 1); busy = false; stgTick(); assert(n1.isConnected);
now += 7001; stgTick(); assert(!n1.isConnected && !STG.q.length);
console.log('ok   pop-ups: never on the player or the arrow that shows the way, town news low, after questions and fishing');
