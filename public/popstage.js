'use strict';
// 🎬 pop-ups take turns and find an empty place (part of game.js: the server puts it back in place, see server/static.js)
// stage(el, ms)      big "well done" cards: one at a time, never over an open window / map / talk (they wait until it closes)
// popup() asks       one at a time too: your own question first, then the ones that wait (small "+2" on the card)
// freeSpot()         where a pop-up of that size fits without touching the HUD, your character or another pop-up
const POP_HUD = '#card,#topRight,#topupBtn,#passBtn,#cbOpen,#chatBox,#mailFab,#fmGem,#phoneBtn,#eyeBtn,#navX,#docBack,#stick,#thumbs button,#rideBtn,#moreBtn,#fmBar,#fmRow,#obTrack,#obSkip,#znBar,#jailBar,#updBar,#fcChip,#townBtn,#godBtn,#flyBtn,#keyHint,#farmHud .fBed';
const POP_CARDS = '#reqs>.req:first-child,.kBan,.starPop,.questPop,.nbStepCard,.catchPop,.gcNews,.shareChip,.gf,#callChip,#dogChip,#misChip,#fishCue,#ngPost';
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
const popBox = e => e._box && e.isConnected && !e.classList.contains('hidden') ? e._box : popVis(e);   // where it was put (its own size, not the size half-way through a pop-in animation)
const popVis = e => { const r = e.getBoundingClientRect(); return r.width > 3 && r.height > 3 && getComputedStyle(e).visibility !== 'hidden' ? r : null; };
const popHit = (a, b) => !!(a && b && a.right > b.left && a.left < b.right && a.bottom > b.top && a.top < b.bottom);
const popRects = (sel, skip) => [...document.querySelectorAll(sel)].filter(e => e !== skip && !skip?.contains(e) && !e.contains(skip)).map(popBox).filter(Boolean);
// put el (fixed) with its centre at the free place nearest to (px,py); top: el's own CSS anchors its top edge, not its centre. Says false when no place was really empty
const POP_CHIPS = ',.shareChip,.gf,#callChip,#dogChip,#misChip';   // small ones: they make way for a question (chipSync moves them)
function popPlace(el, px, py, { top = false, left = true, over = '', first = false, side, way } = {}) {   // over: an open window: keep off these buttons of it (the HUD is behind)
  const z = el.currentCSSZoom || 1, w = el.offsetWidth * z, h = el.offsetHeight * z; if (!w) return true;
  const self = popSelf(way), me1 = self ? [self] : [], W = innerWidth, H = innerHeight, safe = popSafe(W, H), t0 = safe.find(r => r.right === W && !r.left)?.bottom || 0;
  const cards = [...safe, ...(over ? popRects(over + ',#notices>.notice', el) : popRects(first ? POP_CARDS.replace(POP_CHIPS, '') : POP_CARDS, el))];
  const free = freeSpot(w, h, px, py, over ? cards : [...me1, ...cards, ...popRects(POP_HUD, el)], W, H, 6, side);
  const at = free || (over ? [W / 2, H - h / 2 - 8] : null)
    || freeSpot(w, h, px, py, [...me1, ...cards, ...popRects('#actBtn,#stick', el)], W, H, 6, side) || freeSpot(w, h, px, py, cards, W, H, 6, side) || [W / 2, clamp(py, t0 + h / 2 + 4, Math.max(t0 + h / 2 + 4, H - h / 2 - 4))];
  el._box = { left: at[0] - w / 2, right: at[0] + w / 2, top: at[1] - h / 2, bottom: at[1] + h / 2 };
  const put = (k, v) => el.style.setProperty(k, v, 'important');
  put('left', Math.round((left ? at[0] : at[0] - w / 2) / z) + 'px'); put('top', Math.round((top ? at[1] - h / 2 : at[1]) / z) + 'px'); put('right', 'auto'); put('bottom', 'auto'); return !!free;
}
const mapOpen = () => !$('#mapView')?.classList.contains('hidden');
const stgBlocked = () => !!(panel || dlgQ || msQ || mapOpen() || $('.hatchPop') || $('#dailyWrap:not(.hidden),#tut:not(.hidden),#mg:not(.hidden),#tradeWin:not(.hidden)'));
// now: feedback for what you just did (a fish): takes the stage at once. brief: only worth showing right away (a place name), else dropped
// high: the name of a place: as near the top edge as there is room, away from you
// low: town news: down where the asks are, well clear of you, instead of above your head. It waits while somebody asks you something or a fish is on, and steps aside when that starts
// mine: you asked for it yourself (the three signs): only somebody's question goes before it. first: the small chips and money lines make way for it
const lowWait = c => !!($('#reqs').firstChild || !c.mine && fishingBusy());
function stage(el, ms, { now = false, brief = false, top = false, low = false, high = false, mine = false, first = false, show } = {}) {
  const it = { el, ms, brief, top, low, high, mine, first, show, key: el.className + el.textContent };
  if (STG.cur?.key === it.key || STG.q.some(q => q.key === it.key)) return;
  gainSay(el.textContent); if (now && STG.cur) stgPause(); else if (STG.cur?.brief) stgEnd();   // a place name gives way to anything
  if (brief && (STG.cur || STG.q.length || stgBlocked())) return;
  if (now) STG.q.unshift(it); else { STG.q.push(it); if (STG.q.length > 6) STG.q.shift(); }
  stgTick();
}
function stgEnd() { STG.cur?.el.remove(); STG.cur = null; }
function stgPause() { const c = STG.cur; stgEnd(); if (c && !c.brief && STG.until - performance.now() > c.ms * .4) STG.q.unshift(c); }   // barely seen: show it again later
function stgPut(c) {
  const s = popSelf(), h = c.el.offsetHeight * (c.el.currentCSSZoom || 1), W = innerWidth, H = innerHeight;
  const at = way => popPlace(c.el, W / 2, c.low ? H - (W > H ? 14 : 210) - h / 2 : c.high ? h / 2 + 8 : s ? Math.max(h / 2 + 30, s.top - h / 2 - 14) : H * .3, { top: c.top, first: c.first, side: c.low ? .4 : c.high ? 3 : undefined, way }), free = at(true) || !c.high && at();   // clear of the arrow round you, where there is room for that
  if (c.high && !(free && c.el._box.bottom <= (s ? s.top : H * .45))) return stgEnd();   // the name of a place: only above you and where nothing is, else not at all (user-set 23 Dec: never in the way; at 384x656 it stood at your feet, on the spot the arrow led to)
  if (!free && c.el._slim) { c.el._slim(); c.el._slim = null; bindSpr(c.el); stgPut(c); }   // no empty place on a small phone: the card has a shorter form
}
function stgTick() {
  const t = performance.now(), stop = stgBlocked() || STG.bl;   // (bl: a window was open a moment ago: let the buttons come back and the view slide to you first)
  if (STG.cur && (stop || STG.cur.low && lowWait(STG.cur))) stgPause();
  if (STG.cur && t >= STG.until) stgEnd();
  const i = STG.cur || stop ? -1 : STG.q.findIndex(c => !c.low || !lowWait(c));
  if (i >= 0) {
    const c = STG.cur = STG.q.splice(i, 1)[0]; STG.until = t + c.ms; document.body.appendChild(c.el); bindSpr(c.el); stgPut(c);
    c.show?.(c.el); if (c.first) chipSync(); placeNotices(); setTimeout(stgTick, c.ms + 20);
  } else if (STG.cur) { if (popHit(popSelf(STG.cur.high), STG.cur.el._box)) { stgPut(STG.cur); placeNotices(); } }   // you walked under it (at the edge of a map the view stands still and you move)
}
const reqWay = () => (wayOn() ? 1 : 0) + (me?.mis ? 2 : 0);   // you are being shown the way · a job is on
// 🙋 asks: only the first card of the box shows. They follow you onto an open window / map (they were hidden behind it)
function reqSync() {
  const a = $('#reqs'), b = $('#reqTop'), over = !!panel || mapOpen(), to = over ? b : a, from = over ? a : b;
  const mv = [...from.children].filter(e => !e.classList.contains('soft')); if (mv.length) { to.append(...mv); return; }   // (the observer calls again)
  const n = to.children.length; for (const e of to.children) { if (e === to.firstChild && n > 1) e.dataset.more = n - 1; else delete e.dataset.more; }
  if (n && !over) { if (STG.cur?.low) stgPause(); const W = innerWidth, H = innerHeight, h = a.offsetHeight, at = way => popPlace(a, W / 2, W > H ? H - 14 - h / 2 : H - 210 - h / 2, { top: true, first: true, way }), q = a.firstChild, clear = at(true); if (!clear) at();
    a._way = reqWay(); const wait = !clear && !!me?.mis && q.classList.contains('soft'); q.style.visibility = wait ? 'hidden' : ''; if (wait && a.querySelector('.req:not(.soft)')) { a.append(q); return; }   // news from the game waits until the job is done when there is only room on its arrow; people who ask go first
    chipSync(); }
  placeNotices(); if (n && over) popPlace(b, innerWidth / 2, innerHeight * (mapOpen() ? .95 : .56), { over: '#panelX,#mapX,.mapQ,#mapIn,#mapOut,#mapCats' });
}
for (const id of ['reqs', 'reqTop']) new MutationObserver(reqSync).observe(document.getElementById(id), { childList: true });
// 🏷️ small chips (call, errand, mission, share, gift card): stay where they are unless something sits there
function chipSync() {
  for (const [sel, key] of [['#misChip', 'lt_mis'], ['#dogChip'], ['#callChip'], ['#shareChip'], ['#cardChip']]) {
    const e = $(sel); if (!e || e.classList.contains('hidden')) continue;
    try { if (key && localStorage.getItem(key)) continue; } catch { }   // you dragged it there yourself
    const r = popVis(e); if (!r) continue;
    const me1 = popSelf(true), hit = [...(me1 ? [me1] : []), ...popSafe(innerWidth, innerHeight), ...popRects(POP_CARDS + ',' + POP_HUD, e)].some(q => q.left < r.right - 2 && q.right > r.left + 2 && q.top < r.bottom - 2 && q.bottom > r.top + 2);   // (you too: put while you stood in a room, it lay on your arrow once you walked out: bug 23 Dec)
    if (hit || !e._put) {
      e._put = e._auto = 1; const side = e.classList.contains('shareChip'), at = (way, w = '') => { if (sel === '#misChip') e.style.setProperty('max-width', w, 'important'); return popPlace(e, side ? innerWidth - r.width / 2 - 10 : innerWidth / 2, side ? innerHeight * .56 : r.height / 2 + 30, { top: true, left: !side, way }); };
      at(true) || sel === '#misChip' && !e.classList.contains('ck') && at(true, '150px') || at(); placeNotices();   // no empty place clear of the arrow on a small phone: a narrower chip, else at least clear of you
    }
  }
}
addEventListener('uifit', () => { for (const e of document.querySelectorAll('#callChip,#dogChip,#misChip,.shareChip')) e._put = 0; if ($('#reqs')?.firstChild) reqSync(); });
setInterval(() => {
  if (!me) return; stgTick(); const st = document.body.className.replace(/[^ ]*tk[^ ]*/g, ''); if (STG.st !== st) { STG.st = st; if ($('#notices').firstChild) placeNotices(); } if (($('#reqs>.req:not(.soft)') && (panel || mapOpen())) || ($('#reqTop').firstChild && !panel && !mapOpen())) reqSync();
  const bl = stgBlocked(), a = $('#reqs'); if (!bl && a.firstChild && (STG.bl || a._way !== reqWay())) reqSync();   // a window closed, the arrow came or went: the card finds its place again
  if (!bl && (STG.bl || ++STG.tick % 4 === 0)) chipSync(); STG.bl = bl;   // at once when a window closes
  if (!bl && $('#notices').firstChild && popHit(popSelf(true), $('#notices')._box)) placeNotices();   // you walked under a notice (in a room the view stands still and you move): it steps aside too (bug 23 Dec: "a new job…" lay on the arrow all the way to the door)
}, 300);
