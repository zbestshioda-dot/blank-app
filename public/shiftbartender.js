'use strict';
/* 🍸 the bartender's shift: guests ask for a taste, not for a name. Take the right glass, put in what tastes like it, shake when asked, pour up to the line.
   (part of game.js: `//#part shiftbartender.js`; frame = shift.js; who wants what = server/shift.js) */
const BX_G = { tall: 'แก้วทรงสูง', stem: 'แก้วก้าน', mug: 'แก้วหูจับ' };
const BX_M = {   // what goes in: [name, how a guest asks for it (clear, then less clear), colour in the glass, how much it colours]
  ice: ['น้ำแข็ง', ['เย็นเจี๊ยบ', 'เย็นเฉียบ'], '#cfe8f2', 0], lemon: ['มะนาว', ['เปรี้ยวๆ', 'จี๊ดจ๊าด'], '#f1d65a', 3], soda: ['โซดา', ['ซ่าๆ', 'มีฟองฟู่'], '#bfe0ee', 1], syrup: ['น้ำแดง', ['หวานๆ', 'หวานเจี๊ยบ'], '#d8483c', 5],
  mint: ['ใบมิ้นต์', ['หอมใบไม้', 'โล่งคอ'], '#8cc56a', 2], milk: ['นม', ['มันๆ', 'นุ่มละมุน'], '#f6ead2', 4], fruit: ['ผลไม้สด', ['มีผลไม้', 'มีชิ้นให้เคี้ยว'], '#ee8a4a', 3], cocoa: ['โกโก้', ['ช็อกโกแลต', 'ขมเข้มๆ'], '#8a5232', 6] };
