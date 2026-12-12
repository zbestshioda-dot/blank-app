'use strict';
// 🏮 Loy Krathong: krathongs, lanterns, sky lanterns
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part loykrathong.js` line, inside game.js's wrapper)
// ------------------------------------------------------------------ 🏮 Loy Krathong: krathongs drifting on the lake (yours, other players' and
// the town's own), Lanna lanterns and string lights by the landing, sky lanterns rising over the temple; event tile + panels
let LKV = null, LKJ = null, LKIMG = null, lkAsked = false;
const LKF = [], LKS = [];
const lkOnC = () => !!G?.lk && (Date.now() + clockOff) >= G.lk.start && (Date.now() + clockOff) <= G.lk.end;
const lkImgReady = () => !!(LKJ && LKIMG);
function lkLoad() { if (lkAsked) return; lkAsked = true; fetch('assets/loykrathong.json?v=1').then(r => r.json()).then(j => { const im = new Image(); im.onload = () => { LKJ = j; LKIMG = im; }; im.src = 'assets/loykrathong.webp?v=1'; }).catch(() => { lkAsked = false; }); }
function lkUi() {
  const b = $('#lkBtn'); if (!b) return; const on = lkOnC();
  b.classList.toggle('hidden', !on);
  b.classList.toggle('has', on && LKV && !LKV.today);
  $('#lkN').textContent = LKV?.got ? '✔ ได้ชุดแล้ว' : `${Math.min(LKV?.days || 0, 3)}/3 วัน`;
  b.onclick = () => { openPanel({ kind: 'lkev' }); send({ t: 'lkv' }); };
}
function lkEvHtml() {
  const v = LKV || {}, need = v.need || 3, d = Math.min(v.days || 0, need);
  const cells = Array.from({ length: need }, (_, i) => `<div class="ev7Cell ${i < d ? 'got' : i === d && !v.today ? 'ready' : 'lock'}"><small>วันที่ ${i + 1}</small><i>🪷</i>${i === need - 1 ? 'รับชุดฟรี' : 'ลอยกระทง'}</div>`).join('');
  return `<h2>🏮 เทศกาลลอยกระทง 2569</h2>
    <img src="assets/lkbanner.webp?v=1" alt="" style="width:100%;border-radius:12px;display:block;margin:4px 0 8px">
    <div class="sub">📅 21–30 พ.ย. · 🌕 คืนลอยกระทงจริง <b>อังคาร 24 พ.ย.</b> รางวัล x2 + ปล่อยโคมฟรี 1 ลูก<br>
    🪷 ไปที่ <b>ท่าลอยกระทง ริมทะเลสาบ</b> (ระหว่างสะพานท่าน้ำ 2 อัน) หรือ <b>สระบัวในวัด</b> ซื้อกระทง เขียนคำอธิษฐาน แล้วลอย · ได้เงิน/เพชรสุ่ม วันละ 3 ครั้ง<br>
    💕 ลอยพร้อมเพื่อนที่ยืนข้างกัน = ลอยคู่ ประกาศให้ทั้งเมืองรู้ · 🏮 ปล่อยโคมลอยได้ที่ลานหน้าโบสถ์ในวัด<br>
    🎽 ลอยกระทงครบ <b>3 วัน</b> (วันไหนก็ได้) รับ <b>ชุดไทยลอยกระทง</b> ฟรี! ไม่มีขาย</div>
    <div class="ev7Grid" style="grid-template-columns:repeat(3,1fr)">${cells}</div>
    <div class="ev7Ban" style="min-height:0;padding:8px 12px"><div class="ev7Txt"><b style="font-size:18px">รางวัล: ชุดไทยลอยกระทง</b><span>${v.got ? '✔ ได้รับแล้ว ใส่/ถอดที่ ⚙️ ตั้งค่า' : `ลอยแล้ว ${d}/${need} วัน${v.today ? ' (วันนี้ลอยแล้ว ✔)' : ''}`}</span></div><canvas data-of="loykrathong" data-og="m" width="72" height="96"></canvas><canvas data-of="loykrathong" data-og="f" width="72" height="96"></canvas></div>
    ${B('🧭 พาไปท่าลอยกระทง', { fn: 'lkGo' }, 'primary big')}`;
}
const lkWater = (x, y) => G.map.tiles[Math.floor(y)]?.[Math.floor(x)] === 'w';
function lkSpawn(m, amb) {
  if (LKF.length > 40) LKF.splice(0, LKF.findIndex(k => k.amb) + 1 || 1);
  LKF.push({ key: m.k, area: m.area || 'town', sp: m.sp, x: m.x, y: m.y, vx: (Math.random() - .5) * .22, vy: .1 + Math.random() * .12, t0: performance.now() - (m.age || 0), life: amb ? 200e3 : 300e3, name: m.name || '', wish: m.wish || '', pair: m.pair, amb, ph: Math.random() * 7 });
}
function lkSky(m) { LKS.push({ x: m.x, y: m.y, t0: performance.now(), name: m.name || '', ph: Math.random() * 7, vx: (Math.random() - .5) * .25 }); if (LKS.length > 30) LKS.shift(); }
let lkAmbT = 0;
function lkEnts(A, ents, vis) {
  lkLoad(); if (!lkImgReady()) return;
  const tn = performance.now(), dt = Math.min(.1, (tn - (lkEnts.t || tn)) / 1000); lkEnts.t = tn;
  const night = nightLevel() > .2, fest = !!LKV?.fest;
  if (A.id === 'town') {
    for (const d of G.lk.deco) if (vis(d[1], d[2], 4)) ents.push([d[2], 17, { k: 'deco', s: d[0], x: d[1], y: d[2], z: d[3] }]);
  }
  {   // krathongs on the water here (the town lake or the temple's lotus pond)
    const P0 = G.lk.ponds?.[A.id] || [18, 60.4, 35, 61.6], here = LKF.filter(k => k.area === A.id), small = A.id === 'temple';
    if (tn > (lkEnts['a' + A.id] || 0) && here.filter(k => k.amb).length < (small ? (fest ? 8 : 5) : fest ? 26 : 14)) { lkEnts['a' + A.id] = tn + (fest ? 2500 : 5000) + Math.random() * 3000; const sp = ['kr_leaf', 'kr_leaf', 'kr_bread', 'kr_lotus'][Math.random() * 4 | 0]; lkSpawn({ sp, x: P0[0] + Math.random() * (P0[2] - P0[0]), y: P0[1] + Math.random() * (P0[3] - P0[1]), area: A.id }, 1); if (small) { const q = LKF[LKF.length - 1]; q.vx *= .5; q.vy *= .4; } }
    for (let i = LKF.length - 1; i >= 0; i--) {
      const k = LKF[i], age = tn - k.t0; if (age > k.life) { LKF.splice(i, 1); continue; } if (k.area !== A.id) continue;
      const nx = k.x + k.vx * dt, ny = k.y + k.vy * dt;
      if (lkWater(nx + Math.sign(k.vx) * .4, k.y)) k.x = nx; else k.vx = -k.vx;
      if (lkWater(k.x, ny + .3)) k.y = ny; else { k.vy = -Math.abs(k.vy) * .4; if (Math.abs(k.vy) < .02) k.vy = 0; }
      if (vis(k.x, k.y, 2)) ents.push([-1e7 + k.y, 17, { k: 'kr', e: k, age }]);   // on the water: under people standing on the shore
    }
  }
  if (A.id === 'temple') {
    for (const d of G.lk.decoT || []) if (vis(d[1], d[2], 4)) ents.push([d[2], 17, { k: 'deco', s: d[0], x: d[1], y: d[2], z: d[3] }]);
    if (night && tn > lkAmbT && LKS.length < (fest ? 16 : 9)) { lkAmbT = tn + 1800 + Math.random() * 2500; lkSky({ x: A.x + 6 + Math.random() * (A.w - 12), y: A.y + 14 + Math.random() * 12 }); }
    for (let i = LKS.length - 1; i >= 0; i--) { const l = LKS[i], age = (tn - l.t0) / 1000; if (age > 40) { LKS.splice(i, 1); continue; } ents.push([1e7, 17, { k: 'sky', e: l, age }]); }
  }
}
function lkSpr(name, x, y, X, Y, sc = 1) {
  const s = LKJ.sprites[name]; if (!s) return null;
  const w = s[4] * TS * sc, h = w * s[3] / s[2], px = Math.round(x * TS + X - w / 2), py = Math.round(y * TS + Y - h);
  ctx.drawImage(LKIMG, s[0], s[1], s[2], s[3], px, py, Math.round(w), Math.round(h)); return { px, py, w, h };
}
function lkGlow(px, py, r, a) { const g = ctx.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, `rgba(255,200,110,${a})`); g.addColorStop(1, 'rgba(255,170,60,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill(); }
function drawLk(e, X, Y, t) {
  ctx.imageSmoothingEnabled = false; const night = nightLevel(), T = t / 1000;
  if (e.k === 'deco') {
    const sw = e.s === 'lanna' ? Math.sin(T * 1.3 + e.x) * .05 : 0;
    if (e.s === 'lanna') { ctx.strokeStyle = 'rgba(70,45,25,.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(e.x * TS + X, (e.y - e.z - 1.2) * TS + Y); ctx.lineTo(e.x * TS + X, (e.y - e.z - .9) * TS + Y); ctx.stroke(); }
    ctx.save(); ctx.translate(e.x * TS + X, (e.y - e.z) * TS + Y); ctx.rotate(sw); const r = lkSpr(e.s, 0, 0, 0, 0); ctx.restore();
    if (night > .15 && r) lkGlow(e.x * TS + X, (e.y - e.z) * TS + Y - r.h / 2, TS * (e.s === 'lights' ? 1.6 : .9), night * 1.1);
    return;
  }
  if (e.k === 'kr') {
    const k = e.e, bob = Math.sin(T * 1.6 + k.ph) * TS * .03, fade = Math.min(1, (k.life - e.age) / 5000), px = k.x * TS + X, py = k.y * TS + Y + bob;
    ctx.globalAlpha = fade;
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; const rr = (T * .8 + k.ph) % 1; ctx.beginPath(); ctx.ellipse(px, py, TS * (.35 + rr * .35), TS * (.12 + rr * .12), 0, 0, 7); ctx.stroke();
    if (night > .1) lkGlow(px, py - TS * .45, TS * .9, .5 + night);
    lkSpr(k.sp, k.x, k.y + bob / TS + .1, X, Y, .8);
    if (night > .1) { ctx.fillStyle = `rgba(255,${200 + Math.sin(T * 9 + k.ph) * 40 | 0},90,.95)`; ctx.beginPath(); ctx.arc(px, py - TS * .66, TS * .05, 0, 7); ctx.fill(); }
    if (!k.amb && e.age < 9000) { ctx.globalAlpha = fade * Math.min(1, (9000 - e.age) / 1500); sign(`${k.pair ? '💕 ' : '🪷 '}${k.name}${k.wish ? ` · "${k.wish}"` : ''}`, px, py - TS * 1.1, { size: TS * .24, bg: 'rgba(120,60,20,.85)' }); }
    else if (!k.amb && k.name) { ctx.globalAlpha = fade * Math.min(1, (e.age - 8500) / 800) * .9; sign(`${k.pair ? '💕' : '🪷'} ${k.name}`, px, py - TS * .98, { size: TS * .2, bg: 'rgba(120,60,20,.65)' }); }   // the name stays on the krathong while it floats
    ctx.globalAlpha = 1; return;
  }
  if (e.k === 'sky') {
    const l = e.e, x = l.x + Math.sin(e.age * .6 + l.ph) * .5 + l.vx * e.age, y = l.y - e.age * .55, a = Math.min(1, e.age / 1.5, (40 - e.age) / 6), px = x * TS + X, py = y * TS + Y;
    if (py < -TS * 2) return; ctx.globalAlpha = Math.max(0, a);
    lkGlow(px, py - TS * .4, TS * 1.2, .55 + night * .6); lkSpr('skylantern', x, y, X, Y, .9 - Math.min(.4, e.age * .012));
    if (l.name && e.age < 6) sign(`🏮 ${l.name}`, px, py - TS * 1.3, { size: TS * .22, bg: 'rgba(120,60,20,.85)' });
    ctx.globalAlpha = 1;
  }
}
setInterval(() => { if (G && lkOnC()) { lkUi(); } }, 60e3);
