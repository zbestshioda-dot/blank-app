'use strict';
/* 💰 the merchant's shift: somebody brings an old thing. Look at it through the glass, count the marks, turn it round, then offer the right price; gold that peels = a fake.
   (part of game.js: `//#part shiftmerchant.js`; frame = shift.js; the thing, its marks and its price = server/shift.js) */
const MC_T = {   // a thing: its name, four places where a mark can be (parts of its width and height)
  mwatch: ['นาฬิกาพก', [[.6, .55], [.72, .82], [.44, .76], [.22, .27]]], mvase: ['แจกันลายคราม', [[.5, .36], [.3, .56], [.7, .56], [.5, .8]]], mbowl: ['ขันเงิน', [[.5, .46], [.22, .4], [.78, .4], [.5, .88]]], mring: ['แหวนทับทิม', [[.5, .13], [.1, .62], [.9, .62], [.5, .94]]],
  mradio: ['วิทยุไม้', [[.25, .3], [.68, .3], [.5, .72], [.88, .62]]], mlamp: ['ตะเกียงเจ้าพายุ', [[.5, .22], [.5, .44], [.45, .66], [.5, .88]]], meleph: ['ช้างไม้แกะ', [[.6, .36], [.8, .5], [.42, .28], [.62, .62]]], mcam: ['กล้องโบราณ', [[.28, .58], [.55, .42], [.85, .4], [.45, .84]]] };
