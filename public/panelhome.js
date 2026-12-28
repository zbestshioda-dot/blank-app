'use strict';
// 🏠 windows at home: bed, stairs, yard, box, condo, buying a home, the shabu pot (part of game.js: the server puts it back in place, see server/static.js;
// renderPanel in renderpanel.js calls these by the window's kind)
function panBed(k, st) {
  const s = STN(st), b = wd?.beds?.[s.idx];
  if (job('doctor') && b && b[1] !== myId) {
    const [name, , sym, hp, n, npc, dn] = b;
    const deal = b[7];
    if (!npc && !dn && !(deal && deal[0] === myId)) return `<h2>🛏️ ${esc(name)} · ❤️${hp}</h2><div class="sub">🤝 ตกลงค่ารักษากับคนไข้ก่อน คนไข้ต้องกดตกลง แล้วจึงเริ่มตรวจได้${deal ? ` · (ตกลงกับหมอคนอื่นไว้ ${money(deal[1])})` : ''}</div>
          <div class="rowf" style="margin-top:8px">ค่ารักษา/ครั้ง <input id="dfIn" type="number" value="300" min="0" max="1000" style="width:90px"> ${B('🤝 เสนอค่ารักษา', { fn: 'docfee', to: b[1] }, 'good')}</div>`;
    if (dn) return `<h2>🚨 ${esc(name)} หมดสติ!</h2><div class="sub">ต้องช่วยให้ฟื้นก่อน แล้วค่อยวินิจฉัยโรค</div>${B('💓 ปั๊มหัวใจ / ช่วยให้ฟื้น (⚡8)', { t: 'act', st, a: 'revive' }, 'primary big pulse')}`;
    if (n) {   // 🩺 examine first (the server times it): the symptoms and the treatments show when the exam is done
      if (!EXAM || EXAM.bed !== s.idx || EXAM.pid !== b[1] || EXAM.n !== n) { if (!EXAM || EXAM.sent + 1500 < performance.now() || EXAM.bed !== s.idx || EXAM.pid !== b[1]) { EXAM = { bed: s.idx, pid: b[1], n, sent: performance.now(), ready: 0 }; send({ t: 'act', st, a: 'exam' }); } }
      const left = EXAM.ready ? Math.ceil((EXAM.ready - Date.now() - clockOff) / 1000) : 3;
      if (left > 0) { clearTimeout(EXAM.tm); EXAM.tm = setTimeout(() => refreshPanel(), 400);
        return `<h2>🛏️ ${esc(name)}${npc ? ' <span class="tag">ชาวเมือง</span>' : ''} · ❤️${hp}</h2><div class="jobbox" style="text-align:center">🩺 <b>กำลังตรวจอาการ...</b> ${left} วิ<br><small>ฟังชีพจร วัดไข้ ดูอาการ (ยืนอยู่ข้างเตียงนะ)</small></div>`; }
    }
    const opts = n ? Object.entries(G.treatments).map(([k, tr]) => B(`${tr.icon} ${tr.name}`, { t: 'act', st, a: 'treat', tx: k }, 'good')).join('') : B('🩺 ตรวจร่างกาย + ให้ยาบำรุง', { t: 'act', st, a: 'treat', tx: 'checkup' }, 'good');
    return `<h2>🛏️ ${esc(name)}${npc ? ' <span class="tag">ชาวเมือง</span>' : ''} · ❤️${hp}</h2>
          <div class="item" style="display:block;font-size:13px"><b>อาการ:</b> ${sym.length ? sym.map(x => esc(x)).join(' · ') : 'ไม่มีอาการป่วย แค่อ่อนแรง'}${n > 1 ? ` <i>(ป่วย ${n} โรค รักษาทีละโรค)</i>` : ''}</div>
          ${n ? '<div class="sub" style="margin:4px 0 0">เลือกการรักษาที่ตรงกับอาการ (⚡8) ถูก = ได้ค่ารักษา · ผิด = คนไข้สุขภาพลด · ⚠️ คนไข้อาจบ่นอาการที่ไม่เกี่ยวกับโรคมา 1 อย่าง</div>' : ''}<div class="treat">${opts}</div>`;
  }
  if (b && b[1] === myId) return `<h2>🛏️ คุณนอนรอหมออยู่</h2><div class="sub">หมอออนไลน์จะได้รับแจ้งเตือน · เดินออกเพื่อลุกจากเตียง</div>${(me.dz || []).map(d => itemRowRaw(G.diseases[d].icon, G.diseases[d].name, G.diseases[d].sym.join(' · '), '')).join('')}`;
  if (b) return `<h2>🛏️ เตียงนี้มีคนไข้แล้ว</h2><div class="sub">${esc(b[0])} นอนรอหมออยู่</div>`;
  return `<h2>🛏️ เตียงคนไข้</h2><div class="sub">นอนรอให้หมอผู้เล่นมาวินิจฉัยและรักษา (ถูกกว่าเคาน์เตอร์มาก)</div>${B('🛏️ นอนรอหมอ', { t: 'act', st, a: 'lie' }, 'primary big')}`;
}
function panHstair(p, st) {
  const s = STN(st), h = wd?.houses?.[s.idx], lv = h?.[8] || 0, to = s.down ? s.fl - 1 : s.fl + 1, mine = me.house === s.idx;
  if (s.down) return `<h2>🪜 ${esc(s.label)}</h2>${B(`⬇️ ลงไปชั้น ${to}`, { t: 'act', st, a: 'go' }, 'primary big')}${mine ? B('🛋️ จัดบ้าน', { fn: 'open', kind: 'homedeco' }) : ''}`;
  const built = to <= 1 + lv;
  return `<h2>🪜 ${esc(s.label)}</h2><div class="sub">บ้านหลังนี้มี ${1 + lv} ชั้น (สูงสุด ${G.shop.floors} ชั้น) · ชั้นใหม่เป็นห้องว่างขนาดเท่าชั้นล่าง จัดวางเฟอร์นิเจอร์ได้ตามใจ</div>
        ${built ? B(`⬆️ ขึ้นไปชั้น ${to}`, { t: 'act', st, a: 'go' }, 'primary big') : mine ? mhGrow(p) : `<div class="sub">🔒 ยังไม่มีชั้น ${to}</div>`}
        ${mine ? B('🛋️ จัดบ้าน', { fn: 'open', kind: 'homedeco' }) : ''}`;
}
function gardenCare(h, k, pl) {
  const season = ['🌷 ใบไม้ผลิ', '☀️ ร้อน', '🍂 ใบไม้ร่วง', '❄️ หนาว'][me.gardenSeason];
  const box = furnPos(h, 'yship')?.[0] === 9;
  let html = '<div class="jobbox"><b>ฤดูปลูก ' + season + '</b> · หว่านตรงฤดูได้เพิ่ม 1 ชิ้น';
  if (pl) {
    const ripe = pl[1] <= Date.now() + clockOff;
    html += '<br>' + (pl[2] ? '💧 ชุ่มน้ำ' : 'ดินแห้ง') + (pl[3] ? ' · 🌱 โบนัสฤดู' : '') + (pl[4] ? ' · ' + farmIcon('fertilizer', 18) + ' ใส่ปุ๋ยแล้ว' : '') + (pl[5] ? ' · ผักยักษ์ +2' : '');
    html += '<br>ส่งขาย ' + gardenGrade(pl) + ' · น้ำ ปุ๋ย และฤดู อย่างละ 1 ดาว';
    if (!ripe && !pl[4]) html += B(farmIcon('fertilizer', 30) + ' ใส่ปุ๋ย 5 LC · เร็วขึ้น 15% ลุ้นผักยักษ์', { t: 'yfarm', op: 'fertilize', k }, 'good big');
    if (ripe && box) html += B('📦 เก็บและส่งขายช่องนี้', { t: 'yfarm', op: 'ship', k }, 'good big');
  }
  html += box ? '<br>เก็บเข้ากระเป๋าเองจะได้ผักปกติ' : '<br>📦 วางกล่องส่งขายจากร้านต้นไม้ในสวนเพื่อขายตามดาว';
  html += '</div>';
  for (const tool of ['hoe', 'wcan']) {
    if (!me.inv?.[tool]) continue;
    const current = me.farmKit?.[tool] || 0;
    G.items[tool].farmLevels.forEach((step, i) => {
      const title = farmIcon(step.art, 30) + ' ' + step.name + ' · ' + farmEffect(step);
      const queued = i === current && me.gup?.some(u => u.t === tool);
      const need = Object.entries(step.need).map(([id, n]) => G.items[id].name + ' ×' + n).join(' · ');
      html += '<div>' + (i < current ? '✓ ' : queued ? '⏳ ' : '🔒 ') + title +
        (i < current ? '' : queued ? ' · กำลังอัปเกรด' : '<small> · ' + money(step.price) + ' · ' + need + ' · ' + step.hours + ' ชม.</small>') + '</div>';
    });
  }
  if (me.inv?.hoe || me.inv?.wcan) html += B('🛠️ ไปร้านอุปกรณ์ · ส่งอัปเกรด', { fn: 'guide', key: 'toolshop' }, 'primary');
  return html;
}
// 👨‍🌾 the hired gardener (GARD in server/farm.js)
function gardenHand() {
  const g = G.gard, left = (me.gdn || 0) - Date.now() - clockOff, h = Math.ceil(left / 36e5), full = left > (g.max - 1) * 864e5;
  return `<div class="jobbox"><b>คนสวน</b> · ${left > 0 ? `ดูแลอยู่ เหลือ ${h >= 48 ? Math.floor(h / 24) + ' วัน' : h + ' ชม.'}` : 'หว่านเมล็ดแล้วรดน้ำให้ทันที ผักโตไวขึ้นอีก 15%'}${full ? '' : B(left > 0 ? `จ้างต่ออีก 1 วัน ${money(g.price)}` : `จ้าง 1 วัน ${money(g.price)}`, { t: 'yfarm', op: 'gard' }, 'good big', me.money < g.price)}</div>`;
}
function panYfield(st) {
  const k = st.slice(3), h = wd?.houses?.[me.house];
  if (near?.house !== me.house || !h) return '<h2>🌱 แปลงผัก</h2><div class="sub">แปลงผักของเจ้าของบ้าน</div>';
  const pl = (h[10] || {})[k], slow = false;
  if (G.shop.furniture[fbase(k)]?.tile) {
    const bed = soilBedOf(h, k), cr = h[10] || {}, empty = bed.filter(o => !cr[o]).length, ripe = bed.filter(o => cr[o] && cr[o][1] <= Date.now() + clockOff).length, dry = bed.filter(o => cr[o] && cr[o][2] === 0 && cr[o][1] > Date.now() + clockOff).length;
    const haveOf = id => (me.inv?.['sd_' + id] || 0) + (me.fseed?.[id] || 0), npc = id => wd?.mk?.[id]?.npc || Math.round(G.items[id].base * .5);   // 🎁 free seeds + 🌱 packets in the bag
    const info = (id, c, have) => `${c.seasonName} · โต ~${Math.round(c.grow * (slow ? 1.25 : 1) / 60 * 10) / 10} นาที · ช่องละ 1-2 หน่วย · ขายได้ ~${money(npc(id))}/หน่วย${have ? ` · มีเมล็ด ${have}` : ''}`;
    const seeds = Object.entries(G.crops).map(([id, c]) => [id, c, haveOf(id)]), mine = seeds.filter(q => q[2]).sort((x, y) => npc(y[0]) - npc(x[0])), none = seeds.filter(q => !q[2]);
    const rows = mine.map(([id, c, have]) => itemRow(id, B(heldTool === 'sd_' + id ? 'ถืออยู่' : farmIcon('seeds') + ' ถือไปหว่าน', { fn: 'holdSeed', crop: id }, 'good', heldTool === 'sd_' + id), info(id, c, have))).join('');   // the seeds you have come first
    const crops = Object.entries(me.inv || {}).filter(([id, q]) => q > 0 && G.crops[id]), nCrop = crops.reduce((t, x) => t + x[1], 0);
    return `<h2>🟫 แปลงดิน ${bed.length} ช่อง</h2><div class="sub">ว่าง ${empty} · กำลังโต ${bed.length - empty - ripe} · สุกแล้ว ${ripe}${pl ? ` · ช่องนี้: ${G.items[pl[0]].icon} <span class="cd" data-t="${pl[1]}"></span>` : ''}</div>
          ${gardenHand()}${gardenCare(h, k, pl)}<div class="jobbox">🌱 ถือเมล็ดแล้วหันหาช่องว่าง กดปุ่มใหญ่เพื่อหว่านทีละช่อง · 🧺 ผักสุกแล้วหันหา กดปุ่มใหญ่เพื่อเก็บ</div>${dry ? me.inv?.wcan > 0 ? `<div class="jobbox">🚿 แห้ง ${dry} ช่อง · ถือบัวแล้วหันหาทีละช่อง กดปุ่มใหญ่ ผักโตเร็วขึ้นเท่าตัว</div>${heldTool === 'wcan' ? '' : B('🚿 ถือบัวรดน้ำ', { fn: 'holdTool', item: 'wcan' }, 'good big')}` : B(`📍 แห้ง ${dry} ช่อง · ไปซื้อบัวรดน้ำที่ร้านต้นไม้`, { fn: 'guide', key: 'plantshop' }, 'good big') : ''}
          ${rows ? `<div class="secT">🌱 เมล็ดที่มี</div><div class="list">${rows}</div>` : `<div class="jobbox">🌱 ยังไม่มีเมล็ดในกระเป๋า</div>${B('📍 ไปซื้อที่ร้านต้นไม้', { fn: 'guide', key: 'plantshop' }, 'primary big')}`}
          ${nCrop ? `<div class="secT">💰 ผักในกระเป๋า ${nCrop} ชิ้น</div>${B(`📍 ไปขายที่ตลาดกลาง (ได้ราว ${money(crops.reduce((t, [id, q]) => t + npc(id) * q, 0))})`, { fn: 'guide', key: 'market' }, 'big')}` : ''}
          <div class="sub">💡 ผักที่ไม่ได้รดน้ำโตช้าลงครึ่งหนึ่ง · วาง💦 สปริงเกลอร์ (ร้านเฟอร์นิเจอร์ › สวน) ไว้กลางแปลงแล้วจะรดน้ำรอบตัวให้เองทุกครั้งที่ปลูก · ฝนตกก็รดให้ · ชาวเมืองขอผักบ่อย ให้ราคาดีกว่าตลาด</div>
          ${B(FARM_TAGS ? '🏷️ ซ่อนป้ายเวลาเหนือผัก' : '🏷️ แสดงป้ายเวลาเหนือผัก', { fn: 'farmTags' })}${none.length ? `<div class="secT">🌳 เมล็ดอื่น ซื้อได้ที่ร้านต้นไม้</div><div class="list">${none.map(([id, c]) => itemRow(id, '', info(id, c, 0))).join('')}</div>` : ''}`;
  }
  if (!pl) {
    const haveOf3 = id => (me.inv?.['sd_' + id] || 0) + (me.fseed?.[id] || 0) >= 3 ? 1 : 0;
    const rows = Object.entries(G.crops).sort((x, y) => haveOf3(y[0]) - haveOf3(x[0])).map(([id, c]) => itemRow(id, B(heldTool === 'sd_' + id ? 'ถืออยู่' : farmIcon('seeds') + ' ถือไปหว่าน', { fn: 'holdSeed', crop: id }, 'good', heldTool === 'sd_' + id || (me.inv?.['sd_' + id] || 0) + (me.fseed?.[id] || 0) < 3), `โต ~${Math.round(c.grow * (slow ? 1.25 : 1) / 60 * 10) / 10} นาที · ได้ ${c.min}-${c.max} · ราคาตลาด ~${money(wd?.mk?.[id]?.ref || G.items[id].base)}`)).join('');
    return `<h2>🌱 แปลงผักในสวน</h2><div class="sub">เลือกเมล็ดมาถือ แล้วกดปุ่มใหญ่ข้างแปลงเพื่อหว่าน · ใช้ 3 เมล็ด (⚡5) · ซื้อเมล็ดที่ร้านต้นไม้ · เก็บแล้วขายที่ตลาดกลาง</div><div class="list">${rows}</div>`;
  }
  const it = G.items[pl[0]];
  return `<h2>${it.icon} ${esc(it.name)}</h2><div class="sub"><span class="cd" data-t="${pl[1]}"></span> · สุกแล้วยืนข้างแปลง กดปุ่มใหญ่เพื่อเก็บเกี่ยว (⚡6)</div>`;
}
function panHbox() {   // 📦 the home storage box: take things back into the bag
  const bx = Object.entries(me.box || {}).filter(([id, q]) => G.items[id] && q > 0), used = bx.reduce((s0, [, q]) => s0 + q, 0);
  const rows = bx.sort((a, b) => itemGrade(b[0]) - itemGrade(a[0]) || G.items[b[0]].base * b[1] - G.items[a[0]].base * a[1]).map(([id, q]) => itemRow(id, `<div class="col2">${B('หยิบ 1', { t: 'box', a: 'take', item: id, n: 1 })}${B(`หยิบหมด ${q}`, { t: 'box', a: 'take', item: id, n: q }, 'good')}</div>`, `ในกล่อง ${q}`).replace('class="item"', `class="item ig${itemGrade(id)}"`)).join('');
  return `<h2>📦 กล่องเก็บของ <small>${used}/500</small></h2><div class="sub">เก็บของจากกระเป๋า: เปิด 🎒 กระเป๋า เลือกของ แล้วกด 📦 ใส่กล่อง (ต้องอยู่ในบ้านตัวเอง)</div><div class="list">${rows || '<div class="sub">กล่องยังว่าง</div>'}</div>${B('🎒 กลับไปกระเป๋า', { fn: 'open', kind: 'bag' })}`;
}
function panCondo(k, st) {   // 🏢 the lobby counter: rent a room by the week, pick its style
  const c = me.condo, ok = c && c.until > Date.now() + clockOff, d = ok ? Math.ceil((c.until - Date.now() - clockOff) / 864e5) : 0;
  const STY = [['min', '🤍 มินิมอลไม้ขาว'], ['pink', '🎀 พาสเทลชมพู'], ['loft', '🖤 ลอฟต์อินดัสเทรียล'], ['thai', '🪷 ไทยโมเดิร์น']];
  const rent = [1, 2, 4].map(w => B(`${ok ? 'ต่อ' : 'เช่า'} ${w} สัปดาห์ · ${money(2000 * w)}`, { t: 'act', st, a: 'rent', w }, w === 1 && !ok ? 'primary' : '', ok && d + w * 7 > 28)).join('');
  return `<h2>🏢 คอนโด Life Condo</h2><div class="sub">ห้องสตูดิโอพร้อมอยู่ วิวเมือง มีครัว เตียง ระเบียง · นอนพักได้พลังงาน +50⚡ (ทุก 2 นาที) · ไม่ต้องซื้อบ้าน</div>
        ${c ? `<div class="npItem">🔑 ห้อง <b>${esc(c.no)}</b> · ${ok ? `เหลือสัญญา <b>${d} วัน</b>` : '<b style="color:#e05555">สัญญาหมดแล้ว</b>'}</div>` : ''}
        <div class="secT">📝 สัญญาเช่า (สัปดาห์ละ ${money(2000)} · ล่วงหน้าได้สูงสุด 28 วัน)</div><div class="grid2">${rent}</div>
        ${c ? `<div class="secT">🛋️ สไตล์ห้อง (เปลี่ยนได้ฟรี)</div><div class="grid2">${STY.map(([k, n]) => B(n + (c.style === k ? ' ✓' : ''), { t: 'act', st, a: 'style', s: k }, c.style === k ? 'good' : '')).join('')}</div>` : ''}
        <div class="sub" style="margin-top:8px">ขึ้นห้องได้ที่ 🛗 ลิฟต์ด้านขวา</div>`;
}
function panCelev(st) {
  const c = me.condo, ok = c && c.until > Date.now() + clockOff;
  return `<h2>🛗 ลิฟต์ขึ้นห้องพัก</h2>${ok ? `<div class="sub">ห้อง ${esc(c.no)} ของคุณ</div>${B(`⬆️ ขึ้นห้อง ${esc(c.no)}`, { t: 'act', st, a: 'up' }, 'primary big')}` : `<div class="sub">${c ? 'สัญญาเช่าหมดแล้ว ต่อสัญญาที่เคาน์เตอร์นิติบุคคล' : 'ลิฟต์ใช้ได้เฉพาะผู้เช่า · เช่าห้องได้ที่เคาน์เตอร์นิติบุคคลทางซ้าย'}</div>`}`;
}
function panCbed(st) {
  const s = STN(st), u = wd?.condo?.[s.idx], mine = u && u[0] === me.name;
  return mine ? `<h2>🛏️ เตียงนอน · ห้อง ${esc(u[2])}</h2><div class="sub">นอนแล้วได้พลังงาน หายง่วง หายอ่อนเพลีย (ทุก 2 นาที)</div>${B('😴 นอนพัก (+50⚡)', { t: 'act', st, a: 'sleep' }, 'primary big')}` : '<h2>🛏️ เตียงนอน</h2><div class="sub">นอนได้เฉพาะคนเช่าห้องนี้</div>';
}
function panHbed(st) {
  const s = STN(st), h = wd?.houses?.[s.idx], own = me.house === s.idx && !(h && h[5]), rent = me.rent && me.rent.idx === s.idx;
  return own || rent ? `<h2>🛏️ เตียงนอน</h2><div class="sub">นอนแล้วได้พลังงาน หายง่วง หายอ่อนเพลีย (ทุก 2 นาที)</div>${B(`😴 นอนพัก (+${50 + (own ? me.comfort * 2 : 0)}⚡)`, { t: 'act', st, a: 'sleep' }, 'primary big')}` : '<h2>🛏️ เตียงนอน</h2><div class="sub">นอนได้เฉพาะเจ้าของบ้านหรือผู้เช่า</div>';
}
function panEstate(p, k, st) {
  const LV = G.homeLv || [], lv = Math.max(1, Math.min(LV.length, me.hown?.lv || 1)), nx = LV[lv];
  const mineSlot = me.house >= 0, friends = [...P.values()].filter(o => o.id !== myId && !o.npc && (me.contacts || []).some(c => c.n === o.name));
  const visit = friends.length ? `<div class="sub" style="margin-top:10px"><b>👥 ไปเยี่ยมบ้านเพื่อน</b> (เพื่อนต้องบันทึกเบอร์คุณไว้ด้วย)</div><div class="list">${friends.map(o => itemRowRaw('🏡', esc(o.name), 'ออนไลน์อยู่', B('ไปเยี่ยม', { t: 'act', st, a: 'visit', id: o.id }, 'good'))).join('')}</div>` : '';
  const card = (L, k, cls) => `<div class="look fcard ${cls}"><canvas data-spr="${L.spr}" width="96" height="80"></canvas><small>${k + 1}. ${esc(L.name)}</small><em>${k ? money(L.price) : 'ฟรี'}</em></div>`;
  const ladder = `<div class="sub" style="margin-top:10px"><b>🏗️ ขั้นบ้านทั้งหมด</b> · อัปเกรดทีละขั้น ราคาแพงขึ้นเรื่อยๆ</div><div class="looks rshop">${LV.map((L, k) => card(L, k, k < lv ? 'on' : '')).join('')}</div>`;
  if (me.hown) {
    const cur = LV[lv - 1];
    return `<h2>🏡 สำนักงานอสังหาฯ</h2><div class="sub">${hoursTxt('estate')} · คุณจิ๋มดูแลบ้านทุกหลังในหมู่บ้าน</div>
          <div class="jobbox ok">🏠 <b>บ้านของคุณ: ${esc(cur?.name || 'บ้าน')}</b> · ขั้น ${lv}/${LV.length}<br><small>${mineSlot ? '📍 ตอนนี้ตั้งอยู่ในหมู่บ้านแล้ว' : '📍 กด "พาไปบ้านฉัน" เพื่อเรียกตั้งบ้านในหมู่บ้าน'}</small>
          <div class="grid2" style="margin-top:6px">${B('🏠 พาไปบ้านฉัน', { t: 'act', st, a: 'home' }, 'primary')}${B('💰 ขายบ้านคืน', { fn: 'confirmSell', st }, 'warn')}</div></div>
          ${mhGrow(p)}
          <details class="prefGroup"><summary>🏗️ ขั้นบ้านทั้งหมด</summary>${ladder}</details>${visit}`;
  }
  return `<h2>🏡 สำนักงานอสังหาฯ</h2><div class="sub">${hoursTxt('estate')} · <b>ทุกคนรับบ้านกระท่อมได้ฟรี</b> แล้วค่อยอัปเกรดทีละขั้น · บ้านของคุณจะไปตั้งในหมู่บ้านตอนที่คุณออนไลน์</div>
        ${LV[0] ? card(LV[0], 0, 'on') : ''}${B('🏠 รับบ้านกระท่อมฟรี', { t: 'act', st, a: 'buy', tier: 0, style: 0 }, 'good big')}<details class="prefGroup"><summary>🏗️ ขั้นบ้านทั้งหมด</summary>${ladder}</details>${visit}`;
}
function panShabu(k) {   // 🍲 shabu pot at home: the owner sets it, everyone drops one ingredient, then eats together
  const V = window.SHB, pot = V?.pot, left = pot ? Math.max(0, Math.ceil((pot.until - Date.now() - clockOff) / 60e3)) : 0;
  const head = `<h2>🍲 หม้อชาบูกินด้วยกัน</h2><div class="sub">ทุกคนในบ้านใส่วัตถุดิบคนละ 1 อย่าง แล้วกินพร้อมกัน · กินแล้วเพดานพลังงานเพิ่ม 30 นาที ยิ่งคนใส่เยอะยิ่งเพิ่มเยอะ (1 คน +10 · 2 คน +15 … 5 คน +30)</div>`;
  if (!V) return head + '<div class="sub">กำลังโหลด…</div>';
  if (!pot) return head + (V.mine ? B('🍲 ตั้งหม้อ · ค่าน้ำซุป 300 LC', { t: 'shabu', op: 'start' }, 'primary big', me.money < 300) : '<div class="jobbox">รอเจ้าของบ้านตั้งหม้อก่อนนะ 🍲</div>');
  const names = Object.keys(pot.add), n = names.length, gain = 10 + 5 * Math.min(Math.max(n, 1) - 1, 4);
  const rows = names.map(nm => { const it = G.items[pot.add[nm]]; return `<div class="item"><div class="em">${it?.icon || '🥢'}</div><div class="nm">${esc(nm)}<small>ใส่${esc(it?.name || 'วัตถุดิบ')}${pot.ate.includes(nm) ? ' · กินแล้ว 😋' : ''}</small></div></div>`; }).join('');
  let act;
  if (!pot.add[me.name]) {
    const mine = Object.entries(me.inv || {}).filter(([k, q]) => q > 0 && /^(crop|fish|meal)$/.test(G.items[k]?.kind || '')).sort((x, y) => (G.items[x[0]].base || 0) - (G.items[y[0]].base || 0)).slice(0, 12);
    act = `<div class="secT">🥢 เลือกวัตถุดิบใส่หม้อ (คนละ 1 อย่าง)</div>` + (mine.length ? `<div class="list">${mine.map(([k, q]) => itemRowRaw(G.items[k].icon, esc(G.items[k].name), `มี ${q}`, B('ใส่', { t: 'shabu', op: 'add', id: k }, 'good'))).join('')}</div>` : '<div class="sub">ไม่มีผัก ปลา หรืออาหารในกระเป๋า · ไปเก็บผักหรือตกปลามาก่อนนะ</div>');
  } else act = pot.ate.includes(me.name) ? '<div class="jobbox">😋 อิ่มแล้ว! ชวนเพื่อนมากินด้วยกันรอบหน้านะ</div>' : B(`😋 กินเลย · เพดาน +${gain}⚡ 30 นาที`, { t: 'shabu', op: 'eat' }, 'primary big');
  return head + `<div class="npItem">🔥 หม้อของ <b>${esc(pot.by)}</b> · เดือดอีก ${left} นาที · ใส่แล้ว ${n} คน</div>${act}<div class="secT">👥 คนที่ใส่แล้ว</div><div class="list">${rows || '<div class="sub">ยังไม่มีใครใส่</div>'}</div>`;
}
function billsBox() {
  const bills = me.bills || [], due = bills.reduce((s, b) => s + b.water + b.elec, 0);
  const rows = bills.map(b => itemRowRaw(b.late ? '⚠️' : '🧾', `ค่าน้ำค่าไฟเดือน${G.months[b.m % 12]} · บ้าน #${b.home + 1}`, `💧 ค่าน้ำ ${money(b.water)} · ⚡ ค่าไฟ ${money(b.elec)}${b.late ? ' · <b style="color:var(--bad)">เกินกำหนด (รวมค่าปรับ)</b>' : ' · จ่ายภายในสิ้นเดือนหน้า'}`, '')).join('');
  const next = me.date ? `${G.monthDays - me.date.day + 1} วันในเกม (${G.months[(me.date.month + 1) % 12]})` : '';
  if (!rows && !me.utilOff) return phNone('การเงิน', 'ไม่มีบิลค้างจ่าย', me.home >= 0 ? `ค่าน้ำค่าไฟรอบถัดไปในอีก ${next}` : 'ยังไม่มีบ้าน/บ้านเช่า ไม่ต้องจ่ายค่าน้ำค่าไฟ');
  return `${me.utilOff ? phNote(0, 'ถูกตัดน้ำตัดไฟ', 'นอนที่บ้านไม่ได้จนกว่าจะจ่าย') : ''}<h4>ค่าน้ำค่าไฟ</h4><div class="list">${rows}</div>${rows ? B(`💳 จ่ายทั้งหมด ${money(due)}`, { t: 'paybills' }, 'primary big') : ''}${me.home >= 0 ? `<div class="sub">บิลรอบถัดไปในอีก ${next}</div>` : ''}`;
}
function houseDoor(s, st) {
  const i = s.house, h = wd?.houses?.[i]; if (!h) return '';
  const [owner, cf, furn] = h, mine = me.house === i, friend = owner && !mine && (me.contacts || []).length >= 0;
  if (!owner) return `<h2>🌱 ที่ดินว่าง</h2><div class="sub">หมู่บ้านนี้เป็นบ้านของผู้เล่นที่ออนไลน์อยู่ · แปลงนี้ว่าง รอบ้านของผู้เล่นคนต่อไป</div><div class="jobbox">🏡 อยากมีบ้าน? ซื้อได้ที่ <b>คุณจิ๋ม สำนักงานอสังหาฯ</b> (ทางเข้าหมู่บ้าน) · ซื้อได้ทุกคน ไม่จำกัด${B('📍 พาไปหาคุณจิ๋ม', { fn: 'guide', key: 'estate' }, 'good')}</div>`;
  if (mine) {
    const T = G.homeLv?.[(me.hown?.lv || 1) - 1];
    return `<h2>🏠 บ้านของคุณ</h2><div class="sub">${T ? `🏠 ${T.name} · ` : ''}ความสบาย ⭐ <b>${me.comfort}</b> → พลังงานฟื้นเร็วขึ้น +${me.comfort * 3}% · บ้านจะตั้งอยู่ในหมู่บ้านตอนคุณออนไลน์ เพื่อนที่คุณบันทึกเบอร์ไว้เข้ามาเยี่ยมได้</div>
      ${B('🚪 เข้าบ้าน', { t: 'enter', st }, 'primary big')}
      <div class="sub" style="margin-top:10px">🛋️ ซื้อเฟอร์นิเจอร์ที่ร้านเฟอร์นิเจอร์ แล้วกดปุ่ม 🛋️ จัดบ้าน · 🏗️ ต่อเติมชั้นได้ที่บันไดในบ้าน · 🔓 ขยายสวนได้ที่ป้ายในสวน</div>
      ${(me.keep || []).length ? `<div class="sub" style="margin-top:8px"><b>🎁 ของพิเศษจากรางวัลเข้าเกม</b> ${me.keep.map(k => `${G.shop.furniture[k].icon} ${G.shop.furniture[k].name}`).join(' · ')}</div>` : ''}`;
  }
  return `<h2>🏠 บ้านของ ${esc(owner)}</h2><div class="sub">ความสบาย ⭐ ${cf} ${furn.length ? furn.slice(0, 20).map(k => G.shop.furniture[fbase(k)]?.icon || '').join('') : ''}</div>
    ${B('🚪 เข้าไปเยี่ยม', { t: 'enter', st }, 'primary big')}<div class="sub">เข้าได้ถ้าเจ้าของบ้านบันทึกเบอร์คุณไว้ (เป็นเพื่อนกัน) · ขอเบอร์ได้โดยแตะที่ตัวผู้เล่น</div>`;
}
// the lost-dog case: take it at the station, find the dog out in town before the time is up
