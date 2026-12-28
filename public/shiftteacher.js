'use strict';
/* 👩‍🏫 the teacher's shift: five pupils. Hands up and homework say so; a nap or a toy on the desk has to be noticed. Do not disturb the ones who work.
   (part of game.js: `//#part shiftteacher.js`; frame = shift.js; what happens when = server/shift.js) */
const CR_ASK = [   // question, the right answer, two wrong ones
  ['เมืองหลวงของไทยคือ', 'กรุงเทพฯ', 'เชียงใหม่', 'ภูเก็ต'], ['1 สัปดาห์มีกี่วัน', '7 วัน', '5 วัน', '10 วัน'], ['น้ำเดือดที่กี่องศา', '100', '50', '200'], ['แมงมุมมีกี่ขา', '8 ขา', '6 ขา', '10 ขา'],
  ['ดาวที่เราอยู่ชื่ออะไร', 'โลก', 'ดาวอังคาร', 'ดวงจันทร์'], ['1 ชั่วโมงมีกี่นาที', '60 นาที', '100 นาที', '30 นาที'], ['สัตว์ตัวไหนออกลูกเป็นไข่', 'ไก่', 'แมว', 'วัว'], ['ผสมสีฟ้ากับสีเหลืองได้สีอะไร', 'เขียว', 'ม่วง', 'ส้ม'],
  ['สามเหลี่ยมมีกี่ด้าน', '3 ด้าน', '4 ด้าน', '5 ด้าน'], ['พระอาทิตย์ขึ้นทางทิศไหน', 'ตะวันออก', 'ตะวันตก', 'เหนือ'], ['1 กิโลเมตรมีกี่เมตร', '1,000', '100', '10,000'], ['วันสงกรานต์อยู่เดือนไหน', 'เมษายน', 'มกราคม', 'ธันวาคม'],
  ['ต้นไม้หายใจออกมาเป็นอะไรตอนกลางวัน', 'ออกซิเจน', 'ควัน', 'ไอศกรีม'], ['สัตว์บกตัวใหญ่ที่สุดคือ', 'ช้าง', 'ม้า', 'หมี'], ['1 ปีมีกี่เดือน', '12 เดือน', '10 เดือน', '24 เดือน'], ['น้ำแข็งคือน้ำที่เป็นอะไร', 'ของแข็ง', 'แก๊ส', 'ไฟ']];
