'use strict';
// 🏚️ haunted house: ghosts, static, house map, jump-scares, waiting queue
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part haunted.js` line, inside game.js's wrapper)
// 🏚️ บ้านผีสิง (server: hgTick, rules in server/haunt.js): the team's state, the dark with flashlights, the ghosts, things on the floor, the candles
let HGV = null, HGL = null;
const HG_IMG = {}; for (const k of ['krasue', 'pop', 'nang', 'kuman', 'pret']) { const i = new Image(); i.src = `assets/haunt_${k}.webp?v=1`; HG_IMG[k] = i; }   // painted ghosts (1 row x 3 frames) when they exist, else the town ghost tinted
const HG_LOOK = { krasue: ['hue-rotate(-60deg) saturate(3)', 1], pop: ['grayscale(1) brightness(.7)', 1.05], nang: ['hue-rotate(160deg) saturate(1.6)', 1.1], kuman: ['sepia(1) saturate(5) brightness(1.1)', .75], pret: ['grayscale(.5) hue-rotate(70deg) brightness(.8)', 1.4] };
const hgIn = () => { const m = P.get(myId); return !!(HGV?.on && m && roomOf(m.x, m.y)?.rk === 'haunt'); };
const hgDown = id => !!HGV?.on && !!HGV.down?.includes(id);
const HG_IT = new Image(); HG_IT.src = 'assets/haunt_items.webp?v=1';   // 9 icons, 64 px each: 3 keys, incense, thread, holy water, photo, candle, talisman
const HG_IT_I = { k0: 0, k1: 1, k2: 2, incense: 3, thread: 4, water: 5, photo: 6, yant: 8 };
const hgIcon = (i, x, y, sz) => { if (!HG_IT.naturalWidth) return false; ctx.imageSmoothingEnabled = false; ctx.drawImage(HG_IT, i * 64, 0, 64, 64, x - sz / 2, y - sz / 2, sz, sz); return true; };
// 👁️ where each painted ghost's eyes are, per frame (fractions of the frame; measured from public/assets/haunt_<kind>.png)
const HG_EYES = {"krasue":[[[0.42,0.32],[0.63,0.32]],[[0.42,0.302],[0.63,0.302]],[[0.42,0.32],[0.63,0.32]]],"pop":[[[0.3,0.29],[0.47,0.29]],[[0.3,0.29],[0.47,0.29]],[[0.3,0.29],[0.47,0.29]]],"nang":[[[0.55,0.365]],[[0.56,0.216]],[[0.55,0.365]]],"kuman":[[[0.41,0.41],[0.64,0.41]],[[0.428,0.321],[0.658,0.321]],[[0.446,0.41],[0.676,0.41]]],"pret":[[[0.42,0.11],[0.59,0.11]],[[0.42,0.11],[0.59,0.11]],[[0.518,0.199],[0.688,0.199]]]};
function drawHGhost(p, X, Y, t, fade = 1) {
  const u = TS, k = Math.abs(p.id) * 1.3, px = p.rx * u + X, py = p.ry * u + Y - u * (.2 + Math.sin(t / 380 + k) * .08), L = HG_LOOK[p.hg] || ['', 1];
  const own = HG_IMG[p.hg]?.naturalWidth ? HG_IMG[p.hg] : null, img = own || (GHOST_IMG.naturalWidth ? GHOST_IMG : null);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(p.rx * u + X, p.ry * u + Y, u * .34, u * .12, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.globalAlpha = (.85 + Math.sin(t / 500 + k) * .1) * fade; ctx.imageSmoothingEnabled = false;
  if (img) {
    const fw = img.naturalWidth / 3, fh = img.naturalHeight, gh = u * 1.6 * L[1], gw = gh * fw / fh, fr = [0, 1, 2, 1][Math.floor(t / 220 + k) % 4];
    if (!own) ctx.filter = L[0]; ctx.drawImage(img, fr * fw, 0, fw, fh, px - gw / 2, py - gh + u * .3, gw, gh); ctx.filter = 'none';
    const E = own && HG_EYES[p.hg]?.[fr];
    if (E) { ctx.globalAlpha = .75 + Math.sin(t / 170 + k) * .25; ctx.globalCompositeOperation = 'lighter';   // 🔴 glowing red eyes, bright even in the dark
      for (const [ex, ey] of E) { const x = px - gw / 2 + ex * gw, y = py - gh + u * .3 + ey * gh, r = gw * .045, gr = ctx.createRadialGradient(x, y, 0, x, y, r * 2.4);
        gr.addColorStop(0, 'rgba(255,80,60,1)'); gr.addColorStop(.35, 'rgba(255,20,20,.7)'); gr.addColorStop(1, 'rgba(255,0,0,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, 7); ctx.fill(); }
      ctx.globalCompositeOperation = 'source-over'; }
  } else { ctx.fillStyle = '#dfe8ff'; ctx.beginPath(); ctx.arc(px, py - u * .6, u * .4 * L[1], 0, 7); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = `rgba(255,40,60,${.35 + Math.sin(t / 200) * .2})`; ctx.lineWidth = Math.max(2, u * .05); ctx.beginPath(); ctx.ellipse(p.rx * u + X, p.ry * u + Y, u * .5, u * .18, 0, 0, 7); ctx.stroke();
}
const HG_DARK = document.createElement('canvas');
// 🔊 recorded scares (assets/sfx/haunt_*.mp3, free-licence clips): loaded the first time you go in, played through Web Audio
const HG_SFX = {};
function hgSnd(k, vol = .7) {
  const ac = FX.ctx(); if (!ac || !FX.opts.sfx) return false;
  const b = HG_SFX[k]; if (!b) { if (b === undefined) { HG_SFX[k] = 0; fetch(`assets/sfx/haunt_${k}.mp3?v=1`).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(x => ac.decodeAudioData(x)).then(d => { HG_SFX[k] = d; }).catch(() => { }); } return false; }
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = vol; s.connect(g); g.connect(ac.destination); s.start(); return true;
}
// 👤 the "real" ghost: some rounds (3 in 10), once, a pale grainy figure stands in a far corner of your room — only you see it,
// it shows in the static and the lightning, and it is gone if you walk up to it. No rules, no reward: just something to talk about.
const HG_REAL = new Image(); HG_REAL.src = 'assets/haunt_real.webp?v=1';
let hgReal = null, hgRealRun = 0;
function hgRealTick(t, m, r) {
  if (hgRealRun !== HGV.end) { hgRealRun = HGV.end; let force = false; try { force = localStorage.getItem('lt_hgreal') === '1'; } catch { }
    hgReal = force || Math.random() < .3 ? { at: t + (force ? 8e3 : 60e3 + Math.random() * 180e3) } : null; }
  const R = hgReal; if (!R || R.done) return;
  if (!R.room && t > R.at && HGV.ph === 'hunt') {
    const c = [[2.2, 6.3], [11.8, 6.3], [4, 8.3], [10, 8.3]].sort((a, b) => Math.hypot(r.x + b[0] - m.x, r.y + b[1] - m.y) - Math.hypot(r.x + a[0] - m.x, r.y + a[1] - m.y))[0];
    Object.assign(R, { room: r.id, x: r.x + c[0], y: r.y + c[1], until: t + 9000 }); hgStaticT = t + 700; hgStaticA = .45; hgFlash = t + 260; FX.play('static', .7); FX.play('thunder');
  }
  if (R.room && (t > R.until || R.room === r.id && Math.hypot(R.x - m.x, R.y - m.y) < 3)) {   // gone (walked up to it, or it just left)
    R.done = 1; hgStaticT = t + 350; hgStaticA = .5; FX.play('static', .35); setTimeout(() => hgSnd('laugh2', .45), 900);
    setTimeout(() => handle({ t: 'chat', id: -777, name: '???', text: ['…เล่นด้วยคนสิ', 'เห็นฉันแล้วใช่ไหม', 'อย่าเพิ่งไปสิ…', 'บ้านนี้ยังมีอีกคนนะ'][Math.floor(Math.random() * 4)], ts: Date.now() + clockOff }), 2500);
  }
}
function drawHgReal(r, X, Y, t) {
  const R = hgReal; if (!R?.room || R.done || R.room !== r.id || !HG_REAL.naturalWidth) return;
  const now = Date.now(), flash = now < hgFlash || now < hgStaticT, a = (flash ? .85 : .2 + Math.sin(t / 900) * .06) * (.7 + Math.random() * .3);
  const h = TS * 2.3, w = h * HG_REAL.naturalWidth / HG_REAL.naturalHeight, x = R.x * TS + X + (Math.random() < .1 ? (Math.random() - .5) * TS * .3 : 0), y = R.y * TS + Y;
  ctx.save(); ctx.globalAlpha = a; ctx.drawImage(HG_REAL, x - w / 2, y - h, w, h); ctx.restore();
}

const hgBlack = () => { const b = HGV?.black, n = Date.now() + clockOff; return !!b && n >= b[0] && n < b[1]; };   // 🔦 the blackout: every light shrinks for a while
let hgBlackSeen = 0;
// 📺 old-TV static: now and then (and faintly while a ghost is right next to you) the picture fills with snow and rolling bars
const HG_SN = document.createElement('canvas'); HG_SN.width = 160; HG_SN.height = 96;
let hgStaticT = 0, hgStaticA = 0, hgNear = 0;
function hgStatic(t) {
  const h317 = typeof hourNow === 'function' ? hourNow() : 0, is317 = !hgIn() && h317 >= 3 + 17 / 60 && h317 < 3 + 20 / 60;
  if (is317 && (!window._s317 || Date.now() - window._s317 > 12000)) { window._s317 = Date.now(); try { FX.play('static', .28); } catch {} }
  const now = Date.now(), on = now < hgStaticT || (is317 && (now % 2600 < 220)), a = now < hgStaticT ? hgStaticA : is317 ? (now % 2600 < 220 ? .28 : .14) : hgNear;
  if (a < .03) return;
  const g = HG_SN.getContext('2d'), im = g.createImageData(160, 96), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
  g.putImageData(im, 0, 0);
  ctx.save(); ctx.globalAlpha = a; ctx.imageSmoothingEnabled = false; ctx.drawImage(HG_SN, 0, 0, VW, VH);
  ctx.globalAlpha = a * .6; ctx.fillStyle = '#000'; for (let y = (t / 6) % 4; y < VH; y += 4) ctx.fillRect(0, y, VW, 1.5);   // scanlines
  const by = (t / 3) % (VH + 80) - 40; ctx.globalAlpha = a * .5; ctx.fillStyle = '#fff'; ctx.fillRect(0, by, VW, 14 + Math.random() * 20);   // the rolling band
  if (on && Math.random() < .3) { ctx.globalAlpha = a * .8; ctx.fillRect(0, Math.random() * VH, VW, 2 + Math.random() * 5); }   // a torn line
  ctx.restore();
}

function drawHaunt(r, X, Y, t) {
  if (!HGV?.on) return;
  const u = TS, m = P.get(myId), at = (wx, wy) => [wx * u + X, wy * u + Y];
  if (r.hk === HGV.shrine) for (const [cx, cy] of HGV.cand || []) {   // 🕯️ the three candles
    const [x, y] = at(r.x + cx, r.y + cy), f = Math.sin(t / 80 + cx) * u * .03;
    ctx.fillStyle = 'rgba(255,200,90,.25)'; ctx.beginPath(); ctx.ellipse(x, y, u * .45, u * .16, 0, 0, 7); ctx.fill();
    if (!hgIcon(7, x, y - u * .4, u * .85)) { ctx.fillStyle = '#f3ecd6'; ctx.fillRect(x - u * .09, y - u * .5, u * .18, u * .5);
    ctx.fillStyle = '#ffb53a'; ctx.beginPath(); ctx.ellipse(x + f, y - u * .62, u * .07, u * .13, 0, 0, 7); ctx.fill(); }
  }
  for (const [id, ix, iy] of HGV.here || []) {   // things lying on the floor
    const [x, y] = at(r.x + ix, r.y + iy), b = Math.sin(t / 300 + ix) * u * .06, ic = HGV.it?.[id]?.[1] || '❔';
    ctx.fillStyle = 'rgba(255,230,140,.22)'; ctx.beginPath(); ctx.arc(x, y - u * .3, u * .42, 0, 7); ctx.fill();
    if (!(id in HG_IT_I) || !hgIcon(HG_IT_I[id], x, y - u * .3 + b, u * .75)) { ctx.font = `${Math.round(u * .55)}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(ic, x, y - u * .3 + b); }
  }
  // the dark: one small canvas, holes cut for your flashlight, your friends' lights and the candles
  const c = HG_DARK, w = Math.ceil(VW / 2), h = Math.ceil(VH / 2); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  const g = c.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h); g.fillStyle = Date.now() < hgFlash ? 'rgba(200,210,255,.25)' : 'rgba(3,4,14,.95)'; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  const hole = (wx, wy, rr) => { const [x0, y0] = at(wx, wy), x = x0 / 2, y = y0 / 2, R = rr * u / 2, gr = g.createRadialGradient(x, y, R * .3, x, y, R); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); };
  const bo = hgBlack();
  if (m) { const fl = Date.now() < hgFlick; hole(m.rx, m.ry - .4, fl ? (Math.random() < .5 ? .6 : 1.6) : (bo ? 2 : 3.6) * (HGV.mod === 'dim' ? .75 : 1) + Math.sin(t / 70) * .06); }
  for (const p of P.values()) if (p.id !== myId && HGV.ids?.includes(p.id) && roomOf(p.x, p.y) === r) hole(p.rx, p.ry - .4, bo ? 1.2 : 2);
  if (r.hk === HGV.shrine) for (const [cx, cy] of HGV.cand || []) hole(r.x + cx, r.y + cy - .4, 1.7);
  ctx.drawImage(c, 0, 0, VW, VH);
  for (const [, ix, iy] of HGV.here || []) { const k = Math.sin(t / 380 + ix * 3.1 + iy); if (k > .6) { const [x, y] = at(r.x + ix, r.y + iy - .3); ctx.fillStyle = `rgba(255,236,160,${(k - .6) * 1.6})`; ctx.beginPath(); for (let i = 0; i < 8; i++) { const R = i % 2 ? u * .05 : u * .16, an = i * Math.PI / 4; ctx.lineTo(x + Math.cos(an) * R, y + Math.sin(an) * R); } ctx.fill(); } }   // a glint in the dark: something lies there
  for (const p of P.values()) if (p.hg && roomOf(p.x, p.y) === r) drawHGhost(p, X, Y, t, .32);   // ghosts show faintly through the dark (the old red dots never sat on their faces)

  const fs = Math.max(11, Math.round(u * .26));
  for (const p of P.values()) if (hgDown(p.id) && roomOf(p.x, p.y) === r) { const [x, y] = at(p.rx, p.ry - 1.9); sign(p.id === myId ? '😱 ขวัญหนี! รอเพื่อน' : '😱 ขวัญหนี · ไปผูกข้อมือ', x, y, { size: fs, bg: 'rgba(120,20,40,.88)' }); }
  drawHgReal(r, X, Y, t);
  for (const s of G.stations) if (s.type === 'hdoor' && s.area === r.id) { const d = hgDoor(s); if (!d) continue; const [x, y] = at(s.x, s.y - 1.05); sign((d[2] >= 0 && !d[3] ? '🔒 ' : '') + d[1], x, y, { size: Math.max(9, Math.round(TS * .2)), bg: 'rgba(30,15,35,.7)' }); }   // 🚪 every door says where it goes
  hgMapLearn(r); drawHgMap(r);
  if (m) {   // ⏱️ time + counts float over your head
    const sec = Math.max(0, Math.ceil((HGV.end - Date.now() - clockOff) / 1000)), [hx, hy] = at(m.rx, m.ry - 2.15);
    sign(`⏱${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} 🗝️${HGV.keys}/3 🕯️${HGV.rite}/${HGV.need}${HGV.ward?.includes(myId) ? ' 📜' : ''}${HGV.ph === 'escape' ? ' 🚪วิ่ง!' : HGV.rite >= HGV.need && HGV.keys >= 3 && HGV.ph === 'hunt' ? ' 🙏ห้องศพ' : ''}`, hx, hy, { size: Math.max(11, Math.round(TS * .26)), bg: sec < 60 ? 'rgba(140,20,30,.9)' : 'rgba(20,8,24,.82)' });
  }
  hgStatic(t);
  if (HGV.ph === 'rite') sign(`🕯️ กำลังทำพิธี… ยืนนิ่งๆ ${Math.min(100, Math.round((Date.now() + clockOff - HGV.riteT) / HGV.riteMs * 100))}%`, VW / 2, VH * .28, { size: 16, bg: 'rgba(90,50,10,.9)' });
}
// 🎮 in the haunted house only the play buttons stay on screen (stick, big button, run, give up); messages (toasts) still show
{ const st = document.createElement('style'); st.textContent = 'body.hgPlay #card,body.hgPlay #topRight,body.hgPlay #topBar,body.hgPlay #ticker,body.hgPlay #updBar,body.hgPlay #eventBar,body.hgPlay #feed,body.hgPlay #log,body.hgPlay #chatBox,body.hgPlay #cbOpen,body.hgPlay #mailFab,body.hgPlay #reqs,body.hgPlay #callChip,body.hgPlay #dogChip,body.hgPlay #misChip,body.hgPlay #eyeBtn,body.hgPlay #keyHint,body.hgPlay #godBtn,body.hgPlay #bagBtn,body.hgPlay #talkBtn,body.hgPlay #likeBtn,body.hgPlay #restBtn,body.hgPlay #emoBtn,body.hgPlay #moreBtn,body.hgPlay #mgBtn,body.hgPlay #rideBtn,body.hgPlay #homeBtn,body.hgPlay #begBtn,body.hgPlay #hgCallB,body.hgPlay .hudFab{display:none!important}body.hgPlay #notices{top:calc(env(safe-area-inset-top) + 56px)!important;transform:translate(-50%,0) scale(.85)!important;transform-origin:top center;opacity:.9}body.hgPlay #toasts{top:calc(env(safe-area-inset-top) + 10px)!important;bottom:auto!important;opacity:.88;transform:translateX(-50%) scale(.85)!important;transform-origin:top center}'; document.head.appendChild(st); }
setInterval(() => { const on = hgIn(); if (document.body.classList.contains('hgPlay') !== on) document.body.classList.toggle('hgPlay', on); }, 300);
function hgBar() {   // just the give-up button now (time and counts float over your head, the house map sits above it)
  let el = $('#hgBar');
  if (!HGV?.on) { el?.remove(); return; }
  if (!el) { el = document.createElement('button'); el.id = 'hgBar'; el.title = 'ยอมแพ้'; el.textContent = '🏃';
    el.onclick = () => { if (confirm('ยอมแพ้ หนีออกจากบ้านผีสิง?')) send({ t: 'haunt', op: 'quit' }); }; document.body.appendChild(el); }
  const ph = hgPh();
  el.style.cssText = 'position:fixed;z-index:4;background:#5a2030;color:#fff;border:1px solid #b06ad0;border-radius:999px;width:34px;height:34px;font:16px sans-serif;padding:0;'
    + 'left:calc(env(safe-area-inset-left) + 12px);top:calc(env(safe-area-inset-top) + 12px)';   // a corner of its own, far from the map and the stick
}
const hgPh = () => innerWidth < 700 || innerHeight < 560;
// 🗺️ the house map: rooms you have been in (and the ones you have seen a door to), laid out from the hall by door direction
const HG_MAP = { run: 0, edges: {}, seen: {}, items: {} };
function hgMapLearn(r) {
  if (HG_MAP.run !== HGV.end) Object.assign(HG_MAP, { run: HGV.end, edges: {}, seen: {}, items: {} });
  const names = hgNames(), k = r.hk; HG_MAP.seen[k] = 1; HG_MAP.items[k] = (HGV.here || []).length;
  for (const [sl, nm, key, have] of HGV.doors || []) {
    const st = G.stations.find(s => s.type === 'hdoor' && s.i === sl && s.area === r.id); if (!st) continue;
    const dx = st.x - r.x, dy = st.y - r.y, dir = dy < 3 ? [0, -1] : dy > 7 ? [0, 1] : dx < 3 ? [-1, 0] : [1, 0], to = names.indexOf(nm);
    HG_MAP.edges[k + '>' + to] = { a: k, b: to, dir, lock: key >= 0 && !have };
  }
}
let HG_NAMES = null;
const hgNames = () => HG_NAMES || (HG_NAMES = [0, 1, 2, 3, 4, 5].map(k => (G.areas.find(a => a.rk === 'haunt' && a.hk === k)?.label || '').replace(/^.*·\s*/, '')));
function drawHgMap(r) {
  const pos = { 0: [0, 0] }, q = [0], E = Object.values(HG_MAP.edges);
  while (q.length) { const k = q.shift(); for (const e of E) { const [o, d, sg] = e.a === k ? [e.b, e.dir, 1] : e.b === k ? [e.a, e.dir, -1] : []; if (o == null || pos[o]) continue;
    let p = [pos[k][0] + d[0] * sg, pos[k][1] + d[1] * sg]; if (Object.values(pos).some(v => v[0] === p[0] && v[1] === p[1])) p = [p[0] + (d[0] ? 0 : 1), p[1] + (d[1] ? 0 : 1)]; pos[o] = p; q.push(o); } }
  const ks = Object.keys(pos).map(Number), xs = ks.map(k => pos[k][0]), ys = ks.map(k => pos[k][1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  const cw = 30, chh = 20, gap = 8, w = (Math.max(...xs) - x0 + 1) * (cw + gap) - gap, h = (Math.max(...ys) - y0 + 1) * (chh + gap) - gap;
  const ph = hgPh(), land = ph && innerWidth > innerHeight, ox = land ? VW - w - 22 : VW / 2 - w / 2 - (ph ? 8 : 0), oy = land ? 22 : ph ? VH - 118 - 40 - h : 58 + 42;
  const at = k => [ox + (pos[k][0] - x0) * (cw + gap), oy + (pos[k][1] - y0) * (chh + gap)];
  ctx.save(); ctx.fillStyle = 'rgba(15,6,20,.7)'; ctx.beginPath(); ctx.roundRect(ox - 6, oy - 6, w + 12, h + 12, 8); ctx.fill();
  for (const e of E) { if (!pos[e.a] || !pos[e.b]) continue; const [ax, ay] = at(e.a), [bx, by] = at(e.b);
    ctx.strokeStyle = e.lock ? '#d0566b' : '#c9a2ff'; ctx.lineWidth = 2; ctx.setLineDash(e.lock ? [3, 3] : []); ctx.beginPath(); ctx.moveTo(ax + cw / 2, ay + chh / 2); ctx.lineTo(bx + cw / 2, by + chh / 2); ctx.stroke(); }
  ctx.setLineDash([]); ctx.font = '12px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const k of ks) { const [x, y] = at(k), cur = k === r.hk, seen = HG_MAP.seen[k];
    ctx.fillStyle = cur ? '#f2c14e' : seen ? '#6b4a7a' : 'rgba(60,40,70,.6)'; ctx.strokeStyle = cur ? '#fff' : '#c9a2ff'; ctx.lineWidth = cur ? 2 : 1;
    ctx.beginPath(); ctx.roundRect(x, y, cw, chh, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(k === HGV.shrine ? '🕯️' : k === 0 ? '🚪' : !seen ? '?' : HG_MAP.items[k] ? '✨' : '', x + cw / 2, y + chh / 2 + 1); }
  ctx.restore();
}
setInterval(hgBar, 1000);
// 😱 jump-scares (off with the 🙈 button at the house's door): a face when a ghost catches you, small frights now and then, a heartbeat when one is close
const hgNoScare = () => { try { return localStorage.getItem('lt_noscare') === '1'; } catch { return false; } };
function hgScare() {
  if (navigator.vibrate) navigator.vibrate([90, 40, 160]);
  if (hgNoScare()) return FX.play('bang');
  hgSnd('scream', .8) || FX.play('scream');
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#05060f;display:flex;align-items:center;justify-content:center;pointer-events:none;animation:hgScare .55s ease-out forwards';
  d.innerHTML = '<img src="assets/haunt_scare.webp?v=1" alt="" style="width:min(92vw,92vh);image-rendering:pixelated">'; document.body.appendChild(d); setTimeout(() => d.remove(), 600);
}
{ const st = document.createElement('style'); st.textContent = '@keyframes hgScare{0%{opacity:0;transform:scale(.6)}12%{opacity:1;transform:scale(1.08)}70%{opacity:1;transform:scale(1.15) rotate(-2deg)}100%{opacity:0;transform:scale(1.4)}}'; document.head.appendChild(st); }
let hgFlick = 0, hgNextFright = 0, hgBeat = 0, hgDashT = 0;
let hgSt = null;
const hgYard = () => { const m = P.get(myId), s = hgSt || (hgSt = G && STN('haunt')); return !!(m && s && areaOf(m.x, m.y)?.id === 'temple' && Math.hypot(m.x - s.x, m.y - s.y) < 6); };
let hgThunder = 0, hgChant = 0, hgFlash = 0, hgHint = 0;
setInterval(() => {   // 4 Hz: rain, chanting, thunder, heartbeat + the odd fright while you are inside
  const inH = hgIn(), t0 = Date.now(), hy = hgYard(); try { FX.rain(inH || hy); } catch { }
  if (hy && !inH && !hgHint && wd?.ev?.id !== 'rain') { hgHint = 1; toast('🏚️ หน้าบ้านผีสิงฝนตกฟ้าร้องอยู่ตลอด เดินห่างออกมาแล้วฝนจะหยุดเอง', '🌧️'); }   // players thought the temple weather was broken
  if (inH || hgYard()) {
    if (!hgThunder) hgThunder = t0 + 15e3 + Math.random() * 20e3;
    if (t0 > hgThunder) { hgThunder = t0 + 25e3 + Math.random() * 35e3; hgFlash = t0 + 160; FX.play('thunder'); }
    if (inH && t0 > hgChant) { hgChant = t0 + 9e3 + Math.random() * 7e3; FX.play('chant'); }
  }
  if (!inH) { hgNextFright = 0; hgNear = 0; return; }
  if (hgBlack() && hgBlackSeen !== HGV.black[0]) { hgBlackSeen = HGV.black[0]; FX.play('bang'); toast('🔦 ไฟดับทั้งบ้าน! ไฟฉายเหลือนิดเดียว… อีก 25 วิ', '😨', false); }
  const m = P.get(myId), r = roomOf(m.x, m.y), t = Date.now();
  const g = [...P.values()].filter(p => p.hg && roomOf(p.x, p.y) === r).map(p => Math.hypot(p.x - m.x, p.y - m.y)).sort((a, b) => a - b)[0];
  hgNear = g < 3 ? (3 - g) / 3 * .22 : 0;
  hgRealTick(t, m, r);
  if (HG_SFX.laugh1 === undefined) for (const k of ['laugh1', 'laugh2', 'steel', 'hooves', 'creak', 'knock', 'door', 'scream', 'sting', 'hit', 'bone', 'whisper']) hgSnd(k, 0);   // warm the cache
  if (!hgStaticT) hgStaticT = t - 10e3;
  else if (t > hgStaticT + 18e3 && Math.random() < .03) { const d = 250 + Math.random() * 700; hgStaticA = .3 + Math.random() * .35; hgStaticT = t + d; FX.play('static', d / 1000); }   // ~every 18-30 s
  if (g < 4.5 && t > hgBeat) { hgBeat = t + (g < 2.2 ? 420 : 800); FX.play('heart'); }
  if (!hgNextFright) hgNextFright = t + 25e3 + Math.random() * 30e3;
  if (t > hgNextFright && HGV.ph === 'hunt') {
    hgNextFright = t + 35e3 + Math.random() * 40e3;
    const k = Math.floor(Math.random() * 3);
    if (k === 0) { hgFlick = t + 900; FX.play('creak'); toast('🔦 ไฟฉายวูบดับ…', '😨', false); }
    else if (k === 1 && Math.random() < .5) { hgSnd('knock', .75) || FX.play('bang'); if (navigator.vibrate) navigator.vibrate([30, 60, 30, 60, 30]); toast('🚪 ก๊อก ๆ ๆ … มีคนเคาะประตูจากอีกฝั่ง', '😨', false); }
    else if (k === 1) { hgSnd('steel', .6) || FX.play('bang'); if (navigator.vibrate) navigator.vibrate(60); toast('🚪 ปัง! ประตูที่ไหนสักแห่งปิดเอง', '😨', false); }
    else if (Math.random() < .3) { hgSnd('whisper', .6) || FX.play('giggle'); toast('😨 มีเสียงกระซิบข้างหูคุณ…', '😨', false); }
    else if (Math.random() < .5) { hgSnd(Math.random() < .5 ? 'laugh1' : 'laugh2', .55) || FX.play('giggle'); toast('😨 เสียงหัวเราะดังมาจากที่ไหนสักแห่ง…', '😨', false); }
    else { hgSnd('hooves', .5) || FX.play('creak'); toast('🐎 เสียงเกวียนวิ่งผ่านหน้าบ้าน… ตอนกลางดึกแบบนี้?', '😨', false); }
  }
}, 250);
function hgMsg(m) {
  if (m.t === 'hglob') { HGL = m; m._t = Date.now(); if (panel?.st === 'haunt') refreshPanel(true); return; }
  if (HGL) HGL.inQ = HGL.sl = HGL.left = 0;   // the game started: the wait banner goes
  if (m.t === 'hgend') {
    FX.play(m.won ? 'levelup' : 'fail');
    if (m.won) { const me0 = P.get(myId); setTimeout(() => { const p = P.get(myId) || me0; if (p) { FX.column(p.x, p.y); FX.sparkle(p.x, p.y - .6, '#ffe28a', 18, 1.6); FX.burst(p.x, p.y - .5, '#c9a2ff', 16); } FX.play('chime'); }, 350); if (navigator.vibrate) navigator.vibrate([40, 60, 40]); }   // 🎉 out alive
    znCard(m.won ? `<img src="assets/haunt_banner.webp?v=1" alt=""><b>🏚️ หนีรอดออกมาได้!</b><p>${m.got ? `ได้ ${money(m.got)}${m.perfect ? ' (ไม่มีใครขวัญหนี +20%)' : ''}` : m.cap ? 'วันนี้รับเงินครบแล้ว' : ''}${m.sec ? ` · ⏱️ ${Math.floor(m.sec / 60)}:${String(m.sec % 60).padStart(2, '0')}` : ''}${m.rec ? ' · 🏆 สถิติใหม่!' : ''}</p>`
      : `<b>💀 ผีชนะ…</b><p>${m.why === 'time' ? 'หมดเวลา' : 'ขวัญหนีกันหมดทีม'}${m.got ? ` · ค่าปลอบใจ ${money(m.got)}` : ''}</p>`, 'banner', 4500);
    return;
  }
  const o = HGV; HGV = m.on ? m : null;
  if (o && HGV) {
    if (HGV.keys > o.keys || HGV.rite > o.rite) hgSnd('hit', .7) || FX.play('levelup');
    if (hgDown(myId) && !o.down?.includes(myId)) { hgSnd('bone', .8) || FX.play('fail'); if (navigator.vibrate) navigator.vibrate([60, 40, 60]); }
    if (HGV.ph === 'escape' && o.ph !== 'escape') FX.play('alarm');
  }
  hgBar();
}
const hgDoor = s => HGV?.on ? HGV.doors?.find(d => d[0] === s.i) : null;   // [slot, leads to, key, have it] — this round's doors (the rest of the slots are bare wall)
// 👻 someone is waiting at the haunted house: a short call with a button that walks you there
function hgCall(m) {
  if (hgIn()) return;
  FX.play('giggle'); toast(`👻 ${m.name} รอเพื่อนเข้าบ้านผีสิงที่วัด (${m.n}/3)`, '🏚️');
  document.getElementById('hgCallB')?.remove();
  const b = document.createElement('button'); b.id = 'hgCallB';
  b.style.cssText = 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 124px);transform:translateX(-50%);z-index:40;background:#3b1240;color:#fff;border:2px solid #b06ad0;border-radius:999px;padding:7px 14px;font:700 14px Kodchasan,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.4)';
  b.innerHTML = '<span class="bL">👻 เข้าคิวเลย (พาไปเอง)</span><span class="bS">👻 เข้าคิวเลย</span>'; b.onclick = () => { FX.play('click'); b.remove(); send({ t: 'haunt', op: 'queue' }); toast('👻 เข้าคิวแล้ว · ครบ 2 คนนับถอยหลังแล้วพาเข้าบ้าน (กด ❌ ยกเลิกได้)', '🏚️'); };
  const x = document.createElement('span'); x.textContent = '✕'; x.style.cssText = 'margin:-8px -10px -8px 10px;padding:8px 14px 8px 12px;border-left:1px solid #b06ad0;opacity:.85';   // ✕ close without joining
  x.onclick = e => { e.stopPropagation(); FX.play('click'); b.remove(); }; b.appendChild(x);
  document.body.appendChild(b); popMoved(); setTimeout(() => b.remove(), 45000);
}
// ⏳ waiting to go in: a countdown with a cancel button, wherever you are in town
setInterval(() => {
  const L = HGL, ms = L ? (L.sl || L.left) - (Date.now() - L._t) : 0, on = L && (L.inQ || L.sl) && !hgIn();
  let b = document.getElementById('hgWait'); if (!on) return b?.remove();
  if (!b) { b = document.createElement('div'); b.id = 'hgWait'; b.innerHTML = '<span></span><button type="button">❌<span class="bL"> ยกเลิก</span></button>'; b.querySelector('button').onclick = () => { FX.play('click'); send({ t: 'haunt', op: 'unq' }); }; document.body.appendChild(b); }
  const s = Math.max(0, Math.ceil(ms / 1000)), t = L.sl || L.left ? `<span class="bL">👻 เข้าบ้านผีสิงใน ${s} วิ</span><span class="bS">👻 เข้าใน ${s} วิ</span>` : `<span class="bL">👻 รอเพื่อนเข้าบ้านผีสิง (${L.q.length}/3)</span><span class="bS">👻 รอเพื่อน (${L.q.length}/3)</span>`;
  if (b._t !== t) b.firstChild.innerHTML = b._t = t; if (!b._put) popMoved();
}, 250);
setInterval(() => {
  const on = typeof hgIn === 'function' && hgIn();
  let bar = document.getElementById('hgQcBar');
  if (!on) return bar?.remove();
  if (!bar) {
    bar = document.createElement('div'); bar.id = 'hgQcBar'; bar.className = 'min';
    const items = [['ghost', '👻 ผีมา!'], ['help', '🆘 ช่วยด้วย!'], ['key', '🔑 เจอกุญแจ'], ['item', '🕯️ เจอของ'], ['rite', '🙏 มาทำพิธี'], ['run', '🚪 หนีเลย!']];
    bar.innerHTML = `<div class="hgQcGrid">${items.map(([k, l]) => `<button type="button" class="hgQcBtn" data-k="${k}">${l}</button>`).join('')}</div><button type="button" class="hgQcTog">💬 ควิกแชท</button>`;
    bar.querySelector('.hgQcTog').onclick = () => { FX.play('click'); bar.classList.toggle('min'); };
    bar.querySelectorAll('.hgQcBtn').forEach(btn => btn.onclick = () => { FX.play('click'); send({ t: 'haunt', op: 'qchat', k: btn.dataset.k }); });
    document.body.appendChild(bar);
  }
}, 500);
function hgHtml(st) {
  const L = HGL; if (!L || Date.now() - L._t > 5000) send({ t: 'act', st, a: 'view' });
  if (!L) return '<h2>🏚️ บ้านผีสิง</h2><div class="sub">กำลังโหลด...</div>';
  const mm = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
      const pt = L.party, onFr = (me.friends || []).filter(f => f.on);
      const ptBox = pt ? `<div class="jobbox ok" style="margin:8px 0"><b>👥 ตี้บ้านผีสิงของคุณ · ห้อง ${esc(pt.code)}</b> (${pt.mem.length}/3)<br><small>สมาชิก: ${pt.mem.map(esc).join(', ')}</small>
        ${onFr.length && pt.mem.length < 3 ? `<div class="rowf" style="margin-top:6px"><select id="hgInvSel" style="flex:1">${onFr.map(f => `<option value="${esc(f.p)}">🟢 ${esc(f.n)}</option>`).join('')}</select>${B('📨 ชวนเพื่อน', { fn: 'hgInvFriend' }, 'good')}</div>` : ''}
        <div class="grid2" style="margin-top:6px">${pt.lead ? B('🚪 เริ่มเข้าบ้านเลย!', { t: 'haunt', op: 'pstart' }, 'primary', pt.mem.length < 2) : '<small>รอหัวตี้กดเริ่ม...</small>'}${B('❌ ออกตี้', { t: 'haunt', op: 'pleave' }, 'warn')}</div></div>`
        : `<div class="jobbox" style="margin:8px 0"><b>👥 ตั้งตี้บ้านผีสิงเอง (2–3 คน)</b><div class="rowf" style="margin-top:6px">${B('➕ สร้างห้องตี้', { t: 'haunt', op: 'pcreate' }, 'good')}<input id="hgCodeIn" inputmode="numeric" maxlength="4" placeholder="รหัส 4 หลัก" style="width:96px">${B('🔑 เข้าตี้', { fn: 'hgJoinCode' }, 'primary')}</div></div>`;
  return `<h2>🏚️ บ้านผีสิง · เรือนไม้ร้าง</h2><img src="assets/haunt_banner.webp?v=1" alt="" style="width:100%;border-radius:10px;image-rendering:pixelated;margin:4px 0">
    <div class="sub">🗝️ หากุญแจ 3 + ของทำพิธี 4 → 🕯️ ทุกคนยืนบนเทียนในห้องตั้งศพ → 🚪 หนีออกประตูหน้า · ${L.mins} นาที</div>
    <div class="jobbox">😱 โดนจับ = ขวัญหนี ให้เพื่อนมาผูกข้อมือ · 📜 เจอผ้ายันต์กันจับได้ 1 ครั้ง · 🙏 ห้องตั้งศพผีเข้าไม่ได้<br>💰 ทีม ${money(L.win[0])}–${money(L.win[1])} (ค่าเข้า ${money(L.fee)}) · คนเดียว ${money(L.soloWin?.[0] || 0)}–${money(L.soloWin?.[1] || 0)} ฟรี<br>🏆 ได้เงินวันละ ${L.perDay} รอบแรก (${Math.min(L.n, L.perDay)}/${L.perDay}) · ครบแล้วเล่นต่อได้ฟรี ไม่จำกัด${L.best ? `<br>⏱️ สถิติทีมของคุณ ${mm(L.best)} นาที` : ''}</div>
    ${ptBox}
    <div class="sub">คิวสุ่ม: ${L.q.length ? L.q.map(esc).join(', ') : 'ยังไม่มีใคร'} (${L.q.length}/3) · ครบ 2 คนนับถอยหลัง 10 วิ · บ้านว่าง ${L.free}/3</div>
    ${L.inQ || L.sl ? B('❌ ยกเลิก', { t: 'act', st, a: 'unq' }) : B('👥 เข้าคิว (เล่นกับเพื่อน)', { t: 'act', st, a: 'queue' }, 'primary big') + B('🕯️ เล่นคนเดียว', { t: 'act', st, a: 'solo' })}
    ${B(hgNoScare() ? '😱 เปิดจั๊มสแกร์' : '🙈 ปิดจั๊มสแกร์', { fn: 'hgNoScare' })}${L.wins ? `<div class="sub">🏆 หนีรอดมาแล้ว ${L.wins} ครั้ง</div>` : ''}`;
}
setInterval(function townBtn() {   // 🏙️ in the village / the temple grounds: a 'back to town' button right under the phone
  const m = myId != null && P.get(myId), A = m && areaOf(m.x, m.y), g = A && A.id !== 'toxic' && !roomOf(m.x, m.y) && G.stations.find(s => s.type === 'gate' && s.area === A.id && /^town_from_/.test(s.to || ''));   // ☠️ toxic forest: walk out yourself
  let b = $('#townBtn'); if (!g) { b?.classList.add('hidden'); return; }
  if (!b) { b = document.createElement('button'); b.id = 'townBtn'; b.type = 'button'; b.innerHTML = '🏙️<i>กลับเข้าเมือง</i>'; document.body.appendChild(b); makeDrag(b, 'lt_townbtn'); b._auto = !lsGet('lt_townbtn'); }   // (_auto: keeps following the phone button until the player drags it; without it the first place stuck and later covered 💎 📱)
  b.onclick = () => { FX.play('click'); doAct(g.id, 'go'); }; if (b.classList.contains('hidden')) { b.classList.remove('hidden'); b._fit?.(); }
  if (!b._moved && b._seen) townBtnPlace(b); b._seen = 1;   // (not while a finger drags it, nor before its kept place is back)
}, 500);
// under the phone, or at the empty place nearest to it: never on another button nor on you (user 28 Dec: it lay on 💎 📱). Where the player dragged it counts while that place is free, else under the phone again
function townBtnPlace(b) {
  const f = $('#phoneBtn')?.getBoundingClientRect(), r = b.getBoundingClientRect(); if (!r.width || !f?.width) return;
  const z = b.currentCSSZoom || 1, W = innerWidth, H = innerHeight, me = popSelf(), scr = [W, H, f.left | 0, f.bottom | 0].join(), obs = [...popRects(POP_HUD + ',#toolBtn,#mapX', b), ...popSafe(W, H), ...me ? [me] : []];
  if ((!b._auto || b._put === scr) && !obs.some(o => popHit(o, r))) return;
  const at = freeSpot(r.width, r.height + 4, f.left + f.width / 2, f.bottom + 10 + r.height / 2, obs, W, H, 9, 3); if (!at) return;   // (+4: the shadow under it; 3: rather up or down than towards the middle)
  for (const [k, v] of [['left', (at[0] - r.width / 2) / z + 'px'], ['top', (at[1] - r.height / 2) / z + 'px'], ['transform', 'none']]) b.style.setProperty(k, v, 'important'); b._put = scr; b._auto = true;
}
