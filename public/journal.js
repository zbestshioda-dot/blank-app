// 📋 today's favours in one window (they were 9 pages here + 13 in the townsfolk list): ⭐ what to do now first, then one tab per place that sells the things
const RQ_TABS = [['top', '⭐ แนะนำ'], ['cs', '🏪 สะดวกซื้อ', 'cstore3'], ['sweet', '🍡 ขนมไทย', 'sweets'], ['park', '🎡 สวนสนุก', 'pshop'], ['wat', '🪔 ร้านในวัด', 'tshop'], ['farm', '🌾 ผัก/ตลาด', 'market'], ['fish', '🐟 ปลา'], ['part', '🧩 ชิ้นส่วน', 'market'], ['food', '🍳 อาหาร/อื่นๆ']], RQ_TOP = 6;
const reqShop = id => G.cstore?.items.includes(id) ? 'cs' : G.tshop?.items.includes(id) ? 'wat' : /^(luukchup|kanomkrok|coconutice|thaitea)$/.test(id) ? 'sweet' : G.pshop?.items.includes(id) ? 'park' : ({ crop: 'farm', fish: 'fish', part: 'part' })[G.items[id]?.kind] || 'food';
const reqGo = id => { const t = RQ_TABS.find(t => t[0] === reqShop(id)), it = G.items[id] || {}; return t[2] || (it.kind === 'fish' ? it.sea ? 'pier_s1' : 'pier_l1' : it.bake ? 'bakery' : it.kind === 'meal' ? 'restaurant' : it.plush ? 'arcade' : 'market'); };
const whereGet = id => { const it = G.items[id] || {}, s = reqShop(id); return s === 'sweet' ? 'ร้านขนมไทยป้าละมุน ริมบึง 🍡 (หรือร้านในสวนสนุก)' : s === 'park' ? 'ร้านขายของในสวนสนุก 🎡 (หรือตลาดกลาง)' : s === 'wat' ? 'ร้านของวัด 🪔 (หรือตลาดกลาง)' : it.plush ? 'ตู้คีบ / เกมเซ็นเตอร์ 🕹️ (หรือตลาดกลาง)' : it.kind === 'crop' ? 'สวนที่บ้านหรือตลาด' : it.kind === 'fish' ? it.sea ? 'การตกปลาในทะเล ฝั่งตะวันออก' : 'การตกปลาในทะเลสาบ' : it.kind === 'part' ? 'การทำงาน ภารกิจ ผู้เล่นคนอื่น หรือแลกที่โรงช่างคราฟ' : it.kind === 'meal' ? (it.bake ? 'ร้านเบเกอรี่หวานใจ' : 'ร้านอาหารหรือครัว') : 'ร้านสะดวกซื้อ / ตลาด'; };
const reqIco = (id, h) => ['fish', 'part'].includes(G.items[id]?.kind) ? `<span class="jIc">${itemIco(id, Math.round(h * 1.3), h)}</span>` : G.items[id]?.icon || '';   // a catch or a tool part shows its own picture
const reqTxt = r => `${reqIco(r.item, 24)}${esc(G.items[r.item]?.name || r.item)} x${r.n}`;
const reqHave = r => Math.min(me.inv?.[r.item] || 0, r.n);
// everything in the bag → some of it → nothing yet; the nearest person first; helped today = last
function reqSort(list, at) {
  const far = f => f.x == null || !at ? 999 : Math.hypot(f.x - at.x, f.y - at.y) + (f.area === at.area ? 0 : 500), k = f => f.req.done ? 3 : reqHave(f.req) >= f.req.n ? 0 : reqHave(f.req) ? 1 : 2;
  return list.map(f => [k(f), far(f), f]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}
// one trip to the shop: how many of each thing are still missing for this tab
function reqBuy(list) {
  const need = {}; for (const f of list) if (!f.req.done) need[f.req.item] = (need[f.req.item] || 0) + f.req.n;
  return Object.entries(need).map(([id, n]) => [id, n - (me.inv?.[id] || 0)]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
}
function journalPanel(p) {
  if (!FOLKS) return `<h2>คำขอวันนี้</h2><div class="fk"><div class="fkNo">กำลังโหลด...</div></div>`;
  const m = P.get(myId), all = reqSort(FOLKS.filter(f => f.req), m && { x: m.x, y: m.y, area: areaOf(m.x, m.y)?.id }), todo = all.filter(f => !f.req.done), ready = todo.filter(f => reqHave(f.req) >= f.req.n).length;
  const tab = RQ_TABS.find(t => t[0] === p.tab) || RQ_TABS[0], inTab = k => all.filter(f => reqShop(f.req.item) === k);
  const list = tab[0] === 'top' ? todo.slice(0, Math.max(RQ_TOP, Math.min(ready, 8))) : inTab(tab[0]), buy = tab[0] === 'top' ? [] : reqBuy(list), most = tab[0] === 'part' ? 4 : 8;
  const row = f => {
    const r = f.req, have = reqHave(r), full = have >= r.n, on = p.open === f.id, nm = esc(fkNm(f)), go = { fn: 'folkGo', id: f.npc, fid: f.id, name: f.name };
    return `<div class="jEntry${r.done ? ' done' : full ? ' full' : ''}${on ? ' on' : ''}"><div class="jHead"><div class="jTap" data-m="${svJ({ fn: 'jOpen', id: on ? '' : f.id })}"><span class="fkF">${fkPic(f, true)}</span><div><b>${nm}</b><span>${reqTxt(r)}</span><small>${r.done ? 'ช่วยแล้ววันนี้' : `มี ${have}/${r.n} · ได้ ${money(r.pay)}`}</small></div></div>${r.done ? '<i class="fkOk"></i>' : full ? B('ไปส่ง', go, 'primary') : B('หาของ', { fn: 'guide', key: reqGo(r.item) })}</div>
      ${on ? `<div class="jBody"><b>${esc(r.title)}</b><p>${esc(r.story)}</p><small>🔍 หาได้จาก${whereGet(r.item)}</small><small>📍 ${esc(f.doing || 'อยู่ในเมือง')} · ความสนิท +4</small>${r.done || full || !['fish', 'part'].includes(G.items[r.item]?.kind) ? '' : mkLack([[r.item, r.n]])}${r.done || full ? '' : `<div class="fkBt">${B(`ไปหา${nm}`, go)}</div>`}</div>` : ''}</div>`;
  };
  return `<h2>คำขอวันนี้</h2><div class="fk">${fkTop('ชาวเมือง', { fn: 'openFolks' }, 'คำขอวันนี้')}
    <div class="fkHd"><span><b>${todo.length ? 'วันนี้ช่วยใครดี' : 'ช่วยครบทุกคนแล้ววันนี้'}</b><small>${todo.length ? `ยังช่วยได้อีก ${todo.length} คน${ready ? ` · ของครบแล้ว ${ready} คน` : ''} · เลือกทำได้ตามใจ` : 'พรุ่งนี้มีเรื่องใหม่'}</small></span></div>
    <div class="fkChips">${RQ_TABS.map(([k, l]) => { const n = k === 'top' ? 0 : inTab(k).filter(f => !f.req.done).length; return `<button class="${k === tab[0] ? 'on' : ''}" data-m="${svJ({ fn: 'jTab', tab: k })}">${l}${n ? ` <i>${n}</i>` : ''}</button>`; }).join('')}</div>
    ${buy.length ? `<div class="jBuy"><span><b>ยังขาด</b> ${buy.slice(0, most).map(([id, n]) => `<em>${reqIco(id, 20)}${esc(G.items[id]?.name || id)} x${n}</em>`).join(' ')}${buy.length > most ? ' …' : ''}</span>${tab[2] ? B('ไปร้าน', { fn: 'guide', key: tab[2] }, 'primary') : ''}</div>` : ''}
    <div class="jList">${list.map(row).join('') || '<div class="fkNo">วันนี้ไม่มีคำขอที่ร้านนี้</div>'}</div></div>`;
}
