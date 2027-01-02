'use strict';
// 🎡 windows round the town: fair, lanterns, temple, pier, fish club, boats and rides (part of game.js: the server puts it back in place, see server/static.js;
// renderPanel in renderpanel.js calls these by the window's kind)
function panFairgame(st) { const g = G.fair.games[STN(st).k];
  const k = STN(st).k, how = { darts: ['ลูกดอก 6 ดอก', 'เป้าเล็งส่ายไปมา กดตอนเล็งตรงลูกโป่ง', 'ลูก'], ring: ['ห่วง 3 วง', 'กดตอนเข็มอยู่ในช่องสีเขียว ยิ่งเล่นยิ่งยาก', 'วง'], fish: ['เวลา 20 วินาที', 'ลากเบ็ดไปเหนือเป็ด แล้วกดเพื่อเกี่ยว', 'ตัว'] }[k], top = g.pay.length - 1;
  return `<h2>${esc(g.name)}</h2><div class="fk fgW">${fkName(esc(g.name))}<div class="fgS">${pplPic({ bg: frBg(), L: [{ f: pplMe(), x: 24 }], h: .74, d: .04 })}<i class="fg-${k}"></i></div>
    <div class="fgH"><b>${how[0]}</b><small>${how[1]}</small></div><div class="fkBt">${B(`เล่นเลย ${money(g.price)}`, { t: 'act', st, a: 'start' }, 'primary', me.money < g.price)}</div>
    <div class="fkHd"><b>รางวัลตามคะแนน</b></div><div class="fgP">${g.pay.map((v, i) => v ? `<span${i === top ? ' class="top"' : ''}><small>${i} ${how[2]}</small><b>${money(v)}</b>${i === top ? '<em>💎 1 กับตุ๊กตาตัวใหญ่</em>' : ''}</span>` : '').join('')}</div></div>`; }
