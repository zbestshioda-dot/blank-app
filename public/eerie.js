'use strict';
// 🌙 eerie easter eggs (18 Dec): rare, client-only creepy moments tied to the bus-99 mystery. Nothing here is saved or sent.
// part of game.js (server/static.js puts it back at `//#part eerie.js`). Hooks: loadScr tip, paintCardClock, chat receive,
// welcome-back popup, settings logout label, dialog(), dlgRender, stepPets, drawMini.
const EER = { trail: [], moveT: performance.now(), lastXY: '', mmUntil: 0, flash: null, petT: 0, muteT: 0, typing: 0 };
const eerH = () => { try { return hourNow(); } catch { return 12; } };
const eerNight = () => { const h = eerH(); return h >= 19 || h < 5; };
const eer317 = () => { const h = eerH(); return h >= 3 + 17 / 60 && h < 3 + 21 / 60; };   // 03:17–03:20 game time (nights run fast)
const eerMe = () => P.get(myId);
const eerAlone = s => { for (const p of P.values()) if (p.id !== myId && !p.npc && p.id > 0 && Math.hypot(p.x - s.x, p.y - s.y) < 14) return false; return true; };
const eerOnMap = s => { const A = s && areaOf(s.x, s.y); return A && A.kind === 'map' ? A : null; };
const eerBusNear = (s, r) => (G?.stations || []).some(t => t.type === 'transit' && t.kind === 'bus' && Math.hypot(t.x - s.x, t.y - s.y) < r);
const eerLakeNear = (s, r) => Math.hypot(72.2 - s.x, 52.6 - s.y) < r || Math.hypot(26.5 - s.x, 61.5 - s.y) < r + 3;
const eerPick = a => a[Math.random() * a.length | 0];
// 🕯️ loading screen: 0.5% a creepy tip
function eerTip(list) { return Math.random() < .005 ? eerPick(['อย่าหันไปมองข้างหลังตอนโหลดเสร็จ', 'ตาเฉยยังรออยู่ที่ป้ายนะ']) : eerPick(list); }
// 🕛 one night in ~40 the clock runs past midnight: 24:01 … 24:13, then 00:14
function eerClock(h) {
  const day = Math.floor((Date.now() + clockOff) / (G?.dayMs || 864e5)), m = Math.floor(h * 60);
  if (m >= 1 && m <= 13 && ((day * 2654435761) >>> 0) % 40 === 7) return `24:${String(m).padStart(2, '0')}`;
  return hhmm(h);
}
// 💬 reading town chat late at night: 1% "กลับบ้าน" reads as "ลงไม่ได้" (only on this screen)
function eerChat(m) {
  if (m && !m.sys && m.id !== myId && typeof m.text === 'string' && m.text.includes('กลับบ้าน') && eerNight() && Math.random() < .01) return { ...m, text: m.text.replaceAll('กลับบ้าน', 'ลงไม่ได้') };
  return m;
}
// 🌅 back after 3+ days: now and then the welcome card says something else
function eerWelcome(offMin) { return offMin >= 3 * 1440 && Math.random() < .12 ? 'หลับไปนานเลยนะ... ป้ายหน้าใกล้ถึงแล้ว' : 'ยินดีต้อนรับกลับมา!'; }
// 🚪 settings opened at a bus stop
function eerLogout() { const s = eerMe(); return s && eerBusNear(s, 4) ? '🚏 ลงป้ายนี้ใช่ไหม?' : '🚪 ออกจากระบบ'; }
// 🗣️ townsfolk at night: 1% a wrong first line flashes for 0.3 s; sometimes a line sticks like a scratched record
function eerDlg(o) {
  if (!o || o.menu || o.bg || !o.npc || o.npc === 'misnpc' || !Array.isArray(o.lines) || !o.lines.length) return o;
  if (Math.random() < .01) EER.flash = { txt: eerPick(['ทำไมไม่ยอมลงจากรถสักที...', 'น้ำในทะเลสาบเย็นมากเลยนะ']), t0: 0 };
  else if (eerNight() && Math.random() < .03) return { ...o, lines: [o.lines[0], o.lines[0], o.lines[0], 'เอ๊ะ... เมื่อกี้ฉันพูดไปแล้วเหรอ?', ...o.lines.slice(1)] };
  return o;
}
function eerDlgText(t) {   // called by dlgRender: the flash shows for 0.3 s from the first frame
  const f = EER.flash; if (!f) return t;
  const now = performance.now(); if (!f.t0) f.t0 = now;
  if (now - f.t0 < 300) return f.txt;
  EER.flash = null; return t;
}
// 🗺️ minimap: a grey-red dot two steps behind you (drawn in the minimap's map space)
function eerMini(g, A, mapId) {
  if (performance.now() > EER.mmUntil || mapId !== 'town' || EER.trail.length < 2) return;
  const q = EER.trail[0]; g.fillStyle = (performance.now() / 600 | 0) % 2 ? '#8a2b2b' : '#6b6b6b'; g.fillRect((q[0] - A.x) * 2 - 2, (q[1] - A.y) * 2 - 2, 4, 4);
}
function eerPet(q, now) { return q.owner === myId && q.eer > now; }   // stepPets: the pet stands still, staring at nothing
const eerBox = (txt, css) => { const d = document.createElement('div'); d.className = 'eerBox'; d.textContent = tr(txt); Object.assign(d.style, { position: 'fixed', zIndex: 99998, pointerEvents: 'none', color: '#fff', textShadow: '0 0 6px #000', font: '600 15px sans-serif' }, css); document.body.appendChild(d); return d; };
// 📸 PrintScreen (computer): a faint line bottom-left for half a second
addEventListener('keydown', e => { if (e.key !== 'PrintScreen' || !me) return; const d = eerBox('เก็บไว้ดูคนเดียวนะ', { left: '14px', bottom: '14px', opacity: .45, fontSize: '13px' }); setTimeout(() => d.remove(), 500); });
setInterval(() => {
  const s = eerMe(); if (!me || !s || document.hidden) return;
  const now = performance.now(), xy = (s.x * 4 | 0) + ',' + (s.y * 4 | 0);
  if (xy !== EER.lastXY) { EER.lastXY = xy; EER.moveT = now; EER.trail.push([s.x, s.y]); if (EER.trail.length > 3) EER.trail.shift(); }
  const night = eerNight(), A = eerOnMap(s), alone = A && eerAlone(s);
  // ❗ the pet stops at a bus stop / the lake at night
  const q = PETST?.get(myId);
  if (q && night && A?.id === 'town' && now - EER.petT > 300000 && (eerBusNear(s, 3.5) || eerLakeNear(s, 5))) { EER.petT = now; q.eer = now + 3500; FX.float(q.x, q.y - 1, '❗', '#ff3030', .6); }
  // 😶 standing still late at night for 2 min: your character turns to face the screen
  if (night && now - EER.moveT > 120000 && !s.pose) s.f = 6;
  // 🔇 muted for 10+ min: now and then a subtitle anyway
  const muted = !FX.opts?.sfx && !FX.opts?.music; if (!muted) EER.muteT = now; else if (!EER.muteT) EER.muteT = now;
  if (muted && now - EER.muteT > 600000 && Math.random() < .0015) { const d = eerBox(eerPick(['[เสียงเบรกรถเมล์ดังลั่น]', '[เสียงกระซิบ: ปิดเสียงไป... ก็ยังได้ยินอยู่ดี]']), { left: '50%', bottom: '22%', transform: 'translateX(-50%)', background: 'rgba(0,0,0,.55)', padding: '4px 10px', borderRadius: '6px' }); setTimeout(() => d.remove(), 3200); }
  if (!night || !alone) return;
  // 🗺️ the follower dot: a 25-second spell, rarely
  if (now > EER.mmUntil + 60000 && Math.random() < .0015) EER.mmUntil = now + 25000;
  // 📜 a faint system whisper, a fake "left the game", a quest that doesn't exist
  if (Math.random() < .0006) logLine(`<span style="opacity:.45">${esc(tr('[ระบบ]: อย่าหันไปมองข้างหลัง'))}</span>`);
  if (Math.random() < .0002) logLine(`<span style="opacity:.6;color:#aaa">${esc(me.name || '')} ${esc(tr('ออกจากเกมแล้ว'))}</span>`);
  if (Math.random() < .0002) toast(tr('สำเร็จ: บอกลาครอบครัว'), '✅');
}, 2000);
// ⌨️ 03:17, chat box open and untouched: it types "ช่วยด้วย" by itself, then deletes it
setInterval(() => {
  const i = $('#cbIn'); if (!i || document.activeElement !== i || i.value || EER.typing || !eer317()) return;
  if (performance.now() - (EER.keyT || 0) < 4000) return;
  EER.typing = 1; const w = [...'ช่วยด้วย']; let k = 0, back = false;
  const step = () => { if (document.activeElement !== i || performance.now() - EER.keyT < 300) { if (back || k) i.value = ''; EER.typing = 0; return; }
    if (!back) { i.value = w.slice(0, ++k).join(''); if (k >= w.length) back = true; return setTimeout(step, back ? 1400 : 380); }
    i.value = w.slice(0, --k).join(''); if (k > 0) return setTimeout(step, 160); EER.typing = 0; EER.keyT = performance.now() + 60000; };
  setTimeout(step, 380);
}, 3000);
addEventListener('keydown', () => { EER.keyT = performance.now(); }, true);
addEventListener('pointerdown', () => { EER.keyT = performance.now(); }, true);
// ---- round 2 (18 Dec)
const eerDay = () => Math.floor((Date.now() + clockOff) / (G?.dayMs || 864e5));
const eerSeed = (n, k) => ((n * 2654435761 + k * 40503) >>> 0) % 1000;
// 🛵 rider app, late at night (about 1 night in 6): a 999 LC order pinned in the middle of the lake
function eerRiderCard() {
  if (!eerNight() || EER.lakeDay === eerDay() || eerSeed(eerDay(), 3) >= 170) return '';
  return `<div class="list"><div class="item"><div class="em">🥡</div><div class="nm">${esc(tr('ออเดอร์ด่วน'))}<small>📍 ${esc(tr('กลางทะเลสาบ'))} · ${esc(tr('ค่าส่ง'))} <b>999 LC</b></small></div>${B(tr('รับออเดอร์'), { fn: 'eerOrder' }, 'good')}</div></div>`;
}
function eerLakeOrder() { EER.lakeDay = eerDay(); EER.lake = 1; closePanel(); toast(tr('รับออเดอร์แล้ว ไปส่งที่ทะเลสาบ'), '🛵'); try { setGuide('nbwater', true, true); } catch { } }
// 🏆 rich list at 03:17: a row 0 above the first place
function eerRank0() { return eer317() ? `<div class="list">${itemRowRaw('0.', `<span style="opacity:.7">${esc(tr('ตาเฉย'))}</span>`, '', '<b>03:17</b>')}</div>` : ''; }
// 🏴 gang members at night: one grey name too many; tapping it just closes the window
function eerGangGhost() {
  if (!eerNight()) return '';
  return `<div class="item" style="opacity:.45;filter:grayscale(1)"><div class="nm">⚪ ${esc(tr('ผู้โดยสารเบาะ 13'))}<small>${esc(tr('ออฟไลน์เมื่อ 30 ปีก่อน'))}</small></div>${B(tr('ดูโปรไฟล์'), { fn: 'eerGhost' })}</div>`;
}
// 🪪 someone else's profile at 03:17: their title reads "missing (1996)" for one second
function eerTitle(html, o) {
  if (!o || o.id === myId || !eer317()) return html;
  EER.tiSeen ||= new Set(); const k = o.name || o.id; if (EER.tiSeen.has(k)) return html; EER.tiSeen.add(k);
  setTimeout(() => { const e = document.querySelector('.eerTi'); if (e) e.outerHTML = html; }, 1000);
  return `<span class="eerTi" style="color:#999">${esc(tr('ผู้สูญหาย (พ.ศ. 2539)'))}</span>`;
}
// 🚌 every Friday the 13th (real Thai date), 03:17: a see-through bus 99 drives past each bus stop once
function eerBus(ents, vis) {
  const d = new Date(Date.now() + clockOff + 7 * 3600e3);
  if (d.getUTCDay() !== 5 || d.getUTCDate() !== 13 || d.getUTCHours() !== 3 || d.getUTCMinutes() !== 17) return;
  const k = d.getUTCSeconds() / 60;   // crosses in one minute
  for (const s of G.stations) if (s.type === 'transit' && s.kind === 'bus') {
    const c = { k: 'bus', x: s.x - 14 + k * 28, y: s.y + 1.6, dx: 1, dy: 0 };
    if (vis(c.x, c.y, 6)) ents.push([c.y, 41, { draw(X, Y) { ctx.save(); ctx.globalAlpha = .32; drawCar(c, X, Y); ctx.restore(); } }]);
  }
}
// 🪞 at night, alone: someone dressed like you, with your name, at a far building door; come close and they go in
const EER_TWIN = -779;
function eerTwin(s, now) {
  const t = P.get(EER_TWIN);
  if (t) {
    if (!eerNight() || areaOf(s.x, s.y)?.id !== 'town' || now - t.eerT > 90000) return void P.delete(EER_TWIN);
    if (!t.going && Math.hypot(t.x - s.x, t.y - s.y) < 5) {
      t.going = 1; const ty = t.y - .9, step = () => { if (P.get(EER_TWIN) !== t) return; t.y -= .04; t.ry = t.y; t.f = 2; if (t.y > ty) requestAnimationFrame(step); else P.delete(EER_TWIN); }; requestAnimationFrame(step);
    }
    return;
  }
  if (Math.random() > .0012 || areaOf(s.x, s.y)?.id !== 'town') return;
  const b = (G.map?.buildings || []).find(b => { const d = Math.hypot(b.x + b.w / 2 - s.x, b.y + b.h - s.y); return d > 9 && d < 14; }); if (!b) return;
  const x = b.x + b.w / 2, y = b.y + b.h + .3;
  P.set(EER_TWIN, { ...s, id: EER_TWIN, x, y, rx: x, ry: y, ox: 0, oy: 0, f: 6, bubble: '', bt: 0, emo: '', veh: '', pt: 0, pose: '', eerT: now });
}
setInterval(() => {
  const s = eerMe(); if (!me || !s || document.hidden) return;
  const now = performance.now();
  if (EER.lake && eerLakeNear(s, 4)) { EER.lake = 0; toast(tr('ออเดอร์ถูกยกเลิก: ลูกค้ารอนานเกินไป (30 ปี)'), '🛵', false); }
  if (P.get(EER_TWIN) || eerNight() && eerAlone(s)) eerTwin(s, now);
}, 1000);
