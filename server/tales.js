'use strict';
// 🦊 two true, one made up (29 Dec, docs/design/neighbours.md): three lines about yourself, one of them a lie; the others pick the one they do not believe. Plain rules. Test tales.test.js
// a.ng.tl = { x: [3 lines], k: the lie, t, n: guesses, w: fooled, bad: [logins who reported it] } · a.ng.tg = { d: day, r: rewards today, s: { whose: which card }, ok, all }
const MIN = 4, LEN = 70, LIVE = 14 * 864e5, PRIZE = 3, SHOW = 5, HIDE = 2;
function put(g, L, k, t, day) {
  if (!Array.isArray(L) || L.length !== 3 || !L.every(x => typeof x === 'string' && [...x].length >= MIN && [...x].length <= LEN) || new Set(L).size < 3) return `เขียนให้ครบ 3 ข้อ ไม่ซ้ำกัน ข้อละ ${MIN} ตัวขึ้นไป`;
  if (![0, 1, 2].includes(k)) return 'เลือกก่อนว่าข้อไหนคือเรื่องหลอก'; if (g.tl && day(g.tl.t) === day(t)) return 'วันนี้เขียนไปแล้ว พรุ่งนี้เปลี่ยนเรื่องใหม่ได้';
  g.tl = { x: L, k, t, n: 0, w: 0, bad: [] }; return '';
}
const open = (c, t) => !!c && t - c.t < LIVE && c.bad.length < HIDE, seen = (g, l, c) => g.tg?.s[l] === c.t;
// one guess at a card: { ok, k, prize } or null (guessed before)
function guess(g, l, c, i, d, fold) {
  if (![0, 1, 2].includes(i) || seen(g, l, c)) return null; const T = g.tg ||= { d, r: 0, s: {}, ok: 0, all: 0 }; if (T.d !== d) { T.d = d; T.r = 0; }
  T.s[l] = c.t; const K = Object.keys(T.s); if (K.length > 150) delete T.s[K[0]]; const ok = i === c.k; T.all++; let prize = 0; if (ok) { T.ok++; if (T.r < PRIZE) { T.r++; prize = 1; } } if (!fold) { c.n++; if (!ok) c.w++; } return { ok, k: c.k, prize };
}
// the townsfolk play too, so that there is always somebody to guess: [id, three lines, the lie]. Only what everybody in town may know, nothing of the stories
const FOLK = [
  ['somjai', ['ตื่นตีสี่ทุกวัน แม้วันที่ร้านปิด', 'ทำขนมชั้นได้เก้าชั้นไม่เคยพลาด', 'ไม่เคยใส่บาตรเลยสักครั้ง'], 2],
  ['dam', ['ซ่อมรถได้โดยฟังแค่เสียงเครื่อง', 'กลัวปลาจนไม่กล้าจับ', 'ชอบลูกชิ้นปิ้งไหม้นิดๆ'], 1],
  ['tonkla', ['เล่นเกมจนลืมกินข้าวมาแล้ว', 'เข้านอนสามทุ่มทุกคืน', 'กินข้าวโพดคั่วแทนข้าวเย็นบ่อยๆ'], 1],
  ['nuan', ['ซื้อผักจากตลาดทุกเช้าเพราะปลูกเองไม่เป็น', 'กินส้มตำเผ็ดกว่าคนทั้งบ้าน', 'คุยกับต้นมะเขือเทศตอนรดน้ำ'], 0],
  ['may', ['มีตุ๊กตาเต็มเตียงจนเกือบไม่มีที่นอน', 'ชอบชาไทยหวานน้อยไม่ใส่น้ำแข็ง และเกลียดของหวาน', 'ลองเสื้อทุกตัวในร้านครบแล้ว'], 1],
  ['choei', ['นั่งหน้าบ้านตัวเดิมมาหลายสิบปี', 'กินลูกชุบได้ทีละกล่อง', 'ออกไปวิ่งรอบเมืองทุกเช้า'], 2],
  ['mprang', ['แลกสติกเกอร์ได้ครบเล่มแล้ว', 'ไม่ชอบลูกโป่งเพราะกลัวแตก', 'ตั้งชื่อให้ตุ๊กตาทุกตัว'], 1],
  ['james', ['ทำการบ้านเสร็จก่อนใครในห้องทุกวัน', 'เก็บค่าขนมไว้ซื้อน้ำอัดลม', 'ซ่อนขนมไว้ในกระเป๋านักเรียน'], 0],
  ['d_restaurant', ['ใส่พริกโดยไม่เคยใช้ช้อนตวง', 'ทำอาหารไม่เป็น จ้างคนอื่นทำทั้งหมด', 'กินส้มตำก่อนเปิดร้านแทบทุกวัน'], 1],
  ['d_balloon', ['เคยเล่นมายากลบนเวที', 'ปล่อยลูกโป่งหลุดมือแล้วเสียดายทั้งวัน', 'อายุยังไม่ถึงสามสิบ'], 2],
];
const folkCard = f => { const x = FOLK.find(q => q[0] === f); return x ? { x: x[1], k: x[2], t: 1, n: 0, w: 0, bad: [] } : null; };
module.exports = { MIN, LEN, LIVE, PRIZE, SHOW, HIDE, FOLK, put, open, seen, guess, folkCard };
