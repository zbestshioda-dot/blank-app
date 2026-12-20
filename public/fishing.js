'use strict';
// 🎣 fishing: cast, strike, play the fish, lift it
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part fishing.js` line, inside game.js's wrapper)
// ------------------------------------------------------------------ fishing: cast, strike, play the fish, lift it out
// Everything happens in the world on the big button. Wait: the float bobs, small nibbles dip it (striking then scares
// the fish). Bite: the float is yanked under - strike now. Fight: hold = reel in, let go = give line. A running fish
// pulls hard: keep reeling and the line snaps; give it line for too long and it runs off; leave the line slack and the
// hook slips. A tired fish reeled all the way in is landed on the bank at once.
let fishBiteT = 0, FG = null, reelHold = false, nibble = { at: 0, t: 0 };
function strike() {
  if (!me?.cast || !waterNear) return;
  if (me.cast.state === 'wait' && nbFishHelp()) return doAct('water', 'hook');
  FX.play(me.cast.state === 'bite' ? 'splash' : 'fail'); doAct('water', 'hook');
}
function fightStart(f) {
  const r = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(f.seed || 7);
  FG = { ...f, rnd: r, t0: performance.now(), dist: 1, ten: .35, sta: 1, run: false, pt: performance.now() + 400, slack: 0, mode: 'fight', miss: 0, surf: 0, surfEnd: 0, lastTick: 0, str0: 0, sway: r() * 6 };
  FX.play('splash'); if (navigator.vibrate) navigator.vibrate(120); if (bobber) { FX.ring(bobber.x, bobber.y, '#fff', 700, 1.3); FX.burst(bobber.x, bobber.y, '#dff4ff', 14); }
}
function fightEnd(ok, why) {
  if (!FG) return; FG = null; reelHold = false;
  if (ok) { doAct('water', 'land'); FX.play('landfish'); const s = P.get(myId); if (s) FX.burst(s.x, s.y - .2, '#dff4ff', 16); }
  else { doAct('water', 'lose', { why }); FX.play(why === 'snap' ? 'snap' : 'fail'); if (navigator.vibrate) navigator.vibrate(why === 'snap' ? [40, 30, 40] : 30); }
}
// a press: in the land phase it is the lift; otherwise just the start of a hold
function fightPress() {
  if (!FG || FG.mode !== 'land') return;
  const now0 = performance.now();
  if (now0 >= FG.surf && now0 <= FG.surfEnd) return fightEnd(true);
  FG.miss++; FG.ten = Math.min(.9, FG.ten + .15); FX.play('splash'); if (fishAt()) FX.ring(fishAt().x, fishAt().y, '#fff', 400, .7);
  if (FG.miss >= 10) fightEnd(false, 'miss');
}
function stepFight(dt) {
  if (!FG) return;
  if (!me?.cast && performance.now() - FG.t0 > 1500) { FG = null; reelHold = false; return; }   // (the 'me' update can arrive a moment after 'hooked')
  const now0 = performance.now(), r = FG.rnd, hold = reelHold, el = now0 - FG.t0;
  if (FG.mode === 'fight') {
    if (now0 > FG.pt) {                                    // the fish alternates between runs and rests
      FG.run = !FG.run; if (FG.run) FX.play("zing");
      FG.pt = now0 + (FG.run ? (700 + r() * 1100) * (.7 + FG.pow * .6) : (900 + r() * 1400) * (1.3 - FG.pow * .5));
      FG.str0 = FG.pow * (.6 + r() * .6) * (.45 + FG.sta * .55);
      if (FG.run) { if (navigator.vibrate) navigator.vibrate(Math.round(40 + FG.str0 * 80)); const f = fishAt(); if (f) FX.ring(f.x, f.y, '#fff', 500, .5 + FG.str0); }
    }
    if (FG.run) {
      const st = FG.str0;
      if (hold) { FG.ten += (1.1 * st / FG.str + .15) * dt; FG.dist -= .01 * dt; FG.sta -= .16 * st * dt; }   // reeling against a run: the line soon snaps, let go!
      else { FG.ten += (st * .25 - .6) * dt; FG.dist += .11 * st * dt; FG.sta -= .06 * st * dt; }
      if (Math.random() < dt * 6) { const f = fishAt(); if (f) FX.burst(f.x, f.y, '#e8f7ff', 2); }
    } else {
      if (hold) { FG.dist -= 1.05 * (.24 + .16 * (1 - FG.pow)) * (.55 + .45 * (1 - FG.sta)) * dt * (1 + (FG.str - 1) * .5); FG.ten += (.45 + .2 * FG.pow * FG.sta - FG.ten) * 2.2 * dt; }   // a fresh heavy fish keeps the line tight
      else { FG.ten -= .55 * dt; FG.sta = Math.min(1, FG.sta + .025 * dt); }
    }
    FG.ten = Math.max(0, FG.ten); FG.sta = Math.max(0, FG.sta);
    FG.slack = FG.ten < .08 ? FG.slack + dt : Math.max(0, FG.slack - dt * 2);
    if (hold && now0 - FG.lastTick > (FG.run ? 140 : 85)) { FG.lastTick = now0; FX.play('reel', FG.ten); }
    if (FG.ten > .78 && Math.random() < dt * 4) FX.play('creak', FG.ten);
    if (FG.ten >= 1) return fightEnd(false, 'snap');
    if (FG.dist >= 2.7) return fightEnd(false, 'run');
    if (FG.slack > 8) return fightEnd(false, 'slack');
    if (FG.dist <= .12) {
      if (el < (FG.min || 0) + 400) FG.dist = .13;              // (the server wants a little fight first)
      else return fightEnd(true);                            // reeled all the way in: the fish comes straight up onto the bank
    }
  } else {                                                   // at the bank: it thrashes and breaks the surface now and then
    FG.ten = .55 + Math.sin(now0 / 90) * .12;
    if (now0 > FG.surfEnd) { FG.surf = now0 + 450 + r() * 450; FG.surfEnd = FG.surf + FG.land; }
    if (now0 >= FG.surf && !FG.splashed) { FG.splashed = true; FX.play('splash'); const f = fishAt(); if (f) { FX.ring(f.x, f.y, '#fff', 450, .9); FX.burst(f.x, f.y - .2, '#e8f7ff', 8); } }
    if (now0 > FG.surfEnd) FG.splashed = false;
    if (now0 - FG.landT > 11000) { FG.mode = 'fight'; FG.dist = .45; FG.run = true; FG.pt = now0 + 1200; FG.str0 = FG.pow; FG.miss = 0; }   // it dives again
  }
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
  const [ic, txt] = fishCue(), cls = c.state === 'bite' ? 'bite' : !FG ? 'wait' : FG.mode === 'land' ? 'land' : FG.ten > .78 ? 'warn' : FG.slack > 1.2 ? 'warn' : reelHold ? 'reel' : 'hold';
  const sub = { wait: 'ทุ่นไหวเบาๆ = ปลาแค่แตะ อย่าเพิ่งกด', bite: 'ทุ่นจมแล้ว! กดปุ่มใหญ่ทันที', hold: 'กดค้างปุ่มใหญ่เพื่อกรอสาย', reel: 'ดีมาก! ดูสีสาย ถ้าแดงให้ปล่อย', warn: FG && FG.ten > .78 ? 'สายตึงจะขาด! ปล่อยนิ้วก่อน' : 'สายหย่อนนานเบ็ดจะหลุด กรอสาย!', land: 'ปลาหมดแรงแล้ว แตะตอนมันกระโดดโผล่' }[cls];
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
  if (FG.mode === 'land') return ['🐟', 'ยกตอนปลาโผล่!'];
  if (FG.ten > .78) return ['⚠️', reelHold ? 'ปล่อยสาย!' : 'สายตึงมาก'];
  if (FG.slack > 1.2) return ['〰️', 'สายหย่อน กรอ!'];
  return reelHold ? ['🌀', 'กรอสาย...'] : ['✊', 'กดค้าง = กรอสาย'];
}

