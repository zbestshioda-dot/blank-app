// 👤 your own character stands out on a phone screen (18 Dec): tune these numbers
const ME_SHADOW = .5;            // ground shadow: darkness in the middle (fades to 0 at the edge)
const ME_SHADOW_RX = .46;        // ground shadow: half-width, in tiles
const ME_SHADOW_RY = .17;        // ground shadow: half-height, in tiles
const ME_RIM = .55;             // thin dark outline round your sprite (0 = off; public/vehicles.js rimOf)
const ME_LIFT = .14;             // brightness: the sprite drawn again with 'lighter' at this alpha (~+14%, no ctx.filter)
const ME_GLOW = .14;             // night glow: strength at full dark
const ME_GLOW_R = 1.9;           // night glow: radius, in tiles
const ME_GLOW_RGB = '255,235,190';   // night glow: warm white
function meShadow(px, py) {   // a soft black oval under the feet (a cached radial-gradient picture, drawn in place)
  const g = glowImg('28,20,40', 32), rx = TS * ME_SHADOW_RX, ry = TS * ME_SHADOW_RY, a = ctx.globalAlpha;
  ctx.globalAlpha = ME_SHADOW; ctx.drawImage(g, px - rx, py - ry, rx * 2, ry * 2); ctx.globalAlpha = a;
}
function meGlow(X, Y, dark) {   // called after the night darkness: a faint warm light round you
  const m = P.get(myId); if (!m || ME_GLOW <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  glowAt(glowImg(ME_GLOW_RGB, TS * ME_GLOW_R), m.rx * TS + X, (m.ry - .45) * TS + Y, ME_GLOW * Math.min(1, dark * 1.6));
  ctx.restore();
}
function drawPlayer(p, X, Y, t) {
  if (WW.ph === 'on' && p.id !== myId && wwHidden(p.id) && !p._disg) {   // 🎭 in disguise: drawn as a plain townsperson, no name, no balloon
    const keep = { lk: p.lk, of: p.of, bl: p.bl, dye: p.dye, adm: p.adm, wg: p.wg }, id = Math.abs(+p.id || 0);
    Object.assign(p, { lk: { hair: DISG_HAIR[id % 5], shirt: DISG_SHIRT[id % 6], pants: 'gray' }, of: '', bl: '', dye: 0, adm: false, wg: 0, _disg: 1 });
    try { drawPlayer(p, X, Y, t); } finally { Object.assign(p, keep); p._disg = 0; }
    return;
  }
  if (p.zb) return drawZombie(p, X, Y, t);
  if (p.hg) return drawHGhost(p, X, Y, t);
  if (p.wwm || WW.ph === 'on' && WW.wolves?.includes(p.id)) return drawWolf(p, X, Y, t, p.id === WW.wolf ? 1.05 : p.wwm ? .78 : .9);
  if (!chImg) return drawPlayerPixel(p, X, Y, t);
  const snap = v => Math.round(v * DPR) / DPR;
  const fo = p.pose === 'fun' && p.fn ? funPos(p) : null;   // on a park ride: drawn where the ride carries them
  const px0 = snap(fo ? fo.x * TS + X : (p.rx + (p.ox || 0) + dkSway(p, t)) * TS + X), py0 = snap(fo ? (fo.y - fo.lift) * TS + Y : (p.ry + (p.oy || 0)) * TS + Y + TS * .32) - (p.fl && !fo ? TS * (.8 + Math.sin(t / 260) * .08) : 0);
  const pose = p.pose, lying = pose === 'bed' || pose === 'hosp' || pose === 'veg', sitting = pose === 'seat' || pose === 'chair' || pose === 'rest' || pose === 'beg' || pose === 'jail' || pose === 'study' || !!fo?.sit;
  const RV = p.veh && !lying && !sitting && G.shop?.vehicles?.[p.veh] && !roomOf(p.x, p.y) ? G.shop.vehicles[p.veh] : null;
  const winged = wgOf(p) && wingsReady() && !lying && !fo && pose !== 'gym';
  // ✨ one effect in one place (fxplace.js): what is on right now → the places each one gets. In the air no ring, no walking aura, no mayor's (user-set 22 Dec); in a car or lying down no outfit light
  const { m: fxM, o: fxO, a: fxA, w: fxW } = fxShare(fxTry(p) || p.fx, p.mayo && !p.fl && !fo && !lying && !p._disg ? 3 : 0, RV || lying || p.crowd || fo && p.of === MASK_OF ? 0 : fxOutfit(p) & (p.fl ? 6 : 7), auOf(p) && !p.fl && !fo && !p.npc && !p._disg ? 7 : 0, winged && !RV ? 4 : 0);
  if (fxA) drawWalkAuraBack(p, px0, py0, X, Y, t, fxA);
  if (px0 < -80 || py0 < -140 || px0 > VW + 80 || py0 > VH + 140) return;
  const ang = (p.f / 8) * Math.PI * 2 - Math.PI, cx = Math.cos(ang), cy = Math.sin(ang);
  // facing from the 8-way index with hysteresis: on a diagonal keep the current facing if it is one of
  // the two neighbours, so a wobbling joystick does not flip the view (head turning) every frame
  const CARD = { 0: 'left', 2: 'up', 4: 'right', 6: 'down' }, DIAG = { 1: ['left', 'up'], 3: ['up', 'right'], 5: ['right', 'down'], 7: ['down', 'left'] };
  const f8 = ((p.f | 0) % 8 + 8) % 8;
  let dir = CARD[f8] || (DIAG[f8].includes(p.view) ? p.view : DIAG[f8].find(d => d === 'up' || d === 'down'));
  if (CARD[f8] && p.view && p.view !== dir && performance.now() - (p.viewT || 0) < 120) dir = p.view;   // tiny debounce
  if (dir !== p.view) { p.view = dir; p.viewT = performance.now(); }
  if (sitting || lying) dir = (pose === 'seat' && seatFace(p)) || 'down';
  if (fo?.back) dir = 'up';
  const moving = !sitting && !lying && (p.id === myId ? meMoving : Math.hypot(p.x - p.rx, p.y - p.ry) > .02);
  p.walk = (p.walk || 0) + (moving ? (p.id === myId && running ? .34 : .2) * FDT * 60 : 0);
  const glide = winged && !p.fl && !p.veh && !pose; p._wl = glide ? (p._wl || 0) + ((moving ? 1 : 0) - (p._wl || 0)) * Math.min(1, FDT * 7) : 0;   // 🕊️ wings: the walk turns into a glide just over the ground (public/wings.js)
  if (p._w0 === 0 && winged) wingOpen(p, t); p._w0 = winged ? 1 : 0;
  const frame = moving && p._wl < .5 ? Math.floor(p.walk / 1.4) % 4 : digStep(p), bob = 0;   // the step frames already move; an extra bounce made the sprite shake
  const view = dir === 'down' ? 'front' : dir === 'up' ? 'back' : 'side'; p._tp = null;
  const k = TS * 1.55 / CH_REF * (p.small || 1), H = CH_REF * k;
  let px = px0, py = py0;
  const bed = lying && bedUnder(p), floor = pose === 'rest' || pose === 'beg' || pose === 'jail';
  if (pose === 'seat' && !fo) { py -= TS * (view === 'back' ? .3 : view === 'side' ? .26 : .42); if (view === 'side') px += TS * (dir === 'left' ? .14 : -.14); }   // on a bench: sit up on the seat, not on the ground in front of it
  const rvW = RV ? RV.kind !== 'moto' ? (view === 'side' ? 1.2 : .75) : view === 'side' ? .8 : .4 : 0;   // the ride's shadow, half its width
  if (p.fl && !fo) softShadow(px0, py0 + TS * .84, TS * (rvW || .36), TS * (RV ? .2 : .13), .4);   // 🕊️ admin flying: the shadow stays on the ground
  if (!fo?.high && !fo?.swim && !p.fl && !bed && pose !== 'seat') { const rx = TS * (lying ? .55 : rvW || .32); sunShadow(px, py, TS * 1.5, rx); if (p.id === myId && !RV && !lying) meShadow(px, py); softShadow(px, py, rx * 1.3, TS * .17, .4); softShadow(px, py, rx * .7, TS * .08, .35); }   // soft shadow + a darker core right under the feet
  // A short heel mark behind each stride. Running leaves a longer trail.
  if (moving && p.id === myId && !p.fl && !glide && !fo && !RV && !pose && !ECO && !FX_LOW && !townMotion.matches && drawArea?.id === 'town') {
    const phase = p.walk / 2.8, side = Math.floor(phase) % 2 ? 1 : -1;
    const reach = (running ? .56 : .34) * TS, offset = side * TS * .12;
    ctx.save();
    ctx.globalAlpha *= .38 * (1 - phase % 1);
    ctx.fillStyle = wd?.ev?.id === 'rain' ? '#dbf6ff' : '#775235';
    ctx.beginPath();
    ctx.ellipse(px - cx * reach - cy * offset, py - cy * reach + cx * offset, TS * .11, TS * .055, ang, 0, 7);
    ctx.fill();
    ctx.restore();
  }
  if (fxM) drawMayorFx(px, py, H, performance.now(), RV ? (view === 'side' ? 1.25 : .8) : 0, false, fxM);   // 🏛️ the elected mayor: gold ring + gold flames
  const fk = fo && fo.s.k, fcol = fo && (fo.car || RIDE_COL[(+String(p.fn).split(':')[1] || 0) % RIDE_COL.length]);
  if (fo && (fk === 'ferris' || fk === 'coaster' || fk === 'bumper' || fk === 'carousel')) drawSeatProp(fk, px, py + (fk === 'carousel' ? 0 : TS * .1), fk === 'coaster' ? '#ffd45e' : fcol, fo);
  if (RV) {
    const top0 = py - (RV.mount && SEAT_IN[p.veh] ? TS * .19 + (SEAT_IN[p.veh][view] || SEAT_IN[p.veh].side)[1] * vehH(p.veh, view) + H * .97 : RV.kind !== 'moto' ? vehH(p.veh, view) + TS * (RV.kind === 'heli' ? 1.35 : .15) : H * .97 + TS * (p.veh === 'escoot' ? .12 : p.veh === 'sleigh' ? .55 : .32));
    VEH_HUE = p.vc || 0; drawRide(p, RV, px, py, k, view, dir); VEH_HUE = 0; nameAndBubble(p, px, top0, p.id === myId, t);
    (PAX.get(p.id) || []).forEach((o, i) => nameAndBubble(o, px + (i - .5) * TS * .2, top0 - TS * (.62 + i * .5), o.id === myId, t));   // the passengers' names (and chat) over the driver's
    return;
  }
  if (glide) py -= TS * p._wl * (.2 + Math.sin(t / 300) * .04);
  const gold = auraOf(p), aura = fxO && gold !== undefined, now0 = performance.now(), mask = fxO && p.of === MASK_OF;
  if (aura) drawAura(px, py, H, now0, false, gold, fxO); if (mask) maskFx(p, px, py - bob, H, now0, false, view, dir === 'left', frame, moving, X, Y, fxO);
  const faR = !lying && !sitting && !fo ? faPre(p, px, py, H) : (p.armsUp = p.fUp = false, p._tip = null); if (!lying && !sitting && !fo) digPre(p, px, py, H, dir);   // ⛏️ dig swing: arms up, hoe behind when facing up   // 🎣 rod behind the body when facing up
  const work = (p.bl || wd?.ev?.id === 'rain') && !!tgPose(p, dir);   // both hands on the hoe or the can: the balloon waits, the umbrella leans on the shoulder
  const umb = !lying && !fo && wd?.ev?.id === 'rain' && (p.id === myId ? (me?.inv?.umbrella || 0) > 0 : p.um) && !roomOf(p.x, p.y), topY = py - H * .97 - bob + (sitting ? H * .19 : 0);
  const hold = umb || p.bl && !work && !lying && !fo?.swim ? hhHold(p, umb, !!p.bl && !work && !fo?.swim, view, dir === 'left', sitting || !!fo, now0, umb && work) : null;   // ☂️🎈 which hand holds what (handheld.js)
  const wings = winged && wingAt(p, px, py, H, view, dir, moving, t); if (wings) { wingGlow(p, wings, t); if (view !== 'back') drawWings(p, wings, t); }   // behind the body, over it when it faces away
  if (hold) { if (umb) umbUnder(p, hold, px, topY, H, now0); if (hold.bl) drawBalloon(p.bl, px, topY + (umb ? -TS * .3 : 0), H, p.id, now0, p.crowd || NAME_MODE === 'none' ? 0 : TS * (p.title && NAME_MODE === 'all' ? .9 : .55), hold, umb ? TS * .3 : 0); }   // behind the body, so the fist closes over the string and the shaft
  ctx.save(); rideTilt(fo, px, py);
  if (pose === 'gym' && p.gk) drawGym(p, p.gk, px, py, k, H, now0);
  else if (bed) drawInBed(p, bed.x * TS + X, (bed.y + BED_DY) * TS + Y, k, now0);
  else if (lying) { ctx.translate(px, py - TS * .25); ctx.rotate(-Math.PI / 2); drawCharTo(ctx, p, H * .45, TS * .25, k, 'front', 0, false, false, true); }
  else if (fo?.swim) { ctx.beginPath(); ctx.rect(px - TS, py - H * 1.2, TS * 2, H * .78); ctx.clip(); drawCharTo(ctx, p, px, py + Math.sin(t / 380 + p.id) * TS * .05, k, 'front', 0); }   // swimming: only head and shoulders above the water
  else if (sitting) { const br = 1 + Math.sin(now0 / 800 + ((+p.id || 0) % 97)) * .012; ctx.translate(px, py); ctx.scale(2 - br, br); ctx.translate(-px, -py); p.shut = pose === 'rest'; drawCharTo(ctx, p, px, py, k, view, 0, dir === 'left', fo ? true : floor ? 'floor' : 'bench'); p.shut = false; }   // seated: whole body, legs folded (facing the way the bench does)
  else { if (!RV && tgXf(p, px, py)); /* ⛏️ lean + squash from the feet, tool and body alike */ else if (!moving) { const br = 1 + Math.sin(now0 / 650 + ((+p.id || 0) % 97)) * .012; ctx.translate(px, py); ctx.scale(2 - br, br); ctx.translate(-px, -py); } const ppe = drawPPE(p, px, py, H, view, frame, dir === 'left', t) || hhChar(p, hold, px, py - bob, k, view, frame, dir === 'left') && 0;
    if (p.id === myId && ME_LIFT > 0 && !RV && !ppe) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ME_LIFT; hhChar(p, hold, px, py - bob, k, view, frame, dir === 'left'); }   // 👤 a little brighter (restored below)
  }   // standing still: a soft breath
  ctx.restore();
  if (wings) { if (view === 'back') drawWings(p, wings, t); wingDust(p, wings, moving, X, Y, t, fxW); }
  if (fo?.swim) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, py - H * .42, TS * .45 + Math.sin(t / 300) * 2, TS * .13, 0, 0, 7); ctx.stroke(); swimFx(p.id, fo.x, fo.y - .42 * H / TS, t); }
  if (fo) drawSeatFront(fk, px, py + (fk === 'carousel' ? 0 : TS * .1), fk === 'coaster' ? '#ffd45e' : fcol, fo);
  if (aura) drawAura(px, py, H, now0, true, gold, fxO); if (mask) maskFx(p, px, py - bob, H, now0, true, view, dir === 'left', frame, moving, X, Y, fxO);
  if (p.of === 'winter' && fxO & 2 && !fo) winterSnow(px, py, H, now0, +p.id || 0);   // ❄️ knit winter outfit: snow falls around the wearer
  if (fxM & 2) drawMayorFx(px, py, H, now0, 0, true, fxM);   // 🏛️ the front flames over the body
  if ((p.of === 'alien' || p.of === 'alien2') && fxO & 2 && !sitting && !fo && view !== 'back') eyeBeams(px, py - bob, H, now0 + (+p.id || 0) * 977, view === 'side' ? (dir === 'left' ? -1 : 1) : 0, p.of === 'alien' ? 112 : 282);
  if (!lying && !sitting && !fo) { drawFTool(p, px, py, H, dir); drawHeld(p, px, py, H, dir, view); faPost(p, faR, px, py, H); }
  if (umb) umbTop(p, hold, px, topY, H, now0);
  const mine = p.id === myId, top = lying ? py0 - TS * .9 : py - H * .97 - bob + (sitting ? H * .19 : 0);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (pose === 'beg') { ctx.font = `${Math.round(TS * .45)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText('🥣', px, py0 - TS * .05); }
  // little emote sprites from the sheet: dizzy when sick or knocked out, a light bulb over your head when you crave something
  const emote = pose === 'hosp' || pose === 'veg' || (p.dz || []).length ? '💫' : mine && me?.craving ? '💡' : pose === 'seat' ? '❤️' : null;
  if (emote) { ctx.font = `${Math.round(TS * .38)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(emote, px + TS * .42, top + TS * .05 + Math.sin(t / 300) * 3); }
  const badge = pose === 'jail' ? '⛓️' : pose === 'study' ? '📖' : pose === 'gym' ? '💪' : p.sg > Date.now() + clockOff ? '🎤' : dkLv(p) === 2 ? '🥴' : p.sad ? '😞' : '';
  if (badge) { ctx.font = `${Math.round(TS * .42)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(badge, px - TS * .42, top + Math.sin(t / 300) * 3); }
  if (pose === 'rest') drawZzz(px + TS * .3, top + TS * .2, now0, (+p.id || 0) % 7); else if (bed) drawZzz(px - TS * .45, py0 - TS * .8, now0, (+p.id || 0) % 7);
  if (fxA) drawWalkAuraFront(p, px, py0, t, fxA);
  nameAndBubble(p, px, (umb ? top - TS * .42 : top) - ((p.hh && p.hd || p.fUp) && !lying && !sitting && !fo ? TS * 1.1 : 0), mine, t);   // (🙌 above what's carried on the head)
}
