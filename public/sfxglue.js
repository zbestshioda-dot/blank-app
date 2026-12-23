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
  if (dm < 0) { const sp = document.createElement('span'); sp.className = 'mfloat'; sp.style.color = '#ff8a7a'; sp.textContent = '−' + money(-dm); $('#card').appendChild(sp); setTimeout(() => sp.remove(), 1600); }
  if (dm > 0) { FX.play('coin', dm >= 1000); gain('lc', '🪙', tr('ได้เงิน'), dm, ' LC'); if (dm >= 300) FX.burst(x, y, '#ffd34d', Math.min(24, 6 + Math.floor(dm / 200))); FX.sparkle(x, y - .5, '#fff1a8', dm >= 1000 ? 14 : dm >= 200 ? 8 : 4); if (dm >= 3000) flashScreen('255,226,140', .22); }
  else if (dm < 0) { FX.play('spend'); FX.float(x + .4, y, '−' + money(-dm), '#ff8a7a', .34); }
  if (a.career === b.career && b.lv === a.lv && (b.xp?.[b.career] || 0) > (a.xp?.[a.career] || 0)) FX.play('progress');
  const dg = b.gemInf ? 0 : (b.gems || 0) - (a.gems || 0), buy = dm < 0 || dg < 0; if (dg > 0) gain('gem', '💎', tr('ได้เพชร'), dg);   // 🎁 what you got goes to the lines on the left (gainfeed.js)
  let got = 0;
  if (a.inv !== b.inv) {
    const L = Object.entries(b.inv).map(([k, q]) => [k, q - (a.inv[k] || 0)]).filter(([k, d]) => d > 0 && G.items[k]); got = L.length;
    if (!buy && got > 5) gain('i_many', '🎁', tr('ได้ของใหม่ในกระเป๋า'), got, 'x');   // a whole kit at once (a newcomer's starter tools: ~20 lines) = one line
    else if (!buy) for (const [k, d] of L) gain('i_' + k, itemIco(k, 22, 22), tr('ได้รับ') + ' ' + tr(G.items[k].name), d, 'x', itemGrade(k));
  }   // bought: the shop's own notice says it
  if (got) { FX.play('pop'); FX.burst(x, y, '#ffffff', 6); FX.sparkle(x, y - .4, '#ffffff', 5); }
  if (b.career === a.career && b.lv > a.lv) { FX.play('levelup'); FX.ring(x, y, '#ffd34d', 900, 1.6); FX.float(x, y - .6, `LEVEL UP! Lv.${b.lv}`, '#ffd34d', .55); kBanner('LEVEL UP!', `Lv.${b.lv}`, 'gold'); FX.burst(x, y, '#ffd34d', 20); FX.column(x, y); FX.sparkle(x, y - .6, '#ffffff', 18, 1.4); flashScreen('255,235,170', .3); }
  if (a.energy < (b.eCap || 100) - .5 && b.energy >= (b.eCap || 100)) toast('พลังงานเต็มแล้ว!', '⚡');
  if (b.energy - a.energy >= 8) gain('en', '⚡', tr('พลังงาน'), Math.round(b.energy - a.energy));
  if (b.health - a.health >= 8) { gain('hp', '❤️', tr('สุขภาพ'), Math.round(b.health - a.health)); FX.ring(x, y, '#8fe3a6', 700, 1); }
  if (!a.cast && b.cast) { bobber = findWater(s.x, s.y, FA_DIRS[s.view]) || findWater(s.x, s.y); castT = performance.now(); FX.play('cast'); if (bobber) setTimeout(() => { FX.play('plop'); FX.ring(bobber.x, bobber.y, '#fff', 800, 1); }, 300); }
  if (!b.cast) { bobber = null; FG = null; reelHold = false; if (a.cast) holdAfterTp = false; }
  if (!a.down && b.down) { FX.play('fail'); closePanel(); }
  if (a.down && !b.down) FX.play('heal');
}
const ICON_SFX = { '🍳': 'sizzle', '🍛': 'munch', '🍜': 'munch', '🍲': 'munch', '🥗': 'munch', '😴': 'sleep', '😌': 'sleep', '🏥': 'heal', '💉': 'heal', '💓': 'heal', '🎓': 'levelup', '🌱': 'pop', '📦': 'pop', '🔔': 'ding', '🛵': 'notice', '🎁': 'chime', '🎉': 'chime', '🏡': 'chime', '💍': 'chime', '💞': 'bond', '🙏': 'pray', '🔑': 'ding', '📖': 'ding', '🪪': 'ding', '🔎': 'notice', '🩺': 'heal' };
function toastSfx(m) { if (!m.ok) return FX.play(m.icon === '⏳' || /^รออีก/.test(m.msg) ? 'cooldown' : 'fail'); if (m.sfx === 'drink' || m.sfx === 'munch') return FX.play(m.sfx); if (m.icon === '🌳' && m.msg?.startsWith('ปลดล็อกพื้นที่สวน')) return FX.play('secret'); if (ICON_SFX[m.icon]) FX.play(ICON_SFX[m.icon]); }
// the float lands 2-3 tiles out, in the direction with the most open water
let castT = 0;
function findWater(x, y, dirs) {   // dirs: only these ways (the way I face), else all 8
  let best = null, bn = 0;
  for (const [dx, dy] of dirs || [[0, 1], [0, -1], [1, 0], [-1, 0], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]) {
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
    if (!s._tip) continue;                                   // (rod drawn with their body: fishart.js)
    const ddx = b.x - s.rx, ddy = b.y - s.ry, fight = s.fc === 3, tx = s._tip.x, ty = s._tip.y;
    const fl = Math.min(1, (performance.now() - (s.fcT || 0)) / 300);
    let ex = (s.rx + ddx * fl) * TS + X, ey = (s.ry + ddy * fl) * TS + Y - Math.sin(fl * Math.PI) * TS * 1.2 + Math.sin(t / 420 + s.id) * 1.5;
    if (s.fc === 2) { ex += Math.sin(t / 35) * 3; ey += TS * .1; }
    if (fight) { ex += Math.sin(t / 160) * TS * .35; ey += Math.cos(t / 210) * TS * .2; if (Math.random() < .06) FX.ring((ex - X) / TS, (ey - Y) / TS, '#fff', 360, .5); }
    ctx.strokeStyle = fight ? '#ffd34d' : '#dfe4e8'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(tx + .5, ty + .5);
    ctx.quadraticCurveTo((tx + ex) / 2, Math.max(ty, ey) + (fight ? 0 : TS * .4), ex, ey); ctx.stroke();
    if (!fight && faPiece(s.fc === 2 ? 'fsplash' : 'float', ex, ey, s.fc === 2 ? 7 : 6.5, s.fc === 2 ? 7 : 8, TS * FA_PX * 1.3)) continue;
    if (!fight) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey - TS * .04, TS * .07, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#e8402f'; ctx.beginPath(); ctx.arc(ex, ey - TS * .04, TS * .07, 0, Math.PI); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(ex, ey, TS * .22, TS * .08, 0, 0, 7); ctx.fill(); }
  }
}
function drawBobber(X, Y, t) {
  if (!bobber || !me?.cast) return;
  const s = P.get(myId); if (!s) return;
  const c = me.cast, now0 = performance.now(), fl = Math.min(1, (now0 - castT) / 300);   // ~0.3 s flight
  const tens = FG ? FG.ten : c.state === 'bite' ? .5 : .1;
  if (!s._tip) return;                                      // the rod is drawn with the body (fishart.js), which leaves where its tip is
  const tx = s._tip.x, ty = s._tip.y;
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
  const col = tens > .8 ? ((now0 / 90 | 0) % 2 ? '#ff4a3a' : '#ffd0c8') : tens > .55 ? '#ffd34d' : '#dfe4e8';
  if (c.state === 'bite' && !FG) { ex += Math.sin(now0 / 25) * 1.5; }   // the line trembles on a bite
  const sag = FG ? TS * Math.max(0, .5 - tens) * 1.4 : fl < 1 ? 0 : TS * .45;
  ctx.strokeStyle = col; ctx.lineWidth = tens > .55 ? 1.5 : 1; ex = Math.round(ex); ey = Math.round(ey);
  ctx.beginPath(); ctx.moveTo(tx + .5, ty + .5); ctx.quadraticCurveTo((tx + ex) / 2, (ty + ey) / 2 + sag, ex, ey); ctx.stroke();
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
  // the float: bobbing, a ripple now and then; on a bite it goes under with a splash
  const fs = TS * FA_PX * 1.3;
  if (fl >= 1 && !sub) { const u = ((now0 - castT) % 1500) / 1500; faPiece('ripple', ex, ey + fs * 2, 9, 5, fs * (.8 + u * .7), (1 - u) * .8); }
  if (sub && now0 - fishBiteT < 450) faPiece('splash', ex, ey, 8, 10, fs * (1 + (now0 - fishBiteT) / 900));
  if (faPiece(sub ? 'fsplash' : 'float', ex, ey, sub ? 7 : 6.5, sub ? 7 : 8, fs)) return;
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ex, ey, TS * .1, 0, sub ? Math.PI : 7, sub); ctx.fill();
  ctx.fillStyle = '#e0453a'; ctx.beginPath(); ctx.arc(ex, ey, TS * .1, Math.PI, 0); if (!sub) ctx.fill();
}

