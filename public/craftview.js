'use strict';
/* 🔨 the workshop: what lies on your bench, the pieces you can make as cards (what you can make now comes first), the closer look with every material and where it comes from;
   second tab = mining gear and the smelter, third = swapping parts (partswap.js). Rules: server/craft.js, server/gear.js. (part of game.js: the server puts this file back at its `//#part craftview.js` line)
   Look = public/css/craftview.css */
const CV = { f: 'can' }, CV_FROM = { wood: 'ทำภารกิจอาชีพ เก็บผัก', cloth: 'ทำภารกิจอาชีพ', shell: 'ตกปลา', crystal: 'ตกปลา เก็บผัก ทำงาน (หายาก)', snow: 'ทำอะไรก็ได้ในเดือนธันวาคม', gshard: 'ซื้อด้วยเพชร หรือติดอันดับ 1–3 แข่งตกปลา' };
const CV_NM = { wood: 'ไม้', cloth: 'ผ้า', shell: 'หอย', crystal: 'คริสตัล', gshard: 'เพชร', snow: 'หิมะ' };
const cvOwn = id => (me.furniture || []).includes(id) || (me.keep || []).includes(id), cvOff = r => r.season && r.season !== new Date(Date.now() + 7 * 3600e3).getUTCMonth() + 1, cvHas = k => me.inv?.[k] || 0;
const cvCan = r => !cvOff(r) && !cvOwn(r.id) && Object.entries(r.in).every(([k, q]) => cvHas(k) >= q), cvPic = (id, w, h) => plF(id)?.big ? itemIco(plF(id).py, w * .8, h * .9) : `<canvas data-spr="${furnSpr(id)}" width="${w}" height="${h}"></canvas>`;
function craftHtml(st) {
  const gear = panel.workshop === 'gear', wait = (me.gup || []).some(u => u && (u.t === 'pick' || u.t === 'ppe'));
  const tabs = fkTabBar([['decor', '', 'ของแต่งบ้าน', { fn: 'qtab', set: { workshop: 'decor', pop: null } }], ['gear', '', 'อุปกรณ์เหมือง', { fn: 'qtab', set: { workshop: 'gear', pop: null } }], ['swap', '', 'แลกชิ้นส่วน', { fn: 'qtab', set: { workshop: 'swap', pop: null } }]], gear ? 'gear' : panel.workshop === 'swap' ? 'swap' : 'decor');
  if (panel.workshop === 'swap') return `<div class="fk cvv">${tabs}${swapHtml(st)}</div>`;
  if (gear) return `<div class="fk cvv">${tabs}${cvGear(st, wait)}</div>`;
  const L = (G.crafts || []).filter(r => G.shop.furniture[r.id]), can = L.filter(cvCan), own = L.filter(r => cvOwn(r.id)), todo = L.filter(r => !cvOwn(r.id));
  const f = CV.f === 'can' && !can.length ? 'todo' : CV.f, show = f === 'can' ? can : f === 'own' ? own : [...todo].sort((a, b) => cvCan(b) - cvCan(a) || !!cvOff(a) - !!cvOff(b));
  const mats = ['wood', 'cloth', 'shell', 'crystal', 'gshard', 'snow'].filter(k => k !== 'snow' || cvHas(k) || L.some(r => r.in.snow && !cvOff(r)));
  return `<div class="fk cvv">${tabs}<div class="cvB"><b>วัตถุดิบบนโต๊ะ</b><div>${mats.map(k => `<button data-m="${svJ({ fn: 'fkPop', k: 'cvMat', id: k, st })}">${itemIco(k, 34, 34)}<b>${cvHas(k)}</b><small>${CV_NM[k]}</small></button>`).join('')}</div></div>
    <div class="fkChips cvC">${[['can', `ทำได้เลย ${can.length}`], ['todo', `ยังไม่มี ${todo.length}`], ['own', `มีแล้ว ${own.length}`]].map(([k, t]) => B(t, { fn: 'cvF', k }, k === f ? 'on' : '')).join('')}</div>
    ${show.length ? `<div class="cvG">${show.map(r => { const F = G.shop.furniture[r.id], ok = cvCan(r), has = cvOwn(r.id);
      return `<button class="cvK${ok ? ' ok' : ''}${F.glow ? ' gl' : ''}" data-m="${svJ({ fn: 'fkPop', k: 'craft', id: r.id, st })}"><span class="cvP">${cvPic(r.id, 132, 96)}</span><b>${esc(F.name.replace(/ ✨$/, ''))}</b>${has ? '<small class="ok">มีแล้ว</small>' : cvOff(r) ? '<small>ทำได้เดือนธันวาคม</small>' : `<span class="cvN">${Object.entries(r.in).map(([k, q]) => `<i class="${cvHas(k) >= q ? 'ok' : ''}">${itemIco(k, 20, 20)}${Math.min(cvHas(k), 999)}/${q}</i>`).join('')}</span>`}</button>`; }).join('')}</div>` : '<p class="psN">ยังไม่มีของที่ทำเอง</p>'}</div>`;
}
FKPOP.craft = q => { const r = (G.crafts || []).find(x => x.id === q.id), F = G.shop.furniture[q.id]; if (!r || !F) return ''; const has = cvOwn(q.id);
  return `<div class="cvX"><span class="cvP${F.glow ? ' gl' : ''}">${cvPic(q.id, 220, 150)}</span><h4>${esc(F.name.replace(/ ✨$/, ''))}</h4><p>${F.glow ? 'ของตำนาน เรืองแสง · ' : ''}บ้านสบายขึ้น +${F.comfort} · ร้านไหนก็ไม่มีขาย</p>
    ${Object.entries(r.in).map(([k, n]) => `<div class="cvR${cvHas(k) >= n ? ' ok' : ''}">${itemIco(k, 34, 34)}<span><b>${esc(G.items[k].name)}</b><small>${CV_FROM[k] || itemWhere(k)}</small></span><em>${cvHas(k)}/${n}</em></div>`).join('')}${has || cvOff(r) ? '' : mkLack(Object.entries(r.in))}
    <div class="fkBt">${has ? B('มีแล้ว', {}, '', true) : B(cvOff(r) ? 'ทำได้เดือนธันวาคม' : cvCan(r) ? 'ลงมือทำ' : 'วัตถุดิบยังไม่ครบ', { t: 'act', st: q.st, a: 'make', rid: q.id }, 'primary', !cvCan(r))}</div><small class="cvY">${me.hown ? 'ทำเสร็จแล้วส่งไปที่บ้าน' : 'ยังไม่มีบ้าน ช่างโตเก็บไว้ให้ก่อน'}</small></div>`; };
