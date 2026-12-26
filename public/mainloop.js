'use strict';
// 🔁 main loop (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ main loop
let stuckT = 0, unstickAt = 0, downHintAt = 0;
let last = performance.now(), sendT = 0, lastSent = '', holdAfterTp = false, meMoving = false, fadeT = 0;
let homeBtnT = 0;
let frameT = 0, FDT = 1 / 60, liveT = 0, mdtS = 1 / 60;
let nextFrameAt = 0, frameStep = 0;
const camS = { x: 0, y: 0, on: false };
function frame(t) {
  requestAnimationFrame(frame); placeBan(t);
  // battery saver: full 60 fps while you walk, touch or anything moves near you; 30 fps only when standing idle
  const idle = performance.now() - Math.max(lastInput, liveT) > 1500 && !joy;
  const target = FPS_CAP || (ECO ? (idle || DPR_LOW || AUTO30 ? 30 : 60) : 0);
  const step = target ? 1000 / (target < 60 ? 30 : 60) : 0;
  // Keep fractional refresh intervals (e.g. 60 fps on 90 Hz). Rebase after a stall or resize.
  if (step !== frameStep) {
    frameStep = step;
    nextFrameAt = frameT + step;
  }
  if (step && !cvNew && t + 0.5 < nextFrameAt) return;
  nextFrameAt = (cvNew || t - nextFrameAt >= step ? t : nextFrameAt) + step;
  frameT = t;
  cvNew = false;
  dlgTick();
  if (G && me && t - homeBtnT > 400) { homeBtnT = t; decoGuard(); const m0 = P.get(myId), r0 = m0 && areaOf(m0.x, m0.y); { const vs = (me.vehicles || []).filter(k => G.shop.vehicles[k]), rb = $('#rideBtn'), v = G.shop.vehicles[me.ride]; rb.classList.toggle('hidden', !vs.length || !!(r0 && r0.kind === 'room')); rb.classList.toggle('on', !!v); const lbl = v ? `<span>🚶</span><small>ลงรถ</small>` : `<span>${G.shop.vehicles[vs[0]]?.icon || '🛵'}</span><small>ขี่รถ</small>`; if (rb.dataset.lbl !== lbl) { rb.dataset.lbl = lbl; rb.innerHTML = lbl; } } paintDocBack(); const atHome = !!ghqHere() || r0 && (r0.rk === 'house' || r0.yard) && r0.house === me.house; $('#homeBtn').classList.toggle('hidden', !atHome || !!placing); $('#camBtn')?.classList.toggle('hidden', !phSpotNear(m0, r0) || !!placing); $('#shabuBtn')?.classList.toggle('hidden', !(r0 && (r0.rk === 'house' || r0.yard) && r0.house >= 0) || !!placing || !!ghqHere()); const gh = $('#goHomeBtn'); if (gh) gh.classList.toggle('hidden', !me.hown || !!me.guest || atHome || !!me.jail || !!me.down || hgIn() || !!placing); if (placing && !atHome) endPlace(); }
  const dt = Math.min(0.1, (t - last) / 1000); last = t; FDT = dt; if (DT.on) decoPan(dt); dprWatch(dt); paceWatch(dt, idle);   // up to 1/10 s: a phone at 10–20 fps no longer plays in slow motion
  // my own movement uses a smoothed frame time: a single slow frame (a hiccup on a phone) is spread out instead of jumping
  // the player (a fast car most of all) forward in one go; a phone that is slow all the time still moves at full speed
  mdtS += (dt - mdtS) * .2; const mdt = Math.min(dt, mdtS * 1.35 + .004);
  if (!G || !me) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#14181d'; ctx.fillRect(0, 0, cv.width, cv.height); return; }
  if (RB || UTR) return;   // the race for the customer / the lantern cover the screen too
  if (RUN && !RUN.over && !document.getElementById('runWin')?.classList.contains('hidden')) return;   // the trash run covers the screen: don't draw the town under it (phones lagged)
  if (NS.on && NS.L && t - NS.from > 2500) return;   // 🎬 the opening covers it too (2.5 s of drawing first, and again from "how to play" on: the town is ready when it shows)
  if (msQ && ssFrame(t)) return;   // 🎬 so does a story scene with a picture (storyscene.js draws its own rain, fog, dust)
  if (SFT.cur && (innerWidth < 900 || innerHeight < 560)) return;   // 🕒 and a work shift, except on a big screen
  const m = P.get(myId);
  if (m) {
    let dx = (keys['d'] || keys['arrowright'] ? 1 : 0) - (keys['a'] || keys['arrowleft'] ? 1 : 0);
    let dy = (keys['s'] || keys['arrowdown'] ? 1 : 0) - (keys['w'] || keys['arrowup'] ? 1 : 0);
    if (joy && Math.hypot(joy.dx, joy.dy) > 0.15) { dx = joy.dx; dy = joy.dy; }
    if (POS.on) { dx = dy = 0; mouseHold = null; }   // 👻 my own body waits where it is
    if (mouseHold && !dx && !dy && performance.now() - mouseHold.t > 260) { const c = camera(), hx = (mouseHold.x + c.x) / TS - m.rx, hy = (mouseHold.y + c.y) / TS - (m.ry - .35), l = Math.hypot(hx, hy); if (l > .3) { dx = hx / l; dy = hy / l; } }
    if (dx || dy) { autoPath = null; autoNav = false; }
    else if (autoNav && guide && !me.down) autoGuide(m);
    if (!dx && !dy && autoPath && !me.down) { const st = autoStep(m, mdt); if (st) [dx, dy] = st; }
    const ox0 = m.x, oy0 = m.y;
    if (holdAfterTp) { if (!dx && !dy && !joy) holdAfterTp = false; else { dx = 0; dy = 0; } }
    if (me.down) {
      if ((dx || dy) && performance.now() > downHintAt) { downHintAt = performance.now() + 4000; toast(me.down.kind === 'jail' ? 'ติดคุกอยู่ เดินไม่ได้ รอพ้นโทษ' : me.down.kind === 'hosp' ? 'คุณหมดสติอยู่บนเตียง เดินไม่ได้ · รอเจ้าหน้าที่รักษาให้ฟื้น (ดูเวลาด้านล่าง)' : 'หิวจนหมดแรง เดินไม่ได้ · กินอะไรสักอย่างเพื่อฟื้น', '🛏️', false); }
      dx = 0; dy = 0;
    }
    if (hgDown(myId) || digBusy()) { dx = 0; dy = 0; }   // ⛏️ also stand still for the hoe swing (≤ 0.53 s, ends by itself)   // 😱 frozen by a ghost in the haunted house
    if (driving()) {                          // bumper cars: touching another car bounces you both apart
      const now0 = performance.now(), s = STN('ride_bumper');
      if (now0 > bump.until) {
        const others = [...P.values()].filter(o => o.id !== myId && o.pose === 'fun' && String(o.fn).startsWith('bumper:')).map(o => [o.rx, o.ry]);
        const used = ridersOf('bumper'); for (let i = 0; i < 4; i++) if (!used.has(i)) { const q = seatPos(s, i, now0 / 1000); others.push([q.x, q.y - .32]); }
        for (const [ox, oy] of others) { const ddx = m.x - ox, ddy = m.y - oy, dd = Math.hypot(ddx, ddy); if (dd < .85) { bump.x = ddx / (dd || 1); bump.y = ddy / (dd || 1); bump.until = now0 + 380; FX.play('pop'); FX.burst((m.x + ox) / 2, (m.y + oy) / 2 - .4, '#ffd45e', 8); if (navigator.vibrate) navigator.vibrate(60); break; } }
      }
      if (now0 < bump.until) { dx = bump.x * 1.4; dy = bump.y * 1.4; }
    }
    if (me.pass) {                             // riding as a passenger: you go where the driver goes
      const d = P.get(me.pass);
      if ((dx || dy) && performance.now() > downHintAt) { downHintAt = performance.now() + 4000; toast('นั่งรถเพื่อนอยู่ · กดปุ่ม "ลงรถ" เพื่อลง', '🛵', false); }
      if (d) { m.x = d.x; m.y = d.y; m.rx = d.rx; m.ry = d.ry; m.f = d.f; }
      dx = 0; dy = 0;
    }
    const l = Math.hypot(dx, dy); meMoving = false;
    if (l > 0.01) {
      if (l > 1) { dx /= l; dy /= l; }
      { const dl = dkLv(m); if (dl && !driving()) { const a0 = Math.sin(performance.now() / 380) * (dl === 2 ? .6 : .22), c0 = Math.cos(a0), s0 = Math.sin(a0); [dx, dy] = [dx * c0 - dy * s0, dx * s0 + dy * c0]; } }   // 🥴 drunk: the path weaves
      if (running && (!canRun() || me.run === false && performance.now() - runSetT > 1500)) setRun(false);
      const rv = me.ride && !roomOf(m.x, m.y) && !me.pose ? G.shop.vehicles[me.ride] : null, sp = G.speed * (me.speedBase || me.speed || 1) * (me.alms && !rv ? .88 : 1) * (rv ? rv.speed : running ? G.run.mul : 1) * (HGV?.on && hgIn() ? HGV.slow || 1 : 1) * mdt;
      // round to what we send so client and server always agree
      const r2 = v => Math.round(v * 100) / 100;
      const swim = swimming(), inPool0 = nearPoolW(m.x, m.y), ar0 = rv?.fly || me.admin && me.god?.fly ? areaOf(m.x, m.y) : null, stuck = !ar0 && !swim && blockedAt(m.x, m.y), free0 = (x, y) => stuck && (!solid(x, y) || Math.floor(x) === Math.floor(m.x) && Math.floor(y) === Math.floor(m.y)) ? true : ar0 ? x > ar0.x + .6 && y > ar0.y + .8 && x < ar0.x + ar0.w - .6 && y < ar0.y + ar0.h - .4 : !blockedAt(x, y);   // helicopters fly over everything, but stay on this map
      let free = (x, y) => ar0 && !rv?.fly ? free0(x, y) : swim ? inPoolW(x, y) : nearPoolW(x, y) && (!inPool0 || poolDeep(x, y) > poolDeep(m.x, m.y) + .001) ? false : free0(x, y);   // swimmers stay in the water; nobody walks or drives into it
      // 🚗 no driving into water: the whole car / bike body (not just the rider's feet) keeps off lakes, the sea and fish ponds
      const wr = rv && !rv.fly ? (rv.kind === 'car' ? .85 : .55) : 0, ponds = wr ? (G.props || []).filter(p => p.s === 'pond' && Math.abs(p.x - m.x) < 6 && Math.abs(p.y - m.y) < 6) : null;
      const wet = (x, y) => [[-wr, 0], [wr, 0], [0, -.25], [0, .3]].some(([ox, oy]) => tileAt(Math.floor(x + ox), Math.floor(y + oy)) === 'w') || ponds.some(p => Math.abs(p.x - x) < 1.1 + wr * .5 && Math.abs(p.y - .45 - y) < .75);
      if (wr && !wet(m.x, m.y)) { const f1 = free; free = (x, y) => f1(x, y) && !wet(x, y); }
      const bx = m.x, by = m.y;
      for (let i = 0, n = Math.max(1, Math.ceil(sp / .3)), ss = sp / n; i < n; i++) {   // long steps (fast car, slow phone) in small pieces: never jump through a wall
        const nx = r2(m.x + dx * ss); if (free(nx, m.y)) m.x = nx;
        const ny = r2(m.y + dy * ss); if (free(m.x, ny)) m.y = ny;
      }
      // corner assist: brushing the edge of a tree, pole or pot slides you around it instead of stopping dead
      if (m.x === bx && m.y === by && !ar0) {
        const slide = (ax, ay, px, py) => { if (!ax && !ay) return false; for (let o = .06; o <= .52; o += .04) for (const sg of [1, -1]) { const qx = bx + px * o * sg, qy = by + py * o * sg; if (free(qx, qy) && free(r2(qx + ax * sp), r2(qy + ay * sp))) { const k = Math.min(sp, o); m.x = r2(bx + px * k * sg); m.y = r2(by + py * k * sg); if (!free(m.x, m.y)) { m.x = bx; m.y = by; continue; } return true; } } return false; };
        if (Math.abs(dx) >= Math.abs(dy)) slide(Math.sign(dx), 0, 0, 1) || slide(0, Math.sign(dy), 1, 0);
        else slide(0, Math.sign(dy), 1, 0) || slide(Math.sign(dx), 0, 0, 1);
      }
      m.f = Math.round(((Math.atan2(dy, dx) + Math.PI) / (Math.PI / 4))) % 8; meMoving = Math.hypot(m.x - m.rx, m.y - m.ry) > 0.001;
      stepAcc += Math.hypot(m.x - m.rx, m.y - m.ry);
      if (stepAcc > .62) {
        stepAcc = 0;
        if (swim) FX.play('plop');
        else if (rv && !rv.fly && (rv.kind === 'moto' || rv.kind === 'car')) FX.play('rollBy', rv.kind);
        else if (!rv && !ar0) FX.play('step', tileAt(Math.floor(m.x), Math.floor(m.y)));
        if (!swim && !ar0 && Math.random() < .5) FX.dust(m.x, m.y);
      }
    }
    if (autoPath) autoPath.stuck = Math.hypot(m.x - ox0, m.y - oy0) < .004 ? autoPath.stuck + dt : 0;
    if (dx || dy) { fbAim = [dx, dy, performance.now()]; const z = zoneOf(m.x, m.y); if (z !== lastZone) { if (z === 'park' && lastZone) adFull('enter_park'); lastZone = z; } }   // walking into the amusement park counts as entering it (ads are rate-limited inside adFull)
    // watchdog: trying to walk but not moving for a while (and not against a wall) -> clear whatever holds us and ask the server to resync
    { const tryMove = (dx || dy) && !me.down && !me.cast,   /* 🐞 bug report 21 Dec: a thumb resting on the stick while fishing (you can't walk with a cast out) sent 'unstick', which pulled the line in silently */ moved = Math.hypot(m.x - ox0, m.y - oy0) > .002, wall = tryMove && !blockedAt(m.x, m.y) && blockedAt(m.x + Math.sign(dx) * .35, m.y + Math.sign(dy) * .35);
      stuckT = tryMove && !moved && !wall ? stuckT + dt : 0;
      if (stuckT > 1.2 && performance.now() > unstickAt) { unstickAt = performance.now() + 4000; stuckT = 0; holdAfterTp = false; reelHold = false; if (!me.cast) FG = null; send({ t: 'unstick', x: m.x, y: m.y, why: JSON.stringify({ cast: me.cast?.state || 0, FG: !!FG, joy: !!joy, pose: me.pose || 0, down: me.down?.kind || 0 }) }); } }
    // walking into a gate's yellow circle takes you through it, no button needed
    if ((dx || dy) && near?.type === 'gate' && /^(ygate|gate_housing$|gate_town_h$|gate_town_x$|gate_toxic$)/.test(near.id) && Math.hypot(near.x - m.x, near.y - m.y) < near.r * .75 && performance.now() > actCd) { actCd = performance.now() + 2000; autoPath = null; doAct(near.id, 'go'); }
    // walking down onto the door mat takes you outside, no button needed
    if (dy > .3 && near?.type === 'exit' && Math.hypot(near.x - m.x, near.y - m.y) < Math.max(.7, near.r * .6) && performance.now() > actCd) { actCd = performance.now() + 1500; autoPath = null; send({ t: 'exit' }); }
    m.rx = m.x; m.ry = m.y;
    if (meMoving || autoPath || me.pass || m.pose === 'fun') liveT = performance.now();
    // smooth camera: eases after you instead of being glued to every step; snaps on teleports
    { const tx = m.rx + m.ox, ty = m.ry + m.oy; if (!camS.on || Math.hypot(tx - camS.x, ty - camS.y) > 3) { camS.x = tx; camS.y = ty; camS.on = true; } else { const e = me.ride && !roomOf(m.x, m.y) && !me.pose ? 1 : 1 - Math.exp(-dt * 9); camS.x += (tx - camS.x) * e; camS.y += (ty - camS.y) * e; } }
    m.ox *= 0.8; m.oy *= 0.8; if (Math.abs(m.ox) < .002) m.ox = 0; if (Math.abs(m.oy) < .002) m.oy = 0;
    sendT += dt;
    const sig = m.x.toFixed(2) + ',' + m.y.toFixed(2);
    if (sendT > 0.066 && sig !== lastSent) { sendT = 0; lastSent = sig; send({ t: 'p', x: +m.x.toFixed(2), y: +m.y.toFixed(2), f: m.f, fx: fixId }); }
  }
  // Move at constant speed between remote updates, stopping at the last confirmed position.
  for (const p of P.values()) if (p.id !== myId) {
    const dx = p.x - p.rx, dy = p.y - p.ry;
    if (!dx && !dy) continue;
    const gap = Math.abs(dx) + Math.abs(dy);
    if (gap > 6 || !(p.moveLeft > dt)) {
      p.rx = p.x; p.ry = p.y; p.moveLeft = 0;
    } else {
      const k = dt / p.moveLeft;
      p.rx += dx * k; p.ry += dy * k;
      p.moveLeft -= dt;
    }
    if (gap > .02) liveT = t;
  }
  stepPets(dt); stepFight(dt);

  near = findNear();
  // the big button's state is worked out first and written once (its classes used to be rewritten several times a frame)
  const abEl = $('#actBtn'), abC = { idle: abEl.classList.contains('idle'), closed: abEl.classList.contains('closed') };
  const ab = { classList: { add: (...c) => c.forEach(k => abC[k] = true), remove: (...c) => c.forEach(k => abC[k] = false), toggle: (k, on) => (abC[k] = on === undefined ? !abC[k] : !!on) } };
  { const g = !!near && (near.id === 'water' || !!STAFF_AT[near.id]) && nbQuiet() && !nbGlowDone; if (g !== abEl.classList.contains('nbGlow')) abEl.classList.toggle('nbGlow', g); }   // 🌱 the big button glows when something is in reach, until the first press
  if (wwIsWolf()) { const cd = wwCdLeft('summon'); ab.classList.remove('closed'); ab.classList.toggle('idle', cd > 0); actIco('📯'); ACT_LBL.v = cd ? `สมุน ${cd} วิ` : 'เรียกสมุน'; }
  else if (busNear()) { ab.classList.remove('idle', 'closed'); actIco('🚌'); ACT_LBL.v = 'ขึ้นรถสาย 99'; }
  else if (me.cast && waterNear) {
    ab.classList.remove('idle', 'closed');
    actRod();
    ACT_LBL.v = fishCue()[1];
  }
  else if (!near && projNear()) { ab.classList.remove('idle', 'closed'); actIco('📜'); ACT_LBL.v = 'อ่านป้าย'; }
  else if (TT.p = near?.type === 'spirit' ? null : talkTarget()) { ab.classList.remove('idle', 'closed'); actIco('💬'); ACT_LBL.v = 'คุยกับ' + String(TT.p.name || '').replace(/\s*\(.*$/, ''); }
  else if (HA.v = heldAct()) { ab.classList.remove('idle', 'closed');
    const art = HA.v.ico === '🌱' ? 'seeds' : HA.v.ico === '⛏️' ? farmUpgradeArt('hoe') : HA.v.ico === '🚿' ? farmUpgradeArt('wcan') : '';
    if (art) actIco('farm-' + art, `<img class="actPic" src="assets/farmtool/${art}.webp" alt="">`);
    else actIco(HA.v.ico);
    ACT_LBL.v = HA.v.lbl; }   // ⛏️🚿 a farm tool in hand
  else if (nmNear()) { ab.classList.remove('idle', 'closed'); actIco('🏮'); ACT_LBL.v = 'ตลาดนัด'; }
  else if (!near && ltsNear()) { ab.classList.remove('idle', 'closed'); actIco('🎫'); ACT_LBL.v = 'ซื้อลอตเตอรี่'; }
  else if (near) {
    ab.classList.remove('idle'); let ico = near.icon;
    const closed = near.type === 'door' && near.house === undefined && (near.renov || !me.np && !isOpen(near.bld)), shut = shutOf(near);
    const sn = !shut && STAFF_AT[near.id], stf = sn && !(sn.keeper && somOff(sn)) && sn;
    if (stf) { ico = '💬'; staffGreet(stf); }
    if (/^k(pantry|board|pan|pot|grill|plate)$/.test(near.type) || near.type === 'kitchen' && me.cook) ico = cookCue(near)[0];
    if (near.type === 'trash' && me.redeem && me.crook) ico = '🧹';
    if (near.type === 'pier') actRod(); else actIco(ico);
    ACT_LBL.v = shut ? '🔒 ปิดอยู่' : near.type === 'trash' && me.redeem && me.crook ? 'เก็บขยะ' : stf ? `คุยกับ${stf.short}` : near.type === 'door' ? (near.house !== undefined ? (me.house === near.house ? 'เข้าบ้าน' : `บ้าน #${near.house + 1}`) : near.renov ? '🚧 ปิดปรับปรุง' : closed ? '🔒 ปิดอยู่' : 'เข้า ' + near.label)
      : near.type === 'exit' ? 'ออกจากอาคาร' : near.type === 'gate' ? near.label : near.type === 'seat' ? 'นั่ง' : near.type === 'rgate' ? (ranchOpen() ? '🚪 ปิดประตู' : '🚪 เปิดประตู') : near.type === 'rbarn' ? rbarnLbl(near) : near.type === 'gym' ? (me.pose === 'gym' && Math.hypot(me.x - near.x, me.y - near.y) < .5 ? '⏹️ หยุด' : near.label + (me.gymPass > Date.now() + clockOff ? '' : ` 🎫${G.gymPass?.price || ''}`)) : near.type === 'sdesk' ? (klMine(near) ? 'เริ่มคาบเรียน' : me.career === 'teacher' ? pupilAt(near) ? '📝 ตรวจการบ้าน' : me.enrolled && !klAt(near) ? 'นั่งเรียน' : '👩‍🏫 สอน' : 'นั่งเรียน')
      : near.type === 'pier' ? (me.cast ? fishCue()[1] : 'เหวี่ยงเบ็ด') : /^k(pantry|board|pan|pot|grill|plate)$/.test(near.type) || near.type === 'kitchen' && me.cook ? cookCue(near)[1] : near.label;
    ab.classList.toggle('closed', closed || !!shut);
  } else { ab.classList.add('idle'); ab.classList.remove('closed'); actIco('tap', '<img class="hudI" src="assets/hud/tap.webp?v=d1" alt="" style="width:1.15em;height:1.15em">'); ACT_LBL.v = 'ใช้งาน'; }
  if (placing) { }
  else if (driving()) { ab.classList.remove('idle', 'closed'); actIco('🚪'); ACT_LBL.v = 'ลงจากรถ'; }
  else if (swimming()) { ab.classList.remove('idle', 'closed'); actIco('🪜'); ACT_LBL.v = 'ขึ้นจากสระ'; }   // in a bumper car the big button gets you out
  else if (me.pass) { ab.classList.remove('idle', 'closed'); actIco('🚶'); ACT_LBL.v = 'ลงรถ'; }       // riding with a friend
  else if (!near && !me.cast && (HN.o = hopNear())) { ab.classList.remove('idle', 'closed'); actIco(G.shop.vehicles[HN.o.veh].kind === 'moto' ? '🛵' : '🚗'); ACT_LBL.v = G.shop.vehicles[HN.o.veh].kind === 'moto' ? 'ซ้อนท้าย' : 'ขึ้นรถ'; }
  else if (!near && !me.cast && onBike()) { ab.classList.remove('idle', 'closed'); actIco('🔥'); ACT_LBL.v = 'สับโดด'; }   // on a bike with nothing around: pop a wheelie
  for (const k of ['idle', 'closed']) if (abEl.classList.contains(k) !== !!abC[k]) abEl.classList.toggle(k, !!abC[k]);
  paintFishCue();
  if (phoneNotices.size && !me?.cast) drainPhoneNotices();
  if (panel?.st && !panel.ph && (!near || near.id !== panel.st)) closePanel();
  if (panel?.kind === 'player' && !P.get(panel.pid)) closePanel();
  draw(t); LD.drew++;   // (the loading screen waits for the first ones)
}
requestAnimationFrame(frame);

