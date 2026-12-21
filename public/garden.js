'use strict';
// 🌱 soil beds and the vegetable bed card
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part garden.js` line, inside game.js's wrapper)
// soil autotile: grass shows on each side that has no soil next to it (see tools/add_soil.py for the piece order)
// the connected bed of soil tiles a tile belongs to (same rule as the server)
// 🌱 standing by your vegetable bed: a card with the crop's details on the left and hexagon buttons round your character
// (harvest / water / plant the whole bed / choose a crop), like the field menus in big farming games
const TAGQ = []; let FARM_TAGS = true; try { FARM_TAGS = localStorage.getItem('lt_ftags') !== '0'; } catch { }
let farmLast = ''; try { farmLast = localStorage.getItem('lt_fcrop') || ''; } catch { }
function farmHud() {
  let el = $('#farmHud'); const n = near, h = n?.type === 'yfield' && n.tile && n.house === me?.house ? wd?.houses?.[me.house] : null;
  if (!h || panel || placing || picking) { if (el) el.classList.add('hidden'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'farmHud'; el.className = 'hidden'; document.body.appendChild(el);
    el.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; FX.play('click'); const k = el.dataset.k, op = b.dataset.f;
      if (op === 'pick') return openPanel({ kind: 'yfield', st: near.id });
      if (op === 'plant') { if (!farmLast || !G.crops[farmLast]) return openPanel({ kind: 'yfield', st: near.id }); return send({ t: 'yfarm', k, op: 'plant', crop: farmLast, all: 1 }); }
      if (op === 'tags') { FARM_TAGS = !FARM_TAGS; try { localStorage.setItem('lt_ftags', FARM_TAGS ? '1' : '0'); } catch { } return farmHud(); }
      send({ t: 'yfarm', k, op, all: 1 }); }); }
  const k = n.k, cr = h[10] || {}, bed = soilBedOf(h, k), now = Date.now() + clockOff, pl = cr[k];
  const empty = bed.filter(o => !cr[o]).length, ripe = bed.filter(o => cr[o] && cr[o][1] <= now).length, dry = bed.filter(o => cr[o] && cr[o][2] === 0 && cr[o][1] > now).length;
  const it = pl && G.items[pl[0]], left = pl ? pl[1] - now : 0, c = pl && G.crops[pl[0]];
  const mm = ms => ms <= 0 ? 'พร้อมเก็บเกี่ยว' : ms < 60e3 ? `${Math.ceil(ms / 1000)} วินาที` : `${Math.floor(ms / 60e3)} นาที ${Math.round(ms % 60e3 / 1000)} วิ`;
  const card = pl ? `<div class="fcHead"><span>${it.icon}</span><b>${esc(it.name)}</b></div><div class="fcRows">
      <span>สถานะ</span><b class="${left <= 0 ? 'ok' : ''}">${left <= 0 ? '✅ สุกแล้ว' : '🌱 กำลังโต'}</b>
      <span>เก็บเกี่ยวได้ใน</span><b>${mm(left)}</b>
      <span>น้ำ</span><b class="${pl[2] === 0 && left > 0 ? 'bad' : ''}">${left <= 0 ? '—' : pl[2] === 0 ? '💧 ต้องรดน้ำ (โตช้าลงครึ่งหนึ่ง)' : 'เพียงพอ'}</b>
      <span>สภาพอากาศ</span><b>${wd?.ev?.id === 'rain' ? '🌧️ ฝนตก (รดน้ำให้เอง)' : wd?.ev?.id === 'drought' ? '☀️ แล้ง (โตช้า)' : '⛅ ปกติ'}</b>
      <span>ผลผลิต</span><b>${c ? `${c.min}–${c.max} ต่อช่อง` : '1–2 ต่อช่อง'}</b></div>`
    : `<div class="fcHead"><span>🟫</span><b>แปลงดินว่าง</b></div><div class="fcRows"><span>แปลงนี้</span><b>${bed.length} ช่อง</b><span>ว่าง</span><b>${empty} ช่อง</b></div>`;
  const hx = [ripe && ['harvest', '🧺', `เก็บ ${ripe}`], pl && pl[2] === 0 && left > 0 && me.inv?.wcan > 0 && ['water', '💧', 'รดน้ำ'], empty && ['plant', '🌱', farmLast && G.crops[farmLast] ? `ปลูก${G.items[farmLast].name} ${empty}` : `ปลูก ${empty}`], ['pick', '📋', 'เลือกพืช'], ['tags', '🏷️', FARM_TAGS ? 'ซ่อนป้าย' : 'แสดงป้าย']].filter(Boolean);
  const sig = card + hx.map(x => x.join()).join('|');
  el.dataset.k = k;   // the tile you stand by now (a long bed looks the same tile to tile, so the sig may not change)
  if (el.dataset.sig !== sig) { el.dataset.sig = sig;
    el.innerHTML = `<div class="fCard">${card}</div><div class="fHex">${hx.map(([op, ic, lb], i) => `<button data-f="${op}" class="hx h${i}"><span>${ic}</span><small>${esc(lb)}</small></button>`).join('')}</div>`; }
  const m = P.get(myId); if (m) { const cm = camera(); el.style.setProperty('--px', Math.round(m.rx * TS - cm.x) + 'px'); el.style.setProperty('--py', Math.round(m.ry * TS - cm.y - TS * .7) + 'px'); }
  el.classList.remove('hidden');
}
setInterval(() => { try { if (G && me && (near?.type === 'yfield' || $('#farmHud'))) farmHud(); } catch (e) { } }, 250);
// ⛏️ dig: standing on grass in your own unlocked yard, a button by your feet turns that cell into soil (needs the hoe, bought once)
function digCell() {
  const A = drawArea, m = P.get(myId); if (!A?.yard || A.house !== me?.house || !m || panel || placing || picking) return null;
  if (near?.type === 'yfield' && near.tile) return null;
  const v = DIG_DIR[m.view] || DIG_DIR.down, cx = Math.floor(m.x - A.x) + v[0], cy = Math.floor(m.y - A.y) + v[1];   // ⛏️ the cell in front of you
  if (!(cx + .5 >= .7 && cx + .5 <= G.yard.w - .7 && cy + 1 >= 1.5 && cy + 1 <= G.yard.h - .8)) return null;
  const z = Math.max(0, Math.min(2, Math.floor((cx + .5 - 1) / G.yard.zw))) + 3 * Math.max(0, Math.min(2, Math.floor((cy + .5 - 1) / G.yard.zh)));
  if (!yzOpen(A.house, z) || tileAt(A.x + cx, A.y + cy) !== '.') return null;   // grass only
  const h = wd?.houses?.[A.house]; if (h) for (const k of h[2]) { const p = furnPos(h, k), f = G.shop.furniture[fbase(k)]; if (p && p[0] === 9 && (f?.tile || f?.sprk) && Math.floor(p[1]) === cx && Math.round(p[2]) - 1 === cy) return null; }
  return { x: A.x + cx, y: A.y + cy };
}
// ✋ the farm tool in your hand (from the bag): the big action button digs (hoe) or waters (can)
let heldTool = '', heldHead = 0; try { heldTool = localStorage.getItem('lt_held') || ''; heldHead = +localStorage.getItem('lt_heldH') || 0; } catch { }   // 🙌 heldHead: carried on the head
const holdSet = (k, h = 0) => { heldTool = k; heldHead = k && h ? 1 : 0; try { localStorage.setItem('lt_held', k); localStorage.setItem('lt_heldH', heldHead); } catch { } };
FN.holdTool = m => { const h = m.head ? 1 : 0, on = heldTool !== m.item || heldHead !== h, it = G.items[m.item]; holdSet(on ? m.item : '', h); send({ t: 'hold', item: on ? m.item : '', head: h }); closePanel(); toast(on ? (it?.hold ? tr(`ถือ${it?.name || ''}แล้ว · กดปุ่มใหญ่เพื่อใช้`) : h ? tr(`ทูน${it?.name || ''}ไว้บนหัวแล้ว · ทุกคนเห็น`) : tr(`ถือ${it?.name || ''}แล้ว · ทุกคนเห็นของในมือ`)) : tr('เก็บเข้ากระเป๋าแล้ว'), it?.icon || (h ? '🙌' : '✋')); };
let heldSyncT = 0;   // ✋ the server forgets the hand on reconnect: tell it again (what's in the hand is kept on this device)
setInterval(() => { const mp = typeof P !== 'undefined' && P.get(myId); if (!mp || !me) return; if (heldTool && !(me.inv?.[heldTool] > 0)) holdSet(''); if (((mp.hd || '') !== heldTool || (mp.hh || 0) !== (heldTool ? heldHead : 0)) && performance.now() - heldSyncT > 4000) { heldSyncT = performance.now(); send({ t: 'hold', item: heldTool, head: heldHead }); } }, 1500);
let DIGC = null;
function heldAct() {
  if (heldTool && !(me?.inv?.[heldTool] > 0)) holdSet('');
  if (heldTool === 'hoe') { if (!FARMT.hoe_down) ['down', 'up', 'left', 'right'].forEach(d => ftImg('hoe_' + d));   // 🪓 load the hoe art once a hoe is in hand
    DIGC = digCell(); return DIGC && { ico: '⛏️', lbl: 'ขุดดิน', run: () => { if (!digBusy()) send({ t: 'yfarm', op: 'dig', dir: P.get(myId)?.view || 'down' }); } }; }
  DIGC = null;
  if (heldTool === 'wcan' && !FARMT.can_down) ['down', 'up', 'left', 'right'].forEach(d => ftImg('can_' + d)), [0, 1, 2, 3].forEach(i => ftImg('can_pour_' + i));   // 🚿 load the can art once in hand
  if (heldTool === 'wcan' && near?.type === 'yfield' && near.tile && near.house === me?.house) {
    const pl = wd?.houses?.[me.house]?.[10]?.[near.k];
    if (pl && pl[2] === 0 && pl[1] > Date.now() + clockOff) return { ico: '🚿', lbl: 'รดน้ำ', run: () => send({ t: 'yfarm', k: near.k, op: 'water' }) };
  }
  return null;
}
setInterval(() => { try { if (G && me) heldAct(); } catch (e) { } }, 200);
// ✨ four-point stars that fade in and out one after another (ripe crops)
function cropSparkle(cx, cy, t, seed) {
  ctx.save();
  for (let j = 0; j < 3; j++) {
    const ph = ((t / 900 + j / 3 + seed * .137) % 1), a = Math.sin(ph * Math.PI); if (a < .05) continue;
    const r = ((seed * 31 + j * 97) % 100) / 100, x = cx + (r - .5) * TS * .8, y = cy - TS * (.15 + ((seed * 17 + j * 53) % 100) / 100 * .45) - ph * TS * .12, z = TS * (.05 + .07 * a);
    ctx.globalAlpha = a; ctx.fillStyle = '#fff6c2';
    ctx.beginPath(); ctx.moveTo(x, y - z); ctx.lineTo(x + z * .28, y - z * .28); ctx.lineTo(x + z, y); ctx.lineTo(x + z * .28, y + z * .28); ctx.lineTo(x, y + z); ctx.lineTo(x - z * .28, y + z * .28); ctx.lineTo(x - z, y); ctx.lineTo(x - z * .28, y - z * .28); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
  }
  ctx.restore();
}
// 🧺 "+2 🥕 แครอท" rising from each harvested cell (server sends t:'hvst'), a few at a time so a big bed stays readable
const HVST = [];
function hvstAdd(m) { const now = performance.now(); (m.c || []).slice(0, 24).forEach(([x, y, id, n], i) => HVST.push({ x, y, at: now + i * 70, txt: `+${n} ${G.items[id]?.icon || ''}${tr(G.items[id]?.name || '')}` })); }
function drawHarvestFx(X, Y) {
  if (!HVST.length) return; const now = performance.now(); ctx.save(); ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  for (let i = HVST.length - 1; i >= 0; i--) {
    const f = HVST[i], u = (now - f.at) / 1400; if (u < 0) continue; if (u >= 1) { HVST.splice(i, 1); continue; }
    const ease = 1 - (1 - u) ** 3, pop = u < .12 ? .6 + u / .12 * .5 : u < .2 ? 1.1 - (u - .12) / .08 * .1 : 1;
    const x = f.x * TS + X, y = f.y * TS + Y - TS * (.3 + ease * .9);
    ctx.globalAlpha = u > .7 ? 1 - (u - .7) / .3 : 1; ctx.font = `800 ${Math.round(TS * .3 * pop)}px system-ui, sans-serif`;
    ctx.strokeStyle = 'rgba(40,24,10,.85)'; ctx.lineWidth = 4; ctx.strokeText(f.txt, x, y); ctx.fillStyle = '#fff3b0'; ctx.fillText(f.txt, x, y);
  }
  ctx.restore();
}
function drawDigCell(X, Y, t) {   // the cell the hoe will hit: a soft pulsing dashed square
  if (!DIGC) return; const x = DIGC.x * TS + X, y = DIGC.y * TS + Y;
  ctx.save(); ctx.strokeStyle = `rgba(255,214,110,${.55 + Math.sin(t / 220) * .25})`; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.lineDashOffset = -t / 60;
  ctx.strokeRect(Math.round(x) + 1.5, Math.round(y) + 1.5, Math.ceil(TS) - 3, Math.ceil(TS) - 3); ctx.restore();
}
function soilBedOf(h, k) {
  const cell = o => { const p = furnPos(h, o); return p && p[0] === 9 && G.shop.furniture[fbase(o)]?.tile ? `${Math.floor(p[1])},${Math.round(p[2]) - 1}` : null; };
  const at = new Map(); for (const o of h[2]) { const c = cell(o); if (c) at.set(c, o); }
  const out = [k], seen = new Set([cell(k)]);
  for (let i = 0; i < out.length; i++) { const [x, y] = cell(out[i]).split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = `${x + dx},${y + dy}`; if (at.has(c) && !seen.has(c)) { seen.add(c); out.push(at.get(c)); } } }
  return out;
}
function soilSprite(set, x, y) {
  const n = set.has(`${x},${y - 1}`), s = set.has(`${x},${y + 1}`), w = set.has(`${x - 1},${y}`), e = set.has(`${x + 1},${y}`);
  const open = (!n) + (!s) + (!w) + (!e);
  const i = open === 0 ? 0 : open >= 3 ? 15 : open === 1 ? (!n ? 1 : !s ? 2 : !w ? 3 : 4)
    : !n && !w ? 5 : !n && !e ? 6 : !s && !w ? 7 : !s && !e ? 8 : !n && !s ? 13 : 14;
  return 'y_soil' + i;
}
function addWall(f, sp, x, y) {               // solid pieces block a strip along their base (sw: a narrower trunk for trees, lamps...)
  if (!f?.solid) return; const a = atlas?.sprites?.[sp], hw = f.sw ? f.sw / 2 : (a ? a[2] / atlas.tile / 2 : 1.4) - .1;
  roomWalls.push([x - hw, x + hw, y - (f.vwall ? f.vwall + .1 : .45), y]);   // a vertical partition blocks along its whole length
}
function layoutFurniture() {
  roomFurniture = []; roomWalls = []; myFurnHit = [];
  const hitAdd = (r, k, sp, pos) => { if (r.house !== me?.house) return; const a = atlas?.sprites?.[sp]; if (a) myFurnHit.push({ k, fl: pos[0], x: r.x + pos[1], y: r.y + pos[2], w: a[2] / atlas.tile, h: a[3] / atlas.tile }); };
  for (let r of G.areas) {
    if (r.gyard || r.rk === 'ghq') {           // 🏴 gang HQ room / garden: the decor the gang bought (server/gdecor.js)
      for (const f of r.furniture || []) roomFurniture.push(f);
      const h = HQS.find(q => q.sl === r.gs), fl = r.gyard ? 9 : 1;
      const mine = me?.gang?.hq?.sl === r.gs && me.gang.role !== 'mem';
      for (const [k, f0, x, y, flip, kind] of h?.gd || []) { if (f0 !== fl || placing?.g && placing.k === k) continue; const sp = gdSpr(k);
        roomFurniture.push([sp, r.x + x, r.y + y, null, null, flip]); if (!kind) addWall({ solid: 1 }, sp, r.x + x, r.y + y);
        const a = mine && atlas?.sprites?.[sp]; if (a) myFurnHit.push({ k, fl, x: r.x + x, y: r.y + y, w: a[2] / atlas.tile, h: a[3] / atlas.tile }); }
      if (placing?.g && placing.fl === fl && mine) roomFurniture.push([gdSpr(placing.k), r.x + placing.x, r.y + placing.y, 'ghost', null, placing.flip]);
      continue;
    }
    if (r.yard) {                              // the owner's garden pieces out in the yard (floor 9)
      const h = wd?.houses?.[r.house]; if (!h) continue;
      const soil = new Set(); for (const k of h[2]) { const p = furnPos(h, k); if (p && p[0] === 9 && G.shop.furniture[fbase(k)]?.tile) soil.add(`${Math.floor(p[1])},${Math.round(p[2]) - 1}`); }
      for (const k of h[2]) {
        if (placing && placing.house === r.house && placing.k === k) continue;
        const pos = furnPos(h, k); let sp = furnSpr(k); if (!(pos && pos[0] === 9 && sp)) continue;
        const f = G.shop.furniture[fbase(k)];
        if (f?.tile) sp = soilSprite(soil, Math.floor(pos[1]), Math.round(pos[2]) - 1);   // joins up with the soil next to it
        roomFurniture.push([sp, r.x + pos[1], r.y + pos[2], f?.glow || null, f?.field ? { k, house: r.house, tile: !!f.tile } : f?.sprk ? { k, house: r.house, spk: f.sprk } : null, pos[3]]); hitAdd(r, k, sp, pos);
        addWall(f, sp, r.x + pos[1], r.y + pos[2]);
      }
      if (placing && placing.house === r.house && placing.fl === 9) roomFurniture.push([furnSpr(placing.k), r.x + placing.x, r.y + placing.y, 'ghost', G.shop.furniture[fbase(placing.k)]?.sprk ? { spk: G.shop.furniture[fbase(placing.k)].sprk, ghost: 1 } : null, placing.flip]);
      continue;
    }
    if (r.kind !== 'room') continue;
    const cu = r.rk === 'condounit' && wd?.condo?.[r.unit];   // 🏢 a condo room: the renter's style of bed, sofa and rug
    const wy0 = r.rk === 'house' && r.fx ? hRect(hLv(r.house)).y0 : 0;   // 🐞 bug report 21 Dec: a grown home's built-in windows stayed on the old back wall (mid-floor now): they move up with the wall
    for (const f of r.furniture || []) roomFurniture.push(cu && /^cs_\w+_min$/.test(f[0]) ? [f[0].replace(/_min$/, '_' + cu[1]), f[1], f[2]] : wy0 && /^f_window/.test(f[0]) ? [f[0], f[1], f[2] + wy0, ...f.slice(3)] : f);
    if (r.rk === 'house') {
      const h = wd?.houses?.[r.house], fl = r.floor || 1; if (!h) continue;
      if (r.fx) r = { ...r, x: r.x + r.fx, y: r.y + r.fy };   // 🏡 big ground floors: furniture keeps the old 14x10 frame
      { const bs = STN('hbed' + r.house), bp = h[0] ? bedAt(h) : null;   // the sleep spot follows the bed to any floor
        if (bs) { if (!h[0] || !bp) { if (fl === 1) { bs.x = r.x + 3.4; bs.y = r.y + 3.7; bs.area = r.id; } } else if (bp[0] === fl) { bs.x = r.x + bp[1]; bs.y = r.y + bp[2] + .4; bs.area = r.id; } } }
      let aqi = 0;   // 🐠 the owner's fish fill the tanks in order
      for (const k of h[2]) {
        const aqn = AQ_SLOTS[fbase(k)] || 0, aqf = aqn ? (h[15] || []).slice(aqi, aqi += aqn) : null;
        if (placing && placing.house === r.house && placing.k === k) continue;   // the piece being moved is drawn at the cursor
        const pos = furnPos(h, k), [sp, fm] = furnView(k, pos?.[3]); if (!(pos && pos[0] === fl && sp)) continue;
        roomFurniture.push([sp, r.x + pos[1], r.y + pos[2], G.shop.furniture[fbase(k)]?.glow || null, aqf?.length ? { aq: aqf } : null, fm]); hitAdd(r, k, sp, pos);
        addWall(G.shop.furniture[fbase(k)], sp, r.x + pos[1], r.y + pos[2]);
      }
      if (placing && placing.house === r.house && placing.fl === fl) { const [gs, gm] = furnView(placing.k, placing.flip); roomFurniture.push([gs, r.x + placing.x, r.y + placing.y, 'ghost', null, gm]); }
    }
  }
}
const RT = { id: null, t0: 0, last: 0 };   // 🏪 the place's name shows big in the middle of the screen for a moment on walking in
const shortLbl = s => { s = String(s || '').split(' · ')[0]; return s.length > 16 ? s.slice(0, 15) + '…' : s; };   // room names: first part only, never long enough to cover buttons
function drawRoomLabels(r, X, Y, t) {
  if (r.rk === 'haunt') return;   // in the dark house the status pill says it all
  if (r.fx && hLv(r.house) < HLV_SIZE.length) { const R = hRect(hLv(r.house)); if (R.y0 + r.fy >= 2) sign(r.house === me?.house ? '🔒 อัปเกรดบ้านที่คุณจิ๋ม ห้องจะขยายใหญ่ขึ้น' : '🔒 ส่วนที่ยังไม่ได้ขยาย', (r.x + r.fx + 7) * TS + X, (r.y + r.fy + R.y0 - 1.6) * TS + Y, { size: TS * .26, bg: 'rgba(0,0,0,.55)' }); }
  if (RT.id !== r.id || t - RT.last > 1500) { RT.id = r.id; RT.t0 = t; } RT.last = t;
  if (RT.t0 === t && r.rk !== 'house') kBanner(shortLbl(r.label), '', 'place');   // same big title as walking into a town area
  const px = r.x * TS + X, py = r.y * TS + Y;
  const h = r.rk === 'house' ? wd?.houses?.[r.house] : null;
  const exit = r.floor || r.rk === 'jail' ? '' : ' · ⬇ ออก';   // the room's name sits at the bottom with the way out (on the top wall it covered the desk staff's name tags)
  sign((r.rk === 'house' ? (h && h[0] ? `🏠 บ้านของ ${h[0]}` : `🏠 บ้านเลขที่ ${r.house + 1}`) + (r.floor ? ` · ชั้น ${r.floor}` : (h && h[8] ? ' · ชั้น 1' : '')) : `${r.icon} ${shortLbl(r.label)}`) + exit, px + Math.floor(r.w / 2) * TS, py + (r.h + .5) * TS + Math.sin(t / 300) * 2, { size: TS * .3, border: '#ffc94d88' });
}

