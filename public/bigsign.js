'use strict';
// 🪧 big game-sign text (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- big game-sign text (Kodchasan, white, thick navy rim): place names when you arrive, level up, quest done, achievements
function kBanner(text, sub, cls = '') {
  if (cls === 'gold' && (browsingPanel() || fishingBusy())) {
    return deferPhoneNotice(text, () => kBanner(text, sub, cls));
  }
  document.querySelector('.kBan')?.remove();
  const d = document.createElement('div'); d.className = 'kBan ' + cls; d.innerHTML = `<b>${esc(text)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
  document.body.appendChild(d); setTimeout(() => d.remove(), 2300);
}
function turfText(t) {   // 🏴 red words painted on the ground, slowly fading
  document.querySelector('.gTurf')?.remove();
  const d = document.createElement('div'); d.className = 'gTurf'; d.innerHTML = `<b>${esc(t)}</b>`;
  document.body.appendChild(d); setTimeout(() => d.remove(), 4000);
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
function gHqBox(g) {   // 🏠 the HQ part of the 🗺️ tab
  const C = g.hqc, held = DIST.some(d => d.g?.name === g.name), boss = g.role === 'boss';
  if (g.hq) return `<div class="jobbox" style="margin:8px 0"><b>🏠 ฐานแก๊ง: ${esc(C.styles[g.hq.s])}</b><div class="sub">ค่าส่วนกลาง ${money(C.upkeep)} ต่อวัน (หักจากคลังตอน 22:00) · เงินคลังไม่พอหรือเสียย่าน = ฐานถูกรื้อ</div>${boss ? B('🏚️ รื้อฐาน (ไม่คืนเงิน)', { fn: 'gang', op: 'hqdrop' }) : ''}</div>`;
  const pic = s => { const f = hqFrame(s, /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : '#e0584a'); return f ? f.url || (f.url = f.toDataURL()) : ''; };
  const pick = C.styles.map((n, s) => `<button type="button" data-m='${esc(JSON.stringify({ fn: 'gang', op: 'hqpick', s }))}' ${!boss || !held || g.bank < C.cost ? 'disabled' : ''} style="display:flex;flex-direction:column;align-items:center;gap:2px;padding:4px"><span style="display:block;width:84px;height:82px;background:url(${pic(s) || `assets/gang_hq.webp?v=3`}) ${pic(s) ? '0 0/84px 82px' : `${-s * 84}px 0/${84 * 6}px 82px`} no-repeat"></span><small>${esc(n)}</small></button>`).join('');
  return `<div class="jobbox" style="margin:8px 0"><b>🏠 ตั้งฐานแก๊งในย่านที่ยึด</b><div class="sub">ราคา ${money(C.cost)} จากคลัง · ค่าส่วนกลาง ${money(C.upkeep)}/วัน · ${!held ? '❗ ต้องยึดย่านได้ก่อน' : !boss ? 'เฉพาะหัวหน้าแก๊งตั้งฐานได้' : 'เลือกแบบอาคาร แล้วเดินไปยืนบนพื้นสีเขียว'}</div><div class="grid2" style="grid-template-columns:repeat(3,1fr)">${pick}</div></div>`;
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
const PB = { id: null, t: 0 };
let DIST = [];   // 🗺️ gang districts (server/district.js): { id, n, area, r: [x0, y0, x1, y1] | null, g: holder gang | null }
const distAt = (area, x, y) => DIST.find(d => d.area === area && (!d.r || x >= d.r[0] && x < d.r[2] && y >= d.r[1] && y < d.r[3]));
function placeBan(now) {   // walked or warped into another place -> its name, big, for a moment (silent the first time after login)
  if (now - PB.t < 300 || !G || !me) return; PB.t = now;
  const s = P.get(myId); if (!s) return;
  const A = G.areas.find(r => r.in && s.x >= r.x && s.x < r.x + r.w && s.y >= r.y && s.y < r.y + r.h) || areaOf(s.x, s.y);
  const ds = A && distAt(A.id, s.x, s.y), key = A && A.id + (ds ? '|' + ds.id : '');
  if (!A || key === PB.id) return; const first = !PB.id, same = PB.id?.split('|')[0] === A.id; PB.id = key; if (first || !A.name) return;
  if (ds && same && PB.ds === ds.id && now - PB.dt < 20000) return;   // walking back and forth over a district edge: no banner spam
  if (ds) { PB.ds = ds.id; PB.dt = now; kBanner(`ย่าน${ds.n}`, '', 'place'); if (ds.g) turfText(`ถิ่นของแก๊ง ${ds.g.name}`); return; }
  kBanner(A.yard && wd?.houses?.[A.house]?.[0] ? 'บ้าน' + wd.houses[A.house][0] : A.name, '', 'place');
}
