'use strict';
// 🏮 Loy Krathong: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data');
module.exports = town => {
const {
  addItem, areaId, cd, cleanText, dayKey, feed, joy, markMe, money, now, online, pay, rnd, send, sendRoster, stat, toast,
} = town;

// ------------------------------------------------------------------ 🏮 Loy Krathong (D.LK)
const LKR = require('./lk');
const lkOn = (t = now()) => LKR.on(D.LK, t);
const lkFest = () => dayKey() === D.LK.day;
const lkOf = a => LKR.of(a, D.LK);
const lkView = a => LKR.view(lkOf(a), D.LK, dayKey(), lkOn(), lkFest());
const lkRecent = [];   // the last floats (for floating together)
const lkFloats = [];   // krathongs still on the water (5 min): players arriving later see them, with the floater's name
const toArea = (area, msg) => { const m = JSON.stringify(msg); for (const o of online.values()) if (o.ws?.readyState === 1 && areaId(o) === area) o.ws.send(m); };
function lkFloat(a, s, m) {
  if (!lkOn()) return toast(a, 'ยังไม่ถึงช่วงเทศกาลลอยกระทง', '🏮', false);
  const K = D.LK.kinds[m.kind]; if (!K) return;
  if (!cd(a, 'lkf', 4000)) return;
  if (!pay(a, K.price)) return;
  const e = lkOf(a), d = dayKey(), x2 = lkFest() ? 2 : 1, wish = cleanText(m.wish || '', 40);
  const got = [], r = LKR.float(e, D.LK, d, x2);
  if (r.cash) { a.money += r.cash; a.earned = (a.earned || 0) + r.cash; got.push(money(r.cash)); }
  if (r.gems) { a.gems = (a.gems || 0) + r.gems; got.push('💎' + r.gems); }
  if (r.egg) { addItem(a, 'petegg', 1); got.push('🥚 ไข่สัตว์เลี้ยง!'); }
  joy(a, 6);
  if (LKR.finish(e, D.LK)) {
    const O = D.OUTFITS[D.LK.outfit], nm = a.gender === 'f' && O.nf ? O.nf : O.name;
    if ((a.outfits || []).includes(D.LK.outfit)) { a.gems = (a.gems || 0) + 100; got.push('💎100'); }
    else { a.outfits = [...(a.outfits || []), D.LK.outfit]; a.outfit = D.LK.outfit; got.push(`🎽 ${nm} (ใส่ให้แล้ว)`); sendRoster(); }
    feed(`🏮 ${a.name} ลอยกระทงครบ ${D.LK.need} วัน ได้${nm}!`);
  }
  const t = now(), x = +(s.x + rnd(-(s.fw || 2.5), s.fw || 2.5)).toFixed(2);
  const mate = LKR.mate(lkRecent, a, t, id => online.get(id));
  if (mate) { const b = online.get(mate.id); joy(a, 5); joy(b, 5); feed(`💕 ${a.name} กับ ${b.name} ลอยกระทงคู่กัน`); got.push('💕 ลอยคู่'); markMe(b); }
  a.sd = true; markMe(a); stat(a, 'krathong');
  const fl = { t: 'lkf', k: t, sp: K.sp, x, y: s.fy || 60.4, name: a.name, wish, pair: mate ? 1 : 0, area: s.area };
  LKR.keep(lkFloats, fl, t);
  toArea(s.area, fl);
  send(a, lkView(a));
  toast(a, `🪷 ลอย${K.name}แล้ว${wish ? ` · "${wish}"` : ''}${got.length ? ' · ได้ ' + got.join(' · ') : ' (วันนี้รับรางวัลครบแล้ว)'}`, '🪷');
}
function lkSky(a, s) {
  if (!lkOn()) return toast(a, 'ยังไม่ถึงช่วงเทศกาลลอยกระทง', '🏮', false);
  if (!cd(a, 'lks', 5000)) return;
  const e = lkOf(a), free = lkFest() && e.skyFree !== dayKey();
  if (!free && !pay(a, D.LK.sky)) return;
  if (free) e.skyFree = dayKey();
  joy(a, 4); a.sd = true; markMe(a);
  toArea('temple', { t: 'lks', x: +(s.x + rnd(-1.5, 1.5)).toFixed(2), y: s.y - .5, name: a.name });
  toast(a, `🏮 ปล่อยโคมลอยแล้ว${free ? ' (ฟรีในวันลอยกระทง)' : ''} ขอให้ทุกข์โศกลอยไปกับโคม`, '🏮');
}

return {
  lkFloat, lkFloats, lkSky, lkView, toArea,
};
};
