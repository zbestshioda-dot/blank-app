'use strict';
// 🎮 input (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ input
const keys = {};
let joy = null;
// 🕹️ the stick floats: touch anywhere, drag, and it follows the finger (default since 25 Dec, user; whoever chose for themselves keeps their choice).
// ⚙️ → อยู่กับที่ = it stays at the bottom-left and only a touch on it moves you. JOYHINT = a newcomer sees it there until the first step
let JOYHINT = false, JOYFIX = false; try { const v = localStorage.getItem('lt_joyfix'); if (v !== null) JOYFIX = v === '1'; } catch { }
// 📐 the stick's size follows the screen (--ui-joy in style.css): the drag reach and the touch circle follow its real size (120 px = 50 reach, as before)
const joySize = () => { const st = $('#stick'); return (st && parseFloat(getComputedStyle(st).width)) || 120; };
const joyR = () => joySize() * .42;
function joyHome() { const st = $('#stick'); if (!st) return null; const r = st.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }
function joyFixShow() { const st = $('#stick'); if (!st) return; const on = (JOYFIX || JOYHINT) && TOUCH_UI && !!G; document.body.classList.toggle('joyfix', on); st.style.left = st.style.top = ''; st.style.display = on ? 'block' : 'none'; st.firstElementChild.style.transform = ''; }
// letter keys by their position, so WASD / E / space work with a Thai keyboard layout too
// some keyboards/IMEs send no e.code, only the Thai character: map the Thai Kedmanee keys back to their letters
const TH_KEY = { 'ไ': 'w', 'ฟ': 'a', 'ห': 's', 'ก': 'd', 'ำ': 'e', 'ิ': 'b', 'ร': 'i', 'ท': 'm', 'ๆ': 'q', '้': 'h', 'ย': 'p', 'พ': 'r', 'ด': 'f', 'แ': 'c', 'ะ': 't', '"': 'w', 'ฤ': 'a', 'ฆ': 's', 'ฏ': 'd', 'ฎ': 'e' };
const K = e => /^Key[A-Z]$/.test(e.code || '') ? e.code.slice(3).toLowerCase() : e.code === 'Space' ? ' ' : TH_KEY[e.key] || e.key || '';
addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable) { if (K(e) === 'Escape') e.target.blur(); return; }
  const catchDialog = $('.nbFishPop');
  if (catchDialog) {
    if (K(e) === 'Escape') catchDialog.remove();
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'].includes(e.key)) {
      const body = catchDialog.querySelector('.nbCatchBody');
      const step = e.key.startsWith('Page') ? body.clientHeight * .85 : 36;
      body.scrollTop += e.key.endsWith('Up') ? -step : step;
    }
    if (K(e) === 'Tab') {
      const buttons = [...catchDialog.querySelectorAll('button')];
      const index = buttons.indexOf(document.activeElement);
      buttons[(index + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
    }
    if (K(e) !== 'Enter' || !catchDialog.contains(e.target)) e.preventDefault();
    return;
  }
  if (msQ) return ssKey(e);   // 🎬 a story scene is open: keys go on / choose / skip, nothing walks or opens behind it
  { const g = $('#miniG'), k = /^(?:Digit|Numpad)([123])$/.exec(e.code || '')?.[1] || K(e); if (g?._key && (e.repeat && /^(e| |Enter|[123]|Escape)$/.test(k) || g._key(k))) return e.preventDefault(); }   // ⚡ a job's mini-game is open: its keys go there, the walking keys still walk
  keys[K(e).toLowerCase()] = true;
  if (!G) return;
  if (DT.on && !panel && /^(e|r| |Enter|Escape)$/.test(K(e))) { e.preventDefault(); if (e.repeat) return; const no = K(e) === 'Escape'; return placing ? K(e) === 'r' ? rotHeld() : $(no ? '#plX' : '#plOk')?.click() : no && endPick(); }   // 🛋️ decorating with a keyboard: space = put down, r = turn, Esc = back
  if (K(e) === 'e' || K(e) === ' ') { e.preventDefault(); if (FG) { if (!e.repeat) fightPress(); reelHold = true; return; } if (!e.repeat) onAction(); }
  if (K(e) === 'Enter' && !panel) { e.preventDefault(); openChatBox(); }
  if (K(e) === 'Escape' && panel?.sv) return FN.sv({});   // 🛍️ the closer look first, then the shop
  if (K(e) === 'Escape') { if (me?.cast && !panel) { FG = null; reelHold = false; doAct('water', 'lose', { why: 'cancel' }); } closePanel(); }   // 🎣 Esc: reel in and stop fishing
  if (K(e) === 'b' || K(e) === 'i') openPanel({ kind: 'bag' });
  if (K(e) === 'm') { if ($('#mapView').classList.contains('hidden')) { mapZoom = 1; openMap(); } else $('#mapX').click(); }
  if (K(e) === 'q') openPanel({ kind: 'quests' });
  if (K(e) === 'h' || K(e) === '?') openPanel({ kind: 'keys' });
  if (K(e) === 'v') $('#eyeBtn')?.click();   // 👁️ hide / show every button (photo mode)
  if (K(e) === 'p') openPanel({ kind: 'phone' });
  if (K(e) === 'r') $('#restBtn').click();
  if (K(e) === 'f') talk();
  if (K(e) === 'Shift' && !running) { shiftRun = true; setRun(true); }
  if (K(e) === 'c' || K(e) === 't' || K(e) === 'Enter' && panel) { e.preventDefault(); openChatBox(); }
});
addEventListener('keyup', e => { keys[K(e).toLowerCase()] = false; if (/^(e| |Enter)$/.test(K(e))) $('#miniG')?._key?.(K(e), 1); if (K(e) === 'e' || K(e) === ' ') reelHold = false; if (K(e) === 'Shift' && shiftRun) { shiftRun = false; setRun(false); } });
const keysUp = () => { for (const k in keys) keys[k] = false; };
addEventListener('blur', keysUp);
document.addEventListener('visibilitychange', keysUp);
document.addEventListener('focusin', e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) keysUp(); });
document.addEventListener('focusout', keysUp);

