'use strict';
// 🛋️ จัดบ้าน = the room itself, with one row of things along the bottom (user-set 25 Dec: no window over the room any more, like in any farming game).
// Swipe the row; tap a card or drag it up = that piece is in your hand. Tap or drag anything that stands in the room = move it. Drag the floor = look around (`decoPan`, input.js).
// With a piece in hand the row folds into one line: put it away / sell it back (dropping the piece on that line puts it away too); ✓ on the piece = back to the row, at the same place.
// The same strip arranges the gang base. Growing the home stays a window (myhome.js). Look = public/css/decoview.css
// (part of game.js: the server puts this file back at its `//#part decoview.js` line)
const HD_CAT = [['basic', 'พื้นฐาน'], ['live', 'นั่งเล่น'], ['bed', 'ห้องนอน'], ['kitchen', 'ครัว'], ['bath', 'ห้องน้ำ'], ['deco', 'ของแต่ง'], ['fun', 'บันเทิง'], ['wall', 'กั้นห้อง'], ['garden', 'สวน']];
const hdCat = k => { const c = G.shop.furniture[fbase(k)]?.cat || 'basic'; return c === 'starter' ? 'bed' : HD_CAT.some(x => x[0] === c) ? c : 'basic'; };   // the home's own bed is a bedroom piece
const hdTabs = on => fkTabBar([['deco', '', 'ของในบ้าน', { fn: 'open', kind: 'homedeco', set: { ht: 'box' } }], ['style', '', 'พื้นและผนัง', { fn: 'open', kind: 'homedeco', set: { ht: 'floor' } }], ['grow', '', 'ขยายบ้าน', { fn: 'open', kind: 'myhome' }]], on);
// away from home there is nothing to arrange: how to get there (at home openPanel leads to the strip, panels.js)
function homeDecoHtml() {
  const h = wd?.houses?.[me.house], n = h ? hdOwn().filter(k => !furnPos(h, k)).length : 0;
  return `<h2>จัดบ้าน</h2><div class="fk hd">${fkName('จัดบ้าน')}<div class="hdE"><b>${me.house < 0 ? 'ยังไม่มีบ้าน' : n ? `มีของรอวาง ${n} ชิ้น` : 'วางของครบทุกชิ้นแล้ว'}</b><p>${me.house < 0 ? 'รับบ้านกระท่อมฟรีได้ที่คุณจิ๋ม' : 'เข้าไปในบ้านหรือสวนของคุณก่อน แล้วจัดในห้องได้เลย'}</p><div class="fkBt">${me.house < 0 ? B('พาไปหาคุณจิ๋ม', { fn: 'guide', key: 'estate' }, 'primary') : B('พากลับบ้าน', { fn: 'hdHome' }, 'primary')}</div></div></div>`;
}
FN.hdHome = () => { closePanel(); goHome(); };
// tab: box = still in storage, out = standing somewhere, floor, wall · cat = the shelf · cam = where you look while arranging (null = at yourself) · to = the view glides there
const DT = { on: false, tab: 'box', cat: 'all', x: {}, n: {}, lift: 0, cam: null, to: null, drag: false };
const hdOwn = () => [...new Set(['sbed', ...(me.furniture || []), ...(me.keep || [])])].filter(k => G.shop.furniture[fbase(k)]);
const dtHome = (r, h) => { const own = hdOwn(); return { box: own.filter(k => !furnPos(h, k)), out: own.filter(k => furnPos(h, k)), base: fbase, name: b => G.shop.furniture[b].name, spr: furnSpr, cat: hdCat, here: k => furnPos(h, k)?.[0] === (r.yard ? 9 : r.floor || 1),
  sort: (x, y) => { const fits = b => (hdCat(b) === 'garden') === !!r.yard; return fits(y) - fits(x) || furnGrade(G.shop.furniture[y]) - furnGrade(G.shop.furniture[x]); } }; };   // what belongs where you stand comes first
