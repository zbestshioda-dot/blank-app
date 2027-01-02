'use strict';
// 🛍️ shop windows (part of game.js: the server puts it back in place, see server/static.js)
// Every shop = its front (awning, the keeper behind the counter, your money), its kinds of goods as chips, and the goods standing on shelves.
// Tap a piece = a closer look (#svPop): it moves, what it does, how many, buy. On the shelf a price under 10,000 LC buys at once;
// a dearer one, or one paid with 💎, opens the closer look first (nothing big is bought by a stray tap).
const SV_LOOK = {   // awning dark / light · the light behind the goods · the shelf (style.css .svG.sh_<shelf>)
  furnshop: ['#8A5A34', '#FFF1D6', '#FFE2A8', 'wood'], plantshop: ['#4E8C3F', '#F4FAE8', '#DFF3C4', 'grass'], petshop: ['#DD7B4C', '#FFF3E6', '#FFE1CC', 'grass'], fashion: ['#C65B8B', '#FFF0F6', '#FFDCEA', 'pink'],
  barber: ['#C8463C', '#FFFFFF', '#DDEDF8', 'tile'], dealer: ['#3F6FA8', '#F1F6FC', '#D9E8F8', 'floor'], cstore: ['#2F8F6B', '#FFFFFF', '#DDF2E6', 'steel'], pshop: ['#D9534F', '#FFF3C9', '#FFE9A8', 'wood'], sweets: ['#D9708A', '#EAF7EF', '#FFE3E8', 'wood'], tshop: ['#C0922A', '#FFF6D8', '#FFE9A8', 'wood'],
  bakery: ['#B9763B', '#FFF3DC', '#FFE6BE', 'wood'], restaurant: ['#B8472E', '#FFF1DC', '#FFE0BE', 'wood'], toolshop: ['#5F6E78', '#F3F1E8', '#E3E8EA', 'steel'], arcade: ['#6E55B5', '#F1EAFF', '#E3D8FF', 'wood'], hospital: ['#3E94A8', '#FFFFFF', '#DAF0F4', 'steel'],
  balloon: ['#D9534F', '#FFFFFF', '#FFE3E1', 'grass'], rods: ['#2F7A9A', '#EAF7FB', '#D3EEF6', 'wood'] };