FKPOP.cvMat = q => { const I = G.items[q.id], g = me.gems || 0, u = (G.crafts || []).filter(r => r.in[q.id] && !cvOwn(r.id)).length;
  return `<div class="cvX"><span class="cvP">${itemIco(q.id, 96, 96)}</span><h4>${esc(I.name)}</h4><p>มี ${cvHas(q.id)} ชิ้น · ใช้กับของที่ยังไม่มีอีก ${u} อย่าง</p><p>ได้จาก: ${CV_FROM[q.id] || itemWhere(q.id)}</p>
    ${q.id === 'gshard' ? `<div class="fkBt">${[1, 5].map(n => B(`ซื้อ ${n} ชิ้น 💎${G.shardGems * n}`, { t: 'act', st: q.st, a: 'shard', n }, n === 1 ? 'primary' : '', g < G.shardGems * n)).join('')}</div>` : ''}</div>`; };
// ------------------------------------------------------------------ ⛏️ mining gear + smelter
function cvGear(st) {
  const g = G.gear, T = g.types, inv = me.inv || {}, what = { pick: 'ตีแร่ได้มากขึ้น', ppe: 'กันพิษและซอมบี้' }, bon = lv => Math.round(100 * (g.bonus?.[lv] || 0));
  const all = Object.keys(inv).filter(k => inv[k] > 0 && G.items[k]?.kind === 'gear' && (G.items[k].gt === 'pick' || G.items[k].gt === 'ppe')).sort((a, b) => G.items[b].glv - G.items[a].glv);
  const card = k => { const it = G.items[k], to = it.glv + 1, max = to > 12, need = Object.entries(g.mats?.[it.gt]?.[to] || {}), cost = g.cost?.[to] || 0, ok = !max && me.money >= cost && need.every(([m, n]) => (inv[m] || 0) >= n);
    return `<div class="cvE"><span class="cvP" style="--k:${GSTAR(it.glv) || '#c9b48c'}">${itemIco(k, 64, 64)}<i>+${it.glv}</i></span><div><b>${esc(it.name)}${inv[k] > 1 ? ` x${inv[k]}` : ''}</b><small>${what[it.gt]} ${bon(it.glv)}%${max ? '' : ` <u>เป็น ${bon(to)}%</u>`}</small></div>
      ${max ? '<p>ขั้นสูงสุดแล้ว</p>' : `<div class="cvN"><i class="${me.money >= cost ? 'ok' : ''}"><img src="assets/hud/coin.webp?v=d2" alt="">${cost.toLocaleString('en-US')}</i>${need.map(([m, n]) => `<i class="${(inv[m] || 0) >= n ? 'ok' : ''}">${itemIco(m, 20, 20)}${esc(G.items[m]?.name || m)} ${inv[m] || 0}/${n}</i>`).join('')}</div><div class="fkBt">${B(`อัปเกรดเป็น +${to} รอ ${g.hours?.[to] || 0} ชม.`, { t: 'act', st, a: 'gsend', k }, 'primary', !ok)}</div>${mkLack(need)}`}</div>`; };
  const mine = ['pick', 'ppe'].map(t => { const k = all.find(x => G.items[x].gt === t), up = (me.gup || []).map((u, i) => [u, i]).filter(([u]) => u && u.t === t);
    return up.map(([u, i]) => `<div class="cvE"><span class="cvP">${toolIco(t, 1, 64)}</span><div><b>${esc(T[t].name)} กำลังเป็น +${u.to}</b><small>เสร็จใน ${Math.max(0, Math.ceil((u.done - Date.now() - clockOff) / 3600e3))} ชม. ระหว่างนี้ใช้ขั้น +${u.to - 1} ได้</small></div><div class="fkBt">${B('ยกเลิก รับของคืน', { t: 'act', st, a: 'gcancel', i })}</div></div>`).join('')
      + (k ? card(k) : up.length ? '' : `<div class="cvE"><span class="cvP">${toolIco(t, 1, 64)}</span><div><b>${esc(T[t].name)}</b><small>${t === 'pick' ? 'ไว้ตีหินและแร่ในป่าพิษ' : 'กันอากาศพิษในป่าพิษ'}</small></div><div class="fkBt">${B(`ซื้อ ${T[t].price.toLocaleString('en-US')} LC`, { t: 'act', st, a: 'gbuy', g: t }, 'primary', me.money < T[t].price)}</div></div>`); }).join('');
  const best = ['pick', 'ppe'].map(t => all.find(x => G.items[x].gt === t)), rest = all.filter(k => !best.includes(k));
  return `<div class="cvL">${mine}</div><div class="cvO"><h4>เตาถลุงแร่</h4><canvas data-spr="x_smelter" width="130" height="104"></canvas><p>เศษแร่ ${g.smeltN} ก้อน ถลุงได้ 1 แท่ง</p><div>${Object.entries(g.ores || {}).map(([o, [n, , cost, fail]]) => { const h = inv['or_' + o] || 0, ok = h >= g.smeltN && me.money >= cost;
    return `<div class="cvS">${itemIco('or_' + o, 40, 40)}<b>${n}</b><span class="cvD">${Array.from({ length: g.smeltN }, (_, i) => `<i class="${h > i ? 'on' : ''}"></i>`).join('')}</span><small>มี ${h} ก้อน · ${inv['in_' + o] || 0} แท่ง</small><small>สำเร็จ ${100 - Math.round(fail * 100)}%</small>${B(`ถลุง ${cost} LC`, { t: 'act', st, a: 'smelt', o }, '', !ok)}</div>`; }).join('')}</div></div>
    ${rest.length ? `<h4>ชิ้นอื่นในกระเป๋า</h4><div class="cvL">${rest.map(card).join('')}</div>` : ''}<p class="cvY">แร่และชิ้นส่วนได้จากการตีแร่ในป่าพิษ สุดถนนฝั่งตะวันตก ขาดชิ้นไหนกดซื้อจากผู้เล่นได้ที่ใต้อุปกรณ์</p>`;
}
Object.assign(FN, { cvF(m) { CV.f = m.k; FX.play('click'); refreshPanel(true); } });
