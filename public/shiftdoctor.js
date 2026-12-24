'use strict';
/* 🩺 the doctor's shift: three patients, the red tag first; listen, examine when the words fit two illnesses, give the right cure.
   (part of game.js: `//#part shiftdoctor.js`; frame = shift.js; who has what = server/shift.js) */
const SD_W = {   // what the patient says · what an examination shows
  cold: 'จามทั้งวัน น้ำมูกไหล ตัวอุ่นๆ', flu: 'ไข้สูงมาก หนาวสั่น ปวดไปทั้งตัว', hot: 'ตัวร้อน ปวดหัว', dry: 'ตากแดดมาทั้งวัน ปากแห้ง ขาดน้ำ', dizzy: 'เวียนหัว ไม่มีแรง', belly: 'ท้องไม่ดีเลย เพลียๆ',
  tired: 'นอนไม่หลับมาสามคืนแล้ว', tummy: 'ท้องเสียตั้งแต่เช้า กินของค้าง', cut: 'หกล้มเข่าแตก เลือดออก' };
const SD_X = { fever: ['ไข้ต่ำ 37.8', 'หายใจครืดคราด มีน้ำมูก'], antiviral: ['ไข้สูง 39.5', 'หัวใจเต้นเร็ว ปอดอักเสบ'], iv: ['ไม่มีไข้ 36.6', 'ชีพจรเบา ร่างกายขาดน้ำ'], sleep: ['ไม่มีไข้ 36.5', 'หัวใจปกติ แต่ล้ามาก'], salt: ['ไม่มีไข้ 36.7', 'ท้องร้องโครกคราก'], bandage: ['ไม่มีไข้ 36.5', 'หัวใจปกติ'] };
const SD_M = { fever: ['syrup', 'ยาลดไข้', 'ไข้ต่ำ หวัด'], antiviral: ['pills', 'ยาต้านไวรัส', 'ไข้สูงมาก'], iv: ['drip', 'น้ำเกลือ', 'ขาดน้ำ'], sleep: ['sleep', 'ให้พักผ่อน', 'นอนไม่พอ'], salt: ['salt', 'เกลือแร่', 'ท้องเสีย'], bandage: ['bandage', 'ทำแผล', 'มีแผล'] };
SFTK.doctor = {
  name: 'ห้องตรวจ', unit: 'รักษาแล้ว', say: 'ป้ายแดงต้องรีบก่อน', gone: 'ไปโรงพยาบาลอื่นแล้ว', slots: [112, 200, 288], h: 205, y1: 222, bub: 118, em: [23, 26], walk: .8, gap: 700, patOf: c => [0, 1.1, .8, .55][c.sev],
  how: [['red', 'ป้ายแดงใกล้หมดเวลา ตรวจก่อน'], ['steth', 'อาการไม่ชัด ใช้เครื่องตรวจช่วย'], ['pills', 'เลือกยาให้ตรงโรค ผิดแล้วคนไข้ทรุด']],
  up: [['sleep', 'พัดลมกับเก้าอี้รอ', 'คนไข้รอได้นานขึ้น 25%'], ['thermo', 'เครื่องตรวจรุ่นใหม่', 'กดครั้งเดียวรู้ผลทันทีทั้งสองอย่าง'], ['clip', 'พยาบาลผู้ช่วย', 'ชี้ยาที่ถูกให้หลังตรวจ']],
  desk(g) {
    g.dk.innerHTML = `<div class="sdTop"><div class="sdC"><b class="sdN" data-raw></b><p></p></div><div class="sdX"><button data-x="0">${sftPic('thermo', 3.2)}<b>วัดไข้</b></button><button data-x="1">${sftPic('steth', 3.2)}<b>ฟังเสียง</b></button></div></div>
      <div class="sdM">${Object.entries(SD_M).map(([k, [p, n, d]], i) => `<button data-m1="${k}" data-key="${i + 1}">${sftPic(p, 3.6)}<b>${n}</b><small>${d}</small></button>`).join('')}</div>`;
    g.dk.onpointerdown = e => { const a = e.target.closest('button'); if (!a) return; e.preventDefault(); if (a.dataset.x) this.exam(g, +a.dataset.x, a); else this.cure(g, a.dataset.m1, a); }; this.note(g);
  },
  phase(g, ph) { sftBig(g, ['', 'อาการไม่ชัด ต้องตรวจ', 'คนไข้มาเพิ่ม', 'คนไข้ด่วนเยอะขึ้น'][ph]); },
  bubble: () => '<span class="sdT"></span>',
  arrive(g, c) { FX.play('pop'); this.tag(c); if (!g.sel) this.pick(g, c); },
  tag(c) { const s = c.left, k = s < 6.5 ? 'red' : s < 12.5 ? 'yellow' : 'green'; if (c.tg === k || !c.el) return; c.tg = k; c.el.querySelector('.sdT').innerHTML = sftPic(k, 2.9); c.el.dataset.t = k; },
  pick(g, c) { if (g.sel === c || c.st !== 'wait') return; g.sel = c; g.busy = 0; for (const q of g.q) q.el?.classList.toggle('on', q === c); this.note(g); if (g.on) FX.play('click'); },
  tap(g, x) { const c = g.q.filter(q => q.st === 'wait' && Math.abs(q.x - x) < 45).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; if (c) this.pick(g, c); },
  sel(g) { const c = g.q.filter(q => q.st === 'wait').sort((a, b) => a.left - b.left)[0]; if (c) this.pick(g, c); else this.note(g); },
  note(g) {
    const c = g.sel, q = s => g.dk.querySelector(s), x = c?.x1 || []; q('.sdN').textContent = c ? `คุณ${c.n || (c.n = (c.g === 'f' ? ['มาลี', 'กานดา', 'พิมพ์', 'วารี', 'ชมพู่', 'นภา', 'สุดา'] : ['สมชาย', 'ธนา', 'ก้อง', 'นที', 'ภูมิ', 'สุรชัย', 'ปกรณ์'])[c.i % 7])}` : '';
    q('.sdC p').innerHTML = c ? `<span>${SD_W[c.w]}</span>${x.map(s => `<em>${s}</em>`).join('')}${g.busy ? '<em class="w">กำลังตรวจ</em>' : ''}` : '<span>รอคนไข้คนต่อไป</span>'; g.dk.querySelectorAll('[data-x]').forEach(b => b.classList.toggle('ok', !!c?.xd?.includes(+b.dataset.x)));
    const show = c && (g.first && g.n <= 2 || g.up > 2 && x.length) ? c.a : ''; g.dk.querySelectorAll('[data-m1]').forEach(b => { b.classList.toggle('hint', b.dataset.m1 === show); b.classList.toggle('out', !!c?.bad?.includes(b.dataset.m1)); });
  },
  exam(g, n) {
    const c = g.sel; if (!c || c.st !== 'wait' || g.busy || c.xd?.includes(n)) return; const L = g.up > 1 ? [0, 1] : [n], end = () => { g.busy = 0; if (c.st !== 'wait') return this.note(g); c.xd = [...(c.xd || []), ...L]; c.x1 = c.xd.map(i => SD_X[c.a][i]); FX.play('beep'); this.note(g); };
    FX.play(n ? 'heart' : 'click'); if (g.up > 1) return end(); g.busy = c; this.note(g); setTimeout(() => { if (SFT.cur === g && g.busy === c) end(); }, 750);
  },
  cure(g, k, b) { const c = g.sel; if (!c || c.st !== 'wait' || c.bad?.includes(k)) return; if (k !== c.a) { (c.bad = c.bad || []).push(k); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); sftSlip(g, c, 'ยานี้ไม่ตรงโรค'); return this.note(g); } sftDone(g, c, k); },
  key() { },
  tick(g) { for (const c of g.q) if (c.st === 'wait') this.tag(c); const c = g.first && g.n <= 2 && g.sel; sftTip(c ? `อาการนี้ต้องใช้ <b>${SD_M[c.a][1]}</b>` : ''); },
  draw(g, x) { x.save(); x.beginPath(); x.rect(0, 0, 400, 202); x.clip(); for (const c of g.q) sftMan(g, x, c, 226, 104); x.restore(); },
};
