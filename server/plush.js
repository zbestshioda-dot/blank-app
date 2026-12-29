'use strict';
// 🧸 toys from the claw machine: from the bag to the home and back. Plain functions, town_/cmd_ files keep toasts and saving. Pieces = data_plush.js
const base = k => String(k).split('#')[0], MAX = 40;   // toys at home at the same time (the town's data goes to everybody)
const own = a => [...(a.furniture || []), ...(a.keep || [])];
const small = (a, D) => own(a).filter(k => D.FURNITURE[base(k)]?.py && !D.FURNITURE[base(k)].big);
// one toy out of the bag onto the home's pile. Gives the key of the new piece, or why not
function home(a, id, D) {
  const it = D.ITEMS[id], f = 'pl_' + String(id).slice(3); if (!it?.plush || !D.FURNITURE[f] || !(a.inv?.[id] > 0)) return { no: 'none' };
  if (!a.hown) return { no: 'home' }; if (small(a, D).length >= MAX) return { no: 'full' };
  const have = new Set(own(a)); let k = f; for (let n = 2; have.has(k); n++) k = f + '#' + n;
  a.inv[id]--; if (!a.inv[id]) delete a.inv[id]; a.furniture = [...(a.furniture || []), k]; return { k };   // save-ok (one toy moves from the bag to the home)
}
// back into the bag, from the pile or from where it stands (a giant stays a giant)
function bag(a, k, D) {
  const f = D.FURNITURE[base(k)]; if (!f?.py || f.big || !own(a).includes(k)) return null;
  a.furniture = (a.furniture || []).filter(x => x !== k); if (a.keep) a.keep = a.keep.filter(x => x !== k); if (a.fpos) delete a.fpos[k];   // save-ok (only this toy, back in the bag on the next line)
  a.inv[f.py] = (a.inv[f.py] || 0) + 1; return f.py;
}
// a kind of toy makes the home nicer once, not once per copy
const nice = (L, D) => { const seen = new Set(); return L.filter(k => { const b = base(k); if (!D.FURNITURE[b]?.py) return true; if (seen.has(b)) return false; seen.add(b); return true; }); };
module.exports = { MAX, home, bag, nice };
