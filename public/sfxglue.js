'use strict';
// 🔊 sound & effects glue (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ sound & effects glue
let stepAcc = 0, bobber = null;
function paintMute() { }
// a quick soft flash over the whole screen for big moments (level up, big money)
function flashScreen(rgb, a0) { const d = document.createElement('div'); d.style.cssText = `position:fixed;inset:0;z-index:40;pointer-events:none;background:radial-gradient(circle at 50% 55%,rgba(${rgb},${a0}),rgba(${rgb},0) 70%);opacity:1;transition:opacity .7s ease-out`; document.body.appendChild(d); requestAnimationFrame(() => requestAnimationFrame(() => d.style.opacity = '0')); setTimeout(() => d.remove(), 800); }
function onMeDiff(a, b) {
  if (a.down?.t !== b.down?.t || a.down?.kind !== b.down?.kind) queueDream99(b.down);
  const s = P.get(myId); if (!s) return;
  const x = s.x, y = s.y;
  const dm = b.monInf && b.money > a.money ? 0 : b.money - a.money;
  if (a.energy >= 10 && b.energy < 10 && !b.down) toast('พลังงานใกล้หมดแล้ว! ไปเล่นเครื่องเล่นที่ 🎡 สวนสนุก หรือกลับไปนอนที่ 🛏️ เตียงในบ้าน (นั่งพักฟื้นได้ช้าๆ ถึงครึ่งหลอด)', '😴', false);   // the admin's unlimited wallet refilling is not income
  if (dm) { const sp = document.createElement('span'); sp.className = 'mfloat'; sp.style.color = dm > 0 ? '#ffd34d' : '#ff8a7a'; sp.textContent = (dm > 0 ? '+' : '−') + money(Math.abs(dm)); $('#card').appendChild(sp); setTimeout(() => sp.remove(), 1600); }
  if (dm > 0) { FX.play('coin', dm >= 1000); FX.float(x, y, '+' + money(dm), '#ffd34d', dm >= 1000 ? .55 : .42); if (dm >= 300) FX.burst(x, y, '#ffd34d', Math.min(24, 6 + Math.floor(dm / 200))); FX.sparkle(x, y - .5, '#fff1a8', dm >= 1000 ? 14 : dm >= 200 ? 8 : 4); if (dm >= 3000) flashScreen('255,226,140', .22); }
  else if (dm < 0) { FX.play('spend'); FX.float(x + .4, y, '−' + money(-dm), '#ff8a7a', .34); }
  const gained = [];
  for (const [k, q] of Object.entries(b.inv)) { const d = q - (a.inv[k] || 0); if (d > 0) gained.push(`+${d}${G.items[k].icon}`); }
  if (gained.length) { FX.play('pop'); FX.float(x - .3, y - .4, gained.join(' '), '#ffffff', .5); FX.burst(x, y, '#ffffff', 6); FX.sparkle(x, y - .4, '#ffffff', 5); }
  if (b.career === a.career && b.lv > a.lv) { FX.play('levelup'); FX.ring(x, y, '#ffd34d', 900, 1.6); FX.float(x, y - .6, `LEVEL UP! Lv.${b.lv}`, '#ffd34d', .55); kBanner('LEVEL UP!', `Lv.${b.lv}`, 'gold'); FX.burst(x, y, '#ffd34d', 20); FX.column(x, y); FX.sparkle(x, y - .6, '#ffffff', 18, 1.4); flashScreen('255,235,170', .3); }
  if (a.energy < (b.eCap || 100) - .5 && b.energy >= (b.eCap || 100)) toast('พลังงานเต็มแล้ว!', '⚡');
  if (b.energy - a.energy >= 8) FX.float(x + .5, y + .2, `+${Math.round(b.energy - a.energy)}⚡`, '#f2c94c', .34);
  if (b.health - a.health >= 8) { FX.float(x - .5, y + .2, `+${Math.round(b.health - a.health)}❤️`, '#ff8a8a', .34); FX.ring(x, y, '#8fe3a6', 700, 1); }
  if (!a.cast && b.cast) { bobber = findWater(s.x, s.y); castT = performance.now(); FX.play('cast'); if (bobber) setTimeout(() => { FX.play('plop'); FX.ring(bobber.x, bobber.y, '#fff', 800, 1); }, 380); }
  if (!b.cast) { bobber = null; FG = null; reelHold = false; if (a.cast) holdAfterTp = false; }
  if (!a.down && b.down) { FX.play('fail'); closePanel(); }
  if (a.down && !b.down) FX.play('heal');
}
const ICON_SFX = { '🍳': 'sizzle', '🍛': 'munch', '🍜': 'munch', '🍲': 'munch', '🥗': 'munch', '😴': 'sleep', '😌': 'sleep', '🏥': 'heal', '💉': 'heal', '💓': 'heal', '🎓': 'levelup', '🌱': 'pop', '📦': 'pop', '🔔': 'ding', '🛵': 'notice', '🎁': 'chime', '🎉': 'chime', '🏡': 'chime', '💍': 'chime', '💞': 'chime', '🙏': 'pray', '🔑': 'ding', '📖': 'ding', '🪪': 'ding', '🔎': 'notice', '🩺': 'heal' };
function toastSfx(m) { if (!m.ok) return FX.play('fail'); if (m.sfx === 'drink' || m.sfx === 'munch') return FX.play(m.sfx); if (ICON_SFX[m.icon]) FX.play(ICON_SFX[m.icon]); }
// the float lands 2-3 tiles out, in the direction with the most open water
let castT = 0;
function findWater(x, y) {
  let best = null, bn = 0;
  for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) {
    let n = 0, far = null;
    for (let d = 1; d <= 4; d++) { const tx = Math.floor(x + dx * d), ty = Math.floor(y + dy * d); if (tileAt(tx, ty) === 'w') { n++; if (d <= 3.2) far = { x: x + dx * Math.min(d, 2.8), y: y + dy * Math.min(d, 2.8) }; } else if (n) break; }
    if (far && n > bn) { bn = n; best = far; }
  }
  return best;
}
// other players fishing: their rod, the line and the float (it dips on a bite, the line goes taut in a fight)
function drawOtherCasts(X, Y, t) {
  const here = areaOf(P.get(myId)?.x || 0, P.get(myId)?.y || 0)?.id;
  for (const s of P.values()) {
    if (s.id === myId || !s.fc || !s.fcB || areaOf(s.x, s.y)?.id !== here) continue;
    const b = s.fcB, px = s.rx * TS + X, py = s.ry * TS + Y + TS * .32;
    if (px < -TS * 4 || px > VW + TS * 4 || py < -TS * 4 || py > VH + TS * 4) continue;
    const ddx = b.x - s.rx, ddy = b.y - s.ry, dl = Math.hypot(ddx, ddy) || 1, ux = ddx / dl, uy = ddy / dl, side = ux >= -.05 ? 1 : -1;
    const hx = px + side * TS * .18, hy = py - TS * .78, fight = s.fc === 3, bend = TS * (fight ? .4 : s.fc === 2 ? .25 : .08);
    const tx0 = hx + ux * TS * .75 + side * TS * .45, ty0 = hy + uy * TS * .45 - TS * .85, tx = tx0 + ux * bend * .5, ty = ty0 + bend;
    const cx0 = (hx + tx0) / 2 - side * bend * .15, cy0 = (hy + ty0) / 2 - bend * .25;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#4a2e16'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(cx0, cy0, tx, ty); ctx.stroke();
    ctx.strokeStyle = '#c9a26a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(cx0, cy0, tx, ty); ctx.stroke();
    const fl = Math.min(1, (performance.now() - (s.fcT || 0)) / 380);
    let ex = (s.rx + ddx * fl) * TS + X, ey = (s.ry + ddy * fl) * TS + Y - Math.sin(fl * Math.PI) * TS * 1.2 + Math.sin(t / 420 + s.id) * 1.5;
    if (s.fc === 2) { ex += Math.sin(t / 35) * 3; ey += TS * .1; }
    if (fight) { ex += Math.sin(t / 160) * TS * .35; ey += Math.cos(t / 210) * TS * .2; if (Math.random() < .06) FX.ring((ex - X) / TS, (ey - Y) / TS, '#fff', 360, .5); }
    ctx.strokeStyle = fight ? '#ffd34d' : 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo((tx + ex) / 2, Math.max(ty, ey) + (fight ? 0 : TS * .4), ex, ey); ctx.stroke();
    if (!fight) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey - TS * .04, TS * .07, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#e8402f'; ctx.beginPath(); ctx.arc(ex, ey - TS * .04, TS * .07, 0, Math.PI); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(ex, ey, TS * .22, TS * .08, 0, 0, 7); ctx.fill(); }
  }
}
function drawBobber(X, Y, t) {
  if (!bobber || !me?.cast) return;
  const s = P.get(myId); if (!s) return;
  const c = me.cast, now0 = performance.now(), fl = Math.min(1, (now0 - castT) / 380);
  const px = s.rx * TS + X, py = s.ry * TS + Y + TS * .32, hx = px + (bobber.x > s.rx ? 1 : -1) * TS * .18, hy = py - TS * .78;
  const tens = FG ? FG.ten : c.state === 'bite' ? .5 : .1;
  // the rod: from the hands up toward the water, bending more the harder the fish pulls
  const ddx = bobber.x - s.rx, ddy = bobber.y - s.ry, dl = Math.hypot(ddx, ddy) || 1, ux = ddx / dl, uy = ddy / dl, side = ux >= -.05 ? 1 : -1;
  const bend = TS * (.06 + tens * .5);
  const tx0 = hx + ux * TS * .75 + side * TS * .45, ty0 = hy + uy * TS * .45 - TS * .85;   // held up and out over the water
  const tx = tx0 + ux * bend * .5, ty = ty0 + bend;                                        // the tip dips toward the fish
  const cx0 = (hx + tx0) / 2 - side * bend * .15, cy0 = (hy + ty0) / 2 - bend * .25;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#4a2e16'; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(cx0, cy0, tx, ty); ctx.stroke();
  ctx.strokeStyle = '#c9a26a'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo(cx0, cy0, tx, ty); ctx.stroke();
  // where the line ends: the float, or the fish once it is hooked
  let ex, ey, sub = false;
  if (FG) { const f = fishAt(); ex = f.x * TS + X; ey = f.y * TS + Y; }
  else {
    ex = (s.rx + (bobber.x - s.rx) * fl) * TS + X; ey = (s.ry + (bobber.y - s.ry) * fl) * TS + Y - Math.sin(fl * Math.PI) * TS * 1.2;
    if (fl >= 1) {
      ey += Math.sin(t / 420) * 1.5;
      if (c.state === 'wait') {                              // nibbles: the float dips a little now and then (don't strike yet!)
        if (now0 > nibble.at) { nibble = { at: now0 + 1400 + Math.random() * 2600, t: now0 }; if (Math.random() < .7) FX.ring(bobber.x, bobber.y, '#fff', 380, .35); }
        const u = (now0 - nibble.t) / 260; if (u < 1) ey += Math.sin(u * Math.PI) * TS * .09;
      } else if (c.state === 'bite') { sub = true; ex += Math.sin(t / 35) * 3; ey += TS * .1; if (Math.random() < .2) FX.ring(bobber.x, bobber.y, '#fff', 300, .5); }
    }
  }
  // the line: sags when slack, straight and red-hot when it is about to snap
  const col = tens > .8 ? ((now0 / 90 | 0) % 2 ? '#ff4a3a' : '#ffd0c8') : tens > .55 ? '#ffd34d' : 'rgba(255,255,255,.85)';
  const sag = FG ? TS * Math.max(0, .5 - tens) * 1.4 : fl < 1 ? 0 : TS * .45;
  ctx.strokeStyle = col; ctx.lineWidth = tens > .55 ? 1.8 : 1.3;
  ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo((tx + ex) / 2, (ty + ey) / 2 + sag, ex, ey); ctx.stroke();
  if (FG) {                                                  // the fish: a dark shape under the water, splashing on its runs; at the bank it leaps
    const f = fishAt(), big = TS * (.22 + FG.pow * .3), leap = FG.mode === 'land' && now0 >= FG.surf && now0 <= FG.surfEnd;
    ctx.save(); ctx.translate(ex, ey);
    if (leap) {
      const u = (now0 - FG.surf) / FG.land, hgt = Math.sin(u * Math.PI) * TS * .55;
      ctx.translate(0, -hgt); ctx.rotate(Math.sin(u * Math.PI * 2) * .6);
      ctx.fillStyle = '#c7d4dc'; ctx.beginPath(); ctx.ellipse(0, 0, big, big * .42, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-big * .9, 0); ctx.lineTo(-big * 1.45, -big * .4); ctx.lineTo(-big * 1.45, big * .4); ctx.fill();
      ctx.fillStyle = '#26323a'; ctx.beginPath(); ctx.arc(big * .55, -big * .08, big * .09, 0, 7); ctx.fill();
    } else {
      ctx.globalAlpha = .38 + .25 * (1 - FG.dist); ctx.fillStyle = '#10232e';
      ctx.rotate(Math.sin(t / 160) * .3); ctx.beginPath(); ctx.ellipse(0, 0, big, big * .42, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-big * .9, 0); ctx.lineTo(-big * 1.4, -big * .35); ctx.lineTo(-big * 1.4, big * .35); ctx.fill();
    }
    ctx.restore();
    if (FG.run && Math.random() < .25) FX.ring(f.x, f.y, '#fff', 300, .3 + FG.str0 * .4);
    return;
  }
  // the float
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, TS * .1, 0, sub ? Math.PI : 7, sub); ctx.fill();
  ctx.fillStyle = '#e0453a'; ctx.beginPath(); ctx.arc(ex, ey, TS * .1, Math.PI, 0); if (!sub) ctx.fill();
  if (sub) { ctx.font = `800 ${Math.round(TS * .45)}px sans-serif`; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd34d'; ctx.fillText('!', ex, ey - TS * .5); }
}

