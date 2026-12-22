'use strict';
// 🛋️ arranging your home / gang HQ: pick, move, turn, store furniture
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part homedeco.js` line, inside game.js's wrapper)
// ---- arranging your home: pick a piece, tap the floor to move it, then confirm
let placing = null, picking = false, decoBack = false, myFurnHit = [], decoFromPanel = false;   // decoFromPanel: the piece came from the จัดบ้าน list → back to the list after ✓/✕
// decorate mode without a piece in hand: tap something standing in your room to pick it up and move it
// 🏴 our gang HQ room / garden (boss/vice may arrange it the same way as a home)
const ghqHere = () => { const m = P.get(myId), r = m && areaOf(m.x, m.y), g = me?.gang; return r && (r.rk === 'ghq' || r.gyard) && g?.hq && g.hq.sl === r.gs && g.role !== 'mem' ? r : null; };
const gdName = k => k.split('#')[0] === 'gw01' ? 'โกดังแก๊ง' : window.__gdc?.list?.find(x => x[0] === k.split('#')[0])?.[1] || 'ของแต่งฐาน';
// 🎉 gang party: running / its bonus, or the start button (boss/vice) with why it can't start yet
function gPartyBox(g) {
  const P = g.party; if (!P) return '';
  const left = Math.ceil((P.until - Date.now() - clockOff) / 60000);
  if (left > 0) return `<div class="item"><div class="nm">🎉 ปาร์ตี้หมูกระทะกำลังจัด! อีก ${left} นาที<small>แขก ${P.n} คน · ${P.pay ? `คุณได้เงินงาน +${Math.round(P.pay * 100)}%` : 'เข้าฐานแก๊งตอนนี้ รับเงินงานเพิ่ม'}</small></div></div>`;
  if (P.pay) return `<div class="sub">🎉 โบนัสปาร์ตี้: เงินงาน +${Math.round(P.pay * 100)}%</div>`;
  if (g.role === 'mem') return '';
  return B('🎉 จัดปาร์ตี้หมูกระทะ (' + money(P.cost) + ')', { fn: 'gang', op: 'gdparty' }, 'primary', !!P.why) + (P.why ? `<div class="sub">${esc(P.why)}</div>` : '<div class="sub">สมาชิกที่เข้าฐานระหว่างปาร์ตี้ 30 นาที ได้เงินงาน +5% บวกคนละ 1% (สูงสุด 15%) ไปจนจบปาร์ตี้แล้วอีก 1 ชม.</div>');
}
const GDU = { sit: ['🛋️', 'นั่งพัก'], sleep: ['🛏️', 'นอนพัก'], drink: ['🥤', 'ดื่ม (30 LC)'], food: ['🍖', 'กินหมูกระทะ (40 LC)'], fun: ['🎉', 'สนุกกับเพื่อนแก๊ง'], game: ['🕹️', 'เล่นเกม (ฟรี · ได้แต้มแก๊ง)'], plan: ['🗺️', 'ดูแผนชิงย่าน'], board: ['📌', 'บอร์ดประกาศแก๊ง'], mail: ['📮', 'ส่งจดหมายถึงทั้งแก๊ง'], store: ['📦', 'เปิดโกดังแก๊ง'] };
const gdSpr = k => { const b = k.split('#')[0] === 'gw01' ? 'gi34' : k.split('#')[0]; return atlas?.sprites?.[b] ? b : b + '_rug'; };
let trayLocal = false;
function startPick() {
  trayLocal = false;
  const m = P.get(myId), r = m && areaOf(m.x, m.y);
  if (ghqHere()) { if (!window.__gdc) send({ t: 'gang', op: 'gdcat' }); closePanel(); picking = true; decoBack = true; placeMode(true);
    $('#placeBar').innerHTML = `<b>✋ จัดฐานแก๊ง</b><small>ลากของ = ย้าย · แตะของ = เลือก (กลับด้าน/เก็บ) · ของใหม่: ลากขึ้นจากแถบคลัง</small><button id="plOk" style="display:none"></button><button id="plX" style="display:none"></button><button id="plStore" style="display:none"></button>`;
    $('#placeBar').classList.remove('hidden'); $('#placeBar').classList.add('pick'); decoTray(); setTimeout(decoTray, 600);
    $('#plOk').onclick = $('#plX').onclick = $('#plStore').onclick = () => endPick(); return layoutFurniture(); }
  if (!r || !(r.rk === 'house' || r.yard) || r.house !== me.house) return toast('เข้าไปในบ้านหรือสวนของคุณก่อน แล้วค่อยจัดวาง', '🏠', false);
  closePanel(); picking = true; decoBack = true; placeMode(true);
  $('#placeBar').innerHTML = `<b>✋ จัดบ้าน</b><small>ลาก = ย้าย · แตะ = หมุน/เก็บ</small><button id="plOk" style="display:none"></button><button id="plX" style="display:none"></button><button id="plStore" style="display:none"></button>`;
  $('#placeBar').classList.remove('hidden'); $('#placeBar').classList.add('pick');   // a small hint that fades away
  decoTray(); setTimeout(decoTray, 600);   // again once the server has the last piece down
  $('#plOk').onclick = $('#plX').onclick = () => endPick();
  $('#plStore').onclick = () => { endPick(); openPanel({ kind: 'homedeco' }); };
  layoutFurniture();
}
// 📦 the storage tray along the bottom while arranging: tap a piece to hold it, or drag it straight into the room
let trayTouch = false;
function decoTray() {
  let el = $('#decoTray'); if (!el) { el = document.createElement('div'); el.id = 'decoTray'; el.className = 'hidden'; document.body.appendChild(el); }
  const gq = ghqHere(), h = gq ? [] : wd?.houses?.[me?.house], m = P.get(myId), r = m && areaOf(m.x, m.y);
  if (!(picking || placing && !placing.brush) || !h || !r) { el.classList.add('hidden'); return; }
  el.classList.toggle('store', !picking);
  if (!picking) {   // a piece in hand: one row of big buttons (drag the piece onto 📦 to put it away)
    el.dataset.h = ""; el.innerHTML = `<button class="dtA ok" data-a="plOk">✓<small>วาง</small></button>${G.shop.furniture[fbase(placing.k)]?.rot ? '<button class="dtA" data-a="rot">🔄<small>หมุน 4 ทิศ</small></button>' : '<button class="dtA" data-a="rot">↔️<small>กลับด้าน</small></button>'}<button class="dtA dtSt" data-a="plStore">📦<small>เก็บ</small></button><button class="dtA" data-a="plX">✕<small>ยกเลิก</small></button>`;
    el.classList.remove('hidden');
    el.querySelectorAll('.dtA').forEach(b => b.onclick = () => { FX.play('click'); if (b.dataset.a === 'rot') rotHeld(); else $('#' + b.dataset.a)?.click(); }); return;
  }
  const yard = !!r.yard, groups = new Map();
  if (gq) for (const k of me.gang.gd || []) { if (me.gang.gp?.[k] || /^g[gw]/.test(k) !== !!gq.gyard) continue; const b = k.split('#')[0]; (groups.get(b) || groups.set(b, []).get(b)).push(k); }
  if (gq) { const list = [...groups], html = `<button class="dtA ok dtDone">✓<small>เสร็จ</small></button><b>📦 โกดังแก๊ง</b>` + (list.length ? list.map(([b, ks]) => `<div class="dtc" data-k="${esc(ks[0])}"><canvas data-spr="${gdSpr(b)}" width="64" height="52"></canvas>${ks.length > 1 ? `<i>x${ks.length}</i>` : ''}<small>${esc(gdName(b))}</small></div>`).join('') : '<span class="dte">ของในโกดังวางหมดแล้ว · ซื้อเพิ่มที่หน้าแก๊ง → 🛋️ แต่งฐาน</span>');
    groups.clear(); for (const [b, ks] of list) groups.set(b, ks); el.classList.remove('hidden'); if (trayTouch || el.dataset.h === html) return; el.dataset.h = html; el.innerHTML = html; return trayBind(el); }
  for (const k of new Set(me.furniture || [])) { const f = G.shop.furniture[fbase(k)]; if (!f || furnPos(h, k) || (f.tile && !yard)) continue; const b = fbase(k); (groups.get(b) || groups.set(b, []).get(b)).push(k); }
  const fits = b => (G.shop.furniture[b].cat === 'garden') === yard;
  const list = [...groups].filter(([b]) => !trayLocal || fits(b)).sort((a, b) => fits(b[0]) - fits(a[0]));
  const html = `<button class="dtA ok dtDone">✓<small>เสร็จ</small></button><button class="dtA dtFilter">📦<small>${tr(trayLocal ? 'ดูทั้งหมด' : yard ? 'กรองของสวน' : 'กรองของบ้าน')}</small></button>` + (list.length ? list.map(([b, ks]) => `<div class="dtc" data-k="${esc(ks[0])}" title="${esc(G.shop.furniture[b].name)}"><canvas data-spr="${furnSpr(ks[0])}" width="64" height="52"></canvas>${ks.length > 1 ? `<i>x${ks.length}</i>` : ''}<small>${esc(G.shop.furniture[b].name)}</small></div>`).join('')
    : trayLocal ? `<span class="dte">${tr('ไม่มีของในหมวดนี้')}</span>` : '<span class="dte">คลังว่าง · ซื้อที่ร้านเฟอร์นิเจอร์</span>');
  el.classList.remove('hidden'); if (trayTouch || el.innerHTML && el.dataset.h === html) return;   // same list, or a finger on it: keep it (and its scroll)
  el.dataset.h = html; el.innerHTML = html; trayBind(el);
}
function trayBind(el) {
  const filter = el.querySelector('.dtFilter');
  if (filter) filter.onclick = () => { trayLocal = !trayLocal; decoTray(); el.scrollLeft = 0; };
  bindSpr(el); el.querySelector('.dtDone').onclick = () => { FX.play('click'); endPick(); };
  // swipe sideways = scroll the tray; drag up (or tap) = pick the piece up
  el.querySelectorAll('.dtc').forEach(c => c.onpointerdown = e => {
    e.preventDefault(); const id = e.pointerId, x0 = e.clientX, y0 = e.clientY, s0 = el.scrollLeft; let mode = ''; trayTouch = true;
    try { c.setPointerCapture(id); } catch { }
    const end = () => { c.onpointermove = c.onpointerup = c.onpointercancel = null; trayTouch = false; };
    const go = drag => { end(); FX.play('click'); startPlace(c.dataset.k); if (!drag || !placing || placing.brush) return;
      fDrag = { id, x: x0, y: y0, moved: false, drop: false, tray: 1 }; try { cv.setPointerCapture(id); } catch { } };
    c.onpointermove = ev => { if (ev.pointerId !== id) return; const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!mode && Math.hypot(dx, dy) > 8) mode = Math.abs(dx) > Math.abs(dy) * 2 ? 'scroll' : 'drag';   // only a flat sideways swipe scrolls
      if (mode === 'scroll') el.scrollLeft = s0 - dx; else if (mode === 'drag') go(true); };
    c.onpointerup = ev => { if (ev.pointerId === id) { if (mode) end(); else go(false); } };
    c.onpointercancel = end;
  });
}
function endPick() { $('#placeBar').classList.remove('pick'); picking = false; $('#decoTray')?.classList.add('hidden'); decoBack = false; $('#placeBar').classList.add('hidden'); placeMode(false); layoutFurniture(); }
function pickTap(wx, wy) {
  const m = P.get(myId), r = m && areaOf(m.x, m.y); if (!r) return;
  const fl = r.yard || r.gyard ? 9 : r.floor || 1;
  // the piece whose picture is under your finger (front-most first: the one standing lowest on screen)
  // garden plots count their crop too (it grows above the soil: tapping the plant used to miss a 1-tile soil cell), and a near miss on a phone picks the closest piece
  const tall = o => G.shop.furniture[fbase(o.k)]?.field ? o.h + 1.2 : o.h;
  const hit = myFurnHit.filter(o => o.fl === fl && wx >= o.x - o.w / 2 - .1 && wx <= o.x + o.w / 2 + .1 && wy <= o.y + .25 && wy >= o.y - tall(o)).sort((a, b) => b.y - a.y)[0]
    || myFurnHit.filter(o => o.fl === fl).map(o => [o, Math.hypot(o.x - wx, o.y - o.h / 2 - wy)]).filter(([, d]) => d < 1).sort((a, b) => a[1] - b[1])[0]?.[0];
  if (!hit) return toast('แตะที่ตัวเฟอร์นิเจอร์ที่ต้องการย้าย', '✋', false);
  FX.play('click'); picking = false; startPlace(hit.k);
}
// where a piece from storage first shows: one step in front of you, or behind you when a wall is there (it used to sit faint behind your own back)
const inFront = (y, lo, hi) => { const f = Math.round((y + 1.3) * 2) / 2; return f <= hi ? Math.max(lo, f) : clamp(Math.round((y - 1.4) * 2) / 2, lo, hi); };
function startPlace(k) {
  const m = P.get(myId), r = m && areaOf(m.x, m.y);
  { const gq = ghqHere(); if (gq) {   // 🏴 a gang HQ piece: same drag-to-move, saved on the gang
    const out = /^g[gw]/.test(k); if (out !== !!gq.gyard) return toast(out ? 'ของชิ้นนี้วางได้ในสวนแก๊งเท่านั้น' : 'ของชิ้นนี้วางได้ในห้องฐานเท่านั้น', '🏴', false);
    closePanel(); picking = false; decoBack = true; $('#decoTray')?.classList.add('hidden');
    const p0 = me.gang.gp?.[k], kind = window.__gdc?.list?.find(x => x[0] === k.split('#')[0])?.[3], [x0, y0, fw, fh] = me.gang.fit?.[gq.gyard ? 1 : 0] || [0, 0, gq.w, gq.h], bx = [x0 + 1.5, x0 + fw - 1.5, y0 + (gq.gyard ? 1.6 : kind === 'wall' ? 1.4 : 2.2), y0 + fh - (gq.gyard ? 1.6 : 1.4)];   // same edges as server/gdecor.js spot()
    placing = { g: 1, k, fl: gq.gyard ? 9 : 1, flip: +p0?.[3] || 0, bx, x: p0 ? p0[1] : clamp(Math.round((m.x - gq.x) * 2) / 2, bx[0], bx[1]), y: p0 ? p0[2] : inFront(m.y - gq.y, bx[2], bx[3]) };
    return placeBar(k); } }
  if (!r || !(r.rk === 'house' || r.yard) || r.house !== me.house) return toast('เข้าไปในบ้านหรือสวนของคุณก่อน แล้วค่อยจัดวาง', '🏠', false);
  closePanel(); picking = false; decoBack = true; $('#decoTray')?.classList.add('hidden');   // after this piece: back to tap-to-move
  if (r.yard && G.shop.furniture[fbase(k)]?.tile && furnPos(wd.houses[r.house], k)) {   // a soil tile already in the yard: pick it up and move it to another cell (or 📦 put it away)
    const p0 = furnPos(wd.houses[r.house], k);
    placing = { k, house: r.house, fl: 9, cell: true, bx: [.5, r.w - .5, 1, r.h - .5], x: Math.floor(p0[1]) + .5, y: Math.round(p0[2]) };
    return placeBar(k);
  }
  if (r.yard && G.shop.furniture[fbase(k)]?.tile) {   // soil from storage: a brush - every tap lays the next tile from storage on that cell
    placing = { k, house: r.house, fl: 9, brush: true, bx: [.5, r.w - .5, 1, r.h - .5], x: Math.floor(m.x - r.x) + .5, y: Math.floor(m.y - r.y) + 1 };
    return placeBar(k);
  }
  if (r.yard && G.shop.furniture[fbase(k)]?.sprk) {   // sprinklers sit on a grid cell
    placing = { k, house: r.house, fl: 9, cell: true, bx: [.5, r.w - .5, 1, r.h - .5], x: Math.floor(m.x - r.x) + .5, y: Math.floor(m.y - r.y) + 1 };
    return placeBar(k);
  }
  if (r.yard) {                                  // out in the yard
    const p0 = furnPos(wd.houses[r.house], k), here = p0 && p0[0] === 9;
    placing = { flip: +p0?.[3] || 0, k, house: r.house, fl: 9, bx: [.7, r.w - .7, 1.5, r.h - .8], x: here ? p0[1] : clamp(Math.round((m.x - r.x) * 2) / 2, .7, r.w - .7), y: here ? p0[2] : inFront(m.y - r.y, 1.5, r.h - .8) };
    return placeBar(k);
  }
  const vw = G.shop.furniture[fbase(k)]?.vwall || 0, y0 = vw ? vw + 1 : 1.2;   /* counted from the room's back wall */   // a vertical wall's top must stay inside the room
  const p0 = furnPos(wd.houses[r.house], k), here = p0 && p0[0] === (r.floor || 1);   // a piece already in this room starts where it stands
  const R = r.fx ? hRect(hLv(r.house)) : { x0: 0, x1: 14, y0: 0 }, fx = r.x + (r.fx || 0), fy = r.y + (r.fy || 0), Y0 = R.y0 + y0;   /* a home grown upward starts above 0 (was max(1.2, …): its new top part could not be reached) */   // 🏡 the open part of the floor
  placing = { flip: +p0?.[3] || 0, k, house: r.house, fl: r.floor || 1, bx: [R.x0 + .7, R.x1 - .7, Y0, 9.5], x: here ? p0[1] : clamp(Math.round((m.x - fx) * 2) / 2, R.x0 + 1, R.x1 - 1), y: here ? p0[2] : inFront(m.y - fy, Y0 + .3, 9.3) };
  placeBar(k);
}
function placeBar(k) {
  $('#placeBar').classList.remove('pick');
  const f = G.shop.furniture[fbase(k)];
  if (placing?.brush) {
    const left = (me.furniture || []).filter(o => G.shop.furniture[fbase(o)]?.tile && !furnPos(wd.houses[me.house], o)).length;
    $('#placeBar').innerHTML = `<b>🟫 วางแปลงดิน</b><small>แตะพื้นทีละช่อง ช่องที่ติดกันจะต่อเป็นแปลงเดียว · ในคลังเหลือ ${left} ช่อง</small><div class="pb"><button id="plOk" class="primary">✓ เสร็จ</button></div>`;
    $('#placeBar').classList.remove('hidden'); $('#plOk').onclick = () => { endPlace(); FX.play('click'); };
    layoutFurniture(); return;
  }
  placeMode(true); placing.set = !!(furnPos(wd?.houses?.[me.house] || [], k) && !placing.g) || !!(placing.g && me.gang?.gp?.[k]);   // a piece already standing starts solid; one from storage starts see-through until you tap the floor
  $('#placeBar').innerHTML = `<b>${placing.g ? '🏴 ' + esc(gdName(k)) : `${f.icon} ${esc(f.name)}`}</b><small>${placing.g ? 'ของแต่งฐานแก๊ง' : furnShort(fbase(k))} · ลากหรือแตะพื้นเพื่อเลื่อน แล้วกด ✓ วาง</small><div class="pb" style="display:none">${['⬅️', '⬆️', '⬇️', '➡️'].map((a, i) => `<button data-nud="${i}">${a}</button>`).join('')}<button id="plOk" class="primary">✓ วาง</button><button id="plStore">📦 เก็บ</button><button id="plX">✕</button></div>`;
  $('#placeBar').classList.remove('hidden');
  $('#placeBar').querySelectorAll('[data-nud]').forEach(b => b.onclick = () => { const d = [[-.25, 0], [0, -.25], [0, .25], [.25, 0]][+b.dataset.nud]; placing.x = clamp(placing.x + d[0], placing.bx[0], placing.bx[1]); placing.y = clamp(placing.y + d[1], placing.bx[2], placing.bx[3]); layoutFurniture(); });
  $('#plOk').onclick = () => { const bad = placeBad(); if (bad) { FX.play('fail'); return toast(bad, '🧱', false); } send(placing.g ? { t: 'gang', op: 'gdput', k, x: placing.x, y: placing.y, flip: placing.flip } : { t: 'hplace', k, fl: placing.fl, x: placing.x, y: placing.y, flip: placing.flip }); endPlace(); FX.play('click'); };
  $('#plStore').onclick = () => { send(placing.g ? { t: 'gang', op: 'gdstore', k } : { t: 'hplace', k, store: 1 }); endPlace(); };
  $('#plX').onclick = () => endPlace();
  $('#placeBar').classList.add('hidden'); decoBtns();   // ✓ ✕ 🔄 sit on the piece itself (user 14 Dec)
  layoutFurniture();
}
function endPlace() { placing = null; $('#decoTray')?.classList.add('hidden'); $('#placeBar').classList.add('hidden'); decoBtns(); placeMode(false); layoutFurniture();
  if (decoFromPanel) { decoFromPanel = false; decoBack = false; return openPanel({ kind: 'homedeco' }); }   // back to the list, like a shop
  if (decoBack) startPick(); }
// 🏠 จัดบ้าน works only inside your own home/yard: step out (or get teleported out) and the list / the piece in hand closes at once (user 15 Dec)
const inMyHome = () => { const m = P.get(myId), r = m && areaOf(m.x, m.y); return !!(r && (r.rk === 'house' || r.yard) && r.house === me?.house && me.house >= 0); };
function decoGuard() {
  if (inMyHome()) return;
  if (panel?.kind === 'homedeco' || panel?.kind === 'myhome') closePanel();
  if (placing && !placing.g) { decoFromPanel = false; decoBack = false; endPlace(); }
  if (picking && !ghqHere()) endPick();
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
// while arranging: the big buttons bottom-right turn into the tools (✓ instead of run, ✕ instead of rest, 🔄 on the action button, 📦 instead of the bag)
const PLACE_BTN = { runBtn: ['✓', 'วาง', () => $('#plOk')?.click()], restBtn: ['✕', 'ยกเลิก', () => $('#plX')?.click()], bagBtn: ['📦', 'เก็บ', () => $('#plStore')?.click()] };
function placeMode(on) {
  document.body.classList.toggle('placing', on);
  const PL = { runBtn: 'เสร็จ', restBtn: 'ออก', bagBtn: 'คลังของ' };
  for (const [id, [ic, lb0]] of Object.entries(PLACE_BTN)) {
    const b = $('#' + id); if (!b) continue; const lb = picking ? PL[id] : lb0;
    if (on) { if (b.dataset.orig == null) b.dataset.orig = b.innerHTML; b.innerHTML = `<span>${ic}</span><small>${lb}</small>`; }
    else if (b.dataset.orig != null) { b.innerHTML = b.dataset.orig; delete b.dataset.orig; }
  }
  if (!on) { actIconKey = ''; if (me) $('#restBtn').innerHTML = me.pose === 'rest' ? '<span>🧍</span><small>ลุก</small>' : '<span>😌</span><small>พัก</small>'; }
  send({ t: 'decor', on: !!on });   // stats hold still while you decorate
}
for (const id of Object.keys(PLACE_BTN)) $('#' + id).addEventListener('click', e => { if (!placing && !picking) return; e.stopImmediatePropagation(); e.preventDefault(); FX.play('click'); PLACE_BTN[id][2](); }, true);
$('#actBtn').addEventListener('pointerdown', e => { if (picking) { e.stopImmediatePropagation(); e.preventDefault(); return; } if (!placing) return; e.stopImmediatePropagation(); e.preventDefault(); FX.play('click'); rotHeld(); }, true);
function rotHeld() { if (!placing || placing.brush) return; placing.flip = G.shop.furniture[fbase(placing.k)]?.rot ? (placing.flip + 1) % 4 : placing.flip ? 0 : 1; layoutFurniture(); }
$('#actBtn').addEventListener('pointerup', e => { if (placing || picking) { e.stopImmediatePropagation(); } }, true);
function nextSoil(skip) {                       // the next soil tile still in storage
  const h = wd?.houses?.[me.house]; if (!h) return null;
  return (me.furniture || []).find(o => o !== skip && G.shop.furniture[fbase(o)]?.tile && !furnPos(h, o)) || null;
}
function placeTap(wx, wy) {
  const r = placing.g ? ghqHere() : AREA[placing.fl === 9 ? `yard${placing.house}` : `r_house${placing.house}` + (placing.fl > 1 ? `_f${placing.fl}` : '')]; if (!r) return;
  if (placing.brush) {
    const cx = Math.floor(wx - r.x), cy = Math.floor(wy - r.y);
    send({ t: 'hplace', k: placing.k, fl: 9, x: cx + .5, y: cy + 1 }); FX.play('click');
    const nk = nextSoil(placing.k); if (!nk) { toast('วางแปลงดินครบแล้ว ซื้อเพิ่มได้ที่ร้านเฟอร์นิเจอร์ (แท็บสวน)', '🟫'); return endPlace(); }
    placing.k = nk; placing.x = cx + 1.5; placing.y = cy + 1; placeBar(nk); return;
  }
  placing.set = true; decoBtns();
  if (placing.cell) { placing.x = clamp(Math.floor(wx - r.x) + .5, placing.bx[0], placing.bx[1]); placing.y = clamp(Math.floor(wy - r.y) + 1, placing.bx[2], placing.bx[3]); return layoutFurniture(); }
  const fx = r.x + (r.fx || 0), fy = r.y + (r.fy || 0);
  placing.x = clamp(Math.round((wx - fx) * 4) / 4, placing.bx[0], placing.bx[1]); placing.y = clamp(Math.round((wy - fy + .3) * 4) / 4, placing.bx[2], placing.bx[3]); layoutFurniture();
}
// can the piece in hand stand here? not poking into the room's walls, and not through a partition wall (nor a wall through furniture)
const FLATF = sp => /rug|mat|carpet/.test(sp || '');
function placeBad() {
  if (!placing || placing.brush) return '';
  const f = G.shop.furniture[fbase(placing.k)], sp = furnView(placing.k, placing.flip)[0], a = atlas?.sprites?.[sp]; if (!f || !a) return '';
  const hw = a[2] / atlas.tile / 2 - .12, isWall = f.cat === 'wall', h = wd?.houses?.[placing.house]; if (!h) return '';
  if (placing.fl !== 9) { const r = AREA[`r_house${placing.house}` + (placing.fl > 1 ? `_f${placing.fl}` : '')], E = r?.fx ? hRect(hLv(placing.house)) : null;   // big rooms: x counts from the open floor (r.fx), its walls are the floor's edges (was 1 / r.w-1 from the room: a strip by the left wall was refused)
    if (r && (E ? placing.x - hw < E.x0 - .05 || placing.x + hw > E.x1 + .05 : placing.x - hw < 1 - .05 || placing.x + hw > r.w - 1 + .05)) return 'วางทะลุกำแพงไม่ได้ ขยับเข้ามาในห้องอีกนิด'; }
  if (FLATF(sp)) return '';
  if (placing.cell) { const cx = Math.floor(placing.x), cy = Math.round(placing.y) - 1;
    return h[2].some(k => k !== placing.k && furnPos(h, k)?.[0] === 9 && (G.shop.furniture[fbase(k)]?.tile || G.shop.furniture[fbase(k)]?.sprk) && Math.floor(furnPos(h, k)[1]) === cx && Math.round(furnPos(h, k)[2]) - 1 === cy) ? 'ช่องนี้มีแปลงดินหรือสปริงเกลอร์อยู่แล้ว' : ''; }
  for (const k of h[2]) {
    if (k === placing.k) continue; const g = G.shop.furniture[fbase(k)], p = furnPos(h, k); if (!g || !p || p[0] !== placing.fl) continue;
    const gs = furnView(k, p[3])[0]; if ((g.cat === 'wall') === isWall || FLATF(gs)) continue;          // walls may meet walls; rugs lie under anything
    const b = atlas?.sprites?.[gs]; if (!b) continue; const ow = b[2] / atlas.tile / 2 - .12;
    if (Math.abs(p[1] - placing.x) < hw + ow && Math.abs(placing.y - p[2]) < .6) return isWall ? `ผนังทะลุ${g.name}ไม่ได้ ย้ายของออกก่อนหรือวางที่อื่น` : 'วางทะลุกำแพงไม่ได้ ขยับออกจากผนังกั้นห้องก่อน';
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
