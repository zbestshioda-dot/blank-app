'use strict';
/* 🧰 LifeWork (30 Dec, user ask: like Fastwork): the phone app where players hire each other: the board, people for hire, my jobs, and a room of two to haggle and talk in.
   Rules, money and words = the server (server/lifework.js, town_lifework.js). (part of game.js at its `//#part lifework.js` line) Look = public/css/lifework.css, test tools/lifework.test.js */
const LW = { v: null, d: null, n: 0 };   // v = the board + my jobs, d = the open room, n = rooms with something new
const LW_K = { water: ['รดน้ำสวน', 'ช่อง', 'farmtool/can_left.png'], fish: ['ตกปลา', 'ตัว', 'nlt/act/rod_bite.webp'], any: ['งานอื่นๆ', '', 'nlt/act/tools.webp'] };
const LW_R = ['', 'ปลาอะไรก็ได้', 'ปลาไม่ธรรมดาขึ้นไป', 'ปลาหายาก', 'ปลามหากาพย์'], LW_SAY = ['สวัสดี', 'ลดได้ไหม', 'ว่างตอนนี้เลย', 'รอแป๊บนะ', 'ขอบคุณนะ'], LW_ANY = ['พาเที่ยวรอบเมือง', 'ถ่ายรูปให้หน่อย', 'ช่วยหาของ', 'ลงถ้ำเป็นเพื่อน', 'ช่วยแต่งบ้าน'];
const lwPic = k => `<span class="lwI"><img src="assets/${LW_K[k][2]}" alt="" draggable="false"></span>`;
const lwWhat = d => d.k === 'any' ? `<span data-raw>${esc(d.x)}</span>` : `${LW_K[d.k][0]} ${d.q} ${LW_K[d.k][1]}`;
const lwStar = o => o.r ? `⭐ ${o.r} · ทำแล้ว ${o.j} งาน` : o.j ? `ทำแล้ว ${o.j} งาน` : 'ยังไม่เคยรับงาน', lwPay = o => o.h || o.c ? `จ้างสำเร็จ ${o.h} · ยกเลิก ${o.c}` : 'ยังไม่เคยจ้าง';
const lwOpen = () => panel?.kind === 'lifework' && panel.room ? panel.room : '', lwGet = m => send({ t: 'lw', ...m });
const lwFace = o => pplFace(o.f, o.n, o.on ? 'on' : 'off');
// ---- what the server says
function lwNew(m) {
  if (m.t === 'lwn') { LW.n = m.n; return; }
  if (m.t === 'lw') { LW.v = m; LW.n = m.d.filter(d => d.un).length; if (panel?.kind === 'lifework' && !panel.room) refreshPanel(); return; }
  const d = m.d, was = LW.d; if (m.go && panel?.kind === 'lifework') { LW.d = d; panel.room = d.id; panel.pop = null; return refreshPanel(true); }
  if (lwOpen() === d.id) {
    LW.d = d; if (!m.by) { lwGet({ op: 'read', id: d.id }); FX.play('pop'); } lwLive(was); return;
  }
  if (m.by) return; LW.n = Math.max(1, LW.n); FX.play('pop'); toast(`LifeWork · ${d.o.n}: ${d.l}`, '🧰'); if (panel?.kind === 'lifework') lwGet({ op: 'list' });
}
// only the lines and the card are drawn again, so the keyboard stays up while you type
function lwLive(was) {
  const b = $('#chatMsgs'), c = $('#lwD'), d = LW.d; if (!b || !c || was?.st === 'end' !== (d.st === 'end')) return refreshPanel(true); const end = b.scrollHeight - b.scrollTop - b.clientHeight < 90;
  b.innerHTML = lwLines(d); c.innerHTML = lwDeal(d); bindPanel(b); bindPanel(c); if (end) b.scrollTop = b.scrollHeight;
}
// ---- the room
const lwLines = d => { let who = ''; return d.m.map(([w, x]) => { if (w === 's') { who = ''; return `<div class="crS">${esc(x)}</div>`; } const mine = w === d.w, f = w !== who; who = w;
  return `<div class="crL${mine ? ' me' : ''}${f ? ' f' : ''}">${mine ? '' : f ? `<span class="crF">${lwFace(d.o)}</span>` : '<i></i>'}<div><p data-raw>${esc(x)}</p></div></div>`; }).join(''); };
