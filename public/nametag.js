// 🏷️ NPC name tags standing close together would pile up: nudge NPC tags upward until they clear every other tag (players' tags never move)
function tagSpread(q) {
  if (q.length < 2) return;
  const fs = Math.max(10, Math.round(TS * .27)); ctx.font = `600 ${fs}px Kodchasan, 'Noto Sans Thai', sans-serif`;
  const box = a => { const p = a[0], cy = a[2] - TS * .22;
    if (isNpc(p) && !p.red && !p.bad) { const c = npcPlate(p.name || ''), b = cy + fs * .775 + 2; return { x0: a[1] - c.w / 2, x1: a[1] + c.w / 2, y0: b - c.h, y1: b }; }
    const w = textW(p.name || '') + fs * 2.6; return { x0: a[1] - w / 2, x1: a[1] + w / 2, y0: cy - fs * .8, y1: cy + fs * .8 }; };
  const isNpc = isNpcTag;
  const placed = q.filter(([a]) => !isNpc(a[0])).map(([a]) => box(a));
  for (const [a] of q.filter(([a]) => isNpc(a[0])).sort((u, v) => v[0][2] - u[0][2])) {
    let b = box(a);
    for (let n = 0; n < 6; n++) {
      const hit = placed.find(o => b.x0 < o.x1 && o.x0 < b.x1 && b.y0 < o.y1 && o.y0 < b.y1); if (!hit) break;
      const d = b.y1 - hit.y0 + 2; a[2] -= d; b = box(a);
    }
    placed.push(b);
  }
}
// 🏷️ NPC name plate (user ref 17 Dec): gold name + <job> in cream, on a soft dark box
const isNpcTag = p => !!(p.npc || p.staff || p.wk || p.keeper) && !p.crowd;
const npcPlCache = new Map();
function npcPlate(label) {
  const k = label + '|' + TS + '|' + DPR; let c = npcPlCache.get(k); if (c) return c;
  const full = window.tr ? window.tr(label) : label, m = full.match(/^(.+?)\s*[（(](.+)[)）]$/), nm = m ? m[1] : full, role = m ? `<${m[2]}>` : '';
  const fs = Math.max(11, Math.round(TS * .31)), rs = Math.max(9, Math.round(TS * .22)), F1 = `800 ${fs}px 'Kodchasan','Noto Sans Thai',sans-serif`, F2 = `700 ${rs}px 'Kodchasan','Noto Sans Thai',sans-serif`;
  const g0 = document.createElement('canvas').getContext('2d'); g0.font = F1; const w1 = g0.measureText(nm).width; g0.font = F2; const w2 = role ? g0.measureText(role).width : 0;
  const w = Math.max(w1, w2) + fs * .9, h = fs * 1.25 + (role ? rs * 1.25 : 0) + fs * .2;
  c = document.createElement('canvas'); c.width = Math.ceil(w * DPR); c.height = Math.ceil(h * DPR); c.w = w; c.h = h;
  const g = c.getContext('2d'); g.scale(DPR, DPR); g.fillStyle = 'rgba(20,16,12,.5)'; g.beginPath(); g.roundRect(0, 0, w, h, 3); g.fill();
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const y1 = fs * .1 + fs * .65; g.font = F1; g.lineWidth = Math.max(2.5, fs * .2); g.strokeStyle = '#2a1608'; g.strokeText(nm, w / 2, y1); g.fillStyle = '#f7d36a'; g.fillText(nm, w / 2, y1);
  if (role) { const y2 = y1 + fs * .6 + rs * .68; g.font = F2; g.lineWidth = Math.max(2, rs * .18); g.strokeStyle = '#1c120a'; g.strokeText(role, w / 2, y2); g.fillStyle = '#f3ead6'; g.fillText(role, w / 2, y2); }
  if (npcPlCache.size > 300) npcPlCache.clear(); npcPlCache.set(k, c); return c;
}
function nameAndBubble(...a) { if (NAMEQ) NAMEQ.push([a, ctx.globalAlpha]); else nameAndBubble0(...a); }
let MYTAG = 0;   // screen y of the top of your own name/title stack
function nameAndBubble0(p, px, top, mine, t = performance.now()) {
  if (p._disg || p._pv) return;   // 🎭 a disguised human shows no name and no chat (_pv: the small picture of your own effects, fxplace.js)
  if (dlgQ) return;   // 💬 talk box open: name tags step aside so the portrait stands clear
  if (p.crowd) return;   // passers-by in the park and the temple: no name tags
  if (p.nn) return chatOnly(p, px, top - TS * .22, t);   // an admin who hid their own name and title (God panel)
  if (NAME_MODE === 'none' && !p.red) return chatOnly(p, px, top - TS * .22, t);   // player setting: characters only (chat still shows)
  if (NAME_MODE === 'name' && (p.gg || p.title)) p = { ...p, gg: null, title: '' };
  // (no emoji before the name any more: user, 14 Dec)
  const admTag = p.adm && !p.ap;   // an admin can switch the coloured name tag off (God panel)
  const label = `${p.wd ? '⭐'.repeat(p.wd) + ' ' : ''}${p.jl ? '🔒' : ''}${admTag ? '👑 ' : ''}${p.vl ? (admTag ? '👑' + p.vl : '\u0001') : ''}${p.mc ? '💳' : ''}${p.name}${(p.dz || []).length ? ' ' + p.dz.join('') : ''}`;
  const npcTag = isNpcTag(p) && !p.red && !p.bad && !mine && NAME_MODE !== 'name';
  if (admTag) premiumName(label, px, top - TS * .22, t);
  else if (npcTag) { const c = npcPlate(label); ctx.drawImage(c, px - c.w / 2, top - TS * .22 + TS * .27 * .775 - c.h + 2, c.w, c.h); }
  else sign(label, px, top - TS * .22, { vl: p.vl, vg: p.vg, size: TS * .27, bg: p.red || p.bad ? 'rgba(210,24,24,.95)' : mine ? 'rgba(255,214,110,.96)' : p.npc ? 'rgba(80,70,50,.62)' : 'rgba(58,36,20,.82)', color: mine ? '#222' : '#fff' });
  if (p.afk) sign('💤 ไม่อยู่', px, top + TS * .12, { size: TS * .2, bg: 'rgba(60,60,80,.85)' });
  // stack the labels from their real pixel sizes so they never overlap: name → gang tag → title, 3px apart
  const nY = top - TS * .22, nFs = Math.max(10, Math.round(TS * (admTag ? .29 : .27))), GAP = 3;
  let yTop = nY - nFs * (admTag ? .8 : .775);
  if (npcTag) yTop = nY + nFs * .775 - npcPlate(label).h + 2;
  const GT = p.gg && !p.npc;
  if (GT) { const gFs = Math.max(10, Math.round(TS * .22)), gh = gFs * 1.3, gy = yTop - GAP - gh / 2, lt = /e8c83a|e8913a/.test(p.gg[2]); sign(`${p.gg[0]} ${p.gg[1]}`, px, gy, { size: gFs, h: gh, bg: p.gg[2], color: lt ? '#2a1a05' : '#fff' }); yTop = gy - gh / 2; }
  const tFs = Math.max(10, Math.round(TS * .22)), [T1, T2] = (p.title || '').split('\n');   // T2 = 💞 the couple's line, under the title (one line of both was two thirds of a phone wide)
  if (T2) {
    const cy = yTop - GAP - tFs * .55; yTop = cy - tFs * .55;
    ctx.font = `700 ${Math.max(9, Math.round(TS * .2))}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; const cb = px + textBox(T2).dx; ctx.strokeText(T2, cb, cy); ctx.fillStyle = '#ffc4de'; ctx.fillText(T2, cb, cy);
  }
  const ty = yTop - GAP - tFs * .6;
  if (T1) yTop = ty - tFs * .6;
  if (mine) MYTAG = yTop;
  if (T1) {
    ctx.font = `800 ${tFs}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; const tb = textBox(`«${T1}»`), tx = px + tb.dx; ctx.strokeText(`«${T1}»`, tx, ty);   // tx: centred by the real pixels (iPad Safari)
    // title colour = rarity; legendary titles (and the mayor's) shimmer
    if (p.tr === 8 && !p.adm) {   // 💖 supporter title: pink-gold-cyan shimmer that sweeps across, with twinkling stars around it
      const w = tb.w, g = ctx.createLinearGradient(tx - w / 2, 0, tx + w / 2, 0), sh = (t / 900) % 1.4 - .2;
      g.addColorStop(0, '#ff7ad9'); g.addColorStop(.35, '#ffd86b'); g.addColorStop(.7, '#7fe8ff'); g.addColorStop(1, '#c58bff');
      ctx.fillStyle = g; ctx.fillText(`«${T1}»`, tx, ty);
      const g2 = ctx.createLinearGradient(tx - w / 2, 0, tx + w / 2, 0), c = 'rgba(255,255,255,0)';
      g2.addColorStop(0, c); g2.addColorStop(Math.max(0, Math.min(1, sh - .08)), c); g2.addColorStop(Math.max(0, Math.min(1, sh)), 'rgba(255,255,255,.95)'); g2.addColorStop(Math.max(0, Math.min(1, sh + .08)), c); g2.addColorStop(1, c);
      ctx.fillStyle = g2;
      for (let k = 0; k < 5; k++) {   // little four-point stars blinking on and off around the title
        const ph = (t / 700 + k * .37) % 1, a = Math.sin(ph * Math.PI), sx = px + (((k * 53) % 100) / 100 - .5) * (w + 14), sy = ty + ((k % 2) ? -1 : 1) * tFs * .55, r = 1.5 + a * 3;
        ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = k % 2 ? '#fff6b0' : '#ffd6f6'; ctx.beginPath();
        ctx.moveTo(sx, sy - r); ctx.lineTo(sx + r * .3, sy - r * .3); ctx.lineTo(sx + r, sy); ctx.lineTo(sx + r * .3, sy + r * .3); ctx.lineTo(sx, sy + r); ctx.lineTo(sx - r * .3, sy + r * .3); ctx.lineTo(sx - r, sy); ctx.lineTo(sx - r * .3, sy - r * .3); ctx.closePath(); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = g2;
    }
    else if (p.tr === 7 && !p.adm) { const w = tb.w, g = ctx.createLinearGradient(tx - w / 2, 0, tx + w / 2, 0), h0 = (t / 12) % 360; for (let k = 0; k <= 6; k++) g.addColorStop(k / 6, `hsl(${(h0 + k * 60) % 360},95%,66%)`); ctx.fillStyle = g; }
    else if (p.tr === 6 && !p.adm) {   // 🛡️ the village helper (ผู้ดูแลหมู่บ้าน): neon red-pink, a white sweep and a pulsing glow
      const w = tb.w, g = ctx.createLinearGradient(tx - w / 2, 0, tx + w / 2, 0), sh = (t / 1400) % 1;
      g.addColorStop(0, '#ff2d6f'); g.addColorStop(Math.max(0, sh - .15), '#ff3d8c'); g.addColorStop(sh, '#ffe3f1'); g.addColorStop(Math.min(1, sh + .15), '#ff4fb8'); g.addColorStop(1, '#ff5ad9');
      ctx.fillStyle = g; if (!TOUCH_UI && !ECO && !FX_LOW) { ctx.shadowColor = '#ff2d8a'; ctx.shadowBlur = 9 + 4 * Math.sin(t / 300); }
    }
    else if (p.adm || p.tr >= 5) { const c0 = p.adm ? '#ffd34d' : RAR_COL[5], w = tb.w, g = ctx.createLinearGradient(tx - w / 2, 0, tx + w / 2, 0), sh = (t / 1400) % 1; g.addColorStop(0, c0); g.addColorStop(Math.max(0, sh - .15), c0); g.addColorStop(sh, '#fffbe6'); g.addColorStop(Math.min(1, sh + .15), c0); g.addColorStop(1, p.adm ? '#ffb52e' : '#ff8a1e'); ctx.fillStyle = g; }
    else ctx.fillStyle = RAR_COL[p.tr] || '#ffd34d';
    ctx.fillText(`«${T1}»`, tx, ty); ctx.shadowBlur = 0;
  }
  if (!p.npc) {
    let evTag = null;
    if (WW.ph === 'on' && !(p.id !== myId && wwHidden(p.id))) {
      if (WW.wolves?.includes(p.id)) evTag = [p.id === WW.wolf ? '👑🐺 โฮสหมาป่า' : '🐺 หมาป่า', 'rgba(124,42,232,.95)', '#fff'];
      else if (WW.aliveIds?.includes(p.id)) evTag = ['🏃 ผู้เข้าร่วม', 'rgba(217,72,15,.94)', '#fff'];
      else evTag = ['🛡️ ไม่ร่วมกิจ', 'rgba(45,52,64,.76)', '#cbd5e1'];
    } else if (WW.ph === 'warn' && WW.joinedIds?.includes(p.id)) {
      evTag = ['🐺 เข้าร่วมแล้ว', 'rgba(124,42,232,.92)', '#fff'];
    } else if (ZN.ph === 'on') {
      if (ZN.aliveIds?.includes(p.id)) evTag = ['🧟 ผู้รอดชีวิต', 'rgba(31,157,85,.95)', '#fff'];
      else if (ZN.deadIds?.includes(p.id)) evTag = ['💀 โดนกัดแล้ว', 'rgba(140,28,28,.88)', '#ffd6d6'];
      else evTag = ['🛡️ ไม่ร่วมกิจ', 'rgba(45,52,64,.76)', '#cbd5e1'];
    } else if (ZN.ph === 'warn' && ZN.joinedIds?.includes(p.id)) {
      evTag = ['🧟 เข้าร่วมแล้ว', 'rgba(31,157,85,.92)', '#fff'];
    }
    if (evTag) {
      const eFs = Math.max(9.5, Math.round(TS * .21)), eh = eFs * 1.32, ey = yTop - GAP - eh / 2;
      sign(evTag[0], px, ey, { size: eFs, h: eh, bg: evTag[1], color: evTag[2] }); yTop = ey - eh / 2;
    }
  }
  if (ZWIN.ids.has(p.id) && t < ZWIN.until && !p.npc) {   // zombie-night survivors wear a gold tag for a while
    const zFs = Math.max(10, Math.round(TS * .22)), zh = zFs * 1.3, zy = yTop - GAP - zh / 2 + Math.sin(t / 260) * 1.5;
    sign('🏆 ผู้รอดชีวิต', px, zy, { size: zFs, h: zh, bg: 'rgba(255,196,40,.95)', color: '#3a2400' }); yTop = zy - zh / 2;
  }
  if (p.emo && performance.now() < p.emoT) {
    const k = 1 - (p.emoT - performance.now()) / 4200, by = yTop - TS * .42 - Math.sin(Math.min(1, k * 4) * Math.PI / 2) * TS * .25;
    ctx.save(); drawEmo(p.emo, px, by - TS * .3 - (p.bubble && performance.now() < p.bt ? TS * .6 : 0) + Math.sin(t / 160) * 2, TS * .95); ctx.restore();
  }
  if (p.id === myId) khSign(px, yTop, t);
  if (p.bubble && performance.now() < p.bt) {
    const txt = p.bubble.length > 30 ? p.bubble.slice(0, 29) + '…' : p.bubble;
    ctx.font = `${Math.round(TS * .3)}px 'Kodchasan','Noto Sans Thai',sans-serif`;
    const w = textW(txt) + 16, bh = TS * .5, by = yTop - GAP - 7 - bh / 2;
    ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.beginPath(); ctx.roundRect(px - w / 2, by - bh / 2, w, bh, 9); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - 6, by + bh / 2 - 1); ctx.lineTo(px + 6, by + bh / 2 - 1); ctx.lineTo(px, by + bh / 2 + 7); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillText(txt, px, by + 1);
  }
}
// names hidden: only the emote and the chat bubble float over the head
function chatOnly(p, px, yTop, t) {
  if (p.emo && performance.now() < p.emoT) { ctx.save(); drawEmo(p.emo, px, yTop - TS * .3 - (p.bubble && performance.now() < p.bt ? TS * .6 : 0) + Math.sin(t / 160) * 2, TS * .95); ctx.restore(); }
  if (p.id === myId) khSign(px, yTop, t);
  if (p.bubble && performance.now() < p.bt) {
    const txt = p.bubble.length > 30 ? p.bubble.slice(0, 29) + '…' : p.bubble;
    ctx.font = `${Math.round(TS * .3)}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const w = textW(txt) + 16, bh = TS * .5, by = yTop - bh / 2;
    ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.beginPath(); ctx.roundRect(px - w / 2, by - bh / 2, w, bh, 9); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - 6, by + bh / 2 - 1); ctx.lineTo(px + 6, by + bh / 2 - 1); ctx.lineTo(px, by + bh / 2 + 7); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillText(txt, px, by + 1);
  }
}
// the admin's name tag: a rainbow that keeps flowing, with a soft glow
function premiumName(text, x, y, t) {
  const fs = Math.max(10, Math.round(TS * .29)), st = Math.floor(t / 60) % 36, T = st * 60;   // 36 colour steps, drawn once each and reused
  ctx.font = `800 ${fs}px 'Kodchasan','Noto Sans Thai',sans-serif`;
  const w = textW(text) + fs * 1.1, h = fs * 1.6, pad = 8;
  const c = glowGet(`pn|${text}|${fs}|${st}`, w, h, pad, g => {
    g.font = ctx.font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.shadowColor = `hsla(${(T / 8) % 360},100%,60%,.9)`; g.shadowBlur = 10;
    g.fillStyle = 'rgba(20,14,30,.92)'; g.beginPath(); g.roundRect(0, 0, w, h, h / 2); g.fill(); g.restore();
    const gr = g.createLinearGradient(0, 0, w, 0);
    for (let i = 0; i <= 6; i++) gr.addColorStop(i / 6, `hsl(${(T / 6 + i * 60) % 360},95%,65%)`);
    g.lineWidth = 2; g.strokeStyle = gr; g.beginPath(); g.roundRect(0, 0, w, h, h / 2); g.stroke();
    g.fillStyle = gr; g.fillText(text, w / 2, h / 2 + fs * .04);
  });
  ctx.drawImage(c, Math.round((x - w / 2 - pad) * DPR) / DPR, Math.round((y - h / 2 - pad) * DPR) / DPR, w + pad * 2, h + pad * 2);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
}
function drawPlayerPixel(p, X, Y, t) {
  const px0 = (p.rx + (p.ox || 0)) * TS + X; let py0 = (p.ry + (p.oy || 0)) * TS + Y + TS * .32;
  if (px0 < -80 || py0 < -120 || px0 > VW + 80 || py0 > VH + 120) return;
  const u = TS / 16, id = p.id || 1, skin = SKIN[id % 4], hair = HAIR[(id * 3 + p.av) % HAIR.length];
  const shirt = COLORS[p.av] || '#999', pants = shade(shirt, -.55), dark = '#1d1a22';
  const pose = p.pose, lying = pose === 'bed' || pose === 'hosp' || pose === 'veg', sitting = pose === 'seat' || pose === 'chair' || pose === 'rest' || pose === 'beg' || pose === 'jail' || pose === 'study';
  const ang = (p.f / 8) * Math.PI * 2 - Math.PI, cx = Math.cos(ang), cy = Math.sin(ang);
  let dir = Math.abs(cy) > Math.abs(cx) ? (cy > 0 ? 'down' : 'up') : (cx > 0 ? 'right' : 'left');
  if (sitting || lying) dir = 'down';
  const moving = !sitting && !lying && (p.id === myId ? meMoving : Math.hypot(p.x - p.rx, p.y - p.ry) > .02);
  p.walk = (p.walk || 0) + (moving ? .25 * FDT * 60 : 0);
  const sw = moving ? Math.sin(p.walk) : 0, bob = moving ? Math.abs(Math.cos(p.walk)) * u * .8 : 0;
  let px = px0, py = py0;
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(px, py, u * (lying ? 8 : 5.5), u * 2, 0, 0, 7); ctx.fill();
  if (p.veh && G.shop && !roomOf(p.x, p.y) && !sitting && !lying) {
    if (p.veh === 'car') { spr('car_blue', p.rx, p.ry + .55, X, Y, 1.05); py -= u * 4; }
    else { ctx.save(); ctx.translate(px, py - u * 2); if (dir === 'right') ctx.scale(-1, 1); ctx.font = `${Math.round(TS * .9)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(G.shop.vehicles[p.veh].icon, 0, 0); ctx.restore(); py -= u * 3; }
  }
  ctx.save();
  if (lying) { ctx.translate(px, py - u * 3); ctx.rotate(-Math.PI / 2); px = 0; py = u * 11; }
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(px + (x - 6) * u), Math.round(py + (y - 22) * u - bob), Math.ceil(w * u), Math.ceil(h * u)); };
  const L = sw * 2, Rr = -sw * 2;
  if (sitting) py += u * 4;
  R(1.4, 0.4, 9.2, 8, dark); R(1.4, 7.6, 9.2, 8, dark); R(0.4, 8.6, 11.2, 6, dark);
  if (!sitting) {
    R(2.4, 14.6, 3.2, 6.8 + Math.min(0, L) * .5, dark); R(6.4, 14.6, 3.2, 6.8 + Math.min(0, Rr) * .5, dark);
    R(3, 15, 2, 5 - Math.max(0, -L) * .4, pants); R(7, 15, 2, 5 - Math.max(0, -Rr) * .4, pants);
    R(2.8, 20 - Math.max(0, -L) * .4, 2.4, 1.2, '#3a2a20'); R(6.8, 20 - Math.max(0, -Rr) * .4, 2.4, 1.2, '#3a2a20');
  } else { R(2.4, 14.6, 7.2, 2.6, dark); R(3, 15, 6, 1.6, pants); }
  R(2, 8, 8, 7, shirt); R(2, 8, 8, 1, shade(shirt, .25));
  const armY = 9 + (dir === 'left' || dir === 'right' ? sw : -sw) * .8;
  if (dir !== 'left') R(1, armY, 1.4, 5, shade(shirt, -.15)); if (dir !== 'right') R(9.6, 9 - (armY - 9), 1.4, 5, shade(shirt, -.15));
  if (dir !== 'left') R(1, armY + 5, 1.4, 1.2, skin); if (dir !== 'right') R(9.6, 14 - (armY - 9), 1.4, 1.2, skin);
  R(2, 1, 8, 7, skin);
  if (dir === 'up') R(2, 1, 8, 6.2, hair);
  else {
    R(2, 1, 8, 2.4, hair); R(2, 1, 1.2, 5, hair); R(8.8, 1, 1.2, 5, hair);
    const eyesShut = pose === 'rest' || lying;
    if (dir === 'down') { if (eyesShut) { R(3.6, 5, 1.6, .5, dark); R(6.8, 5, 1.6, .5, dark); } else { R(3.8, 4.4, 1.2, 1.6, dark); R(7, 4.4, 1.2, 1.6, dark); } R(5.2, 6.4, 1.6, .6, '#c0605a'); }
    if (dir === 'left') { R(2, 1, 4, 3, hair); R(3.2, 4.4, 1.2, 1.6, dark); }
    if (dir === 'right') { R(6, 1, 4, 3, hair); R(7.6, 4.4, 1.2, 1.6, dark); }
  }
  ctx.restore();
  px = px0; if (sitting) py += u * 4;
  const mine = p.id === myId, top = (lying ? py0 - 10 * u : py - 23 * u - bob);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (pose === 'beg') { ctx.font = `${Math.round(TS * .45)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText('🥣', px, py0 + TS * .05); }
  const badge = pose === 'veg' ? '🥬' : pose === 'hosp' ? '🚑' : pose === 'jail' ? '⛓️' : pose === 'rest' || pose === 'bed' ? '💤' : p.sad ? '😞' : '';
  if (badge) { ctx.font = `${Math.round(TS * .42)}px 'Apple Color Emoji','Noto Color Emoji',serif`; ctx.fillText(badge, px + 7 * u, top + Math.sin(t / 300) * 3); }
  sign(`${CAREER_ICON(p.c)} ${p.name}${(p.dz || []).length ? ' ' + p.dz.join('') : ''}`, px, top - TS * .22, { size: TS * .27, bg: mine ? 'rgba(255,201,77,.95)' : 'rgba(18,22,28,.78)', color: mine ? '#222' : '#fff' });
  if (p.title) { ctx.font = `800 ${Math.round(TS * .22)}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(`«${p.title}»`, px, top - TS * .58); ctx.fillStyle = RAR_COL[p.tr] || '#ffd34d'; ctx.fillText(`«${p.title}»`, px, top - TS * .58); }
  if (p.bubble && performance.now() < p.bt) {
    const txt = p.bubble.length > 30 ? p.bubble.slice(0, 29) + '…' : p.bubble;
    ctx.font = `${Math.round(TS * .3)}px 'Kodchasan','Noto Sans Thai',sans-serif`;
    const w = textW(txt) + 16, by = top - TS * (p.title ? 1.12 : .86), bh = TS * .5;
    ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.beginPath(); ctx.roundRect(px - w / 2, by - bh / 2, w, bh, 9); ctx.fill();
    ctx.beginPath(); ctx.moveTo(px - 6, by + bh / 2 - 1); ctx.lineTo(px + 6, by + bh / 2 - 1); ctx.lineTo(px, by + bh / 2 + 7); ctx.fill();
    ctx.fillStyle = '#222'; ctx.fillText(txt, px, by + 1);
  }
}