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
      if (hold) { FG.ten += .7 * st / FG.str * dt * 1.15; FG.dist -= .02 * dt; FG.sta -= .16 * st * dt; }
      else { FG.ten += (st * .25 - .6) * dt; FG.dist += .07 * st * dt; FG.sta -= .07 * st * dt; }
      if (Math.random() < dt * 6) { const f = fishAt(); if (f) FX.burst(f.x, f.y, '#e8f7ff', 2); }
    } else {
      if (hold) { FG.dist -= 1.35 * (.24 + .16 * (1 - FG.pow)) * (.55 + .45 * (1 - FG.sta)) * dt * (1 + (FG.str - 1) * .5); FG.ten += (.45 - FG.ten) * 2.2 * dt; }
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
function actIco(txt, html) { const k = html ? txt : 'T' + txt; if (k === actIconKey) return; actIconKey = k; const el = $('#actIcon'); if (html) el.innerHTML = html; else el.textContent = txt; }
// the fishing rod on the big button: the rod you hold (its colour), bending with the pull, the line to the float / fish
const ROD_COL = { bamboo: ['#c9a35a', '#8a6a2c'], fiber: ['#3a7bd5', '#1d4e8f'], carbon: ['#3b3b44', '#15151a'], pro: ['#1f8a5b', '#0f5236'], gold: ['#f2c94c', '#a87a12'], dragon: ['#b23ad6', '#5e157a'] };
function actRod() {
  const c = me.cast, st = !c ? 'idle' : c.state === 'wait' ? 'wait' : c.state === 'bite' ? 'bite' : FG?.mode === 'land' ? 'land' : 'fight';
  const ten = st === 'fight' ? Math.round((FG?.ten || 0) * 4) : st === 'bite' ? 2 : 0, rod = me.rodEq || 'bamboo', key = `rod:${rod}:${st}:${ten}:${reelHold ? 1 : 0}`;
  if (key === actIconKey) return;
  const [c1, c2] = ROD_COL[rod] || ROD_COL.bamboo;
  // a clean rod: grip bottom-left, the rod arcs up to the tip; the tip bends down a little with the pull
  const bend = [0, 2, 4, 6, 8][ten], tip = [38, 9 + bend * .4], grip = [9, 39], ctrl = [24, 16 - bend * .3];
  const lineCol = ten >= 3 ? '#ff5a4a' : ten >= 2 ? '#ffd34d' : '#ffffff';
  const hook = st === 'idle' ? '' : st === 'wait' ? `<line x1="${tip[0]}" y1="${tip[1]}" x2="36" y2="42" stroke="${lineCol}" stroke-width="1"/><circle cx="36" cy="42" r="3.2" fill="#fff" stroke="#3e2414" stroke-width=".8"/><path d="M33.2 42a2.8 2.8 0 0 1 5.6 0z" fill="#e0453a"/>`
    : st === 'bite' ? `<line x1="${tip[0]}" y1="${tip[1]}" x2="36" y2="41" stroke="${lineCol}" stroke-width="1.2"/><circle cx="36" cy="43" r="3" fill="#fff" stroke="#3e2414" stroke-width=".8"/><text x="41" y="16" font-size="13" font-weight="900" fill="#ffd34d" stroke="#3e2414" stroke-width="1">!</text>`
    : `<line x1="${tip[0]}" y1="${tip[1]}" x2="34" y2="40" stroke="${lineCol}" stroke-width="1.4"/><path d="M29 42q5-4 10 0q-5 4-10 0z" fill="#9fb3c2" stroke="#26323a" stroke-width=".8"/>`;
  const rodPath = `M${grip[0]} ${grip[1]} Q${ctrl[0]} ${ctrl[1]} ${tip[0]} ${tip[1]}`;
  actIco(key, `<svg class="rodIco ${st}" viewBox="0 0 48 48" width="44" height="44"><path d="${rodPath}" fill="none" stroke="#3e2414" stroke-width="4.2" stroke-linecap="round"/><path d="${rodPath}" fill="none" stroke="${c1}" stroke-width="2.2" stroke-linecap="round"/><path d="M${grip[0]} ${grip[1]} L${grip[0] + 6} ${grip[1] - 6}" stroke="#7a4a22" stroke-width="4.2" stroke-linecap="round"/><circle cx="16" cy="30" r="3.6" fill="#c8ccd2" stroke="#3e2414" stroke-width="1.2"/><circle cx="16" cy="30" r="1.3" fill="${c2}"/>${hook}</svg>`);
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

