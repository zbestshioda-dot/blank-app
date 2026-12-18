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
const eerLakeNear = (s, r) => Math.hypot(72.2 - s.x, 52.6 - s.y) < r;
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
