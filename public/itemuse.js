'use strict';
/* 🧭 "เอาไปทำอะไรได้" (2 Jan, docs/design/item_uses.md part 1): under a thing of the bag, every place that wants it now, each with a picture and "พาไป".
   Read straight from the recipes, crafts, townsfolk and the story of the week: a new recipe or craft shows up by itself. First who waits for it today, then what it makes. Nothing is sent or spent here.
   (part of game.js: the server puts this file back at its `//#part itemuse.js` line) Look = public/css/wardrobe.css (.iu), test tools/itemuse.test.js */
const IU_TOP = 3, iuNames = L => L.slice(0, 2).map(n => `<span>${esc(n)}</span>`).join(', ');
// → [{ p picture, t what, s a line under it, m the tap, hot }]
function itUses(id) {
  const it = G.items[id], L = [], add = (p, t, s, m, hot) => L.push({ p, t, s, m, hot }), F = (FOLKS || []).filter(f => !f.gone); if (!it) return L;
  const S = wkS(), w = S && WKV.me, st = S && !['wait', 'done'].includes(WKV.ph) && wkStep(S);
  if (st?.k === 'give') { const k = Object.keys(st.give).find(k => (w.g?.[k] || 0) < st.give[k] && wkIds(k).includes(id)); if (k) add(wkFace(S, 'h'), 'เรื่องของเมืองต้องการ', `ส่งแล้ว ${w.g?.[k] || 0}/${st.give[k]}`, { fn: 'open', kind: 'week' }, 1); }
  for (const f of F.filter(f => f.req?.item === id && !f.req.done)) add(fkPic(f), `${esc(fkNm(f))}ขออยู่วันนี้`, `มี ${Math.min(me.inv?.[id] || 0, f.req.n)}/${f.req.n} · ได้ ${money(f.req.pay)}`, fkGoM(f), (me.inv?.[id] || 0) >= f.req.n);
  const like = F.filter(f => !f.gave && (f.love === id || f.likes?.includes(id))).sort((a, b) => (b.love === id) - (a.love === id))[0];
  if (like) add(fkPic(like), like.love === id ? `ของโปรดของ${esc(fkNm(like))}` : `${esc(fkNm(like))}ชอบของนี้`, 'วันนี้ยังไม่ได้ให้ของขวัญ', fkGoM(like));
  const dish = ckUses(id).sort((a, b) => (ckMax(b) > 0) - (ckMax(a) > 0)), can = dish.filter(r => ckMax(r) > 0).length;
  if (dish.length) add(itemIco(dish[0].id, 46, 42), `ทำอาหารได้ ${dish.length} เมนู`, can ? `ของครบแล้ว ${can} เมนู` : iuNames(dish.map(r => G.items[r.id].name)), { fn: 'guide', key: 'kitchen' }, can);
  const mk = (G.crafts || []).filter(r => r.in[id] && G.shop.furniture[r.id] && !cvOwn(r.id) && !cvOff(r)).sort((a, b) => cvCan(b) - cvCan(a)), ok = mk.filter(cvCan).length;
  if (mk.length) add(cvPic(mk[0].id, 92, 68), `คราฟของแต่งบ้านได้ ${mk.length} อย่าง`, ok ? `ของครบแล้ว ${ok} อย่าง` : iuNames(mk.map(r => G.shop.furniture[r.id].name.replace(/ ✨$/, ''))), { fn: 'guide', key: 'workshop' }, ok);
  if (it.kind === 'part') { const own = it.fam === pswTo(), mine = it.fam === 'mine', fish = it.fam === 'fish';
    add(itemIco(id, 40, 40), own || mine || fish ? 'ใช้อัปเกรดอุปกรณ์' : 'แลกเป็นชิ้นส่วนอาชีพคุณ', mine || !(own || fish) ? 'ที่โรงช่างคราฟ' : 'ที่ร้านอุปกรณ์', { fn: 'guide', key: mine || !(own || fish) ? 'workshop' : 'toolshop' }); }
  if (/^or_/.test(id)) add(itemIco(id.replace('or_', 'in_'), 40, 40), 'ถลุงเป็นแร่แท่ง', `ใช้ก้อนละ ${G.gear.smeltN} เศษแร่`, { fn: 'guide', key: 'workshop' }, me.inv[id] >= G.gear.smeltN);
  if (/^in_/.test(id)) add(itemIco(id, 40, 40), 'ใช้อัปเกรดอุปกรณ์', 'ที่ร้านอุปกรณ์', { fn: 'guide', key: 'toolshop' });
  if (me.hown && hnFits(id)) add(hnPic('w'), it.kind === 'crop' && !it.ranch ? 'ให้ไก่กิน หรือดองในโอ่ง' : 'ดองในโอ่งที่บ้าน', 'ลองผสม 3 อย่าง มีสูตรลับซ่อนอยู่', { fn: 'open', kind: 'hens' });
  if (it.kind === 'fish' && (me.aqSlots || 0) > (me.aq || []).length) add(itemIco(id, 46, 38), 'เลี้ยงในตู้ปลาที่บ้าน', `ตู้ยังว่าง ${me.aqSlots - (me.aq || []).length} ช่อง`, { fn: 'open', kind: 'phone', set: { tab: 'aq' } });
  if (it.kind === 'fish' && me.hown && !me.aqSlots) add(itemIco(id, 46, 38), 'เลี้ยงในตู้ปลาที่บ้าน', 'ซื้อตู้ที่ร้านเฟอร์นิเจอร์ก่อน', { fn: 'guide', key: 'furnshop' });
  if (!L.length && it.base && !it.nosell && !it.egg) add(itemIco('n_jasmine', 40, 40), 'ให้ชาวเมืองเป็นของขวัญ', 'วันละ 1 ชิ้นต่อคน ยิ่งสนิทยิ่งได้รางวัล', { fn: 'openFolks' });
  return L;
}
function itUseHtml(id, all) {
  if (panel && !panel.iu) { panel.iu = 1; send({ t: 'folks' }); }   // who asks for what today: fresh once for each opening of the bag
  const L = itUses(id); if (!L.length) return '';
  return `<div class="iu"><b>เอาไปทำอะไรได้</b>${L.slice(0, all ? 99 : IU_TOP).map(u => `<button class="${u.hot ? 'hot' : ''}" data-m="${svJ(u.m)}"><i>${u.p}</i><span><b>${u.t}</b><small>${u.s}</small></span><u></u></button>`).join('')}${!all && L.length > IU_TOP ? B(`ดูอีก ${L.length - IU_TOP} ทาง`, { fn: 'fkPopSet', set: { all: 1 } }, 'iuA') : ''}</div>`;
}
