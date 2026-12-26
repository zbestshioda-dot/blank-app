// setInterval(() => { try { nevTick(); } catch (e) { console.error('nev', e); } }, 1000);   // off (user-set 10 Dec): scenes popped up by themselves when walking into a shop
// ⭐ starred bag items (this device): always listed first in the bag and in the gift list, so a gift is found before the NPC walks off
const STARS = new Set((() => { try { return JSON.parse(localStorage.getItem('lt_star') || '[]'); } catch { return []; } })());
// 🎒 bag slots: hold = info card · drag onto 📦 กล่อง (at home) = put into the box
let bagTipEl = null;
const bagTipOff = () => { bagTipEl?.remove(); bagTipEl = null; };
function bagTip(s, id) {
  const it = G.items[id]; if (!it) return; bagTipOff(); FX.play('click');
  const d = bagTipEl = document.createElement('div'); d.className = 'bagTip';
  d.innerHTML = `<div class="bdHead">${itemIco(id, 48, 40)}<div><b>${esc(it.name)}</b>${rarTag(id)}<small>มี ${(me.inv[id] || 0).toLocaleString()} ชิ้น · ${money(it.base)}/ชิ้น${LOCKS.has(id) ? ' · 🔒' : ''}</small></div></div>${it.eat ? `<small>เมื่อกิน: ${eatText(it.eat)}</small>` : ''}${it.desc ? `<small>${esc(it.desc)}</small>` : ''}${s.dataset.tip ? `<small class="tipMk">${esc(s.dataset.tip)}</small>` : ''}`;
  document.body.appendChild(d); bindSpr(d); const r = s.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight;
  d.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; d.style.top = (r.top - h - 8 < 6 ? r.bottom + 8 : r.top - h - 8) + 'px';
}
function bagDrag(root) {
  const boxEl = () => root.querySelector('.bagCats .bhome[data-m*="hbox"]'), over = (el, e) => { const r = el?.getBoundingClientRect(); return r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; };
  root.querySelectorAll('.bagSlots .bslot[data-m], .bgP button[data-m]').forEach(s => {
    let id; try { const M = JSON.parse(s.dataset.m), S = M.set || {}; id = S.gsel || S.msel || S.sel || M.id; } catch { } if (!G.items[id]) return;   // 🎒 bag + 🛒 market grids
    let st = null;   // { x, y, held, ghost }
    s.addEventListener('touchmove', e => { if (st && (st.held || st.ghost)) e.preventDefault(); }, { passive: false });   // a hold or a drag must not scroll the grid
    s.onpointerdown = e => {
      if (e.button) return; st = { x: e.clientX, y: e.clientY };
      const t = setTimeout(() => { if (st && !st.ghost) { st.held = 1; bagTip(s, id); } }, 450);
      const mv = e2 => {
        if (!st || (!st.ghost && Math.hypot(e2.clientX - st.x, e2.clientY - st.y) < 10)) return;
        clearTimeout(t); bagTipOff(); const b = boxEl(); if (!b) return;
        if (!st.ghost) { const g = st.ghost = s.cloneNode(true); g.removeAttribute('data-m'); g.className = 'bslot bghost'; g.style.width = s.offsetWidth + 'px'; g.style.height = s.offsetHeight + 'px'; document.body.appendChild(g); bindSpr(g); }
        st.ghost.style.left = e2.clientX - s.offsetWidth / 2 + 'px'; st.ghost.style.top = e2.clientY - s.offsetHeight / 2 + 'px'; b.classList.toggle('drop', over(b, e2));
      };
      const up = e2 => {
        clearTimeout(t); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); bagTipOff();
        if (st?.ghost) { st.ghost.remove(); const b = boxEl(); b?.classList.remove('drop'); if (e2.type === 'pointerup' && over(b, e2)) FN.boxPut({ item: id }); }
        if (st?.ghost || st?.held) hamDragged = Date.now();   // the click after a hold/drag must not also select
        st = null;
      };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    };
  });
}
// 🃏 compact shop cards (pets / outfits / furniture): hold a card = its full details in a pop-up
function cardHold(root) {
  root.querySelectorAll('.looks.cmp > .look,.list.shopg > .item').forEach(c => {
    c.addEventListener('touchmove', e => { if (c._held) e.preventDefault(); }, { passive: false });
    c.addEventListener('pointerdown', e => {
      if (e.button) return; const x0 = e.clientX, y0 = e.clientY; c._held = 0;
      const t = setTimeout(() => { c._held = 1; FX.play('click'); bagTipOff();
        const d = bagTipEl = document.createElement('div'); d.className = 'bagTip cardTip'; const k = c.cloneNode(true); k.classList.add('full'); k.querySelectorAll('button').forEach(b => b.remove());
        const src = c.querySelectorAll('canvas'); k.querySelectorAll('canvas').forEach((cv, i) => { try { cv.getContext('2d').drawImage(src[i], 0, 0); } catch { } });
        d.appendChild(k); document.body.appendChild(d); const r = c.getBoundingClientRect(), w = d.offsetWidth, h = d.offsetHeight;
        d.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left + r.width / 2 - w / 2)) + 'px'; d.style.top = Math.max(6, r.top - h - 8 < 6 ? Math.min(innerHeight - h - 6, r.bottom + 8) : r.top - h - 8) + 'px'; }, 450);
      const mv = e2 => { if (Math.hypot(e2.clientX - x0, e2.clientY - y0) > 10) clearTimeout(t); };
      const up = () => { clearTimeout(t); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (c._held) { hamDragged = Date.now(); bagTipOff(); } c._held = 0; };   // the tap after a hold must not buy
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  });
}
const LOCKS = new Set((() => { try { return JSON.parse(localStorage.getItem('lt_lock') || '[]'); } catch { return []; } })());
const starFirst = (a, b) => (STARS.has(b[0]) ? 1 : 0) - (STARS.has(a[0]) ? 1 : 0);
const openRecs = () => { send({ t: 'frecs' }); openPanel({ kind: 'fishrecs' }); };
let EGGBOOK = null;
function eggBookPanel() {
  const book = EGGBOOK?.book || G.eggBook || [], found = new Set(EGGBOOK?.found || me.eggsFound || []), counts = EGGBOOK?.counts || {};
  const rows = book.map(b => {
    const ok = found.has(b.id), cnt = counts[b.id] || 0;
    return `<div class="item ${ok ? 'done' : ''}"><div class="em">${ok ? b.icon : '❓'}</div><div class="nm"><b>${ok ? esc(b.title) : '??? ความลับที่ยังไม่ถูกค้นพบ'}</b><small>${ok ? `✅ ค้นพบแล้ว${cnt ? ` · มีผู้ค้นพบทั้งเมือง ${cnt} คน` : ''}` : `💡 คำใบ้: ${esc(b.hint)}`}</small></div></div>`;
  }).join('');
  return `<h2>🕵️ สมุดล่าความลับเมือง (${found.size}/${book.length})</h2><div class="sub">สำรวจเมือง ทดลองโทรเบอร์แปลก ๆ พิมพ์รหัสลับ หรือมาตามเวลาพิเศษเพื่อปลดล็อกให้ครบทั้ง 18 ความลับ!</div><div class="list">${rows}</div>`;
}
function fishRecsPanel() {
  if (!FRECS) return `<h2>📜 สถิติปลาของเมือง</h2><div class="sub">กำลังโหลด...</div>`;
  const rows = FRECS.map((r, i) => `<div class="item"><div class="em">${itemIco(r.f)}</div><div class="nm">${esc(G.items[r.f]?.name || r.f)}${rarTag(r.f)}<small>${i < 3 ? ['🥇', '🥈', '🥉'][i] + ' ' : ''}${esc(r.n)}</small></div><b>${r.kg.toFixed(2)} กก.</b></div>`).join('') || '<div class="sub">ยังไม่มีใครทำสถิติ ตกตัวแรกเลย!</div>';
  return `<h2>📜 สถิติปลาของเมือง</h2><div class="sub">ปลาตัวที่หนักที่สุดของแต่ละชนิดตลอดกาล ใครตกได้หนักกว่าจะขึ้นชื่อแทนและประกาศทั้งเมือง</div><div class="list">${rows}</div>`;
}
function fcMsg(m) {
  const was = FCS.on; FCS = m;
  if (m.last && !m.on) toast(`🏆 แข่งตกปลาจบแล้ว ผู้ชนะ ${m.last.n} ${G.items[m.last.f]?.icon || '🐟'} ${m.last.kg.toFixed(2)} กก.`, '🏆');
  if (!was && m.on) FX.play('notice');
  fcChip(); if (panel?.kind === 'fishcomp') refreshPanel(true);
}
function fcChip() {
  let c = $('#fcChip');
  if (!c) { c = document.createElement('button'); c.id = 'fcChip'; c.onclick = () => openPanel({ kind: 'fishcomp' }); document.body.appendChild(c); makeDrag(c, 'lt_fcchip'); }
  if (!FCS.on) { c.classList.add('hidden'); return; }
  const left = Math.max(0, FCS.end - (Date.now() + clockOff) - (G?.toff || 0)), mm = Math.floor(left / 60000), ss = Math.floor(left / 1000) % 60;
  const t = FCS.me ? `· อันดับ ${FCS.me.rank} (${FCS.me.kg.toFixed(2)} กก.)` : '· ไปตกปลาเลย!', off = c.classList.contains('hidden') || !c.firstChild;
  if (c._t !== t) { c._t = t; c.innerHTML = `🏆🎣 <span>แข่งตกปลา</span> <b></b> <i>${t}</i>`; } c.querySelector('b').textContent = `${mm}:${String(ss).padStart(2, '0')}`; c.classList.remove('hidden'); c._fit?.(); if (off) popMoved();
}
setInterval(() => { if (FCS.on) fcChip(); }, 1000);
function fishCompPanel() {
  if (!FCS.on) return `<h2>🏆 แข่งตกปลา</h2><div class="sub">จัดทุกวัน 20:00–20:15 · ปลาตัวที่หนักที่สุดตัวเดียวของคุณคือคะแนน · รางวัล 🥇 ${money(5000)} + ฉายา 🎣 ราชาตกปลา 1 วัน 🥈 ${money(3000)} 🥉 ${money(1500)} · ร่วมสนุก ${money(200)} (ส่งทางจดหมาย) · เหยื่อแข่ง 🪱 ขายเฉพาะช่วงแข่ง</div>${B('📜 สถิติปลาของเมือง', { fn: 'fishRecs' })}`;
  const left = Math.max(0, FCS.end - (Date.now() + clockOff) - (G?.toff || 0)), medal = ['🥇', '🥈', '🥉'];
  const rows = (FCS.top || []).map((e, i) => `<div class="item"><div class="em">${medal[i] || `<b>${i + 1}</b>`}</div><div class="nm">${esc(e.n)}<small>${G.items[e.f]?.icon || '🐟'} ${esc(G.items[e.f]?.name || '')}</small></div><b>${e.kg.toFixed(2)} กก.</b></div>`).join('') || '<div class="sub">ยังไม่มีใครตกได้ ตัวแรกของคุณขึ้นอันดับ 1 ทันที!</div>';
  return `<h2>🏆 แข่งตกปลา</h2><div class="sub">เหลือ ${Math.ceil(left / 60000)} นาที · ผู้ร่วมแข่ง ${FCS.n || 0} คน · ปลาตัวที่หนักที่สุดตัวเดียวของคุณคือคะแนน</div>
    ${FCS.me ? `<div class="sub" style="font-weight:700">ของคุณ: อันดับ ${FCS.me.rank} · ${G.items[FCS.me.f]?.icon || '🐟'} ${FCS.me.kg.toFixed(2)} กก.</div>` : ''}
    <div class="list">${rows}</div>
    <div class="sub">รางวัล 🥇 ${money(FCS.prizes?.[0] || 5000)} 🥈 ${money(FCS.prizes?.[1] || 3000)} 🥉 ${money(FCS.prizes?.[2] || 1500)} · คนอื่นที่ตกได้ ${money(FCS.join || 200)} · ส่งทางจดหมาย ✉️ หลังจบ</div>
    <div class="grid2">${B(`🪱 เหยื่อแข่ง x5 ${money(250)}`, { fn: 'fcBait' }, 'good', (me.money || 0) < 250)}${B('📍 ไปท่าตกปลา', { fn: 'guidePt', x: 26, y: 67, area: 'town', label: 'ท่าตกปลา' }, 'primary')}</div>
    <div class="sub">🪱 มีเหยื่อแข่ง ${me.inv?.fcbait || 0} ชิ้น · ใช้อัตโนมัติตอนแข่ง ปลาที่ตกได้หนักขึ้น 20–50%</div>
    ${B('📜 สถิติปลาของเมือง', { fn: 'fishRecs' })}`;
}
function catchPop({ item: id, first, kg, clubPrice, pb, daily, achievements = [], quests = [], bonuses = [], note }) {
  const it = G.items[id]; if (!it) return;
  const old = $('.catchPop'); if (old) stgEnd(); $('#fishCue')?.classList.add('hidden');   // the fight is over: its box gives its place to the card
  const modal = $('.nbFishPop .nbCatchNotes'), en = window.LT_LANG === 'en';
  const d = document.createElement('div');
  d.className = modal ? 'catchDetails' : `catchPop r${it.rar}`;
  d.setAttribute('role', 'status');
  const bits = [], two = (long, short) => `<i>${long}</i><s>${short}</s>`;   // a small phone: a lower card with the short words (shapes 'low' and 'flat', style.css), so it finds a place beside the buttons
  if (!modal) d.innerHTML = `${fishBig(id) ? `<img class="cBig" src="${fishBig(id)}" alt="">` : itemIco(id, 96, 64)}<b>${esc(it.name)} ${rarTag(id)}</b>`;
  const line = text => {
    const el = document.createElement('small'); el.textContent = text; d.appendChild(el);
  };
  if (modal) d.insertAdjacentHTML('beforeend', rarTag(id));
  const badge = (ico, long, short = long) => modal ? line(ico + ' ' + long) : bits.push(`<span>${ico} ${long === short ? long : two(long, short)}</span>`);
  const weight = kg ? kg.toFixed(2) + (en ? ' kg' : ' กก.') : '', price = Number.isFinite(clubPrice) ? money(clubPrice) : '', club = en ? 'Club ~' : 'สมาคมรับซื้อ ~';
  if (weight || price) { line([weight, price && club + price].filter(Boolean).join(' · ')); if (!modal && price) d.lastChild.innerHTML = [weight, two(club, '~') + price].filter(Boolean).join(' · '); }
  if (first) badge('📖', en ? 'Added to fish collection' : 'บันทึกปลาชนิดใหม่แล้ว', en ? 'New!' : 'ชนิดใหม่');
  if (pb) badge('🏅', en ? 'Personal best!' : 'สถิติใหม่!');
  if (daily) { const n = `${daily.p}/${daily.n}${daily.done ? ' ✅ +' + daily.reward + ' LC' : ''}`; badge('🎣', `${en ? 'Daily' : 'รายวัน'} ${n}`, n); }
  if (bits.length) d.insertAdjacentHTML('beforeend', `<small class="cBits">${bits.join(' ')}</small>`);
  if (note) line(tr(note.replace(/^ · /, '')));
  for (const q of quests) {
    if (daily?.done && q.kind === 'done' && q.type === 'fish') continue;
    const label = q.text || (q.kind === 'wall' ? (en ? 'Weekly bonus' : 'โบนัสรายสัปดาห์') : (en ? 'Daily bonus' : 'โบนัสรายวัน'));
    line(`✅ ${tr(label)} +${money(q.reward)}${q.gems ? ' +💎' + q.gems : ''}${q.streak ? ' 🔥 ' + q.streak : ''}`);
  }
  for (const key of achievements) {
    const ac = G.ach?.find(x => x.id === key);
    if (ac) line(`🏅 ${tr(ac.title)} · ${ac.nt ? (en ? 'Claim in Achievements' : 'รับที่หน้าความสำเร็จ') + ' 💎' + ac.g : (en ? 'New title' : 'ฉายาใหม่')}`);
  }
  for (const b of bonuses) line(b.icon + ' ' + tr(b.msg));
  if (modal) { modal.before(d); return; }
  if (achievements.length) FX.play('medal'); else if (quests.length) FX.play('quest');
  stage(d, Math.min(6500, Math.max(3000, (d.childElementCount + bits.length) * 620)), { now: true, shapes: innerHeight > 600 ? ['', 'low', 'flat'] : ['low', 'flat'] });
}
// item icon: fish have their own pixel sprite; everything else is an emoji. Fish also carry a rarity tag.
const buffTxt = id => (G.items[id]?.buff || []).map(k => G.buffs?.[k] ? G.buffs[k].icon + G.buffs[k].name : '').join(' ');   // 🍳 a chef dish's buffs
// 🖼️ items that have no drawing of their own yet borrow one from the town art (no emoji on screen); meals show their fish
const ITEM_ART = { carrot: 'bld/cr_carrot_4', strawberry: 'bld/cr_strawberry_4', tomato: 'bld/cr_tomato_4', sunflower: 'bld/cr_sunflower_4', pumpkin: 'bld/cr_pumpkin_4', watermelon: 'bld/cr_watermelon_4', r_egg: 'kit/i_egg', r_milk: 'bld/i_milk',
  n_jasmine: 'cem/n_jasmine', n_moonshroom: 'cem/n_moonshroom', n_firefly: 'cem/n_firefly', n_moonstone: 'cem/n_moonstone', n_spiritpearl: 'cem/n_spiritpearl', c_saisin: 'cem/c_saisin', c_lamp: 'cem/c_lamp',
  chest: 'phapp/rewards', wood: 'bld/firewood', crystal: 'kit/i_gem', gshard: 'kit/i_gem', hoe: 'bld/ic_hoe', wcan: 'bld/ic_wcan' };
