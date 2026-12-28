'use strict';
// 🌼 guests in the garden (a part, how it is joined: server/cmd.js `join`). Rules = guests.js, design = docs/design/garden_guests.md. Only the owner sees them; they stay until they are spoken to.
const D = require('./data'), GV = require('./guests'), S3 = require('./season3'), BACK = require('./back');
module.exports = town => {
const {
  addItem, areaId, folkAdd, furnOf, markMe, now, send, toast,
} = town;
const bare = s => String(s || '').replace(/\s*[(🔄👑⛄🛷🍭].*$/u, '').trim();
const inYard = a => furnOf(a).filter(k => a.fpos?.[k]?.[0] === town.YARD_FL);
function gvView(a, fresh) {
  const g = a.gv || {};
  return { t: 'gst', new: fresh ? 1 : 0, all: g.all || 0, c: g.c || {}, L: (g.L || []).filter(x => GV.FOLK[x.f] && !S3.gone(a, x.f)).map(x => { const d = town.FOLK_DEF[x.f]; return { f: x.f, n: bare(d.name), g: d.g, lk: d.look || {}, of: d.of || '', p: x.p, x: GV.text(x, bare(D.FURNITURE[x.p]?.name)) }; }) };
}
// just came in, h hours after leaving → 1 = somebody new is waiting
function gvCome(a, h) {
  if (!a.hown || a.guest) return 0; const have = {}; for (const k of inYard(a)) { const b = town.fbase(k); have[b] = (have[b] || 0) + 1; }
  const L = GV.come(a, { h, day: BACK.dayN(now()), have, can: f => town.FOLK_DEF[f] && !S3.gone(a, f) && a.fam?.id !== f, lv: f => a.folk?.[f]?.lv || 0 });
  if (L.length) { a.sd = true; town.dirty = true; } return L.length ? 1 : 0;
}
const gvSend = (a, fresh) => { if (a.ws && a.hown) send(a, gvView(a, fresh)); };
function gvOp(a, m) {
  if (m.op !== 'talk') return gvSend(a); const y = D.YARDS[a.house]; if (!y || areaId(a) !== y.id) return;
  const f = String(m.f || ''), r = GV.take(a, f); if (!r) return gvSend(a); const d = town.FOLK_DEF[f];
  addItem(a, r.it, r.q); if (r.keep) { const F = a.furniture || []; let k = r.keep; for (let i = 2; F.includes(k); i++) k = `${r.keep}#${i}`; a.furniture = [...F, k]; town.wdAt = 0; } if (r.all) a.gems = (a.gems || 0) + GV.GEMS;
  a.sd = true; town.dirty = true; town.noteAt = 0; folkAdd(a, d, 2);
  if (r.keep) toast(a, `${bare(d.name)}มาครบ ${GV.KEEP} ครั้ง ฝาก${bare(D.FURNITURE[r.keep].name)}ไว้ให้ อยู่ในคลังของแต่งบ้าน`, '🎁'); if (r.all) toast(a, `แขกมาครบทุกคนแล้ว ได้ 💎${GV.GEMS}`, '💎');
  markMe(a); gvSend(a);
}

const gvBook = { f: Object.fromEntries(GV.IDS.map(f => [f, { n: bare(town.FOLK_DEF[f].name), l: GV.FOLK[f].l }])), keep: GV.KEEP, gems: GV.GEMS, away: GV.AWAY };

return {
  gvBook, gvCome, gvOp, gvSend,
};
};