const lwFish = r => Object.entries(me.inv || {}).reduce((s, [k, n]) => { const i = G.items[k], v = i?.rar || 1; return s + (i?.kind === 'fish' && !i.nosell && v >= r && v <= Math.max(3, r) ? n : 0); }, 0);
function lwDeal(d) {
  const b = d.w === 'b', m = (op, x) => ({ t: 'lw', op, id: d.id, ...x }), my = d.ok[b ? 0 : 1], his = d.ok[b ? 1 : 0], end = B(b ? 'ยกเลิกจ้าง' : 'เลิกทำ', { fn: 'fkPop', k: 'lwEnd' }, 'flat'); let s = '', bt = '';
  if (d.st === 'talk') { s = my ? 'คุณตกลงแล้ว รออีกฝ่ายกดตกลง' : his ? 'อีกฝ่ายตกลงราคานี้แล้ว รอคุณ' : 'ต่อราคาได้ ตกลงทั้งสองฝ่ายแล้วเริ่มงาน'; bt = (my ? '' : B('ตกลงราคานี้', m('ok', { lc: d.lc, q: d.q }), 'primary')) + B('เสนอราคาใหม่', { fn: 'fkPop', k: 'lwBid' }) + B('ปิดห้อง', m('end'), 'flat'); }
  else if (d.st === 'work') {
    s = b ? d.k === 'any' ? 'กำลังทำงานให้คุณ' : `ทำแล้ว ${d.got}/${d.q} ${LW_K[d.k][1]} ครบแล้วจ่ายเอง` : d.k === 'any' ? 'ทำเสร็จแล้วกดแจ้ง ผู้จ้างตรวจแล้วจ่าย' : d.k === 'fish' ? `ส่งแล้ว ${d.got}/${d.q} ตัว · ในกระเป๋ามี ${lwFish(d.r)} ตัวที่ส่งได้` : d.o.on ? `รดแล้ว ${d.got}/${d.q} ช่อง · ไปรดที่สวนของเขา` : `รดแล้ว ${d.got}/${d.q} ช่อง · เขาไม่อยู่ รดจากตรงนี้ได้เลย`;
    bt = b ? B('งานเสร็จแล้ว จ่ายเลย', { fn: 'fkPop', k: 'lwPay' }) + end : (d.k === 'water' ? (d.o.on ? B('ไปที่สวน', { fn: 'lwGo', id: d.id }, 'primary') : '') + B('รดน้ำ', m('do'), d.o.on ? '' : 'primary') : B(d.k === 'fish' ? 'ส่งปลา' : 'ทำเสร็จแล้ว', m('do'), 'primary')) + end;
  } else if (d.st === 'sent') { s = `${b ? 'เขาแจ้งว่าเสร็จแล้ว ไม่กดอะไรจะจ่ายเองในอีก' : d.sv ? 'รอผู้จ้างตรวจ ถ้าเขาไม่กดจะได้เงินเองในอีก' : 'รอผู้จ้างเข้าเมืองมาตรวจ ถ้าไม่มา เงินจะคืนเขาในอีก'} <b class="qcd" data-t="${d.end}"></b>`; bt = b ? B('จ่ายเงิน', m('pay'), 'primary') + B('ยังไม่เสร็จ', m('redo')) : end; }
  else if (d.st === 'done') { s = b ? d.sr ? `คุณให้ ${d.sr} ดาว` : 'งานเสร็จแล้ว ให้ดาวเขาหน่อยไหม' : d.sr ? `ได้ค่าจ้างแล้ว เขาให้ ${d.sr} ดาว` : 'งานเสร็จแล้ว ได้ค่าจ้างแล้ว'; if (b && !d.sr) bt = `<div class="lwSt">${[1, 2, 3, 4, 5].map(n => `<button data-m="${svJ(m('star', { n }))}" aria-label="${n} ดาว">⭐<small>${n}</small></button>`).join('')}</div>`; }
  else s = d.pd ? `เลิกงานแล้ว จ่ายตามที่ทำไป ${money(d.pd)}` : 'ห้องนี้ปิดแล้ว';
  const bar = d.k !== 'any' && d.st === 'work' ? `<div class="fkBar"><s style="width:${Math.round(d.got / d.q * 100)}%"></s></div>` : '';
  return `<div class="lwC">${lwPic(d.k)}<span><b>${lwWhat(d)}</b>${d.k === 'fish' ? `<small>${LW_R[d.r]}</small>` : ''}${d.k !== 'any' && d.x ? `<small data-raw>${esc(d.x)}</small>` : ''}</span><em>${fkCoin(d.lc)}${d.st === 'work' || d.st === 'sent' ? '<small>เงินล็อกไว้แล้ว</small>' : ''}</em></div>${bar}<p>${s}</p>${bt ? `<div class="fkBt">${bt}</div>` : ''}`;
}
function lwRoom() {
  const d = LW.d; if (d?.id !== panel.room) return '<div class="fk lw"><p class="lwNo">กำลังโหลด...</p></div>'; const b = d.w === 'b';
  return `<div class="fk fkCh lw lwR">${fkTop('กลับ', { fn: 'lwBack' }, `<span data-raw>${esc(d.o.n)}</span>`)}<div class="lwW"><span>${b ? 'คุณเป็นผู้จ้าง' : 'คุณเป็นคนทำ'}</span><small>${b ? lwStar(d.o) : lwPay(d.o)}</small></div><div id="lwD">${lwDeal(d)}</div><div id="chatMsgs">${lwLines(d)}</div>
    ${d.st === 'end' ? '' : `<div class="crQ">${LW_SAY.map(t => `<button data-m="${svJ({ fn: 'lwSay', v: t })}">${t}</button>`).join('')}</div><form id="lwForm"><input id="chatIn" maxlength="120" placeholder="พิมพ์คุยกับเขา" autocomplete="off" enterkeyhint="send"><button type="submit" aria-label="ส่ง"></button></form>`}</div>`;
}
// ---- the board
const lwCard = p => `<div class="lwP${p.me ? ' my' : ''}"><div class="lwC">${lwPic(p.k)}<span><b>${lwWhat(p)}</b>${p.k === 'fish' ? `<small>${LW_R[p.r]}</small>` : ''}${p.k !== 'any' && p.x ? `<small data-raw>${esc(p.x)}</small>` : ''}</span><em>${fkCoin(p.lc)}</em></div>
  <div class="lwO">${lwFace(p.o)}<span><b data-raw>${esc(p.o.n)}</b><small>${p.s === 'hire' ? lwPay(p.o) : lwStar(p.o)}</small></span><div class="fkBt">${p.me ? B('ลบประกาศ', { t: 'lw', op: 'unpost', id: p.id }) : B(p.s === 'hire' ? 'รับงาน' : 'จ้างเลย', { t: 'lw', op: 'ask', id: p.id }, 'primary')}</div></div></div>`;
