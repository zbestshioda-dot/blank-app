// ------------------------------------------------------------------ pictures on the shelf: drawn when they come near the screen, kept through redraws (no flicker)
const SV_CV = new Map(), SV_IMG = new Map(); let SV_IO = null;
function svImg(src) { let im = SV_IMG.get(src); if (!im) { im = new Image(); im.src = src; SV_IMG.set(src, im); } return im.complete && im.naturalWidth ? im : null; }
function svSpr(n) {   // a town / furniture picture: [image, sx, sy, sw, sh, full width, full height] once it is there
  const s = atlas?.sprites?.[n]; if (!s || !atlasImg) return null; const f = HALF_ATLAS ? 2 : 1, veh = RIDEN.test(n);
  if ((HALF_ATLAS || isHD(n)) && SHARP_OK(n, s)) { const im = svImg(`assets/bld/${n}.webp?v=${veh ? VEH_V : AV}${bldTag(n)}`); return im && [im, 0, 0, im.naturalWidth, im.naturalHeight, s[2] * f, s[3] * f]; }
  return [atlasImg, ...s, s[2] * f, s[3] * f];
}
function svCut([im, sx, sy, sw, sh, W, H], k) {   // that picture k× its own size: whole-number steps first, then smooth down (pixels stay crisp and even)
  const w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k)), c = document.createElement('canvas'), g = c.getContext('2d'), up = w / sw; c.width = w; c.height = h; g.imageSmoothingQuality = 'high';
  if (up <= 1.02) g.drawImage(im, sx, sy, sw, sh, 0, 0, w, h);
  else { const n = Math.ceil(up), t = document.createElement('canvas'), q = t.getContext('2d'); t.width = sw * n; t.height = sh * n; q.imageSmoothingEnabled = false; q.drawImage(im, sx, sy, sw, sh, 0, 0, sw * n, sh * n); g.drawImage(t, 0, 0, w, h); t.width = 0; }
  return c;
}
// 🎆 the night fair behind the January pass prizes (their closer look, passview.js)
const svFair = (g, W, H) => { const im = svImg(`assets/nb/ev_newyear.webp?v=${NB_ART_V}`); g.fillStyle = '#0b2430'; g.fillRect(0, 0, W, H); if (!im) return; const k = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * k; g.drawImage(im, (W - w) / 2, H - im.naturalHeight * k, w, im.naturalHeight * k); g.fillStyle = 'rgba(8,24,38,.38)'; g.fillRect(0, 0, W, H); };
const svShade = (g, x, y, r) => { g.fillStyle = 'rgba(70,40,12,.24)'; g.beginPath(); g.ellipse(x, y, r, r * .2, 0, 0, 7); g.fill(); };
const svChar = (sheet, v) => { const f = `${v === 'f' && CH_ATLAS.rows[`f${sheet}:down0`] !== undefined ? 'f' : ''}${sheet}:down0`; return CH_ATLAS.rows[f] === undefined || chSrc(f); };   // is that outfit's sheet in yet?
const svHead = (g, W, H, lk, view, left, z = 96) => { const s = H / z; g.imageSmoothingEnabled = true; drawCharTo(g, { g: me.gender, lk: { ...(me.look || {}), ...lk } }, W / 2, (z + 28) * s, 114 * s / CH_REF, view, 0, left); };
const SV_PIC = {   // (id, W, H, R = screen pixels per CSS px) → a painter once everything it needs is loaded
  f: (id, W, H, R) => { const q = svSpr(furnSpr(id)); if (!q) return null; const k = Math.min(W * .9 / q[5], H * .92 / q[6], 2 * R); return g => { const c = svCut(q, k); svShade(g, W / 2, H - 5 * R, c.width * .46); g.drawImage(c, Math.round((W - c.width) / 2), H - 4 * R - c.height); }; },
  v: (id, W, H, R) => { const q = svSpr(`w_${id}_s`); if (!q) return null; const k = Math.min(W * .94 / q[5], H * .84 / q[6]); return g => { const c = svCut(q, k); svShade(g, W / 2, H - 6 * R, c.width * .47); g.drawImage(c, Math.round((W - c.width) / 2), H - 5 * R - c.height); if (me.vpaint?.[id]) hueRot(g, me.vpaint[id]); }; },
  p: (id, W, H, R) => { const m = PET_AT?.pets[id]; if (!m || !petGet()) return null; const [bx, by, bw, bh] = petBox(m.row), C = PET_AT.cell, k = Math.min(W * .8 / bw, H * .86 / bh, 2.4 * R), n = Math.ceil(k); return g => { const t = document.createElement('canvas'), q = t.getContext('2d'); t.width = bw * n; t.height = bh * n; q.imageSmoothingEnabled = false; petDraw(q, bx, m.row * C + by, bw, bh, 0, 0, bw * n, bh * n); svShade(g, W / 2, H - 6 * R, bw * k * .4); g.imageSmoothingQuality = 'high'; g.drawImage(t, (W - bw * k) / 2, H - 5 * R - bh * k, bw * k, bh * k); }; },
  o: (id, W, H, R) => { const [of, v] = id.split('|'), sh = OUTFIT_SHEET[G.outfitDefs[of]?.base || of]; if (!chImg || !CH_ATLAS || !chStill(() => svChar(sh, v))) return null; return g => { svShade(g, W / 2, H - 6 * R, W * .27); g.fillStyle = '#fff8'; g.beginPath(); g.ellipse(W / 2, H - 7 * R, W * .24, W * .045, 0, 0, 7); g.fill(); chStill(() => drawCharTo(g, { g: v, lk: { hs: 'bald' }, of }, W / 2, H - 6 * R, (H - 8 * R) / 1.02 / CH_REF, 'front', 0)); }; },   // a shop dummy: no hair
  l: (id, W, H) => { const [cat, i] = id.split('|'); if (!chImg || !CH_ATLAS || !chSrc((me.gender === 'f' && CH_ATLAS.at['f:down0'] ? 'f:' : '') + 'down0') || !HAIRS) return null; return g => svHead(g, W, H, { [cat]: i }, 'front'); },
  w: (id, W, H, R) => { const [w, i] = id.split('|'); if (!TEXA) return null; return g => svRoom(g, W, H, w === 'hfloor' ? i : 'fl_wood', w === 'hwall' ? G.shop.hwalls[i] : { c: '#efe3cb' }, 34 * R, H * (w === 'hfloor' ? .42 : .74)); },
  b: (id, W, H) => g => { const b = G.balloons[id], L = id === 'bunch' ? ['red', 'blue', 'yellow', 'green', 'pink'] : [id], oc = ctx; ctx = g; try { L.forEach((k, i) => { const B = G.balloons[k], x = W / 2 + (i - (L.length - 1) / 2) * W * .17, y = H * (.36 + (i % 2) * .12), r = Math.min(W, H) * (L.length > 1 ? .17 : .27); g.strokeStyle = '#7a5a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + r); g.quadraticCurveTo(x - W * .05, H * .8, W / 2, H * .98); g.stroke(); balloonShape(x, y, r, B.c, B.sh); }); } finally { ctx = oc; } },
};
function svDraw(c) {
  if (!c.isConnected) return; const R = Math.min(3, Math.max(1, devicePixelRatio || 1)), w = c.clientWidth, h = c.clientHeight, k = c.dataset.svc.replace(/^pick>/, ''), i = k.indexOf(':');
  let paint = null; if (w && h) try { paint = SV_PIC[k.slice(0, i)](k.slice(i + 1), Math.round(w * R), Math.round(h * R), R); } catch (e) { return console.error('svDraw', k, e); }
  if (!paint) { if ((c._n = (c._n || 0) + 1) < 120) setTimeout(() => svDraw(c), 100); return; }
  c.width = Math.round(w * R); c.height = Math.round(h * R); paint(c.getContext('2d')); c._ok = 1;
}
function svBind(root) {   // (called by bindPanel)
  if (root.id === 'svPop' || root.id !== 'panelBody' && !root.querySelector('canvas[data-svc]')) return;
  const L = [...root.querySelectorAll('canvas[data-svc]')]; SV_IO?.disconnect(); SV_IO = null;
  if (L.length) SV_IO = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { SV_IO?.unobserve(e.target); svDraw(e.target); } }, { root: $('#panel .sheet'), rootMargin: '260px' });
  for (const c of L) { const k = c.dataset.svc, o = SV_CV.get(k); if (o?._ok && !o.isConnected && o.dataset.svc === k) c.replaceWith(o); else { SV_CV.set(k, c); SV_IO.observe(c); } }
  for (const [k, c] of SV_CV) if (!c.isConnected) { c.width = c.height = 0; SV_CV.delete(k); }   // (phones cap all canvases together)
  if (!L.length) SV_IMG.clear();
  const sh = $('#panel .sheet'), fr = root.querySelector('.svFront'); if (fr && sh && !sh._svUp) { sh._svUp = 1; sh.addEventListener('scroll', () => { const f = $('#panel .svFront'); if (f) f.parentElement.classList.toggle('svUp', sh.scrollTop > f.offsetHeight - 30); }, { passive: true }); }   // the chips are at the top now: leave room for ✕
  const q = root.querySelector('#svQ'); if (q) q.oninput = () => { panel.svq = q.value; svFound(root); };
}
function svFound(root) {   // 🔍 only the shelves and the counter are drawn again: the box keeps the keyboard
  const t = document.createElement('template'); t.innerHTML = svPanel(panel);
  for (const q of ['.svG', '.svBar']) { const a = root.querySelector(q), h = t.content.querySelector(q)?.innerHTML; if (a && h !== undefined && a._h !== h) { a._h = h; a.innerHTML = h; bindPanel(a); } }
}
function svClose() { svPopDraw(); SV_IO?.disconnect(); for (const c of SV_CV.values()) c.width = c.height = 0; SV_CV.clear(); SV_IMG.clear(); }   // the shop is shut: give the phone its memory back
// ------------------------------------------------------------------ the stage of the closer look
let SV_RAF = 0;
function svStageRun(c) {
  cancelAnimationFrame(SV_RAF); const R = Math.min(2, Math.max(1, devicePixelRatio || 1)), W = c.clientWidth || 340, H = c.clientHeight || 220, g = c.getContext('2d'), [k, v] = c.dataset.k.split('|').length > 2 ? [c.dataset.k.slice(0, c.dataset.k.lastIndexOf('|')), c.dataset.k.slice(c.dataset.k.lastIndexOf('|') + 1)] : c.dataset.k.split('|'), S = { W, H, R, id: k.slice(2), v, m: {} };
  c.width = W * R; c.height = H * R; let at = 0, bad = 0;
  const loop = t => {
    if (!c.isConnected) return; SV_RAF = requestAnimationFrame(loop); if (t - at < 32) return; at = t;
    g.setTransform(R, 0, 0, R, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    try { SV_SCENE[k[0]](g, S, t); } catch (e) { if (++bad > 3) { cancelAnimationFrame(SV_RAF); console.error('svStage', k, e); } }
  };
  SV_RAF = requestAnimationFrame(loop);
}
const svMe = () => ({ ...(P.get(myId) || {}), id: -1, g: me.gender, lk: me.look || {}, ps: 0, pt: 0, whlT: 0, pose: '', hh: 0, armsUp: 0 });
const svKeep = (S, k, w, h, draw) => { let c = S.m[k]; if (!c) { c = S.m[k] = document.createElement('canvas'); c.width = Math.round(w * S.R); c.height = Math.round(h * S.R); const g = c.getContext('2d'); g.scale(S.R, S.R); g.imageSmoothingQuality = 'high'; if (draw(g) === false) delete S.m[k]; } return c; };   // drawn once, kept while the stage is open
const svTile = (g, n, x, y, T, i = 0, j = 0) => { const s = TEXA?.sprites[n]; if (!s) return; const q = TEXA.tile; g.drawImage(TEXA.img, s[0] + (i & 1 ? q : 1), s[1] + (j & 1 ? q : 1), q - 1, q - 1, x, y, T + .6, T + .6); };
function svRoom(g, W, H, floor, wall, T, y0) {   // a corner of a room: wallpaper with its rail and skirting (same as in the houses), the floor laid in tiles
  g.fillStyle = shade(wall.c, .05); g.fillRect(0, 0, W, y0); const n = Math.ceil(W / T), top = y0 - T;
  g.fillStyle = wall.c; g.fillRect(0, top, W, T); g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < n * 4; i++) g.fillRect(i * T / 4 + T / 8 - 1, 0, 2, y0 - T * .42);
  if (wall.pat) { const oc = ctx, ot = TS; ctx = g; TS = T; try { for (let y = top; y > -T * 2; y -= T * 1.48) for (let i = 0; i < n; i++) wallPat(wall, i * T, y, T + 1, i); } finally { ctx = oc; TS = ot; } }
  g.fillStyle = shade(wall.c, -.18); g.fillRect(0, y0 - T * .4, W, T * .3); g.fillStyle = shade(wall.c, .12); g.fillRect(0, y0 - T * .43, W, Math.max(2, T * .05)); g.fillStyle = shade(wall.c, -.45); g.fillRect(0, y0 - T * .12, W, T * .12);
  g.fillStyle = '#b98f62'; g.fillRect(0, y0, W, H - y0); for (let j = 0; y0 + j * T < H; j++) for (let i = 0; i < n; i++) svTile(g, floor, i * T, y0 + j * T, T, i, j);
  const s = g.createLinearGradient(0, y0, 0, y0 + T * .5); s.addColorStop(0, 'rgba(40,20,5,.28)'); s.addColorStop(1, 'rgba(40,20,5,0)'); g.fillStyle = s; g.fillRect(0, y0, W, T * .5);
}
function svYard(g, W, H, T, y0) {   // the garden: sky, a hedge, the lawn
  const s = g.createLinearGradient(0, 0, 0, y0); s.addColorStop(0, '#9fd8f5'); s.addColorStop(1, '#e8f7fb'); g.fillStyle = s; g.fillRect(0, 0, W, y0);
  g.fillStyle = '#fffc'; for (const [x, y, r] of [[.16, .22, 13], [.24, .17, 17], [.33, .24, 12], [.74, .13, 11], [.81, .1, 15], [.89, .15, 11]]) { g.beginPath(); g.arc(W * x, H * y, r, 0, 7); g.fill(); }
  const h = atlas && svSpr('hedge'); g.fillStyle = '#6fae52'; g.fillRect(0, y0, W, H - y0); for (let j = 0; y0 + j * T < H; j++) for (let i = 0; i * T < W; i++) svTile(g, 'g_grass', i * T, y0 + j * T, T, i, j);
  if (h) { const c = svCut(h, T / 48 * 2), w = c.width / 2, z = c.height / 2; for (let x = -w * .3; x < W; x += w * .96) g.drawImage(c, x, y0 - z * .72, w, z); }
}
const svTurn = t => { const u = (t / 5200) % 1; return u < .4 ? ['front'] : u < .55 ? ['side', true] : u < .85 ? ['back'] : ['side', false]; };   // turning on the spot: front, side, back, the other side
const SV_SCENE = {
  f(g, S, t) {   // you beside it, so its size is plain to see
    const { W, H } = S, k = S.id, f = G.shop.furniture[k], yard = f.cat === 'garden', q0 = svSpr(furnSpr(k)); if (!q0 || !TEXA) return;
    const hang = /ติดผนัง|กรอบรูป|กรอบ|^หน้าต่าง|^ม่าน|กุ๊กกู|^นาฬิกาแขวน|^ภาพ|^ชั้น.*แขวน/.test(f.name) && !/ตั้งพื้น|ขาตั้ง|กั้นห้อง/.test(f.name), rug = /^พรม/.test(f.name), wT = q0[5] / 48, hT = q0[6] / 48, T = Math.min(64, (W * (rug ? .7 : .52)) / wT, (H - 46) / Math.max(hT, 1.95)), y0 = H * .56, fy = H - 26;
    g.drawImage(svKeep(S, 'bg', W, H, q => yard ? svYard(q, W, H, 52, y0) : svRoom(q, W, H, 'fl_oak', { c: '#efe3cb' }, 52, y0)), 0, 0, W, H);
    const V = f.rot && furnView(k, Math.floor(t / 1500) % 4), n = V ? V[0] : furnSpr(k), q = svSpr(n) || q0, c = svKeep(S, n, q[5] * T / 48, q[6] * T / 48, x => { x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(svCut(q, T / 48 * S.R), 0, 0); }), w = c.width / S.R, h = c.height / S.R, x = rug ? W / 2 : W * .66, y = hang ? y0 - T * .25 : fy;
    if (f.glow) { const l = g.createRadialGradient(x, y - h * .6, 4, x, y - h * .6, h * .9 + 20), a = .5 + Math.sin(t / 500) * .12; l.addColorStop(0, `rgba(255,232,150,${a})`); l.addColorStop(1, 'rgba(255,232,150,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H); }
    if (!hang && !rug) svShade(g, x, y - 1, w * .46);
    g.save(); g.translate(x, 0); if (V?.[1]) g.scale(-1, 1); g.drawImage(c, -w / 2, y - h, w, h); g.restore();
    const cx = rug ? W / 2 : Math.max(34, Math.min(W * .24, x - w / 2 - 26)), cy = rug ? y - h * .4 : fy; svShade(g, cx, cy, T * .34); if (chImg) drawCharTo(g, svMe(), cx, cy, T * 1.55 / CH_REF, 'front', 0);
  },
  v(g, S, t) {   // on the road, you riding it
    const { W, H, id } = S, v = G.shop.vehicles[id], sp = vehSpr(id, 'side'); if (!sp || !TEXA) return;
    const z = VEH_SCALE[id] || 1, T = Math.min(88, W * .8 / (sp[2] / atlas.tile * z), (H - 62) / Math.max(sp[3] / atlas.tile * z, 1.9)), air = v.kind === 'heli' || v.fly, y0 = H * .6, off = t * .09, sky = g.createLinearGradient(0, 0, 0, y0);
    sky.addColorStop(0, v.gem ? '#6C5BB0' : '#9fd8f5'); sky.addColorStop(1, v.gem ? '#F6C7C0' : '#eef9f6'); g.fillStyle = sky; g.fillRect(0, 0, W, y0);
    if (v.gem) for (let i = 0; i < 16; i++) { g.fillStyle = `rgba(255,255,255,${.3 + .5 * Math.abs(Math.sin(t / 700 + i))})`; g.fillRect((i * 97) % W, (i * 41) % (y0 * .5), 2, 2); }
    const far = svKeep(S, 'far', W + 300, 120, q => { let ok = 0; ['tree', 'bush', 'tree_oak', 'tree2', 'bush2', 'tree_pink', 'bush'].forEach((n, i) => { const s = svSpr(n); if (!s) return; ok++; const c = svCut(s, 1.1), w = c.width / 1.5, h = c.height / 1.5, x = i * (W + 300) / 7; q.drawImage(c, x, 118 - h, w, h); }); return ok === 7; });
    const L = W + 300, fx = (off * .5) % L; g.drawImage(far, fx - L, y0 - 112, L, 120); g.drawImage(far, fx, y0 - 112, L, 120);
    const road = svKeep(S, 'road', W + 88, H - y0, q => { for (let i = 0; i * 44 < W + 88; i++) { svTile(q, 'g_grass', i * 44, 0, 44, i, 0); for (let j = 0; j < 4; j++) svTile(q, 'g_asphalt', i * 44, 20 + j * 44, 44, i, j); } q.fillStyle = '#d8cdb6'; q.fillRect(0, 16, W + 88, 6); q.fillStyle = '#a79a80'; q.fillRect(0, 21, W + 88, 2); });
    g.drawImage(road, (off * 1.6) % 88 - 88, y0, W + 88, H - y0);
    const y = H - (air ? 40 : 22), oc = ctx, ot = TS; g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const u = (t / 700 + i * .27) % 1, x = W * (.35 + u * .75), yy = y - 14 - i * 17; g.globalAlpha = 1 - u; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 26, yy); g.stroke(); } g.globalAlpha = 1;
    svShade(g, W / 2, H - 20, sp[2] / atlas.tile * z * T * .46); ctx = g; TS = T;
    try { drawRide({ ...svMe(), veh: id }, v, W / 2, y - (air ? 8 : Math.abs(Math.sin(t / 130)) * 1.2), T * 1.55 / CH_REF, 'side', 'left'); } finally { ctx = oc; TS = ot; }
  },
  p(g, S, t) {   // it walks to and fro on the grass, with its light and its own sparks
    const { W, H, id } = S, pt = G.pets[id], m = PET_AT?.pets[id]; if (!m || !petGet()) return; const C = PET_AT.cell, size = 118 * m.sz, gem = pt.gem || pt.adm, y0 = H * .62, py = H - 30;
    const cyc = (t / 4800) % 1, walk = cyc < .8, u = walk ? cyc / .8 : 0, back = u > .5, x = walk ? (back ? 1 - (u - .5) * 2 : u * 2) * (W - 170) + 85 : 85;
    const h = PET_FLOAT.has(id) ? 18 + Math.sin(t / 380) * 5 : PET_HOP.has(id) && walk ? Math.abs(Math.sin(t / 160)) * 16 : walk ? Math.abs(Math.sin(t / 160)) * 3 : 0, grp = walk ? 2 : 0, fr = walk ? Math.floor(t / 140) % Math.max(1, m.n[grp]) : 0;
    if (id === 'luckygoat') svFair(g, W, H);
    else if (gem) { const s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#2a1d5c'); s.addColorStop(.7, '#6b4bb0'); g.fillStyle = s; g.fillRect(0, 0, W, H); for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(255,255,255,${.35 + .6 * Math.abs(Math.sin(t / 600 + i))})`; g.fillRect((i * 137) % W, (i * 61) % (H - 80), 2, 2); } g.fillStyle = '#3e2a78'; g.fillRect(0, y0, W, H - y0); g.fillStyle = '#5a40a0'; for (let i = 0; i < W; i += 24) g.fillRect(i, y0, 12, 4); }
    else if (TEXA) g.drawImage(svKeep(S, 'bg', W, H, q => svYard(q, W, H, 52, y0)), 0, 0, W, H);
    svShade(g, x, py, size * .3); const oc = ctx; ctx = g; try { if (pt.aura) petAura(x, py, h, size, size, t, pt.aura); else if (pt.rar >= 5) petGlow(x, py - h - size * .45, size, t); } finally { ctx = oc; }
    g.save(); g.imageSmoothingEnabled = false; g.translate(x, py - h); if (walk && back) g.scale(-1, 1); petDraw(g, (grp * 4 + fr) * C, m.row * C, C, C, -size / 2, -size + size * .03, size, size); g.restore();
    const L = S.m.fx ||= []; if (pt.fx && t > (S.m.at || 0)) { S.m.at = t + (walk ? 420 : 1300); L.push({ x: x + (Math.random() - .5) * 60, y: py - h - size * .4, t }); }
    g.textAlign = 'center'; for (let i = L.length - 1; i >= 0; i--) { const a = (t - L[i].t) / 1400; if (a >= 1) { L.splice(i, 1); continue; } g.globalAlpha = 1 - a; g.font = `${Math.round(20 + 6 * a)}px sans-serif`; g.fillText(pt.fx, L[i].x, L[i].y - a * 70); } g.globalAlpha = 1;
  },
  o(g, S, t) {   // the fitting room: you in it, turning round
    const { W, H, id, v } = S, fair = OF_AURA[id] === 'fair'; if (!chImg || !TEXA) return; if (fair) svFair(g, W, H); else g.drawImage(svKeep(S, 'bg', W, H, q => svRoom(q, W, H, 'fl_marble', { c: '#f3d9e4', pat: 'damask' }, 46, H * .68)), 0, 0, W, H);
    const y = H - (fair ? 40 : 24), h = Math.min(196, H - (fair ? 96 : 52)), x = W / 2, l = g.createRadialGradient(x, y - h * .5, 10, x, y - h * .5, h * .8); l.addColorStop(0, 'rgba(255,250,225,.75)'); l.addColorStop(1, 'rgba(255,250,225,0)'); g.fillStyle = l; if (!fair) g.fillRect(0, 0, W, H);
    if (!fair) for (const [r, a, c] of [[74, 8, '#9c4a70'], [74, 3, '#f7dbe7'], [62, 1, '#fff2f7']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y + a, r, r * .2, 0, 0, 7); g.fill(); }
    const q = { id: 3, g: v || me.gender, lk: me.look || {}, of: id }, [view, left] = svTurn(t), step = Math.floor(t / 170) % 4, au = auraOf(q), mk = id === MASK_OF, oc = ctx, ot = TS; ctx = g; TS = h / 1.55;
    try { if (au !== undefined) drawAura(x, y, h, t, false, au); if (mk) maskFx(q, x, y, h, t, false, view, left, step); drawCharTo(g, q, x, y, h / CH_REF, view, step, left); if (mk) maskFx(q, x, y, h, t, true, view, left, step); if (au !== undefined) drawAura(x, y, h, t, true, au); } finally { ctx = oc; TS = ot; }
  },
  l(g, S, t) {   // the barber's mirror: your head from every side
    const { W, H, id, v } = S, i = v || id.split('|')[1], cat = id.split('|')[0], l = g.createLinearGradient(0, 0, W, H); l.addColorStop(0, '#d9ecf6'); l.addColorStop(.5, '#f6fcff'); l.addColorStop(1, '#cfe4f1'); g.fillStyle = l; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffffff70'; g.beginPath(); g.moveTo(W * .08, 0); g.lineTo(W * .3, 0); g.lineTo(W * .06, H); g.lineTo(-W * .16, H); g.fill(); if (!chImg || !HAIRS) return; const [view, left] = cat === 'face' ? ['front'] : svTurn(t); svHead(g, W, H, { [cat]: i }, view, left, 112);
  },
  w(g, S) {
    const { W, H, id, v } = S, w = id.split('|')[0], i = v || id.split('|')[1]; if (!TEXA) return; const fl = w === 'hfloor', y0 = H * (fl ? .42 : .7), T = 52, fy = H - 16;
    g.drawImage(svKeep(S, 'bg', W, H, q => { svRoom(q, W, H, fl ? i : 'fl_wood', fl ? { c: '#efe3cb' } : G.shop.hwalls[i], T, y0); let ok = 1; for (const [n, x] of [['f_plant2', .84], ['f_floorlamp', .13]]) { const s = svSpr(n); if (!s) { ok = 0; continue; } const c = svCut(s, 2 * T / 48); q.drawImage(c, W * x - c.width / 4, y0 + 18 - c.height / 2, c.width / 2, c.height / 2); } return !!ok; }), 0, 0, W, H);
    svShade(g, W / 2, fy, T * .34); if (chImg) drawCharTo(g, svMe(), W / 2, fy, T * 1.7 / CH_REF, 'front', 0);
  },
  b(g, S, t) { const { W, H, id } = S; if (TEXA) g.drawImage(svKeep(S, 'bg', W, H, q => svYard(q, W, H, 52, H * .66)), 0, 0, W, H); const T = 72, oc = ctx, ot = TS, x = W / 2 - 14, y = H - 20; svShade(g, x, y, T * .32); ctx = g; TS = T; try { const o = { bl: 1, l: 0, bx: .35, y: .5 }; drawBalloon(id, x, y - T * 1.5, T * 1.5, 0, t, 0, o); if (chImg) hhChar(svMe(), o, x, y, T * 1.55 / CH_REF, 'front', 0, false); } finally { ctx = oc; TS = ot; } },
};