const farmEffect = step => step.energy ? 'ใช้แรง ' + step.energy + ' ต่อช่อง' : 'ลดเวลาที่เหลือ ' + step.reduction + '%';
const farmLevel = (id, kit = me?.farmKit) => G.items[id]?.farmLevels?.[kit?.[id] - 1];
const farmUpgradeArt = (id, kit) => farmLevel(id, kit)?.art || '';
const farmSpriteBase = (id, kit) => {
  const art = farmUpgradeArt(id, kit);
  return (art ? art + '_' : '') + (id === 'hoe' ? 'hoe_' : 'can_');
};
const farmIcon = (name, h = 24) => `<img src="assets/farmtool/${name}.webp" width="${h}" height="${h}" style="vertical-align:middle" alt="">`;
const itemIco = (id, w = 40, h = 30) => {
  if (farmUpgradeArt(id)) return farmIcon(farmUpgradeArt(id), h);
  if (ITEM_ART[id] && !G.items[id]?.img) return `<img class="rodI" src="assets/${ITEM_ART[id]}.webp" width="${h}" height="${h}" alt="" style="object-fit:contain">`;
  const it = G.items[id]; if (it?.pa !== undefined) return `<i class="ptA ptA-${id.slice(-1)}" style="width:${h}px;height:${h}px;background-size:${28 * h}px ${h}px;background-position:-${it.pa * h}px 0"></i>`;   // 🧩 the job's own part picture, glow = rarity colour
  if (it?.img) return `<img class="rodI" src="assets/${it.img}.webp" width="${h}" height="${h}" alt="">`; const c = it?.spr ? `<canvas class="fspr" data-spr="${it.spr}" width="${w}" height="${h}"></canvas>` : it?.icon ? `<span class="keepEmo">${it.icon}</span>` : ''; return it?.tic ? `<span class="ptI">${c}<b>${it.tic}</b></span>` : c; };
