'use strict';
// 📋 the small favour each townsperson asks of you today (the same all day, different for each player) + where a desk person stands

// key = day + who asks + who plays; same key = same favour. { item, n, pay, title, story }
function make(def, key, ITEMS) {
  let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const pool = (def.asks || def.likes).filter(id => ITEMS[id]), item = pool[h % pool.length], it = ITEMS[item], base = it.base || 50;
  const n = base >= 200 ? 1 : base >= 80 ? 2 : 3 - (h >>> 4) % 2;
  const nm = def.name.replace(/\s*\(.*$/, ''), tale = def.tales?.[(h >>> 7) % def.tales.length] || (it.kind === 'crop' ? ['ผักสดจากสวน', `${nm}อยากได้{item}สดๆ จากสวนของคนในเมือง ให้ราคาดีกว่าตลาด`] : ['คำขอวันนี้', `${nm}อยากได้{item}`]);   // 📜 a little story for the journal
  return { item, n, pay: Math.round(base * n * 1.8 + 120), title: tale[0], story: tale[1].replace('{item}', it.name) };
}
// staff and shopkeepers never walk: their first counter that exists on the map
const spot = (def, ST) => (def.desk && def.sts?.map(id => ST[id]).find(s => s && s.x != null && s.area)) || null;
module.exports = { make, spot };
