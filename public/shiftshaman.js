'use strict';
/* 🧿 the shaman: a pot in the forest hut. A ghost looks in at the window and names a colour; throw in what makes it (red + yellow = orange, coconut = paler), then stir as the boiling ring closes.
   Something nobody at the window needs and the pot goes bang. (part of game.js: `//#part shiftshaman.js`; frame = shift.js, with a queue; the brews = BREW in server/shift.js) */
const SM_IN = { r: ['rosel', 'กระเจี๊ยบ', '#d8394a'], y: ['turm', 'ขมิ้น', '#f2b52a'], b: ['peafl', 'อัญชัน', '#4a62d8'], w: ['coco', 'กะทิ', '#fff6e4'] };
const SM_CO = { r: ['แดง', '#d8394a'], y: ['เหลือง', '#f2c02e'], b: ['น้ำเงิน', '#4a62d8'], 'r+y': ['ส้ม', '#f0802c'], 'b+y': ['เขียว', '#57a845'], 'b+r': ['ม่วง', '#8b45b5'], 'r+w': ['ชมพู', '#f59db0'], 'b+w': ['ฟ้า', '#93c5f0'], 'r+w+y': ['ส้มอ่อน', '#ffc894'], 'b+w+y': ['เขียวอ่อน', '#b4e0a0'], 'b+r+w': ['ม่วงอ่อน', '#cda6e6'], 'w+y': ['เหลืองอ่อน', '#fbe69a'], w: ['ขาว', '#f7efe0'] };
const SM_BT = 820, SM_PT = [200, 294, 138], smVials = {};   // one beat of the boiling; the pot: middle, foot, width
const smVial = k => {   // the little bottle, its grey filled with the colour (made once each)
  if (smVials[k]) return smVials[k]; const s = SFT.at?.vial, im = s && sftImg('shaman'); if (!im?.naturalWidth) return ''; const [, a, b, w, h] = s, c = Object.assign(document.createElement('canvas'), { width: w, height: h }), x = c.getContext('2d'); x.drawImage(im, a, b, w, h, 0, 0, w, h);
  x.globalCompositeOperation = 'multiply'; x.fillStyle = SM_CO[k][1]; x.beginPath(); x.save(); x.rect(0, h * .52, w, h); x.clip(); x.beginPath(); x.ellipse(w * .5, h * .72, w * .42, h * .235, 0, 0, 7); x.fill(); x.restore(); return smVials[k] = c.toDataURL();
};
SFTK.shaman = {
  name: 'หม้อต้มอาคม', unit: 'น้ำยาที่ผีพอใจ', say: 'ผสมสีน้ำยาให้ตรงใจผี', at: 'เข้ากะได้ที่เต็นท์แม่หมอพยากรณ์', slots: [152, 250], h: 236, y1: 300, bub: 97, em: [23, 14], walk: 1.1, gap: 500, gone: 'ผีหายไปแล้ว',
  how: [['ghcat', 'ผีบอกสีน้ำยาที่อยากได้'], ['rosel', 'ใส่ของผสมสี แดงกับเหลืองได้ส้ม กะทิทำให้สีอ่อน'], ['ladle', 'กดคนหม้อตอนวงแหวนหดมาถึงปากหม้อ']],
  up: [['ghboy', 'ขนมล่อผี', 'ผีรอนานขึ้น 25%'], ['ladle', 'ทัพพีไม้มงคล', 'คนหม้อน้อยลง 1 ครั้ง'], ['vial', 'ตำราสี', 'บอกส่วนผสมไว้ข้างขวดยา']],
  desk(g) {
    Object.assign(g, { mix: [], sn: 0, q2: 1, fly: [], boom: 0, stir: 0, ok: 0, bu: [], cb: 0 });
    g.dk.innerHTML = `<div class="smxP">${Object.entries(SM_IN).map(([k, [p, n, c]], i) => `<button data-i="${k}" data-key="${i + 1}">${sftPic(p, 4)}<b><i style="background:${c}"></i>${n}</b></button>`).join('')}</div><div class="smxS"><button data-stir="1" data-key="5">${sftPic('ladle', 3.6)}<b>คนหม้อ</b></button></div>`;
    g.dk.onpointerdown = e => { const b = e.target.closest('button'); if (!b || g.over || !g.on) return; e.preventDefault(); b.dataset.i ? this.put(g, b.dataset.i) : this.mixIt(g); };
  },
  key(g, d) { if (d && g.on && !g.over) this.mixIt(g); }, from: (g, c) => c.sx < 200 ? 70 : 330,
  enter(g, c) { if (c.vip) c.n = 'ผีขาประจำ'; },
  bubble(g, c) { const a = c.a.split('+'), tell = g.up > 2 || g.first && g.ok < 3; return `<span class="smxB"><img src="${smVial(c.a)}" alt=""><span><b>${SM_CO[c.a][0]}</b>${tell ? `<em>${a.map(i => `<i style="background:${SM_IN[i][2]}"></i>`).join('')}</em>` : ''}</span></span>`; },
  pick() { }, phase(g, ph) { sftBig(g, ['', 'ผีเริ่มต่อแถว', 'ผีอยากได้สีอ่อน', 'คืนผีปล่อย'][ph]); }, left(g) { this.show(g); },
  who(g) { const k = g.mix.join('+'); return g.q.filter(c => c.st === 'wait' && c.a === k).sort((a, b) => a.left - b.left)[0]; },
  use: (g, m) => g.q.some(c => (c.st === 'wait' || c.st === 'in') && m.every(i => c.a.split('+').includes(i))),
  show(g) { const w = this.who(g); if (w !== g.rdy) { g.rdy = w; g.sn = 0; } g.dk.querySelector('[data-stir]').classList.toggle('on', !!w); g.dk.querySelectorAll('[data-i]').forEach(b => b.classList.toggle('ok', g.mix.includes(b.dataset.i))); },
  need: g => [2, 2, 3, 3][g.ph] - (g.up > 1 ? 1 : 0),
  put(g, i) {
    const T = sftNow(); if (T < g.boom + 900 || g.mix.includes(i)) return void FX.play('tick99'); const m = [...g.mix, i].sort(); g.fly.push({ i, t: T }); FX.play('plop');
    if (this.use(g, m)) { g.mix = m; g.q2 = 1; g.cb = T; return this.show(g); }
    const c = g.q.filter(c => c.st === 'wait').sort((a, b) => a.left - b.left)[0]; g.mix = []; g.boom = T; if (c) sftSlip(g, c, 'ผิดสี หม้อระเบิด!'); else FX.play('fail'); this.show(g);
  },
  mixIt(g) {
    const c = this.who(g), T = sftNow(); if (!c || T < g.boom + 900) return void FX.play('tick99'); const u = (T - g.t0) % SM_BT, d = Math.min(u, SM_BT - u); g.stir = T; if (T - (g.ls || 0) < 260) return; g.ls = T;
    if (d > 190) { g.q2 = Math.max(.25, g.q2 - .2); FX.play('puff'); return sftPop(g, 200, 170, 'ยังไม่ถึงจังหวะ', '#ffd9c4', 16); }
    g.sn++; if (d > 95) g.q2 = Math.max(.25, g.q2 - .08); FX.play('snap'); navigator.vibrate?.(12); if (g.sn < this.need(g)) return;
    c.left *= g.q2; g.ok++; g.pour = { k: c.a, t: T, x: c.x }; g.mix = []; g.sn = 0; g.rdy = null; c.py = 110; sftDone(g, c, c.a); this.show(g);
  },
  arrive(g) { this.show(g); },
  tick(g, dt) {
    const T = sftNow(); if (g.mix.length && !this.use(g, g.mix)) { g.mix = []; g.sn = 0; sftPop(g, 200, 180, 'เททิ้ง', '#ffd9c4', 16); this.show(g); }   // whoever wanted it has gone
    if (Math.random() < dt * (g.rdy ? 14 : 6)) g.bu.push({ x: (Math.random() - .5) * 62, t: T, r: 2 + Math.random() * 3.4 }); g.bu = g.bu.filter(b => T - b.t < 620); g.fly = g.fly.filter(f => T - f.t < 380);
    const c = g.q.find(c => c.st === 'wait'); sftTip(!g.first || g.ok > 4 || !c ? '' : g.rdy ? 'กด <b>คนหม้อ</b> ตอนวงแหวนถึงปากหม้อ' : `สี${SM_CO[c.a][0]} ใส่ <b>${c.a.split('+').filter(i => !g.mix.includes(i)).map(i => SM_IN[i][1]).join(' กับ ')}</b>`);
  },
  draw(g, x) {
    const T = sftNow(), [px, py, W] = SM_PT, s = SFT.at?.cauld; if (!s) return; const H = W * s[4] / s[3], my = py - H * .825, rx = W * .275, k = g.mix.join('+');
    x.save(); x.beginPath(); x.rect(110.5, 66, 179, 114.5); x.clip();   // the window
    for (const c of g.q) { const q = SFT.at[c.k], h = 82, a = c.no && T - c.no < 420 ? Math.sin((T - c.no) / 32) * 3 : 0, up = c.mood && c.st === 'out' ? -c.t * 26 : 0; x.globalAlpha = c.st === 'out' ? Math.max(0, 1 - c.t / 1.1) : Math.min(1, .25 + c.t + (c.st === 'wait' ? 1 : 0)); x.save(); x.translate(c.x + a, 186 + Math.sin(T / 420 + c.i) * 3 + up); if (c.st === 'out' ? c.dir < 0 : c.from > c.sx && c.st === 'in') x.scale(-1, 1); sftDraw(x, c.k, 0, 0, h * q[3] / q[4]); x.restore(); } x.restore(); x.globalAlpha = 1;
    if (chImg) { x.save(); x.beginPath(); x.rect(-10, 0, 420, 209); x.clip(); drawCharTo(x, { ...pplMe(), of: 'shaman' }, 64, 254 + Math.sin(T / 500), 104 / CH_REF, 'front', 0, false); x.restore(); }
    x.fillStyle = '#1a0f0855'; x.beginPath(); x.ellipse(px, py - 5, W * .42, 9, 0, 0, 7); x.fill(); sftDraw(x, 'cauld', px, py, W);
    const col = k ? (SM_CO[k] || SM_CO.w)[1] : '#b9ab95', hop = Math.max(0, 1 - (T - g.cb) / 260); x.save(); x.beginPath(); x.ellipse(px, my, rx, W * .062 + hop * 2, 0, 0, 7); x.fillStyle = col; x.fill(); x.lineWidth = 1.6; x.strokeStyle = '#0003'; x.stroke(); x.clip(); x.fillStyle = '#ffffff55'; x.beginPath(); x.ellipse(px - 12 + Math.sin(T / 300) * 5, my - 3, rx * .5, 2.2, 0, 0, 7); x.fill(); x.restore();
    for (const b of g.bu) { const u = (T - b.t) / 620; x.globalAlpha = 1 - u; x.fillStyle = col; x.strokeStyle = '#3a2412'; x.lineWidth = 1.2; x.beginPath(); x.arc(px + b.x, my - u * 20, b.r * (.6 + u * .7), 0, 7); x.fill(); x.stroke(); } x.globalAlpha = 1;
    if (g.rdy) {   // the boiling beat: a ring closes on the rim
      const u = ((T - g.t0) % SM_BT) / SM_BT, z = 1 + (1 - u) * .85, near = u > .8 || u < .16; x.lineWidth = 7; x.strokeStyle = '#3a2412'; x.beginPath(); x.ellipse(px, my, rx * 1.28 * z, W * .125 * z, 0, 0, 7); x.stroke(); x.lineWidth = 3.6; x.strokeStyle = near ? '#fff3a0' : '#ffb84a'; x.stroke();
      x.lineWidth = near ? 5 : 3; x.strokeStyle = near ? '#ffe26a' : '#fff6e0aa'; x.beginPath(); x.ellipse(px, my, rx * 1.28, W * .125, 0, 0, 7); x.stroke(); for (let i = 0, n = this.need(g); i < n; i++) { x.fillStyle = i < g.sn ? '#8fd060' : '#fff6e0'; x.strokeStyle = '#3a2412'; x.lineWidth = 2.4; x.beginPath(); x.arc(px + (i - (n - 1) / 2) * 18, py - H * .36, 6, 0, 7); x.fill(); x.stroke(); }
    }
    { const u = Math.min(1, (T - g.stir) / 340), a = u < 1 ? Math.sin(u * Math.PI * 2) * 24 : 0; x.save(); x.beginPath(); x.rect(0, 0, 400, my + 3); x.clip(); sftDraw(x, 'ladle', px + 32 + a, my + 24, 58); x.restore(); }
    for (const f of g.fly) { const u = (T - f.t) / 380, fx = 90 + 'rybw'.indexOf(f.i) * 73, n = SM_IN[f.i][0]; sftDraw(x, n, fx + (px - fx) * u, 300 + (my + 12 - 300) * u - Math.sin(u * Math.PI) * 46, 40 * (1 - u * .4)); }
    if (g.pour) { const u = (T - g.pour.t) / 600; if (u >= 1) g.pour = null; else { const im = g.pi?.k === g.pour.k ? g.pi : (g.pi = Object.assign(new Image(), { src: smVial(g.pour.k), k: g.pour.k })); if (im.naturalWidth) x.drawImage(im, px + (g.pour.x - px) * u - 14, my - 20 + (110 - my) * u, 28, 28 * im.naturalHeight / im.naturalWidth); } }
    const bo = (T - g.boom) / 1300; if (g.boom && bo < 1) { x.globalAlpha = Math.min(1, 2.4 - bo * 2.4); for (const [a, b, z] of [[0, 0, 1], [-62, 18, .7], [60, 12, .75], [8, -44, .8]]) sftDraw(x, 'puffg', px + a * (.5 + bo), my + 60 + b - bo * 34, 130 * z * (.6 + bo * .7)); x.globalAlpha = 1; }
  },
};
