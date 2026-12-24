'use strict';
/* 👮 the police shift: one traveller at a time at the checkpoint. Compare the person, the card, the date, the bag and the wanted poster; tap what is wrong, then stamp.
   (part of game.js: `//#part shiftpolice.js`; frame = shift.js; what is wrong with whom = server/shift.js) */
const SP_MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'], spDate = d => `${d[0]} ${SP_MON[d[1]]}`;
const SP_ILL = ['crowbar', 'mask', 'picks', 'loot'], SP_WHY = { photo: 'รูปไม่ใช่คนนี้', date: 'บัตรหมดอายุแล้ว', bag: 'มีของผิดในกระเป๋า', want: 'คนนี้มีหมายจับ', ok: 'คนนี้ไม่มีอะไรผิด' };
const spFace = (c, p, z = 1) => { if (!c || !chImg) return; const W = c.width = 150, H = c.height = 160, x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; drawCharTo(x, p, W / 2, H * 1.36 * z, H * 1.3 * z / CH_REF, 'front', 0); };
const spLike = (a, b) => a.lk.hs === b.lk.hs && a.g === b.g;
SFTK.police = {
  name: 'ด่านตรวจ', unit: 'ตรวจแล้ว', say: 'จับพิรุธคนเข้าเมือง', gone: 'ไม่รอแล้ว', slots: [216], h: 205, y1: 236, bub: 108, em: [23, 26.5], walk: .55, gap: 350,
  how: [['card', 'เทียบหน้า รูปในบัตร และวันหมดอายุ'], ['lens', 'เจอจุดที่ไม่ตรง แตะที่จุดนั้น'], ['stampr', 'ถูกหมดประทับเขียว ผิดประทับแดง']],
  up: [['ticket', 'บัตรคิวกับเก้าอี้รอ', 'คนใจเย็นขึ้น 25%'], ['lens', 'แว่นขยาย', 'หน้าคนกับรูปในบัตรอยู่ข้างกัน'], ['tray', 'เครื่องสแกนกระเป๋า', 'ของผิดกฎหมายขึ้นกรอบแดง']],
  from: () => 440,
  desk(g) {
    g.dk.innerHTML = `<div class="spDay">วันนี้ <b>${spDate(g.X.today)}</b></div>
      <div class="spRow solo"><div class="spCard off">${g.up > 1 ? '<span class="spLens"><canvas></canvas></span>' : ''}<button class="spPh" data-w="photo"><canvas></canvas></button><b class="spN" data-raw></b><button class="spD" data-w="date"><small>หมดอายุ</small><b></b></button></div><button class="spWant hide" data-w="want"><small>หมายจับ</small><canvas></canvas></button></div>
      <div class="spTray hide">${sftPic('bag', 4.2, 'spBag')}<span></span></div>
      <div class="spSt"><button class="go" data-key="1" data-a="ok">${sftPic('stampg', 4.4)}<b>ผ่าน</b></button><button class="no" data-key="2" data-a="no">${sftPic('stampr', 4.4)}<b>ไม่ผ่าน</b></button></div>`;
    g.want = sftFolk(g.X.want.s + g.seed, g.X.want.g); spFace(g.dk.querySelector('.spWant canvas'), g.want);
    g.dk.onpointerdown = e => { const w = e.target.closest('[data-w]'), a = e.target.closest('[data-a]'); if (!w && !a) return; e.preventDefault(); if (w) this.point(g, w); else this.stamp(g, a); };
  },
  phase(g, ph) {
    if (ph === 1) sftBig(g, 'ดูวันหมดอายุด้วย'); if (ph === 2) { g.dk.querySelector('.spTray').classList.remove('hide'); sftBig(g, 'ตรวจกระเป๋าด้วย'); } if (ph === 3) { g.dk.querySelector('.spWant').classList.remove('hide'); g.dk.querySelector('.spRow').classList.remove('solo'); sftBig(g, 'มีหมายจับมาใหม่'); FX.play('radio'); }
  },
  enter(g, c) { if (c.a === 'want') c.p = g.want; else for (let n = 0; n < 9 && spLike(c.p, g.want); n++) c.p = sftFolk(c.s + 'x' + n + g.seed, c.g); },   // nobody else may look like the person on the poster
  bubble: () => '',
  arrive(g, c) {
    const q = s => g.dk.querySelector(s); c.no = 0; g.mark = null; g.dk.querySelectorAll('.pick,.bad').forEach(e => e.classList.remove('pick', 'bad'));
    let ph = c.p; if (c.a === 'photo') { const HS = c.g === 'f' ? ['f_bob', 'pony', 'f_bun', 'wavy', 'odango'] : ['m_spiky', 'swept', 'm_wild', 'topknot', 'afro'], k = HS.indexOf(c.p.lk.hs); ph = { ...c.p, lk: { ...c.p.lk, hs: HS[(k + 2 + c.i % 2) % 5], ...(c.v > 1 ? { hair: c.p.lk.hair === 'black' ? 'ginger' : 'black' } : {}) } }; }   // someone else's card: other hair, at first another colour as well
    spFace(q('.spPh canvas'), ph); if (g.up > 1) spFace(q('.spLens canvas'), c.p); q('.spN').textContent = c.n; q('.spD b').textContent = spDate(c.d); q('.spCard').classList.remove('off');
    if (c.b) { q('.spTray span').innerHTML = c.b.map(b => { const bad = SP_ILL.includes(b); return `<button data-w="${bad ? 'bag' : 'fine'}"${bad && g.up > 2 ? ' class="scan"' : ''}>${bad ? sftPic(b, 3.2) : itemIco(b, 44, 40)}</button>`; }).join(''); bindSpr(q('.spTray')); } else q('.spTray span').innerHTML = '';
    FX.play('pop');
  },
  point(g, e) { const c = g.q.find(x => x.st === 'wait'); if (!c) return; const on = !e.classList.contains('pick'); g.dk.querySelectorAll('.pick').forEach(x => x.classList.remove('pick')); if (on) e.classList.add('pick'); g.mark = on ? e.dataset.w : null; FX.play('click'); },
  stamp(g, b) {
    const c = g.q.find(x => x.st === 'wait'); if (!c || g.lock) return; const a = b.dataset.a === 'ok' ? 'ok' : g.mark || 'no', right = a === c.a, half = a === 'no' && c.a !== 'ok';
    b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); FX.play('bang'); g.seal = { ok: a === 'ok', t: sftNow() };
    if (!right) { sftPop(g, 200, 60, half ? 'ถูกแล้ว แต่ยังไม่ชี้จุด' : SP_WHY[c.a], half ? '#ffe7b0' : '#ffb3a6', 17); if (!half) { FX.play('fail'); navigator.vibrate?.(40); } const w = g.dk.querySelector(`[data-w="${c.a}"]`); if (w) w.classList.add('bad'); }
    g.dk.querySelector('.spCard').classList.add('off'); g.lock = 1; setTimeout(() => { g.lock = 0; }, 260); sftDone(g, c, a, a === 'ok' ? 1 : -1);
  },
  key() { },
  tick(g) { const c = g.q.find(x => x.st === 'wait'); sftTip(g.first && g.n <= 3 && c ? c.a === 'ok' ? 'หน้าตรงกับรูป กด <b>ผ่าน</b> ได้เลย' : g.mark === c.a ? 'ถูกแล้ว กด <b>ไม่ผ่าน</b>' : c.a === 'photo' ? 'คนนี้หน้าไม่เหมือนรูป แตะที่ <b>รูปในบัตร</b>' : '' : ''); },
  draw(g, x, t) {
    const T = sftNow(); [[128, 182, 58], [158, 152, 36]].forEach(([a, y, h], i) => { const p = (g.line = g.line || [0, 1].map(n => sftFolk('q' + n + g.seed, n ? 'm' : 'f')))[i]; if (chImg) drawCharTo(x, p, a, y + Math.sin(T / 600 + i * 2), h / CH_REF, 'front', 0); });
    x.save(); x.beginPath(); x.rect(0, 0, 400, 215.5); x.clip(); for (const c of g.q) sftMan(g, x, c, 240, 124); x.restore();
  },
};
