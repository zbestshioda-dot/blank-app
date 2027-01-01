'use strict';
/* 🐓 Uncle Khan, hired to look after the hens (1 Jan, user ask: one more helper like the picker in picker.js). Hired in the window of the hens (HAND in server/hens.js, money and eggs in town_hens.js); by day he walks about in front of the coop with the hens,
   worked out from the clock, so everybody sees him at the same spot; at night he is home. (part of game.js: `//#part henhand.js`) Test tools/henhand.test.js */
const HHD = { a: null, said: -1, fig: { id: 'hhand', npc: 1, name: 'ลุงขัน', g: 'm', of: 'farmer', lk: { hair: 'silver', shirt: 'green', pants: 'brown' }, hd: 'hhhen', hh: 1, dz: [], ox: 0, oy: 0, bubble: '', bt: 0 } }, HH_T = 9;   // (a hen rides on his head)
function hhHat() { const i = hnImg('hens'); if (HELD_IMG.has('hhhen')) return true; if (!hnOk(i)) return false; const c = document.createElement('canvas'); c.width = 144; c.height = 168; c.getContext('2d').drawImage(i, 0, HN_ROW.w * 168, 144, 168, 0, 0, 144, 168); HELD_IMG.set('hhhen', { im: Object.assign(c, { naturalWidth: 144, naturalHeight: 168 }) }); return true; }
const HH_BUB = ['เอ้กอี๊เอ้กเอ้ก!', 'อย่าจิกรองเท้าลุง', 'ตัวนั้นเดินเหมือนป้าสอย', 'ลุงขันเองนะ ไม่ใช่ไก่', 'ใครกินข้าวโพดลุงไป'];
const HH_LINES = ['ลุงชื่อขัน เพราะตื่นก่อนไก่ทุกวัน ไก่ยังต้องถามเวลาจากลุง', 'เมื่อเช้าลุงขันผิดคีย์ ไก่ทั้งเล้าหันมามองเลย', 'ไก่ตัวนี้มันจำชื่อคุณได้นะ แต่มันเรียกผิดเป็นชื่อลุง', 'ป้าสอยบอกว่าลุงเสียงดังกว่าไก่ ลุงถือเป็นคำชม'];
const hhLeft = () => { const t = wd?.houses?.[me.house]?.[18]?.[2] || 0; return Math.max(t, HNZ.v?.hp?.[0] || 0) - (Date.now() + clockOff); };
const hhFace = () => charFace(HHD.fig) || 'assets/items2/r_egg.webp';
// the row of the hens' window
function hhRow(V) {
  const g = G.henB.hand, left = V.hp ? V.hp[0] - (Date.now() + clockOff) : 0, on = left > 0, full = left > (g.max - 1) * 864e5;
  return `<div class="ybH${on ? ' on' : ''}"><img src="${hhFace()}" alt=""><div><b>${on ? `ลุงขันดูแลอยู่ อีก ${gzLeft(left)}` : 'จ้างลุงขัน คนเลี้ยงไก่'}</b><small>${on ? V.hp[1] ? `รอบนี้เก็บไข่ให้แล้ว ${V.hp[1]} ฟอง` : 'ให้อาหารไก่แล้ว พรุ่งนี้ตีห้าเก็บไข่ให้' : 'ให้อาหารไก่และเก็บไข่เข้ากระเป๋าให้ทุกเช้า แม้ตอนคุณไม่อยู่ รวมค่าอาหารแล้ว'}</small></div>${full ? '' : `<div class="fkBt">${B(on ? `ต่อ 1 วัน ${money(g.price)}` : `จ้าง 1 วัน ${money(g.price)}`, { t: 'hen', op: 'hire' }, '', hnLow(g.price))}</div>`}</div>`;
}
function hhEnts(ents, vis) {
  const m = P.get(myId), A = m && areaOf(m.x, m.y), q = A?.yard && wd?.houses?.[A.house]?.[18], hr = hourNow(), t = (Date.now() + clockOff) / 1000; HHD.a = null;
  if (!q || !(q[2] > t * 1000) || hr >= 20 || hr < 5 || !HNY.L.length || !HNY.key.startsWith(A.id)) return;   // (HNY.L = the free spots in front of the coop: hnEnts)
  if (!hhHat()) return; const S = HNY.L, n = Math.floor(t / HH_T), at = k => S[Math.floor(anRnd(k, 11) * S.length)], a = at(n - 1), b = at(n), d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = Math.min(1, (t / HH_T - n) * HH_T / Math.max(.1, d / 1.3)), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, p = HHD.fig, mv = u < 1, now = performance.now();
  if (!vis(x, y, 3)) return; HHD.a = { x, y, house: A.house }; const near = Math.hypot(m.x - x, m.y - y);
  if (HHD.said !== n && !mv && near < 6) { HHD.said = n; if (n % 3 === 1) { p.bubble = tr(HH_BUB[Math.floor(anRnd(n, 13) * HH_BUB.length)]); p.bt = now + 3800; } }
  const D = mv ? [b[0] - a[0], b[1] - a[1]] : near < 2 ? [m.x - x, m.y - y] : [0, 1];
  Object.assign(p, { rx: x, ry: y, x: x + (mv ? .1 : 0), y, f: Math.round((Math.atan2(D[1], D[0]) + Math.PI) / (Math.PI / 4)) % 8 }); ents.push([y + .02, 4, p]);
}
function hhTap(wx, wy) {
  const a = HHD.a, m = P.get(myId); if (!a || !m || heldTool || Math.abs(a.x - wx) > .5 || wy > a.y + .1 || wy < a.y - 2) return false; FX.play('click');
  if (Math.hypot(a.x - m.x, a.y - m.y) > 3) { autoNav = false; walkTo(a.x, a.y + .9); return true; }
  const mine = a.house === me.house, ch = [{ label: 'ไว้คุยกันใหม่', fn: () => dialogClose() }]; if (mine) ch.unshift({ label: 'ดูเล้าไก่', cls: 'big primary', fn: () => { dialogClose(); openPanel({ kind: 'hens' }); } });
  dialog({ name: 'ลุงขัน', npc: 'hhand', lines: [HH_LINES[Math.floor(Math.random() * HH_LINES.length)], mine ? `ลุงอยู่ช่วยได้อีก ${gzLeft(hhLeft())}` : 'มาเที่ยวเหรอ ดูได้ แต่ไข่มีเจ้าของแล้วนะ'], choices: ch }); return true;
}