const LW_ST = { talk: 'คุยราคาอยู่', work: 'กำลังทำ', sent: 'รอตรวจงาน', done: 'เสร็จแล้ว', end: 'ปิดแล้ว' };
const lwRow = d => `<button class="lwJ st-${d.st}" data-m="${svJ({ fn: 'lwRoom', id: d.id })}">${lwFace(d.o)}<span><b data-raw>${esc(d.o.n)}</b><small>${d.w === 'b' ? 'คุณจ้าง' : 'คุณทำ'} · ${lwWhat(d)}</small><i>${LW_ST[d.st]}${d.k !== 'any' && d.st === 'work' ? ` ${d.got}/${d.q}` : ''}</i></span>${fkCoin(d.lc)}${d.un ? '<u></u>' : ''}</button>`;
function lwPanel(p) {
  if (!lwPanel.t || performance.now() - lwPanel.t > 15e3) { lwPanel.t = performance.now(); setTimeout(() => lwGet({ op: 'list' }), 0); }
  if (p.room) return lwRoom(); const v = LW.v, tab = p.tab || 'hire', bar = fkTabBar([['hire', '', 'หางาน', { fn: 'lwTab', tab: 'hire' }], ['offer', '', 'คนรับจ้าง', { fn: 'lwTab', tab: 'offer' }], ['mine', '', 'งานของฉัน', { fn: 'lwTab', tab: 'mine' }, v?.d.some(d => d.un)]], tab);
  if (!v) return `<h2>LifeWork</h2><div class="fk lw">${bar}<p class="lwNo">กำลังโหลด...</p></div>`;
  if (tab === 'mine') { const my = v.p.filter(x => x.me);
    return `<h2>LifeWork</h2><div class="fk lw">${bar}${v.d.length ? `<div class="fkHd"><b>งานที่คุยอยู่</b></div><div class="lwL">${v.d.map(lwRow).join('')}</div>` : ''}${my.length ? `<div class="fkHd"><b>ประกาศของฉัน</b><em>${my.length}/${v.max}</em></div><div class="lwL">${my.map(lwCard).join('')}</div>` : ''}${v.d.length || my.length ? '' : `<div class="lwH">${pplPic({ bg: 2, h: .84, d: .04, L: [{ f: pplMe(), n: me.name }] })}<div><b>ยังไม่มีงาน</b><small>รับงานจากกระดาน หรือลงประกาศจ้างคนได้เลย</small></div></div><div class="fkBt lwB">${B('ดูงานที่เปิดรับ', { fn: 'lwTab', tab: 'hire' }, 'primary')}${B('จ้างคนมาช่วย', { fn: 'lwTab', tab: 'offer' })}</div>`}</div>`; }
  const L = v.p.filter(x => x.s === tab), seen = new Set(), F = L.filter(x => !x.me && x.o.f && !seen.has(x.o.n) && seen.add(x.o.n)).slice(0, 3).map(x => ({ f: x.o.f, n: x.o.n })), h = tab === 'hire';
  return `<h2>LifeWork</h2><div class="fk lw">${bar}<div class="lwH">${pplPic({ bg: h ? 0 : 1, h: .84, d: .04, L: [{ f: pplMe(), n: me.name }, ...F] })}<div><b>${h ? 'รับงาน ได้เงินจากผู้เล่นจริง' : 'จ้างคนมาช่วย เลือกได้เลย'}</b><small>เงินล็อกไว้กับ LifeWork งานเสร็จถึงจ่าย</small></div></div>
    <div class="fkBt lwB">${B(h ? 'ลงประกาศหาคนทำงาน' : 'ลงประกาศรับจ้าง', { fn: 'lwForm', s: tab }, 'primary')}</div><div class="lwL">${L.map(lwCard).join('') || `<p class="lwNo"><b>${h ? 'ยังไม่มีใครหาคน' : 'ยังไม่มีคนรับจ้าง'}</b>ลงประกาศคนแรกเลยไหม</p>`}</div></div>`;
}
// ---- the small windows
const lwIn = (id, label, v, max, unit) => `<label class="lwF"><span>${label}</span><input id="${id}" type="number" inputmode="numeric" min="1" max="${max}" value="${v}"><em>${unit}</em></label>`;
const lwKs = (L, key, on) => `<div class="fkChips">${L.map(([k, n]) => `<button class="${k === on ? 'on' : ''}" data-m="${svJ({ fn: 'fkPopSet', set: { [key]: k } })}">${n}</button>`).join('')}</div>`;
FKPOP.lwNew = q => `<div class="lwQ"><h3>${q.s === 'hire' ? 'หาคนทำงาน' : 'รับจ้าง'}</h3><div class="lwK">${Object.keys(LW_K).map(k => `<button class="${k === q.w ? 'on' : ''}" data-m="${svJ({ fn: 'fkPopSet', set: { w: k } })}">${lwPic(k)}<b>${LW_K[k][0]}</b></button>`).join('')}</div>
  ${q.w === 'fish' ? lwKs([1, 2, 3, 4].map(r => [r, LW_R[r]]), 'r', q.r) : q.w === 'any' ? `<div class="fkChips">${LW_ANY.map(t => `<button data-m="${svJ({ fn: 'lwWord', v: t })}">${t}</button>`).join('')}</div>` : ''}
  <div class="lwN">${q.w === 'any' ? '' : lwIn('lwQn', 'จำนวน', 10, q.w === 'water' ? 100 : 50, LW_K[q.w][1])}${lwIn('lwLc', 'ราคา', 500, 5e6, 'LC')}</div><input id="lwX" class="lwX" maxlength="90" autocomplete="off" placeholder="${q.w === 'any' ? 'งานอะไร บอกสั้นๆ' : 'อยากบอกอะไรเพิ่มไหม'}">
  <p>${q.w === 'any' ? 'งานนี้ผู้จ้างเป็นคนกดว่าเสร็จ' : q.w === 'water' ? 'เกมนับช่องที่รดให้เอง ครบแล้วจ่ายเอง' : 'คนทำตกปลาแล้วกดส่ง ปลาเข้ากระเป๋าผู้จ้างเลย'} · ต่อราคากันในแชทได้</p><div class="fkBt">${B('ลงประกาศ', { fn: 'lwPost' }, 'primary')}</div></div>`;