const CR_S = [[100, 204, 82, 60], [200, 204, 82, 60], [300, 204, 82, 60], [150, 284, 94, 72], [250, 284, 94, 72]];   // the seats: x, floor, how tall the pupil, how wide the desk
SFTK.teacher = {
  name: 'คุมห้องเรียน', unit: 'ดูแลแล้ว', say: 'ตอบคำถาม ตรวจงาน จับคนแอบเล่น', gone: 'ครูไม่ทันเห็น', slots: [100, 200, 300], h: 215, y1: 278, em: [23, 24], walk: .15, gap: 1300, patOf: c => c.sev ? 1.15 : .8,
  how: [['note', 'มีคนยกมือหรือส่งการบ้าน แตะแล้วตอบ'], ['game', 'เห็นคนหลับหรือแอบเล่น แตะที่ตัวเลย'], ['books', 'อย่าแตะคนที่ตั้งใจเรียนอยู่']],
  up: [['star', 'ดาวเด็กดี', 'นักเรียนรอได้นานขึ้น 25%'], ['book', 'หนังสือเฉลย', 'ตัดตัวเลือกผิดและการบ้านออกข้อหนึ่ง'], ['hbell', 'หัวหน้าห้อง', 'ชี้คนที่หลับหรือแอบเล่นให้']],
  from(g, c) { const L = g.kids.filter(k => !k.c && !(k.at > sftNow() - 900)), k = (L.length ? L : g.kids.filter(k => !k.c))[c.i * 7 % (L.length || g.kids.filter(k => !k.c).length)]; k.c = c; c.kid = k; c.sx = k.x; c.by = k.y - 12 - k.h - 1; return k.x; },
  desk(g) {
    g.kids = CR_S.map(([x, y, h, w], i) => ({ i, x, y, h, w, p: { ...sftFolk('kid' + i + g.seed, i % 2 ? 'f' : 'm'), of: 'student' }, own: ['note', 'book', 'books'][i % 3], at: 0 }));
    g.dk.onpointerdown = e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); this.answer(g, b.dataset.v, b); }; this.card(g);
  },
  phase(g, ph) { sftBig(g, ['', 'มีการบ้านให้ตรวจ', 'ห้องเริ่มซน', 'ใกล้เลิกเรียนแล้ว'][ph]); },
  enter(g, c) { c.p = c.kid.p; if (c.vip) c.n = 'ผอ.มาดู'; },
  bubble: (g, c) => c.k === 'hand' ? '<span class="czQ">?</span>' : c.k === 'home' ? sftPic('paper', 2.1) : null,
  arrive(g, c) { if (c.sev) { FX.play('pop'); if (!g.sel) this.pick(g, c, 1); } },
  pick(g, c, quiet) { if (g.sel === c || c.st !== 'wait') return; g.sel = c; if (!quiet) FX.play('click'); for (const q of g.q) q.el?.classList.toggle('on', q === c); this.card(g); },
  sel(g) { const c = g.q.filter(q => q.st === 'wait' && q.sev).sort((a, b) => a.left - b.left)[0]; if (c) this.pick(g, c, 1); else this.card(g); },
  tap(g, x, y) {
    if (!g.on || g.over) return; const k = g.kids.slice().reverse().find(k => Math.abs(k.x - x) < k.w / 2 + 5 && y > k.y - k.h - 16 && y < k.y + 6), c = k?.c; if (!k) return;
    if (c) { if (c.st !== 'wait') return; if (c.sev) return this.pick(g, c); k.joy = sftNow(); return sftDone(g, c, c.a); }
    if (sftNow() - k.at < 900) return; k.at = k.no = sftNow(); g.combo = 0; sftHud(g); send({ t: 'sh', op: 'slip', i: -1 }); FX.play('fail'); sftPop(g, k.x, k.y - k.h - 10, 'กำลังตั้งใจเรียนอยู่', '#ffb3a6', 15);
  },
  card(g) {
    const c = g.sel, Q = c && c.q !== undefined ? CR_ASK[c.q] : null;
    if (!c) g.dk.innerHTML = `<div class="czI">${sftPic('hbell', 5)}<b>มองให้ทั่วห้อง</b><p>แตะคนที่หลับหรือแอบเล่น</p></div>`;
    else if (c.k === 'hand') { let L = c.op.map(o => [o, Q ? Q[o + 1] : o]); if (g.up > 1) { const w = L.find(([v]) => String(v) !== c.a); L = L.filter(o => o !== w); } g.dk.innerHTML = `<div class="czC"><small>นักเรียนถามว่า</small><b>${Q ? Q[0] : `${c.m} = ?`}</b></div><div class="czA">${L.map(([v, t], i) => `<button data-v="${v}" data-key="${i + 1}" class="${c.bad?.includes(String(v)) ? 'out' : ''}">${t}</button>`).join('')}</div>`; }
    else { let L = c.ln; if (g.up > 1) { const w = L.findIndex(l => !l[2]); L = L.filter((_, i) => i !== w); } g.dk.innerHTML = `<div class="czP"><small>การบ้านถูกทุกข้อไหม</small>${L.map(([t, v, b]) => `<b class="${b && c.bad ? 'bad' : ''}">${t} = ${v}</b>`).join('')}</div><div class="spSt"><button class="go" data-v="ok" data-key="1">${sftPic('stampok', 4.4)}<b>ถูกหมด</b></button><button class="no" data-v="no" data-key="2">${sftPic('stampno', 4.4)}<b>มีข้อผิด</b></button></div>`; }
  },
  answer(g, v, b) {
    const c = g.sel; if (!c || c.st !== 'wait' || g.over || c.bad?.includes(v)) return; if (v !== c.a) { (c.bad = c.bad || []).push(v); sftSlip(g, c, c.k === 'home' ? v === 'ok' ? 'มีข้อผิดอยู่นะ' : 'ถูกหมดแล้วนะ' : 'ยังไม่ใช่'); return this.card(g); }
    if (c.k === 'home') FX.play('bang'); c.kid.joy = sftNow(); sftDone(g, c, v);
  },
  left(g, c) { c.gone = 1; const k = c.kid; if (k) { k.c = null; k.at = sftNow(); } },
  key() { },
  tick(g) {
    const c = g.first && g.n <= 5 && g.q.find(q => q.st === 'wait'); sftTip(!c ? '' : c.k === 'nap' ? 'มีคนหลับ <b>แตะที่ตัว</b>เพื่อปลุก' : c.k === 'toy' ? 'มีคนแอบเล่น <b>แตะที่ตัว</b>เพื่อเก็บของ' : c.k === 'hand' ? 'มีคนยกมือถาม <b>เลือกคำตอบ</b>ด้านล่าง' : 'ดูการบ้าน แล้ว <b>ประทับตรา</b>');
  },
  draw(g, x) {
    const T = sftNow(); for (const k of g.kids) {
      const c = k.c?.st === 'wait' ? k.c : null, nap = c?.k === 'nap', dt = k.w * .81, up = k.y - dt, no = k.no && T - k.no < 420 ? Math.sin((T - k.no) / 32) * 3 : 0, j = k.joy && T - k.joy < 420 ? Math.sin((T - k.joy) / 420 * Math.PI) * 9 : 0, hop = c?.k === 'hand' ? Math.abs(Math.sin(T / 210)) * 4 : 0;
      x.save(); x.beginPath(); x.rect(k.x - 60, 0, 120, up + dt * .5); x.clip(); x.translate(k.x + no, k.y - 12 - hop - j + (nap ? 17 + Math.sin(T / 700) : Math.sin(T / 620 + k.i * 2) * .7)); if (nap) x.rotate(.16); if (chImg) drawCharTo(x, k.p, 0, 0, k.h / CH_REF, 'front', 0); x.restore();
      sftDraw(x, 'desk', k.x, k.y, k.w); const z = k.w / 60, y = up + dt * .22;
      if (c?.k === 'toy') sftDraw(x, c.o, k.x + Math.sin(T / 90) * .8, y, (c.o === 'plane' ? 25 : 18) * z); else if (!nap) sftDraw(x, k.own, k.x, y, (k.own === 'note' ? 25 : 20) * z);
      if (nap) for (let i = 0; i < 2; i++) { const q = (T / 1500 + i * .5) % 1; x.globalAlpha = 1 - q; wgTxt(x, 'Z', k.x + 20 * z + q * 9, up - 12 - q * 20, 14 + q * 8, '#fff6e0'); x.globalAlpha = 1; }
      if (j) sftDraw(x, 'star', k.x + 22 * z, up - 22 - j, 16);
      if ((nap || c?.k === 'toy') && (g.up > 2 || g.first && g.n <= 5)) sftMark(x, k.x, k.y - 12 - k.h - 2);
    }
  },
};
