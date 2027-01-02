'use strict';
// 🏠 windows at home: bed, stairs, yard, box, condo, buying a home, the shabu pot (part of game.js: the server puts it back in place, see server/static.js;
// renderPanel in renderpanel.js calls these by the window's kind)
function panBed(k, st) {
  const s = STN(st), b = wd?.beds?.[s.idx];
  if (job('doctor') && b && b[1] !== myId) {
    const [name, , sym, hp, n, npc, dn] = b;
    const deal = b[7];
    const top = `<h2>🛏️ ${esc(name)}</h2><div class="rwM hp${hp < 40 ? ' low' : ''}"><span><b>${npc ? 'ชาวเมือง' : 'ผู้เล่น'}</b><em>❤️ ${hp}/100</em></span><i><s style="width:${hp}%"></s></i></div>`;
    if (!npc && !dn && !(deal && deal[0] === myId)) return `${top}<div class="rwQs"><b>ตกลงค่ารักษาก่อน</b><small>คนไข้กดตกลงแล้ว ถึงจะเริ่มตรวจได้${deal ? ` (ตกลงกับหมอคนอื่นไว้ ${money(deal[1])})` : ''}</small>
          <div class="rwO four">${[100, 300, 500, 1000].map(v => B(v.toLocaleString('en-US'), { fn: 'dfSet', v })).join('')}</div><label class="rwIn">ค่ารักษาต่อครั้ง<input id="dfIn" type="number" inputmode="numeric" value="300" min="0" max="1000"></label></div>${B('🤝 เสนอค่ารักษา', { fn: 'docfee', to: b[1] }, 'primary big')}`;
    if (dn) return `${top}<div class="rwL red"><i>🚨</i><b>หมดสติ</b><p>ช่วยให้ฟื้นก่อน แล้วค่อยวินิจฉัยโรค</p></div>${B('💓 ปั๊มหัวใจ (⚡8)', { t: 'act', st, a: 'revive' }, 'primary big pulse')}`;
    if (n) {   // 🩺 examine first (the server times it): the symptoms and the treatments show when the exam is done
      if (!EXAM || EXAM.bed !== s.idx || EXAM.pid !== b[1] || EXAM.n !== n) { if (!EXAM || EXAM.sent + 1500 < performance.now() || EXAM.bed !== s.idx || EXAM.pid !== b[1]) { EXAM = { bed: s.idx, pid: b[1], n, sent: performance.now(), ready: 0 }; send({ t: 'act', st, a: 'exam' }); } }
      const left = EXAM.ready ? Math.ceil((EXAM.ready - Date.now() - clockOff) / 1000) : 3;
      if (left > 0) { clearTimeout(EXAM.tm); EXAM.tm = setTimeout(() => refreshPanel(), 400);
        return `${top}<div class="rwL exam"><i>🩺</i><b>กำลังตรวจอาการ</b><p>ฟังชีพจร วัดไข้ ยืนข้างเตียงไว้นะ</p><em>${left} วิ</em></div>`; }
    }
    if (!n) return `${top}<div class="rwL"><i>🩺</i><b>ไม่ได้ป่วย แค่อ่อนแรง</b><p>ตรวจร่างกายแล้วให้ยาบำรุงก็พอ</p></div>${B('ตรวจร่างกาย + ให้ยาบำรุง', { t: 'act', st, a: 'treat', tx: 'checkup' }, 'primary big')}`;
    return `${top}<div class="rwSy"><b>คนไข้บอกว่า${n > 1 ? ` (มี ${n} โรค รักษาทีละโรค)` : ''}</b><div>${sym.map(x => `<span>${esc(x)}</span>`).join('')}</div><small>อาจมี 1 อาการที่ไม่เกี่ยวกับโรค</small></div>
          <div class="secT">เลือกการรักษา (⚡8)</div><div class="rwO tx">${Object.entries(G.treatments).map(([k, tr]) => B(`<i>${tr.icon}</i>${tr.name}`, { t: 'act', st, a: 'treat', tx: k })).join('')}</div><div class="sub">ถูกโรคได้ค่ารักษา ผิดโรคคนไข้เลือดลด</div>`;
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
function panHbox() {   // 📦 the home storage box: take things back into the bag
  const bx = Object.entries(me.box || {}).filter(([id, q]) => G.items[id] && q > 0), used = bx.reduce((s0, [, q]) => s0 + q, 0);
  const rows = bx.sort((a, b) => itemGrade(b[0]) - itemGrade(a[0]) || G.items[b[0]].base * b[1] - G.items[a[0]].base * a[1]).map(([id, q]) => itemRow(id, `<div class="col2">${B('หยิบ 1', { t: 'box', a: 'take', item: id, n: 1 })}${B(`หยิบหมด ${q}`, { t: 'box', a: 'take', item: id, n: q }, 'good')}</div>`, `ในกล่อง ${q}`).replace('class="item"', `class="item ig${itemGrade(id)}"`)).join('');
  return `<h2>📦 กล่องเก็บของ <small>${used}/500</small></h2><div class="sub">เก็บของจากกระเป๋า: เปิด 🎒 กระเป๋า เลือกของ แล้วกด 📦 ใส่กล่อง (ต้องอยู่ในบ้านตัวเอง)</div><div class="list">${rows || '<div class="sub">กล่องยังว่าง</div>'}</div>${B('🎒 กลับไปกระเป๋า', { fn: 'open', kind: 'bag' })}`;
}
function panCondo(k, st) {   // 🏢 the lobby counter: rent a room by the week, pick its style
  const c = me.condo, ok = c && c.until > Date.now() + clockOff, d = ok ? Math.ceil((c.until - Date.now() - clockOff) / 864e5) : 0;
  const STY = [['min', 'มินิมอลไม้ขาว'], ['pink', 'พาสเทลชมพู'], ['loft', 'ลอฟต์อินดัสเทรียล'], ['thai', 'ไทยโมเดิร์น']], pic = k => `<canvas class="vfit" data-spr="cs_bed_${k}" width="120" height="84"></canvas>`;
  const rent = [1, 2, 4].map(w => B(`<b>${w} สัปดาห์</b>${fkCoin(2000 * w)}`, { t: 'act', st, a: 'rent', w }, w === 1 && !ok ? 'on' : '', ok && d + w * 7 > 28)).join('');
  return `<h2>🏢 คอนโด Life Condo</h2>${c ? `<div class="rwM"><span><b>🔑 ห้อง ${esc(c.no)}</b><em>${ok ? `เหลือ ${d} วัน` : 'สัญญาหมดแล้ว'}</em></span><i><s style="width:${Math.min(100, d / 28 * 100)}%"></s></i></div>` : `<div class="cdR">${pic('min')}<p><b>ห้องสตูดิโอพร้อมอยู่</b>มีครัว เตียง ระเบียง วิวเมือง นอนพักได้ +50⚡ ไม่ต้องซื้อบ้าน</p></div>`}
        <div class="secT">${ok ? 'ต่อสัญญา' : 'เช่าห้อง'} (ล่วงหน้าได้สูงสุด 28 วัน)</div><div class="rwO three rent">${rent}</div>
        ${c ? `<div class="secT">แต่งห้อง เปลี่ยนได้ฟรี</div><div class="rwO two sty">${STY.map(([k, n]) => B(pic(k) + n, { t: 'act', st, a: 'style', s: k }, c.style === k ? 'on' : '')).join('')}</div>` : ''}
        <div class="sub">ขึ้นห้องได้ที่ลิฟต์ทางขวา</div>`;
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
          <div class="grid2" style="margin-top:6px">${B('🏠 พาไปบ้านฉัน', { t: 'act', st, a: 'home' }, 'primary')}${B('ขายบ้านคืน', { fn: 'confirmSell', st })}</div></div>
          ${mhGrow(p)}
          <details class="prefGroup"><summary>🏗️ ขั้นบ้านทั้งหมด</summary>${ladder}</details>${visit}`;
  }
  return `<h2>🏡 สำนักงานอสังหาฯ</h2><div class="sub">${hoursTxt('estate')} · <b>ทุกคนรับบ้านกระท่อมได้ฟรี</b> แล้วค่อยอัปเกรดทีละขั้น · บ้านของคุณจะไปตั้งในหมู่บ้านตอนที่คุณออนไลน์</div>
        ${LV[0] ? card(LV[0], 0, 'on') : ''}${B('🏠 รับบ้านกระท่อมฟรี', { t: 'act', st, a: 'buy', tier: 0, style: 0 }, 'good big')}<details class="prefGroup"><summary>🏗️ ขั้นบ้านทั้งหมด</summary>${ladder}</details>${visit}`;
}
function panShabu(k) {   // 🍲 shabu pot at home: the owner sets it, everyone drops one ingredient, then eats together
  const V = window.SHB, pot = V?.pot, left = pot ? Math.max(0, Math.ceil((pot.until - Date.now() - clockOff) / 60e3)) : 0;
  const head = '<h2>🍲 หม้อชาบูกินด้วยกัน</h2>', gain = n => 10 + 5 * Math.min(Math.max(n, 1) - 1, 4);
  const ladder = n => `<div class="shG"><small>ยิ่งคนใส่เยอะ เพดานพลังงานยิ่งเพิ่ม นาน 30 นาที</small><ol>${[1, 2, 3, 4, 5].map(i => `<li class="${i <= n ? 'on' : ''}"><b>+${gain(i)}</b>${i} คน</li>`).join('')}</ol></div>`;
  if (!V) return head + '<div class="sub">กำลังโหลด…</div>';
  if (!pot) return head + rwSteps([['🍲', 'เจ้าของบ้านตั้งหม้อ'], ['🥬', 'ทุกคนใส่ของคนละอย่าง'], ['😋', 'กินพร้อมกัน']]) + ladder(0) + (V.mine ? B('ตั้งหม้อ · ค่าน้ำซุป 300 LC', { t: 'shabu', op: 'start' }, 'primary big', me.money < 300) : '<div class="sub">รอเจ้าของบ้านตั้งหม้อก่อนนะ</div>');
  const names = Object.keys(pot.add), n = names.length, seat = nm => nm ? `<span class="in">${itemIco(pot.add[nm], 52, 40)}<b data-raw>${esc(nm)}</b>${pot.ate.includes(nm) ? '<small>กินแล้ว</small>' : ''}</span>` : '<span></span>';
  const bowl = `<div class="shP"><div>${Array.from({ length: Math.max(5, n) }, (_, i) => seat(names[i])).join('')}</div><small>หม้อของ ${esc(pot.by)} · เดือดอีก ${left} นาที</small></div>`;
  let act;
  if (!pot.add[me.name]) {
    const mine = Object.entries(me.inv || {}).filter(([k, q]) => q > 0 && /^(crop|fish|meal)$/.test(G.items[k]?.kind || '')).sort((x, y) => (G.items[x[0]].base || 0) - (G.items[y[0]].base || 0)).slice(0, 12);
    act = mine.length ? `<div class="secT">แตะของที่จะใส่ (คนละ 1 อย่าง)</div><div class="rwO three pick">${mine.map(([k, q]) => B(`${itemIco(k, 60, 44)}<b>${esc(G.items[k].name)}</b><small>มี ${q}</small>`, { t: 'shabu', op: 'add', id: k })).join('')}</div>` : '<div class="rwL"><i>🥬</i><b>ไม่มีของใส่หม้อ</b><p>ไปเก็บผักหรือตกปลามาก่อนนะ</p></div>';
  } else act = pot.ate.includes(me.name) ? '<div class="rwL"><i>😋</i><b>อิ่มแล้ว</b><p>ชวนเพื่อนมากินด้วยกันรอบหน้านะ</p></div>' : B(`😋 กินเลย เพดาน +${gain(n)}⚡`, { t: 'shabu', op: 'eat' }, 'primary big');
  return head + bowl + ladder(n) + act;
}
function billsBox() {
  const bills = me.bills || [], due = bills.reduce((s, b) => s + b.water + b.elec, 0);
  const rows = bills.map(b => itemRowRaw(b.late ? '⚠️' : '🧾', `ค่าน้ำค่าไฟเดือน${G.months[b.m % 12]} · บ้าน #${b.home + 1}`, `💧 ค่าน้ำ ${money(b.water)} · ⚡ ค่าไฟ ${money(b.elec)}${b.late ? ' · <b style="color:var(--bad)">เกินกำหนด (รวมค่าปรับ)</b>' : ' · จ่ายภายในสิ้นเดือนหน้า'}`, '')).join('');
  const next = me.date ? `${G.monthDays - me.date.day + 1} วันในเกม (${G.months[(me.date.month + 1) % 12]})` : '';
  if (!rows && !me.utilOff) return phNone('การเงิน', 'ไม่มีบิลค้างจ่าย', me.home >= 0 ? `ค่าน้ำค่าไฟรอบถัดไปในอีก ${next}` : 'ยังไม่มีบ้าน/บ้านเช่า ไม่ต้องจ่ายค่าน้ำค่าไฟ');
  return `${me.utilOff ? phNote(0, 'ถูกตัดน้ำตัดไฟ', 'นอนที่บ้านไม่ได้จนกว่าจะจ่าย') : ''}<h4>ค่าน้ำค่าไฟ</h4><div class="list">${rows}</div>${rows ? B(`💳 จ่ายทั้งหมด ${money(due)}`, { t: 'paybills' }, 'primary big') : ''}${me.home >= 0 ? `<div class="sub">บิลรอบถัดไปในอีก ${next}</div>` : ''}`;
}
function houseDoor(s, st) {
  const i = s.house, h = wd?.houses?.[i] || ['', 0, []];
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
