'use strict';
/* 🔍 the detective's shift: one suspect at a time, three rounds each. The table shows what is known; one of the sentences does not agree with it: put the right piece on the right sentence.
   (part of game.js: `//#part shiftdetective.js`; frame = shift.js; which sentence is the lie = server/shift.js) */
const DT_E = {   // a piece of evidence: its name, what it shows (three kinds), what an honest person says about each kind
  ebus: ['ตั๋วรถเมล์', ['เที่ยว 18:00', 'เที่ยว 20:00', 'เที่ยว 22:00'], ['นั่งรถเมล์กลับตอนหกโมงเย็น', 'นั่งรถเมล์กลับตอนสองทุ่ม', 'นั่งรถเมล์กลับตอนสี่ทุ่ม']],
  eshoe: ['รองเท้า', ['ติดเมล็ดข้าว', 'ติดใบสน', 'ติดเปลือกหอย'], ['เดินเล่นที่ทุ่งนามา', 'เดินเข้าไปในป่ามา', 'เดินเล่นริมทะเลมา']],
  eumb: ['ร่ม', ['ชื่อ มาลี', 'ชื่อ ก้อง', 'ชื่อ ป้าแดง'], ['ร่มนี้ยืมมาจากมาลี', 'ร่มนี้ยืมมาจากก้อง', 'ร่มนี้ยืมมาจากป้าแดง']],
  erec: ['ใบเสร็จ', ['ซื้อเชือก', 'ซื้อไฟฉาย', 'ซื้อขนมปัง'], ['แวะซื้อเชือกไปผูกของ', 'แวะซื้อไฟฉายไว้ส่องทาง', 'หิว เลยแวะซื้อขนมปัง']],
  ekey: ['กุญแจ', ['ป้าย โกดัง', 'ป้าย โรงเรียน', 'ป้าย ร้านกาแฟ'], ['มีกุญแจโกดังอยู่พวงเดียว', 'มีกุญแจโรงเรียนอยู่พวงเดียว', 'มีกุญแจร้านกาแฟอยู่พวงเดียว']],
  ewatch: ['นาฬิกา', ['สลัก จากปู่', 'สลัก จากพ่อ', 'สลัก จากเพื่อน'], ['นาฬิกานี้ปู่ให้มา', 'นาฬิกานี้พ่อให้มา', 'นาฬิกานี้เพื่อนให้มา']],
  eglove: ['ถุงมือ', ['กลิ่นน้ำมันรถ', 'กลิ่นปลา', 'กลิ่นดอกไม้'], ['ใส่ถุงมือซ่อมรถทั้งวัน', 'ใส่ถุงมือขนปลาทั้งวัน', 'ใส่ถุงมือจัดดอกไม้ทั้งวัน']],
  ephone: ['มือถือ', ['โทรออก 19:00', 'โทรออก 21:00', 'โทรออก 23:00'], ['โทรหาแม่ตอนหนึ่งทุ่ม', 'โทรหาแม่ตอนสามทุ่ม', 'โทรหาแม่ตอนห้าทุ่ม']],
  ecup: ['แก้ว', ['คราบกาแฟ', 'คราบชาเขียว', 'คราบโกโก้'], ['นั่งดื่มกาแฟอยู่คนเดียว', 'นั่งดื่มชาเขียวอยู่คนเดียว', 'นั่งดื่มโกโก้อยู่คนเดียว']],
  ephoto: ['รูปถ่าย', ['ถ่ายที่วัด', 'ถ่ายที่ตลาด', 'ถ่ายที่ชายหาด'], ['วันนั้นไปไหว้พระมา', 'วันนั้นไปซื้อผักที่ตลาด', 'วันนั้นไปเล่นน้ำทะเลมา']],
  epill: ['ขวดยา', ['ยาแก้ไอ', 'ยานอนหลับ', 'ยาแก้ปวดหัว'], ['กินยาเพราะไอไม่หยุด', 'กินยาเพราะนอนไม่หลับ', 'กินยาเพราะปวดหัว']],
  emovie: ['ตั๋วหนัง', ['หนังผี', 'หนังตลก', 'หนังรัก'], ['ดูหนังแล้วกลัวจนปิดตา', 'ดูหนังแล้วหัวเราะทั้งเรื่อง', 'ดูหนังรักแล้วน้ำตาซึม']],
};
const DT_C = ['จักรยานหาย', 'ขนมหายจากร้าน', 'ใครแอบเปิดโกดัง', 'แมวหายตัวไป', 'กระปุกออมสินแตก', 'แหวนหายในงานเลี้ยง', 'ใครพ่นสีบนกำแพง', 'พระเครื่องหาย'];
SFTK.detective = {
  name: 'ห้องสอบปากคำ', unit: 'จับโกหกได้', say: 'เทียบคำพูดกับหลักฐาน จับคนโกหก', own: 1, slots: [200], h: 190, y1: 212, em: [23, 29], walk: .7,
  how: [['ephone', 'ดูหลักฐานบนโต๊ะ แล้วอ่านคำพูด'], ['ebus', 'มีคำพูดเดียวที่ไม่ตรงกับหลักฐาน'], ['bell', 'แตะหลักฐาน แล้วแตะคำพูดที่โกหก']],
  up: [['ecup', 'กาแฟสักแก้ว', 'ผู้ต้องสงสัยรอได้นานขึ้น 25%'], ['ephoto', 'แฟ้มคัดหลักฐาน', 'เก็บหลักฐานที่ไม่เกี่ยวออกหนึ่งชิ้น'], ['lens', 'ผู้ช่วยนักสืบ', 'ขีดคำพูดที่จริงออกให้หนึ่งข้อ']],
  desk(g) {
    g.cs = 0; g.rd = 0; g.at = 0; g.k0 = Math.random() * DT_C.length | 0; g.dk.innerHTML = '<div class="dtH"></div><div class="dtS"></div><div class="dtE"></div>';
    g.dk.onpointerdown = e => { const s = e.target.closest('[data-st]'), v = e.target.closest('[data-ev]'); if (!s && !v || !g.sel || g.over) return; e.preventDefault(); FX.play('click'); if (s) g.ss = g.ss === +s.dataset.st ? null : +s.dataset.st; else g.se = g.se === v.dataset.ev ? null : v.dataset.ev; this.mark(g); if (g.ss != null && g.se) this.judge(g); };
  },
  mark(g) { g.dk.querySelectorAll('[data-st]').forEach(b => b.classList.toggle('on', +b.dataset.st === g.ss)); g.dk.querySelectorAll('[data-ev]').forEach(b => b.classList.toggle('on', b.dataset.ev === g.se)); },
  phase(g, ph) { sftBig(g, ['', 'หลักฐานเริ่มเยอะ', 'คำให้การยาวขึ้น', 'คดีท้ายกะ'][ph]); },
  card(g) {
    const c = g.sel; let ev = c.ev, tr = -1; const [e0, i0] = c.a.split('+'); c.bad = +i0; c.piece = e0;
    if (g.up > 1) { const x = ev.find(([e]) => !c.say.some(s => s[0] === e)) || (ev.length > 2 && ev.find(([e]) => e !== e0)); ev = ev.filter(v => v !== x); } if (g.up > 2) tr = c.say.findIndex((_, i) => i !== c.bad);
    g.dk.querySelector('.dtH').innerHTML = `<b>${DT_C[(g.k0 + g.cs) % DT_C.length]}</b><span>${[0, 1, 2].map(i => `<i class="${i < g.rd ? g.won[i] ? 'ok' : 'x' : i === g.rd ? 'on' : ''}"></i>`).join('')}</span>${c.vip ? '<em>คดีใหญ่ แต้ม x2</em>' : ''}<u><s></s></u>`;
    g.dk.querySelector('.dtS').innerHTML = c.say.map(([e, v], i) => `<button data-st="${i}" data-key="${i + 1}" class="${i === tr ? 'tr' : ''}">“${DT_E[e][2][v]}”</button>`).join('');
    g.dk.querySelector('.dtE').innerHTML = ev.map(([e, v], i) => `<button data-ev="${e}" data-key="${c.say.length + i + 1}">${sftPic(e, 2.9)}<b>${DT_E[e][1][v]}</b></button>`).join(''); g.ss = g.se = null;
  },
  judge(g) {
    const c = g.sel, s = g.ss, e = g.se; if (e === c.piece && s === c.bad) { this.show(g, c, 1); FX.play('bang'); navigator.vibrate?.(30); c.x = 200; return sftDone(g, c, `${e}+${s}`); }
    const b = g.dk.querySelector(`[data-st="${s}"]`), same = c.say[s][0] === e; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); g.ss = g.se = null; this.mark(g); sftSlip(g, c, same ? 'ข้อนี้ตรงกับหลักฐาน' : 'สองอย่างนี้ไม่เกี่ยวกัน'); if (g.man) g.man.nod = sftNow();
  },
  show(g, c, ok) { const b = g.dk.querySelector(`[data-st="${c.bad}"]`), v = g.dk.querySelector(`[data-ev="${c.piece}"]`); for (const x of [b, v]) x?.classList.add(ok ? 'hit' : 'was'); g.lock = 1; },
  left(g, c) { this.next(g, 1); },
  next(g, ok) {   // the round is over: the same suspect again, or the next case
    g.won[g.rd] = ok; g.rd++; g.sel = null; g.at = sftNow() + (ok ? 900 : 1900); const m = g.man; if (ok && m) m.hit = sftNow();
    if (g.rd > 2) { const n = g.won.filter(Boolean).length; setTimeout(() => { if (SFT.cur !== g || g.over) return; sftBig(g, n > 1 ? 'สารภาพแล้ว!' : 'ปล่อยตัวไปก่อน', n > 1 ? 'ปิดคดีได้' : ''); if (n > 1) FX.play('medal'); if (m) { m.st = 'out'; m.t = 0; m.dir = -1; } }, ok ? 500 : 1200); g.cs++; g.rd = 0; g.at += 900; g.newMan = 1; }
  },
  key() { }, draw(g, x, t) {
    const T = sftNow(), m = g.man; if (!m) return; x.save(); x.beginPath(); x.rect(0, 0, 400, 200.5); x.clip(); const h = m.hit && T - m.hit < 500 ? Math.sin((T - m.hit) / 500 * Math.PI) * 10 : 0; if (m.nod) m.no = T - m.nod < 420 ? m.nod : 0; sftMan(g, x, m, 234 - h, 132); x.restore();
    if (m.st !== 'wait') return; const c = g.sel, k = c ? 1 - c.left / c.pat : 0;
    if (h) wgTxt(x, '!', 236, 104 - h, 30, '#ffcf3f'); const n = (g.rd || 0) + (k > .6 ? 1 : 0); for (let i = 0; i < n; i++) { const q = (T / 1100 + i * .45) % 1; x.globalAlpha = 1 - q; x.fillStyle = '#9fd4ea'; x.strokeStyle = '#2f5f78'; x.lineWidth = 1.2; const a = 200 + (i % 2 ? -1 : 1) * (27 + i * 2), b = 126 + q * 22; x.beginPath(); x.moveTo(a, b - 5); x.quadraticCurveTo(a + 5, b + 3, a, b + 4); x.quadraticCurveTo(a - 5, b + 3, a, b - 5); x.fill(); x.stroke(); x.globalAlpha = 1; }
  },
  tick(g, dt) {
    const T = sftNow(); let m = g.man; g.won = g.won || [];
    if (!m || g.newMan && T > g.at - 500) { g.newMan = 0; g.won = []; const gd = Math.random() < .5 ? 'm' : 'f'; m = g.man = { i: g.cs, p: sftFolk('sus' + g.cs + g.seed, gd), st: 'in', t: 0, from: 440, sx: 200, x: 440 }; g.at = Math.max(g.at, T + 700); sftBig(g, `คดีที่ ${g.cs + 1}`, DT_C[(g.k0 + g.cs) % DT_C.length]); }
    m.t += dt; if (m.st === 'in') { const k = Math.min(1, m.t / .7); m.x = 440 - 240 * (1 - (1 - k) ** 1.6); if (k >= 1) m.st = 'wait'; } else if (m.st === 'out') m.x -= dt * 420;
    let c = g.sel; if (!c && T > g.at && m.st === 'wait') { c = sftNext(g); if (c) { g.sel = c; g.lock = 0; this.card(g); FX.play('pop'); } }
    if (c) { c.left -= dt; const u = g.dk.querySelector('.dtH s'); if (u) { u.style.transform = `scaleX(${Math.max(0, c.left / c.pat)})`; u.classList.toggle('low', c.left < c.pat * .33); } if (c.left <= 0) { this.show(g, c, 0); sftGone(g, c, 'หลุดไปได้', 90); this.next(g, 0); c = null; } }
    sftTip(!g.first || g.n > 2 || !c ? '' : g.se ? 'แล้วแตะ <b>คำพูด</b>ที่ไม่ตรงกับหลักฐานนี้' : 'หาคำพูดที่ไม่ตรง แล้วแตะ <b>หลักฐาน</b>ที่จับได้');
  },
};
