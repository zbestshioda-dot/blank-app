'use strict';
// 📖 สมุดชีวิต (Life Book): every collection of a player in one leather scrapbook (part of game.js: the server puts it back in place, see server/static.js)
// Counts follow server/lbook.js (same rules), 💎 per finished set. Look = public/css/lbook.css; pictures by tools/cut_book.py
const lbOwn = (arr, id) => Array.isArray(arr) && arr.includes(id), lbNow = () => Date.now() + clockOff, lbJ = o => esc(JSON.stringify(o));
const lbPetIds = () => Object.keys(G.pets).filter(id => !G.pets[id].adm && !G.pets[id].bred && (!G.pets[id].until || lbNow() < G.pets[id].until || lbOwn(me.pets, id)));   // limited ones count only while on sale or owned
const lbMix = id => (G.breed?.mix || []).find(m => m[0] === id), lbMixIds = () => (G.breed?.mix || []).map(m => m[0]).filter(id => G.pets[id]);   // 🥚 ลุงทุ่ง's secret mixes [id, riddle, who had it first]: all of them show, as shadows
const lbOfIds = () => Object.keys(G.outfitDefs || {}).filter(id => { const o = G.outfitDefs[id]; return !o.adm && (!o.g || o.g === me.gender) && (lbOwn(me.outfits, id) || !(o.nosale || /ไม่มีขาย/.test(o.how || '')) && (!o.sale || lbNow() < o.sale)); });
const lbFish = () => Object.entries(G.items).filter(([, it]) => it.kind === 'fish' && it.rar && it.spr).sort((a, b) => a[1].rar - b[1].rar || a[1].base - b[1].base);
// 🎣 the fish that want a season, a spot, an hour (23 Dec, rules in server/rarefish.js): what the book may tell of them
const fcSe = () => { const m = me.date?.month ?? 0; return m >= 1 && m <= 4 ? 0 : m >= 5 && m <= 8 ? 1 : 2; }, fcSeKey = () => `${me.date?.month === 0 ? me.date.year - 1 : me.date?.year}.${fcSe()}`;   // = seasonOf / seasonKey there
const fcSeLeft = () => { const { month: m = 0, day = 1 } = me.date || {}, more = [4 - m, 8 - m, m ? 12 - m : 0][fcSe()]; return Math.max(1, Math.round(((more + 1) * G.monthDays - day + 1 - hourNow() / 24) * G.dayMs / 6e4)); };   // real minutes until the next season
const fcKnown = id => !G.items[id].tip || !!me.fishdex?.[id] || !!me.rf?.s?.includes(id);   // a secret one: only its riddle, until you stood at the right spot at the right hour
const fcIn = (h, [a, b]) => a < b ? h >= a && h < b : h >= a || h < b, fcHr = h => String(h).padStart(2, '0');
const fcNow = it => { const h = hourNow(); return (it.se === undefined || it.se === fcSe()) && (!it.hr || fcIn(h, it.hr)) && (!it.tod || (it.tod === 'd') === (h >= G.clock.dawn && h < G.clock.dusk)) && (!it.rain || wd?.ev?.id === 'rain'); };
const fcWhen = (it, bare) => [it.se !== undefined && !bare ? G.fishSea[it.se][1] : '', it.hr ? `${fcHr(it.hr[0])}–${fcHr(it.hr[1])}` : it.tod === 'd' ? 'กลางวัน' : it.tod === 'n' ? 'กลางคืน' : it.se === undefined ? 'ทั้งวัน' : 'ทั้งฤดู', it.rain ? '☔' : ''].filter(Boolean).join(' ');
// the fish of the season / of this forest / of the village that bite in this water at this hour (the fishing window shows them; the secret ones are never told here)
const fcHere = pool => { const ar = areaOf(me.x, me.y)?.id, z = ar === 'toxic' ? 'tx' : ar === 'housing' ? 'vl' : '';
  const L = pool === 'temple' ? [] : Object.keys(G.items).filter(id => { const it = G.items[id]; return (it.set === z || it.set === 'ss' && z !== 'tx') && fcNow(it); }).sort((a, b) => G.items[a].rar - G.items[b].rar);
  return L.length ? `<div class="fcHere"><b>ปลาพิเศษที่กินเบ็ดตอนนี้</b><div>${L.map(id => `<button class="${me.fishdex?.[id] ? 'on' : ''} r${G.items[id].rar}" data-m="${lbJ({ fn: 'open', kind: 'lbook', set: { go: 's_' + G.items[id].set, see: 'f:' + id } })}"><img src="${lbFishSrc(id)}" alt="">${esc(G.items[id].name)}</button>`).join('')}</div></div>` : ''; };
