'use strict';
// 🐔 hens and pickling jars at home (a part, how it is joined: server/cmd.js `join`). Rules = hens.js, page = public/henview.js, design docs/design/hens_jars.md. The coop and the jars are garden pieces (hcoop1–3, hjar), moved like any other
const D = require('./data'), { hireMore } = require('./farm'), H = require('./hens')(D.ITEMS, D.ANY);
module.exports = town => {
const {
  addItem, cd, feed, isAdmin, markMe, now, pay, send, stat, toast,
} = town;
const save = a => { a.sd = true; town.dirty = true; town.wdAt = 0; markMe(a); };
function henView(a) {
  const h = a.hen, t = now(); if (!h) return { t: 'hen', lv: 0 }; if (H.wake(a, t)) save(a);
  return { t: 'hen', lv: h.lv, L: h.L, fed: h.fed ? 1 : 0, eggs: h.eggs, j: h.j.map(j => j ? [j[0], H.ready(j, t) ? 1 : 0] : 0), got: h.got, dawn: H.dawn(t), hp: H.helpOn(h, t) ? [h.hp.t, h.hp.n || 0] : 0 };
}
// the house was sold and a new one bought: the hens and jars come along
function again(a) {
  const h = a.hen, F = () => a.furniture || []; if (!h || !a.hown) return; let n = 0; if (!F().includes('hcoop' + h.lv)) { putOut(a, 'hcoop' + h.lv, [0, 2.6, 3.4, 3.8][h.lv], 1); n = 1; }
  h.j.forEach((_, i) => { const k = i ? 'hjar#' + (i + 1) : 'hjar'; if (!F().includes(k)) { putOut(a, k, 1); n = 1; } }); if (n) save(a);
}
const henSend = a => { again(a); if (a.ws) send(a, henView(a)); };
const henOut = h => h?.hen ? [h.hen.lv, h.hen.L.map(x => x[0]).join(''), ...(H.helpOn(h.hen, now()) ? [h.hen.hp.t] : [])] : 0;   // what everybody sees walk about in that yard
// a free spot on the lawn for a new piece: open ground, grass all along its foot, nothing else near. Nowhere = in the storage, the owner puts it out
function spot(a, w, first) {
  const Y = D.YARDS[a.house] || D.YARDS[0], T = Object.values(a.fpos || {}).filter(p => p[0] === town.YARD_FL), X = first ? [17.3 + w / 2, 14.8 - w / 2, 23.5, 8] : [15.5, 14.5, 17, 13, 18.5, 11.5, 20, 10];   // (every yard has the same lawn)
  for (const y of [12.7, 13.7, 15, 17, 19, 21]) for (const x of X) {
    if (!town.yardOpen(a, D.yardZone(x - w / 2, y - .5)) || !town.yardOpen(a, D.yardZone(x + w / 2, y - .5)) || T.some(p => Math.abs(p[1] - x) < w / 2 + 1 && Math.abs(p[2] - y) < 1.6)) continue;
    let ok = 1; for (let q = Math.floor(x - w / 2); ok && q <= x + w / 2; q++) for (const r of [y - 1, y - .1]) if (D.TILES[Y.y + Y.fy + Math.floor(r)]?.[Y.x + Y.fx + q] !== '.') ok = 0;
    if (ok) return [town.YARD_FL, x, y];
  }
  return [0];
}
function putOut(a, k, w, first) { a.furniture = [...(a.furniture || []), k]; a.fpos = { ...(a.fpos || {}), [k]: spot(a, w, first) }; return a.fpos[k][0]; }
const name = id => D.ITEMS[id].name;
function henOp(a, m) {
  const op = m.op, h = a.hen, t = now(); if (!op) return henSend(a); if (!a.hown) return toast(a, 'ต้องมีบ้านของตัวเองก่อน', '🏡', false); if (!cd(a, 'hen', 120)) return;
  if (op === 'start') {
    if (h || !pay(a, H.COOPS[1].price)) return henSend(a); H.start(a, t); const out = putOut(a, 'hcoop1', 2.6, 1); putOut(a, 'hjar', 1); stat(a, 'hens');
    save(a); toast(a, out ? 'เล้าไก่ตั้งอยู่ในสวนแล้ว ไก่ขาวออกไข่รอเก็บ' : 'ได้เล้าไก่แล้ว อยู่ในคลัง เลือกที่วางเองในแต่งบ้าน', '🐔'); return henSend(a);
  }
  if (!h) return henSend(a); H.wake(a, t);
  if (op === 'egg') {
    const r = H.collect(a, Math.floor(+m.i)); if (!r) return henSend(a); if (r[0]) addItem(a, 'r_egg', r[0]); if (r[1]) { addItem(a, 'gold_egg', 1); toast(a, 'ไข่ทองคำ! ลองเอาไปดองดูสิ', '🥚'); if (!isAdmin(a)) feed(`🥚 ไก่ที่บ้านของ ${a.name} ออกไข่ทองคำ`); }
    stat(a, 'eggs', r[0] + r[1]); save(a);
  } else if (op === 'feed') {
    if (h.fed) return henSend(a); if (h.eggs) return toast(a, 'เก็บไข่ก่อน แล้วค่อยให้อาหาร', '🥚', false);
    if (m.pay) { if (!pay(a, H.FEED * h.L.length)) return; } else { const no = (Array.isArray(m.no) ? m.no : []).filter(x => typeof x === 'string').slice(0, 200), u = H.feedOf(a, no); if (!u) return toast(a, 'ผักในกระเป๋าไม่พอ', '🌽', false); for (const id in u) addItem(a, id, -u[id]); }
    h.fed = H.hday(t); save(a); toast(a, 'ไก่อิ่มแล้ว พรุ่งนี้ตีห้ามาเก็บไข่', '🐔');
  } else if (op === 'hire') {   // 🐓 ลุงขัน for one more day
    const on = H.helpOn(h, t), to = hireMore(on ? h.hp.t : 0, t, H.HAND.max); if (!to) return toast(a, `จ้างล่วงหน้าได้ไม่เกิน ${H.HAND.max} วัน`, '🐔', false); if (!pay(a, H.HAND.price)) return;
    h.hp = { ...(h.hp || {}), t: to, n: on ? h.hp.n || 0 : 0 }; toast(a, 'ลุงขันมาแล้ว เรื่องไก่ไว้ใจลุงได้', '🐔'); H.wake(a, t); handIn(a); save(a);
  } else if (op === 'buy') {
    const c = String(m.c); if (!Object.hasOwn(H.HENS, c)) return; if (h.L.length >= H.COOPS[h.lv].n) return toast(a, 'เล้าเต็มแล้ว ขยายเล้าก่อน', '🐔', false); if (!pay(a, H.HENS[c].price)) return;
    H.buy(a, c); if (h.eggs) h.eggs.push([0, 0]); save(a); toast(a, `ได้${H.HENS[c].name}ชื่อ${H.NAMES[h.L.at(-1)[1]]}`, '🐔');
  } else if (op === 'up') {
    const n = h.lv + 1, k0 = 'hcoop' + h.lv, k = 'hcoop' + n; if (!H.COOPS[n] || !pay(a, H.COOPS[n].price)) return; h.lv = n;
    a.furniture = [...(a.furniture || []).filter(x => x !== k0), k]; const p = a.fpos?.[k0]; a.fpos = { ...(a.fpos || {}), [k]: p || [0] }; delete a.fpos[k0];   // save-ok (the bigger coop stands where the old one stood)
    save(a); toast(a, `${H.COOPS[n].name}สร้างเสร็จแล้ว เลี้ยงได้ ${H.COOPS[n].n} ตัว`, '🐔');
  } else if (op === 'jar') {
    const n = h.j.length; if (!H.JARS[n] || !pay(a, H.JARS[n])) return; h.j.push(0); putOut(a, 'hjar#' + (n + 1), 1); save(a); toast(a, 'ได้โอ่งเพิ่มอีกใบ', '🏺');
  } else if (op === 'put') {
    const i = Math.floor(+m.i), L = Array.isArray(m.in) ? m.in.slice(0, H.IN) : []; if (h.j[i] !== 0 || L.length !== H.IN || !L.every(H.fits)) return henSend(a);
    const u = {}; for (const id of L) u[id] = (u[id] || 0) + 1; for (const id in u) if ((a.inv?.[id] || 0) < u[id]) return henSend(a); for (const id in u) addItem(a, id, -u[id]);
    h.j[i] = [L, H.hday(t)]; save(a); toast(a, !h.got[H.brew(L)] && H.brew(L).startsWith('dk_') ? 'ปิดฝาแล้วโอ่งสั่นนิดๆ แปลกจัง พรุ่งนี้มาเปิดดู' : H.near(L, h.got) ? 'กลิ่นคุ้นๆ เหมือนเกือบใช่ เปลี่ยนแค่อย่างเดียว' : 'ปิดฝาโอ่งแล้ว พรุ่งนี้ตีห้ามาเปิด', '🏺');
  } else if (op === 'open') {
    const i = Math.floor(+m.i), j = h.j[i]; if (!H.ready(j, t)) return henSend(a); const id = H.brew(j[0]); h.j[i] = 0; addItem(a, id, H.PER); stat(a, 'jars');
    if (H.SECRET[id]) {
      const fresh = !h.got[id], n0 = Object.keys(h.got).length; h.got[id] = (h.got[id] || 0) + 1;
      if (fresh) { const all = n0 + 1 >= Object.keys(H.SECRET).length, g = H.GEM + (all ? H.ALL : 0); a.gems = (a.gems || 0) + g; toast(a, `สูตรลับ! ${name(id)} ได้ 💎${g}`, '🏺'); if (!isAdmin(a)) feed(`🏺 ${a.name} เปิดโอ่งเจอสูตรลับ ${name(id)}`); }
    }
    send(a, { t: 'henopen', i, id, n: H.PER, sec: H.SECRET[id] ? 1 : 0 }); save(a);
  }
  henSend(a);
}
// 🐓 what ลุงขัน has in his basket goes into the bag: every 3 s while the owner is in town, and as they come in
function handIn(a) {
  const p = a.hen?.hp, e = p?.e || 0, g = p?.g || 0; if (!e && !g) return; p.e = p.g = 0; if (e) addItem(a, 'r_egg', e); if (g) addItem(a, 'gold_egg', g);
  toast(a, `ลุงขันเก็บไข่มาให้ ${e} ฟอง${g ? ` กับไข่ทองคำ ${g} ฟอง` : ''}`, '🥚');
}
function henTick(a, t) { if (!a.hen?.hp || t < (a._hnAt || 0)) return; a._hnAt = t + 3000; const w = H.wake(a, t); if (!w && !a.hen.hp.e && !a.hen.hp.g) return; handIn(a); save(a); henSend(a); }
const henBook = { hand: H.HAND,  coops: H.COOPS, jars: H.JARS, feed: H.FEED, sure: H.SURE, hens: H.HENS, names: H.NAMES, per: H.PER, all: H.ALL, gem: H.GEM, sec: Object.fromEntries(Object.entries(H.SECRET).map(([k, s]) => [k, s.h])) };   // (never what goes in)

return {
  henBook, henOp, henOut, henSend, henTick,
};
};
