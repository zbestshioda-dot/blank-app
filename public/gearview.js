// 🔨 the crafting workshop: craft-only furniture from materials (dropped while fishing, harvesting, working)
// 🛠️ equipment at the workshop: buy a starter piece, send pieces to be upgraded (1/3/5/7 days), smelt ore chips
const GSTAR = lv => lv >= 10 ? '#ff4a3a' : lv >= 7 ? '#a46bff' : lv >= 4 ? '#ffc83a' : '';
function gearHtml(st) {   // the tool shop: career tools, reel (its other careers' tools stand on the shelves, shopview.js; the workshop's pickaxe, PPE and smelter: craftview.js)
  const g = G.gear; if (!g) return '';
  const inv = me.inv || {}, T = g.types, nm = k => `${G.items[k]?.icon || ''}${esc(G.items[k]?.name || k)}`, my = [T[me.career] ? me.career : '', 'reel'].filter(Boolean);
  const bon = (t, lv) => Math.round(100 * (T[t]?.career ? ((G.shop?.tools?.[t]?.up || [0, .15, .3, .5])[Math.min(3, lv)] || 0) + (g.extra?.[lv] || 0) : (g.bonus?.[lv] || 0)));   // same as the server's boost()
  const what = t => T[t]?.career ? 'ค่าจ้าง' : 'ดึงปลาง่ายขึ้น';
  const perk = (t, to) => T[t]?.career && [4, 7, 10].includes(to) ? `<small class="gPerk">✨ ถึง +${to} แล้วทำงานหน้างานเร็วขึ้น ${{ 4: 20, 7: 40, 10: 60 }[to]}%</small>` : '';
  const inScope = t => t !== 'pick' && t !== 'ppe';
  const mine = Object.keys(inv).filter(k => inv[k] > 0 && G.items[k]?.kind === 'gear' && T[G.items[k].gt] && inScope(G.items[k].gt)).sort((x, y) => G.items[y].glv - G.items[x].glv);
  const top = my.map(t => mine.find(k => G.items[k].gt === t)).filter(Boolean);   // the piece you use now: first, with everything it needs
  const up = k => {
    const it = G.items[k], to = it.glv + 1, c = GSTAR(it.glv), big = top.includes(k);
    if (to > 12) return `<div class="item"><div class="em">${itemIco(k)}</div><div class="nm"><b style="color:${c}">${esc(it.name)}</b><small>${what(it.gt)} +${bon(it.gt, it.glv)}% · สูงสุดแล้ว 🔥</small></div></div>`;
    const need = Object.entries(g.mats?.[it.gt]?.[to] || {}), cost = g.cost?.[to] || 0, ok = me.money >= cost && need.every(([m, q]) => (inv[m] || 0) >= q);
    const chip = (txt, good) => `<span class="gNeed ${good ? 'ok' : 'no'}">${txt}</span>`;
    const ns = chip(`💰 ${cost.toLocaleString()} LC`, me.money >= cost) + need.map(([m, q]) => chip(`${nm(m)} ${inv[m] || 0}/${q}`, (inv[m] || 0) >= q)).join('');
    const btn = B(`ส่งอัปเกรด +${to}`, { t: 'act', st, a: 'gsend', k }, ok ? 'primary' : '', !ok);
    return `<div class="item gearRow ${big ? 'big' : ''}"><div class="em">${itemIco(k)}</div><div class="nm"><b style="color:${c}">${esc(it.name)}</b>${inv[k] > 1 ? ` x${inv[k]}` : ''}
      <span class="gBon">${what(it.gt)} <b>+${bon(it.gt, it.glv)}%</b> → <b class="up">+${bon(it.gt, to)}%</b></span>${perk(it.gt, to)}<span class="gNeeds">${ns}<span class="gNeed">⏳ รอ ${g.hours?.[to] || 0} ชม.</span></span></div>${btn}${mkLack(need)}</div>`;
  };
  const garden = ['hoe', 'wcan'].map(tool => {
    if (!inv[tool]) return '';
    const level = me.farmKit?.[tool] || 0, item = G.items[tool], step = item.farmLevels[level];
    const current = farmLevel(tool)?.name || item.name;
    if (!step) return `<div class="item"><div class="em">${itemIco(tool)}</div><b>${current} · สูงสุดแล้ว</b></div>`;
    const i = (me.gup || []).findIndex(u => u.t === tool);
    const row = (info, btn) => `<div class="item gearRow"><div class="em">${farmIcon(step.art, 36)}</div><div class="nm"><b>${current} → ${step.name}</b><small>${farmEffect(step)}</small>${info}</div>${btn}</div>`;
    if (i >= 0) {
      const min = Math.max(0, Math.ceil((me.gup[i].done - Date.now() - clockOff) / 60000));
      return row('<small>⏳ อีก ' + min + ' นาที · ใช้ขั้นเดิมได้ระหว่างรอ</small>', B('↩️ ยกเลิก', { t: 'act', st, a: 'gcancel', i }, 'warn', !min));
    }
    const need = Object.entries(step.need), full = me.gup?.length >= 3;
    const ok = !full && me.money >= step.price && need.every(([m, q]) => inv[m] >= q);
    const chips = need.map(([m, q]) => `<span class="gNeed ${inv[m] >= q ? 'ok' : 'no'}">${nm(m)} ${inv[m] || 0}/${q}</span>`).join('');
    return row(`<span class="gNeeds"><span class="gNeed ${me.money >= step.price ? 'ok' : 'no'}">${money(step.price)}</span>${chips}<span class="gNeed">⏳ ${step.hours} ชม.</span></span>`,
      B(full ? 'คิวเต็ม' : 'ส่งอัปเกรด', { t: 'act', st, a: 'gsend', k: 'farm_' + tool + '_' + (level + 1) }, ok ? 'primary' : '', !ok) + mkLack(need));
  }).join('');
  const wait = (me.gup || []).map((u, i) => u && T[u.t] && inScope(u.t) ? `<div class="item"><div class="em">⏳</div><div class="nm"><b>${T[u.t].icon}${esc(T[u.t].name)} → +${u.to}</b><small>เสร็จใน ${Math.max(0, Math.ceil((u.done - Date.now()) / 3600e3))} ชม. · ระหว่างนี้ร้านให้ยืมขั้น +${u.to - 1} ใช้ โบนัสไม่หาย</small></div>${B('↩️ ยกเลิก', { t: 'act', st, a: 'gcancel', i }, 'warn')}</div>` : '').join('');   // ↩️ wrong tap: get everything back
  const hasGear = k => mine.some(ik => G.items[ik].gt === k) || (me.gup || []).some(u => u && u.t === k);
  const buy = my.filter(k => !hasGear(k)).map(k => `<div class="item gearRow"><div class="em">${toolIco(k, 1, 32)}</div><div class="nm"><b>${esc(T[k].name)}</b><span class="gBon">${T[k].career ? 'ต้องมีก่อนทำงานอาชีพนี้' : what(k)}</span></div>${B(money(T[k].price), { t: 'act', st, a: 'gbuy', g: k }, k === me.career ? 'primary' : 'good', me.money < T[k].price)}</div>`).join(''), rest = mine.filter(k => !top.includes(k));
  return `<div class="noFind">
    <div class="list" style="margin-top:8px">${top.map(up).join('')}${wait}${buy}</div>
    ${garden ? '<div class="secT">🌱 เครื่องมือสวน</div><div class="sub">ใช้แร่ถลุงจากโรงช่างคราฟ · คิวรวม 3 ชิ้น · รับอัตโนมัติเมื่อเสร็จ</div><div class="list">' + garden + '</div>' : ''}
    ${rest.length ? `<details style="margin-top:8px"><summary>🎒 อุปกรณ์ชิ้นอื่น (${rest.length})</summary><div class="list">${rest.map(up).join('')}</div></details>` : ''}
    <details style="margin-top:8px"><summary>❔ อัปเกรดยังไง</summary><div class="sub">อุปกรณ์อาชีพ +2 กับ +3 ใช้แค่เงิน · ⭐ +4–6, 🌟 +7–9 และ 🔥 +10–12 ใช้แร่ถลุงแล้วกับชิ้นส่วนด้วย · ชิ้นส่วนได้จากการทำงาน ว่างงานได้จากการตกปลา · ชิ้นส่วนอาชีพอื่นที่เหลือ แลกเป็นของอาชีพเราได้ที่โรงช่างคราฟ · แร่ตีได้ที่ป่าพิษแล้วถลุงที่โรงช่างคราฟ · ขาดชิ้นไหนกดซื้อจากผู้เล่นได้ที่ใต้อุปกรณ์</div></details></div>`;
}