const SV_BIG = 10000;
const svKind = p => !p ? '' : SV_SHOP[p.kind] ? p.kind : p.kind === 'staff' && STN(p.st)?.career === 'fishing' ? 'rods' : '';
const svJ = m => esc(JSON.stringify(m)), svNm = s => String(s).replace(/\s*🔄\s*$/, ''), svC = (k, x = '') => `<canvas class="svP" data-svc="${x}${k}"></canvas>`;
const svPurse = g => (me.money || 0) + (g?.cash ? 0 : Math.max(0, me.bank || 0));   // the shops take what the purse lacks from the bank by themselves (server pay())
const svLack = (g, n = 1) => g.gem ? me.gemInf ? 0 : Math.max(0, g.gem * n - (me.gems || 0)) : g.tix ? Math.max(0, g.tix * n - (me.tix || 0)) : Math.max(0, (g.lc || 0) * n - svPurse(g));
const svPct = (g, n = 1) => { const c = (g.gem || g.tix || g.lc || 1) * n; return Math.max(0, Math.min(100, Math.floor(100 * (c - svLack(g, n)) / c))); };
const svCost = (g, n = 1) => g.gem ? `💎${(g.gem * n).toLocaleString('en-US')}` : g.tix ? `🎟️ ${g.tix * n}` : money((g.lc || 0) * n);
const svIm = src => `<img class="svIm" src="assets/${src}.webp" alt="" loading="lazy">`;
const svIco = id => G.items[id] ? svIm("items2/" + id) : "";
const svPetR = id => { const p = G.pets[id]; return p.gem || p.space ? 5 : p.rar || 1; };
// 🐾 what a pet gives you, by its rarity and how close you two are (Lv. 1–10)
function petSkill(id) {
  const r = svPetR(id), lv = (me.pets || []).includes(id) ? Math.min(10, Math.floor((me.petBond?.[id]?.xp || 0) / 100) + 1) : 1, m = 1 + (lv - 1) * .055, i = Math.min(5, r);
  return { r, lv, pay: Math.min(20, Math.round([0, 2, 4, 6, 8, 10][i] * m)), fish: Math.round([0, 3, 6, 8, 10, 15][i] * m), drop: Math.min(40, Math.round([0, 2, 6, 12, 15, 20][i] * m)) };
}
const petSkillTxt = (id, s = petSkill(id)) => `${s.lv >= 2 ? `${s.lv >= 10 ? '👑 ' : '⭐ '}Lv.${s.lv} · ` : ''}💰รายได้+${s.pay}% · 🎣โชคปลา+${s.fish}% · 🔨คราฟต์+${s.drop}%`;
// ------------------------------------------------------------------ one piece of goods, by its key "<kind letter>:<id>"
// { k, nm, pic, r, rt, sub, lc | gem | tix, own, on, do: [label, msg], cnt, max, buy: n => msg, lock, facts: [], acts: [[label, msg, class]] }
const svHomeLock = () => me.hown ? '' : 'home';
const OF_TWO = ['wedding', 'chinese', 'student', 'hanbok', 'vampire', 'thai', 'idol', 'sharkhood', 'lukthung', 'swim'];   // outfits whose men's and women's cuts are really drawn differently; every other one is a single cut for everybody, no ♂ / ♀ switch
const SV_MK = {
  f(st, k) {   // furniture, garden pieces
    const f = G.shop.furniture[k]; if (!f) return null;
    const cnt = me.furniture.filter(x => fbase(x) === k).length, own = !f.multi && cnt > 0, r = furnGrade(f), top = f.max || 40, garden = f.cat === 'garden';
    return { k: 'f:' + k, nm: svNm(f.name), pic: svC('f:' + k), r, rt: FGRADE[r], sub: f.comfort ? `⭐ สบาย +${f.comfort}` : f.multi && cnt ? `มี ${cnt} ชิ้น` : garden ? 'แต่งสวน' : f.cat === 'wall' ? 'กั้นห้อง' : 'แต่งบ้าน', lc: f.price, gem: f.gem, own, cnt, max: f.multi ? Math.max(1, Math.min(20, top - cnt)) : 1, full: f.multi && cnt >= top, lock: svHomeLock(),
      buy: n => ({ t: 'act', st, a: 'buy', item: k, ...(f.multi ? { qty: n } : {}) }), facts: () => furnFacts(k, f, cnt) };
  },
  w(st, id) {   // house floors / wallpapers: "w:hfloor|<id>"
    const [w, d0] = id.split('|'), fl = w === 'hfloor', d = (fl ? G.shop.hfloors : G.shop.hwalls)[d0]; if (!d) return null;
    const own = !d.price || (fl ? me.hfl || [] : me.hwl || []).includes(d0);
    return { k: 'w:' + id, nm: d.name, pic: svC('w:' + id), sub: fl ? 'ปูพื้นได้ทุกชั้น' : 'วอลเปเปอร์ผนัง', lc: d.price, own, free: !d.price, lock: svHomeLock(), buy: () => ({ t: 'act', st, a: 'buy', [w]: d0 }),
      facts: () => [fl ? '🟫 ซื้อครั้งเดียว ปูได้ทุกชั้นของบ้าน' : '🎨 ซื้อครั้งเดียว ติดได้ทุกชั้นของบ้าน', '🛋️ เปลี่ยนลายได้ที่ปุ่มจัดบ้าน แท็บ พื้น/ผนัง'] };
  },
  s(st, id) {   // seeds and garden tools
    const it = G.items[id]; if (!it) return null; const c = it.seed && G.crops[it.seed], cnt = me.inv?.[id] || 0, free = me.fseed?.[it.seed];
    return { k: 's:' + id, nm: it.name, pic: svIco(id), sub: c ? `${c.seasonName} · โต ~${Math.round(c.grow / 6) / 10} นาที` : 'ใช้ในสวน', lc: it.shop, own: !c && cnt > 0, cnt: c ? cnt : 0, max: c ? 50 : 1, buy: n => ({ t: 'act', st, a: 'seed', item: id, qty: n }),
      facts: () => c ? ['🌱 1 เมล็ด ปลูกได้ 1 ช่อง', `⏱️ โตเต็มที่ใน ~${Math.round(c.grow / 6) / 10} นาที`, `🧺 ช่องละ 1–2 ชิ้น · ปลูกช่วง ${c.seasonName} เพิ่ม 1 ชิ้น`, free ? `🎁 มีเมล็ดฟรีอยู่ ${free}` : ''] : [esc(it.desc || '')] };
  },
  p(st, id) {
    const p = G.pets[id]; if (!p) return null; const own = (me.pets || []).includes(id), on = me.pet === id, s = petSkill(id);
    return { k: 'p:' + id, nm: p.name, pic: svC('p:' + id), r: s.r, rt: G.fishRarity[s.r], sub: `💰 รายได้ +${s.pay}%`, lc: p.price, gem: p.gem, own, on, onT: 'เดินอยู่ด้วยกัน', do: own && !on ? ['🐾 เรียกออกมา', { t: 'pet.call', id }] : null, buy: () => ({ t: 'act', st, a: 'buy', pet: id }),
      facts: () => [esc(p.desc), `💰 รายได้จากงาน <b>+${s.pay}%</b>`, `🎣 โชคตกปลา <b>+${s.fish}%</b>`, `🔨 ของคราฟต์ <b>+${s.drop}%</b>`, '💖 ยิ่งดูแลยิ่งสนิท โบนัสยิ่งแรงขึ้น'] };
  },
  z: st => ({ k: 'z:leash', nm: 'สายจูงสัตว์เลี้ยง', pic: '<span class="svEm">🦮</span>', sub: 'ใส่ได้ทุกตัว', lc: me.leashPrice || 800, own: !!me.leash, buy: () => ({ t: 'act', st, a: 'leash' }), facts: () => ['🦮 เห็นสายจูงจากมือคุณถึงสัตว์เลี้ยงตอนเดิน', '🐾 ใส่หรือถอดได้ที่แอพสัตว์เลี้ยง'] }),
  v(st, key) {
    const v = G.shop.vehicles[key]; if (!v) return null; const own = (me.vehicles || []).includes(key), on = me.ride === key;
    return { k: 'v:' + key, nm: v.name, pic: svC('v:' + key), sub: `เร็ว ×${v.speed}${v.fly ? ' · บินได้' : ''}`, lc: v.price, gem: v.gem, own, on, onT: 'ขี่อยู่', soon: v.locked, spd: v.speed, do: own && !on ? [`${v.icon} ขี่`, { t: 'ride', v: key, on: 1 }] : null, lock: v.license && !(me.licenses || []).includes(v.license) ? 'lic' : '',
      buy: () => ({ t: 'act', st, a: 'buy', v: key }), acts: own && !v.gem && !(key === 'police' && me.policeCar) && !(key === 'delivery' && me.riderBike) ? [[`ขายคืน ${money(Math.round(v.price * .6))}`, { fn: 'svSell', v: key }, 'warn']] : [],
      facts: () => [`<span class="svSp">🏁 ความเร็ว ×${v.speed}<u style="--p:${Math.min(100, Math.round((v.speed - 1) / 2 * 100))}%"></u></span>`, v.fly ? '🕊️ บินข้ามทุกอย่างได้' : '', v.license ? '🪪 ใช้ใบขับขี่' : '🙂 ไม่ต้องมีใบขับขี่', v.aura ? '✨ มีออร่าเรืองแสงตอนขับ' : '', v.job ? '👮 เฉพาะตำรวจ' : '', v.gem ? '💎 รุ่นพิเศษ ขายคืนไม่ได้' : '💰 ขายคืนได้ 60%', v.until && !own ? '🎄 รุ่นจำกัด ถึง 31 ธ.ค.' : ''] };
  },
  o(st, id, p) {
    const o = G.outfitDefs[id]; if (!o) return null; const own = (me.outfits || []).includes(id), on = me.outfit === id, r = ofGrade(o), sh = OUTFIT_SHEET[o.base || id];
    const vs = o.g ? [o.g] : ['m', 'f'].filter(v => CH_ATLAS?.rows[`${v === 'f' ? 'f' : ''}${sh}:down0`] !== undefined), pf = me.ofg || me.gender, one = vs.length > 1 && !OF_TWO.includes(sh), vv = one ? [pf] : vs.length ? vs : [me.gender];   // ♂ / ♀ cuts that have a sheet: anyone may wear either
    const v = p?.sv === 'o:' + id && vv.includes(p.svv) ? p.svv : vv.includes(pf) ? pf : vv.includes(me.gender) ? me.gender : vv[0], worn = on && (me.ofg || me.gender) === v, wt = seaWait(o.sea), m = { t: 'act', st, a: 'outfit', id, v };
    return { k: 'o:' + id, v, vv, nm: v === 'f' && o.nf ? o.nf : ofName(o), pic: svC(`o:${id}|${v}`), r, rt: RAR[r], sub: one ? 'ใส่ได้ทุกคน' : vv.map(x => `<i class="svSx ${x}">${x === 'f' ? '♀ หญิง' : '♂ ชาย'}</i>`).join(''), lc: o.price, gem: o.gems ? ofGems(o) : 0, old: o.gems && ofSale(o) ? o.full : 0, nw: !own && o.nw > Date.now() + clockOff, own, on, onT: 'ใส่อยู่', soon: !own && wt > 0, wait: wt && `ขายใน ${wt >= 24 ? `${Math.ceil(wt / 24)} วัน` : seaHrs(wt)}`, wait2: wt && `ขายเฉพาะ${SEA_ON[o.sea]} · อีก ${seaHrs(wt)}`, do: own ? [on ? worn ? 'ถอด' : 'เปลี่ยนแบบ' : 'ใส่', m] : null, buy: () => m,
      facts: () => [o.sea && !own && !wt ? `${SEA_EM[o.sea]} ขายเฉพาะ${SEA_ON[o.sea]} เหลืออีก ${seaHrs(seaLeft())}` : '', '👕 ใส่ทับทั้งตัว แทนชุดอาชีพได้', '♻️ ซื้อครั้งเดียว ถอดและใส่ได้ฟรีตลอด', vv.length > 1 ? '⚥ มีทั้งแบบชายและหญิง ใส่แบบไหนก็ได้' : one ? '👫 ทรงเดียวกัน ใส่ได้ทั้งชายและหญิง' : '', id === MASK_OF ? MASK_TX : auraOf({ of: id, g: v }) !== undefined ? '✨ มีออร่ารอบตัวตอนใส่' : '', o.gems && ofSale(o) ? `🏷️ ราคาเปิดตัว เหลืออีก ${Math.max(1, Math.ceil((o.sale - Date.now() - clockOff) / 864e5))} วัน` : ''] };
  },
  l(st, id) {   // hair style / face / hair colour / skin: "l:hs|m_spiky"
    const [cat, i] = id.split('|'), it = G.looks[cat]?.[i]; if (!it) return null;
    const lk = { skin: 'warm', face: 'f0', hs: me.gender === 'f' ? 'f_bob' : 'm_spiky', ...(me.look || {}) }, own = cat === 'skin' || !it.price || (me.wardrobe?.[cat] || []).includes(i), on = lk[cat] === i;
    return { k: 'l:' + id, nm: it.name, pic: svC('l:' + id), sub: cat === 'skin' || !it.price ? 'ฟรี' : { hs: 'ทรงผม', face: 'หน้าตา', hair: 'สีผม' }[cat], lc: it.price, own, on, onT: 'ใช้อยู่', free: !it.price, do: own && !on ? ['ใช้แบบนี้', { t: 'wear', cat, id: i }] : null, buy: () => ({ t: 'act', st, a: 'buy', cat, id: i }),
      facts: () => ['♻️ ทำแล้วครั้งเดียว เปลี่ยนกลับมาได้ฟรี', cat === 'hs' || cat === 'hair' ? '🎩 ใส่หมวกหรือฮู้ดแล้วผมซ่อนใต้หมวก' : '', cat === 'skin' ? '🖐️ เปลี่ยนได้ฟรีตลอด' : ''] };
  },
  i(st, id, p) {   // things for the bag: convenience store, fair, temple, bakery, restaurant, pharmacy
    const it = G.items[id]; if (!it) return null; const K = p.kind, e = it.eat || {}, cnt = me.inv?.[id] || 0, eat = K === 'bakery' || K === 'restaurant', dz = me.dz || [], cure = K === 'hospital' && it.cures?.some(d => dz.includes(d));
    const u = K === 'cstore' ? Math.ceil(it.base * G.cstore.markup) : K === 'pshop' ? Math.ceil(it.base * G.pshop.markup) : K === 'tshop' ? Math.ceil(it.base * G.tshop.markup) : it.base;
    const need = MSV?.step && !MSV.end && (MSV.step.item === id || (MSV.step.items || []).some(x => x[0] === id)) ? 'เนื้อเรื่อง' : [...(Array.isArray(me.quests) ? me.quests : me.quests?.list || []), ...(Array.isArray(me.wquests) ? me.wquests : me.wquests?.list || [])].some(q => !q.done && q.item === id) ? 'เควส' : '';
    const use = { offering: 'ใช้ไหว้พระในโบสถ์', amulet: 'ไหว้พระแล้วได้พรนานขึ้น 2 เท่า' }[id], bag = n => ({ t: 'act', st, a: K === 'hospital' ? 'medbuy' : 'buy', item: id, qty: n });
    return { k: 'i:' + id, nm: it.name, pic: svIco(id), sub: { offering: 'ใช้ไหว้พระ', amulet: 'พรนานขึ้น 2 เท่า' }[id] || (it.cures ? `แก้${it.cures.map(d => G.diseases[d].name).join(', ')}` : eatText(e) || (it.eat ? 'กินเล่น' : 'ของฝาก')), lc: u, cnt, need, cure, vb: eat ? 'กินเลย ' : '', now: eat ? { t: 'act', st, a: 'eat', item: id } : null, max: K === 'hospital' ? 1 : eat ? 10 : 20, buy: bag,
      facts: () => [use ? '🙏 ' + use : '', foodE(e) ? `⚡ พลังงาน <b>+${foodE(e)}</b>` : '', !G.foodE && e.hunger ? `🍗 อิ่ม <b>+${e.hunger}</b>` : '', e.health ? `❤️ สุขภาพ <b>+${e.health}</b>` : '', it.buff ? buffTxt(id) : '', it.cures ? `💊 รักษา ${it.cures.map(d => G.diseases[d].icon + G.diseases[d].name).join(', ')}${cure ? ' <b>ตรงกับอาการคุณ</b>' : ''}` : '', !it.eat && !use && !it.cures ? '🎁 ของฝาก ขายต่อได้' : '', it.bake || it.menu ? '🥡 ใส่กล่องเก็บไว้กินทีหลังได้' : ''] };
  },
  x(st, id) {   // 🎟️ prizes
    const it = G.items[id], c = G.arcade.prizes[id]; if (!it || !c) return null; const got = (me.pyd || []).includes(id);
    return { k: 'x:' + id, nm: it.name, pic: svIco(id), sub: got ? '✔ เคยได้แล้ว' : 'ยังไม่มีในชุดสะสม', tix: c, cnt: me.inv?.[id] || 0, nw: 0, vb: 'แลก ', buy: () => ({ t: 'act', st, a: 'buy', id }), facts: () => ['🧸 เก็บเข้าชุดสะสมตุ๊กตาของเกมเซ็นเตอร์', got ? '✔ เคยได้ตัวนี้แล้ว' : '⭐ ยังไม่เคยได้ตัวนี้'] };
  },
  g(st, k) {   // 🛠️ a career's tool
    const T = G.gear.types[k]; if (!T) return null; const c = G.careers[k], own = Object.keys(me.inv || {}).some(i => me.inv[i] > 0 && G.items[i]?.gt === k) || (me.gup || []).some(u => u && u.t === k);
    return { k: 'g:' + k, nm: T.name, pic: svIco(`gr_${k}_1`), sub: c ? `${c.icon} ${c.name}` : 'ดึงปลาง่ายขึ้น', lc: T.price, cash: 1, own, mine: k === me.career, buy: () => ({ t: 'act', st, a: 'gbuy', g: k }), facts: () => [c ? `${c.icon} ต้องมีก่อนทำงานอาชีพ${esc(c.name)}` : '🎣 ดึงปลาขึ้นง่ายกว่าเดิม', '⬆️ อัปเกรดได้ถึง +12 ค่าจ้างต่องานยิ่งมาก'] };
  },
  b(st, k) {
    const b = G.balloons?.[k]; if (!b) return null; const own = (me.balloons || []).includes(k), on = me.balloon === k;
    return { k: 'b:' + k, nm: b.name, pic: svC('b:' + k), sub: b.sh ? 'รูปทรงพิเศษ' : '', lc: b.price, gem: b.gems, own, on, onT: 'ถืออยู่', do: own ? [on ? '✋ เก็บ' : '🎈 ถือ', { t: 'act', st, a: 'hold', id: on ? '' : k }] : null, buy: () => ({ t: 'act', st, a: 'buy', id: k }), facts: () => ['🎈 ซื้อครั้งเดียวได้ตลอด ถือเดินให้ทุกคนเห็น', '🔄 เปลี่ยนสีหรือเก็บได้ทุกเมื่อที่ร้านนี้'] };
  },
  r(st, k) {
    const r = G.rods[k]; if (!r) return null; const own = (me.rods || []).includes(k), on = me.rodEq === k;
    return { k: 'r:' + k, nm: r.name, pic: svIm('items2/rod_' + k), sub: `โชคปลา ×${r.luck}`, lc: r.price, own, on, onT: 'ถืออยู่', do: own && !on ? ['ถือเบ็ดนี้', { t: 'rod', id: k }] : null, buy: () => ({ t: 'act', st, a: 'rod', rod: k }),
      facts: () => [esc(r.desc), `🟩 กรอบเขียวกว้าง <b>${Math.round((r.bar || .25) * 100)}%</b>`, `🍀 โชคปลาหายาก <b>×${r.luck}</b>`, `🗑️ โอกาสได้ขยะ <b>${Math.round(r.junk * 100)}%</b>`] };
  },
};
const svGood = (p, k) => { const i = String(k || '').indexOf(':'); return i > 0 && SV_MK[k.slice(0, i)]?.(p.st, k.slice(i + 1), p) || null; };
function furnFacts(k, f, cnt) {   // what a piece of furniture does, one fact a line
  const L = [f.comfort ? `⭐ ความสบาย <b>+${f.comfort}</b> · นอนที่บ้านได้แรงเพิ่ม +${f.comfort * 2}` : '🎀 ของแต่ง ไม่เพิ่มความสบาย', f.cat === 'garden' ? '🌳 วางในสวนหน้าบ้าน' : '🏠 วางในบ้าน'];
  const tank = { aqua: 4, xaquarium: 6 }[k]; if (tank) L.push(`🐠 ใส่ปลาที่ตกได้ ${tank} ตัว ความสบายเพิ่มได้อีกถึง +10`);
  if (f.sprk) L.push(`💦 รดน้ำแปลงผักรอบตัวให้เอง ${f.sprk === 1 ? '3×3' : '5×5'} ช่องทุกเช้า`);
  if (f.field) L.push(f.tile ? '🌱 แปลงดิน 1 ช่อง วางต่อกันได้ถึง 200 ช่อง' : '🌱 ปลูกผักและเก็บเกี่ยวได้');
  if (f.rot) L.push('🔄 หมุนได้ 4 ทิศ'); if (f.glow) L.push('✨ เรืองแสงตอนกลางคืน');
  if (f.vwall) L.push('🧱 ผนังแนวตั้ง 3 ช่อง แบ่งห้องซ้ายขวา'); else if (f.cat === 'wall') L.push(f.solid ? '🧱 กั้นทางเดินได้' : '🚪 เดินผ่านได้'); else if (f.cat === 'garden' && !f.field && !f.sprk) L.push(f.solid ? '🚧 กั้นทางเดิน' : '🚶 เดินผ่านได้');
  if (f.multi) L.push(`📦 ซื้อซ้ำได้หลายชิ้น${cnt ? ` (มีแล้ว ${cnt})` : ''}`);
  return L;
}
// ------------------------------------------------------------------ the shops: { nm, hi, info, key, cats: [[id, icon, label]], list(cat), pick, top, html }
const svAsc = (a, b) => (a.own && !a.on || 0) - (b.own && !b.on || 0) || !!a.gem - !!b.gem || (a.gem || a.lc || 0) - (b.gem || b.lc || 0);   // cheap first, 💎 after them, what you own last
const svTree = k => /^(gtree|gsakura|gpine|gpalm|gbush|ghedge|gtopiary|ghring|ghcube)/.test(k) ? 'tree' : /^(gfbed|gplanter|glplanter|groses|gtulips|gfbox|gpot|gfcart)/.test(k) ? 'flower' : 'decor';
const svDay = () => Math.floor((Date.now() + clockOff + 7 * 3600e3) / 864e5);
const SV_SHOP = {
  furnshop(p) {
    const F = Object.entries(G.shop.furniture).filter(([, f]) => !f.gift && !f.craft && !f.nosale), mk = ks => ks.map(k => SV_MK.f(p.st, k)).sort(svAsc);
    return { key: 'ftab', nm: 'ร้านเฟอร์นิเจอร์', info: `${hoursTxt('furnshop')} · ซื้อแล้วส่งเข้าคลังที่บ้าน จัดวางเองด้วยปุ่ม 🛋️ จัดบ้าน · ความสบายรวมสูงสุด ⭐30${me.hown ? ` · บ้านเลขที่ ${me.house + 1} ความสบาย ⭐ ${me.comfort}` : ''}`,
      cats: [['basic', '⭐', 'พื้นฐาน'], ['live', '🛋️', 'นั่งเล่น'], ['bed', '🛏️', 'ห้องนอน'], ['kitchen', '🍳', 'ครัว'], ['bath', '🛁', 'ห้องน้ำ'], ['deco', '🌿', 'ของแต่ง'], ['fun', '🎮', 'บันเทิง'], ['wall', '🧱', 'กั้นห้อง'], ['garden', '🌳', 'สวน'], ['hfloor', '🟫', 'พื้น'], ['hwall', '🎨', 'ผนัง']],
      list: c => c === 'hfloor' || c === 'hwall' ? Object.keys(c === 'hfloor' ? G.shop.hfloors : G.shop.hwalls).map(id => SV_MK.w(p.st, c + '|' + id)).sort(svAsc) : mk(F.filter(([, f]) => (f.cat || 'basic') === c).map(e => e[0])),
      pick: () => { const L = mk(F.filter(([, f]) => f.comfort > 1 && !f.multi && !f.gem).map(e => e[0])).filter(g => !g.own && !svLack(g)).sort((a, b) => G.shop.furniture[b.k.slice(2)].comfort - G.shop.furniture[a.k.slice(2)].comfort || a.lc - b.lc); return L[0] && [L[0], 'สบายที่สุดในงบของคุณ']; } };
  },
  plantshop(p) {
    const F = Object.entries(G.shop.furniture).filter(([, f]) => !f.gift && !f.craft && !f.nosale), mk = ks => ks.map(k => SV_MK.f(p.st, k)).sort(svAsc), gd = F.filter(([, f]) => f.cat === 'garden').map(e => e[0]);
    if (p.ptab === 'garden') p.ptab = 'tree';
    return { key: 'ptab', nm: 'ร้านต้นไม้', info: `${hoursTxt('flower')} · ต้นไม้และของแต่งสวนส่งเข้าคลังที่บ้าน วางเองด้วยปุ่ม 🛋️ จัดบ้าน · เมล็ดกับเครื่องมือเข้ากระเป๋า · ขุดดินใช้ ⛏️ จอบ รดน้ำใช้ 🚿 บัวรดน้ำ`,
      cats: [['tree', '🌳', 'ต้นไม้'], ['flower', '🌷', 'ดอกไม้'], ['decor', '⛲', 'แต่งสวน'], ['indoor', '🪴', 'ในบ้าน'], ['seed', '🌱', 'เมล็ด']],
      list: c => c === 'seed' ? Object.keys(G.items).filter(id => G.items[id].shop).map(id => SV_MK.s(p.st, id)).sort((a, b) => (a.own || 0) - (b.own || 0) || !!G.items[a.k.slice(2)].seed - !!G.items[b.k.slice(2)].seed || a.lc - b.lc) : mk(c === 'indoor' ? G.shop.plantIndoor.filter(k => F.some(e => e[0] === k)) : gd.filter(k => svTree(k) === c)),
      pick: () => { const L = mk(gd.filter(k => svTree(k) !== 'decor')).filter(g => !g.own && !svLack(g) && g.lc >= 300); return L.length && [L[svDay() % L.length], 'ต้นไม้แนะนำวันนี้']; } };
  },
  petshop(p) {
    const ids = Object.keys(G.pets).filter(id => !G.pets[id].until && !G.pets[id].adm && !G.pets[id].bred), have = me.pets || [], mk = L => L.map(id => SV_MK.p(p.st, id)).sort(svAsc), R = id => svPetR(id), got = have.filter(id => ids.includes(id)).length;
    return { key: 'petab', nm: esc(STN(p.st)?.label || 'ร้านสัตว์เลี้ยง'), info: `${hoursTxt('petshop')} · รับเลี้ยงแล้วเรียกออกมาเดินด้วยได้ที่แอพ 🐾 สัตว์เลี้ยง · เดินด้วยกันได้ทีละ 1 ตัว`,
      cats: [['all', '🐾', 'ทั้งหมด'], ['r1', '🐶', 'น่ารัก'], ['r2', '🦊', 'หายาก'], ['r4', '🦄', 'ในตำนาน'], ['gem', '💎', 'ออร่า']],
      list: c => (c === 'all' && !me.leash ? [SV_MK.z(p.st)] : []).concat(mk(ids.filter(id => c === 'gem' ? G.pets[id].gem : c === 'all' ? 1 : !G.pets[id].gem && (c === 'r1' ? R(id) === 1 : c === 'r2' ? R(id) === 2 || R(id) === 3 : R(id) >= 4)))),
      top: `<div class="svCo">🐾 มีแล้ว ${got}/${ids.length} ตัว<u style="--p:${Math.round(100 * got / ids.length)}%"></u></div>`,
      pick: () => { const L = mk(ids.filter(id => !G.pets[id].gem)).filter(g => !g.own && !svLack(g)).sort((a, b) => b.r - a.r || a.lc - b.lc); return L[0] && [L[0], 'หายากที่สุดในงบของคุณ']; } };
  },
  fashion(p) {
    const ok = Object.entries(G.outfitDefs).filter(([, o]) => (o.price || o.gems) && !o.nosale && (!o.adm || me.admin)), w = G.outfitDefs[fsWant];
    if (w) { p.oc = w.cat; p.sv = 'o:' + fsWant; p.svn = 1; fsWant = ''; }   // 👗 tapped in the diamond shop: straight to it
    return { key: 'oc', nm: 'ร้านแฟชั่น', info: `${hoursTxt('fashion')} · ชุดใส่ทับทั้งตัว ซื้อครั้งเดียว ถอดและใส่ได้ฟรีตลอด · แต่งตัวใหม่แล้วมีความสุขเพิ่ม · ย้อมผมที่ร้านทำผม 💈`,
      cats: [...(dropNew() ? [['new', '✨', 'ชุดใหม่']] : []), ['casual', '👕', 'ลำลอง'], ['thai', '👘', 'ไทยและเทศกาล'], ['costume', '🎭', 'คอสตูม']],
      list: c => ok.filter(([, o]) => c === 'new' ? o.on === dropNew()?.at : o.cat === c).map(([id]) => SV_MK.o(p.st, id, p)).sort((a, b) => (a.own || 0) - (b.own || 0) || !!b.nw - !!a.nw || !!a.soon - !!b.soon || !!a.gem - !!b.gem || (a.gem || a.lc) - (b.gem || b.lc)),
      top: p.svq === undefined ? dropBox() + (dropNew() && (p.oc || 'new') === 'new' ? '' : foxBox() + maskBox()) : '' };
  },
  barber(p) {
    return { key: 'bt', nm: 'ร้านทำผม', info: `${hoursTxt('barber')} · ทำผมใหม่แล้วมีความสุขเพิ่ม · แบบที่เคยทำแล้วเปลี่ยนกลับมาได้ฟรี`,
      cats: [['hs', '💇', 'ทรงผม'], ['hair', '🎨', 'สีผม'], ['face', '😊', 'หน้าตา'], ['skin', '🖐️', 'สีผิว']].filter(c => G.looks[c[0]]), list: c => Object.keys(G.looks[c]).map(id => SV_MK.l(p.st, c + '|' + id)).sort((a, b) => !!b.on - !!a.on) };
  },
  dealer(p) {
    const lic = (me.licenses || []).includes('driving'), dl = G.licenses.driving, V = Object.entries(G.shop.vehicles).filter(([k, v]) => (!v.hidden && (!v.admin || me.admin) && !v.until || (me.vehicles || []).includes(k)) && (!v.job || v.job === me.career)), mk = L => L.map(([k]) => SV_MK.v(p.st, k)).sort(svAsc);
    const best = Math.max(1, ...(me.vehicles || []).map(k => G.shop.vehicles[k]?.speed || 0));
    return { key: 'vtab', nm: 'โชว์รูมรถ', big: 1, info: `${hoursTxt('dealer')} · ขี่ได้ทุกที่นอกอาคาร เร็วกว่าวิ่ง ไม่เปลืองพลังงาน · กดปุ่ม 🛵 มุมขวาล่างเพื่อขึ้นหรือลงรถ · ขายคืนได้ 60%`,
      cats: [['moto', '🏍️', 'มอเตอร์ไซค์'], ['car', '🚗', 'รถยนต์'], ['gem', '💎', 'รุ่นพิเศษ'], ['mount', '🪄', 'แฟนซี']].filter(c => c[0] !== 'mount' || me.admin || V.some(([, v]) => v.mount)),
      list: c => mk(V.filter(([, v]) => c === 'mount' ? !!v.mount : c === 'gem' ? !!v.gem && !v.mount : v.kind === c && !v.gem)),
      top: lic ? '' : `<div class="svRow hot"><i>🪪</i><span><b>ยังไม่มีใบขับขี่</b>ตอบคำถามจราจร 3 ข้อ ใช้ได้ตลอดชีพ</span><button class="svB" data-m="${svJ({ t: 'act', st: p.st, a: 'dtest' })}">สอบ ${money(dl.price)}</button></div>`,
      pick: () => { const L = mk(V.filter(([, v]) => !v.gem && !v.job && !v.locked && v.speed > best)).filter(g => !g.own), a = L.filter(g => !svLack(g)).sort((x, y) => y.spd - x.spd || x.lc - y.lc)[0], b = L[0]; return a ? [a, 'เร็วกว่าคันที่คุณมี'] : b && [b, 'คันต่อไปของคุณ']; } };
  },
  cstore(p) { return { nm: 'ร้านสะดวกซื้อ 24 ชม.', info: 'เปิดตลอด 24 ชั่วโมง ของมีเสมอ · ราคาสูงกว่าตลาดนิดหน่อย · ซื้อแล้วเก็บในกระเป๋า', top: job('cashier') ? stGame('cash', [['scanner', 3], ['note100', 2.6]], 'สแกนของ ทอนเงินจากลิ้นชัก 10 คน') + stGame('stock', [['obox', 3.4], ['gmilk', 2.1]], 'ปาดของขึ้นชั้น คัดของเสียทิ้ง') : '', list: () => (G.cstore?.items || []).map(id => SV_MK.i(p.st, id, p)) }; },
  pshop(p) { const s = STN(p.st); return { nm: esc(s?.label || 'ร้านขนม'), hi: 'ขนม น้ำเย็นๆ ลูกโป่ง และของฝาก มาดูก่อนได้เลย!', info: 'ซื้อแล้วเก็บในกระเป๋า กดใช้ได้ทุกเมื่อ', list: () => (s?.items || G.pshop?.items || []).map(id => SV_MK.i(p.st, id, p)) }; },
  sweets(p) { return { nm: 'ร้านขนมไทยป้าละมุน', hi: 'ลูกชุบ ขนมครก ขนมชั้น ป้าทำเองทุกเช้า เลือกได้เลยลูก', info: `${hoursTxt('sweets')} · ซื้อแล้วเก็บในกระเป๋า กดกินได้ทุกเมื่อ หรือเอาไปฝากคนในเมือง`, list: () => (G.sweets?.items || []).map(id => SV_MK.i(p.st, id, p)) }; },
  tshop(p) { return { nm: 'ร้านค้าวัด', hi: 'ชุดไหว้พระ พวงมาลัย ขนมไทย ของใส่บาตร เชิญเลือกได้เลยจ้า', info: 'เปิดทุกวัน · ชุดธูปเทียนใช้ไหว้พระในโบสถ์แทนการจ่ายเงิน', list: () => (G.tshop?.items || []).map(id => SV_MK.i(p.st, id, p)) }; },
  bakery(p) { return { nm: 'เบเกอรี่หวานใจ', info: `${hoursTxt('bakery')} · ขนมอบใหม่ทุกเช้า · ใส่กล่องไว้กินทีหลังหรือฝากเพื่อนได้ (ขายคืนร้านไม่ได้)`, list: () => Object.keys(G.items).filter(id => G.items[id].bake).map(id => SV_MK.i(p.st, id, p)) }; },
  restaurant(p) {
    const n = job('rider') ? (me.jobs || []).filter(j => j.mine && j.state === 'taken').length : -1;
    return { nm: 'ร้านอาหาร', info: `${hoursTxt('restaurant')} · กินที่นี่เลย หรือใส่กล่องไว้กินทีหลังได้ · สั่งให้มาส่งได้ผ่านแอพในมือถือ 📱 · ของราคาถูกอาจทำให้ 🤢 อาหารเป็นพิษ`, list: () => Object.keys(G.items).filter(id => G.items[id].menu).map(id => SV_MK.i(p.st, id, p)),
      top: n < 0 ? '' : `<div class="svRow hot"><i>🛵</i><span><b>งานไรเดอร์</b>${n ? `มี ${n} ออเดอร์รอรับ` : 'ยังไม่มีออเดอร์ให้รับ'}</span><button class="svB" data-m="${svJ({ t: 'act', st: p.st, a: 'pickup' })}"${n ? '' : ' disabled'}>รับอาหาร</button></div>` };
  },
  arcade(p) {
    const got = (me.pyd || []).length, A = G.arcade;
    return { nm: 'แลกของรางวัล', hi: 'สะสมตั๋วจากตู้เกม แล้วเอามาแลกตุ๊กตากลับบ้านกัน!', tix: 1, shelf: 'ของรางวัล', info: `เล่นตู้เกมครั้งละ ${money(20)} ได้ตั๋วตามคะแนน แล้วเอามาแลกตุ๊กตาที่นี่`, list: () => Object.keys(A.prizes).map(id => SV_MK.x(p.st, id)),
      top: `<div class="svCo">🧸 ชุดสะสมตุ๊กตา ${got}/9 · ครบรับ 💎${A.setGems}${me.pydSet ? ' ✔' : ''}<u style="--p:${Math.round(100 * got / 9)}%"></u></div>` };
  },
  toolshop(p) {
    const T = G.gear?.types || {}, ks = Object.keys(T).filter(k => (T[k].career || k === 'reel') && !G.careers[k]?.secret), any = ks.some(k => SV_MK.g(p.st, k).own);
    if (!p.gt) p.gt = any ? 'up' : 'buy';
    return { key: 'gt', nm: 'ร้านอุปกรณ์', info: `${hoursTxt('toolshop')} · อุปกรณ์ขั้นสูงขึ้น = ค่าจ้างต่องานมากขึ้น`, cats: [['up', '⬆️', 'อัปเกรด'], ['buy', '🧰', 'ซื้ออุปกรณ์']], html: { up: gearHtml(p.st, 'tool') },
      list: c => c === 'up' ? [] : ks.map(k => SV_MK.g(p.st, k)).sort((a, b) => (a.own || 0) - (b.own || 0) || !!b.mine - !!a.mine || a.lc - b.lc) };
  },
  hospital: p => ({ nm: 'โรงพยาบาล', who: 'staff_doctor', hi: 'เจ็บตรงไหน บอกหมอได้เลยนะคะ', info: 'เปิด 24 ชั่วโมง', list: () => Object.keys(G.items).filter(id => G.items[id].pharmacy).map(id => SV_MK.i(p.st, id, p)) }),   // (its window = hospitalview.js; this row keeps the closer look of a medicine)
  rods(p) {
    return { nm: 'ร้านเบ็ดน้าเล็ก', info: 'วิธีตก: ยืนริมน้ำที่ไหนก็ได้ แล้วกดปุ่มใหญ่เหวี่ยงเบ็ด · ทุ่นไหวเบาๆ คือปลาแตะเหยื่อ รอก่อน · ทุ่นจมเมื่อไหร่ กดตวัด · กดค้างให้กรอบเขียวไปขวา ปล่อยให้ไปซ้าย ให้ปลาอยู่ในกรอบเขียวจนหลอดด้านล่างเต็ม · ทะเลกับน้ำจืดมีปลาคนละชนิด', list: () => G.rodOrder.map(k => SV_MK.r(p.st, k)),
      top: `<div class="svCo">🎣 ตกปลา Lv.${me.fishLv}/${G.fishing.maxLv} · ${(me.outfits || []).includes('fisher') ? 'ได้ชุดนักตกปลาแล้ว ✔' : 'เต็มแล้วได้ชุดนักตกปลา'}<u style="--p:${Math.round(100 * me.fishLv / G.fishing.maxLv)}%"></u></div>` };
  },
  balloon(p) { return { nm: 'ร้านลูกโป่งลุงโป่ง', info: 'ซื้อครั้งเดียวได้ตลอด ถือได้ทีละลูก เปลี่ยนได้ทุกเมื่อ', list: () => Object.keys(G.balloons || {}).map(k => SV_MK.b(p.st, k)).sort(svAsc) }; },
};
// ------------------------------------------------------------------ the window
function svBtn(g) {   // under a piece: buy now / look closer / what you already have
  const look = svJ({ fn: 'sv', k: g.k });
  if (g.own && g.do) return `<button class="svB do" data-m="${svJ(g.do[1])}">${g.do[0]}</button>`;
  if (g.on) return `<span class="svOw on">✓ ${g.onT}</span>`; if (g.own) return `<span class="svOw">✓ ${g.free ? 'ฟรี' : 'มีแล้ว'}</span>`; if (g.full) return '<span class="svOw">ครบแล้ว</span>';
  if (g.soon) return `<span class="svOw">${g.wait || '🔒 เร็วๆ นี้'}</span>`;
  const lack = svLack(g), c = svCost(g) + (g.old ? ` <s>${g.old.toLocaleString('en-US')}</s>` : '');
  if (!lack && !g.lock && !g.gem && (g.lc || 0) < SV_BIG) return `<button class="svB" data-m="${svJ(g.now || g.buy(1))}">${g.vb || ''}${c}</button>`;
  return `<button class="svB${g.gem ? ' gem' : ''}${lack ? ' no' : ''}"${lack ? ` style="--p:${svPct(g)}%"` : ''} data-m="${look}">${g.lock ? '🔒 ' : ''}${c}</button>`;
}
const svCard = g => `<div class="svK${g.r > 1 ? ' r' + g.r : ''}${g.own ? ' own' : ''}${g.on ? ' on' : ''}"><button class="svLk" data-m="${svJ({ fn: 'sv', k: g.k })}"><span class="svPic">${g.pic}</span>${g.nw ? '<i class="svNw">ใหม่</i>' : g.old ? '<i class="svNw">ลดราคา</i>' : g.cure ? '<i class="svNw ok">ตรงอาการ</i>' : g.need ? `<i class="svNw ok">${g.need}</i>` : ''}${g.cnt ? `<i class="svCt">×${g.cnt}</i>` : ''}${g.r > 1 && g.rt ? `<i class="svR r${g.r}">${g.rt}</i>` : ''}<b>${esc(g.nm)}</b><span class="svS">${g.sub || ''}</span></button>${svBtn(g)}</div>`;
const svPick = ([g, why]) => { const lack = svLack(g); return `<div class="svPk"><button class="svLk" data-m="${svJ({ fn: 'sv', k: g.k })}"><span class="svPic">${g.pic.replace('data-svc="', 'data-svc="pick>')}</span><span class="svPt"><i>${why}</i><b>${esc(g.nm)}</b><span class="svS">${g.sub || ''}</span>${lack ? `<span class="svSv">เก็บอีก ${g.gem ? '💎' + lack.toLocaleString('en-US') : money(lack)}<u style="--p:${svPct(g)}%"></u></span>` : ''}</span></button>${svBtn(g)}</div>`; };
const svGrid = (S, cat, q) => { let L = q ? (S.cats || [['']]).flatMap(c => S.list(c[0])) : S.list(cat);
  if (q) { const seen = new Set(), en = window.LT_LANG === 'en'; L = L.filter(g => { const hit = !seen.has(g.k) && (g.nm.toLowerCase().includes(q) || en && String(tr(g.nm)).toLowerCase().includes(q)); seen.add(g.k); return hit; }); }
  return L.length ? L.map(svCard).join('') : `<div class="svNo">${q ? 'ไม่เจอของที่ค้นหา ลองพิมพ์คำสั้นลงดูนะ' : 'มีครบทุกแบบแล้ว 🎉'}</div>`; };
