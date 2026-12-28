'use strict';
// 🧸 claw-machine toys at home (28 Dec, user-set): each of the nine stands in a room as a piece of furniture (`pl_…`, comes back into the bag), three of a kind are sewn into a giant one at the workshop (`pg_…`).
// py = which toy it is, big = the giant. craft: 1 keeps them out of every shop. Rules = plush.js, the page = public/plushview.js, pictures = tools/cut_plush.py. (a part of data.js)
module.exports = ({ CRAFTS, FURNITURE, ITEMS }) => {
  const BIG = {
    py_duck: 'ตุ๊กตาเป็ดยักษ์', py_cub: 'ตุ๊กตาหมีน้อยยักษ์', py_bunny: 'ตุ๊กตากระต่ายยักษ์', py_cat: 'ตุ๊กตาแมวลายยักษ์', py_bear: 'ตุ๊กตาหมีน้ำตาลยักษ์',
    py_panda: 'ตุ๊กตาแพนด้ายักษ์', py_dino: 'ตุ๊กตาไดโนยักษ์', py_star: 'ตุ๊กตาดาวยิ้มยักษ์', py_gold: 'ตุ๊กตาหมีทองคำยักษ์',
  };
  ITEMS.py_gold.spr = 'pl_gold';   // the bag shows the toy itself, not the old statue
  for (const [id, name] of Object.entries(BIG)) {
    const it = ITEMS[id], k = id.slice(3), gold = id === 'py_gold', o = { icon: it.icon, price: 0, cat: 'deco', craft: 1, py: id };
    FURNITURE['pl_' + k] = { name: it.name, comfort: gold ? 2 : 1, ...o, spr: 'pl_' + k };
    FURNITURE['pg_' + k] = { name, comfort: gold ? 5 : 2, ...o, spr: 'pg_' + k, big: 1, ...(gold ? { glow: '#ffd23f' } : {}) };
    CRAFTS.push({ id: 'pg_' + k, in: { [id]: 3, cloth: gold ? 6 : 2 } });
  }
};