const cv = $('#cv'), mainCtx = cv.getContext('2d'); let ctx = mainCtx;   // ctx is swapped to an offscreen canvas while ground chunks are baked
// 🔤 bitmap text: every canvas text uses Kodchasan (the UI font), and on the town canvas each text is turned into a picture once
// and reused (same look on every phone, cheaper than drawing letters every frame). Emoji keep their own font.
const TXT = new Map(), TXT_SEEN = new Map();
(() => {
  const P = CanvasRenderingContext2D.prototype, fd = Object.getOwnPropertyDescriptor(P, 'font'), fm = new Map();
  Object.defineProperty(P, 'font', { configurable: true, get: fd.get, set(v) {
    let f = fm.get(v); if (f === undefined) { f = /sans-serif|monospace/.test(v) && !/Emoji|Kodchasan|Silkscreen/.test(v) ? String(v).replace(/(\d(?:\.\d+)?px\s+)/, "$1'Kodchasan',") : v; if (fm.size < 500) fm.set(v, f); }
    if (f === this._lfIn && fd.get.call(this) === this._lfOut) return;   // same font as now: skip the native setter (it re-parses the font every time, ~10% of a frame)
    fd.set.call(this, f); this._lfIn = f; this._lfOut = fd.get.call(this);
  } });
  try { Promise.all([document.fonts.load("500 16px 'Kodchasan'", 'กa'), document.fonts.load("600 16px 'Kodchasan'", 'กa')]).then(() => TXT.clear()); document.fonts.addEventListener('loadingdone', () => TXT.clear()); } catch { }
  const nFill = P.fillText, nStroke = P.strokeText, tmp = document.createElement('canvas').getContext('2d');
  const draw = (c, stroke, s, x, y, mw) => {
    const st = stroke ? c.strokeStyle : c.fillStyle;
    if (typeof st !== 'string' || s === '' || s == null || mw !== undefined) return false;
    const m = c.getTransform(), sc = Math.round(Math.hypot(m.a, m.b) * 20) / 20; if (!sc) return false;
    const k = `${stroke ? 's' + c.lineWidth + c.lineJoin : 'f'}|${c.font}|${st}|${c.textAlign}|${c.textBaseline}|${sc}|${s}`;
    let im = TXT.get(k);
    if (!im) {
      const n = (TXT_SEEN.get(k) || 0) + 1; if (n < 2) { if (TXT_SEEN.size > 3000) TXT_SEEN.clear(); TXT_SEEN.set(k, n); return false; }   // texts that change every frame stay live
      TXT_SEEN.delete(k);
      tmp.font = c.font; tmp.textAlign = c.textAlign; tmp.textBaseline = c.textBaseline; const t = tmp.measureText(s);
      const pad = 2 + (stroke ? c.lineWidth / 2 : 0), l = t.actualBoundingBoxLeft + pad, a = t.actualBoundingBoxAscent + pad;
      const w = l + t.actualBoundingBoxRight + pad, h = a + t.actualBoundingBoxDescent + pad; if (!(w > 0 && h > 0) || w * sc > 4096) return false;
      im = document.createElement('canvas'); im.width = Math.ceil(w * sc); im.height = Math.ceil(h * sc); im.l = l; im.a = a; im.w = w; im.h = h;
      const g = im.getContext('2d'); g.scale(sc, sc); g.font = c.font; g.textAlign = c.textAlign; g.textBaseline = c.textBaseline;
      if (stroke) { g.strokeStyle = st; g.lineWidth = c.lineWidth; g.lineJoin = c.lineJoin; nStroke.call(g, s, l, a); } else { g.fillStyle = st; nFill.call(g, s, l, a); }
      if (TXT.size > 800) TXT.delete(TXT.keys().next().value);
      TXT.set(k, im);
    }
    const sm = c.imageSmoothingEnabled; c.imageSmoothingEnabled = true; c.drawImage(im, x - im.l, y - im.a, im.w, im.h); c.imageSmoothingEnabled = sm;
    return true;
  };
  mainCtx.fillText = function (s, x, y, mw) { if (!draw(this, false, s, x, y, mw)) nFill.apply(this, arguments); };
  mainCtx.strokeText = function (s, x, y, mw) { if (!draw(this, true, s, x, y, mw)) nStroke.apply(this, arguments); };
})();
let TS = 40, VW = 0, VH = 0, DPR = 1;
// battery saver (on by default on phones): 30 frames a second, a lighter canvas, no cast shadows, a slower minimap. Phones ran hot at 60 fps.
let ECO = TOUCH_UI, ECO_SET = false; try { const v = localStorage.getItem('lt_eco'); if (v !== null) { ECO = v === '1'; ECO_SET = true; } else if (localStorage.getItem('lt_ecoauto')) ECO = true; } catch { }   // (ECO_SET: the player chose; lt_ecoauto: a slow computer, smooth.js)
let FPS_CAP = 0; try { FPS_CAP = +localStorage.getItem('lt_fps') || 0; } catch { }   // 🎞️ frame-rate lock: 0 auto, 30, 60
// the mouse wheel zooms the town in and out (computers); kept between visits
let zoomMul = 1; try { zoomMul = clamp(+localStorage.getItem('lt_zoom') || 1, .7, 1.6); } catch { }
// 📱 sharpness: phones draw at 2x too (1.5x was stretched ~2x by the browser: everything looked soft); a phone that
// can't keep ~22 fps at 2x drops to 1.5x by itself and remembers it
let DPR_LOW = false; try { DPR_LOW = localStorage.getItem('lt_dprlow2') === '1'; localStorage.removeItem('lt_dprlow'); } catch { }
// battery saver level 2 (only phones that are still slow after the 1.5x step): no light shafts, mist, fireflies, birds or
// lamp flicker. Shadows, the day/night sky and the night lights stay: they are cheap pictures now. Remembered per phone.
let FX_LOW = false; try { FX_LOW = localStorage.getItem('lt_fxlow') === '1'; } catch { }
if (TOUCH_UI && ((navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4)) FX_LOW = true;   // 📱 weak phone (≤4 GB / ≤4 cores): no mist, fog, fireflies, sparkles, petals from the start
let SMX = false; try { SMX = localStorage.getItem('lt_smx') === '1'; } catch { }   // 🍃 the button "ทำให้ลื่นที่สุด" (smooth.js): the whole screen at 1.5x
let dwN = 0, dwS = 0;
// 🖼️ light pictures (computers too, 8 Dec): the phone's half-size atlas (~23 MB on the graphics card instead of ~90 MB);
// buildings, props and cars still come sharp from their own files (assets/bld/). Laptops stuttered on the full one.
// ⚙️ → 🖼️ turns it off (takes a reload). Remembered per browser.
let LITE = true; try { LITE = localStorage.getItem('lt_lite') !== '0'; } catch { }
// 🎞️ steady 30 while walking (user 12 Dec: "lags when walking fast"): a phone that can't hold 60 fps on the move swaps between
// 16 and 33 ms frames, and the uneven steps read as lag. If over a quarter of the walking frames run slow, keep 30 fps all the time
// (remembered; the ⚙️ 🎞️ frame-rate lock still overrides it).
let AUTO30 = false; try { AUTO30 = localStorage.getItem('lt_auto30') === '1'; } catch { }
let pwN = 0, pwSlow = 0;
function paceWatch(dt, idle) {
  if (!ECO || FPS_CAP || AUTO30 || DPR_LOW || idle || document.hidden || performance.now() < 15e3) return;
  pwN++; if (dt > 0.024) pwSlow++; if (pwN < 240) return;
  if (pwSlow / pwN > 0.25) { AUTO30 = true; try { localStorage.setItem('lt_auto30', '1'); } catch { } }
  pwN = pwSlow = 0;
}
function dprWatch(dt) {
  if (!ECO || FX_LOW || document.hidden || performance.now() < 10e3) return;
  const step1 = !DPR_LOW && DPR > 1.5;
  dwN++; dwS += dt; if (dwS < (step1 ? 3.5 : 6)) return;
  const fps = dwN / dwS; dwN = dwS = 0;
  if (step1) { if (fps < 22 && performance.now() > 2e4) { DPR_LOW = true; try { localStorage.setItem('lt_dprlow2', '1'); } catch { } resize(); } return; }
  if (fps < 22 && performance.now() > 18e3) { FX_LOW = true; try { localStorage.setItem('lt_fxlow', '1'); } catch { } }
}
let cvNew = false;   // canvas just resized (cleared): draw it this frame even in battery saver, or Android flashes black/white
function resize() {
  DPR = Math.min(SMX ? 1.5 : 2,   // sharp on phones too; never lowered for speed: characters stay sharp, a slow phone bakes the ground softer instead (DPR_LOW, user ask 13 Dec)
  window.devicePixelRatio || 1);
  VW = innerWidth; VH = innerHeight;
  const w = Math.round(VW * DPR), h = Math.round(VH * DPR);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; cvNew = true; }
  TS = Math.round(clamp(Math.min(VW, VH) / 9.5, 34, 54) * zoomMul);   // whole pixels: tile seams stay put while scrolling
}
addEventListener('resize', () => { const fold = Math.abs(innerWidth - VW) > 80; if (joy && (Math.abs(innerWidth - VW) > 40 || Math.abs(innerHeight - VH) > 160)) joyEnd(); resize(); if (fold) gfxRecover(); }); resize();   // 📱 folding / unfolding a phone can wipe cached pictures (names, minimap): redraw them
function camZoom(v) { zoomMul = clamp(v, .7, 1.6); try { localStorage.setItem('lt_zoom', zoomMul.toFixed(2)); } catch { } resize(); }   // 🔍 how much of the town you see: wheel, two fingers, ⚙️ จอ
cv.addEventListener('wheel', e => { if (!G) return; e.preventDefault(); camZoom(zoomMul * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); }, { passive: false });

