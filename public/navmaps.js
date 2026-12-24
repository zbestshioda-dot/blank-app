'use strict';
// 🧭 navigation across maps (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ navigation across maps
const GATE_TO = { field_in: 'field', town_from_field: 'town', temple_in: 'temple', town_from_temple: 'town', housing_in: 'housing', town_from_housing: 'town', park_in: 'park', town_from_park: 'town' };
function targetOf(key) {
  if (key && typeof key === 'object') return key;
  if (key === 'bus99' && BUS) return { x: BUS.x, y: BUS.y, label: 'ป้ายรถเมล์หน้าวัด', area: 'town' };
  // Navigation only. Fish spots are excluded from G.stations to keep the water action available.
  if (key === 'pier_l1') return { x: 26, y: 67.2, label: 'ท่าตกปลา (ทะเลสาบ)', area: 'town' };
  if (key === 'nbwater') return { x: 72.2, y: 52.6, label: 'ริมทะเลสาบ (ยืนริมน้ำแล้วกดปุ่มใหญ่)', area: 'town' };   // 🌱 where a newcomer fishes first: the lake's edge (server D.LAKE_EDGE; the lake's own fishing spot)
  if (key === 'lotto') return { x: LTS.x, y: LTS.y, label: 'คนขายลอตเตอรี่', area: 'town' };   // 🎫 walks round the fountain: aim at where he is now
  if (key && key[0] === 'p' && /^p\d+$/.test(key)) { const p = P.get(+key.slice(1)); return p && { player: p.id, label: p.name }; }
  const s = STN(key); return s && { x: s.x, y: s.y, label: s.label, area: s.area };
}
const CAREER_TARGET = { detective: 'staff_detective', bartender: 'bar', monk: 'wat_pray', cashier: 'cstore', police: 'police', beggar: 'square', none: 'staff_fishing', office: 'office', merchant: 'warehouse', doctor: 'hospital', rider: 'rider' };
// 🐟 the nearer of the two fish shops (the club by the lake, branch 2 by the pond)
function fishShop() { const m = P.get(myId), L = (G.stations || []).filter(s => s.type === 'fishclub'); if (!m || !L.length) return 'fishclub'; return L.sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0].id; }
function workTarget(c) {
  const ids = [CAREER_TARGET[c], STAFF.find(x => x.career === c && !x.keeper)?.st, G.careers?.[c]?.where];
  return ids.find(id => id && targetOf(id));
}
// 💼 / 🏠 the two trips everyone makes: from the board over your head and from the top of the big map
function goWork() { const wk = workTarget(me?.career); me?.career === 'none' ? jobPick() : wk ? setGuide(wk, false, true) : openPanel({ kind: 'career' }); }
function goHome() {
  const m = P.get(myId); if (!m) return; const A = areaOf(m.x, m.y), here = A ? mapOf(A.id) : 'town', from = A?.kind === 'room' && A.doorPt ? A.doorPt : m;
  if (here === 'housing' && me.hown && STN('door_house' + me.house)) return setGuide('door_house' + me.house, false, true);   // already in the estate: to your own door
  const all = (G.stations || []).filter(s => s.type === 'transit'), same = all.filter(s => mapOf(s.area) === here), L = same.length ? same : all.filter(s => s.area === 'town');
  const s = L.sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
  if (s) setGuide({ x: s.x, y: s.y, label: s.label, area: s.area }, false, true);
}
// 🙋 tap your own character (user-set 12 Dec, replaces the 💼 back-to-work button): walk to work, or to the nearest 🏍️ win / 🚌 bus stop to ride home
function selfMenu() {
  const none = me?.career === 'none', wk = workTarget(me?.career), work = goWork, home = goHome; khDone('self');
  // 🪵 a small wood board over the town with two big picture buttons (user ask 12 Dec): where each one takes you is written under it
  $('#selfMenu')?.remove();
  const wl = none ? 'พี่ฟ้าพาไปสมัคร' : targetOf(wk)?.label || '';
  const d = document.createElement('div'); d.id = 'selfMenu';
  d.innerHTML = `<b><img src="assets/hud/where.webp?v=d1" alt="">จะไปไหนดี?</b><div><button type="button" data-a="w"><span style="--ic:url(assets/hud/work.webp?v=d1)"></span><strong>${none ? 'หางานแรก' : 'กลับไปทำงาน'}</strong>${wl ? `<small>${esc(wl)}</small>` : ''}</button><button type="button" data-a="h"><span style="--ic:url(assets/hud/home.webp?v=d1)"></span><strong>กลับบ้าน</strong><small>วิน / ป้ายรถเมล์ใกล้สุด</small></button></div><button type="button" class="smX" aria-label="ปิด"></button>`;
  const close = () => { d.remove(); removeEventListener('pointerdown', out, true); }, out = e => { if (!d.contains(e.target)) close(); };
  d.onclick = e => { const b = e.target.closest('button'); if (!b) return; FX.play('click'); if (b.dataset.a === 'w') work(); else if (b.dataset.a === 'h') home(); close(); };
  document.body.append(d); setTimeout(() => addEventListener('pointerdown', out, true), 0); setTimeout(close, 12000);
}
const QUEST_TARGET = { work: 'office', harvest: 'estate', fish: 'fishclub', buy: 'cstore3', cook: 'kitchen', treat: 'hospital', deliver: 'rider', sell: 'market', eat: 'restaurant', sit: 'seatbSW', study: 'school', play: 'arcade' };
const questTgt = t => QUEST_TARGET[t] || (t.startsWith('job_') ? workTarget(t.slice(4)) : null);
function nbStickHint() { if (nbMoved) return; $('#stick')?.classList.add('nbHint'); setTimeout(() => $('#stick')?.classList.remove('nbHint'), 25000); }
function setGuide(key, quiet, auto) {
  const g = targetOf(key); if (!g) return;
  guide = g; autoNav = !!auto; autoPath = null;
  if ((g.label === 'เจ้าหน้าที่' || g.label === window.tr?.('เจ้าหน้าที่')) && STAFF_AT[key]) g.label = STAFF_AT[key].short;
  { const m0 = P.get(myId); if (m0 && !g.player && g.x != null && Math.hypot(m0.x - g.x, m0.y - g.y) < 1.6) { quiet = true; autoNav = false; g.here = 1; } }   // already there: no walking notice
  if (!quiet) { toast(auto ? `กำลังเดินไป ${g.label} (ขยับจอยเพื่อหยุดเดินเอง)` : `นำทางไป ${g.label} — เดินตามลูกศรสีเหลือง (ยกเลิกได้ที่ปุ่มใต้สถานะ)`, '📍'); FX.play('notice'); }
  paintNav(); placeLog();
}
// the next point to walk to: room exit -> gate to the right map -> building door -> target
function nextHop(m, g) {
  const curA = areaOf(m.x, m.y); if (!curA) return null;
  let tgt = g;
  if (g.player) { const p = P.get(g.player); if (!p) return null; tgt = { x: p.x, y: p.y, area: areaOf(p.x, p.y)?.id, label: p.name }; }
  if (curA.id === tgt.area) return { ...tgt, final: true };
  if (curA.rk === 'jail') return null;   // 🔒 no way out of the cell
  if (curA.kind === 'room') { const sd = curA.floor > 1 && G.stations.find(s => s.type === 'hstair' && s.down && s.room === curA.id); return sd ? { x: sd.x, y: sd.y, label: sd.label, area: curA.id, st: sd.id } : { x: curA.exit.x, y: curA.exit.y - 1, label: 'ทางออก', area: curA.id }; }   // upper house floors have no exit: down the stairs first
  const tMap = mapOf(tgt.area);
  if (tMap !== curA.id) {
    const gates = G.stations.filter(s => s.type === 'gate' && s.area === curA.id);
    const gt = gates.find(s => GATE_TO[s.to] === tMap) || gates.find(s => GATE_TO[s.to] === 'town') || gates[0];
    return gt && { x: gt.x, y: gt.y, label: gt.label, area: curA.id };
  }
  const room = AREA[tgt.area];
  return room && { x: room.doorPt.x, y: room.doorPt.y + .3, label: tgt.label + ' (ประตู)', area: curA.id };
}
function drawGuide(X, Y, t) {
  if (!guide) return;
  const m = P.get(myId); if (!m) return;
  const tg = nextHop(m, guide); if (!tg) { guide = null; paintNav(); return; }
  const d = Math.hypot(tg.x - m.x, tg.y - m.y);
  if (tg.final && d < 2) { const here = guide.here || guide.onboarding; guide = null; paintNav(); placeLog(); if (!here) { FX.play('ding'); toast('ถึงแล้ว! กดปุ่มใหญ่ได้เลย', '📍'); } return; }   // already standing there: the glowing button says it, no extra notice
  wayArrow(m, tg, X, Y, t);
}
// the big yellow arrow round the player + a pulsing ring on the spot (also used by drawMisGuide indoors)
let wayT = -1e9; const wayOn = () => performance.now() - wayT < 400;   // while it shows, notices keep off the arrow and the distance under your feet (placeNotices, popSelf)
const wayMark = () => { const on = wayOn(); wayT = performance.now(); if (!on && $('#notices').firstChild) placeLogSoon(); };   // (called by every arrow round the player: this one and the small blue one of a job, drawMisGuide)
function wayArrow(m, tg, X, Y, t) {
  wayMark();
  const dx = tg.x - m.x, dy = tg.y - m.y, d = Math.hypot(dx, dy);
  const a = Math.atan2(dy, dx), cx = m.rx * TS + X, cy = m.ry * TS + Y, r = TS * 1.15 + Math.sin(t / 180) * 4;
  ctx.save(); ctx.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); ctx.rotate(a);
  ctx.fillStyle = '#ffc94d'; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(TS * .42, 0); ctx.lineTo(-TS * .24, -TS * .3); ctx.lineTo(-TS * .1, 0); ctx.lineTo(-TS * .24, TS * .3); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  const gx = tg.x * TS + X, gy = tg.y * TS + Y;
  ctx.strokeStyle = `rgba(255,201,77,${.55 + .45 * Math.sin(t / 160)})`; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(gx, gy + TS * .15, TS * 1.2, TS * .6, 0, 0, 7); ctx.stroke();
  { const by = gy - TS * .75 - Math.abs(Math.sin(t / 220)) * TS * .3, w = TS * .34;   // a bouncing pointer over the spot: seen even while a notice covers the arrow at your feet
    ctx.fillStyle = '#ffc94d'; ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(gx, by + w); ctx.lineTo(gx - w, by - w * .5); ctx.lineTo(gx - w * .36, by - w * .5); ctx.lineTo(gx - w * .36, by - w * 1.5); ctx.lineTo(gx + w * .36, by - w * 1.5); ctx.lineTo(gx + w * .36, by - w * .5); ctx.lineTo(gx + w, by - w * .5); ctx.closePath(); ctx.stroke(); ctx.fill(); }
  if (!dlgQ) sign(`📍 ${tg.label} · ${Math.round(d)} ม.`, cx, cy + TS * (1.05 + .8 * Math.max(0, Math.sin(a))), { size: TS * .3, bg: 'rgba(255,201,77,.95)', color: '#222' });   // (lower while the arrow points down: it used to lie on the arrow)
}

