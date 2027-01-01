'use strict';
/* ↔️ rows that go sideways (town pass, category tabs, chips): a finger scrolls them by itself, a mouse is helped here: press and pull, or the wheel. A pull never counts as a tap.
   (player report 2 Jan: on a computer the pass road could not be moved, it only marked the words) (part of game.js: the server puts this file back at its `//#part rowdrag.js` line)
   Rows with their own way stay out: the phone's pages (phone.js), admin charts (goddata.js), the big map, the furniture drawer (decoview.js). Test tools/rowdrag.test.js */
const RWD = { d: null }, RWD_OWN = '.phPages,.gdS,#mapScroll,#decoTray';
const rwFits = e => e.scrollWidth > e.clientWidth + 4 && e.scrollHeight <= e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowX);
function rwRow(t) {   // the sideways row under the mouse, if there is one
  if (!t?.closest || t.closest('input,textarea,select') || t.closest(RWD_OWN)) return null;
  for (let e = t; e && e !== document.body; e = e.parentElement) if (rwFits(e)) return e;
  return null;
}
document.addEventListener('pointerdown', e => { const s = e.pointerType === 'mouse' && !e.button && rwRow(e.target); RWD.d = s ? { s, x: e.clientX, l: s.scrollLeft, on: 0 } : null; }, true);
for (const ev of ['selectstart', 'dragstart']) document.addEventListener(ev, e => { if (RWD.d) e.preventDefault(); });   // no blue words, no ghost picture on the mouse
document.addEventListener('pointermove', e => {
  const d = RWD.d; if (!d) return; if (!(e.buttons & 1) || !d.s.isConnected) return void rwEnd();
  const x = e.clientX - d.x; if (!d.on && Math.abs(x) < 6) return; if (!d.on) { d.on = 1; d.s.style.scrollSnapType = 'none'; d.s.classList.add('rwDrag'); } d.s.scrollLeft = d.l - x;
});
function rwEnd() {
  const d = RWD.d; RWD.d = null; if (!d?.on) return; d.s.style.scrollSnapType = ''; d.s.classList.remove('rwDrag');
  const no = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', no, { capture: true, once: true }); setTimeout(() => removeEventListener('click', no, true), 60);   // the click that follows letting go
}
for (const ev of ['pointerup', 'pointercancel']) document.addEventListener(ev, rwEnd);
document.addEventListener('wheel', e => {   // the wheel moves the pass road, and any row in a window that has nothing to scroll up and down; at its end the window scrolls on
  if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return; const s = rwRow(e.target); if (!s) return;
  if (!s.classList.contains('psR')) for (let p = s.parentElement; p && p !== document.body; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return;
  const end = e.deltaY < 0 ? s.scrollLeft <= 0 : s.scrollLeft + s.clientWidth >= s.scrollWidth - 1; if (end) return;
  e.preventDefault(); s.scrollLeft += e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
}, { passive: false });