let down = null, mouseHold = null, lastPtrMouse = false;
cv.addEventListener('pointerdown', e => {
  if (!G) return;
  lastPtrMouse = e.pointerType === 'mouse';
  try { cv.setPointerCapture(e.pointerId); } catch { }   // (a phone may refuse: walking goes on without it)
  down = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: false };
  if ((e.pointerType === 'touch' || e.pointerType === 'pen') && !joy) {
    if (JOYFIX) { const h = joyHome(); if (h && Math.hypot(e.clientX - h[0], e.clientY - h[1]) < joyR() * 1.8) { joy = { id: e.pointerId, ox: h[0], oy: h[1], dx: 0, dy: 0, fix: 1, r: joyR() }; down.moved = true; joyMove(e); } }
    else joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, dx: 0, dy: 0, r: joyR() };
  }
  else if (e.button === 0) mouseHold = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
});
// 🖐️ decorating: press on a piece and drag it where you want; let go and it stands there. Anywhere else a drag moves the view, a tap puts the piece in hand down there
let fDrag = null;
const decoXY = e => { const c = camera(); return [(e.clientX + c.x) / TS, (e.clientY + c.y) / TS]; };
cv.addEventListener('pointerdown', e => {
  if (!G || !me || !(placing || picking) || e.button > 0) return;
  const [wx, wy] = decoXY(e), d = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }, hit = picking && pickHit(wx, wy);
  if (fDrag) return; DT.to = null;   // (a second finger changes nothing)
  if (hit) { FX.play('click'); picking = false; startPlace(hit.k); if (!placing) picking = true; }
  if (placing && !placing.brush && (hit || onHeld(wx, wy))) fDrag = { ...d, g: [wx, wy, placing.x, placing.y] };
  else { const c = decoCam(); fDrag = { ...d, pan: [c.x, c.y] }; }
  cv.setPointerCapture(e.pointerId); e.stopImmediatePropagation(); e.preventDefault();
}, true);
function fDragTo(cx, cy) {
  const [wx, wy] = decoXY({ clientX: cx, clientY: cy }), g = fDrag.g;
  if (g && !placing.cell) { placing.x = clamp(Math.round((g[2] + wx - g[0]) * 4) / 4, placing.bx[0], placing.bx[1]); placing.y = clamp(Math.round((g[3] + wy - g[1]) * 4) / 4, placing.bx[2], placing.bx[3]); layoutFurniture(); }
  else placeTap(wx, wy);
}
cv.addEventListener('pointermove', e => {
  const d = fDrag; if (!d || d.id !== e.pointerId) return;
  if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) d.moved = true;
  if (d.moved) { if (d.pan) { const c = decoCam(); c.x = d.pan[0] - (e.clientX - d.x) / TS; c.y = d.pan[1] - (e.clientY - d.y) / TS; }
    else if (placing) { d.cx = e.clientX; d.cy = e.clientY; fDragTo(d.cx, d.cy); } }
  e.stopImmediatePropagation();
}, true);
const fDragEnd = e => {
  const d = fDrag; if (!d || d.id !== e.pointerId) return;
  fDrag = null; e.stopImmediatePropagation(); if (d.tray) dtDrop();
  if (d.pan) return !d.moved && placing && e.type === 'pointerup' && placeTap(...decoXY(e));
  if (!placing) return;
  const low = $('#decoTray').getBoundingClientRect().top;
  if (d.moved && e.clientY > low) return $(d.tray || !$('#decoTray .dtSt') ? '#plX' : '#plStore')?.click();   // let go over the row: put away (or never taken out)
  placing.set = true; decoBtns();   // dragged or tapped: it stands there solid, ✓ ✕ 🔄 on it (user 14 Dec)
};
cv.addEventListener('pointerup', fDragEnd, true); cv.addEventListener('pointercancel', fDragEnd, true);
// 🔍 two fingers on the picture = the town nearer or further (player ask 29 Dec). A thumb that is already walking never starts it, nor does the fixed stick; decorating has its own fingers (above)
let pinch = null; const touches = new Map(), fingers = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
cv.addEventListener('pointerdown', e => {
  if (!G || !me || e.pointerType !== 'touch') return;
  if (e.isPrimary) { touches.clear(); pinch = null; }
  const [first] = touches.values(), t = performance.now(); touches.set(e.pointerId, { x: e.clientX, y: e.clientY, t });
  if (touches.size === 2 && !joy?.fix && (t - first.t < 250 || !down?.moved)) pinch = { d: Math.max(40, fingers()), z: zoomMul, on: false, t: 0 };
}, true);
cv.addEventListener('pointermove', e => {
  const p = touches.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY;
  if (!pinch || touches.size !== 2) return;
  const k = fingers() / pinch.d; if (!pinch.on && Math.abs(k - 1) > .1) { pinch.on = true; down = mouseHold = null; joyEnd(); }   // (now it is a pinch, no walk and no tap)
  if (!pinch.on) return; e.stopImmediatePropagation();
  const t = performance.now(), z = clamp(pinch.z * k, .7, 1.6); if (t - pinch.t > 90 && Math.abs(z / zoomMul - 1) > .04) { pinch.t = t; camZoom(z); }   // in small steps: every new size paints the ground again
}, true);
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (touches.delete(e.pointerId)) pinch = null; }, true);
cv.addEventListener('pointermove', e => {
  if (mouseHold && mouseHold.id === e.pointerId) { mouseHold.x = e.clientX; mouseHold.y = e.clientY; }
  if (down && down.id === e.pointerId && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) down.moved = true;
  if (joy && joy.id === e.pointerId) joyMove(e);
});
let nbMoved = false;
function joyMove(e) {
  if (!nbMoved) { nbMoved = true; nbHintOff(); }
  let dx = e.clientX - joy.ox, dy = e.clientY - joy.oy; const d = Math.hypot(dx, dy), max = joy.r || 50;
  if (d > max) { if (!joy.fix) { joy.ox += dx - dx / d * max; joy.oy += dy - dy / d * max; } dx = dx / d * max; dy = dy / d * max; }   // a fixed stick never drifts after your finger
  joy.dx = dx / max; joy.dy = dy / max;
  const st = $('#stick');
  if (joy.fix) st.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`;
  else if (down?.moved) { st.style.display = 'block'; const hw = joySize() / 2; st.style.left = (joy.ox - hw) + 'px'; st.style.top = (joy.oy - hw) + 'px'; st.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; }
}
const joyEnd = () => { joy = null; if (JOYFIX && TOUCH_UI) joyFixShow(); else $('#stick').style.display = 'none'; };
const endPtr = e => {
  if (mouseHold && mouseHold.id === e.pointerId) { const held = performance.now() - mouseHold.t > 260; mouseHold = null; if (held && down) down.moved = true; }
  if (down && down.id === e.pointerId) { if (!down.moved && performance.now() - down.t < 350) onTap(e.clientX, e.clientY); down = null; }
  if (joy && joy.id === e.pointerId) joyEnd();
};
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
// a popup appearing under your finger used to swallow the touch: always release the stick
addEventListener('pointerup', e => { if (joy && joy.id === e.pointerId) joyEnd(); });
addEventListener('pointercancel', e => { if (joy && joy.id === e.pointerId) joyEnd(); });
joyFixShow();

let camLift = 0;
const camRide = { x: 0, y: 0 };
function camera() {
  const m = P.get(myId); let x = m ? (camS.on ? camS.x : m.rx + m.ox) : 50, y = m ? (camS.on ? camS.y : m.ry + m.oy) : 36;
  if (m?.pose === 'fun' && m.fn) { const fo = funPos(m); if (fo) { camRide.x += (fo.x - camRide.x) * .08; camRide.y += (fo.y - 1 - camRide.y) * .08; x = camRide.x; y = camRide.y; } } else if (m) { camRide.x = x; camRide.y = y; }   // on a ride the view follows you, gently
  if (DT.cam && !DT.on || m && DT.cam && Math.hypot(m.rx - DT.cam.mx, m.ry - DT.cam.my) > .4) DT.cam = null;   // (you walked on: the view is with you again)
  if (DT.cam) { x = DT.cam.x; y = DT.cam.y; }   // 🛋️ decorating: where you dragged the view
  const so = POS.on ? P.get(POS.id) : null; if (so) { x = so.rx; y = so.ry; }   // 👁 watching someone else
  if (msCam) { msCam.cx += (msCam.x - msCam.cx) * .06; msCam.cy += (msCam.y - msCam.cy) * .06; x = msCam.cx; y = msCam.cy; }   // 🎬 in-world cutscene: the view glides to whoever speaks
  if (window.__camAt) { x = window.__camAt[0]; y = window.__camAt[1]; return { x: x * TS - VW / 2, y: y * TS - VH / 2 }; }   // automated screenshots only
  const target = POS.on ? VH > VW && VW < 900 ? VH * .2 : 0 : panel && !trade && !(VW > VH && VH <= 520) ? VH * 0.24 : DT.on ? DT.lift / 2 : 0;   // landscape popups sit in the middle, no lift
  camLift += (target - camLift) * 0.18;
  const a = so ? areaOf(so.x, so.y) : m ? areaOf(m.x, m.y) : null;
  if (a) {   // keep the view inside the current map/room (you never see past its edge)
    const fit = (pos, lo, size, view) => size * TS + TS * 2 <= view ? lo + size / 2 : clamp(pos, lo + view / TS / 2 - 1, lo + size - view / TS / 2 + 1);
    x = fit(x, a.x, a.w, VW); y = fit(y, a.y - (a.kind === 'room' ? .6 : 0), a.h + (a.kind === 'room' ? 1.2 : 0), VH - camLift * 2);
    if (DT.cam) { DT.cam.x = x; DT.cam.y = y; }
  }
  const sk = digShake(), ju = juShake(); sk.x += ju.x; sk.y += ju.y; return { x: x * TS - VW / 2 + sk.x, y: y * TS - VH / 2 + camLift + sk.y };   // ⛏️ a tiny shake on my own dig
}
// tap the screen: a person under your finger opens their profile (walking somewhere is done from the 🗺️ map)
function onTap(sx, sy) {
  $('#emoPick').classList.add('hidden');
  if (!G || !me || sx == null) return;
  const c = camera(), wx = (sx + c.x) / TS, wy = (sy + c.y) / TS, m = P.get(myId); if (!m) return;
  const here = areaOf(m.x, m.y)?.id, myRoom = roomOf(m.x, m.y);
  if (here === 'town' && tapPlazaStatue(wx, wy)) return;
  if (pickTap(wx, wy)) return;   // 🧺 garden.js: a ripe plant of mine, before the pets and guests who walk over it (1 Jan, bug report)
  for (const q of [...PETST.values(), ...(myRoom?.rk === 'petshop' ? shopPets(myRoom) : [])]) {   // petting a pet (yours, someone's or the shop's) makes it hop happily
    if (PETST.get(q.owner) === q && roomOf(q.x, q.y)) continue;   // (pets are hidden indoors)
    if (areaOf(q.x, q.y)?.id !== here || Math.hypot(q.x - wx, (q.y - .35 - (q.up || 0)) - wy) > .6) continue;
    return petPlay(q, true);
  }
  if (GVA.act.length && gstTap(wx, wy)) return;   // 🌼 guestview.js
  if (WT.act.length && wtTap(wx, wy)) return;   // 📅🃏 meetview.js
  if (hpTap(wx, wy)) return;   // 🏠 homepets.js
  if (GZ.a && gzTap(wx, wy)) return;   // 🧟 gardzombie.js
  if (PKR.a && pkTap(wx, wy)) return;   // 🧺 picker.js
  if (HHD.a && hhTap(wx, wy)) return;   // 🐓 henhand.js
  if (HNY.near.length && hnTapY(wx, wy)) return;   // 🐔 henview.js
  if (FM.act.length && fmTap(wx, wy)) return;   // 💍 family.js
  let hit = null, hd = .8;
  for (const p of P.values()) {
    if (!inMyDim(p) || p.id === myId || p.np && !me?.admin || p.zb || p.hg || p.crowd || areaOf(p.x, p.y)?.id !== here) continue;
    const d = Math.hypot(p.rx - wx, (p.ry - .35) - wy); if (d < hd) { hd = d; hit = p; }
  }
  if (hit) { FX.play('click'); if (hit.npc && !hit.bot) return hit.fid || custJob(hit) ? walkToTalk(hit) : talkToTown(hit); return openPanel({ kind: 'player', pid: hit.id }); }
  if (!me.down && Math.hypot(m.rx - wx, (m.ry - .35) - wy) < .7) { FX.play('click'); return selfMenu(); }   // 🙋 tap yourself: back to work or home
  for (const n of STAFF) {   // tapping a staff NPC (Chef Mee, shopkeepers...) talks to them when you are close enough
    if ((n.gone ?? somOff(n)) || areaOf(n.rx, n.ry)?.id !== here || Math.hypot(n.rx - wx, (n.ry - .35) - wy) > .8) continue;
    const s = STN(n.st); FX.play('click');
    if (s && Math.hypot(m.x - s.x, m.y - s.y) > (s.r || 1.3) + .8) { autoNav = false; walkTo(s.x, s.y + 1); return toast(`เดินเข้าไปใกล้ ${n.short || n.name} ก่อน`, '💬', false); }   // stop in front of them, not on top (the player hid the NPC · bug 12 Dec)
    return n.guide ? guideTalk(n) : n.som ? somTalk(n) : talkTo(n, n.st, 1);
  }
  if (lastPtrMouse && !me.down) { autoNav = false; walkTo(wx, wy); }   // computers: click the ground to walk there
}
