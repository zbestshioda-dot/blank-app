'use strict';
// 🏪 building the town with goods: what runs in town (a part, how it is joined: server/cmd.js `join`). Rules = works.js, design = docs/design/build_goods.md, page = public/worksview.js.
// town.works = { got, by, done } (saved with the town) · a.wks = what a player brought today · stat 'works' = their points, for good
const D = require('./data'), W = require('./works'), ANYF = require('./anyfish')(D.ANY);
module.exports = town => {
const {
  ST, accounts, addItem, areaId, dayKey, dist, feed, isAdmin, lk, markMe, money, now, online, send, stat, toast,
} = town;
const MEALS = Object.keys(D.ITEMS).filter(k => D.ITEMS[k].kind === 'meal' && !D.ITEMS[k].nosell), ids = k => k === 'meal' ? MEALS : [k], NAME = k => k === 'meal' ? 'อาหาร' : D.ITEMS[k].name;
const worksBuilt = id => town.works.done.some(d => d.id === id);
const near = (a, st) => { const p = ST[st]; return !!p && areaId(a) === p.area && dist(a, p) <= 3.5; };
function worksView(a) {
  const w = town.works, b = W.cur(w), day = dayKey(), p = b ? W.pct(b, w) : 1;
  return { t: 'works', cur: b && { id: b.id, name: b.name, desc: b.desc, does: b.does, need: b.need, got: w.got, pct: Math.floor(p * 1000) / 10, stage: W.stage(p), hot: W.hot(b, w), room: Object.fromEntries(Object.keys(b.need).map(k => [k, W.room(b, w, a.wks, k, day)])), n: Object.keys(w.by).length,
    top: W.top(w).map(([l, v]) => [accounts.get(l)?.name || '?', v]) }, me: a.stats?.works || 0, goal: W.TITLE, max: W.DAY_MAX, done: w.done.map(d => ({ id: d.id, name: W.B(d.id)?.name || d.id, does: W.B(d.id)?.does || '', t: d.t, top: d.top, n: d.n })) };
}
// put a place on the map: its floor is solid from the first day, nobody is ever walled in later
for (const P of Object.values(D.WORK_PLACE)) for (const [x0, y0, x1, y1] of P.solid) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) D.setTile(x, y, 'o');
function give(a, m) {
  const w = town.works, b = W.cur(w), k = String(m.k || ''); if (!b) return toast(a, 'เมืองสร้างครบแล้ว ขอบคุณทุกคน!', '🏗️', false); if (!Object.hasOwn(b.need, k)) return;
  if (!near(a, 'proj_box') && !near(a, b.st)) return toast(a, 'ต้องมาส่งที่กล่องหน้าน้ำพุ หรือที่ศาลาริมน้ำ', '🏗️', false);
  if (isAdmin(a)) return toast(a, 'แอดมินส่งของไม่ได้ (ไม่งั้นสร้างเสร็จทันที)', '🏗️', false); if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะช่วยสร้างได้นะ', '🏗️', false); if (!town.cd(a, 'works', 400, true)) return;
  const day = dayKey(), max = W.room(b, w, a.wks, k, day), p0 = W.pct(b, w), x2 = W.hot(b, w) === k; let n = Math.min(max, Number.isFinite(+m.n) && +m.n > 0 ? Math.floor(+m.n) : 0), pts = 0;
  if (!max) return toast(a, W.lack(b, w, k) ? `วันนี้ส่งครบ ${W.DAY_MAX} ชิ้นแล้ว พรุ่งนี้มาใหม่นะ` : 'ของชนิดนี้ครบแล้ว', '🏗️', false);
  if (k === 'lc') { if (n < Math.min(W.MIN_LC, max)) return toast(a, 'ลงขันขั้นต่ำ 1,000 LC', '🏗️', false); if (!town.pay(a, n)) return; pts = W.points(k, n); }
  else {
    const no = ANYF.no(m.no), base = i => D.ITEMS[i].base || 0, L = ids(k).filter(i => a.inv[i] > 0 && !no.includes(i)).sort((x, y) => base(x) - base(y)); n = Math.min(n, L.reduce((t, i) => t + a.inv[i], 0));
    if (!(n > 0)) return toast(a, 'ยังไม่มีของชนิดนี้ในกระเป๋า', '🏗️', false);
    let left = n; for (const i of L) { const q = Math.min(left, a.inv[i]); addItem(a, i, -q); pts += W.points(k, q, base(i), x2); left -= q; if (!left) break; }   // the cheapest dish first
    if (a.wks?.d !== day) a.wks = { d: day, n: {} }; a.wks.n[k] = (a.wks.n[k] || 0) + n;
  }
  w.got[k] = (w.got[k] || 0) + n; w.by[lk(a)] = (w.by[lk(a)] || 0) + pts;
  const s0 = a.stats?.works || 0; stat(a, 'works', pts); town.joy(a, 3);
  toast(a, `🏗️ ส่ง${k === 'lc' ? money(n) : `${NAME(k)} ${n} ชิ้น`}แล้ว ได้ ${pts.toLocaleString('en-US')} แต้มช่าง${x2 ? ' (x2 เมืองขาดมากสุด)' : ''}`, '🏗️');
  if (s0 < W.TITLE && s0 + pts >= W.TITLE) { if (a.hown) { a.furniture = [...(a.furniture || []), W.GIFT]; town.wdAt = 0; } else a.keep = [...(a.keep || []), W.GIFT]; toast(a, `🎁 ช่วยเมืองครบ ${W.TITLE} แต้ม ได้${D.FURNITURE[W.GIFT].name}ไปแต่งบ้าน`, '🎁'); }
  a.sd = true; town.dirty = true; town.noteAt = 0; markMe(a);   // what left the bag and what the town got are written down together
  const p = W.pct(b, w); for (const q of [.25, .5, .75]) if (p0 < q && p >= q && !W.full(b, w)) feed(`🏗️ ${b.name}สร้างไปแล้ว ${q * 100}%! เอาของมาช่วยได้ที่กล่องหน้าน้ำพุ`);
  if (!check()) send(a, worksView(a));
}
const showAll = () => { for (const o of online.values()) send(o, worksView(o)); };
function check() {   // everything is there (also after a goal was lowered): it is built
  const w = town.works, b = W.cur(w); W.open = !!b; if (!b || !W.full(b, w)) return false;
  const T = W.top(w, 3).map(x => x[0]), names = T.map(l => accounts.get(l)?.name || '?'); W.finish(b, w, now(), names); W.open = !!W.cur(w); town.dirty = true; town.noteAt = 0;
  town.paperAdd(`🏗️ ทั้งเมืองช่วยกันสร้าง${b.name}เสร็จแล้ว!`, T.slice(0, 2)); feed(`🎉 ${b.name}สร้างเสร็จแล้ว! คนช่วยมากที่สุด: ${names.join(', ')}`);
  for (const o of online.values()) { toast(o, `🎉 ${b.name}สร้างเสร็จแล้ว! ${b.does}`, '🎉'); town.joy(o, 10); send(o, { t: 'fw', k: 'm', n: b.name }); }
  showAll(); return true;
}
let sent = '';
setInterval(() => { try { check(); const s = JSON.stringify(town.works.got); if (s !== sent) { sent = s; showAll(); } } catch (e) { console.error('works', e); } }, 4000).unref?.();
const worksOp = (a, m) => m.op === 'give' ? give(a, m) : send(a, worksView(a));
return {
  worksBuilt, worksOp, worksView,
};
};
