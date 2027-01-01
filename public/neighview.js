'use strict';
/* 🍱 the neighbours' square (29 Dec, user ask): one window with four things to do with others: the pinto that goes round, two true and one made up, a neighbour's hens, the evening pot (20:30); and the pot itself in the square.
   What is in a pinto and which line is the lie comes from the server only when it may be known (server/town_neigh.js, rules pinto.js tales.js townpot.js hens.js). Pictures: the owner's sheets, tools/cut_social.py → bump NGH_V.
   (part of game.js: the server puts this file back at its `//#part neighview.js` line) Look = public/css/neighview.css, design docs/design/neighbours.md */
const NGH_V = 1, NGH = { v: null, s: null, im: {}, cv: null, g: null, raf: 0, last: 0, lay: null, sig: '', fx: [], ans: null };
const nghUrl = k => `assets/social/${k}.webp?v=${NGH_V}`, nghImg = k => NGH.im[k] ||= Object.assign(new Image(), { src: k.startsWith('nbpot') ? `assets/bld/${k}.webp?v=${AV}-pot3` : nghUrl(k) }), nghOk = i => i.complete && i.naturalWidth;
const nghPic = (c, r, cls = '') => `<i class="lnP ${cls}" style="background-position:${c * 100 / 3}% ${r * 50}%"></i>`;   // one picture of things.webp
const nghNear = () => { const m = P.get(myId), s = STN('nbpot'); return !!(m && s && areaOf(m.x, m.y)?.id === s.area && Math.hypot(m.x - s.x, m.y - s.y) < 5); };
const nghDish = id => { const it = G.items[id]; return !!it?.eat && (it.kind === 'meal' || it.kind === 'goods' && it.eat.hunger > 0 && !it.buff && (it.base || 0) >= 24); };   // = PT.dish in server/pinto.js
const nghGo = m => send({ t: 'ngb', ...m }), nghFace = (p, n = 40) => p.k ? `<img class="lnF" style="width:${n}px;height:${n}px" src="assets/folk/${p.k.replace(/^d_restaurant$/, 'daeng')}_h.webp?v=${FK_V}" alt="">` : pplFace(p.f, n);
const nghKind = { pin: ['ปิ่นโต', [0, 0]], tale: ['ทายเรื่อง', [2, 2]], hen: ['ไก่', null], pot: ['วงชาบู', null] };
// ---- the window
function neighPanel(p) {
  if (!p.lnk) { p.lnk = 1; p.tab ||= p.st === 'nbpot' ? 'pot' : 'pin'; nghGo({}); } const v = NGH.v, s = NGH.s, dot = { pin: v ? v.pin.hold || v.pin.L.some(x => x.done && !x.got) : s?.hold || s?.open, hen: v ? v.hen.bk : s?.bk, pot: v ? v.pot.bag || v.pot.ph === 'eat' && !v.pot.ate : s?.bag, tale: 0 };
  const ic = { pin: nghPic(0, 0), tale: nghPic(2, 2), hen: hnPic('w'), pot: `<img src="assets/bld/nbpot_3.webp?v=${AV}-pot3" alt="">` };
  return `<h2>ลานเพื่อนบ้าน</h2><div class="fk ln">${fkTabBar(Object.entries(nghKind).map(([k, x]) => [k, ic[k], x[0], { fn: 'lnTab', k }, dot[k]]), p.tab)}${!v ? '<p class="wkN">กำลังโหลด...</p>' : `<div class="lnB ln-${p.tab}">${{ pin: nghPin, tale: nghTale, hen: nghHen, pot: nghPot }[p.tab](v[p.tab], p)}</div>`}</div>`;
}
const nghSay = (t, s, b = '') => `<div class="lnSt"><p><b>${t}</b><small>${s}</small></p>${b ? `<div class="fkBt">${b}</div>` : ''}</div>`;
// ---- 🍱
function nghPin(v, p) {
  const h = v.hold, ready = v.L.find(x => x.done && !x.got), seen = p.see != null && v.L.find(x => x.id === p.see && x.lay) || !h && !ready && v.L.find(x => x.lay), way = v.L.filter(x => !x.done);
  if (ready && !(p.see != null && seen)) return `<div class="lnS pin"><button class="lnMid" data-m="${svJ({ fn: 'lnOpen', id: ready.id })}">${nghPic(1, 0, 'big')}</button></div><div class="lnR">${nghSay('ปิ่นโตครบ 4 ชั้นแล้ว', 'เปิดดูว่าใครใส่อะไร แล้วรับกับข้าวของคนถัดไป', B('เปิดปิ่นโต', { fn: 'lnOpen', id: ready.id }, 'primary'))}</div>`;
  if (seen && !(h && p.see == null)) return `<div class="lnS pin open">${seen.lay.map((x, i) => `<button class="lnT t${i}" data-m="${svJ({ fn: 'lnLay', i })}">${nghPic(i, 1)}${itemIco(x.it, 60, 60)}</button>`).join('')}</div><div class="lnR">${nghSay('ใครใส่อะไรมาบ้าง', seen.i >= 0 ? `คุณได้${esc(G.items[seen.lay[(seen.i + 1) % seen.lay.length].it]?.name || '')}กลับบ้าน` : '', v.can ? B('เริ่มเถาใหม่', { fn: 'fkPop', k: 'lnPut' }, 'primary') : '')}
    <div class="lnL">${seen.lay.map((x, i) => `<div class="${p.lay === i ? 'on' : ''}">${nghFace(x)}<div><b>${x.me ? 'คุณ' : `<span data-raw>${esc(x.n)}</span>`}</b><small>${esc(G.items[x.it]?.name || '')}</small>${x.x ? `<p${x.k ? '' : ' data-raw'}>${esc(x.x)}</p>` : ''}</div>${x.me ? `<span class="lnH">${x.h ? `<img src="assets/hud/heart.webp?v=d3" alt="">${x.h}` : ''}</span>` : `<div class="fkBt">${B(x.my ? 'ส่งใจแล้ว' : 'ส่งใจ', { t: 'ngb', op: 'p.love', id: seen.id, i }, x.my ? 'flat' : 'primary', !!x.my)}${x.k || !x.x ? '' : B('รายงาน', { t: 'ngb', op: 'p.rep', id: seen.id, i }, 'flat')}</div>`}</div>`).join('')}</div>${h ? `<div class="fkBt">${B('ดูปิ่นโตที่มาถึงฉัน', { fn: 'lnSee' }, 'primary')}</div>` : ''}${nghWay(way)}</div>`;
  if (h) return `<div class="lnS pin"><span class="lnMid">${nghPic(2, 0, 'big')}</span></div><div class="lnR">${nghSay('มีปิ่นโตมาถึงคุณ', `มีคนใส่ไว้แล้ว ${h.n} ชั้น ยังดูไม่ได้จนกว่าจะครบ`, B('ใส่กับข้าว', { fn: 'fkPop', k: 'lnPut', id: h.id }, 'primary'))}<div class="fkBt">${B('ส่งต่อให้คนอื่น', { t: 'ngb', op: 'p.pass', id: h.id }, 'flat')}</div><p class="wkN">อยู่กับคุณอีก <span class="qcd" data-t="${h.till}"></span></p>${nghWay(way)}</div>`;
  return `<div class="lnS pin"><span class="lnMid">${nghPic(0, 0, 'big')}</span></div><div class="lnR">${nghSay('ปิ่นโตส่งต่อ', 'ใส่กับข้าว 1 อย่าง ส่งให้คนในเมืองใส่ต่อคนละชั้น ครบ 4 ชั้นแล้วเปิดพร้อมกัน', v.can ? B('เริ่มเถาใหม่', { fn: 'fkPop', k: 'lnPut' }, 'primary') : '')}${v.can ? '<p class="wkN">ใส่ 1 ได้คืน 1 เป็นกับข้าวของคนถัดไป ไม่รู้ว่าจะได้อะไร</p>' : ''}${nghWay(way)}</div>`;
}
const nghWay = L => L.length ? `<div class="fkHd"><b>กำลังเดินทาง</b></div><div class="lnW">${L.map(x => `<div>${nghPic(1, 0)}<span><b>${x.i ? 'เถาที่คุณช่วยใส่' : 'เถาของคุณ'}</b><small>มีแล้ว ${x.n} จาก ${NGH.v.pin.of} ชั้น</small></span><i class="lnD">${[0, 1, 2, 3].map(i => `<u class="${i < x.n ? 'on' : ''}"></u>`).join('')}</i></div>`).join('')}</div>` : '';
const nghGrid = (L, fn, on) => L.length ? `<div class="lnG">${L.map(id => `<button class="${on === id ? 'on' : ''}" data-m="${svJ({ fn, it: id })}">${itemIco(id, 42, 42)}<b>${esc(G.items[id].name)}</b><small>${me.inv[id]}</small></button>`).join('')}</div>` : '';
FKPOP.lnPut = q => {
  const L = Object.keys(me.inv || {}).filter(id => me.inv[id] > 0 && nghDish(id)).sort((a, b) => G.items[a].base - G.items[b].base), it = L.includes(q.it) ? q.it : '';
  return `<div class="lnQ"><h3>${it ? `จะใส่ ${esc(G.items[it].name)}` : 'ใส่อะไรดี'}</h3>${L.length ? nghGrid(L, 'lnIt', it) : `<p class="wkN">ยังไม่มีกับข้าวหรือขนมในกระเป๋า ทำที่ครัวใหญ่หรือซื้อที่ร้านสะดวกซื้อได้</p><div class="fkBt">${B('พาไปร้านสะดวกซื้อ', { fn: 'guide', key: 'cstore' }, 'primary')}</div>`}
    ${it ? `<textarea id="lnTxt" class="lnX" maxlength="${NGH.v.pin.len}" placeholder="ฝากข้อความถึงคนแปลกหน้า จะไม่เขียนก็ได้"></textarea><div class="fkBt">${B('ใส่ปิ่นโต', { fn: 'lnPut', id: q.id || 0, it }, 'primary')}</div>` : ''}</div>`;
};
// ---- 🦊
function nghTale(v, p) {
  const a = NGH.ans, c = a || v.L.find(x => x.id === p.card) || v.L[0], my = v.me;
  const line = (x, i) => { const pic = !a ? nghPic(3, 2) : nghPic(a.k === i ? 2 : 1, 2), st = a ? a.k === i ? 'lie' : 'tru' : ''; return a ? `<div class="lnC ${st}${a.my === i ? ' my' : ''}">${pic}<p>${nghRaw(a, x)}<small>${a.k === i ? 'เรื่องหลอก' : 'เรื่องจริง'}${a.my === i ? ' · คุณเลือกข้อนี้' : ''}</small></p></div>` : `<button class="lnC" data-m="${svJ({ t: 'ngb', op: 't.guess', id: c.id, k: i })}">${pic}<p>${nghRaw(c, x)}</p></button>`; };
  return `<div class="lnR one">${c ? `<div class="lnWho">${pplFace(c.f, 54)}<div><small>${a ? a.ok ? 'จับได้แล้ว' : 'โดนหลอกเต็มๆ' : 'ข้อไหนคือเรื่องหลอก'}</small><b>${c.id[0] === '@' ? esc(c.n) : `<span data-raw>${esc(c.n)}</span>`}</b></div>${a ? `<div class="fkBt">${B(v.L.length ? 'คนต่อไป' : 'เสร็จแล้ว', { fn: 'lnNext' }, 'primary')}</div>` : c.id[0] === '@' ? '' : `<div class="fkBt">${B('รายงาน', { t: 'ngb', op: 't.tell', id: c.id }, 'flat')}</div>`}</div>
    <div class="lnCs">${c.x.map(line).join('')}</div>${a?.it ? `<div class="lnWin">${itemIco(a.it, 46, 46)}<b>ได้${esc(G.items[a.it].name)} 1 ชิ้น</b></div>` : ''}` : '<p class="wkN big">ทายครบทุกคนแล้ว เดี๋ยวมีคนมาแปะเรื่องใหม่</p>'}
    <p class="wkN">${v.left ? `ทายถูกวันนี้ยังได้ขนมอีก ${v.left} ครั้ง` : 'วันนี้ได้ขนมครบแล้ว ทายต่อเล่นๆ ได้'}${v.all ? ` · ทายถูก ${v.ok} จาก ${v.all}` : ''}</p>
    <div class="fkHd"><b>เรื่องของฉัน</b>${my ? `<small>มีคนทาย ${my.n} คน โดนหลอก ${my.w} คน</small>` : ''}</div>${my ? `<div class="lnMy">${my.x.map((x, i) => `<p>${nghPic(i === my.k ? 2 : 1, 2)}<span data-raw>${esc(x)}</span></p>`).join('')}</div>${my.hid ? '<p class="wkN">มีคนรายงานเรื่องนี้ ตอนนี้คนอื่นไม่เห็นแล้ว เปลี่ยนเรื่องใหม่ได้พรุ่งนี้</p>' : ''}` : '<p class="wkN">เล่าเรื่องตัวเอง 3 ข้อ จริงสอง หลอกหนึ่ง แล้วดูว่าใครจับได้</p>'}
    ${v.can ? `<div class="fkBt">${B(my ? 'เปลี่ยนเรื่องใหม่' : 'เขียนเรื่องของฉัน', { fn: 'fkPop', k: 'lnWr' }, my ? 'flat' : 'primary')}</div>` : '<p class="wkN">พรุ่งนี้เปลี่ยนเรื่องใหม่ได้</p>'}</div>`;
}
const nghRaw = (c, x) => c.id[0] === '@' ? esc(x) : `<span data-raw>${esc(x)}</span>`;
FKPOP.lnWr = q => `<div class="lnQ"><h3>จริงสอง หลอกหนึ่ง</h3>${[0, 1, 2].map(i => `<div class="lnI${q.lie === i ? ' lie' : ''}"><input id="lnL${i}" maxlength="${NGH.v.tale.len}" placeholder="${['เช่น เคยตกน้ำที่ท่าเรือ', 'เช่น มีแมวสามตัว', 'เช่น กินทุเรียนไม่ได้'][i]}"><button data-m="${svJ({ fn: 'lnLie', i })}" aria-pressed="${q.lie === i}">${nghPic(2, 2)}<small>${q.lie === i ? 'ข้อนี้หลอก' : 'หลอก?'}</small></button></div>`).join('')}<p class="wkN">แตะหน้ากากที่ข้อหลอก อย่าใส่เบอร์โทรหรือที่อยู่จริง</p><div class="fkBt">${B('แปะเลย', { fn: 'lnWr' }, 'primary')}</div></div>`;
// ---- 🐔
function nghHen(v, p) {
  const b = v.bk, veg = Object.keys(me.inv || {}).some(id => me.inv[id] > 0 && G.items[id]?.kind === 'crop' && !G.items[id].ranch && !ckKept(id));
  return `<div class="lnR one">${b ? `<div class="lnBk"><img src="assets/items2/r_egg.webp" alt=""><div><b>${b.e + b.g ? `มีไข่ในตะกร้า ${b.e + b.g} ใบ` : 'ไก่ของคุณอิ่มแล้ว'}</b>${b.x.map(([n, k]) => `<p><span data-raw>${esc(n)}</span>: ${v.note[k]}</p>`).join('')}</div><div class="fkBt">${B(b.e + b.g ? 'เก็บไข่' : 'ขอบคุณนะ', { t: 'ngb', op: 'h.basket' }, 'primary')}</div></div>` : ''}
    ${nghSay('ฝากเพื่อนบ้านให้อาหารไก่', v.left ? `เจ้าของไม่อยู่ ช่วยให้อาหารแทนได้วันนี้อีก ${v.left} บ้าน ได้ไข่บ้านละ 1 ฟอง` : 'วันนี้ช่วยครบแล้ว พรุ่งนี้มาใหม่ได้')}
    ${v.L.length ? v.L.map(o => `<div class="lnHn"><div class="lnYd">${[...o.L].map((c, i) => `<span style="left:${10 + (i * 37 + o.nm[i] * 11) % 78}%;bottom:${6 + (i % 3) * 9}%">${hnPic(c)}</span>`).join('')}${o.e ? '<img class="lnEg" src="assets/items2/r_egg.webp" alt="">' : ''}</div><div class="lnHi">${pplFace(o.f, 42)}<div><b>บ้าน <span data-raw>${esc(o.n)}</span></b><small>${o.pal ? 'เพื่อนในสมุดเบอร์ · ' : ''}${o.h >= 24 ? `ไม่อยู่มา ${Math.floor(o.h / 24)} วัน` : `ไม่อยู่มา ${Math.max(1, o.h)} ชม.`}</small></div>
      <div class="fkBt">${B(veg ? 'ให้อาหาร' : `ให้อาหาร ${money(v.pay)}`, { fn: 'fkPop', k: 'lnCare', id: o.id }, 'primary', !v.left)}</div></div></div>`).join('') : `<div class="lnHn"><div class="lnYd">${['w', 'w', 'w'].map((c, i) => `<span style="left:${[16, 44, 70][i]}%;bottom:${[10, 24, 8][i]}%">${hnPic(c)}</span>`).join('')}</div><p class="wkN big">ตอนนี้ไก่ทุกบ้านอิ่มหมดแล้ว แวะมาใหม่ทีหลังนะ</p></div>`}
    <p class="wkN">${veg ? 'ใช้ผักที่ถูกที่สุดในกระเป๋า 1 ชิ้น' : `ไม่มีผักในกระเป๋า ใช้อาหารไก่ ${v.pay} LC`} · เก็บไข่ใส่ตะกร้าไว้ให้เจ้าของ${v.hs ? ` · ช่วยมาแล้ว ${v.hs} ครั้ง` : ''}</p>${me.hen || HNZ.v?.lv ? `<div class="fkBt">${B('ไก่ของฉัน', { fn: 'open', kind: 'hens' }, 'flat')}</div>` : ''}</div>`;
}
FKPOP.lnCare = q => { const o = NGH.v.hen.L.find(x => x.id === q.id); return o ? `<div class="lnQ"><h3>ฝากโน้ตไว้ให้ <span data-raw>${esc(o.n)}</span></h3><div class="lnN">${NGH.v.hen.note.map((t, k) => `<button data-m="${svJ({ fn: 'lnCare', id: q.id, k })}">${t}</button>`).join('')}</div></div>` : ''; };
// ---- 🍲
function nghPot(v, p) {
  const by = nghNear(), eat = v.ph === 'eat', here = (t, m) => by ? B(t, m, 'primary') : B('พาไปที่หม้อ', { fn: 'guide', key: 'nbpot' }, 'primary'), all = v.c.reduce((s, n) => s + n, 0), drop = { fn: 'fkPop', k: 'lnDrop' };
  const st = v.bag ? ['มีชาบูห่อกลับบ้านจากเมื่อคืน', 'คุณใส่ของไว้แต่ไม่ได้มากิน เขาเก็บไว้ให้', B('รับห่อชาบู', { t: 'ngb', op: 's.bag' }, 'primary')]
    : eat ? v.ate ? ['อิ่มแล้ว นั่งคุยกันต่อได้', `วงเลิกใน <span class="qcd" data-t="${v.end}"></span>`, ''] : v.has ? ['ชาบูสุกแล้ว', `กินแล้วเพดานพลังงาน +${v.gain} นาน 30 นาที`, here('ตักกิน', { t: 'ngb', op: 's.eat' })] : ['หม้อเปิดแล้ว', 'ใส่ของ 1 อย่างแล้วกินด้วยกันได้เลย', here('ใส่ของ', drop)]
      : v.ph === 'shut' ? ['ล้างหม้อแล้ว', 'ตีห้าเริ่มใส่ของสำหรับคืนพรุ่งนี้ได้', ''] : v.has ? ['ใส่ของแล้ว', `สองทุ่มครึ่งมากินด้วยกัน อีก <span class="qcd" data-t="${v.at}"></span>`, ''] : ['ใส่ของลงหม้อ 1 อย่าง', `กินพร้อมกันสองทุ่มครึ่ง อีก <span class="qcd" data-t="${v.at}"></span>`, here('ใส่ของ', drop)];
  if (v.ny && !v.bag && !v.ate) {   // 🎆 the second pot of 31 December (server/townpot.js NY)
    const cd = t => `<span class="qcd" data-t="${t}"></span>`; st.splice(0, 3, ...(eat ? v.has ? ['หม้อข้ามปีสุกแล้ว', `กินแล้วเพดานพลังงาน +${v.gain} นาน 30 นาที`, here('ตักกิน', { t: 'ngb', op: 's.eat' })] : ['หม้อข้ามปีเปิดแล้ว', 'ใส่ของ 1 อย่างแล้วกินด้วยกันได้เลย', here('ใส่ของ', drop)]
      : v.ph === 'shut' ? ['ล้างหม้อแล้ว', 'สวัสดีปีใหม่ ตีห้าเริ่มใส่ของรอบใหม่ได้', ''] : v.has ? ['ใส่หม้อข้ามปีแล้ว', `ห้าทุ่มมากินด้วยกัน อีก ${cd(v.at)}`, ''] : ['ใส่หม้อข้ามปี 1 อย่าง', `กินพร้อมกันห้าทุ่ม อีก ${cd(v.at)}`, here('ใส่ของ', drop)]));
  }
  const nyBox = `${v.ny && v.ph !== 'shut' ? `<div class="lnNy"><b>คืนข้ามปี</b><p><time>23:00</time>กินหม้อข้ามปีด้วยกัน</p><p><time>24:00</time>พลุทั้งเมือง</p><p><time>00:01</time>ถ่ายรูปหมู่ ใครยืนใกล้ลานน้ำพุได้อยู่ในรูป</p></div>` : ''}${v.snap ? `<div class="fkBt">${B('ดูรูปหมู่ข้ามปี', { fn: 'nypOpen' })}</div>` : ''}`;
  return `<div class="lnS pot"></div><div class="lnR">${nghSay(...st)}<div class="fkBt">${B('ชวนเพื่อนนอกเกมมากิน', { fn: 'potInv' }, 'flat')}</div>${nyBox}<div class="lnM"><div><b>${v.nm}</b><small>ของในหม้อ ${v.n} อย่าง${eat || v.ph === 'shut' ? ` · กินแล้ว ${v.all} คน` : ''}</small></div><i><u style="width:${Math.min(100, v.nx ? v.n / v.nx[0] * 100 : 100)}%"></u></i><small>${v.nx ? `ครบ ${v.nx[0]} อย่างเป็น${v.nx[1]} พลังงาน +${v.nx[2]}` : `อร่อยสุดแล้ว พลังงาน +${v.gain}`}</small></div>
    <div class="fkHd"><b>คุยกันคืนนี้</b><small>${all ? `ตอบแล้ว ${all} คน` : ''}</small></div><div class="lnA"><p>${v.q}</p>${v.as.map((t, k) => `<button class="${v.my === k ? 'on' : ''}" data-m="${svJ({ t: 'ngb', op: 's.say', k })}"><u style="width:${v.my >= 0 && all ? v.c[k] / all * 100 : 0}%"></u><b>${t}</b>${v.my >= 0 ? `<small>${v.c[k]}</small>` : ''}</button>`).join('')}</div>
    <div class="fkHd"><b>ใครใส่อะไร</b></div>${v.L.length ? `<div class="lnWh">${[...v.L].reverse().map(([n, it]) => `<span>${itemIco(it, 30, 30)}<b data-raw>${esc(tr(n))}</b></span>`).join('')}</div>` : '<p class="wkN">หม้อยังว่าง เป็นคนแรกของวันนี้ได้เลย</p>'}<p class="wkN">ใครใส่ของไว้แต่มาไม่ทัน วันถัดไปมีชาบูห่อให้รับ</p></div>`;
}
FKPOP.lnDrop = () => { const L = Object.keys(me.inv || {}).filter(id => me.inv[id] > 0 && ['crop', 'fish', 'meal'].includes(G.items[id]?.kind)).sort((a, b) => G.items[a].base - G.items[b].base); return `<div class="lnQ"><h3>ใส่อะไรลงหม้อ</h3>${L.length ? nghGrid(L, 'lnDrop') : '<p class="wkN">ยังไม่มีผัก ปลา หรือกับข้าวในกระเป๋า</p>'}</div>`; };
Object.assign(FN, {
  lnTab(m) { panel.tab = m.k; panel.see = panel.lay = null; NGH.ans = null; panel.pop = null; FX.play('click'); refreshPanel(true); if (m.k === 'pot') nghRun(); }, lnSee() { panel.see = null; refreshPanel(true); },
  lnOpen(m) { panel.see = m.id; nghGo({ op: 'p.open', id: m.id }); FX.play('prize'); }, lnLay(m) { panel.lay = m.i; FX.play('pop'); refreshPanel(true); },
  lnIt(m) { const t = $('#lnTxt')?.value; panel.pop = { ...panel.pop, it: m.it }; FX.play('plop'); fkPopDraw(); if (t && $('#lnTxt')) $('#lnTxt').value = t; },
  lnPut(m) { if (nghGo({ op: 'p.put', id: m.id || undefined, it: m.it, x: $('#lnTxt')?.value.trim() || '' }) === false) return; FX.play('chime'); FN.fkPop({}); },
  lnLie(m) { panel.pop = { ...panel.pop, lie: m.i }; FX.play('click'); fkPopDraw(); },
  lnWr() { const x = [0, 1, 2].map(i => $('#lnL' + i)?.value.trim() || ''), v = NGH.v.tale; if (x.some(s => [...s].length < v.min)) return toast(`เขียนให้ครบ 3 ข้อ ข้อละ ${v.min} ตัวขึ้นไป`, '🦊', false); if (panel.pop.lie == null) return toast('แตะหน้ากากที่ข้อหลอกก่อน', '🦊', false); nghGo({ op: 't.write', x, k: panel.pop.lie }); FX.play('chime'); FN.fkPop({}); },
  lnNext() { NGH.ans = null; refreshPanel(true); }, lnCare(m) { nghGo({ op: 'h.care', id: m.id, k: m.k, no: Object.keys(me.inv || {}).filter(ckKept) }); FX.play('puff'); FN.fkPop({}); },
  lnDrop(m) { nghGo({ op: 's.drop', it: m.it }); FN.fkPop({}); },
});
function nghNew(m) { const was = JSON.stringify(NGH.v); NGH.v = m; if (panel?.kind !== 'neigh' || was === JSON.stringify(m)) return; refreshPanel(true); if (panel.pop) fkPopDraw(); if (panel.tab === 'pot') nghRun(); }
function nghAns(m) { NGH.ans = m; FX.play(m.ok ? 'prize' : 'giggle'); if (panel?.kind === 'neigh') refreshPanel(true); }
function nghLite(m) { const was = JSON.stringify(NGH.s); NGH.s = m; if (was !== JSON.stringify(m) && panel?.kind === 'quests') refreshPanel(true); }
function nghPlop(m) { NGH.fx.push({ it: m.it, t: performance.now() }); FX.play('plop'); }
// ---- on "วันนี้": the one thing that waits, else the way in
function nghRow() {
  const s = NGH.s; if (s?.card) return fkRow('💌', 'มีโปสการ์ดถึงคุณ', 'เพื่อนส่งมาตอนคุณไม่อยู่', { fn: 'pcdOpen' }); if (s?.snap) return fkRow('📸', 'รูปหมู่ข้ามปีได้แล้ว', 'เปิดดูว่าใครอยู่ในรูปบ้าง', { fn: 'nypOpen' }); if (!s || nbQuiet()) return ''; const go = (tab, p, t, d) => fkRow(p, t, d, { fn: 'open', kind: 'neigh', set: { tab } }), pot = `<img class="tdG" src="assets/bld/nbpot_${s.ph === 'eat' ? 3 : 1}.webp?v=${AV}-pot3" alt="">`;
  if (s.ny && s.ph !== 'shut' && !(s.ph === 'eat' && s.ate)) return go('pot', pot, s.ph === 'eat' ? 'หม้อข้ามปีเปิดอยู่' : 'หม้อข้ามปี ห้าทุ่มคืนนี้', 'เที่ยงคืนดูพลุ แล้วถ่ายรูปหมู่ที่ลานน้ำพุ'); if (s.eve && !s.ny && s.has && s.ph === 'drop') return go('pot', pot, 'คืนนี้คืนข้ามปี', 'สามทุ่มมีหม้อข้ามปีอีกใบ เที่ยงคืนถ่ายรูปหมู่');
  if (s.open) return go('pin', nghPic(1, 0, 'row'), 'ปิ่นโตครบ 4 ชั้นแล้ว', 'เปิดดูว่าใครใส่อะไร'); if (s.ph === 'eat' && !s.ate) return go('pot', pot, 'วงชาบูสองทุ่มครึ่งเปิดอยู่', 'ที่ลานน้ำพุ ถึงสามทุ่ม');
  if (s.bk) return go('hen', '<img class="tdG" src="assets/items2/r_egg.webp" alt="">', 'มีคนมาให้อาหารไก่แทนคุณ', 'ไข่อยู่ในตะกร้า'); if (s.hold) return go('pin', nghPic(2, 0, 'row'), 'มีปิ่นโตมาถึงคุณ', 'ใส่กับข้าว 1 อย่างแล้วส่งต่อ'); if (s.bag) return go('pot', pot, 'มีชาบูห่อกลับบ้านรออยู่', 'จากวงเมื่อคืน');
  return go(s.has || s.ph !== 'drop' ? 'pin' : 'pot', s.has || s.ph !== 'drop' ? nghPic(0, 0, 'row') : pot, 'ลานเพื่อนบ้าน', s.has ? 'ใส่ของในหม้อแล้ว สองทุ่มครึ่งมากินด้วยกัน' : 'ปิ่นโต ทายเรื่อง ไก่เพื่อนบ้าน วงชาบูสองทุ่มครึ่ง');
}
// ---- the pot scene: 768 x 576, kept alive over every redraw of the window
function nghRun() {
  if (NGH.raf) return; NGH.last = 0;
  const f = t => {
    const box = panel?.kind === 'neigh' && panel.tab === 'pot' && document.querySelector('#panel .lnS.pot'); if (!box) { NGH.raf = 0; NGH.lay = null; return; }
    if (!NGH.cv) { NGH.cv = Object.assign(document.createElement('canvas'), { width: 768, height: 576 }); NGH.g = NGH.cv.getContext('2d'); } if (NGH.cv.parentNode !== box) { box.appendChild(NGH.cv); NGH.last = 0; }
    if (t - NGH.last > 40) { NGH.last = t; nghDraw(t); } NGH.raf = requestAnimationFrame(f);
  }; NGH.raf = requestAnimationFrame(f);
}
// who sits on the bench: drawn once on a picture of its own (the clothes load late: again until they are there)
function nghBench(v, bg) {
  const sig = JSON.stringify(v.sit) + v.ph; if (NGH.lay && NGH.sig === sig && NGH.full) return NGH.lay; if (NGH.lay && NGH.sig === sig && performance.now() - NGH.try < 400) return NGH.lay; NGH.try = performance.now(); NGH.sig = sig;
  const c = NGH.lay ||= Object.assign(document.createElement('canvas'), { width: 768, height: 576 }), g = c.getContext('2d'), L = v.ph === 'eat' ? v.sit : [], sh = p => OUTFIT_SHEET[G.outfitDefs?.[p.of]?.base || p.of]; g.clearRect(0, 0, 768, 576); g.drawImage(bg, 0, 0, 768, 576); NGH.full = chImg && CH_ATLAS && L.every(q => !sh(q.f) || chStill(() => svChar(sh(q.f), q.f.g))); if (!NGH.full) return c;
  L.forEach((q, i) => { const x = 384 + (i - (L.length - 1) / 2) * Math.min(104, 560 / L.length); g.fillStyle = 'rgba(40,20,5,.28)'; g.beginPath(); g.ellipse(x, 304, 38, 9, 0, 0, 7); g.fill(); chStill(() => drawCharTo(g, { g: q.f.g, lk: q.f.lk, of: q.f.of }, x, 340, 152 / CH_REF, 'front', 0, false, true)); });
  g.font = '600 19px Kanit,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; L.forEach((q, i) => { const x = 384 + (i - (L.length - 1) / 2) * Math.min(104, 560 / L.length), n = q.k ? tr(q.n) : q.n; g.lineWidth = 4; g.strokeStyle = 'rgba(30,16,6,.85)'; g.strokeText(n, x, 180 - i % 2 * 24); g.fillStyle = '#fff3d6'; g.fillText(n, x, 180 - i % 2 * 24); }); return c;
}
function nghDraw(t) {
  const g = NGH.g, v = NGH.v?.pot, bg = nghImg('pot_bg'); if (!v || !nghOk(bg)) return; g.drawImage(nghBench(v, bg), 0, 0);
  const cx = 385, cy = 414, hot = v.ph !== 'shut', L = v.ph === 'shut' ? [] : v.L.slice(-14), pic = (it, x, y, s) => { const i = NGH.im['i_' + it] ||= Object.assign(new Image(), { src: `assets/items2/${it}.webp` }); if (nghOk(i)) g.drawImage(i, x - s / 2, y - s / 2, s, s); };
  if (hot) { g.save(); g.beginPath(); g.ellipse(cx, cy, 134, 42, 0, 0, 7); g.clip(); for (let i = 0; i < 9; i++) { const k = (t / 1100 + i * .37) % 1, x = cx + Math.sin(i * 5.3) * 112, y = cy + Math.cos(i * 3.1) * 28; g.strokeStyle = `rgba(255,240,190,${.7 * (1 - k)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 3 + k * 10, 2 + k * 5, 0, 0, 7); g.stroke(); } g.restore(); }
  L.map(([, it], i) => { const a = i * 2.4, r = .25 + .68 * Math.sqrt((i + .5) / 14); return [it, cx + Math.cos(a) * 118 * r + Math.sin(t / 900 + i) * 2, cy - 8 + Math.sin(a) * 34 * r + Math.sin(t / 420 + i * 1.7) * 2]; }).sort((a, b) => a[2] - b[2]).forEach(([it, x, y]) => pic(it, x, y, 44));
  NGH.fx = NGH.fx.filter(f => t - f.t < 900); for (const f of NGH.fx) { const k = Math.min(1, (t - f.t) / 620); if (k < 1) pic(f.it, cx, 150 + (cy - 150) * k * k, 60); else { g.strokeStyle = `rgba(255,246,214,${1 - (t - f.t - 620) / 280})`; g.lineWidth = 4; g.beginPath(); g.ellipse(cx, cy, 30 + (t - f.t - 620) / 3, 10 + (t - f.t - 620) / 9, 0, 0, 7); g.stroke(); } }
  if (hot) for (let i = 0; i < 5; i++) { const k = (t / 3200 + i / 5) % 1, x = cx - 80 + i * 40 + Math.sin(t / 800 + i * 2) * 10, y = cy - 30 - k * 120, r = 14 + k * 20; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,248,232,${.26 * Math.sin(k * Math.PI)})`); q.addColorStop(1, 'rgba(255,248,232,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
}
// ---- the pot in the square: the lid by day, cooking from six in the evening, ready at half past eight; the townsfolk who brought something stand round it while it is open
const nghState = s => { const h = new Date(Date.now() + clockOff + 7 * 36e5).getUTCHours(); return s?.ph === 'eat' ? 3 : s?.ph === 'drop' && h >= 18 ? 2 : 1; }, NGH_AT = [[-2.3, .1], [2.4, .15], [-1.9, 1.5], [2, 1.6], [-3.1, -.9], [3.2, -.8]];
function nghEnts(ents, vis) {
  const s = STN('nbpot'); if (!s || !vis(s.x, s.y, 6)) return; const y = s.y - .1, k = 'nbpot_' + nghState(NGH.s);
  ents.push([y, 41, { draw(X, Y) { const im = nghImg(k); if (!nghOk(im)) return; const w = TS * 2.75, h = w * im.naturalHeight / im.naturalWidth, b = Math.round(y * TS + Y); softShadow(s.x * TS + X, b - TS * .16, w * .46, TS * .2, .3); picDraw(im, Math.round(s.x * TS + X - w / 2), b - Math.round(h), Math.round(w), Math.round(h)); } }]);
  if (NGH.s?.ph !== 'eat') { NGH.fig = null; return; } const F = NGH.fig ||= {};
  (NGH.s.sit || []).forEach((q, i) => { const [dx, dy] = NGH_AT[i % 6], x = s.x + dx, gy = s.y + dy, p = F[q.k] ||= { id: 'ngh:' + q.k, npc: 1, dz: [], ox: 0, oy: 0, bubble: '', bt: 0 }; Object.assign(p, { name: q.n, g: q.f.g, lk: q.f.lk, of: q.f.of, rx: x, ry: gy, x, y: gy, f: dy > 1 ? 2 : dx < 0 ? 0 : 4 }); ents.push([gy + .3, 4, p]); });
}