const dtGang = g => { const own = (me.gang.gd || []).filter(k => /^g[gw]/.test(k) === !!g.gyard), at = k => !!me.gang.gp?.[k]; return { box: own.filter(k => !at(k)), out: own.filter(at), base: k => k.split('#')[0], name: gdName, spr: gdSpr, here: () => true, sort: () => 0 }; };
function dtRow(r, g) {
  const D = g ? dtGang(g) : dtHome(r, wd.houses[me.house]), style = !g && r.rk === 'house', tabs = [['box', 'ของ', D.box.length], ...(style ? [['floor', 'พื้น'], ['wall', 'ผนัง']] : []), ['out', 'วางแล้ว', D.out.length], ...(r.yard && !g ? [['hens', 'ไก่']] : []), ...(g ? [] : [['grow', 'ขยายบ้าน']])];
  if (!tabs.some(t => t[0] === DT.tab)) DT.tab = 'box';
  let chips = '', row;
  if (DT.tab === 'floor' || DT.tab === 'wall') { const isF = DT.tab === 'floor', fl = r.floor || 1, now = houseStyle({ house: me.house, floor: fl })[isF ? 0 : 1], defs = isF ? G.shop.hfloors : G.shop.hwalls, have = (isF ? me.hfl : me.hwl) || [];
    row = Object.keys(defs).filter(id => !defs[id].price || have.includes(id)).map(id => `<button class="dtc${id === now ? ' on' : ''}" data-st="${id}"><span>${styleThumb(isF, id)}</span><small>${esc(defs[id].name)}</small></button>`).join('') + '<button class="dcoS" data-a="shop">ซื้อแบบอื่น</button>'; }
  else { const by = new Map(); for (const k of D[DT.tab]) { const b = D.base(k); (by.get(b) || by.set(b, []).get(b)).push(k); }   // the same piece bought several times shows once
    const cats = D.cat && by.size > 12 ? HD_CAT.map(([k, t]) => [k, t, [...by.keys()].filter(b => D.cat(b) === k).length]).filter(c => c[2]) : [], cat = cats.length > 1 && cats.some(c => c[0] === DT.cat) ? DT.cat : 'all';
    if (cats.length > 1) chips = `<div class="dtF">${[['all', 'ทั้งหมด'], ...cats].map(([k, t]) => `<button data-c="${k}"${cat === k ? ' class="on"' : ''}>${t}</button>`).join('')}</div>`;
    const L = [...by].filter(([b]) => cat === 'all' || D.cat(b) === cat).sort(([x], [y]) => D.sort(x, y));
    row = L.map(([b, ks]) => { ks.sort((x, y) => D.here(y) - D.here(x)); return `<button class="dtc" data-k="${esc(ks.join(' '))}"><span><canvas data-spr="${D.spr(ks[0])}" width="72" height="58"></canvas>${ks.length > 1 ? `<u>${ks.length}</u>` : ''}</span><small>${esc(D.name(b))}</small></button>`; }).join('')
      || `<p>${DT.tab === 'out' ? 'ยังไม่ได้วางอะไรเลย' : 'วางของครบทุกชิ้นแล้ว'}</p>${DT.tab === 'box' && !g ? '<button class="dcoS" data-a="shop">ไปร้านเฟอร์นิเจอร์</button>' : ''}`; }
  return `<div class="dtT"><nav>${tabs.map(([k, t, n]) => `<button data-t="${k}"${DT.tab === k ? ' class="on"' : ''}>${t}${n === undefined ? '' : `<u>${n}</u>`}</button>`).join('')}</nav>${chips}<button class="dtO" data-a="done">เสร็จ</button></div><div class="dtL">${row}</div>`;
}
const hdSoil = h => hdOwn().filter(k => G.shop.furniture[fbase(k)].tile && furnPos(h, k) && !h[10]?.[k]?.[0]);   // soil cells with nothing growing in them
// the line under a piece in hand
function dtHand() {
  const k = placing.k, g = placing.g, h = !g && wd.houses[me.house], f = !g && G.shop.furniture[fbase(k)], out = g ? me.gang?.gp?.[k] : furnPos(h, k), crop = h && h[10]?.[k]?.[0];
  if (placing.brush) return `<div class="dcoH"><span><b>แตะพื้นทีละช่อง</b><small>เหลือดินอีก ${hdOwn().filter(o => G.shop.furniture[fbase(o)].tile && !furnPos(h, o)).length} ช่อง</small></span><button class="dtO" data-a="plOk">เสร็จ</button></div>`;
  return `<div class="dcoH"><span><b>${esc(g ? gdName(k) : f.name)}</b><small>${crop ? 'ถ้าเก็บดินช่องนี้ ผักที่ปลูกไว้จะหายไป' : out ? 'ลากไปที่ใหม่ หรือลากมาตรงนี้เพื่อเก็บ' : 'ลากหรือแตะพื้นตรงที่อยากวาง'}</small></span>${out && f?.tile && hdSoil(h).length > 1 ? '<button data-a="soil">เก็บหมด</button>' : ''}${f?.py && !f.big ? '<button data-a="bag">ใส่กระเป๋า</button>' : ''}${out ? '<button class="dtSt" data-a="plStore">เก็บ</button>' : f?.multi ? '<button data-a="sell">ขายคืน</button>' : ''}</div>`;
}
function decoTray() {
  let el = $('#decoTray');
  if (!el) { el = document.createElement('div'); el.id = 'decoTray'; document.body.appendChild(el); dtBind(el); }
  const g = ghqHere(), m = P.get(myId), r = m && areaOf(m.x, m.y), on = !!r && !!(picking || placing) && !!(g || inMyHome() && wd?.houses?.[me.house]);
  document.body.classList.toggle('hdt', on); el.classList.toggle('hidden', !on); if (!on) { el._h = ''; return; }
  if (DT.drag) return;   // a card is on its way up: leave the row alone under the finger
  const html = placing ? dtHand() : dtRow(r, g), key = placing ? '' : DT.tab + DT.cat, L = q => el.querySelector(q)?.scrollLeft || 0;
  if (el._h === html) return;
  if (el._k) { DT.x[el._k] = L('.dtL'); DT.x.nav = L('nav'); DT.x.f = L('.dtF'); }
  el._h = html; el._k = key; el.innerHTML = html; bindSpr(el);
  if (key) for (const [q, x] of [['.dtL', DT.x[key]], ['nav', DT.x.nav], ['.dtF', DT.x.f]]) { const e = el.querySelector(q); if (e && x) e.scrollLeft = x; }
  if (key) { DT.lift = el.offsetHeight; document.body.style.setProperty('--dth', DT.lift + 'px'); }   // the view stays put while the row folds
}
function dtTake(ks, drag) {   // a card: into the hand (a kind you own several of: another one with every tap)
  const L = ks.split(' '), k = DT.tab === 'out' ? L[(DT.n[ks] = (DT.n[ks] ?? -1) + 1) % L.length] : G.shop.furniture[fbase(L[0])]?.tile && nextSoil() || L[0];
  FX.play('click'); if (drag) { DT.drag = true; $('#decoTray').classList.add('drag'); try { cv.setPointerCapture(drag.id); } catch { } }
  startPlace(k); if (!placing) return dtDrop();
  if (drag && !placing.brush) return fDrag = { ...drag, moved: true, tray: 1 };
  dtDrop(); const a = placing.set && !placing.g && holdSpot(); if (a) DT.to = { x: a.x, y: a.y - 1 };   // it stands somewhere in the room already: look there
}
const dtDrop = () => { DT.drag = false; $('#decoTray').classList.remove('drag'); decoTray(); };
function dtBind(el) {
  el.addEventListener('wheel', e => { const L = e.target.closest?.('.dtL,.dtF,nav'); if (L && !e.deltaX) { L.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  // sideways = the browser scrolls the row (touch-action: pan-x); up = the card comes along; a mouse pulls the row sideways too
  el.addEventListener('pointerdown', e => { const c = e.target.closest('.dtc'), L = e.target.closest('.dtL'); el._mv = 0; if (!L || e.button > 0) return;
    const id = e.pointerId, x0 = e.clientX, y0 = e.clientY, s0 = L.scrollLeft, mouse = e.pointerType === 'mouse';
    const off = () => { removeEventListener('pointermove', go); removeEventListener('pointerup', off); removeEventListener('pointercancel', off); };
    const go = ev => { if (ev.pointerId !== id) return; const dx = ev.clientX - x0, dy = ev.clientY - y0;
      if (!el._mv && c?.dataset.k && dy < -9 && -dy > Math.abs(dx) * .7) { el._mv = 1; off(); return dtTake(c.dataset.k, { id, x: x0, y: y0 }); }
      if (mouse && (el._mv || Math.abs(dx) > 6)) { el._mv = 1; L.scrollLeft = s0 - dx; } };
    addEventListener('pointermove', go); addEventListener('pointerup', off); addEventListener('pointercancel', off); });
  el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || el._mv) return; const d = b.dataset, tab = t => { DT.tab = t; decoTray(); };
    if (d.k) return dtTake(d.k);
    FX.play('click');
    if (d.t === 'hens') { endPick(); return openPanel({ kind: 'hens' }); }   // 🐔 henview.js
    if (d.t === 'grow') { endPick(); return openPanel({ kind: 'myhome' }); }
    if (d.t) return tab(d.t);
    if (d.c) { DT.cat = d.c; return decoTray(); }
    if (d.st) { const r = areaOf(P.get(myId).x, P.get(myId).y); el.querySelectorAll('.dtc').forEach(o => o.classList.toggle('on', o === b)); return send({ t: 'hstyle', fl: r?.floor || 1, [DT.tab]: d.st }); }
    if (d.a === 'done') return endPick();
    if (d.a === 'shop') { endPick(); return FN.guide({ key: 'furnshop' }); }
    if (d.a === 'soil') { const L = hdSoil(wd.houses[me.house]); for (const k of L) hdPut(k, [0]); toast(`เก็บดินแล้ว ${L.length} ช่อง ช่องที่มีผักยังอยู่`, '🟫'); return endPlace(); }
    if (d.a === 'bag') { const k = placing.k; send({ t: 'plush', op: 'bag', k }); me.furniture = (me.furniture || []).filter(x => x !== k); return endPlace(); }
    if (d.a === 'sell') { const k = placing.k, f = G.shop.furniture[fbase(k)]; return popup(`ขาย <b>${esc(f.name)}</b> คืนไหม?<br><small>ได้คืนครึ่งหนึ่งของราคาที่ซื้อ</small>`, [['ขายคืน 1 ชิ้น', 'warn', () => { send({ t: 'hplace', k, del: 1 }); me.furniture = me.furniture.filter(x => x !== k); if (placing?.k === k) endPlace(); }], ['ไม่ขาย', '', () => { }]]); }
    $('#' + d.a)?.click(); });
}
// 🎥 where you look while arranging: the floor under your finger moves the view; a piece dragged to the edge of the screen pulls it along
const decoCam = () => { const c = camera(); return DT.cam || (DT.cam = { x: (c.x + VW / 2) / TS, y: (c.y + VH / 2 - camLift) / TS, mx: P.get(myId).rx, my: P.get(myId).ry }); };
function decoPan(dt) {
  if (DT.to) { const c = decoCam(), k = Math.min(1, dt * 7); c.x += (DT.to.x - c.x) * k; c.y += (DT.to.y - c.y) * k; if (Math.hypot(DT.to.x - c.x, DT.to.y - c.y) < .1 || (DT.t = (DT.t || 0) + dt) > 1) { DT.to = null; DT.t = 0; } }
  const d = fDrag; if (!d || d.pan || !d.moved || !placing || d.cx === undefined) return;
  const e = 44, top = 70, low = VH - ($('#decoTray')._k ? DT.lift : 64), side = (v, a, b) => v < a + e ? Math.max(-1, (v - a - e) / e) : v > b - e ? Math.min(1, (v - b + e) / e) : 0;
  if (d.tray && !d.in) { if (d.cy < low - e) d.in = true; else return; }   // still coming up from the row
  const vx = side(d.cx, 0, VW), vy = d.cy > low ? 0 : side(d.cy, top, low); if (!vx && !vy) return;
  DT.to = null; const c = decoCam(); c.x += vx * 8 * dt; c.y += vy * 8 * dt; fDragTo(d.cx, d.cy);
}
