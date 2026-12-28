'use strict';
/* 🧸 claw-machine toys at home (28 Dec, user-set): how big they are drawn, how they sit ON a bed, sofa, table or shelf, and what the bag says about them.
   Rules: server/plush.js, the pieces: server/data_plush.js (part of game.js: the server puts this file back at its `//#part plushview.js` line) */
const plF = k => G?.shop?.furniture?.[fbase(k)];
const plSc = k => { const f = plF(k), a = f?.py && atlas?.sprites?.[f.spr]; return a ? (f.big ? 3.2 / a[3] : .9 / Math.max(a[2], a[3])) * atlas.tile : 1; };   // a toy = 0.9 of a floor tile, a giant = 3.2 tiles tall, nearly twice its owner (user-set 28 Dec: really giant)
// the line a toy is sorted by: put down inside the picture of another piece it sits on it, so it is drawn after that piece
function plY(h, k, fl, x, y) {
  let s = y; if (!atlas || plF(k)?.big) return s;
  for (const o of h[2]) { const f = plF(o); if (o === k || !f || f.py && !f.big || f.cat === 'wall' || f.tile || placing?.k === o) continue; const p = furnPos(h, o); if (p?.[0] !== fl) continue;
    const sp = furnView(o, p[3])[0], a = atlas.sprites[sp]; if (!a || FLATF(sp)) continue; const c = f.py ? plSc(o) : 1;
    if (Math.abs(p[1] - x) < a[2] * c / atlas.tile / 2 && y <= p[2] && y > p[2] - a[3] * c / atlas.tile) s = Math.max(s, p[2] + .02); }
  return s;
}
const plOpt = (h, k, fl, x, y, r) => plF(k)?.py ? { sc: plSc(k), s: r.y + plY(h, k, fl, x, y) } : null;
// the bag: what this toy is good for
const plBag = id => { const it = G.items[id]; if (!it?.plush) return ''; const n = me.inv?.[id] || 0, has = cvOwn('pg_' + id.slice(3));
  return `<p class="mdX">${has ? 'มีตัวยักษ์ของแบบนี้แล้ว' : n >= 3 ? 'ครบ 3 ตัวแล้ว เย็บเป็นตุ๊กตายักษ์ได้ที่โรงช่าง' : `แบบเดียวกัน ${n}/3 ตัว ครบแล้วเย็บเป็นตุ๊กตายักษ์ได้`}</p>`; };
const plBtn = id => G.items[id]?.plush ? B('วางโชว์ที่บ้าน', { fn: 'plHome', id }, 'primary') + (cvOwn('pg_' + id.slice(3)) || (me.inv?.[id] || 0) < 3 ? '' : B('ไปโรงช่าง', { fn: 'guide', key: 'workshop' })) : '';
Object.assign(FN, { plHome(m) { send({ t: 'plush', op: 'home', id: m.id }); if (inMyHome()) startPick('box'); else FN.fkPop({}); } });   // at home: the row of things opens, the toy lies in it
