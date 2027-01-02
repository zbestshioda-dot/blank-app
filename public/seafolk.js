'use strict';
/* 🐚 the four who live on the water (server/seafolk.js): what they are doing is seen in their hands, never as a picture over the head (user, 2 Jan). The server sends ac = the thing in hand.
   (part of game.js: `//#part seafolk.js`) */
function sfDo(id, ac, pose, fc) {
  const p = P.get(id); if (!p) return; p.ac = ac; p.acT = performance.now(); p.pose = pose || null;
  if (fc && !p.fc) { p.fcB = { x: p.x, y: p.y + 2.3 }; p.fcT = performance.now(); } p.fc = fc || 0; if (!fc) p.fcB = null;
}
function sfMsg(m) {
  if (m.t === 'seado') return sfDo(m.id, m.ac, m.pose, m.fc);
  if (m.t === 'seasay') { const p = P.get(m.id); if (p) { p.bubble = tr(m.text); p.bt = performance.now() + 2600 + m.text.length * 45; } return; }
  const more = () => dialog({ name: m.name, npc: m.id, instant: true, lines: [m.fix || 'หมู่บ้านซ่อมเสร็จแล้ว ขอบใจทุกคนนะ'], choices: [...(m.fix ? [{ label: 'ดูของที่ต้องใช้ซ่อม', cls: 'primary', fn: () => { dialogClose(); openPanel({ kind: 'seafix' }); } }] : []), { label: 'กลับ', fn: top }] });
  const day = () => dialog({ name: m.name, npc: m.id, instant: true, lines: [m.day.map(([h, t], i) => `${String(h).padStart(2, '0')}:00 ${tr(t)}${sfNow(m.day, i, m.h) ? ' ‹' + tr('ตอนนี้') + '›' : ''}`).join('\n')], choices: [{ label: 'กลับ', fn: top }] });
  const top = () => dialog({ name: m.name, npc: m.id, instant: true, lines: [m.say, ...(m.now ? [`(กำลัง${m.now})`] : [])], choices: [{ label: 'ให้ของ · ดูความสนิท', cls: 'primary', fn: () => { dialogClose(); openPanel({ kind: 'seabond', who: m.sf }); } }, ...(m.ask ? [{ label: 'ถามเรื่องบ้านที่ปิดไว้', fn: () => { dialogClose(); scOp('ask', { id: m.sf }); } }] : []), { label: 'หมู่บ้านเป็นยังไงบ้าง', fn: more }, { label: 'ปกติทำอะไรบ้างทั้งวัน', fn: day }, { label: 'ลาก่อน', fn: dialogClose }] });
  top();
}
// drawn by Codex, each their own sheet (tools/sea_folk.py): steps, a sitting and a sleeping picture; drawCharTo and the faces in windows come here first. n = the picture's height standing
const SF_ART = { samo: [101, {}], tun: [100, {}], phai: [101, {}], men: [87, {}] }, SF_V = 1, sfKey = n => ({ 'ป้าสมอ': 'samo', 'ตาทุ่น': 'tun', 'น้าพาย': 'phai', 'น้องเม่น': 'men' })[n];
const sfPort = (id, m = 'n') => `assets/folk/sv_${id}_${m}.webp?v=${SF_V}`;
const sfImg = id => SF_ART[id][1].im ||= Object.assign(new Image(), { src: `assets/folk/sv_${id}.webp?v=${SF_V}` });
const sfReady = then => { const L = Object.keys(SF_ART).map(sfImg), n = L.filter(i => !i.complete); for (const i of n) i.addEventListener('load', then, { once: true }); return !n.length; };   // all four here? (if not: then() as each one comes)
const sfNap = p => p.ac === 'nap' && !!p.sf && Math.hypot((p.x || 0) - (p.rx || 0), (p.y || 0) - (p.ry || 0)) < .05;   // lying on the planks
function sfChar(g, p, fx, fy, k, view, step, left, seated) {
  const A = SF_ART[p.sf]; if (!A) return false; const im = sfImg(p.sf); if (!im.naturalWidth) return true;
  const z = k * CH_REF / A[0], snap = v => g === ctx ? Math.round(v * DPR) / DPR : v, nap = sfNap(p) && !seated, put = (sx, sy, w, h, y, hh = h) => g.drawImage(im, sx, sy, w, h, -w / 2 * z, y * z, w * z, hh * z);
  g.save(); g.translate(snap(fx), snap(fy)); if (view === 'side' && !left && !nap) g.scale(-1, 1); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const sx = (seated ? 1 : [1, 0, 1, 2][step % 4]) * 96, sy = { front: 0, side: 1, back: 2 }[view] * 112;
  if (nap) put(0, 336, 128, 112, -108);
  else if (seated && view === 'front') put(128, 336, 128, 112, -100);
  else if (seated) { put(sx, sy, 96, 84, -95); put(sx, sy + 84, 96, 28, -11, 12); }   // on a bench seen from behind or from the side: the legs folded
  else put(sx, sy, 96, 112, -108);
  g.restore(); return true;
}
const sfNow = (D, i, h) => { const a = D[i][0], b = D[(i + 1) % D.length][0]; return a < b ? h >= a && h < b : h >= a || h < b; };
function sfEnts(ents, vis) { for (const p of P.values()) if (p.sf && p.ac && !/nap|rod/.test(p.ac) && vis(p.rx, p.ry, 3)) ents.push([p.ry + .31, 41, { draw(X, Y) { sfTool(p, X, Y); } }]); }
function sfTool(p, X, Y) {
  if (Math.hypot(p.x - p.rx, p.y - p.ry) > .05) return; const t = performance.now(), u = TS / 48 * (p.small || 1), s = p.view === 'left' ? -1 : 1, sit = p.pose === 'seat', x = p.rx * TS + X, y = p.ry * TS + Y + TS * .32 - (sit ? TS * (p.view === 'up' ? .3 : .42) : 0), O = '#3b2416';
  const R = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(a * u, b * u, w * u, h * u); }, at = (dx, dy, r, f) => { ctx.save(); ctx.translate(x + s * dx * u, y + dy * u); ctx.scale(s, 1); ctx.rotate(r); f(); ctx.restore(); };
  if (p.ac === 'broom') { const w = Math.sin(t / 250); at(15, -34, -.25 + w * .24, () => { R(O, -2.5, -8, 5, 40); R('#c98e5c', -1.5, -7, 3, 38); R(O, -7, 28, 14, 11); R('#e0b25e', -6, 29, 12, 9); R('#b9843c', -6, 33, 12, 1); for (let i = -4; i < 6; i += 3) R('#b9843c', i, 31, 1, 7); }); if (!FX_LOW) for (let i = 0; i < 3; i++) { const k = (t / 700 + i / 3) % 1; ctx.fillStyle = `rgba(236,216,180,${(.5 * (1 - k)).toFixed(3)})`; ctx.beginPath(); ctx.arc(x + s * (20 + w * 8 + k * 13) * u, y - (2 + k * 7) * u, (1.5 + k * 3) * u, 0, 7); ctx.fill(); } }
  else if (p.ac === 'hammer' || p.ac === 'seek') {
    const c = p.ac === 'seek' ? .3 : (t / 560) % 1, r = p.ac === 'seek' ? 2.5 + Math.sin(t / 500) * .1 : c < .62 ? .9 - c * 1.9 : -.28 + (c - .62) * 3.1;
    at(13, -27, r, () => { R(O, -2.5, -20, 5, 23); R('#c98e5c', -1.5, -19, 3, 21); R(O, -8, -26, 16, 9); R('#9aa4ad', -7, -25, 14, 7); R('#d3dbe0', -7, -25, 14, 2); });
    if (p.ac === 'hammer' && c > .95) { ctx.fillStyle = '#ffe9a8'; for (let i = 0; i < 4; i++) ctx.fillRect(x + s * (30 + Math.cos(i * 1.7) * 7) * u, y - (10 + Math.sin(i * 1.7) * 6) * u, 3 * u, 3 * u); }
  }
  else if (p.ac === 'ladle') { const w = Math.sin(t / 420); at(14, -32, .95 + w * .16, () => { R(O, -2, -4, 5, 34); R('#b9bec4', -1, -3, 3, 32); R(O, -5, 27, 11, 8); R('#d3dbe0', -4, 28, 9, 6); }); }
  else if (p.ac === 'bowl') { at(3, sit ? -19 : -23, 0, () => { const d = Math.sin(t / 380) > .6 ? -4 : 0; R(O, -9, -1, 18, 9); R('#f6efe0', -8, 0, 16, 5); R('#e58a4a', -7, 0, 14, 2); R('#cfc3ac', -6, 5, 12, 2); R(O, 4, -9 + d, 3, 10); R('#c98e5c', 5, -8 + d, 1, 9); }); if (!FX_LOW) { const k = (t / 1500) % 1; ctx.fillStyle = `rgba(255,255,255,${(.3 * (1 - k)).toFixed(3)})`; ctx.beginPath(); ctx.arc(x, y - (28 + k * 12) * u, (2 + k * 3) * u, 0, 7); ctx.fill(); } }
  else if (p.ac === 'net') { const w = Math.sin(t / 340); at(6, -30, 0, () => { ctx.strokeStyle = O; ctx.lineWidth = 2.6 * u; const mesh = () => { ctx.beginPath(); for (let i = 0; i <= 4; i++) { ctx.moveTo((2 + i * 6) * u, 0); ctx.quadraticCurveTo((6 + i * 6 + w) * u, 14 * u, (10 + i * 5) * u, 29 * u); if (i < 4) { ctx.moveTo(0, (4 + i * 7) * u); ctx.quadraticCurveTo(15 * u, (8 + i * 7 + w) * u, 33 * u, (5 + i * 7) * u); } } ctx.stroke(); }; mesh(); ctx.strokeStyle = '#8fd0c4'; ctx.lineWidth = 1.4 * u; mesh(); R('#f6efd9', 8 + w * 6, 6 - w * 3, 9, 2); }); }
  else if (p.ac === 'basket') { svPic('basket', p.rx + s * .62, p.ry + .42, X, Y, { sc: .9 }); const k = (t / 1700) % 1; if (k < .6) { const q = k / .6; at(4 + q * 22, -22 - Math.sin(q * 3.14) * 12, q * 3, () => { R(O, -5, -4, 10, 8); R('#f3b6a0', -4, -3, 8, 6); R('#ffe1d2', -3, -3, 2, 5); }); } }
  else if (p.ac === 'pick') { const q = Math.min(1, (t - (p.acT || 0)) / 900), k = (t / 2200) % 1; at(13, -8 - (k > .5 ? Math.min(1, (k - .5) * 5) : 0) * 24 * q, 0, () => { R(O, -6, -5, 12, 10); R('#f7a98f', -5, -4, 10, 8); R('#ffd9c8', -4, -4, 2, 7); R('#ffd9c8', 1, -4, 2, 7); }); if (k > .7 && !FX_LOW) { ctx.fillStyle = '#fff6cf'; ctx.fillRect(x + s * 20 * u, y - 42 * u, 3 * u, 3 * u); ctx.fillRect(x + s * 8 * u, y - 40 * u, 2 * u, 2 * u); } }
}