FKPOP.lwBid = () => { const d = LW.d; return `<div class="lwQ"><h3>เสนอราคาใหม่</h3><div class="lwN">${d.k === 'any' ? '' : lwIn('lwQn', 'จำนวน', d.q, 100, LW_K[d.k][1])}${lwIn('lwLc', 'ราคา', d.lc, 5e6, 'LC')}</div><div class="fkBt">${B('ส่งราคา', { fn: 'lwBid' }, 'primary')}</div></div>`; };
FKPOP.lwEnd = () => { const d = LW.d, n = d.k === 'any' ? 0 : Math.floor(d.lc * d.got / d.q); return `<div class="lwQ"><h3>เลิกงานนี้?</h3><p>${n ? `จ่ายคนทำตามที่ทำไป ${money(n)} ที่เหลือคืนผู้จ้าง` : 'เงินทั้งหมดคืนผู้จ้าง'}</p><div class="fkBt">${B('เลิกงาน', { fn: 'lwDo', op: 'end' }, 'warn')}${B('ทำต่อ', { fn: 'fkPop' })}</div></div>`; };
FKPOP.lwPay = () => `<div class="lwQ"><h3>จ่ายเต็มจำนวน?</h3><p>คนทำจะได้ ${money(LW.d.lc)} ทันที</p><div class="fkBt">${B('จ่ายเลย', { fn: 'lwDo', op: 'pay' }, 'primary')}${B('ยังก่อน', { fn: 'fkPop' })}</div></div>`;
function lwBind(root) { const f = root.querySelector('#lwForm'); if (f) f.onsubmit = e => { e.preventDefault(); const i = $('#chatIn'), x = i.value.trim(); if (x && lwGet({ op: 'say', id: panel.room, x }) !== false) i.value = ''; }; }   // (called by bindPanel)
Object.assign(FN, {
  lwTab(m) { panel.tab = m.tab; panel.room = ''; lwGet({ op: 'list' }); refreshPanel(true); },
  lwRoom(m) { panel.tab = 'mine'; lwGet({ op: 'room', id: m.id }); }, lwBack() { panel.room = ''; panel.tab = 'mine'; LW.d = null; lwGet({ op: 'list' }); refreshPanel(true); },
  lwForm(m) { FN.fkPop({ k: 'lwNew', s: m.s, w: 'water', r: 1 }); }, lwWord(m) { const i = $('#lwX'); if (i) i.value = tr(m.v); }, lwSay(m) { const i = $('#chatIn'); if (i) i.value = tr(m.v); },
  lwPost() { const q = panel.pop; if (lwGet({ op: 'post', s: q.s, k: q.w, q: +$('#lwQn')?.value || 1, r: q.r, lc: +$('#lwLc').value, x: $('#lwX').value.trim() }) === false) return; FN.fkPop({}); },
  lwBid() { if (lwGet({ op: 'bid', id: panel.room, q: +$('#lwQn')?.value || 1, lc: +$('#lwLc').value }) === false) return; FN.fkPop({}); }, lwDo(m) { lwGet({ op: m.op, id: panel.room }); FN.fkPop({}); },
  // to the garden: the watering waits there on one button, no need to open the phone again
  lwGo(m) { const n = LW.d?.o.n || ''; lwGet({ op: 'go', id: m.id }); closePanel(); popup(`<b>งานรดน้ำของ <span data-raw>${esc(n)}</span></b><br>ถึงสวนแล้วกดรดได้เลย`, [['รดน้ำ', 'primary', () => lwGet({ op: 'do', id: m.id })], ['ไว้ก่อน', '', () => { }]], 60000); },
});
matchMedia('(orientation: landscape)').addEventListener?.('change', () => { if (panel?.kind === 'lifework' && !/INPUT/.test(document.activeElement?.tagName)) setTimeout(() => refreshPanel(true), 200); });   // the phone was turned: the picture is drawn again in its new size
