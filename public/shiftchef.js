'use strict';
/* 👨‍🍳 the chef's shift: guests at the counter say what they want; tap what goes in, it cooks by itself, serve it before it burns.
   (part of game.js: `//#part shiftchef.js`; frame = shift.js; tonight's four dishes and who wants what = server/shift.js) */
const SC_TOOL = { pan: 'pan', pot: 'pot', grill: 'grill', mortar: 'mortar' }, scName = id => String(G.items[id]?.name || id);
SFTK.chef = {
  name: 'ครัวมื้อค่ำ', unit: 'เสิร์ฟแล้ว', say: 'ทำอาหารให้ทันลูกค้า', gone: 'หิวจนกลับไปแล้ว', slots: [86, 184, 284], h: 205, y1: 222, bub: 120, em: [23, 24], walk: .8, gap: 900,
  how: [['chop', 'ดูว่าลูกค้าสั่งอะไร แตะวัตถุดิบให้ครบ'], ['burner', 'อาหารสุกเองบนเตา ทำพร้อมกันได้'], ['salver', 'สุกแล้วแตะจานเพื่อเสิร์ฟ ก่อนไหม้']],
  up: [['glass', 'น้ำชาฟรี', 'ลูกค้าใจเย็นขึ้น 25%'], ['burner', 'เตาหัวที่สาม', 'ทำพร้อมกันได้ 3 อย่าง'], ['pot', 'เตาปิดเอง', 'อาหารไม่ไหม้อีกเลย']],
  desk(g) {
    g.menu = Object.fromEntries(g.X.menu.map(d => [d.id, d])); g.ings = [...new Set(g.X.menu.flatMap(d => d.in))]; g.pots = Array.from({ length: g.up > 1 ? 3 : 2 }, () => null); g.put = [];
    g.dk.innerHTML = `<div class="scPots">${g.pots.map((_, i) => `<button data-pot="${i}"><span class="scOn">${sftPic('burner', 5)}</span><span class="scT"></span><u><s></s></u><em>เตาว่าง</em></button>`).join('')}</div>
      <div class="scBd">${sftPic('chop', 3.6)}<span><small>แตะวัตถุดิบด้านล่าง</small></span><button data-clr="1">ล้าง</button></div>
      <div class="scIn">${g.ings.map((id, i) => `<button data-in="${id}" data-key="${i + 1}" class="${scName(id).length > 8 ? 'long' : ''}">${itemIco(id, 44, 38)}<b>${esc(scName(id))}</b></button>`).join('')}</div>`; bindSpr(g.dk);
    g.dk.onpointerdown = e => { const a = e.target.closest('button'); if (!a) return; e.preventDefault(); if (a.dataset.in) this.add(g, a.dataset.in, a); else if (a.dataset.pot) this.serve(g, +a.dataset.pot); else { g.put = []; FX.play('click'); this.board(g); } };
  },
  bubble: (g, c) => `<span class="scO">${itemIco(c.a, 52, 46)}</span><span class="scR">${g.menu[c.a].in.map(i => itemIco(i, 26, 22)).join('')}</span>`,
  arrive() { FX.play('pop'); },
  board(g) { const s = g.dk.querySelector('.scBd span'); s.innerHTML = g.put.length ? g.put.map(i => itemIco(i, 40, 34)).join('') : '<small>แตะวัตถุดิบด้านล่าง</small>'; bindSpr(s); g.dk.querySelectorAll('[data-in]').forEach(b => b.classList.toggle('on', g.put.includes(b.dataset.in))); },
  add(g, id, b) {
    if (g.over || !g.on) return; if (g.put.includes(id)) { g.put = g.put.filter(x => x !== id); FX.play('click'); return this.board(g); }
    if (g.full) { if (!g.pots.includes(null)) return this.no(g, 'เตาเต็ม เสิร์ฟก่อน'); }
    g.put.push(id); FX.play('step'); const L = g.X.menu.filter(d => g.put.every(i => d.in.includes(i))), d = L.find(x => x.in.length === g.put.length); this.board(g);
    if (!L.length) { g.put = []; setTimeout(() => this.board(g), 260); return this.no(g, 'ไม่มีเมนูนี้'); }
    if (d) { g.full = d; this.fire(g); }
  },
  no(g, s) { const e = g.dk.querySelector('.scBd'); e.classList.remove('no'); void e.offsetWidth; e.classList.add('no'); FX.play('fail'); sftPop(g, 200, 120, s, '#ffb3a6', 17); },
  fire(g) {   // the board goes on the first free ring; with none free it waits there
    const i = g.pots.indexOf(null); if (i < 0) { sftPop(g, 200, 120, 'เตาเต็ม รอหรือเสิร์ฟก่อน', '#ffe7b0', 16); return; } const d = g.full; g.full = null; g.put = []; this.board(g); g.pots[i] = { d, t: 0, st: 'cook' }; FX.play('sizzle');
    const e = g.dk.querySelector(`[data-pot="${i}"]`); e.className = 'cook'; e.querySelector('.scT').innerHTML = sftPic(SC_TOOL[d.by], 4.2); e.querySelector('em').textContent = scName(d.id);
  },
  serve(g, i) {
    const p = g.pots[i], e = g.dk.querySelector(`[data-pot="${i}"]`); if (!p || p.st === 'cook') return;
    if (p.st === 'ready') { const c = g.q.filter(x => x.st === 'wait' && x.a === p.d.id).sort((a, b) => a.left - b.left)[0]; if (!c) return this.no(g, 'ยังไม่มีใครสั่งจานนี้'); g.fly = [...(g.fly || []), { id: p.d.id, x: 90 + i * 110, to: c.x, t: sftNow() }]; sftDone(g, c, p.d.id); } else FX.play('click');
    g.pots[i] = null; e.className = ''; e.querySelector('.scT').innerHTML = ''; e.querySelector('em').textContent = 'เตาว่าง'; e.querySelector('s').style.transform = 'scaleX(0)'; if (g.full) this.fire(g);
  },
  tick(g, dt) {
    g.pots.forEach((p, i) => { if (!p) return; p.t += dt; const e = g.dk.querySelector(`[data-pot="${i}"]`), sec = p.d.sec, late = sec + 8;
      if (p.st === 'cook') { e.querySelector('s').style.transform = `scaleX(${Math.min(1, p.t / sec)})`; if (p.t >= sec) { p.st = 'ready'; e.className = 'ready'; e.querySelector('.scT').innerHTML = `<span class="scO">${itemIco(p.d.id, 60, 54)}</span>`; bindSpr(e); e.querySelector('em').textContent = 'แตะเพื่อเสิร์ฟ'; FX.play('ding'); } }
      else if (p.st === 'ready' && g.up < 3) { e.classList.toggle('late', p.t > late - 3); e.querySelector('s').style.transform = `scaleX(${Math.max(0, (late - p.t) / 8)})`; if (p.t >= late) { p.st = 'burnt'; e.className = 'burnt'; e.querySelector('.scT').innerHTML = sftPic('burnt', 4.2); e.querySelector('em').textContent = 'ไหม้แล้ว แตะทิ้ง'; FX.play('fail'); } } });
    const c = g.first && g.n <= 3 && g.q.find(x => x.st === 'wait'), rdy = g.pots.some(p => p?.st === 'ready'), nx = c && !g.pots.some(p => p?.d.id === c.a) && g.menu[c.a].in.find(i => !g.put.includes(i)); sftTip(c ? rdy ? 'สุกแล้ว <b>แตะจานบนเตา</b>เพื่อเสิร์ฟ' : nx ? `ลูกค้าสั่ง${esc(scName(c.a))} แตะ <b>${esc(scName(nx))}</b>` : '' : '');
    if (g.tipI !== nx) { g.tipI = nx; g.dk.querySelectorAll('[data-in]').forEach(b => b.classList.toggle('hint', b.dataset.in === nx)); }
  },
  key() { },
  draw(g, x) {
    x.save(); x.beginPath(); x.rect(0, 0, 400, 193.5); x.clip(); for (const c of g.q) sftMan(g, x, c, 214, 90); x.restore();
    for (const f of g.fly || []) { const k = (sftNow() - f.t) / 380; if (k < 1) sftDraw(x, 'plate', f.x + (f.to - f.x) * k, 236 - Math.sin(k * Math.PI) * 30 - k * 40, 44); }
    g.q.forEach(c => { if (c.st === 'wait') sftDraw(x, 'glass', c.x + 24, 203, 11); });
  },
};
