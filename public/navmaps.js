'use strict';
// 🧭 navigation across maps (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ navigation across maps
const GATE_TO = { field_in: 'field', town_from_field: 'town', temple_in: 'temple', town_from_temple: 'town', housing_in: 'housing', town_from_housing: 'town', park_in: 'park', town_from_park: 'town' };
function targetOf(key) {
  if (key && typeof key === 'object') return key;
  if (key === 'bus99' && BUS) return { x: BUS.x, y: BUS.y, label: 'ป้ายรถเมล์หน้าวัด', area: 'town' };
  // Navigation only. Fish spots are excluded from G.stations to keep the water action available.
  if (key === 'pier_l1') return { x: 26, y: 67.2, label: 'ท่าตกปลา (ทะเลสาบ)', area: 'town' };
  if (key === 'pier_s1') return { x: 105, y: 61, label: 'สะพานปลา (ทะเล)', area: 'town' };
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
  const all = (G.stations || []).filter(s => s.type === 'transit'), same = all.filter(s => mapOf(s.area) === here), L0 = same.length ? same : all.filter(s => s.area === 'town'), win = HW.on ? L0.filter(s => s.kind === 'win') : [], L = win.length ? win : L0;   // (taught just now: the motorbike, not the bus)
  const s = L.sort((a, b) => Math.hypot(a.x - from.x, a.y - from.y) - Math.hypot(b.x - from.x, b.y - from.y))[0];
  if (s) setGuide({ x: s.x, y: s.y, label: s.label, area: s.area }, false, true);
}
// 🙋 tap your own character (user-set 12 Dec, replaces the 💼 back-to-work button): walk to work, or to the nearest 🏍️ win / 🚌 bus stop to ride home
function selfMenu() {
  const none = me?.career === 'none', wk = workTarget(me?.career), work = goWork, home = goHome; khDone('self');
  // 🪧 two picture cards: your workplace and your home; under each one where the way leads
  $('#selfMenu')?.remove();
  const m = P.get(myId), T = none ? null : targetOf(wk), A = T && AREA[T.area], at = A?.kind === 'room' ? A.outside || T : T, here = m && mapOf(areaOf(m.x, m.y)?.id), wd0 = m && at && A && mapOf(T.area) === here && !roomOf(m.x, m.y) ? ` · ${Math.round(Math.hypot(at.x - m.x, at.y - m.y))} ม.` : '';
  const wl = none ? 'พี่ฟ้าพาไปสมัคร' : T ? ((A?.kind === 'room' && A.label || T.label || '').replace(/ \(.*\)$/, '')) + wd0 : '';
  const d = document.createElement('div'); d.id = 'selfMenu';
  d.innerHTML = `<b>จะไปไหนดี?</b><div><button type="button" data-a="w"><span style="--ic:url(assets/hud/work.webp?v=d3)${none ? '' : `;--bg:url(${pcJbg(me.career)})`}"></span><strong>${none ? 'หางานแรก' : 'ไปทำงาน'}</strong>${wl ? `<small>${esc(wl)}</small>` : ''}</button><button type="button" data-a="h"><span class="hm"${me.hown ? '' : ' style="--ic:url(assets/hud/home.webp?v=d3)"'}>${me.hown ? mhPic(Math.max(1, me.hown.lv || 1)) : ''}</span><strong>กลับบ้าน</strong><small>${here === 'housing' && me.hown ? 'เดินไปหน้าบ้าน' : 'ขึ้นรถที่ป้ายใกล้สุด'}</small></button></div><button type="button" class="smX" aria-label="ปิด"><svg viewBox="0 0 10 10" aria-hidden="true"><path d="M2 2l6 6M8 2l-6 6"/></svg></button>`;
  const close = () => { d.remove(); removeEventListener('pointerdown', out, true); }, out = e => { if (!d.contains(e.target)) close(); };
  d.onclick = e => { const b = e.target.closest('button'); if (!b) return; FX.play('click'); if (b.dataset.a === 'w') work(); else if (b.dataset.a === 'h') home(); close(); };
  document.body.append(d); bindSpr(d); setTimeout(() => addEventListener('pointerdown', out, true), 0); setTimeout(close, 12000);
}
const QUEST_TARGET = { work: 'office', harvest: 'estate', fish: 'fishclub', buy: 'cstore3', cook: 'kitchen', treat: 'hospital', deliver: 'rider', sell: 'market', eat: 'restaurant', sit: 'seatbSW', study: 'school', play: 'arcade' };
const questTgt = t => QUEST_TARGET[t] || (t.startsWith('job_') ? workTarget(t.slice(4)) : null);
const nbHintOff = () => { $('#stick')?.classList.remove('nbHint', 'any'); if (JOYHINT) { JOYHINT = false; joyFixShow(); } };
function nbStickHint() { if (nbMoved) return; JOYHINT = !JOYFIX; joyFixShow(); $('#stick')?.classList.add('nbHint'); $('#stick')?.classList.toggle('any', JOYHINT); setTimeout(nbHintOff, 25000); }
function setGuide(key, quiet, auto) {
  const g = targetOf(key); if (!g) return;
  guide = g; autoNav = !!auto; autoPath = null;
  if ((g.label === 'เจ้าหน้าที่' || g.label === window.tr?.('เจ้าหน้าที่')) && STAFF_AT[key]) g.label = STAFF_AT[key].short;
  { const m0 = P.get(myId); if (m0 && !g.player && g.x != null && Math.hypot(m0.x - g.x, m0.y - g.y) < Math.min(1.6, typeof key === 'string' && STN(key)?.r || 1.6)) { quiet = true; autoNav = false; g.here = 1; } }   // already there: no walking notice
  if (!quiet) { toast(auto ? `กำลังเดินไป ${g.label} (ขยับจอยเพื่อหยุดเดินเอง)` : `นำทางไป ${g.label} — เดินตามลูกศรสีเหลือง (แตะป้ายบนหัวเพื่อยกเลิก)`, '📍'); FX.play('notice'); }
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
  if (tg.final && d < 2 && !(autoNav && !autoPath)) {   // (a walk just asked for is planned first: else a tap from 1.3–2 tiles away did nothing · 28 Dec)
    const here = guide.here || guide.onboarding; guide = null; paintNav(); placeLog(); if (!here) { FX.play('ding'); toast('ถึงแล้ว! กดปุ่มใหญ่ได้เลย', '📍'); } return; }   // already standing there: the glowing button says it, no extra notice
  wayArrow(m, tg, X, Y, t, !guide.alms); navTell(tg, d);
}
// the big yellow arrow round the player + a pulsing ring on the spot (also used by drawMisGuide indoors)
let wayT = -1e9; const wayOn = () => performance.now() - wayT < 400;   // while it shows, notices keep off the arrow and the distance under your feet (placeNotices, popSelf)
const wayMark = () => { const on = wayOn(); wayT = performance.now(); if (!on && $('#notices').firstChild) placeLogSoon(); };   // (called by every arrow round the player: this one and the small blue one of a job, drawMisGuide)
// one arrowhead for every way sign: folded in the middle, a light and a dark half (gold = the way you asked for, blue = your job's next step)
const WAY_GOLD = ['#ffe08a', '#e2a02f'], WAY_BLUE = ['#a9d8ff', '#4d93d8'];
function wayHead(x, y, a, k, C) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.lineJoin = 'round';
  const half = s => { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(-k * .58, s * k * .7); ctx.lineTo(-k * .24, 0); ctx.closePath(); };
  ctx.strokeStyle = '#3a2210'; ctx.lineWidth = Math.max(3, k * .26); for (const s of [-1, 1]) { half(s); ctx.stroke(); }
  const up = Math.cos(a) >= 0 ? -1 : 1; for (const s of [-1, 1]) { ctx.fillStyle = C[s === up ? 0 : 1]; half(s); ctx.fill(); }   // (the light always falls from above)
  ctx.restore();
}
// `plate` = the plate over your head names the place, so nothing is written at your feet
function wayArrow(m, tg, X, Y, t, plate) {
  wayMark(); if (townMotion.matches) t = 0;
  const dx = tg.x - m.x, dy = tg.y - m.y, d = Math.hypot(dx, dy);
  const a = Math.atan2(dy, dx), cx = m.rx * TS + X, cy = m.ry * TS + Y, r = TS * 1.15 + Math.sin(t / 220) * 3;
  wayHead(cx + Math.cos(a) * r, cy + Math.sin(a) * r, a, TS * .4, WAY_GOLD);
  const gx = tg.x * TS + X, gy = tg.y * TS + Y, q = (t / 1500) % 1, ring = (k, al) => { ctx.globalAlpha = al; ctx.beginPath(); ctx.ellipse(gx, gy + TS * .15, TS * 1.1 * k, TS * .52 * k, 0, 0, 7); };
  ctx.save(); ctx.fillStyle = '#ffd873'; ring(.8, .22); ctx.fill(); ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 5; ring(.8, .55); ctx.stroke(); ctx.strokeStyle = '#ffd873'; ctx.lineWidth = 2.5; ring(.8, 1); ctx.stroke(); ring(.8 + q * .3, 1 - q); ctx.stroke();
  { const by = gy - TS * .05 - Math.abs(Math.sin(t / 320)) * TS * .16, w = TS * .3, hy = by - w * 1.55;   // a map pin standing on the spot: seen even while a notice covers the arrow at your feet
    ctx.globalAlpha = 1; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(gx, by); ctx.quadraticCurveTo(gx - w * .25, by - w * .55, gx - w * .84, hy + w * .55); ctx.arc(gx, hy, w, Math.PI * .815, Math.PI * .185); ctx.quadraticCurveTo(gx + w * .25, by - w * .55, gx, by); ctx.closePath();
    ctx.strokeStyle = '#3a2210'; ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#d8452f'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = 'rgba(70,10,5,.28)'; ctx.fillRect(gx + w * .25, hy - w * 2, w, w * 4); ctx.restore();
    ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(gx, hy, w * .42, 0, 7); ctx.fill(); }
  ctx.restore();
  if (!dlgQ && !plate) sign(`${tg.label} · ${Math.round(d)} ม.`, cx, cy + TS * (1.05 + .8 * Math.max(0, Math.sin(a))), { size: TS * .28, bg: 'rgba(58,34,16,.94)', border: '#e2b25a', color: '#fff0cf' });   // (lower while the arrow points down: it used to lie on the arrow)
}
// 📍 the plate over your head: where to, how far, ✕ = stop. Indoors or on another map it also says which door comes first
let navSay = '';
function navTell(tg, d) {
  const e = $('#navX i'); if (!e) return; const far = `${Math.round(d)} ม.`, via = tg.final || !guide?.label || tg.label.startsWith(guide.label) ? '' : tg.label, s = via ? `${via} ${far}` : far;
  if (navSay !== s || !e.firstChild) { navSay = s; e.textContent = tr(s); }
}
// ✨ the way you walk by itself: small gold marks running along it, none under your feet
function wayTrail(m, pts, X, Y, t) {
  const L = [[m.rx, m.ry], ...pts], gap = .62, run = townMotion.matches ? 0 : (t / 900) % 1 * gap; let at = 0, next = run + gap, all = 0;
  for (let i = 1; i < L.length; i++) all += Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]);
  ctx.save(); ctx.lineCap = ctx.lineJoin = 'round';
  for (let i = 1; i < L.length; i++) {
    const [x0, y0] = L[i - 1], ax = L[i][0] - x0, ay = L[i][1] - y0, n = Math.hypot(ax, ay); if (n < .01) continue;
    for (; next <= at + n; next += gap) {
      const q = (next - at) / n, x = (x0 + ax * q) * TS + X, y = (y0 + ay * q) * TS + Y; if (x < -20 || y < -20 || x > innerWidth + 20 || y > innerHeight + 20) continue;
      const al = Math.min(1, Math.max(0, (next - 1.35) / .6), Math.max(0, (all - next) / .5)); if (al <= 0) continue;
      const u = ax / n, v = ay / n, k = TS * .11; ctx.globalAlpha = al; ctx.beginPath(); ctx.moveTo(x - u * k - v * k * 1.2, y - v * k + u * k * 1.2); ctx.lineTo(x + u * k * .6, y + v * k * .6); ctx.lineTo(x - u * k + v * k * 1.2, y - v * k - u * k * 1.2);
      ctx.strokeStyle = 'rgba(58,34,16,.75)'; ctx.lineWidth = Math.max(5, TS * .13); ctx.stroke(); ctx.strokeStyle = '#ffd873'; ctx.lineWidth = Math.max(2.5, TS * .065); ctx.stroke();
    }
    at += n;
  }
  ctx.restore();
}

