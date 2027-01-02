'use strict';
// 🎣 fishing: cast, strike, play the fish, lift it
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part fishing.js` line, inside game.js's wrapper)
// ------------------------------------------------------------------ fishing: cast, strike, play the fish, lift it out
// Everything happens in the world on the big button. Wait: the float bobs, small nibbles dip it (striking then scares
// the fish). Bite: the float is yanked under - strike now. Fight = the green bar (20 Dec): hold = the green box moves right,
// let go = it moves left; keep the fish inside it and the catch meter fills (full = caught), let it slip out and the meter drains
// (empty = it gets away). The rod sets the box size, the reel fills faster / drains slower, rarer fish swim wilder.
const FB = { up: 1.8, down: 1.6, vmax: 1.0, bounce: .3 };   // green box: right / left acceleration, top speed, bounce at the left edge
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
  if (f.guide) FG.fy = FG.ft = .72;   // 🌱 the first fish waits on the right: holding the button brings the box to it
  juHit(.55); FG.hold = performance.now() + juStop(90);   // 💥 the line snaps tight (juice.js)
  FX.play('splash'); if (navigator.vibrate) navigator.vibrate(120); if (bobber) { FX.ring(bobber.x, bobber.y, '#fff', 700, 1.3); FX.burst(bobber.x, bobber.y, '#dff4ff', 14); }
}
function fightEnd(ok, why) {
  if (!FG) return; FG = null; reelHold = false;
  if (ok) { doAct('water', 'land'); FX.play('landfish'); const s = bobber || P.get(myId); if (s) PFX.at('splash', s.x, s.y); }
  else { doAct('water', 'lose', { why }); FX.play('fail'); if (navigator.vibrate) navigator.vibrate(30); }
}
function fightPress() { }   // (a press is just the start of a hold: the green box moves right while held)
function stepFight(dt) {
  if (!FG) return;
  if (!me?.cast && performance.now() - FG.t0 > 1500) { FG = null; reelHold = false; return; }   // (the 'me' update can arrive a moment after 'hooked')
  if (performance.now() < FG.hold) { FG.t0 += Math.min(dt, .05) * 1e3; return; }   // the held blink: nothing moves, and nothing is caught up after it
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
  if (FG.easy && el > 12000) { FG.ft = FG.by + FG.bar / 2; FG.fs = .5; }   // 🌱 a newcomer who never got the hang of it: the fish comes to the box
  const d = FG.ft - FG.fy; FG.fy += Math.sign(d) * Math.min(Math.abs(d), FG.fs * dt); FG.fy = Math.max(0, Math.min(1, FG.fy + Math.sin(now0 / 260 + FG.sway) * .04 * FG.pow * dt * 10));
  const was = FG.inBox; FG.inBox = FG.fy >= FG.by - .02 && FG.fy <= FG.by + FG.bar + .02;
  FG.prog += (FG.inBox ? FG.fill : -FG.drain) * dt;
  if (FG.easy) { FG.prog = Math.max(FG.prog, .12); const off = FG.fy - FG.by - FG.bar / 2; if (Math.abs(off) > FG.bar * .2) FG.need = off > 0 ? 1 : 0; }   // 🌱 never runs empty · need: 1 hold, 0 let go
  if (was !== FG.inBox && navigator.vibrate) navigator.vibrate(FG.inBox ? 15 : 40);
  if (FG.inBox && now0 - FG.lastTick > 135) { FG.lastTick = now0; FX.play('reel', .4); }
  FG.ten = FG.inBox ? .45 : .7 + (FG.prog < .2 ? .15 : 0); FG.dist = 1 - FG.prog; FG.run = FG.fs > .6; FG.str0 = FG.pow;   // (the line + fish drawing read these)
  if (FG.prog >= 1) { if (el < (FG.min || 0) + 300) FG.prog = .99; else return fightEnd(true); }   // (the server wants a little fight first)
  if (FG.prog <= 0) return fightEnd(false, 'run');
}
// 🎨 the bar's art (tools/cut_fishbar.py): wood frame, water, green box (lit while the fish is in it), catch meter, fish
const FBI = new Image(); let FBM = null;
fetch('assets/fishbar.json?v=3').then(r => r.json()).then(m => { FBM = m; FBI.src = 'assets/fishbar.webp?v=3'; }).catch(() => {});
function fbPc(n, x, y, w, h) { const m = FBM[n]; ctx.drawImage(FBI, m[0], m[1], m[2], m[3], x, y, w, h); }
function fbSlice(k, x, y, w, h) {   // ends kept in shape, the middle stretched (or tiled for the frame)
  const L = FBM[k + 'L'], R = FBM[k + 'R'], sc = h / L[3]; let lw = L[2] * sc, rw = R[2] * sc;
  if (lw + rw > w) { const f = w / (lw + rw); lw *= f; rw *= f; }
  fbPc(k + 'L', x, y, lw, h); fbPc(k + 'R', x + w - rw, y, rw, h);
  const M = FBM[k + 'M'], mw = M[2] * (h / M[3]);
  for (let xx = x + lw - 1; xx < x + w - rw + 1; xx += mw) { const ww = Math.min(mw, x + w - rw + 1 - xx); ctx.drawImage(FBI, M[0], M[1], M[2] * ww / mw, M[3], xx, y, ww, h); }
}
// Three-slice frame: only the two long rails stretch. Both ends use the same mirrored cut.
function reelBox(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function reelCap(x, direction, h) {
  ctx.save();
  ctx.translate(x, 0);
  ctx.scale(direction, 1);
  reelBox(-6, 0, 6, h + 17, '#382117');
  reelBox(-4, -3, 4, h + 22, '#382117');
  reelBox(-5, 1, 4, h + 14, '#a26236');
  reelBox(-3, -2, 3, h + 19, '#cc8948');
  reelBox(-4, 1, 1, h + 12, '#f0b961');
  reelBox(-1, 0, 1, h + 14, '#633b23');
  reelBox(-4, h + 15, 4, 2, '#874626');
  ctx.restore();
}
function reelFrame(w, h) {
  reelBox(0, -4, w, h + 25, '#382117');
  reelBox(0, -3, w, 3, '#b9763e');
  reelBox(0, -3, w, 1, '#ffce80');
  reelBox(0, h + 1, w, 1, '#96592f');
  reelBox(0, h + 14, w, 4, '#824427');
  reelBox(0, h + 14, w, 2, '#c48242');
  reelCap(0, 1, h);
  reelCap(w, -1, h);
  reelBox(0, 0, w, h, '#15364b');
  reelBox(0, 0, w, 2, '#102a3d');
}
function reelZone(x, width, h, inside) {
  const edge = inside ? '#d6ffc1' : '#9be8a3';
  reelBox(x, 0, width, h, inside ? '#58d56eb3' : '#41ab767a');
  reelBox(x, 0, width, 2, edge);
  reelBox(x, h - 2, width, 2, edge);
  for (const end of [x, x + width - 2]) reelBox(end, 2, 2, h - 4, edge);
}
function reelMeter(width, h, progress) {
  const fill = Math.round(width * Math.max(0, Math.min(1, progress)));
  reelBox(0, h + 3, width, 10, '#281a16');
  reelBox(0, h + 4, fill, 8, '#e99d32');
  reelBox(0, h + 4, fill, 6, '#ffcf58');
  reelBox(0, h + 4, fill, 2, '#ffea97');
}
function reelFish(x, y, facing) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  const ink = '#152432', cream = '#fff2cc';
  reelBox(-14, -6, 4, 12, ink);
  reelBox(-10, -4, 4, 8, ink);
  reelBox(-8, -5, 16, 10, ink);
  reelBox(-5, -7, 11, 14, ink);
  reelBox(8, -3, 2, 6, ink);
  reelBox(-12, -3, 2, 6, '#f2b35d');
  reelBox(-6, -3, 14, 6, cream);
  reelBox(-4, -5, 10, 10, cream);
  reelBox(-4, 3, 10, 2, '#edba74');
  reelBox(-2, -5, 6, 2, '#ffffff');
  reelBox(3, -2, 3, 3, ink);
  ctx.restore();
}
// The simulation uses normalized positions. Draw both tracks left to right under the feet.
function drawFishBar(X, Y) {
  if (!FG) return;
  const s = P.get(myId); if (!s) return;
  const w = Math.round(Math.min(288, VW * .72)), h = VH < 420 ? 24 : 30;
  const x = Math.round(Math.max(12, Math.min(VW - w - 12, s.rx * TS + X - w / 2)));
  const y = Math.round(Math.max(12, Math.min(VH - h - 32, s.ry * TS + Y + 27)));
  // Anchor the DOM instructions to the drawn frame, including when the camera stops at a map edge.
  const cue = $('#fishCue');
  const anchor = [x, y, w, h, VH].join(',');
  if (cue && cue.dataset.anchor !== anchor) {
    cue.dataset.anchor = anchor;
    const below = y + h + 29;
    cue.style.setProperty('--reel-x', (x + w / 2) + 'px');
    cue.style.setProperty('--reel-width', (w + 12) + 'px');
    cue.style.setProperty('--reel-y', (below + 76 <= VH ? below : Math.max(8, y - TS * 2 - 110)) + 'px');
  }
  if (FBM && FBI.naturalWidth) {   // 🎨 the wood-frame art round the same track (user 20 Dec)
    const BH = h * 2, fx = x - h * .72, fy = y - h * .52, fw = w + h * 1.44;
    ctx.save(); ctx.imageSmoothingEnabled = false;
    fbSlice('f', fx, fy, fw, BH); fbPc('water', x, y, w, h);
    fbSlice(FG.inBox ? 'h' : 'g', x + FG.by * w, y, Math.max(h * .6, FG.bar * w), h);   // the green box
    const fh = h * .72, fwh = fh * 1.7; fbPc(FG.pow > .6 ? 'fishG' : 'fish', x + FG.fy * w - fwh / 2, y + (h - fh) / 2, fwh, fh);   // 🐟
    const mw = fw * .78, mh = h * .6, mx = fx + (fw - mw) / 2, my = fy + BH * .86, p = Math.max(0, Math.min(1, FG.prog));   // the catch meter
    ctx.fillStyle = '#3a2412'; ctx.fillRect(mx + mh * .3, my + mh * .2, mw - mh * .6, mh * .6); fbSlice('m', mx, my, mw, mh);
    fbPc('gold', mx + mh * .45, my + mh * .3, (mw - mh * .9) * p, mh * .4);
    ctx.restore(); return;
  }
  ctx.save();
  ctx.translate(x, y);
  reelFrame(w, h);
  reelZone(Math.round(FG.by * w), Math.round(FG.bar * w), h, FG.inBox);
  reelMeter(w, h, FG.prog);
  reelFish(Math.round(FG.fy * w), h / 2, FG.ft < FG.fy ? -1 : 1);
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
const ACT_LBL = { last: null, set v(x) { if (x === this.last) return; this.last = x; const e = $('#actLabel'); const lg = tr(x).replace(/[\u0E31\u0E34-\u0E3A\u0E47-\u0E4E]/g, '').length > 13; e.textContent = lg && tr(x) === x ? x.replace(/^คุยกับ/, '$&\n') : x; e.classList.toggle('lg', lg); } };
// 🎨 big-button pictures (tools/sheets/nlt_act_icons.png): emoji → drawn icon
const ACT_PIC = {}; for (const [e, n] of Object.entries({ '🪜': 'stair', '🚶': 'walk', '🚪': 'door', '🚌': 'bus', '🔥': 'fire', '🔄': 'rot', '📯': 'horn', '📜': 'scroll', '💬': 'talk', '🏮': 'lantern', '🎫': 'ticket', '✋': 'grab', '🛵': 'moto', '🚗': 'car', '🔑': 'key', '🗝️': 'key', tap: 'tap',
  '🔓': 'unlock', '🏠': 'house', '🪑': 'bench', '🛏️': 'bed', '🏘️': 'village', '🗑️': 'trash', '🛗': 'lift', '📖': 'book', '🏟️': 'stadium', '✨': 'sparkle', '🏪': 'shop', '💺': 'chair', '🌳': 'tree', '🪧': 'sign', '🏴': 'gang', '🪷': 'lotus',
  '🔨': 'hammer', '🕳️': 'cave', '🎴': 'tarot', '🪅': 'claw', '🏚️': 'haunted', '🏢': 'office', '🏋️': 'gym', '🏙️': 'city', '🍳': 'pan', '👕': 'shirt', '🎰': 'slot', '🕹️': 'joystick', '🛕': 'temple', '🛠️': 'tools', '🎓': 'grad', '🏦': 'bank', '🏥': 'hospital', '👮': 'police', '🍜': 'noodle', '🧸': 'teddy',
  '🛋️': 'sofa', '💈': 'barber', '🐾': 'paw', '🐶': 'puppy', '🎡': 'ferris', '📚': 'books', '🍸': 'cocktail', '🧁': 'cupcake', '🏃': 'run', '🚴': 'bike', '🧘': 'yoga', '🎨': 'palette', '🏛️': 'hall', '🔔': 'bell', '🪔': 'lamp', '🙏': 'pray',
  '🐄': 'cow', '🎄': 'xmas', '📋': 'clipboard', '💒': 'wedding', '⛲': 'fountain', '💁': 'info', '🏡': 'estate', '🚨': 'siren', '🧺': 'basket', '🍲': 'pot', '🔪': 'knife', '🍽️': 'plate', '🔮': 'crystal', '🃏': 'cards', '🎲': 'dice', '🏎️': 'racecar',
  '🏀': 'basketball', '💃': 'dance', '🏒': 'hockey', '🎤': 'mic', '🎠': 'carousel', '🧹': 'broom', '🎣': 'fishshop', '🏍️': 'vest', '🏆': 'trophy', '💰': 'chest', '☕': 'coffee', '🛒': 'cart', '🗺️': 'map', '🎁': 'gift', '📮': 'mailbox' })) ACT_PIC[e.replace(/\uFE0F/g, '')] = n;   // keys without the emoji variation mark: 🛏 and 🛏️ both match
const actPic = (n, cls = '') => `<img class="actPic ${cls}" src="assets/nlt/act/${n}.webp?v=3" alt="" draggable="false">`;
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
  const c = me?.cast; if (!c || !waterNear || (c.state === 'fight' && !FG)) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); return; }
  const [ic, txt] = fishCue(), cls = c.state === 'bite' ? 'bite' : !FG ? 'wait' : FG.inBox ? 'reel' : FG.prog < .2 && !FG.easy ? 'warn' : 'hold';
  const sub = { wait: 'ทุ่นไหวเบาๆ = ปลาแค่แตะ อย่าเพิ่งกด', bite: 'ทุ่นจมแล้ว! กดปุ่มใหญ่ทันที', hold: 'กดค้าง = กรอบเขียวไปขวา · ปล่อย = ไปซ้าย', reel: 'ให้ปลาอยู่ในกรอบเขียว หลอดด้านล่างจะเต็ม', warn: 'รีบเอากรอบเขียวไปทับปลา!' }[cls];
  const guide = FG?.easy;
  const en = window.LT_LANG === 'en';
  const html = guide
    ? `<b>${ic} ${txt}</b><small>${en ? 'Keep the fish in the green box' : 'ให้ปลาอยู่ในกรอบเขียว'}</small><span class="reelGuide"><span class="${FG.need ? '' : 'active'}">← ${en ? 'Release' : 'ปล่อยไปซ้าย'}</span><span class="${FG.need ? 'active' : ''}">${en ? 'Hold' : 'กดค้างไปขวา'} →</span></span>`
    : `<b>${ic} ${txt}</b><small>${sub}</small>`;
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
  const name = 'fc-' + cls + (guide || nbFishHelp() ? ' firstFish' : '') + (FG ? ' fighting' : '');
  if (el.className !== name) el.className = name;
}
// the big button's icon + label while fishing
function fishCue() {
  const c = me?.cast; if (!c) return ['🎣', 'เหวี่ยงเบ็ด'];
  if (c.state === 'wait') return ['⏳', nbFishHelp() ? 'รอทุ่นจม' : 'รอปลากินเบ็ด...'];
  if (c.state === 'bite') return ['‼️', nbFishHelp() ? 'แตะเลย!' : 'ตวัด!'];
  if (!FG) return ['🎣', 'กำลังสู้กับปลา'];
  if (FG.inBox) return ['🟩', FG.prog > .8 ? 'ใกล้ได้แล้ว!' : 'ดีมาก! ประคองไว้'];
  if (FG.easy) return FG.need ? ['🎣', 'กดค้างไว้!'] : ['🎣', 'ปล่อยนิ้ว!'];
  return FG.prog < .2 ? ['⚠️', 'ปลาจะหลุด!'] : ['🐟', 'ตามปลาไป!'];
}

