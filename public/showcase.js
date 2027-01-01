// draws atlas sprites into <canvas data-spr> (furniture/vehicles stand on the bottom edge, fish (.fspr) are centred and can scale up)
// 🪪 profile showcase: the car at the back, the character always in front of it, the pet beside
function drawShow(c) {
  const d = JSON.parse(c.dataset.show || '{}'), cs = d.car && `w_${d.car}_s`;
  const g = c.getContext('2d'), W = c.width, H = c.height; g.clearRect(0, 0, W, H);
  if (!d.spic) { const w = Math.min(SC_W, SC_H * W / H), h = w * H / W; g.imageSmoothingEnabled = false; g.drawImage(sceneArt(d.bg), (SC_W - w) / 2, SC_H - h, w, h, 0, 0, W, H); }   // the scene (scenes.js); your own picture is the box's background
  if (d.no) return;   // only the scene (its button in ✏️ แก้ไขหน้าโชว์)
  if (!chImg || (cs && (!atlas || !atlasImg)) || (d.pet && !petPic(d.pet))) return setTimeout(() => drawShow(c), 300);
  const sp = cs && atlas.sprites[cs] && svSpr(cs); if (cs && atlas.sprites[cs] && (!sp || d.hue && vpMask(cs) === null)) return setTimeout(() => drawShow(c), 300);
  if (sp) { const q = svCut(sp, Math.min(W * .78 / sp[5], H * .62 / sp[6])); if (d.hue) hueRot(q.getContext('2d'), d.hue, cs); g.drawImage(q, Math.round((W - q.width) / 2 - (d.pet ? 10 : 0) - (d.sl ? W * .04 : 0)), H - 8 - q.height); }
  const meta = d.pet && petPic(d.pet);
  if (meta) { meta.put(g, W * (d.sl ? .65 : .74), H - 6, Math.min(H * .34 / meta.h, W * .2 / meta.w)); }
  const x0 = sp || meta ? W * (d.sl ? .39 : .42) : W / 2;   // (sl: the first players' seal hangs at the top right: everyone a step to the left)
  if (d.wg) { if (!wingsReady()) return setTimeout(() => drawShow(c), 300); const oc = ctx, ot = TS; ctx = g; TS = H * .5; try { const w = wingAt({ id: 0 }, x0, H - 6, H * .78, 'front', 'down', true, 210); g.imageSmoothingEnabled = false; wingGlow({ id: 0 }, w, 900); drawWings({ id: 0 }, w, 1500); } finally { ctx = oc; TS = ot; } }   // 🕊️
  drawCharTo(g, { g: d.g, lk: d.lk || {}, of: d.of || '' }, x0, H - 6, H * .78 / CH_REF, 'front', 0);
}
// 🖼️ showcase backdrops (free): sky over a floor, picked in ✏️ แก้ไขหน้าโชว์
const SHOW_BG = [['ท้องฟ้า', '#cfe8f7', '#eaf5dc', '#c9b48a'], ['สวนดอกไม้', '#ffe0ef', '#fff4f9', '#7fc27a'], ['ทะเล', '#7fd3ff', '#d8f4ff', '#f2dc9b'], ['หิมะ', '#b9d3ef', '#eef5ff', '#ffffff'],
  ['พระอาทิตย์ตก', '#ff9a6b', '#ffd59a', '#8a5a3c'], ['กลางคืน', '#151a3d', '#3b3f7a', '#2b2b3a'], ['อวกาศ', '#05030f', '#3a1d6e', '#23183d'], ['ป่า', '#9fd9a0', '#d9f2c4', '#5e8a3a'],
  ['ทะเลทราย', '#ffd68a', '#fff0c9', '#e0b25c'], ['ลาวา', '#3a0a0a', '#c0391b', '#2a1414'], ['ซากุระ', '#ffc9de', '#fff0f5', '#e7a3bd'], ['ทอง', '#fff1a8', '#ffe066', '#c9962e']];
