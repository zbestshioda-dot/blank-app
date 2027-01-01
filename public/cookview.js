'use strict';
/* 🍳 the big kitchen: Mee behind the counter with the customers' orders pinned up, every dish as a card with its own picture (what your bag can cook now comes first),
   the closer look = ingredients + where they come from, the way through the kitchen, how many plates. Second tab = ingredients to buy, third = the slicing game.
   Rules: server/kitchen.js, server/chef.js. (part of game.js: the server puts this file back at its `//#part cookview.js` line)
   Look = public/css/cookview.css */
const CK_AT = { pan: [0, 0, 232, 168], pot: [236, 0, 232, 173], grill: [472, 0, 232, 215], chop: [0, 236, 232, 159], plate: [236, 236, 232, 144] };   // the tools on the chef's shift sheet (944 x 698)
const ckTool = (n, s) => { const [x, y, w, h] = CK_AT[n], z = s / Math.max(w, h); return `<i class="ckT" style="width:${w * z}px;height:${h * z}px;background:url(${sftUrl('chef')}) ${-x * z}px ${-y * z}px/${944 * z}px ${698 * z}px"></i>`; };
const CK_OP = { chop: ['chop', 'หั่นที่เขียง'], fry: ['pan', 'ผัดในกระทะ'], boil: ['pot', 'ต้มในหม้อ'], grill: ['grill', 'ย่างบนเตา'] };
// 🐟 "any fish" dishes: a group (G.any, server/anyfish.js) in place of one kind. What the player starred or locked is kept back unless they tap it
const ckAny = i => G.any?.[i], ckKept = i => LOCKS.has(i) || STARS.has(i), ckFishes = i => ckAny(i).ids.filter(f => me.inv?.[f] > 0).sort((a, b) => G.items[a].base - G.items[b].base);
const ckNm = i => (ckAny(i) || G.items[i]).name, ckPic = (i, s) => ckAny(i) ? `<span class="ckA">${itemIco(ckFishes(i).find(f => !ckKept(f)) || { any_fish: 'mackerel', any_sea: 'crab' }[i], s, s)}</span>` : itemIco(i, s, s);
const ckHas = (i, no) => ckAny(i) ? ckFishes(i).filter(f => no ? !no.includes(f) : !ckKept(f)).reduce((t, f) => t + me.inv[f], 0) : me.inv?.[i] || 0, ckMax = r => Math.min(5, ...Object.entries(r.in).map(([i, q]) => Math.floor(ckHas(i) / q)));
const ckSold = i => G.recipes.some(r => !r.catch && i in r.in), ckCost = i => Math.ceil(G.items[i].base * 1.3);   // what the counter sells: everything but the fish you must catch
const ckKind = r => r.catch || ['grilled_fish', 'tomyum'].includes(r.id) ? 'sea' : /pudding|durian|berry|smoothie|corn_butter|sweet/.test(r.id) ? 'sweet' : 'main';
const ckIsAny = r => Object.keys(r.in).some(ckAny);
const ckOrders = () => (window.KB?.ord || []).filter(o => o.until > Date.now() + clockOff);
const ckFee = r => Math.max(72, 36 * (Object.keys(r.in).length + Object.values(r.ops || {}).reduce((t, o) => t + o.length, 0)));
function kitchenHtml(p, st) {
  if (!window.KB || performance.now() - (KB.at || 0) > 15000) { window.KB = { ...(window.KB || {}), at: performance.now() }; send({ t: 'act', st, a: 'board' }); }   // orders + the week's stars
  const kt = ['cook', 'buy', 'slice'].includes(p.kt) ? p.kt : 'cook', tab = (k, t) => [k, '', t, { fn: 'qtab', set: { kt: k, pop: null } }];
  const tabs = fkTabBar([tab('cook', 'ทำอาหาร'), tab('buy', 'วัตถุดิบ'), tab('slice', 'หั่นผัก')], kt);
  if (kt === 'slice') return `<div class="fk ckv">${tabs}<div class="ckH" style="--bg:url(${sftUrl('chef_bg')})"><img class="ckM" src="assets/tachie/mee_h.webp" alt="เชฟหมี"><p>ผักลอยขึ้นมาเมื่อไหร่ ปาดนิ้วฟันให้ขาดเลย</p></div><div class="ckV">${['tomato', 'corn', 'carrot', 'watermelon', 'pumpkin'].filter(i => G.items[i]).map(i => itemIco(i, 54, 54)).join('')}</div><div class="ckS">${jgBox('slice', 'ฟันทีเดียวหลายลูกได้คอมโบ ระวังระเบิด')}</div></div>`;
  if (kt === 'buy') return `<div class="fk ckv">${tabs}<p class="ckN">ปลาและของทะเลส่วนใหญ่ต้องตกเอง · ตลาดกลางถูกกว่าที่นี่ 30%</p><div class="ckG">${[...new Set(G.recipes.filter(r => !r.catch).flatMap(r => Object.keys(r.in)))].map(i => { const c = ckCost(i);
    return `<div class="ckI"><span class="ckP">${itemIco(i, 62, 62)}<u>${ckHas(i)}</u></span><b>${esc(G.items[i].name)}</b><div>${B(`${c} LC`, { t: 'act', st, a: 'buy', item: i, qty: 1 }, '', me.money < c)}${B('ซื้อ 5', { t: 'act', st, a: 'buy', item: i, qty: 5 }, '', me.money < c * 5)}</div></div>`; }).join('')}</div></div>`;
  const ord = ckOrders(), oIds = new Set(ord.map(o => o.rid)), can = G.recipes.filter(r => ckMax(r) > 0), kf = p.kf || (can.length ? 'now' : 'all'), chef = job('chef');
  const L = (kf === 'now' ? can : kf === 'all' ? [...G.recipes] : G.recipes.filter(r => kf === 'any' ? ckIsAny(r) : ckKind(r) === kf)).sort((a, b) => oIds.has(b.id) - oIds.has(a.id) || !!ckMax(b) - !!ckMax(a));
  const say = me.cook ? `กำลังทำ${esc(G.items[me.cook.rid]?.name || '')}อยู่ ปิดหน้านี้แล้วทำต่อได้เลย` : chef ? (ord.length ? 'ลูกค้ารออยู่ ทำตามใบสั่งได้ค่าฝีมือสองเท่า' : 'รอใบสั่งแป๊บนึงนะ') : can.length ? `ของในกระเป๋าทำได้ ${can.length} เมนู เลือกเลย` : 'ยังไม่มีของทำเลย ไปตกปลาหรือซื้อวัตถุดิบก่อนไหม';
  return `<div class="fk ckv">${tabs}<div class="ckH" style="--bg:url(${sftUrl('chef_bg')})"><img class="ckM" src="assets/tachie/mee_h.webp" alt="เชฟหมี"><p>${say}</p>
      ${chef && ord.length ? `<div class="ckO">${ord.map(o => `<button data-m="${svJ({ fn: 'fkPop', k: 'dish', id: o.rid, st, n: 1 })}">${itemIco(o.rid, 44, 44)}<b>${esc(G.items[o.rid]?.name || '')}</b><small>อีก ${Math.max(1, Math.ceil((o.until - Date.now() - clockOff) / 60e3))} นาที</small></button>`).join('')}</div>` : ''}</div>
    <div class="ckL"><small>${hoursTxt('kitchen')} · ใครก็มาทำได้</small>${B('วิธีทำ', { fn: 'kHelp' })}</div>
    <div class="fkChips">${[['now', `ทำได้ตอนนี้ ${can.length}`], ['any', 'ใช้ปลาอะไรก็ได้'], ['sea', 'ปลาและทะเล'], ['main', 'เนื้อ ไข่ ผัก'], ['sweet', 'ของหวาน'], ['all', 'ทั้งหมด']].map(([k, t]) => B(t, { fn: 'qtab', set: { kf: k } }, kf === k ? 'on' : '')).join('')}</div>
    ${kf === 'any' ? '<p class="ckN">ปลาและของทะเลทั่วไปตัวไหนก็ใส่ได้ ผสมหลายชนิดในจานเดียวก็ได้</p>' : ''}${L.length ? `<div class="ckG">${L.map(r => { const mx = ckMax(r);
      return `<button class="ckK${mx ? ' ok' : ''}" data-m="${svJ({ fn: 'fkPop', k: 'dish', id: r.id, st, n: 1 })}"><span class="ckP">${itemIco(r.id, 92, 92)}${oIds.has(r.id) ? '<em>มีใบสั่ง</em>' : ''}${mx ? `<u>${mx === 5 ? '5+' : mx}</u>` : ''}</span><b>${esc(G.items[r.id].name)}</b><span class="ckW">${Object.entries(r.in).map(([i, q]) => `<i class="${ckHas(i) >= q ? 'ok' : ''}">${ckPic(i, 24)}</i>`).join('')}</span><small>ขาย ${Math.round(G.items[r.id].base).toLocaleString('en-US')} LC</small></button>`; }).join('')}</div>`
    : '<p class="ckN">ของในกระเป๋ายังทำเมนูไหนไม่ได้ ไปตกปลา เก็บผัก หรือซื้อที่แท็บวัตถุดิบ</p>'}
    <h4>เชฟประจำสัปดาห์</h4><p class="ckN">เสิร์ฟไวและไม่ไหม้ได้ 3 ดาว · อันดับ 1–3 ได้เพชร 60 / 30 / 15 เม็ด</p>
    ${(KB.top || []).length ? `<div class="pvT">${KB.top.map(([n, v], i) => `<div class="r${i}"><i>${i + 1}</i><b>${esc(n)}</b><span>${v} ดาว</span></div>`).join('')}</div>` : '<p class="ckN">ยังไม่มีใครได้ดาวสัปดาห์นี้</p>'}${chef ? `<p class="ckN">ดาวของคุณ ${KB.me || 0} ดวง</p>` : ''}</div>`;
}
// the fish of your bag that will do: how many of each go into the pot, a tap keeps one kind back
function ckPick(i, want, no) {
  const L = ckFishes(i); if (!L.length) return ''; let left = want;
  return `<div class="ckF">${L.map(f => { const off = no.includes(f), u = off ? 0 : Math.min(left, me.inv[f]); left -= u;
    return `<button class="${off ? 'off' : u ? 'on' : ''}" data-m="${svJ({ fn: 'fkPopSet', set: { no: off ? no.filter(x => x !== f) : [...no, f] } })}">${itemIco(f, 34, 34)}<b>${esc(G.items[f].name)}</b><small>${off ? 'เก็บไว้' : u ? `ใช้ ${u}` : `มี ${me.inv[f]}`}</small></button>`; }).join('')}</div><p class="ckN">ใช้ตัวราคาถูกก่อน แตะตัวที่อยากเก็บไว้</p>`;
}
// what a thing of the bag can become in the kitchen (the closer look in the bag)
const ckUses = id => G.recipes.filter(r => Object.keys(r.in).some(i => i === id || ckAny(i)?.ids.includes(id)));
FKPOP.dish = q => {
  const r = G.recipes.find(x => x.id === q.id), I = r && G.items[r.id]; if (!r) return '';
  const n = q.n || 1, E = Object.entries(r.in), no = q.no || E.flatMap(([i]) => ckAny(i) ? ckFishes(i).filter(ckKept) : []), lack = E.map(([i, k]) => [i, Math.max(0, k * n - ckHas(i, no))]).filter(x => x[1]), buy = lack.filter(([i]) => ckSold(i)), fish = lack.filter(([i]) => !ckSold(i)), cost = buy.reduce((t, [i, k]) => t + ckCost(i) * k, 0), e = 12 + 6 * (n - 1);
  const ops = [...new Set(E.flatMap(([i]) => r.ops?.[i] || []))], tag = [eatText(I.eat || {}), buffTxt(r.id)].filter(Boolean).join(' · ');
  return `<div class="ckX"><span class="ckP">${itemIco(r.id, 168, 168)}</span><h4>${esc(I.name)}</h4>${tag ? `<p>${tag}</p>` : ''}<p>ขายได้ราว ${Math.round(I.base).toLocaleString('en-US')} LC · ค่าฝีมือเชฟ ${ckFee(r)} LC</p>
    <div class="ckY">${ops.map(o => `<span>${ckTool(CK_OP[o][0], 40)}<small>${CK_OP[o][1]}</small></span>`).join('<s></s>')}<s></s><span>${ckTool('plate', 40)}<small>จัดจาน เสิร์ฟ</small></span></div>
    ${E.map(([i, k]) => { const h = ckHas(i, no), ok = h >= k * n, any = ckAny(i); return `<div class="ckR${ok ? ' ok' : ''}">${ckPic(i, 36)}<span><b>${esc(ckNm(i))}</b>${ok ? '' : `<small>${any ? 'ตกได้ทั้งทะเลสาบและทะเล ตัวธรรมดาตัวไหนก็ได้' : ckSold(i) ? `ซื้อที่ครัวได้ ชิ้นละ ${ckCost(i)} LC` : 'ต้องตกเอง หรือซื้อที่ตลาดกลาง'}</small>`}</span><em>${h}/${k * n}</em>${any ? ckPick(i, k * n, no) : ''}</div>`; }).join('')}
    ${mkLack(fish.filter(([i]) => !ckAny(i)).map(([i]) => [i, r.in[i] * n]))}
    <div class="ckQ"><b>กี่จาน</b>${[1, 2, 3, 5].map(k => B(k, { fn: 'fkPopSet', set: { n: k } }, k === n ? 'on' : '')).join('')}</div>
    <div class="fkBt">${me.cook ? B('ทำจานที่ค้างอยู่ให้เสร็จก่อน', {}, '', true) : buy.length ? B(`ซื้อที่ขาด ${cost.toLocaleString('en-US')} LC`, { fn: 'kBuy', st: q.st, l: buy }, 'primary', me.money < cost) : fish.length ? B(ckAny(fish[0][0]) ? 'ไปตกปลา' : `ไปหา${esc(ckNm(fish[0][0]))}`, { fn: 'guide', key: fish[0][0] === 'any_sea' || G.items[fish[0][0]]?.sea ? 'pier_s1' : 'pier_l1' }, 'primary') : B(`ลงมือทำ ใช้พลัง ${e}`, { fn: 'ckGo', st: q.st, id: r.id, n, ...(no.length ? { no } : {}) }, 'primary')}</div></div>`;
};
Object.assign(FN, { ckGo(m) { send({ t: 'act', st: m.st, a: 'cook', rid: m.id, qty: m.n, ...(m.no ? { no: m.no } : {}) }); if ((me.energy ?? 99) >= 12 + 6 * (m.n - 1)) closePanel(); else FN.fkPop({}); } });