// 🎒 item grade 1–5: its own rarity (fish, pets…), else by value
const itemGrade = id => { const it = G.items[id] || {}, b = it.base || 0; return it.rar || it.pr || (b >= 500000 ? 5 : b >= 50000 ? 4 : b >= 2000 ? 3 : b >= 200 ? 2 : 1); };
const rarTag = id => { const r = G.items[id]?.rar || G.items[id]?.pr; return r ? `<span class="rtag r${r}">${G.fishRarity?.[r] || ''}</span>` : ''; };
const atMyHome = () => { const m0 = P.get(myId), r0 = m0 && areaOf(m0.x, m0.y); return !!(r0 && r0.rk === 'house' && r0.house === me.house && me.hown); };
const itemRow = (id, right, sub = '', eat) => { const it = G.items[id], et = eat && it.eat ? '🍚' + eatText(it.eat) : '', tg = [et, it.buff ? buffTxt(id) : ''].filter(Boolean).join(' '); return `<div class="item rr${itemGrade(id)}"><div class="em">${itemIco(id)}</div><div class="nm">${esc(it.name)}${rarTag(id)}${tg ? ` <span class="tag">${tg}</span>` : ''}${sub ? `<small>${sub}</small>` : ''}</div>${right}</div>`; };
const toolIco = (c, t, w = 36) => `<img class="rodI" src="assets/tools/${c}${Math.min(3, Math.max(1, t))}.webp" width="${w}" height="${w}" alt="">`;   // 🛠️ career tool per level (public/assets/tools/)
const rodIco = (k, w = 36) => `<img class="rodI" src="assets/rods/${k}.webp" width="${w}" height="${w}" alt="">`;   // 🎣 rod icons (public/assets/rods/)
function itemRowRaw(icon, name, sub, right) { return `<div class="item"><div class="em">${icon}</div><div class="nm">${name}${sub ? `<small>${sub}</small>` : ''}</div>${right}</div>`; }
const foodE = e => (e?.energy || 0) + Math.round((e?.hunger || 0) * (G?.foodE || 0));   // 🍗 hunger off: food gives energy (server/vitals.js)
const eatText = e => [!G?.foodE && e.hunger && `🍗+${e.hunger}`, foodE(e) && `⚡+${foodE(e)}`, e.health && `❤️+${e.health}`].filter(Boolean).join(' ');
let chatTab = 'world', worldAt = 0, godTab = 'home';
// world chat: one line every 3 seconds. Too soon -> say so and keep what was typed, so nothing is lost
function worldOk(ch) {
  if (ch !== 'world') return true;
  const left = Math.ceil((worldAt + 3000 - Date.now()) / 1000);
  if (left > 0) { toast(`แชทโลกส่งได้ทุก 3 วินาที · รออีก ${left} วินาที แล้วกดส่งใหม่ได้เลย (ข้อความยังอยู่ในช่องพิมพ์)`, '💬', false); return false; }
  worldAt = Date.now(); return true;
}
