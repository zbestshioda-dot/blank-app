'use strict';
// 🎬 pop-ups take turns and find an empty place (part of game.js: the server puts it back in place, see server/static.js)
// stage(el, ms)      big "well done" cards: one at a time, never over an open window / map / talk (they wait until it closes)
// popup() asks       one at a time too: your own question first, then the ones that wait (small "+2" on the card)
// freeSpot()         where a pop-up of that size fits without touching the HUD, your character or another pop-up
// small phones (user-set 23 Dec: never on the buttons): there is room for one thing at a time, so a pop-up first tries its smaller shapes (data-fit, style.css), then what matters less makes way or waits:
//   a question, a warning > a card about what you just did > a bar that stays on (a queue) > a notice > "you got" lines > the share chip > town news. How well it fits comes back from popPlace: { q, wait }
const POP_HUD = '#card,#topRight,#cSea,#topupBtn,#passBtn,#cbOpen,#chatBox,#mailFab,#fmGem,#phoneBtn,#eyeBtn,#navX,#docBack,#stick,#thumbs button,#rideBtn,#moreBtn,#fmBar,#fmRow,#obTrack,#obSkip,#townBtn,#godBtn,#flyBtn,#keyHint,#farmHud .fBed';
const POP_BAR = '#updBar,#jailBar,#hgWait,#hgCallB,#hqHud,#homeSocBar';   // bars that stay on for a while: barSync
const POP_MAIN = '#reqs>.req:first-child,.kBan,.starPop,.questPop,.nbStepCard,.catchPop,.gcNews,#fishCue,#ngPost,#fsTalk', POP_CARDS = POP_MAIN + ',.shareChip,.gf,#callChip,#dogChip,#misChip,#fcChip,' + POP_BAR;
const STG = { q: [], cur: null, until: 0, tick: 0 };
// centre of the w×h box nearest to (px,py) that touches none of the boxes; sideways costs a bit more than up / down so cards stay centred (side: how much). null = no room
function freeSpot(w, h, px, py, obs, W, H, m = 6, side = 1.5) {
  const xs = [px, m + w / 2, W - m - w / 2], ys = [py, m + h / 2, H - m - h / 2]; let best = null, bd = 1e9;
  for (const r of obs) { xs.push(r.left - m - w / 2, r.right + m + w / 2); ys.push(r.top - m - h / 2, r.bottom + m + h / 2); }
  for (const y of ys) {
    if (y - h / 2 < m - .5 || y + h / 2 > H - m + .5) continue;
    for (const x of xs) {
      if (x - w / 2 < m - .5 || x + w / 2 > W - m + .5) continue;
      const d = Math.abs(x - px) * side + Math.abs(y - py); if (d >= bd) continue;
      if (obs.some(r => x + w / 2 > r.left && x - w / 2 < r.right && y + h / 2 > r.top && y - h / 2 < r.bottom)) continue;
      bd = d; best = [x, y];
    }
  }
  return best;
}
// where you stand on the screen (once the view has slid back after a window closed)
function popSelf(way) {   // way: with the arrow round you (yellow, or the small blue one of a job) and its distance, while it shows
  const c = camera(), m = P.get(myId); if (!m) return null; const on = way && wayOn(), w = TS * (on ? 2 : .5), x = (m.rx + (m.ox || 0)) * TS - c.x, y = (m.ry + (m.oy || 0) - .35) * TS - c.y + (panel ? 0 : camLift); return { left: x - w, right: x + w, top: y - TS * 1.25, bottom: y + TS * (on ? 2.45 : .4) }; }   // (y = your middle, .35 above the feet: the arrow turns up to 1.57 round them, its sign ends at 2.05, the distance beside the blue one at 1.98)
