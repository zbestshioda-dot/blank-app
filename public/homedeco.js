'use strict';
// 🛋️ arranging your home / gang HQ: pick, move, turn, store furniture
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part homedeco.js` line, inside game.js's wrapper)
// ---- arranging your home: pick a piece, tap the floor to move it, then confirm
let placing = null, picking = false, decoBack = false, myFurnHit = [];   // decoBack: after this piece back to the row of things (decoview.js)
// decorate mode without a piece in hand: the row of things is open, tap something standing in your room to pick it up and move it
// 🏴 our gang HQ room / garden (boss/vice may arrange it the same way as a home)
const ghqHere = () => { const m = P.get(myId), r = m && areaOf(m.x, m.y), g = me?.gang; return r && (r.rk === 'ghq' || r.gyard) && g?.hq && g.hq.sl === r.gs && g.role !== 'mem' ? r : null; };
const gdName = k => k.split('#')[0] === 'gw01' ? 'โกดังแก๊ง' : window.__gdc?.list?.find(x => x[0] === k.split('#')[0])?.[1] || 'ของแต่งฐาน';
const GDU = { sit: ['🛋️', 'นั่งพัก'], sleep: ['🛏️', 'นอนพัก'], drink: ['🥤', 'ดื่ม (30 LC)'], food: ['🍖', 'กินหมูกระทะ (40 LC)'], fun: ['🎉', 'สนุกกับเพื่อนแก๊ง'], game: ['🕹️', 'เล่นเกม (ฟรี · ได้แต้มแก๊ง)'], plan: ['🗺️', 'ดูแผนชิงย่าน'], board: ['📌', 'บอร์ดประกาศแก๊ง'], mail: ['📮', 'ส่งจดหมายถึงทั้งแก๊ง'], store: ['📦', 'เปิดโกดังแก๊ง'] };
const gdSpr = k => { const b = k.split('#')[0] === 'gw01' ? 'gi34' : k.split('#')[0]; return atlas?.sprites?.[b] ? b : b + '_rug'; };
function startPick(tab) {
  if (ghqHere()) { if (!window.__gdc) send({ t: 'gang', op: 'gdcat' }); }
  else if (!inMyHome()) return toast('เข้าไปในบ้านหรือสวนของคุณก่อน แล้วค่อยจัดวาง', '🏠', false);
  closePanel(); picking = true; decoBack = true; if (tab) DT.tab = tab;
  const bar = $('#placeBar'); if (!DT.on) { DT.on = true; placeMode(true); const m = P.get(myId), r = areaOf(m.x, m.y);
    if (r?.rk === 'house' && r.fx) { const E = hRect(hLv(r.house)); DT.to = { x: r.x + r.fx + (E.x0 + E.x1) / 2, y: r.y + (r.fy || 0) + (E.y0 + E.y1) / 2 - .4 }; }   // the whole room in view, not the door you came in by
    bar.innerHTML = '<b>แตะของในห้องเพื่อย้าย</b><small>ลากพื้นเพื่อเลื่อนดู</small>'; bar.classList.remove('hidden'); bar.classList.add('pick'); }   // a small hint that fades away
  decoTray(); layoutFurniture();
}
function endPick() {
  picking = false; decoBack = false; DT.on = false; if (DT.cam) { camS.x = DT.cam.x; camS.y = DT.cam.y; } DT.cam = DT.to = null;
  $('#placeBar').classList.remove('pick'); $('#placeBar').classList.add('hidden'); placeMode(false); decoTray(); layoutFurniture();
}
// the piece whose picture is under your finger (front-most first: the one standing lowest on screen)
function pickHit(wx, wy) {
  const m = P.get(myId), r = m && areaOf(m.x, m.y); if (!r) return null;
  const fl = r.yard || r.gyard ? 9 : r.floor || 1;
  // garden plots count their crop too (it grows above the soil: tapping the plant used to miss a 1-tile soil cell), and a near miss on a phone picks the closest piece
  const tall = o => G.shop.furniture[fbase(o.k)]?.field ? o.h + 1.2 : o.h;
  return myFurnHit.filter(o => o.fl === fl && wx >= o.x - o.w / 2 - .1 && wx <= o.x + o.w / 2 + .1 && wy <= o.y + .25 && wy >= o.y - tall(o)).sort((a, b) => (b.s || b.y) - (a.s || a.y))[0]
    || myFurnHit.filter(o => o.fl === fl).map(o => [o, Math.hypot(o.x - wx, o.y - o.h / 2 - wy)]).filter(([, d]) => d < .7).sort((a, b) => a[1] - b[1])[0]?.[0];
}
// where a piece from storage first shows: one step in front of you, or behind you when a wall is there (it used to sit faint behind your own back)
const inFront = (y, lo, hi) => { const f = Math.round((y + 1.3) * 2) / 2; return f <= hi ? Math.max(lo, f) : clamp(Math.round((y - 1.4) * 2) / 2, lo, hi); };
function startPlace(k) {
  const m0 = P.get(myId), r = m0 && areaOf(m0.x, m0.y), m = DT.cam ? { x: DT.cam.x, y: DT.cam.y - 1 } : m0;   // a new piece shows where you look
  { const gq = ghqHere(); if (gq) {   // 🏴 a gang HQ piece: same drag-to-move, saved on the gang
    const out = /^g[gw]/.test(k); if (out !== !!gq.gyard) return toast(out ? 'ของชิ้นนี้วางได้ในสวนแก๊งเท่านั้น' : 'ของชิ้นนี้วางได้ในห้องฐานเท่านั้น', '🏴', false);
    closePanel(); picking = false; decoBack = true;
    const p0 = me.gang.gp?.[k], kind = window.__gdc?.list?.find(x => x[0] === k.split('#')[0])?.[3], [x0, y0, fw, fh] = me.gang.fit?.[gq.gyard ? 1 : 0] || [0, 0, gq.w, gq.h], bx = [x0 + 1.5, x0 + fw - 1.5, y0 + (gq.gyard ? 1.6 : kind === 'wall' ? 1.4 : 2.2), y0 + fh - (gq.gyard ? 1.6 : 1.4)];   // same edges as server/gdecor.js spot()
    placing = { g: 1, k, fl: gq.gyard ? 9 : 1, flip: +p0?.[3] || 0, bx, x: p0 ? p0[1] : clamp(Math.round((m.x - gq.x) * 2) / 2, bx[0], bx[1]), y: p0 ? p0[2] : inFront(m.y - gq.y, bx[2], bx[3]) };
    return placeBar(k); } }
  if (!r || !(r.rk === 'house' || r.yard) || r.house !== me.house) return toast('เข้าไปในบ้านหรือสวนของคุณก่อน แล้วค่อยจัดวาง', '🏠', false);
  closePanel(); picking = false; decoBack = true;
  if (r.yard && G.shop.furniture[fbase(k)]?.tile && furnPos(wd.houses[r.house], k)) {   // a soil tile already in the yard: pick it up and move it to another cell (or 📦 put it away)
    const p0 = furnPos(wd.houses[r.house], k);
    placing = { k, house: r.house, fl: 9, cell: true, bx: [.5 - r.fx, r.w - r.fx - .5, 1 - r.fy, r.h - r.fy - .5], x: Math.floor(p0[1]) + .5, y: Math.round(p0[2]) };
    return placeBar(k);
  }
  if (r.yard && G.shop.furniture[fbase(k)]?.tile) {   // soil from storage: a brush - every tap lays the next tile from storage on that cell
    placing = { k, house: r.house, fl: 9, brush: true, bx: [.5 - r.fx, r.w - r.fx - .5, 1 - r.fy, r.h - r.fy - .5], x: Math.floor(m.x - yX(r)) + .5, y: Math.floor(m.y - yY(r)) + 1 };
    return placeBar(k);
  }
  if (r.yard && G.shop.furniture[fbase(k)]?.sprk) {   // sprinklers sit on a grid cell
    placing = { k, house: r.house, fl: 9, cell: true, bx: [.5 - r.fx, r.w - r.fx - .5, 1 - r.fy, r.h - r.fy - .5], x: Math.floor(m.x - yX(r)) + .5, y: Math.floor(m.y - yY(r)) + 1 };
    return placeBar(k);
  }
  if (r.yard) {                                  // out in the yard
    const p0 = furnPos(wd.houses[r.house], k), here = p0 && p0[0] === 9;
    placing = { flip: +p0?.[3] || 0, k, house: r.house, fl: 9, bx: [.7 - r.fx, r.w - r.fx - .7, 1.5 - r.fy, r.h - r.fy - .8], x: here ? p0[1] : clamp(Math.round((m.x - yX(r)) * 2) / 2, .7 - r.fx, r.w - r.fx - .7), y: here ? p0[2] : inFront(m.y - yY(r), 1.5 - r.fy, r.h - r.fy - .8) };
    return placeBar(k);
  }
  const vw = G.shop.furniture[fbase(k)]?.vwall || 0, y0 = vw ? vw + 1 : 1.2;   /* counted from the room's back wall */   // a vertical wall's top must stay inside the room
  const p0 = furnPos(wd.houses[r.house], k), here = p0 && p0[0] === (r.floor || 1);   // a piece already in this room starts where it stands
  const R = r.fx ? hRect(hLv(r.house)) : { x0: 0, x1: 14, y0: 0 }, fx = r.x + (r.fx || 0), fy = r.y + (r.fy || 0), Y0 = R.y0 + y0;   /* a home grown upward starts above 0 (was max(1.2, …): its new top part could not be reached) */   // 🏡 the open part of the floor
  placing = { flip: +p0?.[3] || 0, k, house: r.house, fl: r.floor || 1, bx: [R.x0 + .7, R.x1 - .7, Y0, 9.5], x: here ? p0[1] : clamp(Math.round((m.x - fx) * 2) / 2, R.x0 + 1, R.x1 - 1), y: here ? p0[2] : inFront(m.y - fy, Y0 + .3, 9.3) };
  placeBar(k);
}
// a piece in hand: ✕ 🔄 ✓ sit on the piece itself (user 14 Dec), the row folds into one line (dtHand); #placeBar only holds the buttons they press
function placeBar(k) {
  const bar = $('#placeBar'); if (!DT.on) { DT.on = true; placeMode(true); }
  if (!placing.brush) placing.set = !!(placing.g ? me.gang?.gp?.[k] : furnPos(wd?.houses?.[me.house] || [], k));   // a piece already standing starts solid; one from storage starts see-through until you tap the floor
  bar.classList.remove('pick'); bar.classList.add('hidden'); bar.innerHTML = '<button id="plOk"></button><button id="plStore"></button><button id="plX"></button>';
  $('#plOk').onclick = () => { if (placing.brush) return endPlace(); const bad = placeBad(); if (bad) { FX.play('fail'); return toast(bad, '🧱', false); }
    if (placing.g) send({ t: 'gang', op: 'gdput', k, x: placing.x, y: placing.y, flip: placing.flip }); else hdPut(k, [placing.fl, placing.x, placing.y, placing.flip]);
    { const a = !placing.cell && holdSpot(); if (a) PFX.at('poof', a.x, a.y + .1); }   // it lands in a puff
    endPlace(); FX.play('click'); };
  $('#plStore').onclick = () => { if (placing.g) send({ t: 'gang', op: 'gdstore', k }); else hdPut(k, [0]); endPlace(); };
  $('#plX').onclick = () => endPlace();
  decoBtns(); decoTray(); layoutFurniture();
}
// put a piece down (or away: [0]): the room shows it at once, so the next one of its kind can follow straight away; the server has the last word (no new town data in 2.5 s = it said no)
function hdPut(k, [fl, x, y, flip]) {
  if (fl) { juHit(.38); FX.play('door'); }   // it stands: a soft thud
  send(fl ? { t: 'hplace', k, fl, x, y, flip } : { t: 'hplace', k, store: 1 });
  const H = wd?.houses, h = H?.[me.house]; if (!h) return; const was = [h[2], h[7]];
  h[7] = { ...h[7], [k]: fl ? [fl, x, y, flip || 0] : [0] }; h[2] = [...h[2].filter(o => o !== k), ...(fl ? [k] : [])];
  setTimeout(() => { if (wd.houses === H && h[7]?.[k]?.[1] === x) { [h[2], h[7]] = was; layoutFurniture(); } }, 2500);
}
function endPlace() { placing = null; decoBtns(); if (decoBack && (inMyHome() || ghqHere())) startPick(); else endPick(); }   // every piece leads back to the row of things
// 🏠 จัดบ้าน works only inside your own home/yard: step out (or get teleported out) and the list / the piece in hand closes at once (user 15 Dec)
const inMyHome = () => { const m = P.get(myId), r = m && areaOf(m.x, m.y); return !!(r && (r.rk === 'house' || r.yard) && r.house === me?.house && me.house >= 0); };
function decoGuard() {
  if (inMyHome() || picking && ghqHere()) return picking && decoTray();   // (the row follows what the town says)
  if (panel?.kind === 'myhome') closePanel();
  if ((placing || picking) && !ghqHere()) { decoBack = false; endPlace(); }
}
// ✓ ✕ 🔄 floating on the piece in hand, once it has been put on the floor (drawing.js tells where it is each frame)
function decoBtns() {
  let el = $('#decoBtns');
  if (!placing || placing.brush) { el?.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'decoBtns'; el.innerHTML = `<b class="dbSay">👆 แตะพื้นเพื่อวาง</b><button data-a="no" aria-label="ยกเลิก">✕</button><button data-a="rot" aria-label="หมุน"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 12.5a7.5 7.5 0 1 1-2.3-5.9L20 9"/><path d="M20 3.6V9h-5.4"/></svg></button><button data-a="ok" aria-label="วาง">✓</button>`; document.body.appendChild(el);
    el.querySelectorAll('button').forEach(b => b.onpointerdown = e => { e.stopPropagation(); e.preventDefault(); FX.play('click'); const a = b.dataset.a; if (a === 'rot') rotHeld(); else $(a === 'ok' ? '#plOk' : '#plX')?.click(); }); }
  el.classList.toggle('ask', !placing.set); el.dataset.at = '';   // not on the floor yet: "tap the floor" sits on the piece itself; then ✕ turn ✓
}
function decoBtnsAt(px, py, bad) { const el = $('#decoBtns'); if (!el || !placing) return; const w = el.offsetWidth / 2 + 6; px = clamp(px, w, Math.max(w, innerWidth - w)); py = Math.max(py, el.offsetHeight + 8); const k = Math.round(px) + ',' + Math.round(py) + (bad ? 'b' : ''); if (el.dataset.at === k) return; el.dataset.at = k; el.style.transform = `translate(${Math.round(px)}px,${Math.round(py)}px) translate(-50%,-100%)`; el.classList.toggle('bad', !!bad); }
const placeMode = on => { document.body.classList.toggle('placing', on); send({ t: 'decor', on }); };   // stats hold still while you decorate
function rotHeld() { if (!placing || placing.brush) return; const F = G.shop.furniture[fbase(placing.k)], f = placing.flip; placing.flip = !F?.rot ? (f ? 0 : 1) : F.r5 ? [5, 5, 3, 0, 0, 2][f] ?? 0 : (f + 1) % 4; wallIn(F); layoutFurniture(); }
function wallIn(F) {   // a turned wall runs up the room: its far end stays inside
  if (!F?.span || placing.fl === 9 || !placing.bx) return; const top = placing.top ??= placing.bx[2];
  placing.bx[2] = top + (dividerDepth(F, furnView(placing.k, placing.flip)[0]) ? F.span - .2 : 0); placing.y = Math.max(placing.y, placing.bx[2]);
}
function nextSoil(skip) {                       // the next soil tile still in storage
  const h = wd?.houses?.[me.house]; if (!h) return null;
  return (me.furniture || []).find(o => o !== skip && G.shop.furniture[fbase(o)]?.tile && !furnPos(h, o)) || null;
}
const holdArea = () => placing.g ? ghqHere() : AREA[placing.fl === 9 ? `yard${placing.house}` : `r_house${placing.house}` + (placing.fl > 1 ? `_f${placing.fl}` : '')];
const holdSpot = () => { const r = placing && holdArea(); return r ? { x: r.x + (r.fx || 0) + placing.x, y: r.y + (r.fy || 0) + placing.y } : null; };   // where the piece in hand stands on the map
const onHeld = (wx, wy) => { const c = holdSpot(), a = c && atlas?.sprites?.[placing.g ? gdSpr(placing.k) : furnView(placing.k, placing.flip)[0]], T = atlas?.tile / (placing.g ? 1 : plSc(placing.k)); return !!a && Math.abs(wx - c.x) < Math.max(.7, a[2] / T / 2 + .25) && wy < c.y + .5 && wy > c.y - Math.max(1.2, a[3] / T + .3); };
function placeTap(wx, wy) {
  const r = holdArea(); if (!r) return;
  if (placing.brush) {
    const cx = Math.floor(wx - yX(r)), cy = Math.floor(wy - yY(r));
    hdPut(placing.k, [9, cx + .5, cy + 1, 0]); FX.play('click'); layoutFurniture();
    const nk = nextSoil(placing.k); if (!nk) { toast('วางแปลงดินครบแล้ว อยากได้เพิ่มใช้จอบขุดหญ้าได้เลย', '🟫'); return endPlace(); }
    placing.k = nk; placing.x = cx + 1.5; placing.y = cy + 1; placeBar(nk); return;
  }
  placing.set = true; decoBtns();
  if (placing.cell) { placing.x = clamp(Math.floor(wx - yX(r)) + .5, placing.bx[0], placing.bx[1]); placing.y = clamp(Math.floor(wy - yY(r)) + 1, placing.bx[2], placing.bx[3]); return layoutFurniture(); }
  const fx = r.x + (r.fx || 0), fy = r.y + (r.fy || 0);
  placing.x = clamp(Math.round((wx - fx) * 4) / 4, placing.bx[0], placing.bx[1]); placing.y = clamp(Math.round((wy - fy + .3) * 4) / 4, placing.bx[2], placing.bx[3]); layoutFurniture();
}
// can the piece in hand stand here? not poking into the room's walls, and not through a partition wall (nor a wall through furniture)
const FLATF = sp => /rug|mat|carpet/.test(sp || '');
function placeBad() {
  if (!placing || placing.brush) return '';
  const f = G.shop.furniture[fbase(placing.k)], sp = furnView(placing.k, placing.flip)[0], a = atlas?.sprites?.[sp]; if (!f || !a) return '';
  const hw = a[2] * plSc(placing.k) / atlas.tile / 2 - .12, isWall = f.cat === 'wall', h = wd?.houses?.[placing.house]; if (!h) return '';
  const depth = dividerDepth(f, sp);
  if (placing.fl === 9) { const id = yZone(placing.x, placing.y); if (![...G.yard.start, ...(me.yz || [])].includes(id)) return 'พื้นที่นี้ยังไม่ได้ปลดล็อก'; }   // (the server says the same)
  if (placing.fl !== 9) { const r = AREA[`r_house${placing.house}` + (placing.fl > 1 ? `_f${placing.fl}` : '')], E = r?.fx ? hRect(hLv(placing.house)) : null;   // big rooms: x counts from the open floor (r.fx), its walls are the floor's edges (was 1 / r.w-1 from the room: a strip by the left wall was refused)
    if (depth && placing.y < (E?.y0 || 0) + depth + 1) return "ขยับฉากกั้นออกจากผนังด้านหลังอีกนิด";
    if (r && (E ? placing.x - hw < E.x0 - .05 || placing.x + hw > E.x1 + .05 : placing.x - hw < 1 - .05 || placing.x + hw > r.w - 1 + .05)) return 'วางทะลุกำแพงไม่ได้ ขยับเข้ามาในห้องอีกนิด'; }
  if (FLATF(sp)) return '';
  if (placing.cell) { const cx = Math.floor(placing.x), cy = Math.round(placing.y) - 1;
    return h[2].some(k => k !== placing.k && furnPos(h, k)?.[0] === 9 && (G.shop.furniture[fbase(k)]?.tile || G.shop.furniture[fbase(k)]?.sprk) && Math.floor(furnPos(h, k)[1]) === cx && Math.round(furnPos(h, k)[2]) - 1 === cy) ? 'ช่องนี้มีแปลงดินหรือสปริงเกลอร์อยู่แล้ว' : ''; }
  for (const k of h[2]) {
    if (k === placing.k) continue; const g = G.shop.furniture[fbase(k)], p = furnPos(h, k); if (!g || !p || p[0] !== placing.fl) continue;
    const gs = furnView(k, p[3])[0]; if ((g.cat === 'wall') === isWall || FLATF(gs)) continue;          // walls may meet walls; rugs lie under anything
    const b = atlas?.sprites?.[gs]; if (!b) continue; const ow = b[2] / atlas.tile / 2 - .12;
    if (Math.abs(p[1] - placing.x) < hw + ow && placing.y - p[2] < Math.max(.6, depth) && p[2] - placing.y < Math.max(.6, dividerDepth(g, gs))) return isWall ? `ผนังทะลุ${g.name}ไม่ได้ ย้ายของออกก่อนหรือวางที่อื่น` : 'วางทะลุกำแพงไม่ได้ ขยับออกจากผนังกั้นห้องก่อน';
  }
  return '';
}
function drawStairs(x, y, down, X, Y) {   // a little staircase drawn on the floor (no sprite for it in the atlas)
  const px = x * TS + X, py = y * TS + Y, w = TS * 1.3, n = 5, sh = TS * .2;
  for (let i = 0; i < n; i++) {
    const k = down ? i : n - 1 - i, yy = py - (n - i) * sh;
    ctx.fillStyle = k % 2 ? '#a0703f' : '#b9834c'; ctx.fillRect(px - w / 2, yy, w, sh);
    ctx.fillStyle = '#6b4423'; ctx.fillRect(px - w / 2, yy + sh - 2, w, 2);
  }
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(px - w / 2 - 3, py - n * sh, 3, n * sh); ctx.fillRect(px + w / 2, py - n * sh, 3, n * sh);
  ctx.fillStyle = '#fff'; ctx.font = `700 ${Math.round(TS * .3)}px 'Kodchasan',sans-serif`; ctx.textAlign = 'center'; ctx.fillText(down ? '⬇' : '⬆', px, py - n * sh - 4);
}
