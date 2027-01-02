'use strict';
// 🌱 soil beds, farming by hand
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part garden.js` line, inside game.js's wrapper)
// soil autotile: grass shows on each side that has no soil next to it (see tools/add_soil.py for the piece order)
// the connected bed of soil tiles a tile belongs to (same rule as the server)
// (no card by the bed any more, user-set 25 Dec: the big button opens the bed's window, the swap button holds seeds; sowing and watering are by hand, cell by cell: user-set 24 Dec; picking = a finger on the plant itself, never the big button as you walk by: user-set 30 Dec)
const TAGQ = []; let FARM_TAGS = true; try { FARM_TAGS = localStorage.getItem('lt_ftags') !== '0'; } catch { }
let farmLast = ''; try { farmLast = localStorage.getItem('lt_fcrop') || ''; } catch { }
const seedOf = id => (me.inv?.['sd_' + id] || 0) + (me.fseed?.[id] || 0);
const seedMine = () => Object.keys(G.crops).filter(seedOf).sort((a, b) => (b === farmLast) - (a === farmLast) || G.items[b].base - G.items[a].base);   // the seeds you have: the one you used last, then the dearest
const seedHold = crop => { farmLast = crop; try { localStorage.setItem('lt_fcrop', crop); } catch { } toolHold('sd_' + crop); };
FN.holdSeed = m => { closePanel(); seedHold(m.crop); };
FN.farmTags = () => { FARM_TAGS = !FARM_TAGS; try { localStorage.setItem('lt_ftags', FARM_TAGS ? '1' : '0'); } catch { } refreshPanel(true); };
// ⛏️ dig: standing on grass in your own unlocked yard, a button by your feet turns that cell into soil (needs the hoe, bought once)
function digCell() {
  const A = drawArea, m = P.get(myId); if (!A?.yard || A.house !== me?.house || !m || panel || placing || picking) return null;
  const v = DIG_DIR[m.view] || DIG_DIR.down, cx = Math.floor(m.x - yX(A)) + v[0], cy = Math.floor(m.y - yY(A)) + v[1];   // ⛏️ the cell in front of you
  const ax = cx + .5 + G.yard.fx, ay = cy + 1 + G.yard.fy; if (!(ax >= .7 && ax <= G.yard.w - .7 && ay >= 1.5 && ay <= G.yard.h - .8)) return null;
  const z = yZone(cx + .5, cy + .5);
  if (!yzOpen(A.house, z) || tileAt(yX(A) + cx, yY(A) + cy) !== '.') return null;   // grass only
  const h = wd?.houses?.[A.house]; if (h) for (const k of h[2]) { const p = furnPos(h, k), f = G.shop.furniture[fbase(k)]; if (p && p[0] === 9 && (f?.tile || f?.sprk) && Math.floor(p[1]) === cx && Math.round(p[2]) - 1 === cy) return null; }
  return { x: yX(A) + cx, y: yY(A) + cy };
}
// ✋ the farm tool in your hand (from the bag): the big action button digs (hoe) or waters (can)
let heldTool = '', heldHead = 0; try { heldTool = localStorage.getItem('lt_held') || ''; heldHead = +localStorage.getItem('lt_heldH') || 0; } catch { }   // 🙌 heldHead: carried on the head
const holdSet = (k, h = 0) => { heldTool = k; heldHead = k && h ? 1 : 0; try { localStorage.setItem('lt_held', k); localStorage.setItem('lt_heldH', heldHead); } catch { } };
FN.holdTool = m => { const h = m.head ? 1 : 0, on = heldTool !== m.item || heldHead !== h, it = G.items[m.item]; holdSet(on ? m.item : '', h); send({ t: 'hold', item: on ? m.item : '', head: h }); closePanel(); toast(on ? (it?.hold ? tr(`ถือ${it?.name || ''}แล้ว · กดปุ่มใหญ่เพื่อใช้`) : h ? tr(`ทูน${it?.name || ''}ไว้บนหัวแล้ว · ทุกคนเห็น`) : tr(`ถือ${it?.name || ''}แล้ว · ทุกคนเห็นของในมือ`)) : tr('เก็บเข้ากระเป๋าแล้ว'), it?.icon || (h ? '🙌' : '✋')); };
let heldSyncT = 0;   // ✋ the server forgets the hand on reconnect: tell it again (what's in the hand is kept on this device)
setInterval(() => { const mp = typeof P !== 'undefined' && P.get(myId); if (!mp || !me) return; if (heldTool && !toolOwn(heldTool)) holdSet(''); if (((mp.hd || '') !== heldTool || (mp.hh || 0) !== (heldTool ? heldHead : 0)) && performance.now() - heldSyncT > 4000) { heldSyncT = performance.now(); send({ t: 'hold', item: heldTool, head: heldHead }); } }, 1500);
let DIGC = null, WATC = null, FILC = null, SOWC = null;
// 🚿 the thirsty cell the can waters: the one in front of you, else the one under your feet
function waterCell() {
  const A = drawArea, m = P.get(myId), h = A?.yard && A.house === me?.house && wd?.houses?.[A.house]; if (!h || !m || panel || placing || picking) return null;
  const v = DIG_DIR[m.view] || DIG_DIR.down, x0 = Math.floor(m.x - yX(A)), y0 = Math.floor(m.y - yY(A)), now = Date.now() + clockOff; let under = null;
  for (const [k, c] of Object.entries(h[10] || {})) { if (c?.[2] !== 0 || c[1] <= now || !G.shop.furniture[fbase(k)]?.tile) continue; const q = furnPos(h, k); if (!q || q[0] !== 9) continue;
    const cx = Math.floor(q[1]), cy = Math.round(q[2]) - 1, r = { k, x: yX(A) + cx, y: yY(A) + cy }; if (cx === x0 + v[0] && cy === y0 + v[1]) return r; if (cx === x0 && cy === y0) under = r; }
  return under;
}
// ⛏️ the soil cell in front of you: another swing there fills it in again (user-set 24 Dec), after a question when something grows in it
let digLast = { t: -1e9 }; const FILL_WAIT = 1500;   // the cell you have just dug or picked: a finger that taps on must not close it (every tap starts the wait again)
// your soil cell in front of you that fits (ok gets [crop, ripe at, watered] or undefined), else the one under your feet
function soilAt(ok, frontOnly) {
  const A = drawArea, m = P.get(myId), h = A?.yard && A.house === me?.house && wd?.houses?.[A.house]; if (!h || !m || panel || placing || picking) return null;
  const v = DIG_DIR[m.view] || DIG_DIR.down, x0 = Math.floor(m.x - yX(A)), y0 = Math.floor(m.y - yY(A)); let under = null;
  for (const k of h[2]) { const p = G.shop.furniture[fbase(k)]?.tile && furnPos(h, k); if (!p || p[0] !== 9 || !ok(h[10]?.[k])) continue;
    const cx = Math.floor(p[1]), cy = Math.round(p[2]) - 1, r = { k, x: yX(A) + cx, y: yY(A) + cy, crop: h[10]?.[k]?.[0] || '' }; if (cx === x0 + v[0] && cy === y0 + v[1]) return r; if (cx === x0 && cy === y0) under = r; }
  return frontOnly ? null : under;
}
const fillCell = () => { const c = soilAt(() => true, true); return c && { ...c, fill: 1 }; };
const isRipe = c => !!c && c[1] <= Date.now() + clockOff;
// the old big bed you stand by: one plant in the whole of it, 3 seeds
const bigBed = () => { const n = near, h = n?.type === 'yfield' && !n.tile && n.house === me?.house && !panel && !placing && !picking && wd?.houses?.[me.house]; return h ? { k: n.k, c: h[10]?.[n.k] } : null; };
// one press = one cell; tapping on for a moment after the last one does nothing (it must not open the bed's window)
let handLast = { t: -1e9 };
const handAct = (ico, lbl, kind, c, msg) => ({ ico, lbl, run: () => { if (digBusy()) return; if (me.energy >= 1) { toolGo(kind, c); handLast = { ico, lbl, t: performance.now() }; if (kind === 3 && c) digLast = { x: c.x, y: c.y, t: performance.now() }; } send({ t: 'yfarm', ...msg }); } });
function fillGo(c, ok) {
  if (digBusy()) return; if (me.energy < (farmLevel('hoe')?.energy ?? 5)) return send({ t: 'yfarm', k: c.k, op: 'fill', ok });   // (the server says why)
  toolGo(0, c); setTimeout(() => send({ t: 'yfarm', k: c.k, op: 'fill', ok }), DIG_CFG.wind);   // the soil closes when the blade is down
}
function fillAct(c) {
  if (c.x === digLast.x && c.y === digLast.y && performance.now() - digLast.t < FILL_WAIT) return { ico: '⛏️', lbl: 'ขุดดิน', run: () => { digLast.t = performance.now(); } };
  return { ico: '⛏️', lbl: 'กลบดิน', run: () => {
    if (digBusy()) return; const it = c.crop && G.items[c.crop]; if (!it) return fillGo(c, 0);
    popup(`ช่องนี้ปลูก ${it.icon} <b>${esc(it.name)}</b> อยู่ กลบดินเลยไหม?<br><small>ผักในช่องนี้จะหายไป เอาคืนไม่ได้</small>`, [['⛏️ กลบเลย', 'warn', () => fillGo(c, 1)], ['ไม่กลบ', '', () => { }]]);
  } };
}
function heldAct() {
  const a = heldNow(); if (a || performance.now() - handLast.t > 1100) return a;
  return near?.type === 'yfield' && !panel ? { ico: handLast.ico, lbl: handLast.lbl, run: () => { } } : null;
}
// seeds or the can in hand, but the cell ahead needs nothing while others in this bed do: say so, the bed's window must not open in the middle of the work
function bedMiss() {
  const n = near, h = n?.type === 'yfield' && n.tile && n.house === me?.house && !panel && !placing && !picking && wd?.houses?.[me.house], sow = heldTool.startsWith('sd_'); if (!h || !sow && heldTool !== 'wcan') return null;
  const now = Date.now() + clockOff; if (!soilBedOf(h, n.k).some(k => { const c = h[10]?.[k]; return sow ? !c : c?.[2] === 0 && c[1] > now; })) return null;
  return { ico: sow ? '🌱' : '🚿', lbl: sow ? 'หว่านเมล็ด' : 'รดน้ำ', run: () => toast(sow ? 'หันหาช่องดินว่างก่อน' : 'หันหาช่องที่ดินแห้งก่อน', sow ? '🌱' : '💧', false) };
}
// 🧺 a tap on a ripe plant of mine picks it, wherever I stand in the yard; with a shipping box out it asks bag or box
const PICKT = new Map();   // cells just picked: a second tap before the answer does nothing
function pickTap(wx, wy) {
  const A = drawArea, h = A?.yard && A.house === me?.house && wd?.houses?.[A.house]; if (!h || me.down || panel || placing || picking) return false;
  let hit = null, bd = 9;
  for (const [k, c] of Object.entries(h[10] || {})) {
    const p = isRipe(c) && furnPos(h, k), tile = G.shop.furniture[fbase(k)]?.tile; if (!p || p[0] !== 9) continue;
    const x = yX(A) + (tile ? Math.floor(p[1]) + .5 : p[1]), y = yY(A) + (tile ? Math.round(p[2]) - .6 : p[2] - 1), d = Math.max(Math.abs(wx - x) / (tile ? .6 : 1.1), Math.abs(wy - y) / (tile ? .75 : 1.2)); if (d <= 1 && d < bd) { bd = d; hit = { k, c, x, y }; }
  }
  if (!hit) return false; const { k, c } = hit, go = op => { const t = performance.now(); if (t - (PICKT.get(k) || -1e9) < 1500) return; PICKT.clear(); PICKT.set(k, t); digLast = { x: Math.floor(hit.x), y: Math.floor(hit.y), t }; send({ t: 'yfarm', k, op }); };
  if (furnPos(h, 'yship')?.[0] !== 9 || !G.shop.furniture[fbase(k)]?.tile) { go('harvest'); return true; }
  popup(G.items[c[0]].icon + ' ' + esc(G.items[c[0]].name) + ' · ' + gardenGrade(c), [['🧺 เก็บใส่กระเป๋า', 'good', () => go('harvest')], ['📦 ส่งขายตามดาว', 'primary', () => go('ship')], ['ยกเลิก', '', () => { }]]);
  return true;
}
function gardenGrade(pl) {
  const grade = Number(pl[2] === 1) + Number(!!pl[3]) + Number(!!pl[4]);
  return ('⭐'.repeat(grade) || 'ธรรมดา') + ' ×' + [1, 1.5, 2, 3][grade];
}
function heldNow() {
  WATC = FILC = SOWC = DIGC = null;
  if (heldTool && !toolOwn(heldTool)) holdSet('');
  const bb = bigBed();
  if (heldTool.startsWith('sd_')) { const crop = heldTool.slice(3);
    if (SOWC = soilAt(c => !c)) return handAct('🌱', 'หว่านเมล็ด', 2, SOWC, { k: SOWC.k, op: 'plant', crop });
    if (bb && !bb.c) return handAct('🌱', 'หว่าน 3 เมล็ด', 2, null, { k: bb.k, op: 'plant', crop }); }
  if (heldTool === 'hoe') { const base = farmSpriteBase('hoe'); if (!FARMT[base + 'down']) ['down', 'left'].forEach(d => ftImg(base + d));   // 🪓 load the hoe art once a hoe is in hand
    const c = DIGC = digCell(); if (!c) { FILC = fillCell(); return FILC && fillAct(FILC); } return { ico: '⛏️', lbl: 'ขุดดิน', run: () => { if (digBusy()) return; if (me.energy >= (farmLevel('hoe')?.energy ?? 5)) { toolGo(0, c); digLast = { x: c.x, y: c.y, t: performance.now() }; } send({ t: 'yfarm', op: 'dig', dir: P.get(myId)?.view || 'down' }); } }; }
  if (heldTool === 'wcan') {
    const base = farmSpriteBase('wcan');
    if (!FARMT[base + 'down']) ['down', 'up', 'pour_0', 'pour_1', 'pour_2', 'pour_3'].forEach(d => ftImg(base + d));
  }   // 🚿 load the can art once in hand
  if (heldTool === 'wcan' && (WATC = waterCell())) return handAct('🚿', 'รดน้ำ', 1, WATC, { k: WATC.k, op: 'water' });
  return bedMiss();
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
function hvstAdd(m) { const now = performance.now(); FX.play('pop'); for (const [x, y] of (m.c || []).slice(0, 4)) for (const c of ['#7fc24a', '#c9e67a']) FX.burst(x, y, c, 6); (m.c || []).slice(0, 24).forEach(([x, y, id, n], i) => HVST.push({ x, y, at: now + i * 70, txt: `+${n} ${G.items[id]?.icon || ''}${tr(G.items[id]?.name || '')}` })); }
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
// 🎯 the cell your hand is aimed at: what the big button will dig, water, sow or fill in
const aimCell = () => DIGC || WATC || SOWC || FILC;
// a frame with a dark edge, so it shows on snow, grass, sand and soil alike (players' report 25 Dec: a thin yellow line was lost on the snow); the colour = what will happen
function drawDigCell(X, Y, t) {
  const C = aimCell(); if (!C || digBusy()) return;
  const c = DIGC ? '255,190,30' : WATC ? '70,180,255' : SOWC ? '130,225,70' : '255,110,70', p = .5 + Math.sin(t / 220) * .5, w = Math.ceil(TS), x = Math.round(C.x * TS + X), y = Math.round(C.y * TS + Y), u = Math.max(1, TS / 32), o = p * 1.5 * u, a = x - o, b = y - o, z = w + o * 2, l = z * .3;
  ctx.save(); ctx.lineJoin = ctx.lineCap = 'round';
  if (P.get(myId)?.view !== 'up') { ctx.fillStyle = `rgba(${c},${.2 + p * .16})`; ctx.fillRect(x, y, w, w); }   // (facing up the cell lies behind your own head: no tint over the face)
  const line = (col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.stroke(); };
  ctx.beginPath(); ctx.rect(x + u, y + u, w - u * 2, w - u * 2); line('rgba(48,26,10,.55)', 2 * u);
  ctx.beginPath(); for (const [px, py, sx, sy] of [[a, b, 1, 1], [a + z, b, -1, 1], [a, b + z, 1, -1], [a + z, b + z, -1, -1]]) { ctx.moveTo(px + sx * l, py); ctx.lineTo(px, py); ctx.lineTo(px, py + sy * l); }
  line('rgb(48,26,10)', 4.6 * u); line(`rgb(${c})`, 2.4 * u); ctx.restore();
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
  const i = open === 0 ? 0 : open === 4 ? 15 : open === 3 ? (n ? 9 : s ? 10 : w ? 11 : 12) : open === 1 ? (!n ? 1 : !s ? 2 : !w ? 3 : 4)
    : !n && !w ? 5 : !n && !e ? 6 : !s && !w ? 7 : !s && !e ? 8 : !n && !s ? 13 : 14;
  return 'y_soil' + i;
}
function addWall(f, sp, x, y) {               // solid pieces block a strip along their base (sw: a narrower trunk for trees, lamps...)
  if (f?.span) {
    const depth = dividerDepth(f, sp), half = depth ? .2 : f.span / 2;
    roomWalls.push([x - half, x + half, y - (depth || .45), y]);
    return;
  }
  if (!f?.solid) return; const a = atlas?.sprites?.[sp], wide = f.vwall && sp !== f.spr, hw = f.sw && !wide ? f.sw / 2 : (a ? a[2] / atlas.tile / 2 : 1.4) - .1;
  roomWalls.push([x - hw, x + hw, y - (f.vwall && !wide ? f.vwall + .1 : .45), y]);   // a vertical partition blocks along its whole length
}
const indoorProps = new WeakSet(); // Static public interiors only. Homes share the original sprite names.
function layoutFurniture() {
  roomFurniture = []; roomWalls = []; myFurnHit = [];
  const hitAdd = (r, k, sp, pos, o) => { if (r.house !== me?.house) return; const a = atlas?.sprites?.[sp], c = (o?.sc || 1) / atlas?.tile; if (a) myFurnHit.push({ k, fl: pos[0], x: r.x + pos[1], y: r.y + pos[2], w: a[2] * c, h: a[3] * c, s: o?.s }); };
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
      r = { ...r, x: yX(r), y: yY(r) };
      const h = wd?.houses?.[r.house]; if (!h) continue;
      const soil = new Set(); for (const k of h[2]) { const p = furnPos(h, k); if (p && p[0] === 9 && G.shop.furniture[fbase(k)]?.tile) soil.add(`${Math.floor(p[1])},${Math.round(p[2]) - 1}`); }
      for (const k of h[2]) {
        if (placing && placing.house === r.house && placing.k === k) continue;
        const pos = furnPos(h, k); if (pos?.[0] !== 9) continue;
        let [sp, mirror] = furnView(k, pos[3]); if (!sp) continue;
        const f = G.shop.furniture[fbase(k)];
        if (f?.tile) sp = soilSprite(soil, Math.floor(pos[1]), Math.round(pos[2]) - 1);   // joins up with the soil next to it
        roomFurniture.push([sp, r.x + pos[1], r.y + pos[2], f?.glow || null, f?.field ? { k, house: r.house, tile: !!f.tile } : f?.sprk ? { k, house: r.house, spk: f.sprk } : null, mirror, plOpt(h, k, 9, pos[1], pos[2], r)]); hitAdd(r, k, sp, pos, roomFurniture.at(-1)[6]);
        addWall(f, sp, r.x + pos[1], r.y + pos[2]);
      }
      if (placing && placing.house === r.house && placing.fl === 9) {
        const [sp, mirror] = furnView(placing.k, placing.flip), sprk = G.shop.furniture[fbase(placing.k)]?.sprk;
        roomFurniture.push([sp, r.x + placing.x, r.y + placing.y, 'ghost', sprk ? { spk: sprk, ghost: 1 } : null, mirror, plOpt(h, placing.k, 9, placing.x, placing.y, r)]);
      }
      continue;
    }
    if (r.kind !== 'room') continue;
    if (r.rk !== 'house' && r.rk !== 'condounit') for (const f of r.furniture || []) if (!f[0].startsWith('w_')) indoorProps.add(f);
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
        roomFurniture.push([sp, r.x + pos[1], r.y + pos[2], G.shop.furniture[fbase(k)]?.glow || null, aqf?.length ? { aq: aqf } : null, fm, plOpt(h, k, fl, pos[1], pos[2], r)]); hitAdd(r, k, sp, pos, roomFurniture.at(-1)[6]);
        addWall(G.shop.furniture[fbase(k)], sp, r.x + pos[1], r.y + pos[2]);
      }
      if (placing && placing.house === r.house && placing.fl === fl) { const [gs, gm] = furnView(placing.k, placing.flip); roomFurniture.push([gs, r.x + placing.x, r.y + placing.y, 'ghost', null, gm, plOpt(h, placing.k, fl, placing.x, placing.y, r)]); }
    }
  }
}
const RT = { id: null, t0: 0, last: 0 };   // 🏪 the place's name shows big in the middle of the screen for a moment on walking in
const shortLbl = s => { s = String(s || '').split(' · ')[0]; return s.length > 16 ? s.slice(0, 15) + '…' : s; };   // room names: first part only, never long enough to cover buttons
function drawRoomLabels(r, X, Y, t) {
  if (r.rk === 'haunt') return;   // in the dark house the status pill says it all
  if (r.fx && hLv(r.house) < HLV_SIZE.length) { const R = hRect(hLv(r.house)); if (R.y0 + r.fy >= 2) sign(r.house === me?.house ? '🔒 อัปเกรดบ้าน ห้องจะกว้างขึ้น · กด 🛋️ จัดบ้าน › ขยายบ้าน' : '🔒 ส่วนที่ยังไม่ได้ขยาย', (r.x + r.fx + 7) * TS + X, (r.y + r.fy + R.y0 - 1.6) * TS + Y, { size: TS * .26, bg: 'rgba(0,0,0,.55)' }); }
  if (RT.id !== r.id || t - RT.last > 1500) { RT.id = r.id; RT.t0 = t; } RT.last = t;
  if (RT.t0 === t && r.rk !== 'house') placeSign(shortLbl(r.label), { ic: r.icon });   // same sign as walking into a town area
  const px = r.x * TS + X, py = r.y * TS + Y;
  const h = r.rk === 'house' ? wd?.houses?.[r.house] : null;
  const exit = r.floor || r.rk === 'jail' ? '' : ' · ⬇ ออก';   // the room's name sits at the bottom with the way out (on the top wall it covered the desk staff's name tags)
  sign((r.rk === 'house' ? (h && h[0] ? `🏠 บ้านของ ${h[0]}` : `🏠 บ้านเลขที่ ${r.house + 1}`) + (r.floor ? ` · ชั้น ${r.floor}` : (h && h[8] ? ' · ชั้น 1' : '')) : `${r.icon} ${shortLbl(r.label)}`) + exit, px + Math.floor(r.w / 2) * TS, py + (r.h + .5) * TS + Math.sin(t / 300) * 2, { size: TS * .3, border: '#ffc94d88' });
}

