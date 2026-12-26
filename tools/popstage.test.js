'use strict';
// 🎬 public/popstage.js without a browser: no card ever lands on the player, town news stands low and waits for questions and fishing
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../public/popstage.js'), 'utf8').replace("'use strict';", ''), hidden = { classList: { contains: () => true } }, reqs = { firstChild: null }; let chip = null, asks = null;
let safe = { t: 0, l: 0 }; const hudEl = {}; let hud = [], now = 0, busy = false, way = false; const TS = 48, at = { x: 40, y: 60, ox: 0, oy: 0 }, view = { x: 40, y: 60 };   // where the player is · what the view looks at
const c = vm.createContext({ console, TS, P: new Map([[1, at]]), myId: 1, me: {}, panel: null, dlgQ: null, msQ: null, camLift: 0, innerWidth: 0, innerHeight: 0, performance: { now: () => now }, clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
  $: s => s === '#reqs' ? asks || reqs : s === '#mapView' ? hidden : s === '#misChip' ? chip : s === '#hud' ? hudEl : null, getComputedStyle: e => e === hudEl ? { paddingTop: safe.t + 'px', paddingLeft: safe.l + 'px', paddingRight: safe.l + 'px' } : { visibility: 'visible' }, localStorage: { getItem: () => null }, document: { getElementById: () => ({}), querySelectorAll: q => q.includes('#card,#topRight') ? hud : [], body: { className: '', classList: { remove() { } }, appendChild(e) { e.isConnected = true; } } }, MutationObserver: class { observe() { } }, addEventListener() { }, setInterval() { }, setTimeout() { },
  gainSay() { }, bindSpr() { }, noticeRoom() { }, gainLook() { }, GF: {}, fishingBusy: () => busy, wayOn: () => way, camera: () => ({ x: view.x * TS - c.innerWidth / 2, y: view.y * TS - c.innerHeight / 2 + c.camLift }) });
vm.runInContext(src + '\nthis.T = { stage, stgTick, stgEnd, popSelf, popPlace, STG, chipSync, reqSync, barSync, POP_BARS };', c); const { stage, stgTick, stgEnd, popSelf, popPlace, STG, chipSync, reqSync } = c.T; Object.defineProperty(at, 'rx', { get: () => at.x }); Object.defineProperty(at, 'ry', { get: () => at.y });
const cls = (...a) => { const k = new Set(a); return { contains: x => k.has(x), add: x => k.add(x), remove: x => k.delete(x), toggle: (x, on) => on ? k.add(x) : k.delete(x) }; };
const card = (n, w, h, fits = {}) => ({ className: n, textContent: n, dataset: {}, get offsetWidth() { return (fits[this.dataset.fit] || [w, h])[0]; }, get offsetHeight() { return (fits[this.dataset.fit] || [w, h])[1]; }, style: { setProperty() { }, removeProperty() { } }, classList: cls(), contains: () => false, matches: () => false, remove() { this.isConnected = false; } });   // fits: its size in each smaller shape
const clear = (b, who) => { const s = popSelf(); assert(!(s.right > b.left && s.left < b.right && s.bottom > b.top && s.top < b.bottom), who + ' lies on the player'); assert(b.left >= 0 && b.right <= c.innerWidth && b.top >= 0 && b.bottom <= c.innerHeight, who + ' is off the screen'); };
const hits = (a, b) => a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom, hudAt = (W, H) => { const d = H - 640; return [[0, 28, 230, 142], [8, 150, 84, 174], [8, 180, 68, 234], [W - 88, 45, W, 126], [W - 86, 138, W, 206], [W - 92, 216, W, 257], [W - 80, 268, W - 48, 302], [20, 498 + d, 130, 606 + d], [W - 68, 446 + d, W, H], [W - 144, 505 + d, W, H]]
  .map(btn); }, btn = ([left, top, right, bottom], i) => ({ i, _box: { left, top, right, bottom }, isConnected: true, classList: cls(), contains: () => false, matches: () => false });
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
  Object.assign(c, { innerWidth: W, innerHeight: H }); hud = hudAt(W, H);
  const fish = card('fish', 227, 192, { low: [250, 98], flat: [300, 66] }); stage(fish, 3000, { now: true, shapes: ['', 'low', 'flat'] });
  const b = fish._box; assert.strictEqual(fish.dataset.fit === 'low', short, `${W}x${H} short form`); clear(b, 'fish'); assert(!hud.some(({ _box: r }) => r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom), `${W}x${H}: the fish card lies on a button`); stgEnd();
}
// 🔵 the job's chip, wherever you stand (middle of the view, edges of a map, a room): never on you, on the arrow or its distance (bug 23 Dec: it was put while you stood in a room and stayed there)
way = true; for (const [W, H, ts] of [[384, 656, 40], [360, 740, 38], [390, 844, 41], [412, 915, 43]]) {
  Object.assign(c, { innerWidth: W, innerHeight: H, TS: ts }); hud = hudAt(W, H); chip = card('chip', Math.round(W * .53), 41); chip.getBoundingClientRect = function () { return this._box || { left: 0, right: 200, top: 88, bottom: 129, width: 200, height: 41 }; };
  for (const [px, py] of [[.5, .72], [.5, .5], [.5, .27], [.33, .27], [.5, .5], [.33, .5], [.5, .69], [.67, .5]]) {   // where you are on the screen, one after the other: the chip stays where it was put unless it is in the way
    c.camera = () => ({ x: at.x * ts - W * px, y: at.y * ts - H * py }); chipSync(0); const b = chip._box, x = W * px, fy = H * py, who = `${W}x${H} you at ${px},${py}: the chip`;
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
    hud = hudAt(W, H); hud.push({ _box: { left: W * .25, right: W * .75, top: 198, bottom: 224 }, isConnected: true, classList: cls(), contains: () => false, matches: () => false });
    const sign = card('kBan place', 124, 52), x = W / 2, fy = H * py, who = `${W}x${H} you at ${py}, arrow ${on}: the place name`; stage(sign, 2200, { top: true, brief: true, high: true }); if (!sign.isConnected) { assert(!STG.cur && !STG.q.length, who); continue; }
    shown++; shot[W] = 1; const b = sign._box, r = on ? { left: x - ts * 1.98, right: x + ts * 1.98, top: fy - ts * 1.57, bottom: fy + ts * 2.05 } : popSelf(); assert(!hits(b, r), who + ' lies on you or your arrow'); assert(b.bottom <= popSelf().top, who + ' stands at your feet'); assert(!hud.some(h => hits(h._box, b)), who + ' lies on a button'); assert(b.left >= 0 && b.right <= W && b.top >= 0 && b.bottom <= H, who + ' is off the screen'); stgEnd();
  }
  assert(shown > 15 && Object.keys(shot).length === 5, 'place names still show on every screen: ' + shown + ' ' + Object.keys(shot)); way = true; }