const fcDur = (m, short) => short && m >= 60 ? `${Math.round(m / 60)} ชม.` : m >= 1440 ? `${Math.floor(m / 1440)} วัน ${Math.floor(m % 1440 / 60)} ชม.` : m >= 60 ? `${Math.floor(m / 60)} ชม. ${m % 60} นาที` : `${m} นาที`;
const lbI = n => `<img class="lbI" src="assets/lbi/${n}.webp?v=1" alt="">`;   // the book's own icons (tools/cut_icons.py, sheet book_a)
const LB_TABS = [['id', lbI('id'), 'บัตร'], ['fish', lbI('fish'), 'ปลา'], ['pet', lbI('pet'), 'สัตว์'], ['of', lbI('outfit'), 'ชุด'], ['story', lbI('story'), 'เรื่องราว'], ['stamp', lbI('stamp'), 'ตรา']];
const LB_GEMS = { fish: 150, pet: 120, mix: 150, toy: 20, of: 120, tome: 40, egg: 50, end: 60 };   // = server/lbook.js REWARD
const LB_AT = { fish: 'fish', pet: 'pet', mix: 'pet', toy: 'pet', of: 'of', tome: 'town', egg: 'town', end: 'town' };   // the tab each count belongs to
function lbCats() {
  const toys = Object.keys(G.arcade?.prizes || {}), eb = EGGBOOK?.book || G.eggBook || [], found = new Set(EGGBOOK?.found || me.eggsFound || []), ends = MSV?.endings || [], pets = lbPetIds(), mix = lbMixIds(), ofs = lbOfIds(), fish = lbFish();
  return [['fish', lbI('fish'), 'ปลา', fish.filter(([id]) => me.fishdex?.[id]).length, fish.length], ['pet', lbI('pet'), 'สัตว์เลี้ยง', pets.filter(id => lbOwn(me.pets, id)).length, pets.length], ['mix', lbI('mix'), 'ลูกผสมลับ', mix.filter(id => lbOwn(me.pets, id)).length, mix.length],
    ['toy', lbI('toy'), 'ตุ๊กตา', toys.filter(id => lbOwn(me.pyd, id)).length, toys.length], ['of', lbI('outfit'), 'ชุด', ofs.filter(id => lbOwn(me.outfits, id)).length, ofs.length],
    ['tome', lbI('tome'), 'ตำราลับ', Math.min(10, (me.tome || []).length), 10], ['egg', lbI('secret'), 'ความลับเมือง', eb.filter(b => found.has(b.id)).length, eb.length], ['end', lbI('end'), 'ฉากจบสาย 99', ends.filter(e => e.name).length, ends.length]]
    .filter(c => c[4] > 0);
}
const lbDue = c => c[3] >= c[4] && c[4] > (me.lbc?.[c[0]] || 0);   // 💎 waiting to be taken
const lbPct = (g, n) => n ? Math.floor(g / n * 100) : 0;
const lbBar = (g, n) => `<u class="lbBar"><i style="width:${lbPct(g, n)}%"></i></u>`;
// the book's size and the writing area of one page, in CSS px: handed to style.css as --w / --h, so both always agree
function lbGeom() {
  const iw = innerWidth, ih = innerHeight;
  if (iw > 720) { const low = ih <= 520 && iw > ih, W = low ? Math.min(iw * .94, (ih + 24) * 1.5) : Math.min(1060, iw * .92, (ih * .93 - 54) * 1.5), H = W * 801 / 1200; return { two: 1, low, W, H, pw: W * .335 - 14, ph: H * .665 - 6 }; }   // (low = a phone held sideways)
  const W = Math.min(480, iw * .94), H = Math.min(ih * .75, W * 1.7); return { two: 0, W, H, pw: W - 72, ph: H - 80 };
}
// blocks → pages: text blocks keep together; a grid fills whole rows and carries on over the page
const lbT = (html, h, keep = 0) => ({ html, h, keep });
function lbPaginate(blocks, g) {
  const pages = []; let cur = [], used = 0; const flush = () => { pages.push(cur.join('')); cur = []; used = 0; };
  for (const b of blocks) {
    if (b.br) { if (cur.length) flush(); continue; }
    if (!b.cells) { if (used + b.h + b.keep > g.ph + (b.over || 0) && cur.length) flush(); cur.push(b.html); used += b.h; continue; }
    const cols = b.cols || Math.max(1, Math.floor((g.pw + b.gap) / (b.cw + b.gap)));
    for (let i = 0; i < b.cells.length;) {
      if (used + b.ch > g.ph && cur.length) flush();
      const rows = Math.max(1, Math.floor((g.ph - used + b.gap) / (b.ch + b.gap))), take = b.cells.slice(i, i + rows * cols); i += take.length;
      cur.push(`<div class="${b.cls}" style="grid-template-columns:repeat(${cols},minmax(0,1fr));grid-auto-rows:${b.ch}px;gap:${b.gap}px${b.st || ''}">${take.join('')}</div>`); used += Math.ceil(take.length / cols) * (b.ch + b.gap) + 4;
    }
  }
  if (cur.length || !pages.length) flush();
  return pages;
}
const LB_WB = /^ชุด(?=.{7})/;   // a long outfit name may break after its first word
const lbBrk = s => window.LT_LANG === 'en' ? s : s.replace(LB_WB, '$&<wbr>');
const lbCell = (key, on, r, name, x = '', foot = '') => `<div class="lbC${on ? ' on' : ''}${r >= 4 ? ' rare' : ''}" role="button" aria-label="${on ? esc(name) : '???'}" data-m="${lbJ({ fn: 'lbSee', k: key })}"><canvas data-lb="${key}:${on ? 1 : 0}:${r}"></canvas><span>${on || x ? lbBrk(esc(name)) : '???'}</span>${foot}</div>`;
function lbBlocks(t, cats, g) {
  const L = g.low, C = k => cats.find(c => c[0] === k) || [k, '', '', 0, 0], grid = cells => ({ cells, cw: 62, ch: L ? 70 : 90, gap: 4, cls: 'lbGrid' });
  const title = (ic, nm, c) => lbT(`<h3><i>${ic}</i><b>${nm}</b>${c ? `<em>${c[3]}/${c[4]}</em>` : ''}</h3>${c ? lbBar(c[3], c[4]) : ''}`, (c ? 62 : 46) - (L ? 14 : 0), L ? 70 : 100);
  const tape = (r, nm, a, b) => lbT(`<div class="lbTape r${r}"><b>${nm}</b>${b ? `<em>${a >= b ? '✓ ' : ''}${a}/${b}</em>` : ''}</div>`, L ? 26 : 32, L ? 74 : 94), note = s => lbT(`<p class="lbNote">${s}</p>`, L ? 20 : 26);
  if (t === 'fish') {
    const dex = me.fishdex || {}, all = lbFish(), day = all.filter(([, it]) => !it.set), se = fcSe(), S = G.fishSets, sets = Object.keys(S).map(k => [k, all.filter(([, it]) => it.set === k).map(([id]) => id)]), n = L => L.filter(id => dex[id]).length;
    const rh = Math.min(L ? 40 : 58, Math.floor((g.ph - (L ? 48 + 38 : 62 + 62)) / 6)), row = (k, pic, nm, a, b, sub) => `<div role="button" data-m="${lbJ({ fn: 'lbGo', k: 's_' + k })}"><canvas data-lb="${pic}"></canvas><b>${nm}</b><em>${a >= b ? '✓ ' : ''}${a}/${b}</em><small>${sub}</small></div>`;
    const out = L => { const w = L.filter(id => !dex[id] && fcNow(G.items[id])); return !w.length ? '' : G.items[w[0]].tip ? `<u>มีตัวลับออกมาชั่วโมงนี้</u>` : `<u>ออกมาตอนนี้ ${w.length} ชนิด</u>`; };
    const ics = { ss: 'ss_melon', tx: 'tx_shroom', vl: 'vl_cat', tm: 'tm_bus', hm: 'hm_lion' }, sub = { ss: `ตอนนี้${G.fishSea[se][0]}`, tx: 'บ่อพิษ 3 บ่อ', vl: 'บ่อหมู่บ้านจัดสรร', tm: 'แก้คำใบ้ให้ถูก', hm: 'หายากที่สุดในเมือง' };
    const wide = (s, x = '') => { const q = Math.ceil((L ? s.replace(/[\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, '').length * 7.1 : s.length * 6.6) / g.pw); return lbT(`<p class="lbNote"${x}>${s}</p>`, (L ? 17 : 19) * q + 6); };
    const cells = L => ({ ...grid(L.map(id => { const it = G.items[id]; return lbCell('f:' + id, dex[id], it.rar, it.name, 1, `<small${!dex[id] && fcNow(it) ? ' class="now"' : ''}>${fcWhen(it, 1)}</small>`); })), ch: L_ ? 82 : 106 }), L_ = L;
    // the secret ones: a riddle beside each shadow, the spot and hour once you know them
    const rr = L ? 50 : Math.min(74, Math.floor((g.ph - 62 - 25 - 38) / 6)), riddles = L => L.map(id => { const it = G.items[id], k = fcKnown(id), on = dex[id]; return lbT(`<div class="lbRd${on ? ' on' : ''}" style="height:${rr}px" role="button" aria-label="${on ? esc(it.name) : '???'}" data-m="${lbJ({ fn: 'lbSee', k: 'f:' + id })}"><canvas data-lb="f:${id}:${on ? 1 : 0}:${it.rar}"></canvas><p>${k ? `<b>${esc(it.name)}</b><small><span>${fcWhen(it)}</span> <span>${G.fishAt[it.at]}</span></small>${!on && fcNow(it) ? '<small class="now">ออกมาตอนนี้!</small>' : ''}` : `<small>${it.tip}</small>`}</p></div>`, rr); });
    const prize = (k, L) => { const c = (G.fishCol || []).find(c => c.set === k), done = n(L) >= L.length, got = (me.fcol || []).includes(c?.id); return c ? { ...lbT(`<div class="lbFg">${got ? `<em class="ok">✓ รับ 💎${c.gems} แล้ว</em>` : done ? `<button class="lbGo" data-m="${lbJ({ t: 'fishcol', id: c.id })}">รับ 💎${c.gems}</button>` : `<em>ครบ ${L.length} ชนิด รับ 💎${c.gems}</em>`}</div>`, L_ ? 28 : 38), over: 30 } : lbT('', 0); };   // (over = the prize line stays with its fish, never alone on a page)
    return [title(lbI('fish'), 'สมุดภาพปลา', C('fish')), lbT(`<div class="lbSea s${se}"><i>${G.fishSea[se][1]}</i><b>${L ? '' : 'ตอนนี้'}${G.fishSea[se][0]}</b><small>${L ? `เหลือ ${fcDur(fcSeLeft(), 1)}` : `อีก ${fcDur(fcSeLeft())} เปลี่ยนเป็น${G.fishSea[(se + 1) % 3][0]}`}</small></div>`, L ? 38 : 58),
      lbT(`<div class="lbFs" style="--rh:${rh}px">${sets.map(([k, L]) => row(k, (id => `f:${id}:${G.items[id].tip && !dex[id] ? 0 : 1}:${G.items[id].rar}`)(G.items[ics[k]].tip && !dex[ics[k]] && L.find(id => dex[id]) || ics[k]), S[k].name, n(L), L.length, out(L) || sub[k])).join('')}${row('day', 'f:koi:1:4', 'ปลาทั่วไป', n(day.map(([id]) => id)), day.length, 'ตกได้ทุกบ่อทุกวัน')}</div>`, rh * 6),
      ...sets.flatMap(([k, L]) => [{ br: 1 }, title(S[k].icon, S[k].name, [0, 0, 0, n(L), L.length]), wide(L_ && k === 'ss' ? 'ฤดูละ 4 ชนิด เปลี่ยนทุก 2 วันจริง' : S[k].how, ` data-fs="${k}"`), ...(k === 'ss' ? [0, 1, 2].flatMap(i => { const q = (se + i) % 3, F = L.filter(id => G.items[id].se === q); return [tape([5, 3, 1][i], `${G.fishSea[q][1]} ${G.fishSea[q][0]}${i ? '' : ' ตอนนี้'}`, n(F), F.length), L_ ? { ...cells(F), cols: 2 } : cells(F)]; }) : G.items[L[0]].tip ? riddles(L) : [cells(L)]), prize(k, L)]),
      { br: 1 }, title(lbI('fish'), 'ปลาทั่วไป', [0, 0, 0, n(day.map(([id]) => id)), day.length]), wide('ตกได้ทุกวัน เบ็ดยิ่งดี ปลาหายากยิ่งกินเบ็ดบ่อย', ' data-fs="day"'), ...[1, 2, 3, 4, 5].flatMap(r => { const F = day.filter(([, it]) => it.rar === r); return F.length ? [tape(r, G.fishRarity[r] || RAR[r], F.filter(([id]) => dex[id]).length, F.length), grid(F.map(([id, it]) => lbCell('f:' + id, dex[id], r, it.name)))] : []; })];
  }
  if (t === 'pet') {
    const toys = Object.keys(G.arcade?.prizes || {}), pets = lbPetIds();
    return [title(lbI('pet'), 'สัตว์เลี้ยง', C('pet')), ...[1, 2, 3, 4, 5].flatMap(r => { const F = pets.filter(id => (G.pets[id].rar || 1) === r); return F.length ? [tape(r, G.fishRarity[r] || RAR[r], F.filter(id => lbOwn(me.pets, id)).length, F.length), grid(F.map(id => lbCell('p:' + id, lbOwn(me.pets, id), r, G.pets[id].name)))] : []; }),
      { br: 1 }, title(lbI('mix'), 'ลูกผสมลับ', C('mix')), note('แตะเงาเพื่ออ่านคำใบ้ แล้วไปหาลุงทุ่ง'), grid(lbMixIds().map(id => lbCell('p:' + id, lbOwn(me.pets, id), G.pets[id].rar || 1, G.pets[id].name))),
      { br: 1 }, title(lbI('toy'), 'ตุ๊กตา', C('toy')), grid(toys.map(id => lbCell('t:' + id, lbOwn(me.pyd, id), id === 'py_gold' ? 5 : 1, window.LT_LANG === 'en' ? G.items[id]?.name || '' : (G.items[id]?.name || '').replace('ตุ๊กตา', '')))), note('ได้จากตู้คีบ หรือแลกตั๋วที่เกมเซ็นเตอร์')];
  }
  if (t === 'of') {
    const ids = lbOfIds(), own = ids.filter(id => lbOwn(me.outfits, id)), not = ids.filter(id => !own.includes(id)), cell = on => id => lbCell('o:' + id, on, ofGrade(G.outfitDefs[id]), ofName(G.outfitDefs[id]), 1);
    return [title(lbI('outfit'), 'ชุดที่มี', C('of')), own.length ? grid(own.map(cell(1))) : note('ยังไม่มีชุด · ไปเลือกซื้อที่ร้านแฟชั่นได้เลย'), ...(not.length ? [tape(0, `ยังไม่มี ${not.length} ชุด · แตะดูว่าได้จากไหน`), grid(not.map(cell(0)))] : [])];
  }
  if (t === 'story') {
    const card = (k, im, nm, m, x = '') => { const c = cats.find(c => c[0] === k); return `<div class="lbCard" ${m ? `role="button" data-m="${lbJ(m)}"` : ''}><img src="assets/${im}.webp" alt="" draggable="false"><b>${nm}</b>${c ? `<span>${lbBar(c[3], c[4])}<em>${c[3]}/${c[4]}</em></span>` : ''}${x ? `<small>${x}</small>` : ''}</div>`; };
    return [...ldBlocks(g, title, note), { br: 1 }, lbT('<u data-town hidden></u>', 0), title(lbI('story'), 'เรื่องราวของเมือง'), { cells: [card('end', 'paper/bus', 'สาย 99 · ฉากจบ', { fn: 'openMain', ss: 1 }, 'แตะเปิดอ่าน'), card('egg', 'paper/rift', 'ความลับเมือง', { fn: 'openEggBook' }, 'แตะเปิดอ่าน'), card('tome', 'ui/book/ph_lib', 'ตำราลับ', 0, 'อ่านที่บอร์ดในหอสมุด'), card('', 'paper/mark', 'ชาวเมือง', { fn: 'openFolks' }, 'แตะดูว่าใครเป็นใคร')], cols: g.two ? 1 : 2, ch: Math.floor((g.ph - (L ? 38 : 54)) / 2) - (L ? 6 : 10) - (g.two ? 0 : 30), gap: L ? 6 : 10, cls: 'lbCards' }, ...(g.two ? [] : [note('ยิ่งสำรวจ ยิ่งเปิดหน้าใหม่')])];
  }
  if (t === 'stamp') {
    const got = me.lbc || {}, rowH = Math.floor((g.ph - (L ? 60 : 74)) / (g.two ? 4 : cats.length)) - 6, st = c => { const was = got[c[0]] || 0, on = c[3] >= c[4] || was, nw = was ? c[4] - was : 0, v = LB_GEMS[c[0]], v2 = Math.ceil(v * .3);   // a claimed stamp stays; new things → claim again for 30%
      const end = lbDue(c) ? `<button class="lbGo" data-m="${lbJ({ t: 'lbclaim', k: c[0] })}">รับ 💎${nw > 0 ? v2 : v}</button>` : nw > 0 ? `<em class="nw">มีใหม่ +${nw} · 💎${v2}</em>` : was ? '<em class="ok">✓ รับเพชรแล้ว</em>' : `<em><s>ครบได้ </s>💎${v}</em>`;
      return `<div class="lbSt${on ? ' on' : ''}"><span class="lbSi"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle class="p" cx="50" cy="50" r="46" pathLength="100" stroke-dasharray="${lbPct(c[3], c[4])} 100"/></svg>${on ? '<img src="assets/ui/book/stampE.webp" alt="">' : ''}<i>${c[1]}</i></span><div><b>${c[2]}</b><small>${c[3]}/${c[4]}</small>${end}</div></div>`; };
    return [title(lbI('stamp'), 'ตราประทับ'), note('เก็บครบหมวด ได้ตราปั๊มกับเพชร'), g.pw > 300 ? { cells: cats.map(st), cols: 2, ch: 118, gap: 6, cls: 'lbSts' } : { cells: cats.map(st), cols: 1, ch: rowH, gap: 6, cls: 'lbSts row', st: `;--sz:${Math.min(64, rowH - 4)}px` }];   // (a narrow page: one line each: all of them on a phone, 4 a page in the open book)
  }
  const sh = { of: '', pet: '', car: '', ...(me.show || {}) }, n0 = cats.reduce((s, c) => s + c[3], 0), n = cats.reduce((s, c) => s + c[4], 0), done = cats.filter(c => c[3] >= c[4] || me.lbc?.[c[0]]).length, en = window.LT_LANG === 'en';
  const ti = G.ach.find(x => x.id === me.title) || (G.lux || []).find(x => x.id === me.title), since = me.created || lbNow(), P0 = Math.min(L ? 104 : 250, (g.ph - (L ? 112 : 214)) * .79), rh = Math.min(L ? 32 : 58, Math.floor((g.ph - (L ? 56 : 94)) / cats.length)), fact = (ic, a, b) => `<div><i>${ic}</i><span>${a}<b>${b}</b></span></div>`;
  return [lbT(`<div class="lbPhoto" style="--pw:${Math.round(P0)}px">${showCv({ of: sh.of || P.get(myId)?.of || '', pet: sh.pet, car: sh.car, bg: sh.bg || 0, spic: mySPic, g: me.gender, lk: me.look || {} }, 420, 430)}<img src="assets/ui/book/photo.webp" alt=""></div>`, P0 * 1.267 + 14),
    lbT(`<div class="lbName"><b data-raw>${esc(me.name)}</b>${ti ? titleHtml(ti.title, ti.r) : ''}</div>`, L ? 42 : 62),
    lbT(`<div class="lbFacts">${fact('💼', 'อาชีพ', esc(G.careers[me.career]?.name || 'ยังไม่มีงาน'))}${fact('⭐', 'เลเวล', me.lv || 1)}${fact('🐟', 'ปลาที่ตก', `${(me.stats?.fish || 0).toLocaleString()} ตัว`)}${fact('🏅', 'ตราประทับ', `${done}/${cats.length}`)}</div>`, L ? 56 : 100),
    ...(L ? [] : [lbT(`<p class="lbSince">${en ? 'Life here began' : 'เริ่มชีวิตที่นี่'} ${new Date(since).toLocaleDateString(en ? 'en-GB' : 'th-TH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Bangkok' })} · ${en ? 'day' : 'วันที่'} ${Math.max(1, Math.ceil((lbNow() - since) / 864e5)).toLocaleString()}</p>`, 28)]),
    { br: 1 }, lbT(`<div class="lbFull"><span class="lbSi"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle class="p" cx="50" cy="50" r="46" pathLength="100" stroke-dasharray="${lbPct(n0, n)} 100"/></svg><b>${lbPct(n0, n)}%</b></span><div><b>สมุดเต็มแล้ว ${lbPct(n0, n)}%</b><small>เก็บได้ ${n0.toLocaleString()} จาก ${n.toLocaleString()} อย่าง</small></div></div>`, L ? 54 : 92),
    lbT(`<div class="lbToc" style="--rh:${rh}px">${cats.map(c => `<div role="button" data-m="${lbJ({ fn: 'lbGo', k: lbDue(c) ? 'stamp' : c[0] })}"${lbDue(c) ? ' class="due"' : ''}><i>${c[1]}</i><b>${c[2]}</b>${lbBar(c[3], c[4])}<em>${lbDue(c) ? 'รับเพชร' : `${c[3]}/${c[4]}`}</em></div>`).join('')}</div>`, rh * cats.length)];
}
// every page of the book in order; a computer shows two at a time (each section starts on a left page), a phone one
function lbViews() {
  const g = lbGeom(), cats = lbCats(), views = [], start = {}; let num = 1;
  for (const [k] of LB_TABS) {
    const pages = lbPaginate(lbBlocks(k, cats, g), g); start[k] = views.length;
    if (g.two) { if (pages.length % 2) pages.push(''); for (let i = 0; i < pages.length; i += 2, num += 2) views.push({ t: k, L: pages[i], R: pages[i + 1], n: num }); }
    else for (const p of pages) views.push({ t: k, L: p, n: num++ });
  }
  const at = s => Math.max(0, views.findIndex(v => (v.L + (v.R || '')).includes(s))); start.toy = at('data-lb="t:'); start.town = at('data-town'); start.mix = at(`data-lb="p:${lbMixIds()[0]}:`); for (const k of [...Object.keys(G.fishSets), 'day']) start['s_' + k] = at(`data-fs="${k}"`);
  return { g, views, start };
}
// 🐟 what is known about one fish: lines of text (also in the phone's fish book, fishbook.js)
function fishFacts(id) {
  const it = G.items[id], n = +me.fishdex?.[id] || 0, at = Object.keys(G.fish || {}).filter(p => G.fish[p].some(f => (Array.isArray(f) ? f[0] : f?.id) === id)), hr = it.hr && it.hr.map(h => `${String(h).padStart(2, '0')}:00`);
  const on = !!me.fishdex?.[id], r = it.rar, F = [];
  if (on) F.push(`🎣 จับได้ ${n.toLocaleString()} ตัว`, me.frec?.[id] ? `⚖️ ตัวใหญ่สุด ${me.frec[id].toFixed(2)} กก.` : '');
  if (it.set) {
    const k = fcKnown(id), done = me.rf?.m?.[id] === fcSeKey();
    if (!k) F.push(`“${it.tip}”`, '🌀 ยืนถูกที่ ถูกเวลา แล้วเหวี่ยงเบ็ด น้ำจะบอกเอง');
    else F.push(it.se !== undefined ? `${G.fishSea[it.se][1]} ${G.fishSea[it.se][0]} (${G.fishSea[it.se][2]})` : '', it.hr ? `⏰ ${fcHr(it.hr[0])}:00–${fcHr(it.hr[1])}:00` : it.tod === 'd' ? '☀️ กลางวัน' : it.tod === 'n' ? '🌙 กลางคืน' : '⏰ ออกมาทั้งวัน', `📍 ${it.at ? G.fishAt[it.at] : { ss: 'ทุกบ่อ ยกเว้นวัดกับป่าพิษ', tx: 'บ่อพิษ 3 บ่อ ในป่าพิษ', vl: 'บ่อในหมู่บ้านจัดสรร' }[it.set]}`, it.rain ? '☔ เฉพาะตอนฝนตก' : '', it.ppe ? '🦺 ต้องใส่ชุด PPE' : '', it.duo ? '👫 ต้องมีเพื่อนตกปลาอยู่ข้างๆ' : '', r === 6 ? '🎣 ต้องเบ็ดทองคำขึ้นไปกับรอกดีๆ' : '', done ? '✓ ฤดูนี้ตกได้แล้ว ปีหน้าเจอกันใหม่' : fcNow(it) ? '<b class="lbNow">ออกมาตอนนี้!</b>' : '');
  } else F.push(at.length ? at.map(p => POOL_NAME[p]).filter(Boolean).join('<br>') : '', hr ? `🌙 ออกมาช่วง ${hr[0]}–${hr[1]}` : it.tod === 'n' ? '🌙 ออกมาตอนกลางคืน' : it.tod === 'd' ? '☀️ ออกมาตอนกลางวัน' : '');
  return F.filter(Boolean);
}
// 🔍 one thing up close: a big sticker and what the book knows about it
function lbSeeHtml(key) {
  const i = key.indexOf(':'), k = key.slice(0, i), id = key.slice(i + 1), F = []; if (k === 'd') return ldSee(id); let nm = '', r = 1, on = false, rt = '';
  if (k === 'f') {
    const it = G.items[id]; on = !!me.fishdex?.[id]; nm = it.name; r = it.rar; rt = G.fishRarity[r]; F.push(...fishFacts(id));
  } else if (k === 'p') {
    const p = G.pets[id], s = petSkill(id); on = lbOwn(me.pets, id); nm = p.name; r = p.rar || 1; rt = G.fishRarity[r];
    if (p.bred) { const [, q, w] = lbMix(id) || []; F.push(on ? esc(p.desc) : `“${q}”`, on ? `💖 สนิทกัน Lv.${s.lv}` : '🥚 เดาพ่อแม่ให้ถูก สนิทเต็มทั้งคู่ แล้วพาไปหาลุงทุ่ง', w ? `👑 คนแรกของเมือง: <span data-raw>${esc(w)}</span>` : on ? '' : '👑 ยังไม่มีใครในเมืองเจอ', on ? `💰 รายได้จากงาน +${s.pay}%` : ''); }
    else F.push(on ? esc(p.desc) : p.gem ? `💎 ซื้อที่ร้านสัตว์เลี้ยง ${p.gem.toLocaleString()} เพชร` : p.price ? `🐾 ซื้อที่ร้านสัตว์เลี้ยง ${money(p.price)}` : '🥚 ลุ้นได้จากไข่สัตว์เลี้ยง', on ? `💖 สนิทกัน Lv.${s.lv}` : '', `💰 รายได้จากงาน +${s.pay}%`);
  } else if (k === 't') {
    on = lbOwn(me.pyd, id); nm = G.items[id].name; r = id === 'py_gold' ? 5 : 1; F.push(on ? '🧸 เก็บได้แล้ว' : 'ได้จากตู้คีบที่เกมเซ็นเตอร์', `🎟️ แลกได้ด้วยตั๋ว ${G.arcade.prizes[id].toLocaleString()} ใบ`);
  } else {
    const o = G.outfitDefs[id]; on = lbOwn(me.outfits, id); nm = ofName(o); r = ofGrade(o); rt = RAR[r]; F.push(esc(o.how || ''), on ? '✓ มีแล้ว เปลี่ยนได้ในตู้เสื้อผ้า' : o.gems ? `💎 ${ofGems(o).toLocaleString()} เพชร` : o.price ? `💰 ${money(o.price)}` : '');
  }
  const sec = on || k === 'o' || k === 'f' && G.items[id].set && fcKnown(id);
  return `<div class="lbSee" data-m="${lbJ({ fn: 'lbSee' })}"><div class="lbSeeC${on ? ' on' : ''}"><canvas data-lb="${key}:${on ? 1 : 0}:${r}:L"></canvas><b>${sec ? esc(nm) : '???'}</b>${rt ? `<span class="lbTape r${r}"><b>${rt}</b></span>` : ''}<ul>${F.filter(Boolean).map(x => `<li>${x}</li>`).join('')}</ul></div></div>`;
}
function lbookPanel(p) {
  const { g, views, start } = lbViews(), cov = p.cov, vk = g.two + '|' + views.length, len = k => views.filter(v => v.t === k).length; p.cov = 0;
  if (p.tab) { p.go = p.tab; p.tab = 0; }
  if (p.go) { p.pg = start[p.go] ?? start[LB_AT[p.go]] ?? 0; p.go = 0; } else if (p.vk && p.vk !== vk) p.pg = start[p.sec] + Math.min(len(p.sec) - 1, Math.floor(p.at * len(p.sec)));   // the phone was turned: other page numbers, same place in the book
  p.pg = Math.max(0, Math.min(views.length - 1, p.pg || 0)); const v = views[p.pg]; p.vk = vk; p.sec = v.t; p.at = (p.pg - start[v.t]) / len(v.t);
  const go = n => lbJ({ fn: 'lbTurn', pg: n }), num = (n, s) => `<span class="lbNum ${s}">${n}</span>`, due = lbCats().some(lbDue);
  for (const m of ((views[p.pg + 1]?.L || '') + (views[p.pg + 1]?.R || '')).matchAll(/data-lb="f:(\w+)/g)) lbIm(lbFishSrc(m[1]));   // the next page's fish, ready before it is turned
  return `<div class="lbook${cov ? ' cov' : ''}${g.two ? '' : ' one'}${g.low ? ' low' : ''}${g.pw > 300 ? '' : ' nar'}" style="--w:${g.W.toFixed(1)}px;--h:${g.H.toFixed(1)}px"><div class="lbTabs">${LB_TABS.map(([k, ic, nm], i) => `<button class="lbTab${k === v.t ? ' on' : ''}" title="${nm}" aria-label="${nm}" data-m="${go(start[k])}"><img src="assets/ui/book/tab${i}.webp" alt=""><span>${ic}</span>${k === 'stamp' && due ? '<i class="lbDot"></i>' : ''}</button>`).join('')}</div>
    <div class="lbBody"><div class="lbOpen"><div class="lbPg lbL">${v.L}</div>${g.two ? `<div class="lbPg lbR">${v.R || ''}</div>${v.L ? num(v.n, 'l') : ''}${v.R ? num(v.n + 1, 'r') : ''}` : num(v.n, 'c')}</div>${cov ? '<div class="lbCover"><i></i></div>' : ''}${g.two ? '' : '<img class="lbRib" src="assets/ui/book/ribbon.webp" alt="">'}
    <button class="lbX" title="ปิด" aria-label="ปิด" data-m="${lbJ({ fn: 'lbClose' })}"><img src="assets/ui/book/close.webp" alt=""></button>${p.pg > 0 ? `<button class="lbNav prev" aria-label="หน้าก่อน" data-m="${go(p.pg - 1)}"><img src="assets/ui/book/prev.webp" alt=""></button>` : ''}${p.pg < views.length - 1 ? `<button class="lbNav next" aria-label="หน้าถัดไป" data-m="${go(p.pg + 1)}"><img src="assets/ui/book/next.webp" alt=""></button>` : ''}${p.see ? lbSeeHtml(p.see) : ''}</div></div>`;
}
// ---------- stickers: every picture is painted once on its own canvas, with the white rim of a die-cut sticker (gold for rare ones); what you don't have yet = its shadow on the paper
const LB_IM = new Map(), LB_CV = new Map(), lbFishSrc = id => `assets/items2/${id}.webp`;
const lbIm = src => { let e = LB_IM.get(src); if (!e) { e = new Image(); e.src = src; LB_IM.set(src, e); if (LB_IM.size > 140) LB_IM.delete(LB_IM.keys().next().value); } return e.complete && e.naturalWidth ? e : null; };
const lbCv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const lbFit = (im, W, H, m, up) => g => { const k = Math.min((W - 2 * m) / im.width, (H - 2 * m) / im.height, up), w = im.width * k, h = im.height * k; g.imageSmoothingQuality = 'high'; g.drawImage(im, (W - w) / 2, (H - h) / 2, w, h); };
const LB_PIC = {   // (id, W, H, m = margin for the rim, R = screen pixels per CSS px, big) → a painter once the picture is in
  f: (id, W, H, m, R, big) => { const im = lbIm(big && fishBig(id) || lbFishSrc(id)); return im && lbFit(im, W, H, m, 3); },
  t: (id, W, H, m) => { const im = lbIm(`assets/items2/${id}.webp`); return im && lbFit(im, W, H, m, 3); },
  p: (id, W, H, m) => { const a = PET_AT?.pets[id]; if (!a || !petGet()) return null; const [bx, by, bw, bh] = petBox(a.row), k = Math.min((W - 2 * m) / bw, (H - 2 * m) / bh), n = Math.max(1, Math.ceil(k)); return g => { const t = lbCv(bw * n, bh * n), q = t.getContext('2d'); q.imageSmoothingEnabled = false; petDraw(q, bx, a.row * PET_AT.cell + by, bw, bh, 0, 0, bw * n, bh * n); g.imageSmoothingQuality = 'high'; g.drawImage(t, (W - bw * k) / 2, (H - bh * k) / 2, bw * k, bh * k); t.width = 0; }; },
  o: (id, W, H, m, R, big, on) => { const sh = OUTFIT_SHEET[G.outfitDefs[id]?.base || id]; if (!chImg || !CH_ATLAS || !sh || !chStill(() => svChar(sh, me.gender))) return null; return g => chStill(() => drawCharTo(g, { g: me.gender, lk: on || big ? me.look || {} : { hs: 'bald' }, of: id }, W / 2, H - m, (H - 2 * m) / 1.04 / CH_REF, 'front', 0)); },
};
const lbTint = (t, c) => { const s = lbCv(t.width, t.height), q = s.getContext('2d'); q.drawImage(t, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = c; q.fillRect(0, 0, s.width, s.height); return s; };
function lbPaint(c) {
  if (!c.isConnected) return; const R = Math.min(3, Math.max(1, devicePixelRatio || 1)), W = Math.round(c.clientWidth * R), H = Math.round(c.clientHeight * R), [k, id, on0, r, big] = c.dataset.lb.split(':'), on = on0 === '1', rim = (big ? 3 : 2) * R, gold = r >= 4, m = Math.ceil((gold ? rim * 1.7 : rim) + 2 * R);
  let pic = null; if (W && H) try { pic = LB_PIC[k](id, W, H, m, R, big, on); } catch (e) { return console.error('lbPaint', c.dataset.lb, e); }
  if (!pic) { if ((c._n = (c._n || 0) + 1) < 150) setTimeout(() => lbPaint(c), 90); return; }
  const t = lbCv(W, H), g = c.getContext('2d'); pic(t.getContext('2d')); c.width = W; c.height = H; c._ok = 1;
  if (!on) { if (k === 'o' && big) g.drawImage(t, 0, 0); else if (k === 'o') { g.globalAlpha = .62; g.filter = 'sepia(1) saturate(.55)'; g.drawImage(t, 0, 0); } else { const s = lbTint(t, '#7d5630'); g.globalAlpha = .34; g.drawImage(s, 0, 0); s.width = 0; } t.width = 0; return; }
  const o = lbCv(W, H), q = o.getContext('2d'), ring = (col, d) => { const s = lbTint(t, col); for (let i = 0; i < 20; i++) q.drawImage(s, Math.cos(i * Math.PI / 10) * d, Math.sin(i * Math.PI / 10) * d); s.width = 0; };
  if (gold) ring('#f0b636', rim * 1.7); ring('#fffdf5', rim);
  g.shadowColor = 'rgba(70,40,14,.55)'; g.shadowBlur = 2.4 * R; g.shadowOffsetY = 1.3 * R; g.drawImage(o, 0, 0); g.shadowColor = 'transparent'; g.drawImage(t, 0, 0); t.width = o.width = 0;
}
function lbBind(root) {   // (called by bindPanel)
  if (root.id !== 'panelBody') return; const L = [...root.querySelectorAll('canvas[data-lb]')];
  for (const c of L) { const k = c.dataset.lb, o = LB_CV.get(k); if (o?._ok && !o.isConnected) c.replaceWith(o); else { LB_CV.set(k, c); lbPaint(c); } }
  for (const [k, c] of LB_CV) if (!c.isConnected) { c.width = c.height = 0; LB_CV.delete(k); }   // (phones cap all canvases together)
  if (!L.length) LB_IM.clear();
}
// 📖 turning a real page: the old page is copied onto a paper leaf that swings over the spine (phones: the page peels away)
let lbFlipT = 0, lbHoldT = 0, lbLate = 0, lbSwT = 0, lbSizeT = 0;
const lbClone = el => { const c = el.cloneNode(true), a = el.querySelectorAll('canvas'), b = c.querySelectorAll('canvas'); a.forEach((x, i) => { try { if (b[i].width !== x.width) { b[i].width = x.width; b[i].height = x.height; } b[i].getContext('2d').drawImage(x, 0, 0); } catch { } }); return c; };
function lbTurn(n) {
  if (!panel || panel.kind !== 'lbook' || (panel.pg || 0) === n || n < 0 || performance.now() < lbFlipT) return;
  const dir = n > (panel.pg || 0) ? 1 : -1, op = $('#panelBody .lbOpen'), snap = e => ({ c: lbClone(e), l: e.offsetLeft, t: e.offsetTop, w: e.offsetWidth, h: e.offsetHeight });
  const old = op ? [...op.querySelectorAll('.lbPg')].map(snap) : [];
  lbHoldT = 0; panel.see = 0; panel.pg = n; refreshPanel(true); FX.play('page'); lbFlipT = performance.now() + 450; lbHoldT = performance.now() + 700;
  const np = $('#panelBody .lbOpen'); if (!np || !old.length) return;
  const pgE = [...np.querySelectorAll('.lbPg')], pg = pgE.map(snap), two = pgE.length > 1, W = np.clientWidth, H = np.clientHeight;
  pg.forEach((o, i) => [120, 300, 450].forEach(ms => setTimeout(() => { const a = pgE[i].querySelectorAll('canvas'), b = o.c.querySelectorAll('canvas'); a.forEach((x, j) => { try { if (b[j].width !== x.width) { b[j].width = x.width; b[j].height = x.height; } b[j].getContext('2d').drawImage(x, 0, 0); } catch { } }); }, ms)));   // new page icons draw a moment later: copy them onto the turning leaf too
  const put = (box, o, x, y) => { const c = o.c; c.style.cssText = `position:absolute;left:${o.l - x}px;top:${o.t - y}px;width:${o.w}px;height:${o.h}px;margin:0`; box.appendChild(c); };
  const leaf = document.createElement('div'), tmp = [leaf]; leaf.className = 'lbLeaf ' + (two ? '' : 'one ') + (dir > 0 ? 'nx' : 'pv');
  const face = (o, fx, top, back) => { const f = document.createElement('div'); f.className = 'lbFace' + (back ? ' bk' : '') + (two ? '' : ' one'); if (two) { f.style.backgroundSize = `${W}px ${H}px`; f.style.backgroundPosition = `${-fx}px ${-top}px`; } put(f, o, fx, top); leaf.appendChild(f); };
  if (two) {
    const S = W / 2, pad = H * .02, src = dir > 0 ? old[1] : old[0], top = src.t - pad, w = dir > 0 ? src.l + src.w + pad - S : S - (src.l - pad), x0 = dir > 0 ? S : S - w;
    const under = document.createElement('div'), ux = dir > 0 ? 0 : S; under.className = 'lbUnder'; under.style.cssText = `left:${ux}px;top:0;width:${S}px;height:${H}px;background-size:${W}px ${H}px;background-position:${-ux}px 0`; put(under, dir > 0 ? old[0] : old[1], ux, 0); np.appendChild(under); tmp.push(under);   // the far page keeps the old one until the leaf lands on it
    leaf.style.cssText = `left:${x0}px;top:${top}px;width:${w}px;height:${src.h + pad * 2}px`;
    face(src, x0, top, 0); face(dir > 0 ? pg[0] : pg[1], dir > 0 ? S - w : S, top, 1);
  } else { leaf.style.cssText = `left:0;top:0;width:${W}px;height:${H}px`; face(old[0], 0, 0, 0); }
  const cast = document.createElement('div'); cast.className = 'lbCast ' + (dir > 0 ? 'nx' : 'pv'); cast.style.cssText = two ? `left:${dir > 0 ? W / 2 : 0}px;top:0;width:${W / 2}px;height:${H}px` : `left:0;top:0;width:${W}px;height:${H}px`; np.appendChild(cast); tmp.push(cast);   // the shadow the lifting page throws on the page below
  np.appendChild(leaf); const end = () => tmp.forEach(e => e.remove()); leaf.addEventListener('animationend', e => e.target === leaf && end()); setTimeout(end, 2500);
}
const lbGo = k => { const { start } = lbViews(), n = start[k] ?? start[LB_AT[k]]; if (n >= 0) lbTurn(n); };
const lbSee = k => { if (panel?.kind !== 'lbook' || performance.now() < lbSwT) return; panel.see = panel.see ? 0 : k || 0; lbHoldT = 0; refreshPanel(true); FX.play(panel.see ? 'pop' : 'close'); };
// swipe the open book left / right to turn pages; a turned phone gets a book of the new size, on the same section
addEventListener('pointerdown', e => { const o = e.target.closest?.('.lbOpen'); if (!o) return; const x = e.clientX, y = e.clientY, ac = new AbortController(), off = () => ac.abort();
  addEventListener('pointerup', u => { off(); const dx = u.clientX - x, dy = u.clientY - y; if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.6 || panel?.kind !== 'lbook') return; lbSwT = performance.now() + 250; lbTurn((panel.pg || 0) + (dx < 0 ? 1 : -1)); }, { signal: ac.signal }); addEventListener('pointercancel', off, { signal: ac.signal }); });
addEventListener('resize', () => { if (panel?.kind !== 'lbook') return; clearTimeout(lbSizeT); lbSizeT = setTimeout(() => { if (panel?.kind !== 'lbook') return; lbHoldT = 0; refreshPanel(true); }, 140); });
