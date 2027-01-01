'use strict';
// 🐔 hens and pickling jars in the home garden (29 Dec, docs/design/hens_jars.md): feed today, eggs tomorrow at 5; three things into a jar, open it tomorrow, six mixtures are a secret. Plain rules; town_hens.js does money, toasts, saving. Test hens.test.js
// a.hen = { lv: coop 1–3, L: [[colour, name, days fed]], fed: day or 0, eggs: [[how many, gold]] or 0, j: [jar: [ids, day] or 0], got: { secret: how often } }
const DAY = 864e5, SHIFT = 2 * 36e5;                                    // a day here begins at 5:00 in the morning (Thai time)
const hday = t => Math.floor((t + SHIFT) / DAY), dawn = t => (hday(t) + 1) * DAY - SHIFT;
const COOPS = [null, { n: 2, price: 2500, name: 'เล้าไม้ไผ่' }, { n: 4, price: 25000, name: 'เล้าหลังคากระเบื้อง' }, { n: 6, price: 90000, name: 'เรือนไก่ทรงไทย' }], JARS = [0, 6000, 20000], FEED = 25, SURE = 7;   // FEED = LC a hen when there is nothing in the bag · SURE = fed so many days: one egg more
const HENS = { w: { name: 'ไก่ขาว', price: 600, eggs: 2, gold: .015 }, b: { name: 'ไก่แดง', price: 2500, eggs: 3, gold: .015 }, s: { name: 'ไก่ดำลายจุด', price: 8000, eggs: 1, gold: .1 } };
const NAMES = ['ข้าวปุ้น', 'ทองหยอด', 'มะยม', 'สังขยา', 'ลอดช่อง', 'ตะโก้', 'บัวลอย', 'ขนมถ้วย', 'เม็ดขนุน', 'ถั่วแปบ', 'กล้วยทอด', 'ปุยฝ้าย', 'ฝอยทอง', 'ครองแครง'];
const HAND = { price: 300, max: 7 };                                     // 🐓 ลุงขัน, hired by the day: feeds them (his own feed) and brings the eggs in, also while the owner is away. h.hp = { t: until, n: eggs in this hire, e, g: eggs / golden ones in his basket }. Dearer than what six hens lay sell for
const PER = 2, IN = 3, GEM = 2, ALL = 10;                               // a jar gives 2 glasses of what 3 things became · gems for a new secret, for all of them
// the secrets: what goes in, in any order (fish = any fish that people eat) · h = what the book says about it
const SECRET = {
  dk_fire: { in: ['chili', 'chili', 'carrot'], h: 'เผ็ดสองส่วน ส้มหนึ่งส่วน กรอบจนข้างบ้านถาม' },
  dk_sea: { in: ['fish', 'rice', 'chili'], h: 'ของจากน้ำ ของจากนา แล้วก็ของที่ทำให้ร้อง อย่างละหนึ่ง' },
  dk_sun: { in: ['pumpkin', 'corn', 'sunflower'], h: 'สีเหลืองสามอย่าง ไม่ซ้ำกันเลย' },
  dk_sweet: { in: ['strawberry', 'strawberry', 'watermelon'], h: 'ลูกเล็กสีแดงสองส่วน ลูกใหญ่ข้างในแดงหนึ่งส่วน' },
  dk_durian: { in: ['durian', 'durian', 'rice'], h: 'กลิ่นนำมาก่อนสองส่วน แล้วตามด้วยข้าว' },
  dk_gold: { in: ['gold_egg', 'r_egg', 'r_egg'], h: 'ไข่ที่ไม่เหมือนไข่ใบอื่น อยู่กับไข่ธรรมดาสองใบ' },
};
const NO = new Set(['r_milk', 'r_pork', 'r_beef']);
module.exports = (ITEMS, ANY) => {
  const FISH = new Set([...ANY.any_fish.ids, ...ANY.any_sea.ids]), tok = id => FISH.has(id) ? 'fish' : id, egg = id => id === 'r_egg' || id === 'gold_egg';
  const veg = id => ITEMS[id]?.kind === 'crop' && !ITEMS[id].ranch, fits = id => typeof id === 'string' && Object.hasOwn(ITEMS, id) && (veg(id) || egg(id) || FISH.has(id)) && !NO.has(id);
  const buy = (a, c = 'w') => a.hen.L.push([c, (NAMES.findIndex((_, i) => !a.hen.L.some(h => h[1] === i)) + a.hen.L.length * 5) % NAMES.length, 0]);
  function start(a, t) { a.hen = { lv: 1, L: [], fed: 0, eggs: 0, j: [0], got: {} }; buy(a); a.hen.eggs = [[HENS.w.eggs, 0]]; return a.hen; }   // the first hen has laid already: the first morning is now
  // the night is over: who was fed lays. Kept until it is collected, however long that takes; nobody starves
  const helpOn = (h, t) => (h?.hp?.t || 0) > t;
  function lay(h, rnd) { h.fed = 0; h.eggs = h.L.map(x => { x[2] = Math.min(99, x[2] + 1); const k = HENS[x[0]]; return [k.eggs + (x[2] >= SURE ? 1 : 0), rnd() < k.gold ? 1 : 0]; }); }
  function tend(h, t) { const p = h.hp; if (h.eggs) for (const r of h.eggs) { p.e = (p.e || 0) + r[0]; p.g = (p.g || 0) + r[1]; p.n = (p.n || 0) + r[0] + r[1]; } h.eggs = 0; h.fed = hday(t); }
  function wake(a, t, rnd = Math.random) {   // one day a turn: nobody hired = one turn at most
    const h = a.hen; let did = false; if (!h) return false;
    for (let i = 0; i < 60; i++) {
      let at = t; if (h.fed) { if (hday(t) <= h.fed) break; at = (h.fed + 1) * DAY - SHIFT; lay(h, rnd); did = true; }
      if (!helpOn(h, at)) break; tend(h, at); did = true;
    }
    return did;
  }
  // nest i is emptied → [eggs, gold] or null; the last one empties the row
  function collect(a, i) { const e = a.hen?.eggs, r = e && e[i]; if (!r || !(r[0] || r[1])) return null; e[i] = [0, 0]; if (!e.some(x => x[0] || x[1])) a.hen.eggs = 0; return r; }
  // the cheapest vegetables of the bag, one a hen, never what the player keeps → { id: n } or null
  function feedOf(a, no = []) {
    let left = a.hen.L.length; const u = {}; for (const id of Object.keys(a.inv || {}).filter(id => veg(id) && a.inv[id] > 0 && !no.includes(id)).sort((x, y) => ITEMS[x].base - ITEMS[y].base)) { const n = Math.min(left, a.inv[id]); if (n) u[id] = n; left -= n; if (!left) return u; } return null;
  }
  const match = (want, L) => { const w = [...want]; for (const id of L) { const i = w.indexOf(tok(id)); if (i < 0) continue; w.splice(i, 1); } return w.length; };   // how many are still missing
  // what three things become
  function brew(L) {
    for (const k in SECRET) if (!match(SECRET[k].in, L)) return k; const f = L.filter(id => FISH.has(id)).length, e = L.filter(egg).length; return f > 1 ? 'dong_fish' : e > 1 ? 'dong_egg' : 'dong_veg';
  }
  // 🧺 a neighbour looks after the hens of somebody who is away: the eggs wait in a basket, the hens get their food. h.bk = { e: eggs, g: golden, d: days, x: [[name, words, when]] }, three days at most
  const lonely = (h, t) => !!h && !helpOn(h, t) && (!h.fed || hday(t) > h.fed) && (h.bk?.d || 0) < 3;
  function care(a, n, x, t) {
    wake(a, t); const h = a.hen; if (!lonely(h, t)) return false; const b = h.bk ||= { e: 0, g: 0, d: 0, x: [] };
    if (h.eggs) for (const r of h.eggs) { b.e += r[0]; b.g += r[1]; } h.eggs = 0; h.fed = hday(t); b.d++; b.x.push([n, x, t]); return true;
  }
  const near = (L, got) => Object.keys(SECRET).some(k => !got[k] && match(SECRET[k].in, L) === 1);   // one thing short of a secret not found yet
  const ready = (j, t) => !!j && hday(t) > j[1];
  return { HAND, helpOn, hday, dawn, COOPS, JARS, FEED, SURE, HENS, NAMES, PER, IN, GEM, ALL, SECRET, veg, fits, buy, start, wake, collect, feedOf, brew, near, ready, lonely, care };
};
Object.assign(module.exports, { hday, dawn });