// 📝 news from the game while a job is on, no room beside the arrow (384x656): it waits and lets a friend's question go first; it shows when the job is over
{ const box = (n, soft) => ({ n, dataset: {}, style: { visibility: '' }, classList: cls(soft && 'soft') }), news = box('news', 1), ask = box('ask');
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
// 📱 small phones (user-set 23 Dec: never on the buttons), the buttons as measured there: every card finds an empty place in one of its shapes, the biggest that fits
const SMALL = {
  '320x568': [[238, 241, 272, 275], [12, 25, 175, 143], [239, 25, 315, 181], [230, 189, 314, 229], [8, 149, 77, 171], [7, 175, 59, 227], [22, 434, 122, 534], [244, 485, 312, 553], [190, 502, 236, 548], [208, 446, 247, 485], [258, 392, 297, 431], [258, 437, 297, 476]],
  '360x560': [[278, 268, 312, 302], [13, 28, 229, 144], [271, 28, 354, 208], [270, 216, 354, 256], [8, 150, 84, 174], [6, 180, 65, 239], [22, 418, 130, 526], [276, 469, 351, 543], [216, 487, 267, 538], [237, 426, 279, 469], [292, 367, 335, 409], [292, 416, 335, 458]],
  '568x320': [[397, 82, 431, 116], [12, 5, 210, 104], [444, 5, 563, 213], [347, 32, 385, 70], [389, 28, 435, 74], [8, 106, 77, 128], [7, 134, 59, 186], [22, 186, 122, 286], [499, 241, 563, 305], [449, 257, 492, 301], [358, 253, 394, 289], [316, 253, 352, 289], [400, 253, 436, 289]],
  '640x280': [[462, 82, 496, 116], [12, 5, 210, 104], [509, 5, 635, 219], [404, 28, 450, 74], [454, 28, 500, 74], [154, 193, 223, 215], [153, 221, 205, 273], [22, 146, 122, 246], [571, 201, 635, 265], [521, 217, 564, 261], [430, 213, 466, 249], [388, 213, 424, 249], [472, 213, 508, 249]] };
const CARDS = { fish: [[227, 192], { low: [250, 98], flat: [300, 66] }], thanks: [[270, 112], { low: [186, 54] }], stars: [[236, 172], { low: [236, 136], flat: [228, 74] }], step: [[226, 94], { low: [214, 48] }], sign: [[280, 74], { low: [220, 44] }] };
const place = (s, cy) => { const [W, H] = s.split('x').map(Number), ts = H < 480 ? 34 : 38; Object.assign(c, { innerWidth: W, innerHeight: H, TS: ts, camera: () => ({ x: at.x * ts - W / 2, y: at.y * ts - H * cy }) }); hud = SMALL[s].map(btn); hud[1].matches = q => q.split(',').includes('#card'); };
let extra = null; c.document.querySelectorAll = q => q.includes('#card,#topRight') ? q.includes('.catchPop') && extra ? [...hud, ...extra(q)] : hud : extra ? extra(q) : [];
for (const s of Object.keys(SMALL)) { place(s, s.startsWith('3') ? .48 : .5);
  for (const [n, [[w, h], fits]] of Object.entries(CARDS)) { const e = card(n, w, h, fits); stage(e, 3000, { shapes: ['', ...Object.keys(fits)] }); const b = e._box, who = `${s} ${n} (${e.dataset.fit || 'full'})`; clear(b, who); assert(!hud.some(u => hits(u._box, b) && !(s === '640x280' && u.matches('#card'))), who + ' lies on a button'); stgEnd(); }   // (280 px high: the fish may stand over your own bars)
}
// nothing empty at all: a warning may stand over your own bars, never on the money or a button; a place name is not shown; town news waits for the other pop-ups, or is left out
{ place('360x560', .48); hud.push(btn([0, 286, 360, 416], 0)); extra = q => /#notices|\.kBan/.test(q) ? [btn([84, 146, 268, 206])] : [];   // under your feet: taken. Above your head: another card
  const w = card('warn', 172, 40), r = popPlace(w, 180, 300, { top: true }); assert.strictEqual(r.q, 2); assert(r.wait, 'there is room once the other card is gone'); assert(!hud.some(u => !u.matches('#card') && hits(u._box, w._box)), 'a warning lies on a button');
  const name = card('kBan place', 124, 40); stage(name, 2200, { brief: true, top: true, high: true }); assert(!name.isConnected && !STG.q.length, 'a place name without room is not shown');
  const news = card('gcNews', 300, 60, { thin: [172, 40] }); stage(news, 7000, { low: true, shapes: ['', 'thin'] }); assert(!news.isConnected && STG.q.length === 1, 'town news waits'); extra = null; stgTick(); assert(news.isConnected && news.dataset.fit === 'thin', 'it comes when the other card is gone'); stgEnd();
  hud.push(btn([0, 0, 360, 280])); stage(news, 7000, { low: true, shapes: ['', 'thin'] }); assert(!news.isConnected && !STG.q.length, 'never an empty place: the town news is left out'); }
// a button moves under a card that is up (a quest line came or went): the card steps aside
{ place('360x560', .48); const e = card('thanks', 186, 54); stage(e, 3000); const b0 = e._box; hud.push(btn([b0.left + 20, b0.top + 10, b0.right - 20, b0.bottom - 10])); stgTick(); assert(e.isConnected && !hits(e._box, hud.at(-1)._box) && !hud.some(u => hits(u._box, e._box)), 'the card stays on the moved button'); stgEnd(); }
// 📤 the share chip waits, unseen, while there is no empty place; the call chip never waits
{ place('360x560', .48); const vis = function () { const b = this._box || { left: 230, right: 350, top: 300, bottom: 344 }; return { ...b, width: 120, height: 44 }; }, share = Object.assign(card('shareChip', 120, 44), { classList: cls('shareChip'), getBoundingClientRect: vis }), call = Object.assign(card('call', 150, 34, { s: [142, 48] }), { getBoundingClientRect: vis }), $0 = c.$;
  c.$ = s => s === '#shareChip' ? share : s === '#callChip' ? call : $0(s); chipSync(1); assert(!share.classList.contains('noRoom') && !hud.some(u => hits(u._box, share._box)), 'the share chip has a place');
  const full = btn([0, 146, 360, 420]); hud.push(full); chipSync(0); chipSync(1); assert(share.classList.contains('noRoom'), 'no place: the share chip waits'); assert(!call.classList.contains('noRoom'), 'a call always shows');
  hud.pop(); chipSync(1); assert(!share.classList.contains('noRoom'), 'and comes back'); c.$ = $0; }
// 🪧 nothing jumps while you read it: a notice stays where it is while its place is empty, when you walk on, when another one comes (it goes above) and when that one leaves; it moves when a card needs its place
{ Object.assign(c, { innerWidth: 390, innerHeight: 844, TS: 41, camera: () => ({ x: view.x * 41 - 195, y: view.y * 41 - 422 }) }); hud = hudAt(390, 844); at.x = 40; at.y = 60; let h = 34; const n = card('notices', 200, 34); Object.defineProperty(n, 'offsetHeight', { get: () => h });
  const put = stay => popPlace(n, 195, k => popSelf().bottom + 12 + k / 2, { top: true, way: true, stay }), y0 = (put(), n._box.top); at.x = 41.5; at.y = 58; put(y0); assert.strictEqual(n._box.top, y0, 'you walked on: it stays');
  h = 72; put(y0 - 38); assert.strictEqual(n._box.top, y0 - 38, 'a second one comes above it'); h = 34; put(y0); assert.strictEqual(n._box.top, y0, 'and leaves');
  hud.push(btn([150, y0 + 10, 240, y0 + 60])); put(y0); assert(!hud.some(u => hits(u._box, n._box)), 'something stands there now: it moves'); at.x = 40; at.y = 60; }
// a card goes beside the notice you are reading; only without another place the notice makes way
{ const note = btn([110, 480, 280, 514]); note.matches = q => q.includes('#notices'); extra = q => q.includes('#notices') ? [note] : [];
  const try1 = (size, box) => { place(size, .48); Object.assign(note._box, { left: box[0], top: box[1], right: box[2], bottom: box[3] }); const e = card('thanks', 270, 112, { low: [186, 54] }); stage(e, 3000, { shapes: ['', 'low'] }); const b = e._box; stgEnd(); clear(b, 'the card'); return hits(b, note._box); };
  assert(!try1('360x560', [90, 300, 262, 340]), 'there is room beside the notice'); assert(try1('360x560', [6, 146, 354, 416]), 'no other place: the notice makes way'); extra = null; }
// 🏆 the fishing contest's chip (on for 15 minutes) takes a short form on a small phone and waits, unseen, while others need the place
{ place('568x320', .5); const fc = Object.assign(card('fcChip', 270, 34, { s: [150, 28], t: [90, 28] }), { getBoundingClientRect() { const b = this._box || { left: 149, right: 419, top: -14, bottom: 20 }; return { ...b, width: b.right - b.left, height: b.bottom - b.top }; } }), $0 = c.$; c.$ = s => s === '#fcChip' ? fc : $0(s);
  chipSync(1); assert(!fc.classList.contains('noRoom') && !hud.some(u => hits(u._box, fc._box)), 'the contest chip lies on a button'); hud.push(btn([0, 0, 568, 320])); chipSync(1); assert(fc.classList.contains('noRoom')); hud.pop(); chipSync(1); assert(!fc.classList.contains('noRoom')); c.$ = $0; }
// 📣 bars that stay on for a while (the rift lay on ✉️ 💎 👁️ and on you): off every button in short words on a phone; a question takes their place and they come back
{ const { barSync, POP_BARS } = c.T, $0 = c.$, css = require('./client_src.js').css();
  for (const s of Object.keys(SMALL)) for (const [sel, , strip] of POP_BARS) { if (strip && s.startsWith('3')) continue; place(s, s.startsWith('3') ? .48 : .5);
    const bar = Object.assign(card(sel, 404, 91, { s: [208, 50], t: [124, 76] }), { classList: cls() }); c.$ = q => q === sel ? bar : $0(q);
    assert(barSync(1), s + sel); clear(bar._box, s + ' ' + sel); assert(bar.dataset.fit && bar.dataset.put === '' && !hud.some(u => hits(u._box, bar._box) && !(s === '640x280' && u.matches('#card'))), `${s} ${sel} lies on a button`); assert(!barSync(1) && !barSync(), 'and stays there');
    const ask = btn([0, 0, c.innerWidth, c.innerHeight]); extra = q => q.includes('.catchPop') ? [ask] : []; barSync(); assert(bar.classList.contains('noRoom'), `${s} ${sel}: no room, it waits unseen`); extra = null; barSync(); assert(!bar.classList.contains('noRoom'), 'and comes back'); c.$ = $0; }
  assert(css.includes('#znBar.warn:not([data-put])'), 'the zombie countdown too'); assert(/:not\(\[data-put\]\)/.test(css) && /noRoom\)[^{]*\{visibility:hidden\}/.test(css), 'unseen until it has a place'); }
console.log('ok   pop-ups: never on the player, the arrow that shows the way or a button; smaller shapes on small phones; what nobody asked for waits for room');