const bxCol = c => BX_M[c.mx.slice().sort((a, b) => BX_M[b][3] - BX_M[a][3])[0]][2];
const BX_IN = { tall: [.9, .14, 0, 1], stem: [.48, .1, 0, 1], mug: [.9, .13, 0, .69] };   // where the drink stands in each glass: bottom, brim, left, right
SFTK.bartender = {
  name: 'บาร์ชิลล์ราตรี', unit: 'เสิร์ฟแล้ว', say: 'ฟังรสที่อยากได้ แล้วผสมเอง', gone: 'ไปนั่งร้านอื่นแล้ว', slots: [96, 200, 304], h: 205, y1: 226, bub: 116, em: [23, 26], walk: .8, gap: 700,
  how: [['stem', 'ดูแก้วและรสที่ลูกค้าอยากได้'], ['lemon', 'เลือกของที่ให้รสนั้น เช่น เปรี้ยวใช้มะนาว'], ['syrup', 'กดค้างเพื่อริน ปล่อยเมื่อถึงขีด']],
  up: [['fruit', 'ของว่างฟรี', 'ลูกค้าใจเย็นขึ้น 25%'], ['shaker', 'เชคเกอร์มืออาชีพ', 'เขย่าครั้งเดียว ขีดรินกว้างขึ้น'], ['cocoa', 'สมุดจดรสชาติ', 'ชี้ส่วนผสมให้หลัง 4 วินาที']],
  desk(g) {
    const up = () => { if (SFT.cur === g) this.key(g, false); }; g.dk.addEventListener('pointerup', up); g.dk.addEventListener('pointercancel', up);
    g.dk.onpointerdown = e => { const a = e.target.closest('button'); if (!a) return; e.preventDefault(); if (a.dataset.act) this.key(g, true); else this.put(g, a.dataset.g1 || a.dataset.m2, a); }; this.mix(g);
  },
  phase(g, ph) { sftBig(g, ['', 'ขอ 3 รสในแก้วเดียว', 'บางแก้วต้องเขย่า', 'ฟังดีๆ บางคนไม่ใส่บางอย่าง'][ph]); },
  words: c => c.mx.map((m, i) => [m, BX_M[m][1][c.y[i]]]),
  bubble(g, c) { return `<span class="bxB"><span>${sftPic(c.gl, 2.5)}${c.sh ? sftPic('shaker', 2) : ''}</span><span>${this.words(c).map(([m, w]) => `<b data-w="${m}">${w}</b>`).join('')}${c.not ? `<b class="x">ไม่ใส่${BX_M[c.not][0]}</b>` : ''}</span></span>`; },
  enter(g, c) { c.did = []; c.at = 0; },
  arrive(g, c) { FX.play('pop'); if (!g.sel) this.pick(g, c, 1); },
  pick(g, c, quiet) { if (g.job || g.sel === c || c.st !== 'wait') return; g.sel = c; if (!quiet) FX.play('click'); this.ring(g); this.mix(g); },
  ring(g) { for (const c of g.q) c.el?.classList.toggle('on', c === g.sel); },
  tap(g, x) { const c = g.q.filter(q => q.st === 'wait' && Math.abs(q.x - x) < 50).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; if (c) this.pick(g, c); },
  sel(g) { g.job = null; const c = g.q.filter(q => q.st === 'wait').sort((a, b) => a.left - b.left)[0]; if (c) this.pick(g, c, 1); else this.mix(g); },
  mix(g) {
    const c = g.sel, on = k => c?.did.includes(k) ? 'ok' : ''; g.hintP = ''; g.dk.innerHTML = `<div class="bxO">${c ? `${this.words(c).map(([m, w]) => `<b class="${on(m)}">${w}</b>`).join('')}${c.not ? `<b class="x">ไม่ใส่${BX_M[c.not][0]}</b>` : ''}` : '<small>รอลูกค้าคนต่อไป</small>'}</div>
      <div class="bxG">${Object.entries(BX_G).map(([k, n], i) => `<button data-g1="${k}" data-key="${i + 1}" class="${on(k)}">${sftPic(k, 4.2)}<b>${n}</b></button>`).join('')}</div>
      <div class="bxM">${Object.entries(BX_M).map(([k, [n]], i) => `<button data-m2="${k}"${i < 6 ? ` data-key="${i + 4}"` : ''} class="${on(k)}">${sftPic(k, 3.7)}<b>${n}</b></button>`).join('')}</div>`;
  },
  put(g, k, b) {
    const c = g.sel; if (!c || c.st !== 'wait' || g.job || g.over || c.did.includes(k)) return;
    if (k !== c.gl && !c.mx.includes(k)) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return sftSlip(g, c, BX_G[k] ? 'ไม่ใช่แก้วนี้' : `ไม่ได้ขอ${BX_M[k][0]}`); }
    c.did.push(k); c.at = 0; FX.play(BX_G[k] ? 'click' : 'step'); c.el?.querySelector(`[data-w="${k}"]`)?.classList.add('ok'); if (c.did.length < c.mx.length + 1) return this.mix(g); if (c.sh) this.shake(g, c); else this.pour(g, c);
  },
  shake(g, c) { g.job = { c, how: 'shake', n: g.up > 1 ? 1 : 4 }; g.dk.innerHTML = `<div class="bxJ"><div class="bxS">${sftPic('shaker', 9)}</div><p>แตะรัวๆ เพื่อเขย่า</p><button data-act="1" data-key="1" class="smB">เขย่า</button></div>`; },
  pour(g, c) { const w = g.up > 1 ? .27 : .19; g.job = { c, how: 'pour', v: 0, z: [.52 + c.i % 5 * .06, w] }; g.dk.innerHTML = '<div class="bxJ"><canvas width="260" height="260"></canvas><p>กดค้างเพื่อริน ปล่อยในแถบเขียว</p><button data-act="1" data-key="1" class="smB">ริน</button></div>'; this.glass(g); },
  glass(g) {   // the big glass: what is in it, and the green band to stop at
    const J = g.job, cv = g.dk.querySelector('canvas'), [s, sx, sy, sw, sh] = SFT.at?.[J?.c.gl] || [], im = s && sftImg(s); if (!cv || !im?.naturalWidth) return; const x = cv.getContext('2d'), h = 244, w = h * sw / sh, l = 130 - w / 2, [b, t, a, e] = BX_IN[J.c.gl], Y = v => 8 + h * (b + (t - b) * v);
    x.clearRect(0, 0, 260, 260); x.globalCompositeOperation = 'source-over'; x.drawImage(im, sx, sy, sw, sh, l, 8, w, h); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .78; x.fillStyle = bxCol(J.c); const v = Math.min(1, J.v); x.fillRect(l + w * a, Y(v), w * (e - a), Y(0) - Y(v)); if (v > .02) { x.fillStyle = '#fff8'; x.fillRect(l + w * a, Y(v), w * (e - a), 4); }
    x.globalCompositeOperation = 'source-over'; x.globalAlpha = .5; x.fillStyle = '#6fae35'; const y0 = Y(J.z[0] + J.z[1]), y1 = Y(J.z[0]); x.fillRect(12, y0, 236, y1 - y0); x.globalAlpha = 1; x.fillStyle = '#3c5f20'; x.fillRect(12, y0, 236, 3); x.fillRect(12, y1 - 3, 236, 3);
  },
  key(g, down) {
    const J = g.job; if (!J || g.over || J.c.st !== 'wait') return;
    if (J.how === 'shake') { if (!down) return; const e = g.dk.querySelector('.bxS'); e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); FX.play('step'); if (--J.n <= 0) this.pour(g, J.c); return; }
    if (down) { J.on = 1; return; } if (!J.on) return; J.on = 0; const [a, w] = J.z; if (J.v < a) return;
    if (J.v <= a + w) { const c = J.c; g.fly = [...(g.fly || []).slice(-3), { id: c.gl, to: c.x, t: sftNow() }]; g.job = null; return sftDone(g, c, c.a); }
    J.v = 0; J.c.left -= 1.5; J.c.no = sftNow(); FX.play('fail'); sftPop(g, J.c.x, 130, 'ล้นขีดแล้ว', '#ffb3a6', 17); this.glass(g);
  },
  left(g, c) { if (g.job?.c === c) { g.job = null; this.sel(g); } },
  tick(g, dt) {
    const J = g.job, c = g.sel; if (J?.how === 'pour' && J.on) { J.v += dt * .6; this.glass(g); if (J.v > 1.02) this.key(g, false); }
    const nx = c?.st === 'wait' && !J ? [c.gl, ...c.mx].find(k => !c.did.includes(k)) : ''; if (nx) c.at += dt; const first = g.first && g.n <= 2, show = nx && (first || g.up > 2 && c.at > 4) ? nx : ''; if (g.hintP !== show) { g.hintP = show; g.dk.querySelectorAll('[data-g1],[data-m2]').forEach(b => b.classList.toggle('hint', (b.dataset.g1 || b.dataset.m2) === show)); }
    sftTip(first && nx ? BX_G[nx] ? `ลูกค้าอยากได้ <b>${BX_G[nx]}</b>` : `${BX_M[nx][1][c.y[c.mx.indexOf(nx)]]} ต้องใส่ <b>${BX_M[nx][0]}</b>` : '');
  },
  draw(g, x) {
    x.save(); x.beginPath(); x.rect(0, 0, 400, 200.5); x.clip(); for (const c of g.q) sftMan(g, x, c, 226, 104); x.restore();
    for (const f of g.fly || []) { const k = (sftNow() - f.t) / 380; if (k < 1) sftDraw(x, f.id, 200 + (f.to - 200) * k, 240 - Math.sin(k * Math.PI) * 26 - k * 26, 26); }
  },
};
