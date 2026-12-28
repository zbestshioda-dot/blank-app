'use strict';
/* 🧟 พี่เปื่อย, the hired gardener (28 Dec, user ask: a zombie). Hired at the garden bed (GARD in server/farm.js, gardHire in town_rooms.js); until his time is up he lives in that yard:
   shuffles from cell to cell with the can, sinks into the ground where the way is closed, says silly things, can be spoken to. Everybody in the yard sees him at the same spot (worked out from the clock).
   He never says that something is ripe (user-set). Pictures: tools/gard_zombie.py → bump GZ_V. Test tools/gardzombie.test.js
   (part of game.js: the server puts this file back at its `//#part gardzombie.js` line) */
const GZ_V = 1, GZ_T = 15000, GZ_SPEED = 1.15, GZ_POUR = 2600, GZ_SINK = 700, GZ = { a: null, way: null, key: '', img: null, list: null, lk: '', bub: { id: -77, bubble: '', bt: 0 }, said: 0 };
const GZ_BUB = ['หมอง... เอ๊ย น้ำ', 'น้ำ... น้ำ... น้ำ...', 'แดดดี ผิวเปื่อยกำลังสวย', 'ใครเห็นนิ้วก้อยผมบ้าง', 'ผักไม่หนีเวลาผมเดินไปหา', 'ฮือออ... หญ้าจั๊กจี้เท้า', 'ผมกินมังฯ แล้วนะ', 'ดินนุ่มดี น่านอน'];
const GZ_LINES = ['เมื่อก่อนผมไล่กัดคน ตอนนี้ผมไล่รดน้ำ เหนื่อยเท่ากันแต่มีคนยิ้มให้', 'ผมเดินช้า แต่ผักโตช้ากว่าผมอีก เลยเข้ากันได้ดี', 'หมวกใบนี้ป้าแถวนี้ให้มา แกบอกว่าแดดแรงแล้วผมจะเหม็น', 'ดอกไม้บนหมวกปลูกเอง รากอยู่ข้างในหัวผมนี่แหละ', 'กลางคืนผมไม่นอนนะ นอนไปแล้วรอบนึง พอแล้ว', 'ผมเคยอยากกินสมอง ตอนนี้ชอบกะหล่ำ หน้าตาคล้ายกันดี'];
const GZ_FIVE = ['แปะ! ...อ้าว มือหลุด ขอคืนด้วยครับ', 'แปะ! ...เบาๆ หน่อย ไหล่ผมเพิ่งเย็บ', 'แปะ! ...มือคุณอุ่นจัง ลืมไปแล้วว่ามันเป็นแบบนี้'];
const gzNow = () => Date.now() + clockOff, gzPick = (L, n) => L[((n % L.length) + L.length) % L.length], gzTill = h => +(wd?.houses?.[h]?.[17] || 0);
const gzFace = () => `<img src="assets/gardz_h.webp?v=${GZ_V}" alt="">`;
const gzLeft = ms => { const h = Math.ceil(ms / 36e5); return h >= 48 ? `${Math.floor(h / 24)} วัน` : `${h} ชม.`; };
// the cells of a yard in the order he sees to them: row by row, there and back, about ten stops a round
function gzStops(A, h) {
  const k = A.id + '|' + h[2].length + '|' + JSON.stringify(h[9] || 0); if (GZ.lk === k && GZ.src === h[7]) return GZ.list;
  const C = []; for (const o of h[2]) { if (!G.shop.furniture[fbase(o)]?.tile) continue; const p = furnPos(h, o); if (p && p[0] === 9) C.push([yX(A) + Math.floor(p[1]) + .5, yY(A) + Math.round(p[2]) - .5]); }
  C.sort((a, b) => a[1] - b[1] || (Math.floor(a[1]) % 2 ? b[0] - a[0] : a[0] - b[0]));
  const st = Math.max(1, Math.ceil(C.length / 10)), L = C.filter((c, i) => i % st === 0); GZ.lk = k; GZ.src = h[7];
  if (L.length < 2) { const s = A.spawn || STN('ygate' + A.house), [x, y] = L[0] || [s.x, s.y - 3]; L.push([x + 2.6, y, 1]); if (L.length < 2) L.unshift([x - 1.6, y, 1]); }   // one cell only, or none left: he strolls beside it (1 = nothing to water)
  return GZ.list = L;
}
const gzStop = (L, n) => { const m = 2 * L.length - 2, i = ((n % m) + m) % m; return L[i < L.length ? i : m - i]; };
// where he stands for a cell: one step to its left looking right, else to its right; and whether the way there is open
function gzStand(A, c) { const ok = (x, y) => yzOpen(A.house, yZone(x - yX(A), y - yY(A))) && !blockedAt(x, y); return ok(c[0] - .95, c[1] + .3) || !ok(c[0] + .95, c[1] + .3) ? [c[0] - .95, c[1] + .3, 1] : [c[0] + .95, c[1] + .3, -1]; }
function gzWay(A, L, n) {
  const k = GZ.lk + '|' + n; if (GZ.key === k) return GZ.way; const c = gzStop(L, n), p = gzStand(A, gzStop(L, n - 1)), q = gzStand(A, c), d = Math.hypot(q[0] - p[0], q[1] - p[1]);
  let open = d / GZ_SPEED * 1000 < GZ_T - GZ_POUR - 2500; for (let i = 1, m = Math.ceil(d / .4); open && i < m; i++) if (blockedAt(p[0] + (q[0] - p[0]) * i / m, p[1] + (q[1] - p[1]) * i / m)) open = false;
  GZ.key = k; return GZ.way = { p, q, c, d, open, walk: open ? d / GZ_SPEED * 1000 : GZ_SINK * 2 };
}
// { x, y, dir, mv, sink 0–1, pour 0–1 or -1 } at time t
function gzAt(A, L, t) {
  const n = Math.floor(t / GZ_T), u = t - n * GZ_T, w = gzWay(A, L, n), { p, q } = w;
  if (u < w.walk) {
    if (!w.open) { const a = u < GZ_SINK, s = a ? p : q; return { x: s[0], y: s[1], dir: 'down', mv: 0, sink: a ? u / GZ_SINK : 2 - u / GZ_SINK, pour: -1, n, w }; }
    const f = u / w.walk, dx = q[0] - p[0], dy = q[1] - p[1]; return { x: p[0] + dx * f, y: p[1] + dy * f, dir: Math.abs(dx) > Math.abs(dy) * .8 ? dx > 0 ? 'right' : 'left' : dy > 0 ? 'down' : 'up', mv: 1, sink: 0, pour: -1, n, w };
  }
  const r = u - w.walk, dry = !w.c[2] && wd?.ev?.id !== 'rain';   // (in the rain he just enjoys it)
  return { x: q[0], y: q[1], dir: dry && r < GZ_POUR + 500 ? q[2] > 0 ? 'right' : 'left' : 'down', mv: 0, sink: 0, pour: dry && r < GZ_POUR ? r / GZ_POUR : -1, n, w };
}
function gzEnts(ents, vis) {
  const m = P.get(myId), A = m && areaOf(m.x, m.y), h = A?.yard && wd?.houses?.[A.house], t = gzNow(); if (!h || gzTill(A.house) <= t) { GZ.a = null; return; }
  if (!GZ.img) late(() => { GZ.img = Object.assign(new Image(), { src: 'assets/gardz.webp?v=' + GZ_V }); }), GZ.img ||= new Image();
  const a = GZ.a = { ...gzAt(A, gzStops(A, h), t), house: A.house, hop: GZ.a?.hop || 0 }, B = GZ.bub, now = performance.now(), d = Math.hypot(m.x - a.x, m.y - a.y); if (!vis(a.x, a.y, 3)) return;
  if (GZ.said !== a.n && a.pour < 0 && !a.mv && !a.sink && d < 6) { GZ.said = a.n; if (a.n % 3 === 0) { B.bubble = tr(gzPick(GZ_BUB, a.n / 3)); B.bt = now + 4200; } }   // a word at every third stop
  if (d < 1.5 && !a.mv && a.pour < 0 && !a.sink) a.dir = Math.abs(m.x - a.x) > Math.abs(m.y - a.y) ? m.x > a.x ? 'right' : 'left' : m.y > a.y ? 'down' : 'up';   // he looks at you
  ents.push([a.y + .02, 41, { draw(X, Y) { gzDraw(a, X, Y); } }]);
}
function gzDraw(a, X, Y) {
  const im = GZ.img; if (!im?.complete || !im.naturalWidth) return; const px = a.x * TS + X, k = TS * 1.7 / 96, w = 120 * k, h = 124 * k, now = performance.now(), hop = a.hop > now ? Math.abs(Math.sin((a.hop - now) / 110)) * TS * .16 : 0, py = a.y * TS + Y - hop;
  const row = { down: 0, up: 1, left: 2, right: 2 }[a.dir], f = a.mv ? [0, 1, 0, 2][Math.floor(now / 230) % 4] : 0, s = Math.min(1, a.sink), vis = 121 * (1 - s), sm = ctx.imageSmoothingEnabled;
  if (s < .8) { ctx.fillStyle = 'rgba(20,14,40,.24)'; ctx.beginPath(); ctx.ellipse(px, a.y * TS + Y, TS * .34, TS * .12, 0, 0, 7); ctx.fill(); }
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(px, py); if (a.dir === 'left') ctx.scale(-1, 1); if (a.mv) ctx.rotate(Math.sin(now / 230) * .035);
  if (vis > 1) ctx.drawImage(im, (row * 3 + f) * 120, 0, 120, vis, -60 * k, -vis * k, w, vis * k);
  const can = row === 2 && !s && ftOk('can_pour_' + (a.pour < 0 ? 0 : a.pour < .12 || a.pour > .92 ? 1 : 2));   // the can in his two hands
  if (can) { ctx.save(); ctx.translate(25 * k, -41 * k); ctx.rotate(a.pour < 0 ? -.1 : .12); const z = TS / 32 * .82; ctx.drawImage(can, -3 * z, -5 * z, can.naturalWidth * z, can.naturalHeight * z); ctx.restore(); }
  if (s > 0) for (let i = 0; i < 9; i++) { const q = i / 9 * 6.28; ctx.fillStyle = i % 2 ? '#8a4b2a' : '#b9713f'; ctx.fillRect(Math.cos(q) * TS * .36 - TS * .05, Math.sin(q) * TS * .12 - (i * 37 % 5) * TS * .03 - TS * .04, TS * .11, TS * .09); }   // the hole he goes through
  ctx.restore(); ctx.imageSmoothingEnabled = sm;
  if (a.pour > .1 && a.pour < .95) {   // the water, from the spout onto the cell
    const v = a.dir === 'left' ? -1 : 1, sx = px + v * TS * .86, sy = py - TS * .56, ex = a.w.c[0] * TS + X, ey = (a.w.c[1] + .15) * TS + Y, z = Math.max(2, Math.round(TS / 16));
    for (let i = 0; i < 7; i++) { const e = (now / 520 + i / 7) % 1; ctx.fillStyle = i % 3 ? '#8fd8ff' : '#e6f9ff'; ctx.fillRect(Math.round(sx + (ex - sx) * e + ((i * 29) % 7 - 3) * TS * .045 * e), Math.round(sy + (ey - sy) * e * e), z, z * 1.4 | 0); }
    for (let i = 0; i < 6; i++) { const e = (now / 600 + i / 6) % 1, q = i * 2.4; ctx.globalAlpha = 1 - e; ctx.fillStyle = '#bfeaff'; ctx.fillRect(Math.round(ex + Math.cos(q) * TS * .34 * e), Math.round(ey + Math.sin(q) * TS * .15 * e - Math.sin(e * 3.14) * TS * .12), z, z); } ctx.globalAlpha = 1;
  }
}
const gzHides = (x, y) => !!GZ.a && !GZ.a.sink && Math.abs(x / TS - GZ.a.x) < 1.7 && y / TS > GZ.a.y - 2.2 && y / TS < GZ.a.y - .2;
// his name and what he says: over the time signs of the crops
function gzTag(X, Y) {
  const a = GZ.a, m = P.get(myId); if (!a || a.sink || !m) return; const d = Math.hypot(m.x - a.x, m.y - a.y), px = a.x * TS + X, y = a.y * TS + Y - TS * 1.98; let top = y;
  if (d < 3.4) { sign('พี่เปื่อย · คนสวน', px, y, { size: TS * .23, bg: 'rgba(48,74,44,.88)', color: '#eaffd8' }); top = y - TS * .24; }
  if (GZ.bub.bubble && performance.now() < GZ.bub.bt) chatOnly(GZ.bub, px, top, performance.now());
}
// speaking to him: a tap; the big button only while nothing in the bed needs it
function gzNear(m, best, bd) {
  const a = GZ.a; if (!a || a.sink) return null; const d = Math.hypot(a.x - m.x, a.y - m.y), bed = best?.type === 'yfield';
  return d > (bed ? .95 : 1.7) || d >= bd && !bed || bed && (heldTool || heldNow()) ? null : { d, b: { id: 'gardz', type: 'gardz', icon: '💬', label: 'คุยกับพี่เปื่อย', x: a.x, y: a.y, r: 1.7 } };
}
function gzTap(wx, wy) {
  const a = GZ.a, m = P.get(myId); if (!a || a.sink || !m || heldTool || Math.abs(a.x - wx) > .5 || wy > a.y + .1 || wy < a.y - 1.6) return false; FX.play('click');
  if (Math.hypot(a.x - m.x, a.y - m.y) > 3) { autoNav = false; walkTo(a.x, a.y + .9); return true; } gzTalk(); return true;
}
const gzDlg = c => { if (c.dataset.dlg !== 'gardz') return false; const im = GZ.img, g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.clearRect(0, 0, 84, 84); if (im?.naturalWidth) g.drawImage(im, 18, 2, 84, 84, 0, 0, 84, 84); return true; };
// what he has to report: only what he can see to himself (what is empty, what grows), never what is ready
function gzReport(h) {
  const cr = h[10] || {}, bed = h[2].filter(k => G.shop.furniture[fbase(k)]?.tile), grow = bed.filter(k => cr[k]?.[1] > gzNow()).length, no = bed.filter(k => !cr[k]).length;
  return !bed.length ? 'ไม่มีแปลงให้ดูเลย ผมยืนเฉยๆ จนจะงอกเองแล้ว' : no ? `ยังว่างอยู่ ${no} ช่อง หว่านมาเลย เดี๋ยวผมรดน้ำให้ทันที` : grow ? `กำลังโต ${grow} ช่อง รดน้ำครบแล้ว ผมเฝ้าให้เอง` : 'ผมเดินดูมาครบทุกช่องแล้ว';
}
function gzTalk(line) {
  const a = GZ.a, h = a && wd?.houses?.[a.house]; if (!h) return; const mine = a.house === me.house, left = gzTill(a.house) - gzNow(), g = G.gard, n = Math.floor(Math.random() * 60), ch = [];
  if (mine && left <= (g.max - 1) * 864e5) ch.push({ label: `จ้างต่ออีก 1 วัน ${money(g.price)}`, cls: 'big primary', fn: () => { dialogClose(); send({ t: 'yfarm', op: 'gard' }); } });
  ch.push({ label: 'แปะมือ', cls: ch.length ? '' : 'big primary', fn: () => { dialogClose(); if (GZ.a) GZ.a.hop = performance.now() + 900; FX.play('affection'); FX.burst(a.x, a.y - 1, '#ffb3c8', 12); GZ.bub.bubble = ''; gzTalk(gzPick(GZ_FIVE, n)); } });
  ch.push({ label: 'ไว้คุยกันใหม่', fn: () => dialogClose() });
  dialog({ name: 'พี่เปื่อย', npc: 'gardz', lines: line ? [line] : mine ? [gzReport(h), `${gzPick(GZ_LINES, n)}`, `ผมอยู่ช่วยได้อีก ${gzLeft(left)}`] : ['คุณมาเที่ยวเหรอ เดินดีๆ นะ อย่าเหยียบแปลง', gzPick(GZ_LINES, n), 'อยากได้ผมไปอยู่สวนบ้าน จ้างได้ที่แปลงดินของคุณเอง'], choices: ch });
}
