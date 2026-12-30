'use strict';
// 🍱 the pinto that goes round (29 Dec, docs/design/neighbours.md): four strangers put one dish and a line each into the same lunch carrier, nobody knows what is in it until the fourth layer is on; then everybody opens it and takes home the dish of the next one.
// Plain rules, kept in town.neigh.pin = { n: last id, L: [{ id, t, lay: [[login or '@townsfolk', name, item, words, when]], h: [login, until] or 0, no: [logins who passed], done, got: [logins], hr: { layer: [logins] } }] }. Test pinto.test.js
const HR = 36e5, LAY = 4, HOLD = 4 * HR, LONE = 8 * HR, KEEP = 7 * 24 * HR, LEN = 80, MAX = 400;   // LONE = nobody free to take it for so long: one of the townsfolk puts a layer on
const fresh = () => ({ n: 0, L: [] }), last = p => p.lay.at(-1)[4], in_ = (p, l) => p.lay.findIndex(x => x[0] === l);
const mine = (P, l) => P.L.filter(p => in_(p, l) >= 0), held = (P, l) => P.L.find(p => !p.done && p.h && p.h[0] === l) || null, get = (P, id) => P.L.find(p => p.id === id) || null;
function start(P, l, n, item, x, t) {
  if (P.L.some(p => !p.done && p.lay[0][0] === l)) return { err: 'ปิ่นโตของคุณยังเดินทางอยู่ รอให้ครบก่อน' }; if (P.L.length >= MAX) return { err: 'ปิ่นโตในเมืองหมดแล้ว ลองใหม่พรุ่งนี้' };
  const p = { id: ++P.n, t, lay: [[l, n, item, x, t]], h: 0, no: [], done: 0, got: [], hr: {} }; P.L.push(p); return { p };
}
const may = (p, l) => !p.done && !p.h && in_(p, l) < 0 && !p.no.includes(l);
const give = (p, l, t) => { p.h = [l, t + HOLD]; };
function fill(p, l, n, item, x, t) { if (p.done || in_(p, l) >= 0 || (p.h ? p.h[0] !== l : l[0] !== '@')) return false; p.lay.push([l, n, item, x, t]); p.h = 0; if (p.lay.length >= LAY) p.done = t; return true; }
const pass = (p, l) => { if (!p.h || p.h[0] !== l) return false; p.no.push(l); p.h = 0; return true; };
// the dish that comes home: the one of the next layer (the last one gets the first). null = not yet, not yours, or taken already
function open(p, l) { const i = in_(p, l); if (!p.done || i < 0 || p.got.includes(l)) return null; p.got.push(l); return p.lay[(i + 1) % p.lay.length][2]; }
function heart(p, l, i) { if (!p.done || in_(p, l) < 0 || !p.lay[i] || p.lay[i][0] === l) return false; const H = p.hr[i] ||= []; if (H.includes(l)) return false; H.push(l); return true; }
// what time does: who sat on it lets it go on, one nobody can take gets a layer from the townsfolk (lone: those), old ones go away
function tick(P, t) {
  const lone = []; for (const p of P.L) { if (p.done) continue; if (p.h && t > p.h[1]) pass(p, p.h[0]); if (!p.h && t - Math.max(last(p), p.wait || 0) > LONE) lone.push(p); }
  P.L = P.L.filter(p => !p.done || t - p.done < KEEP && p.lay.some(x => x[0][0] !== '@' && !p.got.includes(x[0])) || t - p.done < 24 * HR); return lone;
}
// what the townsfolk put in when no player is free: [id, dish, words]
const FOLK = [['somjai', 'kanomchan', 'ขนมชั้นเก้าชั้น นับแล้วครบ'], ['dam', 'grilled_fish', 'ปลาเผาเมื่อเย็น ตกเองกับมือ'], ['nuan', 'somtam', 'ส้มตำใส่พริกไปแค่สิบเม็ดเองลูก'], ['choei', 'bualoy', 'ตาแบ่งให้ครึ่งนึง อีกครึ่งตากินไปแล้ว'], ['tonkla', 'fried_rice', 'ข้าวผัดตอนตีสอง ฝีมือผมเอง'], ['may', 'bk_cupcake', 'แต่งหน้าเค้กเป็นรูปหมีค่ะ ถ้าไม่เบี้ยวนะ'], ['mprang', 'luukchup', 'หนูปั้นเป็นรูปมะม่วง แต่เหมือนก้อนหิน'], ['d_restaurant', 'kaprao', 'กะเพราแบบที่ร้าน ไม่ได้ตวงอะไรทั้งนั้น']];
const dish = it => !!it?.eat && (it.kind === 'meal' || it.kind === 'goods' && it.eat.hunger > 0 && !it.buff && (it.base || 0) >= 24);   // something that was cooked or baked, no medicine, no water
module.exports = { FOLK, dish, LAY, HOLD, LONE, KEEP, LEN, MAX, fresh, mine, held, get, start, may, give, fill, pass, open, heart, tick, at: in_ };
