'use strict';
// 🪧 big game-sign text (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- big game-sign text (Kodchasan, white, thick navy rim): level up, quest done, achievements (the names of places: placesign.js)
function kBanner(text, sub, cls = '') {
  const d = document.createElement('div'); d.className = 'kBan ' + cls; d.innerHTML = `<b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
  stage(d, 2300, { top: true });
}
// 🏠 gang HQs on the map (server/ghq.js): 6 buildings in one sheet (tools/cut_town3.py hq), flags and awning painted in the gang's colour
let HQS = [], HQP = null;   // HQP: placing mode { s: style }
const HQ_IMG = new Image();   // (loaded the first time a gang HQ is drawn)
const HQ_FW = 348, HQ_FH = 338, HQ_TW = HQ_FW / 48, HQ_TINT = new Map();   // one frame, its width in tiles: a little wider than the 6 x 3 base, steps and crates stand out in front
function hqFrame(s, col) {   // one building, magenta (v, 0, v) → the gang's colour, v / 225 = how light its fold is (cached)
  const k = s + col; if (HQ_TINT.has(k)) return HQ_TINT.get(k);
  if (!HQ_IMG.src) HQ_IMG.src = 'assets/gang_hq.webp?v=3';
  if (!HQ_IMG.complete || !HQ_IMG.naturalWidth) return null;
  const c = document.createElement('canvas'); c.width = HQ_FW; c.height = HQ_FH; const g = c.getContext('2d'); g.drawImage(HQ_IMG, s * HQ_FW, 0, HQ_FW, HQ_FH, 0, 0, HQ_FW, HQ_FH);
  const d = g.getImageData(0, 0, HQ_FW, HQ_FH), p = d.data, r = parseInt(col.slice(1, 3), 16), gg = parseInt(col.slice(3, 5), 16), b = parseInt(col.slice(5, 7), 16);
  for (let i = 0; i < p.length; i += 4) if (p[i + 3] > 200 && p[i] > 140 && p[i + 2] > 140 && p[i + 1] < 40) { const v = p[i] / 225; p[i] = r * v; p[i + 1] = gg * v; p[i + 2] = b * v; }
  g.putImageData(d, 0, 0); HQ_TINT.set(k, c); return c;
}
const hqPut = (f, tx, ty, X, Y) => { const w = HQ_TW * TS, h = w * HQ_FH / HQ_FW, x = (tx + 3) * TS + X - w / 2, y = (ty + 3.05) * TS + Y - h; ctx.imageSmoothingEnabled = false; ctx.drawImage(f, x, y, w, h); return y; };
const hqHides = (x, y) => HQS.some(h => x >= h.tx && x < h.tx + 6 && y >= h.ty && y < h.ty + 3.4);
function drawHQ(h, X, Y) {
  const f = hqFrame(h.s, /^#[0-9a-f]{6}$/i.test(h.color) ? h.color : '#e0584a'); if (!f) return;
  ctx.save(); softShadow((h.tx + 3) * TS + X, (h.ty + 2.6) * TS + Y, TS * 3.6, TS * .45, .3); const top = hqPut(f, h.tx, h.ty, X, Y); ctx.restore();
  sign(`${h.icon} ${h.name}${h.lv ? ` · Lv.${h.lv} ${h.ln || ''}` : ''}`, (h.tx + 3) * TS + X, top - TS * .1, { size: Math.max(10, Math.round(TS * .3)), bg: 'rgba(30,20,60,.85)' });
}
// placing: the ground near you goes green (a base may stand here) or red (roads, water, buildings, doors, not our district)
const hqMyDist = (x, y) => { const m = P.get(myId), A = m && areaOf(x, y), d = A && distAt(A.id, x, y); return !!d && !!me?.gang && d.g?.name === me.gang.name; };
function hqTileOk(x, y) {
  const c = G.map.tiles[y]?.[x]; if (!c || !me?.gang?.hqc?.ok.includes(c) || hqHides(x + .5, y + .5) || !hqMyDist(x + .5, y + .5)) return false;
  return !G.stations.some(s => Math.abs(s.x - x - .5) < 1.2 && Math.abs(s.y - y - .5) < 1.2);
}
const hqSpot = () => { const m = P.get(myId); return m && { tx: Math.floor(m.x) - 3, ty: Math.floor(m.y) - 4 }; };
function hqSpotOk(sp) {
  for (let y = sp.ty; y < sp.ty + 3; y++) for (let x = sp.tx; x < sp.tx + 6; x++) if (!hqTileOk(x, y)) return false;
  return !G.stations.some(s => s.x >= sp.tx - 1 && s.x < sp.tx + 7 && s.y >= sp.ty - 1 && s.y < sp.ty + 5) && !HQS.some(h => h.tx - 1 <= sp.tx + 5 && sp.tx - 1 <= h.tx + 5 && h.ty - 1 <= sp.ty + 2 && sp.ty - 1 <= h.ty + 2);
}
function drawHQZone(X, Y, t) {
  const m = P.get(myId), sp = hqSpot(); if (!m || !sp) return;
  ctx.save(); ctx.globalAlpha = .4;
  for (let y = Math.floor(m.y) - 9; y <= Math.floor(m.y) + 6; y++) for (let x = Math.floor(m.x) - 10; x <= Math.floor(m.x) + 10; x++) { ctx.fillStyle = hqTileOk(x, y) ? '#22c55e' : '#ef4444'; ctx.fillRect(x * TS + X + 1, y * TS + Y + 1, TS - 2, TS - 2); }
  const ok = hqSpotOk(sp), f = hqFrame(HQP.s, me?.gang?.color || '#e0584a'); ctx.globalAlpha = .55 + Math.sin(t / 300) * .15;
  if (f) hqPut(f, sp.tx, sp.ty, X, Y);
  ctx.globalAlpha = 1; ctx.lineWidth = 3; ctx.strokeStyle = ok ? '#22c55e' : '#ef4444'; ctx.strokeRect(sp.tx * TS + X, sp.ty * TS + Y, 6 * TS, 3 * TS); ctx.restore();
  hqHud(ok);
}
const hqNear = (tx, ty) => HQS.some(h => h.area === 'town' && h.tx - 1 <= tx + 5 && tx - 1 <= h.tx + 5 && h.ty - 1 <= ty + 2 && ty - 1 <= h.ty + 2);   // a gang house stands there already
const hqCol = c => /^#[0-9a-f]{6}$/i.test(c) ? c : '#e0584a', hqUrl = (s, c) => { const f = hqFrame(s, hqCol(c)); return f ? f.url || (f.url = f.toDataURL()) : ''; };
const hqPic = (s, c, st = '') => { const u = hqUrl(s, c); return `<span class="hqP" style="background:url(${u || 'assets/gang_hq.webp?v=3'}) ${u ? '0/100% 100%' : `${s * 20}% 0/600% 100%`} no-repeat;${st}"></span>`; };
function hqView(tx, ty, s, c) {   // the town map round one lot with the gang's house on it, the other gangs' houses too
  const T = AREA.town, W = 38, H = 22, cl = (v, a, b) => Math.max(a, Math.min(b, v)), x0 = cl(tx + 3 - W / 2, 0, T.w - W), y0 = cl(ty - H / 2, 0, T.h - H), at = (x, y) => `left:${(x + 3 - HQ_TW / 2 - x0) / W * 100}%;bottom:${(1 - (y + 3.05 - y0) / H) * 100}%;width:${HQ_TW / W * 100}%`;
  return `<div class="hqV" style="background:#7fae55 url(assets/maps/town.webp?v=91) ${x0 / (T.w - W) * 100}% ${y0 / (T.h - H) * 100}%/${T.w / W * 100}% auto no-repeat">${HQS.filter(h => h.area === 'town' && (h.tx !== tx || h.ty !== ty)).map(h => hqPic(h.s, h.color, at(h.tx, h.ty))).join('')}${hqPic(s, c, at(tx, ty) + ';z-index:1')}</div>`;
}
function gHqBox(g) {   // 🏠 the HQ part of the 🗺️ tab: pick a house, then one of the town's lots (or walk to a place in your own district)
  const C = g.hqc, held = DIST.some(d => d.g?.name === g.name), boss = g.role === 'boss', short = C.cost - g.bank, dn = (x, y) => { const d = distAt('town', x + 3, y + 1.5); return d ? 'ย่าน' + d.n : ''; };
  if (g.hq) return `<div class="hqB"><b class="hqH">ฐานแก๊ง · ${esc(C.styles[g.hq.s])}</b>${hqView(g.hq.tx, g.hq.ty, g.hq.s, g.color)}<p>ค่าส่วนกลาง ${money(C.upkeep)} ต่อวัน หักจากคลังตอน 22:00 · เงินคลังไม่พอ หรือแก๊งไม่เหลือย่านเลย = ฐานถูกรื้อ</p>${B('ไปที่ฐาน', { fn: 'hqWalk' }, 'hqGo')}${boss ? B('รื้อฐาน (ไม่คืนเงิน)', { fn: 'gang', op: 'hqdrop' }, 'hqAlt') : ''}</div>`;
  const why = !held ? 'แก๊งต้องยึดได้อย่างน้อย 1 ย่านก่อน ถึงจะตั้งฐานได้' : !boss ? 'ให้หัวหน้าแก๊งเป็นคนเลือกแบบกับที่ตั้ง' : short > 0 ? `เงินคลังยังขาดอีก ${money(short)}` : '', cost = C.cost ? money(C.cost) : 'ฟรี 1 ครั้ง';
  if (why || !(panel.hqs >= 0)) return `<div class="hqB"><b class="hqH">ตั้งฐานแก๊ง<i>${cost}</i></b><p>${why ? `<u>${why}</u>` : 'เลือกแบบบ้านที่ชอบ แล้วเลือกแปลงในเมือง'}<br>ค่าส่วนกลาง ${money(C.upkeep)} ต่อวัน จ่ายจากคลังแก๊ง</p><div class="hqS">${C.styles.map((n, s) => `<button type="button" data-m='${esc(JSON.stringify({ fn: 'gset', set: { hqs: s } }))}' ${why ? 'disabled' : ''}>${hqPic(s, g.color)}<small>${esc(n)}</small></button>`).join('')}</div></div>`;
  const L = C.lots.map(([x, y, n], i) => ({ i, x, y, n, d: dn(x, y), full: hqNear(x, y) })), own = l => DIST.some(d => d.g?.name === g.name && 'ย่าน' + d.n === l.d);
  const cur = L.find(l => l.i === panel.hql && !l.full) || L.find(l => !l.full && own(l)) || L.find(l => !l.full);
  return `<div class="hqB"><b class="hqH">${B('‹', { fn: 'gset', set: { hqs: -1 } }, 'hqBk')}${esc(C.styles[panel.hqs])} ตั้งตรงไหนดี<i>${cost}</i></b>${cur ? hqView(cur.x, cur.y, panel.hqs, g.color) : ''}
    <div class="hqL">${L.map(l => `<button type="button" class="${l === cur ? 'on' : ''}" data-m='${esc(JSON.stringify({ fn: 'gset', set: { hql: l.i } }))}' ${l.full ? 'disabled' : ''}><b>${esc(l.n)}</b><small>${l.full ? 'มีฐานแก๊งอื่นแล้ว' : l.d}</small></button>`).join('')}</div>
    ${cur ? B(C.cost ? `ตั้งฐานที่นี่ ${cost}` : 'ตั้งฐานที่นี่ ฟรี', { t: 'gang', op: 'hq', s: panel.hqs, lot: cur.i }, 'hqGo') : ''}${B('เดินไปเลือกที่เองในย่านของแก๊ง', { fn: 'gang', op: 'hqpick', s: panel.hqs }, 'hqAlt')}</div>`;
}
function hqHud(ok) {
  let el = $('#hqHud');
  if (!HQP) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'hqHud';
    el.style.cssText = 'position:fixed;bottom:max(110px,18vh);left:50%;transform:translateX(-50%);z-index:46;background:rgba(20,16,40,.92);color:#fff;border:2px solid #f59e0b;border-radius:12px;padding:8px 10px;display:flex;flex-direction:column;gap:6px;align-items:center;font-size:12px;max-width:92vw';
    el.innerHTML = `<b>🏠 เดินไปยืนหน้าจุดที่จะตั้งฐาน</b><small>🟩 วางได้ · 🟥 วางไม่ได้ (ถนน น้ำ อาคาร ประตู นอกย่านแก๊ง)</small><div style="display:flex;gap:6px"><button type="button" class="primary" data-hq="go">✅ ตั้งฐานตรงนี้</button><button type="button" data-hq="x">❌ ยกเลิก</button></div>`;
    document.body.appendChild(el);
    el.querySelector('[data-hq="x"]').onclick = () => { HQP = null; el.remove(); };
    el.querySelector('[data-hq="go"]').onclick = () => { const sp = hqSpot(); if (!sp || !hqSpotOk(sp)) return toast('ตรงนี้ตั้งฐานไม่ได้ ลองขยับไปที่พื้นสีเขียว', '🚫', false); send({ t: 'gang', op: 'hq', s: HQP.s, tx: sp.tx, ty: sp.ty }); HQP = null; el.remove(); };
  }
  el.querySelector('[data-hq="go"]').disabled = !ok;
}
