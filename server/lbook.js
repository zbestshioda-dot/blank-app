// 📖 สมุดชีวิต (Life Book): how full each collection is, and the one-time 💎 for completing one.
// Plain rules; index.js passes the game data (d) and the clock (t). The page (public/game.js lbCats) counts the same way.
const REWARD = { fish: 150, pet: 120, mix: 150, toy: 20, of: 120, tome: 40, egg: 50, end: 60 };
const notSold = o => !!o.nosale || /ไม่มีขาย/.test(o.how || '');   // pulled from the shop or a one-off gift: counts only if you have it
const has = (arr, id) => Array.isArray(arr) && arr.includes(id);
// d = { items, pets, prizes, outfits, eggBook, endOrder }
function cats(a, d, t) {
  const fish = Object.keys(d.items).filter(k => { const i = d.items[k]; return i.kind === 'fish' && i.rar && i.spr; });
  const pets = Object.keys(d.pets).filter(k => { const p = d.pets[k]; return !p.adm && !p.bred && (!p.until || t < p.until || has(a.pets, k)); });
  const mix = Object.keys(d.pets).filter(k => d.pets[k].bred);   // 🥚 ลุงทุ่ง's secret mixes: a section of their own, so the pets' one never got harder
  const toys = Object.keys(d.prizes || {});
  const ofs = Object.keys(d.outfits).filter(k => { const o = d.outfits[k]; return !o.adm && (!o.g || o.g === a.gender) && (has(a.outfits, k) || !notSold(o) && (!o.sale || t < o.sale)); });
  const eggs = new Set([...Object.keys(a.egg?.x || {}), ...Object.keys(a.eggs || {})]);
  return [
    ['fish', fish.filter(k => a.fishdex?.[k]).length, fish.length], ['pet', pets.filter(k => has(a.pets, k)).length, pets.length], ['mix', mix.filter(k => has(a.pets, k)).length, mix.length],
    ['toy', toys.filter(k => has(a.pyd, k)).length, toys.length], ['of', ofs.filter(k => has(a.outfits, k)).length, ofs.length],
    ['tome', Math.min(10, (a.tome || []).length), 10], ['egg', d.eggBook.filter(b => eggs.has(b.id)).length, d.eggBook.length],
    ['end', d.endOrder.filter(k => a.endings?.[k]).length, d.endOrder.length],
  ].map(([k, got, n]) => ({ k, got, n, gems: REWARD[k] }));
}
const AGAIN = .3;   // new things added to a finished set: complete it again for 30% more
// a.lbc[k] = how many things the set had when last claimed (the stamp stays for good).
// → { gems, again } or { err }
function claim(a, k, d, t) {
  const c = cats(a, d, t).find(x => x.k === k); if (!c) return { err: 'ไม่มีหมวดนี้' };
  a.lbc = a.lbc || {}; const was = a.lbc[k] || 0; if (was && c.n <= was) return { err: 'รับรางวัลหมวดนี้ไปแล้ว' };
  if (!c.n || c.got < c.n) return { err: `ยังไม่ครบ (${c.got}/${c.n})` };
  a.lbc[k] = c.n; return was ? { gems: Math.ceil(c.gems * AGAIN), again: 1 } : { gems: c.gems };
}
module.exports = { REWARD, AGAIN, notSold, cats, claim };