const MC_M = { crack: ['รอยร้าว', 60, .4], rust: ['สนิม', 40, .36], tape: ['เทปแปะ', 20, .4], peel: ['ทองลอก', 0, .4] }, MC_S = ['ของเก่าคุณปู่เลยนะ', 'ให้ราคาดีหน่อยนะ', 'ของแท้แน่นอน', 'เจอในห้องใต้หลังคา'];
SFTK.merchant = {
  name: 'รับซื้อของเก่า', unit: 'ซื้อถูกราคา', say: 'ส่องหาตำหนิ แล้วให้ราคาให้พอดี', gone: 'ไปขายร้านอื่นแล้ว', slots: [92], h: 200, y1: 288, bub: 108, em: [23, 24], walk: .6, gap: 300,
  how: [['mvase', 'ลากแว่นส่องทั่วของ หารอยตำหนิ'], ['peel', 'เจอทองลอก แปลว่าเป็นของปลอม'], ['crack', 'หักราคาตามตำหนิ แล้วให้ราคาที่พอดี']],
  up: [['mlamp', 'ชาร้อนกับเก้าอี้', 'คนขายรอได้นานขึ้น 25%'], ['mwatch', 'แว่นอันใหญ่', 'ส่องเห็นกว้างขึ้น'], ['tape', 'สมุดจดตำหนิ', 'บอกว่าเหลือตำหนิอีกกี่จุด']],
  from: () => -60,
  desk(g) {
    g.ln = { x: 300, y: 225 }; g.dk.innerHTML = `<div class="mcB"><b class="mcN"></b><div class="mcF"></div></div><div class="mcR">${['crack', 'rust', 'tape'].map(k => `<span>${sftPic(k, 1.9)}<b>${MC_M[k][0]} −${MC_M[k][1]}</b></span>`).join('')}</div><div class="mcV"></div><div class="mcG"><button data-key="4" data-f="1">พลิกดูอีกด้าน</button><button data-key="5" data-v="fake">${sftPic('peel', 2.1)}<b>ของปลอม ไม่รับ</b></button></div>`;
    g.dk.onpointerdown = e => { const v = e.target.closest('[data-v]'), f = e.target.closest('[data-f]'); if (!v && !f || g.over) return; e.preventDefault(); if (f) this.flip(g); else this.offer(g, v); };
    sftLead(g, g.c, (e, d) => { const [x, y] = sftXY(g, e); g.ln.x = x; g.ln.y = y - (e.pointerType === 'touch' ? 26 : 0); g.used = 1; });
  },
  arrow(g, d, on) { (g.kx = g.kx || {})[d] = on; }, key(g, d) { if (d) this.flip(g); },
  phase(g, ph) { sftBig(g, ['', 'ตำหนิเริ่มเยอะ', 'พลิกดูอีกด้านด้วย', 'ของลอตสุดท้าย'][ph]); },
  bubble: (g, c) => `<b class="mcS">${MC_S[c.w]}</b>`,
  arrive(g, c) {
    const q = s => g.dk.querySelector(s); g.sel = c; c.sd = 0; c.t0 = sftNow(); c.mk = c.m.map(([k, i, s]) => ({ k, i, s, v: 0 })); this.pics(c); g.ln.x = 330; g.ln.y = 235; c.seen = 1;
    q('.mcN').innerHTML = `${MC_T[c.k][0]} <small>ราคาเต็ม</small> ${c.full}`; q('.mcV').innerHTML = c.op.map((v, i) => `<button data-v="${v}" data-key="${i + 1}">ให้ <b>${v}</b></button>`).join(''); q('[data-v=fake]').classList.remove('out'); q('[data-f]').disabled = !c.two; q('[data-f]').classList.toggle('todo', !!c.two); this.list(g); FX.play('pop');
  },
  box(c) { const a = SFT.at[c.k], z = Math.min(142 / a[3], 118 / a[4]), w = a[3] * z, h = a[4] * z; return [258 - w / 2, 270 - h, w, h]; },
  pics(c) {   // each side twice: clean, and with its marks (never past the edge of the thing)
    const [, , w, h] = this.box(c), z = 3, a = SFT.at[c.k]; c.im = [0, 1].map(s => [0, 1].map(d => { const C = document.createElement('canvas'); C.width = w * z; C.height = h * z; const x = C.getContext('2d'); x.scale(z, z); x.imageSmoothingQuality = 'high'; x.save(); if (s) { x.translate(w, 0); x.scale(-1, 1); } x.drawImage(sftImg(a[0]), a[1], a[2], a[3], a[4], 0, 0, w, h); x.restore(); x.globalCompositeOperation = 'source-atop';
      if (d) for (const m of c.mk) if (m.s === s) { const [px, py] = this.spot(c, m), [q, u, v, mw, mh] = SFT.at[m.k], k = MC_M[m.k][2] * 100 / Math.max(mw, mh); x.save(); x.translate(px, py); x.rotate((m.i - 1.5) * .5); if (m.k === 'crack') { x.shadowColor = '#fff8'; x.shadowBlur = 2; } for (let n = m.k === 'crack' || m.k === 'rust' ? 2 : 1; n--;) x.drawImage(sftImg(q), u, v, mw, mh, -mw * k / 2, -mh * k / 2, mw * k, mh * k); x.restore(); } return C; }));
  },
  spot(c, m) { const [, , w, h] = this.box(c), [a, b] = MC_T[c.k][1][m.i]; return [(m.s ? 1 - a : a) * w, b * h]; },
  list(g) {
    const c = g.sel, F = c.mk.filter(m => m.f), rest = c.mk.length - F.length; g.dk.querySelector('.mcF').innerHTML = F.length ? F.map(m => `<i class="${m.k === 'peel' ? 'bad' : ''}">${sftPic(m.k, 1.7)}<b>${m.k === 'peel' ? 'ของปลอม!' : '−' + MC_M[m.k][1]}</b></i>`).join('') : `<em>${g.up > 2 && !rest ? 'ไม่มีตำหนิ' : 'ยังไม่เจอตำหนิ'}</em>`; if (g.up > 2 && rest) g.dk.querySelector('.mcF').insertAdjacentHTML('beforeend', `<em>เหลืออีก ${rest} จุด</em>`);
  },
  flip(g) { const c = g.sel; if (!c?.two || c.st !== 'wait') return; c.sd ^= 1; c.fl = sftNow(); c.seen = 2; g.dk.querySelector('[data-f]').classList.remove('todo'); FX.play('fwup'); },
  offer(g, b) {
    const c = g.sel, v = b.dataset.v; if (!c || c.st !== 'wait' || b.classList.contains('out')) return; if (v === c.a) { FX.play(v === 'fake' ? 'bang' : 'coin'); c.deal = v; c.ot = sftNow(); if (v === 'fake') sftPop(g, 258, 150, 'จับได้!', '#ffd23e', 24); return sftDone(g, c, v, -1); }
    b.classList.add('out'); c.x = 200; sftSlip(g, c, c.a === 'fake' ? 'ของชิ้นนี้ปลอม' : v === 'fake' ? 'ของแท้นะ!' : +v > +c.a ? 'แพงไป ขาดทุน' : 'ถูกไป เขาโกรธแล้ว'); c.x = c.sx;
  },
  left(g, c) { g.gone1 = c; c.ot = c.ot || sftNow(); g.dk.querySelector('.mcV').innerHTML = ''; g.dk.querySelector('.mcF').innerHTML = ''; g.dk.querySelector('.mcN').textContent = ''; },
  tick(g, dt) {
    const c = g.sel, L = g.ln, k = g.kx || {}, R = g.up > 1 ? 46 : 33; L.x = Math.max(30, Math.min(385, L.x + ((k.r ? 1 : 0) - (k.l ? 1 : 0)) * 190 * dt)); L.y = Math.max(g.vy + 20, Math.min(292, L.y + ((k.d ? 1 : 0) - (k.u ? 1 : 0)) * 190 * dt));
    if (c?.st === 'wait') { const [bx, by] = this.box(c); for (const m of c.mk) if (!m.f && m.s === c.sd) { const [a, b] = this.spot(c, m); if (Math.hypot(bx + a - L.x, by + b - L.y) < R * .72) { m.v += dt; if (m.v > .3) { m.f = 1; FX.play(m.k === 'peel' ? 'notice' : 'ding'); sftPop(g, bx + a, by + b - 14, m.k === 'peel' ? 'ทองลอก ของปลอม!' : `${window.tr ? tr(MC_M[m.k][0]) : MC_M[m.k][0]} −${MC_M[m.k][1]}`, m.k === 'peel' ? '#ff9d86' : '#ffe7b0', 17); this.list(g); } } } }
    sftTip(!g.first || g.n > 3 || c?.st !== 'wait' ? '' : !g.used ? '<b>ลากแว่น</b>ส่องให้ทั่วของ' : c.two && c.seen < 2 ? 'กด <b>พลิกดูอีกด้าน</b> ด้วย' : c.mk.some(m => m.f && m.k === 'peel') ? 'ทองลอก กด <b>ของปลอม ไม่รับ</b>' : 'หักตำหนิที่เจอจากราคาเต็ม แล้วเลือก<b>ราคา</b>');
  },
  draw(g, x) {
    const T = sftNow(), c = g.sel, o = g.gone1; x.save(); x.beginPath(); x.rect(0, 0, 400, 201); x.clip(); for (const p of g.q) sftMan(g, x, p, 238, 134); x.restore();
    if (o?.im && T - o.ot < 520) { const q = (T - o.ot) / 520, [a, b, w, h] = this.box(o); x.save(); x.globalAlpha = 1 - q; if (o.ok && o.deal !== 'fake') x.translate(0, q * 60); else x.translate(-q * 150, -q * 20); x.drawImage(o.im[o.sd][1], a, b, w, h); x.restore(); }
    if (c?.im) {
      const [a, b, w, h] = this.box(c), q = Math.min(1, (T - c.t0) / 260), f = c.fl && T - c.fl < 220 ? Math.abs(Math.cos((T - c.fl) / 220 * Math.PI)) : 1, L = g.ln, R = g.up > 1 ? 46 : 33, faint = [.3, .24, .2, .17][g.ph];
      const put = (d, al) => { x.globalAlpha = al; x.drawImage(c.im[c.sd][d], a + w / 2 - w / 2 * f, b - (1 - q) * 70, w * f, h); x.globalAlpha = 1; }; x.fillStyle = '#1a2a1838'; x.beginPath(); x.ellipse(258, 269, w * .5, 7, 0, 0, 7); x.fill(); put(0, 1); put(1, faint);
      for (const m of c.mk) if (m.f && m.s === c.sd && f === 1) { const [u, v] = this.spot(c, m); x.strokeStyle = m.k === 'peel' ? '#ff6b4a' : '#ffd23e'; x.lineWidth = 2.5; x.beginPath(); x.arc(a + u, b + v, 17, 0, 7); x.stroke(); }
      x.save(); x.beginPath(); x.arc(L.x, L.y, R, 0, 7); x.clip(); x.fillStyle = '#e9f3ea40'; x.fill(); x.translate(L.x, L.y); x.scale(1.55, 1.55); x.translate(-L.x, -L.y); const bg = sftImg('merchant_bg'); if (bg.naturalWidth) x.drawImage(bg, 0, 0, 400, 300); put(1, 1); x.restore();
      x.lineCap = 'round'; x.strokeStyle = '#3a2412'; x.lineWidth = 11; x.beginPath(); x.moveTo(L.x + R * .74, L.y + R * .74); x.lineTo(L.x + R * .74 + 22, L.y + R * .74 + 22); x.stroke(); x.strokeStyle = '#a5691b'; x.lineWidth = 7; x.stroke(); x.strokeStyle = '#3a2412'; x.lineWidth = 7; x.beginPath(); x.arc(L.x, L.y, R, 0, 7); x.stroke(); x.strokeStyle = '#e8b23c'; x.lineWidth = 4; x.stroke(); x.strokeStyle = '#ffffff90'; x.lineWidth = 3; x.beginPath(); x.arc(L.x, L.y, R - 7, 3.5, 4.4); x.stroke();
    }
  },
};
