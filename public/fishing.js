'use strict';
// 🎣 fishing: cast, strike, play the fish, lift it
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part fishing.js` line, inside game.js's wrapper)
// ------------------------------------------------------------------ fishing: cast, strike, play the fish, lift it out
// Everything happens in the world on the big button. Wait: the float bobs, small nibbles dip it (striking then scares
// the fish). Bite: the float is yanked under - strike now. Fight = the green bar (20 Dec): hold = the green box rises,
// let go = it sinks; keep the fish inside it and the catch meter fills (full = caught), let it slip out and the meter drains
// (empty = it gets away). The rod sets the box size, the reel fills faster / drains slower, rarer fish swim wilder.
const FB = { up: 1.8, down: 1.6, vmax: 1.0, bounce: .3 };   // green box: rise / fall acceleration, top speed, bounce off the bottom
let fishBiteT = 0, FG = null, reelHold = false, nibble = { at: 0, t: 0 };
function strike() {
  if (!me?.cast || !waterNear) return;
  if (me.cast.state === 'wait' && nbFishHelp()) return doAct('water', 'hook');
  FX.play(me.cast.state === 'bite' ? 'splash' : 'fail'); doAct('water', 'hook');
}
function fightStart(f) {
  const r = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(f.seed || 7);
  FG = { ...f, bar: f.bar || .3, fill: f.fill || .22, drain: f.drain || .16, prog: f.start || .3, rnd: r, t0: performance.now(), by: 0, bv: 0, fy: .4, ft: .4, fs: .3, fn: 0, inBox: false,
    ten: .4, dist: .7, run: false, mode: 'fight', surf: 0, surfEnd: 0, land: 0, lastTick: 0, str0: f.pow || .1, sway: r() * 6 };
  FX.play('splash'); if (navigator.vibrate) navigator.vibrate(120); if (bobber) { FX.ring(bobber.x, bobber.y, '#fff', 700, 1.3); FX.burst(bobber.x, bobber.y, '#dff4ff', 14); }
}
function fightEnd(ok, why) {
  if (!FG) return; FG = null; reelHold = false;
  if (ok) { doAct('water', 'land'); FX.play('landfish'); const s = P.get(myId); if (s) FX.burst(s.x, s.y - .2, '#dff4ff', 16); }
  else { doAct('water', 'lose', { why }); FX.play('fail'); if (navigator.vibrate) navigator.vibrate(30); }
}
function fightPress() { }   // (a press is just the start of a hold: the green box rises while held)
function stepFight(dt) {
  if (!FG) return;
  if (!me?.cast && performance.now() - FG.t0 > 1500) { FG = null; reelHold = false; return; }   // (the 'me' update can arrive a moment after 'hooked')
  dt = Math.min(dt, .05);
  const now0 = performance.now(), r = FG.rnd, el = now0 - FG.t0, top = 1 - FG.bar;
  FG.bv = Math.max(-FB.vmax, Math.min(FB.vmax, FG.bv + (reelHold ? FB.up : -FB.down) * dt)); FG.by += FG.bv * dt;   // 🟩 the green box
  if (FG.by <= 0) { FG.by = 0; FG.bv = FG.bv < -.2 ? -FG.bv * FB.bounce : 0; }
  if (FG.by >= top) { FG.by = top; FG.bv = Math.min(0, FG.bv); }
  if (now0 > FG.fn) {                                        // 🐟 the fish picks a new depth now and then; wilder fish more often, faster, further
    const p = FG.pow, dart = p > .6 && r() < .3;
    FG.ft = dart ? (FG.fy > .5 ? r() * .25 : .75 + r() * .25) : Math.max(0, Math.min(1, FG.fy + (r() - .5) * (.3 + p * 1.3)));
    FG.fs = (.12 + p * 1.1) * (.7 + r() * .6) * (dart ? 2 : 1);
    FG.fn = now0 + (350 + r() * 1300) * (1.25 - p);
    if (FG.fs > .7) { FX.play('zing'); if (navigator.vibrate) navigator.vibrate(30); }
  }
  const d = FG.ft - FG.fy; FG.fy += Math.sign(d) * Math.min(Math.abs(d), FG.fs * dt); FG.fy = Math.max(0, Math.min(1, FG.fy + Math.sin(now0 / 260 + FG.sway) * .04 * FG.pow * dt * 10));
  const was = FG.inBox; FG.inBox = FG.fy >= FG.by - .02 && FG.fy <= FG.by + FG.bar + .02;
  FG.prog += (FG.inBox ? FG.fill : -FG.drain) * dt;
  if (was !== FG.inBox && navigator.vibrate) navigator.vibrate(FG.inBox ? 15 : 40);
  if (FG.inBox && now0 - FG.lastTick > 110) { FG.lastTick = now0; FX.play('reel', .4); }
  FG.ten = FG.inBox ? .45 : .7 + (FG.prog < .2 ? .15 : 0); FG.dist = 1 - FG.prog; FG.run = FG.fs > .6; FG.str0 = FG.pow;   // (the line + fish drawing read these)
  if (FG.prog >= 1) { if (el < (FG.min || 0) + 300) FG.prog = .99; else return fightEnd(true); }   // (the server wants a little fight first)
  if (FG.prog <= 0) return fightEnd(false, 'run');
}
// 🟩 the green bar next to me (screen pixels, on top of the world)
// 🎨 the bar's art (tools/cut_fishbar.py): wood frame, water, green box (lit while the fish is in it), catch meter, fish
const FBI = new Image(); let FBM = null;
fetch('assets/fishbar.json?v=2').then(r => r.json()).then(m => { FBM = m; FBI.src = 'assets/fishbar.webp?v=2'; }).catch(() => {});
function fbPc(n, x, y, w, h) { const m = FBM[n]; ctx.drawImage(FBI, m[0], m[1], m[2], m[3], x, y, w, h); }
function fbSlice(k, x, y, w, h) {   // ends kept in shape, the middle stretched (or tiled for the frame)
  const L = FBM[k + 'L'], R = FBM[k + 'R'], sc = h / L[3]; let lw = L[2] * sc, rw = R[2] * sc;
  if (lw + rw > w) { const f = w / (lw + rw); lw *= f; rw *= f; }
  fbPc(k + 'L', x, y, lw, h); fbPc(k + 'R', x + w - rw, y, rw, h);
  const M = FBM[k + 'M'], mw = M[2] * (h / M[3]);
  for (let xx = x + lw - 1; xx < x + w - rw + 1; xx += mw) { const ww = Math.min(mw, x + w - rw + 1 - xx); ctx.drawImage(FBI, M[0], M[1], M[2] * ww / mw, M[3], xx, y, ww, h); }
}
function drawFishBar(X, Y) {
  if (!FG) return; const s = P.get(myId); if (!s) return;
  if (FBM && FBI.naturalWidth) {   // across, over the head (user 20 Dec)
    const BW = Math.round(TS * 5), BH = Math.round(TS * 1.15), x = Math.round(s.rx * TS + X - BW / 2), y = Math.round(s.ry * TS + Y - TS * 3.1);
    const ix = x + BH * .36, iw = BW - BH * .72, iy = y + BH * .26, ih = BH * .5;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    fbSlice('f', x, y, BW, BH);
    fbPc('water', ix, iy, iw, ih);
    fbSlice(FG.inBox ? 'h' : 'g', ix + FG.by * iw, iy, Math.max(ih * .6, FG.bar * iw), ih);   // the green box
    const fh = ih * .72, fw = fh * 1.7, gold = FG.pow > .6;
    fbPc(gold ? 'fishG' : 'fish', ix + FG.fy * iw - fw / 2, iy + (ih - fh) / 2, fw, fh);   // 🐟
    const mw = BW * .78, mh = BH * .3, mx = x + (BW - mw) / 2, my = y + BH * .86, p = Math.max(0, Math.min(1, FG.prog));   // the catch meter
    ctx.fillStyle = '#3a2412'; ctx.fillRect(mx + mh * .3, my + mh * .2, mw - mh * .6, mh * .6); fbSlice('m', mx, my, mw, mh);
    const gx = mx + mh * .45, gw = mw - mh * .9; fbPc('gold', gx, my + mh * .3, gw * p, mh * .4);
    ctx.restore(); return;
  }
  const H = Math.round(TS * 2.3), W = Math.round(TS * .42), side = s.view === 'right' ? -1 : 1;
  const x = Math.round(s.rx * TS + X + side * TS * .85 - (side < 0 ? W : 0)), y = Math.round(s.ry * TS + Y - TS * 2.5);
  ctx.save();
  ctx.fillStyle = '#5a3a1e'; ctx.fillRect(x - 4, y - 4, W + 8 + W * .45 + 4, H + 8);                       // wood frame
  ctx.fillStyle = '#163a52'; ctx.fillRect(x, y, W, H);                                                  // water
  const gy = y + (1 - FG.by - FG.bar) * H, gh = FG.bar * H;
  ctx.fillStyle = FG.inBox ? 'rgba(110,230,110,.85)' : 'rgba(110,230,110,.5)'; ctx.fillRect(x + 2, gy, W - 4, gh);   // the green box
  ctx.strokeStyle = '#e9ffe3'; ctx.lineWidth = 2; ctx.strokeRect(x + 2, gy, W - 4, gh);
  const fy = y + (1 - FG.fy) * H, fw = W * .36, fc = ['#c9d3d9', '#c9d3d9', '#7fd1ff', '#c58cff', '#ffcc4d', '#ff7a5c'][Math.min(5, Math.round(FG.pow * 6.5))];
  ctx.fillStyle = fc; ctx.beginPath(); ctx.ellipse(x + W / 2, fy, fw, fw * .55, 0, 0, 7); ctx.fill();   // 🐟 the fish
  ctx.beginPath(); ctx.moveTo(x + W / 2 - fw * .8, fy); ctx.lineTo(x + W / 2 - fw * 1.4, fy - fw * .5); ctx.lineTo(x + W / 2 - fw * 1.4, fy + fw * .5); ctx.fill();
  ctx.fillStyle = '#10232e'; ctx.beginPath(); ctx.arc(x + W / 2 + fw * .45, fy - fw * .1, Math.max(1, fw * .14), 0, 7); ctx.fill();
  const mx = x + W + 4, mw = Math.round(W * .45), p = Math.max(0, Math.min(1, FG.prog));                   // the catch meter
  ctx.fillStyle = '#2a1a0c'; ctx.fillRect(mx, y, mw, H);
  ctx.fillStyle = p > .6 ? '#6fdc6f' : p > .3 ? '#ffd34d' : '#ff6a4a'; ctx.fillRect(mx + 1, y + (1 - p) * H, mw - 2, p * H);
  ctx.restore();
}
// where the hooked fish is: out along the cast line, swinging side to side, closer as you reel it in
function fishAt() {
  const s = P.get(myId); if (!s || !bobber) return null;
  const dx = bobber.x - s.rx, dy = bobber.y - s.ry, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const d = FG ? .7 + FG.dist * (L - .7 + .6) : L, t = performance.now() / 1000;
  const sw = FG ? Math.sin(t * (FG.run ? 2.6 : 1.1) + FG.sway) * (.25 + .55 * FG.dist) * (FG.mode === 'land' ? .4 : 1) : 0;
  return { x: s.rx + ux * d - uy * sw, y: s.ry + uy * d + ux * sw };
}
// the big button's icon: set only when it changes (an emoji, or the drawn fishing rod)
let actIconKey = '';
// the big button's label: written only when it changes (rewriting the same text every frame made the phone redo the layout each frame)
const ACT_LBL = { last: null, set v(x) { if (x === this.last) return; this.last = x; $('#actLabel').textContent = x; } };
// 🎨 big-button pictures (tools/sheets/nlt_act_icons.png): emoji → drawn icon
const ACT_PIC = {}; for (const [e, n] of Object.entries({ '🪜': 'stair', '🚶': 'walk', '🚪': 'door', '🚌': 'bus', '🔥': 'fire', '🔄': 'rot', '📯': 'horn', '📜': 'scroll', '💬': 'talk', '🏮': 'lantern', '🎫': 'ticket', '✋': 'grab', '🛵': 'moto', '🚗': 'car', '🔑': 'key', '🗝️': 'key', tap: 'tap',
  '🔓': 'unlock', '🏠': 'house', '🪑': 'bench', '🛏️': 'bed', '🏘️': 'village', '🗑️': 'trash', '🛗': 'lift', '📖': 'book', '🏟️': 'stadium', '✨': 'sparkle', '🏪': 'shop', '💺': 'chair', '🌳': 'tree', '🪧': 'sign', '🏴': 'gang', '🪷': 'lotus',
  '🔨': 'hammer', '🏢': 'office', '🏋️': 'gym', '🏙️': 'city', '🍳': 'pan', '👕': 'shirt', '🎰': 'slot', '🕹️': 'joystick', '🛕': 'temple', '🛠️': 'tools', '🎓': 'grad', '🏦': 'bank', '🏥': 'hospital', '👮': 'police', '🍜': 'noodle', '🧸': 'teddy',
  '🛋️': 'sofa', '💈': 'barber', '🐾': 'paw', '🐶': 'puppy', '🎡': 'ferris', '📚': 'books', '🍸': 'cocktail', '🧁': 'cupcake', '🏃': 'run', '🚴': 'bike', '🧘': 'yoga', '🎨': 'palette', '🏛️': 'hall', '🔔': 'bell', '🪔': 'lamp', '🙏': 'pray',
  '🐄': 'cow', '🎄': 'xmas', '📋': 'clipboard', '💒': 'wedding', '⛲': 'fountain', '💁': 'info', '🏡': 'estate', '🚨': 'siren', '🧺': 'basket', '🍲': 'pot', '🔪': 'knife', '🍽️': 'plate', '🔮': 'crystal', '🃏': 'cards', '🎲': 'dice', '🏎️': 'racecar',
  '🏀': 'basketball', '💃': 'dance', '🏒': 'hockey', '🎤': 'mic', '🎠': 'carousel', '🧹': 'broom', '🎣': 'fishshop', '🏍️': 'vest', '🏆': 'trophy', '💰': 'chest', '☕': 'coffee', '🛒': 'cart', '🗺️': 'map', '🎁': 'gift', '📮': 'mailbox' })) ACT_PIC[e.replace(/\uFE0F/g, '')] = n;   // keys without the emoji variation mark: 🛏 and 🛏️ both match
const actPic = (n, cls = '') => `<img class="actPic ${cls}" src="assets/nlt/act/${n}.webp?v=2" alt="" draggable="false">`;
function actIco(txt, html) { const k = html ? txt : 'T' + txt; if (k === actIconKey) return; actIconKey = k; const el = $('#actIcon'), pic = ACT_PIC[String(txt).replace(/\uFE0F/g, '')]; if (pic) el.innerHTML = actPic(pic); else if (html) el.innerHTML = html; else el.textContent = txt; }
// the fishing rod on the big button: the rod you hold (its colour), bending with the pull, the line to the float / fish
function actRod() {
  const c = me.cast, st = !c ? 'idle' : c.state === 'wait' ? 'wait' : c.state === 'bite' ? 'bite' : FG?.mode === 'land' ? 'land' : 'fight';
  const ten = st === 'fight' ? Math.round((FG?.ten || 0) * 4) : st === 'bite' ? 2 : 0, rod = me.rodEq || 'bamboo', key = `rod:${rod}:${st}:${ten}:${reelHold ? 1 : 0}`;
  if (key === actIconKey) return;
  actIco(key, actPic(st === 'land' || st === 'fight' ? 'rod_reel' : 'rod_' + st, `rodPic r_${rod} t${ten}${reelHold ? ' hold' : ''}`));   // drawn rod; rod colour = CSS filter, pull = red glow
}
// the big cue on screen while fishing (strike now / hold to reel / let it run / lift it out)
function paintFishCue() {
  const el = $('#fishCue'); if (!el) return;
  const c = me?.cast; if (!c || !waterNear) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); return; }
  const [ic, txt] = fishCue(), cls = c.state === 'bite' ? 'bite' : !FG ? 'wait' : FG.inBox ? 'reel' : FG.prog < .2 ? 'warn' : 'hold';
  const sub = { wait: 'ทุ่นไหวเบาๆ = ปลาแค่แตะ อย่าเพิ่งกด', bite: 'ทุ่นจมแล้ว! กดปุ่มใหญ่ทันที', hold: 'กดค้าง = กรอบเขียวขึ้น · ปล่อย = ลง', reel: 'ให้ปลาอยู่ในกรอบเขียว หลอดข้างๆ จะเต็ม', warn: 'รีบเอากรอบเขียวไปทับปลา!' }[cls];
  const html = `<b>${ic} ${txt}</b><small>${sub}</small>`;
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
  const name = 'fc-' + cls + (nbFishHelp() ? ' firstFish' : '');
  if (el.className !== name) el.className = name;
}
// the big button's icon + label while fishing
function fishCue() {
  const c = me?.cast; if (!c) return ['🎣', 'เหวี่ยงเบ็ด'];
  if (c.state === 'wait') return ['⏳', nbFishHelp() ? 'รอทุ่นจม' : 'รอปลากินเบ็ด...'];
  if (c.state === 'bite') return ['‼️', nbFishHelp() ? 'แตะเลย!' : 'ตวัด!'];
  if (!FG) return ['🎣', 'กำลังสู้กับปลา'];
  if (FG.inBox) return ['🟩', FG.prog > .8 ? 'ใกล้ได้แล้ว!' : 'ดีมาก! ประคองไว้'];
  return FG.prog < .2 ? ['⚠️', 'ปลาจะหลุด!'] : ['🐟', 'ตามปลาไป!'];
}

