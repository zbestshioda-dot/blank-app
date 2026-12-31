'use strict';
// 🏡 the way home, taught once (31 Dec, owner: "tap your character, press go home, then learn the motorbike"). Part of game.js (server/static.js).
// The goal "ไปดูบ้านของเรา" (nextgoal.js) starts it from anywhere outside the estate: tap yourself -> กลับบ้าน -> walk to the motorbike stand -> ride home.
// One light on the thing to press, taps go through. What to show is read from the screen each time, so nothing can get stuck: another goal, 25 s of nothing or the estate = over
const HW = { on: 0, at: 0, k: '' };
const hwAway = () => { const m = P.get(myId), A = m && areaOf(m.x, m.y); return !!A && mapOf(A.id) !== 'housing'; };
const hwCan = () => !!me?.hown && !me.guest && hwAway() && !me.down && (G.stations || []).some(s => s.type === 'transit');
const HW_SAY = { self: 'แตะที่ตัวละครของเรา', home: 'กดกลับบ้าน', walk: 'กำลังเดินไปวินมอไซค์', act: 'กดปุ่มใหญ่ เรียกวินมอไซค์', ride: 'กดส่งกลับบ้าน ถึงหน้าบ้านเลย' };
function hwStep() {   // [what to press now, where it is]
  if (panel) return panel.kind === 'transit' ? ['ride', $('#panelBody .trHome:not([disabled])')] : ['', null];
  const b = $('#selfMenu [data-a="h"]'); if (b) return ['home', b];
  if (guide) return ['walk', null];
  if (near?.type === 'transit') return ['act', $('#actBtn')];
  return ['self', null];
}
function hwStart() { HW.on = 1; HW.at = performance.now(); HW.k = ''; hwTick(); }
function hwEnd() { HW.on = 0; HW.k = ''; $('#hwRing')?.remove(); $('#hwTip')?.remove(); }
function hwTick() {
  if (!HW.on) return; const c = G && me?.nx && ngOn() && ngCur();
  if (c?.id !== 'home' || me.down) return hwEnd();
  if (!hwAway()) { hwEnd(); return ngDo(c); }   // in the estate: on to our own door
  const [k, el] = hwStep(), t = performance.now(); if (k !== HW.k) { HW.k = k; HW.at = t; }
  if (k === 'self' && t - HW.at > 25000) return hwEnd();   // not now: the goal bar starts it again
  let r = el && obVis(el) ? el.getBoundingClientRect() : null;
  if (k === 'self') r = coSelf()?.getBoundingClientRect();   // (coach.js)
  if (!r || dlgQ || msQ || STG.cur || $('#popup:not(.hidden),.hatchPop,.nbFishPop') || !$('#mapView')?.classList.contains('hidden')) { $('#hwRing')?.remove(); $('#hwTip')?.remove(); return; }
  const g = obEl('hwRing'), p = obEl('hwTip'), pad = 6, W = Math.min(innerWidth - 16, 340), below = r.top < innerHeight / 2; g.className = k === 'act' ? 'rnd' : '';
  Object.assign(g.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.right - r.left + pad * 2 + 'px', height: r.bottom - r.top + pad * 2 + 'px' });
  if (p.dataset.k !== k) { p.dataset.k = k; p.textContent = tr(HW_SAY[k]); }
  Object.assign(p.style, { maxWidth: W + 'px', top: below ? Math.round(r.bottom + pad + 12) + 'px' : '', bottom: below ? '' : Math.round(innerHeight - r.top + pad + 12) + 'px' });
  p.style.left = Math.round(clamp((r.left + r.right) / 2 - p.offsetWidth / 2, 8, innerWidth - p.offsetWidth - 8)) + 'px';
}
setInterval(hwTick, 100);