// 📷 the camera hole, the clock line and the rounded sides of a phone (#hud keeps clear of them by its padding): nothing is put there (bug 24 Dec: on an iPhone the job chip sat right under the camera)
function popSafe(W, H) {
  const h = $('#hud'), s = h && getComputedStyle(h), v = k => parseFloat(s?.[k]) || 0, t = v('paddingTop'), l = v('paddingLeft'), r = v('paddingRight');
  return [t && { left: 0, right: W, top: 0, bottom: t }, l && { left: 0, right: l, top: 0, bottom: H }, r && { left: W - r, right: W, top: 0, bottom: H }].filter(Boolean);
}
const popBox = e => e.classList.contains('noRoom') ? null : e._box && e._auto !== 0 /* not dragged by the player */ && e.isConnected && !e.classList.contains('hidden') ? e._box : popVis(e);   // where it was put (its own size, not the size half-way through a pop-in animation)
const popVis = e => {
  const r = e.getBoundingClientRect(); if (r.width <= 3 || r.height <= 3 || getComputedStyle(e).visibility === 'hidden') return null;
  if (!GF.box || !e.classList.contains('gf')) return r; const left = GF.box.left + e.offsetLeft, top = GF.box.top + e.offsetTop; return { left, top, right: left + e.offsetWidth, bottom: top + e.offsetHeight };   // a "you got" line slides in: where it will stand
};
const popHit = (a, b) => !!(a && b && a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom);
const popUnder = (e, way) => { const b = e?.isConnected && !e.matches('.hidden,.noRoom') && e._box; return !!b && [popSelf(way), popVis($('#navX'))].some(r => popHit(r, b)); };   // you stand under it now, or your "stop the arrow" sign does (it floats over your head)
const popRects = (sel, skip, not) => [...document.querySelectorAll(sel)].filter(e => e !== skip && !skip?.contains(e) && !e.contains(skip) && !(not && e.matches(not))).map(popBox).filter(Boolean);
const POP_NOTE = ',#notices>.notice', POP_LATE = '.gf,.shareChip,#fcChip', POP_CHIP = '#callChip,#dogChip,#misChip,.shareChip,#fcChip', POP_ALL = '.gf,' + POP_CHIP + POP_NOTE + ',' + POP_BAR;   // what makes way for a chip of the moment · for a card or a question: another place, or it waits
const popShape = (el, k) => { if (k) el.dataset.fit = k; else delete el.dataset.fit; };
// put el (fixed) with its centre at the empty place nearest to (px,py); py may be h => y; top: el's own CSS anchors its top edge, not its centre
// shapes: tried in turn, the first with an empty place wins · way: clear of the arrow round you too, where there is room for that ('only': nowhere else) · over: an open window: keep off these buttons of it (the HUD is behind) · till: not lower than this
// push: these make way when there is no place beside them, in any shape · stay: its top edge now: it stays there while that place is still empty (nothing jumps while you read it)
// → q: 3 = an empty place (clear: off the arrow as well) · 2 = over your own bars or the open chat (never the money) · 1 = over small buttons · 0 = over anything but another pop-up. wait: there is one as soon as the other pop-ups are gone
function popPlace(el, px, py, { top = false, left = true, over = '', push = '', stay, side, way, till, shapes = [''] } = {}) {
  const z = el.currentCSSZoom || 1, W = innerWidth, H = till || innerHeight, sel = (over || POP_CARDS) + POP_NOTE, size = {}, was = el._box, now = el.dataset.fit || '', scr = innerWidth + 'x' + innerHeight;
  const fit = k => size[k] ||= (popShape(el, k), { k, w: el.offsetWidth * z, h: el.offsetHeight * z }); if (!fit(shapes[0]).w) return { q: 3, clear: true };
  const seen = (...a) => popRects(...a).filter(r => r.bottom > 0 && r.top < H), cam = popSafe(W, H), t0 = cam.find(r => r.right === W && !r.left)?.bottom || 0, cards = [...cam, ...seen(sel, el)], few = push ? [...cam, ...seen(sel, el, push)] : cards, hud = over ? [] : seen(POP_HUD, el), me1 = over ? [] : [popSelf()].filter(Boolean), arrow = way && me1.length && wayOn();
  const spot = ({ w, h }, ...o) => freeSpot(w, h, px, typeof py === 'function' ? py(h) : py, o.flat(), W, H, 6, side);
  const find = (q, clear, list, ...o) => { for (const k of list) { const at = spot(fit(k), ...o); if (at) return { ...fit(k), at, q, clear }; } return null; };
  const empty = (mine, clear) => find(3, clear, shapes, mine, cards, hud) || push && find(3, clear, shapes, mine, few, hud);
  const put = (k, v) => el.style.setProperty(k, v, 'important');
  if (stay !== undefined && was?.scr === scr && (el._clear || !arrow)) {   // (another place once the phone is turned)
    const { w, h } = fit(now), x = (was.left + was.right) / 2, no = [...(arrow ? [popSelf(true)] : me1), ...few, ...hud];
    for (const y of [stay, was.top]) { const b = { left: x - w / 2, right: x + w / 2, top: y, bottom: y + h, scr }; if (b.left < 4 || b.right > W - 4 || y < 4 || b.bottom > H - 4 || no.some(r => popHit(r, b))) continue; el._box = b; put('top', Math.round(y / z) + 'px'); return { q: 3, clear: true, wait: false }; }
  }
  let r = arrow ? empty([popSelf(true)], true) || way !== 'only' && empty(me1, false) : empty(me1, true), wait = false;
  if (!r) {   // nothing is empty: the smallest shape, over what hurts least
    const less = [...shapes].reverse(), s = fit(over ? shapes[0] : less[0]), y = typeof py === 'function' ? py(s.h) : py; wait = shapes.some(k => spot(fit(k), me1, hud));
    r = over ? { ...s, q: 0, at: [W / 2, H - s.h / 2 - 8] } : find(2, false, less, me1, few, popRects(POP_HUD + ',#meMoney', el, '#card,#chatBox')) || find(1, false, less, me1, few, popRects('#actBtn,#stick', el)) || find(0, false, less, few)
      || { ...s, q: 0, at: [W / 2, clamp(y, t0 + s.h / 2 + 4, Math.max(t0 + s.h / 2 + 4, H - s.h / 2 - 4))] };
  }
  popShape(el, r.k); const { at, w, h } = r;
  el._box = { left: at[0] - w / 2, right: at[0] + w / 2, top: at[1] - h / 2, bottom: at[1] + h / 2, scr }; el._clear = r.clear;
  put('left', Math.round((left ? at[0] : at[0] - w / 2) / z) + 'px'); put('top', Math.round((top ? at[1] - h / 2 : at[1]) / z) + 'px'); put('right', 'auto'); put('bottom', 'auto');
  return { q: r.q, clear: !!r.clear, wait };
}
const mapOpen = () => !$('#mapView')?.classList.contains('hidden');
const stgBlocked = () => !!(panel || dlgQ || msQ || mapOpen() || $('.hatchPop') || $('#dailyWrap:not(.hidden),#tut:not(.hidden),#mg:not(.hidden),#tradeWin:not(.hidden)'));
// now: feedback for what you just did (a fish): takes the stage at once. brief: only worth showing right away (a place name), else dropped
// high: the name of a place: as near the top edge as there is room, away from you
// low: town news: down where the asks are, well clear of you, instead of above your head. It waits while somebody asks you something or a fish is on, and steps aside when that starts
// mine: you asked for it yourself (the three signs): only somebody's question goes before it. first: not news, it may stand anywhere
// ok: still worth showing? Asked while it waits and while it stands (a goal done meanwhile takes its card away)
// shapes: smaller versions of the card for a small phone. fit(): called right before it is placed. What nobody asked for waits for an empty place; a place name or town news that never gets one is left out
const lowWait = c => !!($('#reqs').firstChild || !c.mine && fishingBusy());
function stage(el, ms, { now = false, brief = false, top = false, low = false, high = false, mine = false, first = false, shapes, fit, show, ok } = {}) {
  const it = { el, ms, brief, top, low, high, mine, first, shapes, fit, show, ok, key: el.className + el.textContent };
  if (STG.cur?.key === it.key || STG.q.some(q => q.key === it.key)) return;
  gainSay(el.textContent); if (now && STG.cur) stgPause(); else if (STG.cur?.brief) stgEnd();   // a place name gives way to anything
  if (brief && (STG.cur || STG.q.length || stgBlocked())) return;
  if (now) STG.q.unshift(it); else { STG.q.push(it); if (STG.q.length > 6) STG.q.shift(); }
  stgTick();
}
function stgEnd() { STG.cur?.el.remove(); STG.cur = null; document.body.classList.remove('ngTight'); }
function stgPause() { const c = STG.cur; stgEnd(); if (c && !c.brief && STG.until - performance.now() > c.ms * .4) STG.q.unshift(c); }   // barely seen: show it again later
function stgPut(c) {
  c.fit?.(c.el); const s = popSelf(), W = innerWidth, H = innerHeight, news = c.low && !c.first;
  const r = popPlace(c.el, W / 2, h => c.low ? H - (W > H ? 14 : 210) - h / 2 : c.high ? h / 2 + 8 : s ? Math.max(h / 2 + 30, s.top - h / 2 - 14) : H * .3, { top: c.top, push: c.brief || news ? '#fcChip' : POP_ALL, side: c.low ? .4 : c.high ? 3 : undefined, way: c.high ? 'only' : true, shapes: c.shapes });
  if (c.high && c.el._box?.bottom > (s ? s.top : H * .45)) r.q = 0;   // the name of a place: only above you and where nothing is, else not at all (user-set 23 Dec: never in the way; at 384x656 it stood at your feet, on the spot the arrow led to)
  return r;
}
// something new stands there, or a button moved: everything smaller finds its place again, what matters more first (the call / errand / job chips, the notices, the "you got" lines, the share chip)
function popMoved() { if (STG.mv) return; STG.mv = 1; try { barSync(); chipSync(0); noticeRoom(); gainLook(); chipSync(1); } finally { STG.mv = 0; } }
function stgTick() {
  const t = performance.now(), stop = stgBlocked() || STG.bl;   // (bl: a window was open a moment ago: let the buttons come back and the view slide to you first)
  if (STG.cur && (stop || STG.cur.low && lowWait(STG.cur))) stgPause();
  if (STG.cur && (t >= STG.until || STG.cur.ok && !STG.cur.ok())) stgEnd(); if (STG.q.some(c => c.ok && !c.ok())) STG.q = STG.q.filter(c => !c.ok || c.ok());
  if (STG.cur) {   // you walked under it (at the edge of a map the view stands still and you move), or a button moved there (a quest line came or went)
    const c = STG.cur, b = c.el._box; if (popHit(popSelf(c.high), b) || c.q === 3 && popRects(POP_HUD, c.el).some(r => popHit(r, b))) { c.q = stgPut(c).q; if (c.high && c.q < 3) stgEnd(); popMoved(); } return;
  }
  for (const c of stop ? [] : [...STG.q]) {
    if (c.low && lowWait(c)) continue;
    STG.cur = c; document.body.appendChild(c.el); bindSpr(c.el); const { q, wait } = stgPut(c);
    if (q < 3 && (c.brief || c.low && !c.mine && (wait || !c.first))) { stgEnd(); if (c.brief || !wait) STG.q.splice(STG.q.indexOf(c), 1); continue; }
    STG.q.splice(STG.q.indexOf(c), 1); c.q = q; STG.until = t + c.ms; c.show?.(c.el); popMoved(); setTimeout(stgTick, c.ms + 20); return;
  }
}
const reqWay = () => (wayOn() ? 1 : 0) + (me?.mis ? 2 : 0);   // you are being shown the way · a job is on
// 🙋 asks: only the first card of the box shows. They follow you onto an open window / map (they were hidden behind it)
function reqSync() {
  const a = $('#reqs'), b = $('#reqTop'), over = !!panel || mapOpen(), to = over ? b : a, from = over ? a : b;
  const mv = [...from.children].filter(e => !e.classList.contains('soft')); if (mv.length) { to.append(...mv); return; }   // (the observer calls again)
  const n = to.children.length; for (const e of to.children) { if (e === to.firstChild && n > 1) e.dataset.more = n - 1; else delete e.dataset.more; }
  if (n && !over) {
    if (STG.cur?.low) stgPause(); const W = innerWidth, H = innerHeight, q = a.firstChild, { clear } = popPlace(a, W / 2, h => H - (W > H ? 14 : 210) - h / 2, { top: true, push: POP_ALL, way: true, stay: a._q === q ? a._box?.top : undefined, shapes: W > H ? ['', 'w', 's'] : ['', 's'] }); a._q = q;
    a._way = reqWay(); const wait = !clear && !!me?.mis && q.classList.contains('soft'); q.style.visibility = wait ? 'hidden' : ''; if (wait && a.querySelector('.req:not(.soft)')) { a.append(q); return; }   // news from the game waits until the job is done when there is only room on its arrow; people who ask go first
    popMoved();
  } else popMoved();
  if (n && over) popPlace(b, innerWidth / 2, innerHeight * (mapOpen() ? .95 : .56), { over: '#panelX,#mapX,.mapQ,#mapIn,#mapOut,#mapCats', shapes: ['', 's'] });
}
for (const id of ['reqs', 'reqTop']) new MutationObserver(reqSync).observe(document.getElementById(id), { childList: true });
// 🏷️ small chips: stay where they are unless something sits there or their words got longer (you too: put while you stood in a room, it lay on your arrow once you walked out: bug 23 Dec)
// side 0: call, errand, job: the notices make way for them; with no empty place they stand over your own bars for a moment · side 1: share, gift card, fishing contest (on for 15 minutes: makes way for all others): keep off the notices and wait (noRoom) when there is no empty place
function chipSync(side) {
  for (const [sel, key] of [['#misChip', 'lt_mis'], ['#dogChip'], ['#callChip'], ['#shareChip'], ['#cardChip'], ['#fcChip', 'lt_fcchip']]) {
    const e = $(sel), fc = sel === '#fcChip'; if (!e || e.classList.contains('hidden') || (fc || e.classList.contains('shareChip')) !== !!side) continue;
    try { if (key && localStorage.getItem(key)) continue; } catch { }   // you dragged it there yourself
    const hid = e.classList.contains('noRoom'); e.classList.remove('noRoom'); const r = popVis(e); if (!r) { if (hid) e.classList.add('noRoom'); continue; }
    const me1 = popSelf(true), b = e._box, hit = b && Math.abs(r.width - b.right + b.left) + Math.abs(r.height - b.bottom + b.top) > 6 || [...(me1 ? [me1] : []), ...popSafe(innerWidth, innerHeight), ...popRects(POP_CARDS + (side ? ',#notices>.notice,' : ',') + POP_HUD, e)].some(q => q.left < r.right - 2 && q.right > r.left + 2 && q.top < r.bottom - 2 && q.bottom > r.top + 2);
    if (hit || hid || !e._put) {
      e._put = e._auto = 1; const { q } = popPlace(e, side && !fc ? innerWidth - r.width / 2 - 10 : innerWidth / 2, h => fc ? innerHeight - 317 : side ? innerHeight * .56 : h / 2 + 30, { top: true, left: !side || fc, way: true, push: fc ? '' : side ? '#fcChip' : POP_LATE + POP_NOTE, shapes: e.classList.contains('ck') ? [''] : fc ? ['', 's', 't'] : ['', 's'] });   // no empty place clear of the arrow on a small phone: a narrower chip, else at least clear of you
      if (side) e.classList.toggle('noRoom', q < 3);
    }
  }
}
// 📣 bars that stay on for a while (a queue, jail, "new version"…): off every button and off you. Notices, lines and chips keep off them; a card or a question may take their place: they find another, or are gone for that moment
// [bar, where it likes to be: px from the top edge, or − from the bottom, 1 = at the very top (user-set 10 Dec): there with fewer words on a phone held sideways, elsewhere style.css puts it]. Phones get the short words: .bL .bS .bN .bT in style.css
const POP_BARS = [['#updBar', 30], ['#jailBar', 30], ['#hgWait', -124], ['#hgCallB', -124], ['#hqHud', -110], ['#homeSocBar', -84]];
function barSync(quick) {   // quick: only the ones that just came or changed size
  let moved = false; const W = innerWidth, H = innerHeight, phone = Math.min(W, H) < 480;
  for (const [sel, y, strip] of POP_BARS) {
    const e = $(sel); if (!e?.offsetWidth) continue;
    if (strip && !(phone && W > H)) { if (e._put) { e._put = e._box = null; popShape(e); for (const k of ['left', 'top', 'right', 'bottom']) e.style.removeProperty(k); moved = true; } continue; }
    const b = e._box, z = e.currentCSSZoom || 1, key = sel + W + 'x' + H, hid = e.classList.contains('noRoom'), same = b && e._put === key && Math.abs(e.offsetWidth * z - b.right + b.left) + Math.abs(e.offsetHeight * z - b.bottom + b.top) < 6;
    if (same && (quick || !hid && ![popSelf(e._clear), ...popRects(POP_MAIN + ',' + POP_HUD, e)].some(r => popHit(r, b)))) continue;
    const at = h => y < 0 ? H + y - h / 2 : y + h / 2, o = { top: true, way: true, push: '.gf,' + POP_CHIP + POP_NOTE, stay: same ? b.top : undefined, shapes: phone ? ['s', 't'] : ['', 's', 't'] };
    let r = strip && popPlace(e, W / 2, at, { ...o, till: 84 }); if (!(r?.q === 3)) r = popPlace(e, W / 2, at, o);
    e.classList.toggle('noRoom', r.q < 3 && r.wait); e._put = key; e._auto = 1; e.dataset.put = ''; moved = true;
  }
  return moved;
}
addEventListener('uifit', () => { for (const e of document.querySelectorAll(POP_CHIP)) e._put = 0; if ($('#reqs')?.firstChild) reqSync(); });
// a window opens or closes: the notices go to their other place in the same moment (they stood on the buttons until the next look), and once more when it has slid in
new MutationObserver(() => { const st = document.body.className.replace(/[^ ]*tk[^ ]*/g, ''); if (STG.st !== st) { STG.st = st; if (me && $('#notices').firstChild) { popMoved(); clearTimeout(STG.slid); STG.slid = setTimeout(popMoved, 380); } } }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
setInterval(() => {
  if (!me) return; stgTick(); if (($('#reqs>.req:not(.soft)') && (panel || mapOpen())) || ($('#reqTop').firstChild && !panel && !mapOpen())) reqSync();
  const bl = stgBlocked(), a = $('#reqs'), n = $('#notices'); if (!bl && a.firstChild && (STG.bl || a._way !== reqWay())) reqSync();   // a window closed, the arrow came or went: the card finds its place again
  if (STG.bl && !bl || ++STG.tick % 4 === 0 && (!bl || n.firstChild) || barSync(1)) popMoved(); STG.bl = bl;   // at once when a window closes; over a window: its page may have changed
  if (!bl && (n.firstChild && popUnder(n, n._clear) || [...document.querySelectorAll(POP_CHIP + ',' + POP_BAR)].some(e => e._auto && popUnder(e, e._clear)))) popMoved();   // you walked under a notice (in a room the view stands still and you move): it steps aside too (bug 23 Dec: "a new job…" lay on the arrow all the way to the door)
}, 300);