function panLk(k, st) {
  const v = LKV || {}, K = G.lk.kinds;
  return `<h2>🪷 ท่าลอยกระทง</h2><div class="sub">เลือกกระทง เขียนคำอธิษฐาน แล้วลอยลงทะเลสาบ · ทุกคนในเมืองเห็นกระทงของคุณ · ลอยพร้อมเพื่อนข้างๆ = ลอยคู่ 💕<br>
        วันนี้ได้รางวัลอีก <b>${v.left ?? 3}</b> ครั้ง${v.fest ? ' · <b>🌕 วันลอยกระทง รางวัล x2!</b>' : ''} · ความคืบหน้าชุดฟรี <b>${Math.min(v.days || 0, v.need || 3)}/${v.need || 3}</b> วัน</div>
        <input id="lkWish" maxlength="40" placeholder="คำอธิษฐาน (ไม่บังคับ)" style="width:100%;margin:6px 0 8px">
        <div class="looks rshop">${Object.entries(K).map(([k, o]) => `<div class="look"><canvas data-lk="${o.sp}" width="72" height="64"></canvas><small>${esc(o.name)}</small>${B(money(o.price), { fn: 'lkFloat', st, kind: k }, 'good', me.money < o.price)}</div>`).join('')}</div>`;
}
function panLksky(st) {
  return `<h2>🏮 ปล่อยโคมลอย</h2><div class="sub">ปล่อยโคมลอยขึ้นฟ้า ขอให้ทุกข์โศกลอยไปกับโคม · ทุกคนในวัดเห็นโคมของคุณ${LKV?.fest ? ' · <b>วันนี้วันลอยกระทง ปล่อยโคมแรกฟรี!</b>' : ''}</div>
      <div class="looks rshop"><div class="look"><canvas data-lk="skylantern" width="72" height="72"></canvas><small>โคมลอย</small>${B(money(G.lk.sky), { t: 'act', st, a: 'release' }, 'primary')}</div></div>`;
}
function panFortune(k, st) {   // 🔮 tarot tent: pick a topic (3 face-down cards), one card a day; the new card flips over once
  const F = G.fortuneCfg, T = G.tarot || {}, ids = Object.keys(T), f = me.fortune;
  const css = `<style>.tcd{width:96px;height:128px;border-radius:10px;border:3px solid #d9a521;box-shadow:0 4px 14px rgba(60,20,90,.35);margin:0 auto}
        .tbk{background:radial-gradient(circle at 50% 45%,#f6d36b 0 9%,transparent 10%),repeating-linear-gradient(45deg,#3b1f6e 0 8px,#4a2a85 8px 16px);display:flex;align-items:flex-end;justify-content:center}
        .tpk{flex:1;text-align:center;cursor:pointer;background:none;border:0;padding:4px;transition:transform .15s}.tpk:hover:not(:disabled){transform:translateY(-6px)}.tpk:disabled{opacity:.45;cursor:default}
        .tpk b{display:block;margin-top:6px}.tfl{animation:tfl .9s ease-out}@keyframes tfl{0%{transform:rotateY(90deg) scale(.8);filter:brightness(3)}60%{transform:rotateY(0) scale(1.08)}100%{transform:none}}
        .tglow{animation:tglow 2.4s ease-in-out infinite}@keyframes tglow{50%{box-shadow:0 0 22px #b07cff}}</style>`;
  const head = `<h2>🔮 เต็นท์แม่หมอจันทรา</h2>${sftBox('shaman')}`;
  if (!f || !T[f.id]) {
    const poor = me.money + Math.max(0, me.bank || 0) < F.price; let bd = panel.bd; if (bd == null) try { bd = localStorage.lt_bd; } catch {} bd = bd == null || bd === '' ? -1 : +bd;
    const days = (window.LT_LANG === 'en' ? ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'] : ['อา','จ','อ','พ','พฤ','ศ','ส']).map((n, i) => B(n, { fn: 'fbd', d: i }, bd === i ? 'primary' : '')).join('');
    const picks = Object.entries(F.topics).map(([k, [ic, nm]]) => `<button class="tpk" data-m="${esc(JSON.stringify({ t: 'act', st, a: 'read', topic: k, bd }))}" ${poor || bd < 0 ? 'disabled' : ''}>
          <div class="tcd tbk tglow"><span style="font-size:30px;margin-bottom:10px">${ic}</span></div><b>${nm}</b></button>`).join('');
    return `${css}${head}<div class="jobbox" style="font-style:italic">"ตั้งจิตให้มั่น นึกถึงเรื่องที่อยากรู้... แล้วเลือกไพ่ใบที่ใจเรียกหา"<br><small>— แม่หมอจันทรา</small></div>
          <div class="sub" style="text-align:center;margin-top:8px">🎂 คุณเกิดวันอะไร (ชีวิตจริง)? แม่หมอจะดูดวงชีวิตจริงให้</div><div style="display:flex;gap:4px;justify-content:center;flex-wrap:wrap">${days}</div>
          <div style="display:flex;gap:6px;margin:10px 0">${picks}</div>
          <div class="sub" style="text-align:center">ค่าดูดวง ${money(F.price)} · วันละครั้ง · ถ้าได้ไพ่ดี แม่หมอแถมโชค ${money(F.bonus)}${poor ? '<br>⚠️ เงินไม่พอ' : ''}</div>${duangCard()}`;
  }
  const t = T[f.id], tp = F.topics[f.topic] || ['🔮', ''], key = f.d + f.id + f.topic, fresh = key !== tarotSeen; tarotSeen = key;
  const omen = f.good ? ['✨ ดวงดี', '#2e9e5b'] : t.s[f.r] < 0 ? ['⚠️ ระวัง', '#c0482b'] : ['🌙 กลางๆ', '#8a6d3b'];
  return `${css}${head}<div style="text-align:center"><div class="sub">${tp[0]} ดวง${esc(tp[1])}ของคุณวันนี้</div>
        <div class="${fresh ? 'tfl' : ''}" style="perspective:600px;margin:10px auto"><div class="tcd" style="width:120px;height:152px;background:url(assets/tarot.webp) -${ids.indexOf(f.id) * 120}px 0/${ids.length * 120}px 152px;image-rendering:pixelated;${f.r ? 'transform:rotate(180deg)' : ''}"></div></div>
        <b style="font-size:15px">${esc(t.n)}</b>${f.r ? '<div class="sub">(ไพ่กลับหัว)</div>' : ''}
        <div style="display:inline-block;margin:6px 0;padding:2px 10px;border-radius:99px;background:${omen[1]};color:#fff;font-size:12px">${omen[0]}</div>
        ${f.sees?.length ? `<div class="jobbox" style="text-align:left;line-height:1.6"><b>🔮 แม่หมอมองเห็นชีวิตจริงของคุณ...</b>${f.sees.map(x => `<div style="margin-top:4px">• ${esc(x)}</div>`).join('')}</div>` : ''}
        <div class="jobbox" style="font-size:15px;line-height:1.6"><b>🃏 ไพ่บอกว่า</b><br>"${esc(t[f.r ? 'rev' : 'up'][f.topic] || '')}"<br><small>— แม่หมอจันทรา</small></div>
        ${f.luck ? `<div class="sub">🍀 เลขนำโชควันนี้ <b>${f.luck.num}</b> · สีมงคล <b>${esc(f.luck.col)}</b>${f.luck.avoid ? ` · เลี่ยงสี <b>${esc(f.luck.avoid)}</b>` : ''}</div>` : ''}</div>
        ${f.paid ? `<div class="jobbox ok">🍀 ไพ่ดี! แม่หมอแถมโชคให้ ${money(f.paid)}</div>` : ''}<div class="sub" style="text-align:center">พรุ่งนี้มาเปิดไพ่ใหม่ได้อีกนะ</div>${duangCard()}`;
}
function panGhostw(p) {
  const g = GHOSTS.find(x => x.id === p.gid); if (!g) return '<h2>👻</h2><div class="sub">ผีตนนี้ไปสู่สุคติแล้ว</div>';
  const it = G.items[g.item] || {}, has = (me.inv[g.item] || 0) > 0, pay = Math.round(G.ghost.pay * (me.career === 'shaman' ? G.ghost.shamanMul : 1));
  return `<h2>👻 ${esc(g.name)}</h2><div class="rwSp"><img src="assets/cem/wisp.webp" alt="" draggable="false"><p>"${esc(g.ask)}"</p></div><div class="rwJ"><span>${itemIco(g.item)}</span><p><b>${esc(it.name || g.item)}</b>${has ? `มี ${me.inv[g.item]} ชิ้น` : `ยังไม่มี · หาที่: ${itemWhere(g.item)}`}</p><em>${fkCoin(pay)}${me.career === 'brahmin' ? '<small>ความดี +5</small>' : ''}</em></div>
        ${B('มอบให้ผี', { t: 'ghostgive', id: g.id }, 'primary big', !has)}`;
}
function panWpray(st) {
  const bl = (me.bless || 0) > Date.now() + clockOff ? `<div class="jobbox ok">✨ ได้พรอยู่ รายได้ทุกอย่าง +5% อีก ${Math.ceil((me.bless - Date.now() - clockOff) / 60000)} นาที</div>` : '';
  const h = hourNow(), A = me.alms, card = (i, t, s, x = '', c = '') => `<div class="rwW ${c}"><i>${i}</i><p><b>${t}</b>${s}</p>${x}</div>`;
  let monk = '';
  if (job('monk')) {
    if (A) { const n = A.got.filter(Boolean).length, all = n === A.pts.length; monk = card('🙏', all ? 'รับบาตรครบแล้ว' : 'กำลังบิณฑบาต', all ? 'ยืนหน้าพระประธาน แล้วรับปัจจัยจากวัด' : 'เดินตามลูกศรไปจุดใกล้สุด', `<span class="rwPg">${A.pts.map((_, i) => `<s${i < n ? ' class="on"' : ''}></s>`).join('')}</span>${B(all ? 'พาเดินกลับโบสถ์' : 'พาเดินไปจุดต่อไป', { fn: 'roundGo' }, 'primary big')}`); }
    else if (me.almsDay === dayNow()) monk = card('🙏', 'วันนี้บิณฑบาตแล้ว', 'พรุ่งนี้เช้าตื่นมาออกใหม่นะ', '', 'ok');
    else monk = card('🌅', 'บิณฑบาตตอนเช้า', `05:00–10:00 ในเกม · ${waitTxt([5, 10])}`, B('ออกบิณฑบาต (⚡6)', { t: 'act', st, a: 'alms' }, 'primary big', !(h >= 5 && h < 10)));
    const D = Math.min(3, me.monkD || 0);
    monk += card('🍚', me.monkFull ? 'ฉันอิ่มก่อนเพลแล้ว' : 'ฉันอาหาร 05:00–12:00', me.monkFull ? 'บ่ายถึงค่ำหิวช้าลง 60%' : 'อิ่มก่อนเที่ยง บ่ายถึงค่ำหิวช้าลง 60% หลังเพลได้แค่น้ำปานะ', '', me.monkFull ? 'ok' : '')
      + card('🧘', me.tid ? 'มีฉายา "ทิด" แล้ว' : `บวชมาแล้ว ${me.monkD || 0} วัน`, me.tid ? 'บวชต่อได้เรื่อยๆ' : D >= 3 ? 'ลาสิกขา (ลาออก) ได้แล้ว ได้ฉายาถาวร "ทิด" + จิตใจสงบ' : 'ครบ 3 วันแล้วลาสิกขา ได้ฉายาถาวร "ทิด" + จิตใจสงบ', me.tid ? '' : `<span class="rwPg">${[0, 1, 2].map(i => `<s${i < D ? ' class="on"' : ''}></s>`).join('')}</span>`);
  }
  if (me.career === 'brahmin') monk += card('🔱', 'คุณเป็นพราหมณ์', 'มองเห็นผีเร่ร่อน ช่วยผีได้เงิน โชคปลาหายากดีขึ้น', '', 'ok') + sftBox('brahmin');
  else if ((me.virtue || 0) >= 1000) monk += card('🔱', 'อาชีพลับ พราหมณ์', `ความดีถึง 1000 แล้ว เทวดาเปิดทางให้ · ${G.careers.brahmin.desc}`, B('รับเป็นพราหมณ์', { t: 'act', st, a: 'brahmin' }, 'primary big', me.jobWait > 0), 'gold');
  const off = me.inv.offering || 0;
  return `<h2>🛕 พระอุโบสถ</h2>${bl}${card('🙏', 'ไหว้พระขอพร', off ? `ใช้ชุดธูปเทียน 1 ชุด (มี ${off})` : 'ขอพรให้ทำงานรุ่ง ใช้ชุดธูปเทียนจากร้านค้าวัดก็ได้', B(off ? 'ไหว้พระ' : `ไหว้พระ ${money(G.templeq?.pray || 20)}`, { t: 'act', st, a: 'pray' }, 'primary big'))}${monk}${fmPray(st)}${job('monk') ? '' : staffHint('monk')}`;
}
function panPier(st) {
  const s = STN(st) || waterNear; if (!s) return '<h2>🎣 ตกปลา</h2><div class="sub">เดินไปริมน้ำก่อนนะ</div>';
  const c = me.cast, pool = G.fish[s.pool] || [];
  const here = pool.filter(([id]) => id && G.items[id].rar), got = here.filter(([id]) => me.fishdex?.[id]).length;
  const rod = G.rods[me.rodEq], max = me.fishLv >= G.fishing.maxLv, done = Math.round(got / Math.max(1, here.length) * 100);
  const tags = [1, 2, 3, 4, 5].map(r => [r, here.filter(([id]) => G.items[id].rar === r).length]).filter(([, n]) => n).map(([r, n]) => `<span class="rtag r${r}">${G.fishRarity[r]} ${n}</span>`).join('');
  const head = `<h2>🎣 ${esc(s.label)}</h2>${rod ? `<div class="rwJ"><span>${rodIco(me.rodEq, 44)}</span><p><b>${esc(rod.name)}</b>เปลี่ยนเบ็ดได้ที่ร้านน้าเล็ก</p><em>Lv.${me.fishLv}<small>${max ? 'สูงสุด' : `${me.fishXp % G.fishing.xpPerLv}/${G.fishing.xpPerLv}`}</small></em></div>` : ''}`;
  const pond = `<div class="rwM"><span><b>ปลาแถวนี้ที่ตกได้แล้ว</b><em>${got}/${here.length}</em></span><i><s style="width:${done}%"></s></i><div class="rwTg">${tags}</div></div>`;
  if (!me.rod) return `${head}<div class="rwL"><i>🎣</i><b>ต้องมีเบ็ดตกปลาก่อน</b><p>ซื้อได้กับน้าเล็กที่สมาคมประมง ${money(G.fishing.rod)} ใครก็ตกปลาได้ ไม่ต้องสมัครงาน</p></div>${B('พาไปซื้อเบ็ด', { fn: 'guide', key: 'staff_fishing' }, 'primary big')}${pond}`;
  if (c?.state === 'wait') return `${head}<div class="rwL exam"><i>🎣</i><b>รอปลากินเบ็ด</b><p>อย่าเพิ่งดึง ดึงเร็วไปปลาหนี</p></div>${B('ดึงเบ็ด', { t: 'act', st, a: 'reel', pos: -1 }, 'big')}`;
  if (c) return `${head}<div class="rwL"><b>ปลากินเบ็ดแล้ว!</b><p>กดตอนขีดขาวอยู่ในแถบเขียว</p></div><div class="fbar" id="fBar"><div class="zone" id="fZone"></div><div class="mark" id="fMark"></div></div>${B('🎣 ดึง!', { fn: 'reel' }, 'primary big pulse')}`;
  return `${head}${B('🎣 เหวี่ยงเบ็ด (⚡8)', { t: 'act', st, a: 'cast' }, 'primary big')}${pond}${fcHere(s.pool)}${meritBox(s, st)}${B('เปิดสมุดปลา', { fn: 'open', kind: 'lbook', set: { go: 'fish' } })}${max ? '' : `<div class="sub">ตกปลาจน Lv.${G.fishing.maxLv} ได้ชุดนักตกปลา</div>`}`;
}
function panFishclub(p, st) {
  const fish = Object.entries(me.inv).filter(([id, q]) => q > 0 && G.items[id]?.kind === 'fish').sort((a, b) => (G.items[b[0]].base || 0) * b[1] - (G.items[a[0]].base || 0) * a[1]);
  const fo = (wd?.fo || []).map(o => { const it = G.items[o.item], h = me.inv[o.item] || 0, left = Math.max(0, Math.ceil((o.until - (Date.now() + clockOff)) / 60e3));
    return itemRow(o.item, B(h >= o.qty ? 'ส่งเลย' : `มี ${h}/${o.qty}`, { fn: 'fishAsk', q: 'order', n: o.qty, sum: o.pay, item: o.item, m: { t: 'act', st, a: 'order', id: o.id } }, 'good', h < o.qty), `ต้องการ <b>${o.qty} ตัว</b> · ค่าจ้าง <b style="color:var(--acc)">${money(o.pay)}</b> · เหลือ ${left} น.`); }).join('');
  const foReady = (wd?.fo || []).filter(o => (me.inv[o.item] || 0) >= o.qty).length;
  const foBox = `<div class="sub">ส่งครบก่อนได้ก่อน! จ่ายแพงกว่ารับซื้อปกติหลายเท่า · ปลาไม่พอซื้อจากผู้เล่นที่ตลาดได้</div><div class="list">${fo}</div>`;
  const fSel = fish.some(([id]) => id === p.fsel) ? p.fsel : fish[0]?.[0] || '';
  const unlockFish = fish.filter(([id]) => !LOCKS.has(id) && !G.items[id].nosell);
  const unlockCnt = unlockFish.reduce((s, [, q]) => s + q, 0);
  const unitPrice = id => wd?.mk?.[id]?.farm ?? Math.round(G.items[id].base * .45);
  const unlockVal = unlockFish.reduce((s, [id, q]) => s + unitPrice(id) * q, 0);
  const en = window.LT_LANG === 'en';
  const receipt = p.receipt ? `<div class="jobbox ok" role="status">✅ ${en ? 'Last sale' : 'ขายปลาครั้งล่าสุด'} · ${p.receipt.qty} ${en ? 'fish · Received' : 'ตัว · ได้รับจริง'} <b>${money(p.receipt.got)}</b></div>` : '';
  const fSlots = fish.map(([id, q]) => {
    const it = G.items[id], lk = LOCKS.has(id);
    return B(`${itemIco(id, 44, 34)}<i>${q > 999 ? '999+' : q}</i>${lk ? '<b class="bstar" style="right:2px;left:auto">🔒</b>' : ''}<s class="bnm">${esc(it.name)}</s>`, { fn: 'qtab', set: { fsel: id } }, `bslot r${it.rar || 1}${fSel === id ? ' on' : ''}`);
  }).join('');
  let fDet = '';
  if (fSel) {
    const it = G.items[fSel], q = me.inv[fSel] || 0, unit = unitPrice(fSel), lk = LOCKS.has(fSel);
    fDet = `<div class="jobbox fcDet"><div class="bdHead">${itemIco(fSel, 60, 48)}<div><b>${esc(it.name)}</b> ${rarTag(fSel)}<small>มี ${q.toLocaleString()} ตัว · รับซื้อ ~${money(unit)}/ตัว · รวม <b>~${money(unit * q)}</b>${lk ? ' · 🔒 ล็อกอยู่' : ''}</small></div></div>
          <div class="grid2" style="margin-top:6px">${B(lk ? '🔓 ปลดล็อกปลา' : '🔒 ล็อกปลาไว้', { fn: 'lock', item: fSel }, lk ? 'primary' : '')}${B(`💰 ขายชนิดนี้ (~${money(unit * q)})`, { fn: 'fishAsk', q: 'sell', n: q, sum: unit * q, item: fSel, m: { t: 'act', st, a: 'sell', item: fSel, qty: 'all' } }, 'good', lk)}</div></div>`;
  }
  const sellAllBar = fish.length ? `<div class="fcAll">${B(`💰 ขายทั้งหมด ${unlockCnt.toLocaleString()} ตัว ได้ราว ${money(unlockVal)}`, { fn: 'fishSellAll', st, cnt: unlockCnt, val: unlockVal }, 'good', !unlockCnt)}</div>` : '';
  // two pages: sell what you caught (first) / the order board; a badge counts the orders you can hand in now
  const tab = fo && (p.ftab === 'order' || (!p.ftab && !fish.length && !p.receipt)) ? 'order' : 'sell';
  const tabs = fo ? `<div class="tabs">${B('🐟 ขายปลา', { fn: 'qtab', set: { ftab: 'sell' } }, tab === 'sell' ? 'primary' : '')}${B('📋 ออเดอร์ปลา' + (foReady ? ` <i class="tcnt">${foReady}</i>` : ''), { fn: 'qtab', set: { ftab: 'order' } }, tab === 'order' ? 'primary' : '')}</div>` : '';
  const sell = fish.length ? `<div class="fcSell">${sellAllBar}<div class="bagSlots">${fSlots}</div>${fDet}</div><div class="sub">${en ? 'Estimated prices change with the market and quantity sold.' : 'ราคาประเมินเปลี่ยนตามตลาดและจำนวนที่ขาย'}</div>` : '<div class="sub" style="margin-top:10px">ยังไม่มีปลาในกระเป๋า ไปตกปลาที่ริมน้ำกันก่อน!</div>';
  return `<h2>${st === 'fishclub2' ? '🐟 ร้านขายปลา สาขา 2' : '🎣 สมาคมประมง'}</h2>${receipt}${nbSaleOffer(unlockFish, st, fSel)}${tabs}${tab === 'order' ? foBox : sell}
        <div class="sub">${hoursTxt('fishclub')} · แหล่งตกปลา: 🏞️ ทะเลสาบ (ใต้เมือง) · 🌊 ทะเล (ฝั่งตะวันออก) · 🪷 สระบัววัด</div>${st === 'fishclub2' ? `<div class="secT" style="margin-top:10px">🎣 เบ็ดตกปลา</div><div class="list">${rodRows(st)}</div>` : '<div class="jobbox">💬 ซื้อเบ็ด/อัปเกรดเบ็ด คุยกับ <b>น้าเล็ก</b> ที่ยืนอยู่ข้างๆ</div>'}${B('📖 สมุดปลา: ปลาประจำฤดู ปลาหิมพานต์', { fn: 'open', kind: 'lbook', set: { go: 'fish' } })}`;
}
function panRide(st) {
  const S = STN(st), R = G.rides?.[S?.k]; if (!R) return '';
  const mine = P.get(myId), on = mine?.pose === 'fun' && String(mine.fn).startsWith(S.k + ':'), n = ridersOf(S.k).size;
  const g = R.gain, pm = v => `+${Math.round(v * 60)}/นาที`;
  return `<h2>${R.icon} ${esc(R.name)}</h2><div class="sub">${esc(R.desc)} · <b style="color:var(--ok)">เล่นฟรี!</b> ครั้งละ ${R.mins} นาที · ตอนนี้มีคนเล่น ${n}/${R.cap}</div>
        <div class="grid2"><div class="item"><div class="nm">⚡ พลังงาน<small><b style="color:var(--ok)">${pm(g.energy)}</b></small></div></div><div class="item"><div class="nm">❤️ เลือด<small><b style="color:var(--ok)">${pm(g.health)}</b></small></div></div><div class="item"><div class="nm">⏱️ เวลา<small><b>${R.mins} นาที/ตั๋ว</b></small></div></div></div>
        ${on ? B('🚶 ลงจากเครื่องเล่น', { t: 'rideoff' }, 'big') : B(R.price ? `🎟️ ซื้อตั๋ว ${money(R.price)} แล้วเล่นเลย` : '🎉 เล่นเลย (ฟรี)', { t: 'act', st, a: 'play' }, 'primary big', n >= R.cap || me.money < R.price)}
        <div class="sub" style="margin-top:8px">ระหว่างเล่นได้พลังงาน เลือด และความสุขทุกวินาที · เดินออกเมื่อไหร่ก็ลงจากเครื่องเล่น</div>`;
}
function panProjsign(p) {   // 📜 the plaque on a finished building
  const d = PROJ?.done?.find(x => x.id === p.id); if (!d) return '<h2>📜 ป้าย</h2>';
  const u = PROJ.use?.find(x => x.id === d.id), when = d.t ? new Date(d.t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
  return `<h2>${d.icon} ${esc(d.name)}</h2><div class="rwPl"><i>${d.icon}</i><b>${esc(d.name)}</b><small>ชาวเมืองช่วยกันสร้าง${when ? ` · เสร็จ ${when}` : ''}</small><ol>${d.top.map((n, i) => `<li><em>${i + 1}</em><span data-raw>${esc(n)}</span></li>`).join('') || '<li>ทุกคนในเมือง</li>'}</ol></div>
        ${u ? B(u.used ? `${u.label} วันนี้แล้ว` : u.label, { t: 'proj', op: 'use', id: u.id }, 'primary big', !!u.used) : ''}${B('ดูโครงการทั้งหมด', { fn: 'open', kind: 'proj' })}`;
}
function panFbpost(p, k) {
  const n = Math.max(1, Math.min(NEWS.length, p.n || fbNewCount())), txt = fbText(n);
  return `<h2>📣 โพสต์ข่าวลงเฟส</h2><div class="sub">กดคัดลอก แล้วไปวางในกลุ่มเฟส · เลือกจำนวนรอบอัปเดตที่จะรวมในโพสต์ได้</div>
        <div class="tabs">${[1, 2, 3, 5].map(k => B(`${k} รอบ`, { fn: 'qtab', set: { n: k } }, n === k ? 'primary' : '')).join('')}</div>
        <textarea id="fbTxt" readonly style="width:100%;height:320px;font-size:14px;line-height:1.5;padding:8px;box-sizing:border-box;border-radius:8px">${esc(txt)}</textarea>
        <div style="margin-top:8px">${B('📋 คัดลอกข้อความ', { fn: 'fbCopy', n }, 'primary big')}</div>`;
}
