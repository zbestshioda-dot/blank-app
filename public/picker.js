'use strict';
/* 🧺 ป้าสอย, the hired picker (30 Dec, user ask: hired the way พี่เปื่อย is). Hired at the garden bed (slvPick in soilview.js; rules server/town_picker.js); until her time is up she walks that yard with a basket on her head,
   the same round as พี่เปื่อย but from its other end (gzStops / gzAt in gardzombie.js), so everybody sees her at the same spot. What is ripe the server puts in the bag, she only shows it. She never says that something is ripe (user-set).
   (part of game.js: the server puts this file back at its `//#part picker.js` line) Test tools/picker.test.js */
const PKR = { a: null, way: null, key: '', said: -1, fig: { id: 'picker', npc: 1, name: 'ป้าสอย', g: 'f', of: 'farmer', lk: { hair: 'silver', shirt: 'red', pants: 'black' }, hd: 'pkbasket', hh: 1, dz: [], ox: 0, oy: 0, bubble: '', bt: 0 } };
const PK_BUB = ['มือไวเป็นที่หนึ่ง', 'ใครแอบกินแตง ป้าเห็นนะ', 'หลังยังดีอยู่ เข่าอีกเรื่อง', 'ข้าวเที่ยงมีหรือยัง', 'ตะกร้านี้แพงกว่ามือถือป้า', 'เก็บเบาๆ เดี๋ยวช้ำ'];
const PK_LINES = ['ป้าเก็บทุกอย่างได้หมด ยกเว้นความลับ', 'พ่อหนุ่มเปื่อยเขาดีนะ แต่ตอนกินข้าวด้วยกัน นิ้วเขาชอบหลุดลงถ้วย', 'สมัยสาวๆ ป้าสอยมะม่วงแชมป์ตำบล 3 ปีซ้อน เลยได้ชื่อนี้มา', 'ตะกร้าอยู่บนหัว ความกังวลก็เลยขึ้นไปไม่ถึง', 'ป้าไม่ชอบอยู่เฉย อยู่เฉยแล้วเข่ามันจะเริ่มเล่าเรื่องเก่า'];
const pkFace = () => charFace(PKR.fig) || 'assets/bld/i_basket.webp', pkTill = h => +(wd?.houses?.[h]?.[19] || 0);
const pkSum = k => !k.n ? 'เดินดูแปลงอยู่ ยังไม่ได้เก็บอะไร' : k.c ? `รอบนี้เก็บแล้ว ${k.n} ชิ้น ขายได้ ${money(k.c)}` : `รอบนี้เก็บแล้ว ${k.n} ชิ้น อยู่ในกระเป๋าของคุณ`;
function pkEnts(ents, vis) {
  const m = P.get(myId), A = m && areaOf(m.x, m.y), h = A?.yard && wd?.houses?.[A.house], t = gzNow(); if (!h || pkTill(A.house) <= t) { PKR.a = null; return; }
  const L = gzStops(A, h), a = { ...gzAt(A, L, t + GZ_T * (L.length - 1) + GZ_T / 2, PKR), house: A.house }, was = PKR.a, p = PKR.fig, now = performance.now(), d = Math.hypot(m.x - a.x, m.y - a.y);
  if (was && !was.sink !== !a.sink && vis(a.x, a.y, 1)) for (const c of ['#7fc24a', '#c9e67a']) FX.burst(a.x, a.y - .6, c, 7);   // the way is closed: gone in a puff of leaves, back at the next bed
  if (!HELD_IMG.has('pkbasket')) HELD_IMG.set('pkbasket', { im: Object.assign(new Image(), { src: 'assets/bld/x_basket.webp' }) });
  PKR.a = a; if (a.sink || !vis(a.x, a.y, 3)) return;
  if (PKR.said !== a.n && !a.mv && d < 6) { PKR.said = a.n; if (a.n % 3 === 1) { p.bubble = tr(gzPick(PK_BUB, (a.n - 1) / 3)); p.bt = now + 4200; } }
  const D = d < 1.5 && !a.mv ? [m.x - a.x, m.y - a.y] : a.mv ? [a.w.q[0] - a.w.p[0], a.w.q[1] - a.w.p[1]] : a.pour >= 0 ? [a.w.c[0] - a.x, 0] : [0, 1];
  Object.assign(p, { rx: a.x, ry: a.y, x: a.x + (a.mv ? .1 : 0), y: a.y, oy: a.pour >= 0 ? Math.abs(Math.sin(now / 170)) * .07 : 0, f: Math.round((Math.atan2(D[1], D[0]) + Math.PI) / (Math.PI / 4)) % 8 });
  ents.push([a.y + .3, 4, p]);
}
function pkNear(m, best, bd) {   // the big button only while the bed needs nothing
  const a = PKR.a; if (!a || a.sink) return null; const d = Math.hypot(a.x - m.x, a.y - m.y), bed = best?.type === 'yfield';
  return d > (bed ? .95 : 1.7) || d >= bd && !bed || bed && (heldTool || heldNow()) ? null : { d, b: { id: 'picker', type: 'picker', icon: '💬', label: 'คุยกับป้าสอย', x: a.x, y: a.y, r: 1.7 } };
}
function pkTap(wx, wy) {
  const a = PKR.a, m = P.get(myId); if (!a || a.sink || !m || heldTool || Math.abs(a.x - wx) > .5 || wy > a.y + .1 || wy < a.y - 2) return false; FX.play('click');
  if (Math.hypot(a.x - m.x, a.y - m.y) > 3) { autoNav = false; walkTo(a.x, a.y + .9); return true; } pkTalk(); return true;
}
function pkTalk() {
  const a = PKR.a; if (!a) return; const mine = a.house === me.house, k = me.pk || {}, left = pkTill(a.house) - gzNow(), g = G.picker, n = Math.floor(Math.random() * 60), ch = [];
  if (mine && left <= (g.max - 1) * 864e5) ch.push({ label: `จ้างต่ออีก 1 วัน ${money(g.price)}`, cls: 'big primary', fn: () => { dialogClose(); send({ t: 'yfarm', op: 'pick' }); } });
  ch.push({ label: 'ไว้คุยกันใหม่', fn: () => dialogClose() });
  dialog({ name: 'ป้าสอย', npc: 'picker', lines: mine ? [pkSum(k), gzPick(PK_LINES, n), `ป้าอยู่ช่วยได้อีก ${gzLeft(left)}`] : ['มาเที่ยวเหรอลูก สวนนี้ป้าดูอยู่ ห้ามแอบชิมนะ', gzPick(PK_LINES, n), 'อยากให้ป้าไปช่วยที่สวน จ้างได้ที่แปลงดินของหนูเอง'], choices: ch });
}