const svCat = (S, p) => S.cats ? S.cats.some(c => c[0] === p[S.key]) ? p[S.key] : S.cats[0][0] : '';
const svLen = s => { const n = tr(s).replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, '').length; return n > 21 ? ' style="font-size:13px;line-height:1.15;white-space:normal;text-wrap:balance"' : n > 13 ? ' style="font-size:13.5px"' : ''; };   // a long shop name still fits its sign
function svPanel(p) {
  const kind = svKind(p), S = SV_SHOP[kind](p), L = SV_LOOK[kind] || SV_LOOK.furnshop, cat = svCat(S, p), stf = p.st && STAFF_AT[p.st], pk = (stf || STAFF_AT[S.who]) && picOf((stf || STAFF_AT[S.who]).name), face = pk && TACHIE.has(pk) ? pk : '';
  const q = (p.svq || '').trim().toLowerCase(), find = p.svq !== undefined, body = !find && S.html?.[cat], say = unmood(stf ? stf.line(me).trim() : S.hi || ''), pick = !find && !body && (!S.cats || cat === S.cats[0][0]) && S.pick?.(), grid = body ? '' : svGrid(S, cat, q), n = (grid.match(/class="svK[ "]/g) || []).length;
  const tb = (ic, l, m, on) => `<button class="svTb${on ? ' on' : ''}" data-m="${svJ(m)}" aria-label="${l}">${ic}</button>`, gems = `💎 ${me.gemInf ? '∞' : (me.gems || 0).toLocaleString('en-US')}`;
  const bar = find ? `<input id="svQ" type="search" placeholder="พิมพ์ชื่อของที่อยากได้" value="${esc(p.svq)}" autocomplete="off" enterkeyhint="search">${`<button class="svCx" data-m="${svJ({ fn: 'svFind' })}">ยกเลิก</button>`}`
    : S.cats ? `<div class="svCs">${S.cats.map(([id, ic, l]) => `<button class="svCa${id === cat ? ' on' : ''}" data-m="${svJ({ fn: 'svTab', k: S.key, v: id })}"><i>${ic}</i>${l}</button>`).join('')}</div>` : `<b>${S.shelf || 'ของบนชั้น'}</b><span>${n} อย่าง</span>`;
  return `<div class="svShop noFind sv-${kind}${S.big || !S.cats && n < 7 ? ' svBig' : ''}" style="--a1:${L[0]};--a2:${L[1]};--a3:${shade(L[0], -.2)};--sp:${L[2]}"><div class="svFront${face ? '' : ' solo'}"><div class="svSce"><i class="svAwn"><u></u></i>
    ${face ? `<div class="svKp"${stf ? ` data-m="${svJ({ fn: 'svTalk', st: p.st })}"` : ''}><img src="${tcSrc(face, 'h')}" style="${tcFit(face)}" alt="" draggable="false"></div>` : ''}<div class="svHd"><b class="svTi"${svLen(S.nm)}>${S.nm}</b>${say ? `<div class="svSay"${stf ? ` data-m="${svJ({ fn: 'svTalk', st: p.st })}"` : ''}><p>${esc(say)}</p>${stf ? '<i class="npcTk">💬</i>' : ''}</div>` : ''}</div>
    <div class="svBar">${S.tix ? `<span class="svMo">🎟️ ${me.tix || 0}</span>` : `<span class="svMo">🪙 ${Math.floor(me.money).toLocaleString('en-US')}</span>`}${G.pay ? `<button class="svMo gem" data-m="${svJ({ fn: 'openTopup' })}">${gems}</button>` : `<span class="svMo gem">${gems}</span>`}
      <span class="svTl">${stf && TTS_ON && FX.opts.voice ? `<button class="ttsBtn svTb" data-tts="${esc(stf.line(me))}" data-who="${stf.id}" aria-label="ฟังเสียง">🔊</button>` : ''}${S.cats && !S.html ? tb('🔍', 'ค้นหา', { fn: 'svFind' }, find) : ''}${tb('?', 'ข้อมูลร้าน', { fn: 'svInfo' }, p.svi)}</span></div></div>${p.svi ? `<div class="svInfo">${S.info}</div>` : ''}</div>
    <div class="svCats${S.cats || find ? '' : ' one'}">${bar}</div>
    <div class="svMain">${find ? '' : S.top || ''}${pick ? svPick(pick) : ''}${body ? `<div class="svHt">${body}</div>` : `<div class="svG sh_${L[3]}">${grid}</div>`}</div></div>`;
}
// ------------------------------------------------------------------ the closer look
let SV_SIG = '', SV_WAS = null;
function svPopHtml(p, g) {
  const n = g.max > 1 ? clamp(p.svn || 1, 1, g.max) : 1, more = !g.own && !g.full && !g.soon, lack = more ? svLack(g, n) : 0, tot = svCost(g, n), stage = SV_SCENE[g.k[0]];
  const left = g.gem ? me.gemInf ? '' : `💎${((me.gems || 0) - g.gem * n).toLocaleString('en-US')}` : g.tix ? `🎟️ ${(me.tix || 0) - g.tix * n}` : money(svPurse(g) - (g.lc || 0) * n);
  const lock = g.lock === 'home' ? ['🏡', 'ต้องมีบ้านของตัวเองก่อน', 'ซื้อบ้านได้ที่คุณจิ๋ม สำนักงานอสังหาฯ', ['พาไปดูบ้าน', { fn: 'guide', key: 'estate' }]] : g.lock === 'lic' ? ['🪪', 'ต้องมีใบขับขี่ก่อน', `ตอบ 3 ข้อ ค่าสอบ ${money(G.licenses.driving.price)} ใช้ได้ตลอดชีพ`, ['สอบเลย', { t: 'act', st: p.st, a: 'dtest' }]] : null;
  const btn = (l, m, c = '') => `<button class="svB ${c}" data-sure="1" data-m="${svJ(m)}">${l}</button>`;
  const act = lock && more ? `<div class="svRow hot"><i>${lock[0]}</i><span><b>${lock[1]}</b>${lock[2]}</span>${btn(...lock[3])}</div>`
    : !more ? `${g.on && !g.do || g.own && !g.do || g.full || g.soon ? `<span class="svOw wide">${g.soon ? g.wait2 || '🔒 เร็วๆ นี้' : g.full ? 'ซื้อครบจำนวนแล้ว' : g.on ? `✓ ${g.onT}` : '✓ มีแล้ว'}</span>` : ''}${g.do ? btn(g.do[0], g.do[1], 'wide do') : ''}`
      : `${g.max > 1 ? `<div class="svQt"><button class="svTb" data-m="${svJ({ fn: 'svN', d: -1 })}" aria-label="ลด"${n <= 1 ? ' disabled' : ''}>−</button><b>${n}</b><button class="svTb" data-m="${svJ({ fn: 'svN', d: 1 })}" aria-label="เพิ่ม"${n >= g.max ? ' disabled' : ''}>+</button>${[5, 10, 50].filter(x => x <= g.max).slice(-2).map(x => `<button class="svQk${n === x ? ' on' : ''}" data-m="${svJ({ fn: 'svN', n: x })}">×${x}</button>`).join('')}</div>` : ''}
        ${lack ? `<div class="svLa">ยังขาดอีก <b>${g.gem ? '💎' + lack.toLocaleString('en-US') : g.tix ? '🎟️ ' + lack : money(lack)}</b><u style="--p:${svPct(g, n)}%"></u></div>${g.gem && G.pay ? btn('💎 เติมเพชร', { fn: 'openTopup' }, 'wide gem') : ''}`
          : `${g.now ? `<div class="svTwo">${btn(`กินเลย ${money(g.lc)}`, g.now)}${btn(`🥡 ใส่กล่อง ${n > 1 ? `×${n} ` : ''}${tot}`, g.buy(n), 'alt')}</div>` : btn(`${g.vb || 'ซื้อ '}${n > 1 ? `×${n} ` : ''}${tot}${g.old ? ` <s>${g.old.toLocaleString('en-US')}</s>` : ''}`, g.buy(n), 'wide' + (g.gem ? ' gem' : ''))}
            <div class="svLf">${left ? `${g.now ? 'กินแล้ว' : 'ซื้อแล้ว'}เหลือ ${left}` : ''}${!g.gem && !g.tix && !g.cash && (g.lc || 0) * n > me.money ? ' · ส่วนที่เงินสดไม่พอ ตัดจากธนาคารให้เอง' : ''}</div>`}`;
  return `<div class="svCard" role="dialog" aria-label="${esc(g.nm)}"><button class="svCl" data-m="${svJ({ fn: 'sv' })}" aria-label="ปิด"></button><div class="svSt">${stage ? `<canvas id="svStage" data-k="${g.k}|${g.v || ''}"></canvas>` : `<div class="svBg">${g.pic}</div>`}${g.vv?.length > 1 ? `<div class="svVv">${g.vv.map(v => `<button class="svSx ${v}${v === g.v ? ' on' : ''}" data-m="${svJ({ fn: 'svV', v })}">${v === 'f' ? '♀ หญิง' : '♂ ชาย'}</button>`).join('')}</div>` : ''}</div>
    <div class="svTx"><div class="svNt"><b>${esc(g.nm)}</b>${g.r > 1 && g.rt ? `<i class="svR r${g.r}">${g.rt}</i>` : ''}${g.nw ? '<i class="svNw">ใหม่</i>' : ''}</div><ul class="svFa">${g.facts().filter(Boolean).map(x => `<li>${x}</li>`).join('')}${g.cnt ? `<li>🎒 มีอยู่แล้ว ${g.cnt}</li>` : ''}</ul><div class="svAc">${act}${more ? '' : (g.acts || []).map(a => btn(...a)).join('')}</div></div></div>`;
}
function svPopDraw() {
  fkPopDraw();
  let el = $('#svPop'); const g = panel?.sv && svKind(panel) ? svGood(panel, panel.sv) : null;
  if (!g) { if (panel) panel.sv = ''; SV_SIG = ''; SV_WAS = null; return void el?.remove(); }
  const html = svPopHtml(panel, g); if (el && html === SV_SIG) return;
  if (!el) { el = document.createElement('div'); el.id = 'svPop'; $('#panel').append(el); el.addEventListener('click', e => { if (e.target === el && performance.now() - panelOpenT > 300) FN.sv({}); }); }
  const old = el.querySelector('#svStage'); SV_SIG = html; el.innerHTML = html;
  const c = el.querySelector('#svStage'); if (c && old?.dataset.k === c.dataset.k) c.replaceWith(old); else if (c) svStageRun(c);   // the stage goes on moving while the numbers change
  bindPanel(el);
  const was = SV_WAS; SV_WAS = { k: g.k, own: !!g.own, cnt: g.cnt || 0 };
  if (was?.k === g.k && (g.own && !was.own || (g.cnt || 0) > was.cnt)) { const s = document.createElement('div'); s.className = 'svWow'; s.innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="--x:${Math.round(Math.cos(i * .524) * (70 + i % 3 * 22))}px;--y:${Math.round(Math.sin(i * .524) * (52 + i % 3 * 16))}px;animation-delay:${i % 4 * 40}ms"></i>`).join(''); el.querySelector('.svSt').append(s); setTimeout(() => s.remove(), 1000); }   // ✨ it is yours now
}
Object.assign(FN, {
  sv(m) { if (!panel) return; panel.sv = m.k || ''; panel.svn = 1; panel.svv = ''; panelOpenT = performance.now(); SV_WAS = null; svPopDraw(); },
  svN(m) { if (!panel) return; const g = svGood(panel, panel.sv); panel.svn = clamp(m.n || (panel.svn || 1) + m.d, 1, g?.max || 1); svPopDraw(); },
  svV(m) { if (!panel) return; panel.svv = m.v; svPopDraw(); },
  svTab(m) { if (!panel) return; const s = $('#panelBody').parentElement, top = $('.svFront')?.offsetHeight || 0; panel[m.k] = m.v; const y = Math.min(s.scrollTop, top); refreshPanel(true); s.scrollTop = y; $('.svCa.on')?.scrollIntoView({ block: 'nearest', inline: 'center' }); },
  svTalk(m) { const n = STAFF_AT[m.st]; if (n && somOff(n)) return toast(`${n.short}เข้านอนแล้ว เลือกของแล้วจ่ายเองได้เลย`, '🌙'); closePanel(); if (n) n.guide ? guideTalk(n) : talkTo(n, m.st, 1); },   // 💬 tap the person at the top of a window: talk (stories, gifts, small talk)
  svFind() { if (!panel) return; if (panel.svq === undefined) panel.svq = ''; else { delete panel.svq; $('#svQ')?.blur(); } refreshPanel(true); $('#svQ')?.focus(); },
  svInfo() { if (!panel) return; panel.svi = !panel.svi; refreshPanel(true); },
  svSell(m) { const v = G.shop.vehicles[m.v]; popup(`ขาย<b>${esc(v.name)}</b>คืนให้โชว์รูม?<br><small>ได้เงินคืน ${money(Math.round(v.price * .6))} (60% ของราคา)</small>`, [['💰 ขายคืน', 'warn', () => send({ t: 'act', st: panel?.st || 'dealer', a: 'sell', v: m.v })], ['ยังไม่ขาย', '', () => { }]]); },
});