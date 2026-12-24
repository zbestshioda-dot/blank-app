'use strict';
/* 🧾 the cashier's shift: scan what lies on the counter (fruit goes on the scale first, a coupon counts too), then count out the right change.
   (part of game.js: `//#part shiftcashier.js`; frame = shift.js; who buys what and pays how = server/shift.js) */
const KA_CASH = { 500: 'note500', 100: 'note100', 20: 'note20', 10: 'coin10', 5: 'coin5' }, kaCash = (v, em) => `<span class="kaC">${sftPic(KA_CASH[v], em)}<b>${v}</b></span>`;
SFTK.cashier = {
  name: 'แคชเชียร์', unit: 'คิดเงินแล้ว', say: 'สแกนของ ทอนเงินให้ถูก', gone: 'วางของแล้วเดินออก', slots: [200], h: 205, y1: 236, bub: 108, em: [23, 26], walk: .5, gap: 350,
  how: [['scanner', 'แตะสินค้าทีละชิ้นให้ผ่านเครื่องสแกน'], ['scale', 'ผลไม้ต้องชั่งก่อน แล้วค่อยแตะอีกที'], ['coin10', 'นับเงินทอนให้พอดี แล้วกดทอนเงิน']],
  up: [['receipt', 'บัตรคิวกับแอร์เย็น', 'ลูกค้าใจเย็นขึ้น 25%'], ['scanner', 'เครื่องสแกนรุ่นใหม่', 'ผลไม้ไม่ต้องชั่ง แตะครั้งเดียว'], ['drawer', 'ลิ้นชักบอกเงินทอน', 'ขึ้นยอดที่ต้องทอนให้ทันที']],
  from: () => 440, cur: g => g.q.find(c => c.st === 'wait'),
  desk(g) {
    g.give = []; g.dk.innerHTML = `<div class="kaR"><span><small>รวม</small><b></b></span><span><small>รับมา</small><b></b></span><span><small>ต้องทอน</small><b></b></span></div>
      <div class="kaI"></div><div class="kaT"><span></span><b></b><button data-clr="1">ล้าง</button></div>
      <div class="kaM">${Object.keys(KA_CASH).map(Number).sort((a, b) => b - a).map((v, i) => `<button data-v="${v}" data-key="${i + 1}">${kaCash(v, v > 10 ? 6 : 2.7)}</button>`).join('')}<button class="kaGo" data-go="1" data-key="6">ทอนเงิน</button></div>`;
    g.dk.onpointerdown = e => { const a = e.target.closest('button'); if (!a) return; e.preventDefault(); const d = a.dataset; if (d.i) this.scan(g, +d.i); else if (d.v) this.coin(g, +d.v); else if (d.n) { g.give.splice(+d.n, 1); FX.play('click'); this.show(g); } else if (d.clr) { g.give = []; FX.play('click'); this.show(g); } else this.pay(g); }; this.show(g);
  },
  phase(g, ph) { sftBig(g, ['', 'ผลไม้ต้องชั่งก่อน', 'มีคูปองส่วนลด', 'ของเยอะขึ้น คิวยาว'][ph]); },
  bubble: () => '',
  arrive(g, c) {
    c.need = c.it.map(([id, p, w]) => ({ id, p, w: w && g.up < 2 ? 1 : 0 })); if (c.cp) c.need.push({ cp: 1, p: -c.cp, w: 0 }); c.sum = 0; g.give = []; FX.play('pop');
    g.dk.querySelector('.kaI').innerHTML = c.need.map((x, i) => `<button data-i="${i}">${x.cp ? `<span class="kaC">${sftPic('coupon', 4)}<b>-${c.cp}</b></span>` : itemIco(x.id, 54, 48)}<small></small></button>`).join(''); bindSpr(g.dk); this.show(g);
  },
  left(g) { g.give = []; g.dk.querySelector('.kaI').innerHTML = ''; this.show(g); },
  ready: c => !!c?.need?.every(x => x.ok),
  scan(g, i) {
    const c = this.cur(g), x = c?.need[i]; if (!x || x.ok || x.on) return; const b = g.dk.querySelector(`[data-i="${i}"]`);
    if (x.w) { if (c.need.some(y => y.on)) return; x.on = 1; g.wt = sftNow(); b.classList.add('on'); FX.play('step'); setTimeout(() => { if (SFT.cur !== g) return; x.on = x.w = 0; if (c.st !== 'wait') return; b.classList.remove('on'); FX.play('ding'); this.show(g); }, 550); return this.show(g); }
    x.ok = 1; c.sum += x.p; g.beam = sftNow(); FX.play('beep'); sftPop(g, 92, 196 - i * 13, `${x.p > 0 ? '+' : ''}${x.p}`, x.cp ? '#c8f0a0' : '#fff3b0', 17); if (this.ready(c)) { FX.play('coin'); sftPop(g, c.x, 150, `รับมา ${c.cash}`, '#ffe7b0', 18); } this.show(g);
  },
  coin(g, v) { const c = this.cur(g); if (!c || g.over) return; if (!this.ready(c)) return this.no(g, '.kaI', 'สแกนของให้ครบก่อน'); if (g.give.length > 11) return; g.give.push(v); FX.play('click'); this.show(g); },
  no(g, s, why) { const e = g.dk.querySelector(s); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); FX.play('fail'); sftPop(g, 200, 120, why, '#ffb3a6', 17); },
  pay(g) {
    const c = this.cur(g); if (!c || g.over) return; if (!this.ready(c)) return this.no(g, '.kaI', 'สแกนของให้ครบก่อน'); const s = g.give.reduce((a, b) => a + b, 0), need = +c.a; if (!s) return this.no(g, '.kaT', 'ยังไม่ได้หยิบเงินทอน');
    if (s !== need) { c.told = 1; sftSlip(g, c, s < need ? 'ทอนขาด' : 'ทอนเกิน'); return this.show(g); } g.fly = { x: c.x, t: sftNow() }; sftDone(g, c, String(s), -1);
  },
  show(g) {
    const c = this.cur(g), rd = this.ready(c), s = g.give.reduce((a, b) => a + b, 0), R = g.dk.querySelectorAll('.kaR b'), q = s => g.dk.querySelector(s), tell = rd && (g.up > 2 || c.told || g.first && g.n <= 2);
    R[0].textContent = c ? c.sum ?? 0 : ''; R[1].textContent = rd ? c.cash : ''; R[2].textContent = rd ? tell ? c.a : '?' : ''; q('.kaR').classList.toggle('pay', rd);
    c?.need?.forEach((x, i) => { const b = q(`[data-i="${i}"]`); if (!b) return; b.classList.toggle('ok', !!x.ok); b.classList.toggle('w', !!x.w); b.querySelector('small').textContent = x.ok ? x.p : x.on ? 'กำลังชั่ง' : x.w ? 'ต้องชั่ง' : x.cp ? 'ส่วนลด' : 'สแกน'; });
    q('.kaT span').innerHTML = g.give.length ? g.give.map((v, i) => `<button data-n="${i}">${kaCash(v, v > 10 ? g.give.length > 5 ? 2.6 : 3.4 : 1.9)}</button>`).join('') : `<small>${rd ? 'แตะเงินด้านล่างเพื่อทอน' : c ? 'แตะสินค้าให้ครบก่อน' : 'รอลูกค้าคนต่อไป'}</small>`; q('.kaT>b').textContent = s || ''; q('.kaM').classList.toggle('off', !rd);
  },
  key(g, down) { if (!down) return; const c = this.cur(g); if (!c) return; const i = c.need?.findIndex(x => !x.ok && !x.on) ?? -1; if (i >= 0) this.scan(g, i); else this.pay(g); },
  tick(g) { const c = this.cur(g), t = g.first && g.n <= 2 && c?.need; sftTip(!t ? '' : this.ready(c) ? `รับมา ${c.cash} ค่าของ ${c.sum} ทอน <b>${c.a}</b>` : 'แตะ <b>สินค้า</b> ทุกชิ้นเพื่อสแกน'); },
  draw(g, x) {
    const T = sftNow(); [[128, 190, 60], [284, 197, 76]].forEach(([a, y, h], i) => { const p = (g.line = g.line || [0, 1].map(n => sftFolk('k' + n + g.seed, n ? 'm' : 'f')))[i]; if (chImg) drawCharTo(x, p, a, y + Math.sin(T / 600 + i * 2), h / CH_REF, 'front', 0); });
    x.save(); x.beginPath(); x.rect(0, 0, 400, 200.5); x.clip(); for (const c of g.q) sftMan(g, x, c, 236, 122); x.restore();
    const c = this.cur(g), on = g.beam && T - g.beam < 170; sftDraw(x, 'scanner', 104, 238, 34); if (on) { x.fillStyle = 'rgba(238,60,40,.55)'; x.beginPath(); x.moveTo(90, 212); x.lineTo(62, 206); x.lineTo(62, 226); x.closePath(); x.fill(); }
    const w = c?.need?.find(y => y.on); sftDraw(x, 'scale', 290, 238 + (w ? 1 : 0), 42); const im = w && ITEM_ART[w.id] && wgImg(ITEM_ART[w.id]); if (im) x.drawImage(im, 279, 184, 22, 22 * im.naturalHeight / im.naturalWidth);
    if (c) sftDraw(x, c.i % 2 ? 'pbag' : 'cbag', 200, 240 - (on ? 3 : 0), 40); if (g.fly) { const k = (T - g.fly.t) / 420; if (k < 1) sftDraw(x, 'receipt', 120 + (g.fly.x - 120) * k, 230 - Math.sin(k * Math.PI) * 40 - k * 30, 24); }
  },
};
