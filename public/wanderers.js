'use strict';
// 🧿 town wanderers: the shaman, the lottery seller, wandering ghosts
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part wanderers.js` line, inside game.js's wrapper)
// 🧿 the black-magic shaman: grumbles his way round the town pavements, shoos anyone who comes close, and knows full well he is an NPC
const SHM_NPC = { id: 'shamanb', of: 'shamanb', g: 'm', lk: { hs: 'm_spiky', hair: '#e8e4de', skin: 'brown' } };
const SHM = { x: 20, y: 33.5, i: 1, wait: 0, f: 0, walk: 0, say: '', st: 0, next: 4, near: 0,
  path: [[20, 33.5], [46, 33.5], [46.4, 34.8], [53.6, 34.8], [54, 33.5], [90, 33.5], [90, 30.5], [62, 30.5], [62, 33.5], [54, 33.5], [53.6, 34.8], [46.4, 34.8], [46, 33.5], [40, 33.5], [40, 30.5], [6, 30.5], [6, 33.5]] };   // round the fountain, not through it
const SHM_MUT = ['เดินวนทางเดิมมากี่รอบแล้วเนี่ย…', 'คนเขียนโค้ดให้ข้าเดินแค่ทางนี้', 'ข้าเป็น NPC รู้ตัวดี อย่ามาสงสาร', 'ของดำ ของขลัง… ไม่มีปุ่มซื้อ', 'มีบทพูดแค่นี้ อย่าหวังมาก',
  'เฟรมเดินข้ามีแค่ 3 เฟรม เศร้า', 'เดี๋ยวก็รีเซ็ตตอนเซิร์ฟรีสตาร์ท', 'ศัตรูข้าคือหมอผีสายขาว… ยังไม่ถูกใส่เกม', 'ข้าเห็นพวกเจ้าคลิกรัว ๆ นะ', 'ฮึ… มนุษย์ผู้เล่น'];
const SHM_SHOO = ['อย่าเข้ามาใกล้! ข้าไม่มีเควสให้', 'ถอยไป… ข้าไม่มีปุ่มคุย', 'เจ้าจะกดข้าทำไม? ข้าไม่มีเมนู', 'ระวัง… ฮิตบ็อกซ์ข้าคำสาปนะ', 'ไปเล่นของเจ้าไป ผู้เล่น'];
function shamanStep(dt) {
  const s = SHM, me0 = P.get(myId), near = me0 && Math.hypot(me0.rx - s.x, me0.ry - s.y) < 2.2, pick = a => a[Math.floor(Math.random() * a.length)], now = performance.now() / 1000;
  if (near && !s.near) { s.say = pick(SHM_SHOO); s.st = now + 3.5; s.next = 7 + Math.random() * 5; s.wait = Math.max(s.wait, 1.2); }
  s.near = near; if ((s.next -= dt) <= 0) { s.say = pick(SHM_MUT); s.st = now + 4; s.next = 8 + Math.random() * 8; }
  if (s.wait > 0) { s.wait -= dt; if (near) s.f = me0.rx < s.x ? 3 : me0.rx > s.x ? 1 : 0; return; }   // glares at whoever came close
  const [tx, ty] = s.path[s.i], dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
  if (d < .05) { s.i = (s.i + 1) % s.path.length; if (Math.random() < .35) s.wait = 2 + Math.random() * 4; return; }
  const st = Math.min(d, .7 * dt); s.x += dx / d * st; s.y += dy / d * st; s.walk += dt * 6;
  s.f = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 0 : 2);   // 0 down, 1 right, 2 up, 3 left
}
// 🎫 the lottery seller: walks the cobbles of the square, calls out now and then; stand by her to buy a ticket
const LTS_NPC = { id: 'lotto', of: 'lotto', g: 'm', lk: { hs: 'f_bun', hair: '#3a2a24', skin: 'light' } };
const LTS = { x: 46.4, y: 28.9, i: 1, wait: 0, f: 0, walk: 0, say: '', st: 0, next: 3, near: 0,
  path: [[46.4, 28.9], [53.6, 28.9], [53.6, 34.8], [46.4, 34.8]] };   // round the fountain in the town square (its jet would hide her closer in)
const LTS_CALL = ['ลอตเตอรี่จ้า งวดนี้เลขสวย!', 'เลขเด็ดมาแล้วจ้า~', 'ซื้อสักใบไหมจ๊ะ ลุ้นรวยกัน', 'ใบละนิดเดียว ฝันใหญ่ได้เลย', 'หวยเมืองออกเร็ว ๆ นี้นะ!'];
function lottoStep(dt) {
  if (obOn()) { LTS.near = 0; LTS.f = 0; return; }   // newcomers on their first goals start right on her way: she waits on the far side of the fountain and does not call
  const s = LTS, me0 = P.get(myId), near = me0 && Math.hypot(me0.rx - s.x, me0.ry - s.y) < 2.2, now = performance.now() / 1000;
  if (near && !s.near) { s.say = 'สวัสดีจ้า ดูเลขก่อนได้นะ'; s.st = now + 3; }
  s.near = near; if ((s.next -= dt) <= 0) { s.say = LTS_CALL[Math.floor(Math.random() * LTS_CALL.length)]; s.st = now + 3.5; s.next = 10 + Math.random() * 10; }
  if (near) { s.f = 0; return; }   // stops and shows her tickets
  if (s.wait > 0) { s.wait -= dt; return; }
  const [tx, ty] = s.path[s.i], dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy);
  if (d < .05) { s.i = (s.i + 1) % s.path.length; if (Math.random() < .4) s.wait = 2 + Math.random() * 3; return; }
  const st = Math.min(d, .6 * dt); s.x += dx / d * st; s.y += dy / d * st; s.walk += dt * 6;
  s.f = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 0 : 2);
}
function drawLotto(X, Y, t) {
  const s = LTS, u = TS, px = s.x * u + X, py = (s.y + .3) * u + Y, h = u * 1.7;
  const still = s.wait > 0 || s.near, view = s.f === 0 ? 'front' : s.f === 2 ? 'back' : 'side';   // 🎫 new-body seller: straw hat, ticket board (lotto sheet)
  drawCharTo(ctx, LTS_NPC, px, py, u * 1.55 / CH_REF, view, still ? 0 : Math.floor(s.walk) % 4, s.f === 3);
  const nm = '🎫 คนขายลอตเตอรี่', fs = Math.max(10, Math.round(u * .26)); ctx.font = `bold ${fs}px 'Kodchasan','Noto Sans Thai',sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const nw = textW(nm) + 14, ny = py - h - fs * .2; ctx.fillStyle = 'rgba(40,30,10,.78)'; ctx.beginPath(); ctx.roundRect(px - nw / 2, ny - fs * .75, nw, fs * 1.5, fs * .75); ctx.fill(); ctx.fillStyle = '#ffe27a'; ctx.fillText(nm, px, ny + 1);
  if (s.say && performance.now() / 1000 < s.st) chatOnly({ bubble: s.say, bt: performance.now() + 1 }, px, py - h - u * .55, t);
}
// 👻 wandering ghosts (the server only sends them to a brahmin or a shaman): a floating sheet that drifts round its spot
let GHOSTS = [];
const GHOST_IMG = new Image(); GHOST_IMG.src = 'assets/ghost_w.webp?v=1';
function drawGhostW(g, X, Y, t) {
  const u = TS, k = g.id * 1.7, ox = Math.sin(t / 1900 + k) * .6, oy = Math.cos(t / 2300 + k) * .3, px = (g.x + ox) * u + X, py = (g.y + oy) * u + Y - u * (.25 + Math.sin(t / 400 + k) * .08), w = u * .7, h = u * .95;
  if (GHOST_IMG.complete && GHOST_IMG.naturalWidth) {   // the painted ghost: 3 floating frames (ping-pong)
    const fr = [0, 1, 2, 1][Math.floor(t / 260 + k) % 4], gh = u * 1.5, gw = gh * 96 / 112;
    ctx.save(); ctx.globalAlpha = .8 + Math.sin(t / 600 + k) * .12; ctx.imageSmoothingEnabled = false; ctx.drawImage(GHOST_IMG, fr * 96, 0, 96, 112, px - gw / 2, py - gh + u * .3, gw, gh); ctx.restore();
    const fs = Math.max(10, Math.round(u * .24)); return sign(`👻 ${g.name}`, px, py - gh + u * .1, { size: fs, bg: 'rgba(60,80,120,.8)' });
  }
  ctx.save(); ctx.globalAlpha = .62 + Math.sin(t / 600 + k) * .12; if (!TOUCH_UI && !ECO && !FX_LOW) { ctx.shadowColor = '#bfe8ff'; ctx.shadowBlur = u * .3; } ctx.fillStyle = '#eef6ff';
  ctx.beginPath(); ctx.moveTo(px - w / 2, py); ctx.arc(px, py - h + w / 2, w / 2, Math.PI, 0); ctx.lineTo(px + w / 2, py);
  for (let i = 3; i >= 0; i--) ctx.quadraticCurveTo(px - w / 2 + (i + .5) * w / 4, py + (i % 2 ? -u * .12 : u * .12) * Math.sin(t / 300 + i), px - w / 2 + i * w / 4, py);
  ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#334'; ctx.beginPath(); ctx.arc(px - w * .17, py - h * .62, u * .06, 0, 7); ctx.arc(px + w * .17, py - h * .62, u * .06, 0, 7); ctx.fill(); ctx.restore();
  const fs = Math.max(10, Math.round(u * .24)); sign(`👻 ${g.name}`, px, py - h - fs * .6, { size: fs, bg: 'rgba(60,80,120,.8)' });
}