const showBg = i => { const b = SHOW_BG[i] || SHOW_BG[0]; return `background:linear-gradient(${b[1]},${b[2]} 70%,${b[3]} 70%)`; };
// 🖼️ place the album picture in the showcase frame: drag to slide it, the slider (or two fingers) zooms, then it is cut to 520x300
function spicCrop(im) {
  const W = 520, H = 300, base = Math.max(W / im.width, H / im.height); let z = 1, ox = 0, oy = 0;
  const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.75);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px';
  box.innerHTML = `<b style="color:#fff">👆 ลากเพื่อเลื่อนรูป · ปรับซูมด้านล่าง</b><canvas width="${W}" height="${H}" style="width:min(92vw,520px);aspect-ratio:${W}/${H};border-radius:12px;touch-action:none;cursor:grab;background:#000"></canvas>
    <input type="range" min="1" max="4" step="0.01" value="1" style="width:min(80vw,400px)"><div style="display:flex;gap:10px"><button type="button" class="sc-no">ยกเลิก</button><button type="button" class="primary sc-ok">✅ ใช้รูปนี้</button></div>`;
  document.body.appendChild(box);
  const cv = box.querySelector('canvas'), g = cv.getContext('2d'), rg = box.querySelector('input');
  const clamp = () => { const k = base * z, mx = Math.max(0, (im.width * k - W) / 2), my = Math.max(0, (im.height * k - H) / 2); ox = Math.max(-mx, Math.min(mx, ox)); oy = Math.max(-my, Math.min(my, oy)); };
  const draw = () => { clamp(); const k = base * z; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.drawImage(im, (W - im.width * k) / 2 + ox, (H - im.height * k) / 2 + oy, im.width * k, im.height * k); };
  const pts = new Map(); let pinch = 0;
  cv.onpointerdown = e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); };
  cv.onpointermove = e => {
    const p = pts.get(e.pointerId); if (!p) return; const sc = W / cv.getBoundingClientRect().width;
    if (pts.size === 1) { ox += (e.clientX - p[0]) * sc; oy += (e.clientY - p[1]) * sc; }
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) { z = Math.max(1, Math.min(4, z * d / pinch)); rg.value = z; } pinch = d; }
    draw(); };
  cv.onpointerup = cv.onpointercancel = e => { pts.delete(e.pointerId); pinch = 0; };
  rg.oninput = () => { z = +rg.value; draw(); };
  box.querySelector('.sc-no').onclick = () => box.remove();
  box.querySelector('.sc-ok').onclick = () => { draw(); let q = .8, d = cv.toDataURL('image/jpeg', q); while (d.length > 110000 && q > .3) { q -= .1; d = cv.toDataURL('image/jpeg', q); } send({ t: 'spic', data: d }); box.remove(); };
  draw();
}
const showCv = (sh, w = 260, h = 150) => `<div class="showBox" style="${/^(data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+|\/u\/[\w.-]+)$/.test(sh.spic || '') ? `background:url(${sh.spic}) center/cover` : showBg(sh.bg)}"><canvas data-show="${esc(JSON.stringify(sh))}" width="${w}" height="${h}"></canvas></div>`;
// 🐣 the egg wobbles, cracks, splits and falls apart (4 pictures), then the pet is shown
function eggCrack(tier, done) {
  if (tier === 'brd') {   // 🥚 the egg from the nest at the ranch: whole → cracked → bursting → open
    const d = document.createElement('div'); d.className = 'hatchPop brHat'; d.innerHTML = `<div><small>กำลังฟัก...</small><span>${[1, 2, 3, 4].map(n => brImg('egg' + n)).join('')}</span></div>`; document.body.appendChild(d); const L = [...d.querySelectorAll('img')], show = n => { L.forEach((e, i) => e.classList.toggle('on', i === n)); FX.play(n === 3 ? 'chime' : 'pop'); };
    show(0); [900, 1700, 2500].forEach((t, i) => setTimeout(() => show(i + 1), t)); return void setTimeout(() => { d.remove(); done(); }, 3000);
  }
  const d = document.createElement('div'); d.className = 'hatchPop'; d.innerHTML = `<div><small>🐣 กำลังฟัก...</small><img src="assets/items2/petegg${tier > 1 ? tier : ''}.webp" width="120" height="120" alt="" style="image-rendering:pixelated"><canvas class="fspr" data-spr="egg_h1" width="120" height="120" style="display:none"></canvas></div>`;   // the egg from the bag (the old drawing of the epic one had a hole in it)
  document.body.appendChild(d); const c = d.querySelector('canvas'); FX.play('pop');
  [1, 2, 3, 4].forEach((n, i) => setTimeout(() => { d.querySelector('img')?.remove(); c.style.display = ''; c.dataset.spr = 'egg_h' + n; bindSpr(d); FX.play(n === 4 ? 'chime' : 'pop'); }, 450 + i * 450));
  setTimeout(() => { d.remove(); done(); }, 2500);
}
// 📐 while arranging: a faint grid round the piece in hand (fades out 3 tiles away), like the build grid in cozy decorating games
function decoGrid(wx, wy, X, Y, bad) {
  const cx = Math.floor(wx), cy = Math.floor(wy), R = 3; ctx.save(); ctx.lineWidth = 1;
  for (let i = -R; i <= R + 1; i++) for (const v of [0, 1]) {
    const a = .65 * (1 - Math.abs(i - .5) / (R + 1)); if (a <= 0) continue; ctx.strokeStyle = bad ? `rgba(255,90,90,${a})` : `rgba(214,160,40,${a})`; ctx.beginPath();
    if (v) { const x = (cx + i) * TS + X; ctx.moveTo(x, (cy - R) * TS + Y); ctx.lineTo(x, (cy + R + 1) * TS + Y); } else { const y = (cy + i) * TS + Y; ctx.moveTo((cx - R) * TS + X, y); ctx.lineTo((cx + R + 1) * TS + X, y); }
    ctx.stroke();
  }
  ctx.restore();
}
function bindSpr(root) {
  const R = Math.min(2, Math.round(devicePixelRatio || 1)), cvs = [...root.querySelectorAll('[data-spr]')], cw = cvs.map(c => { if (c._lw) return 0; const s = getComputedStyle(c); return [parseFloat(s.width), parseFloat(s.height)]; });   // 🔍 sharp on phones: draw at screen pixels (reads first, then writes: no layout thrash)
  cvs.forEach((c, i) => { if (!c._lw) { c._lw = c.width; c._lh = c.height; if (R > 1) { const [w, h] = cw[i] || [], z = w / c._lw; if (!w || (z > .5 && z < 1.05 && Math.abs(h / c._lh - z) < .03)) { /* 🐞 its own size (maybe shrunk by a zoomed menu): pin it, or the 2x canvas shows 2x big */ c.style.width = c._lw + 'px'; c.style.height = c._lh + 'px'; } c.width = c._lw * R; c.height = c._lh * R; } } });
  cvs.forEach(c => { const draw = () => { const n = c.dataset.spr, sp = atlas?.sprites?.[n]; if (!sp || !atlasImg || +c.dataset.hue && vpMask(n) === null) return setTimeout(draw, 300);
    let src = atlasImg, r = sp; if ((HALF_ATLAS || isHD(n)) && SHARP_OK(n, sp)) { const b = bldImg(n); if (b) { src = b; r = [0, 0, b.naturalWidth, b.naturalHeight]; } else if (!BLDI.get(n)?.bad) return setTimeout(draw, 150); }   // 📱 phones: the sprite's own sharp file (some Androids drew garbage from the big half atlas: crop icons showed bits of furniture)
    let W = c._lw || c.width, H = c._lh || c.height, q = c.width / W, fish = c.classList.contains('fspr'), fit = c.classList.contains('vfit'), g = c.getContext('2d'), k = fish ? Math.min((W - 2) / sp[2], (H - 2) / sp[3]) : fit ? Math.min((W - 20) / sp[2], (H - 14) / sp[3]) : Math.min((W - 8) / sp[2], (H - 6) / sp[3], 1.6);
    if (fish && k * q >= 2) k = Math.floor(k * q) / q;   // 🐟 whole screen pixels per sprite pixel: even, crisp blocks (an uneven ×2.3 looked broken)
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(q, 0, 0, q, 0, 0); g.imageSmoothingEnabled = !fish || k * q < 1; g.imageSmoothingQuality = 'high';
    if (+c.dataset.hue) { const t = document.createElement('canvas'); t.width = Math.ceil(sp[2] * k * q); t.height = Math.ceil(sp[3] * k * q); const tg = t.getContext('2d'); tg.imageSmoothingQuality = 'high'; tg.drawImage(src, r[0], r[1], r[2], r[3], 0, 0, t.width, t.height); hueRot(tg, +c.dataset.hue, n); src = t; r = [0, 0, t.width, t.height]; }   // painted before it is put in its place: the paint mask lies on the picture
    g.drawImage(src, r[0], r[1], r[2], r[3], (W - sp[2] * k) / 2, fish ? (H - sp[3] * k) / 2 : H - 3 - sp[3] * k, sp[2] * k, sp[3] * k); }; draw(); });
}