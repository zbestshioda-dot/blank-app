'use strict';
/* 🔧 the mechanic's shift: two bays, the driver tells what the car does; find the part, then fit it (bolt, fill or swap).
   (part of game.js: `//#part shiftmech.js`; frame = shift.js; what is broken = server/shift.js) */
const SM_P = {   // part: [name, how it is fitted, what the driver says]
  tyre: ['ยาง', 'bolt', ['รถเอียงไปข้างหนึ่ง วิ่งแล้วกระเทือน', 'เหยียบตะปูมา ลมอ่อนลงเรื่อยๆ']], batt: ['แบตเตอรี่', 'swap', ['บิดกุญแจแล้วเงียบ ไฟหน้าปัดไม่ติด', 'จอดทิ้งไว้หลายวัน สตาร์ทไม่ติดเลย']],
  oil: ['น้ำมันเครื่อง', 'fill', ['ไฟรูปกาน้ำมันขึ้นที่หน้าปัด', 'เครื่องเสียงแห้ง ไม่ได้ถ่ายมาเป็นปี']], bulb: ['หลอดไฟหน้า', 'swap', ['กลางคืนมองไม่เห็นทาง ไฟดับข้างหนึ่ง', 'รถคันหน้าบอกว่าไฟหน้าไม่ติด']],
  cool: ['น้ำหล่อเย็น', 'fill', ['เข็มความร้อนขึ้นสุด มีไอน้ำออกมา', 'ขับไปสักพักแล้วเครื่องร้อนจัด']], brake: ['ผ้าเบรก', 'bolt', ['เหยียบเบรกแล้วไม่ค่อยหยุด', 'เบรกทีไรเสียงดังเอี๊ยดทุกที']],
  plug: ['หัวเทียน', 'bolt', ['เครื่องสะดุด เร่งไม่ขึ้น', 'เครื่องสั่นๆ เหมือนเดินไม่ครบสูบ']], belt: ['สายพาน', 'swap', ['มีเสียงจี๊ดๆ ตอนสตาร์ท', 'หน้าเครื่องมีเสียงเสียดสี เหมือนอะไรจะขาด']], wiper: ['ที่ปัดน้ำฝน', 'swap', ['ฝนตกแล้วกระจกมัว ปัดไม่เกลี้ยง', 'ปัดน้ำฝนทีไรเป็นเส้นๆ บังตาหมด']] };
const SM_L = [['tyre', 'batt', 'oil', 'bulb'], ['cool', 'brake'], ['plug', 'belt', 'wiper'], []];
SFTK.mech = {
  name: 'อู่ซ่อมด่วน', unit: 'ซ่อมเสร็จ', say: 'ฟังอาการ หาอะไหล่ให้ถูก', gone: 'ขับไปอู่อื่นแล้ว', slots: [102, 298], h: 212, y1: 290, bub: 176, em: [23, 24.5], walk: .9, gap: 700,
  how: [['clip', 'ฟังอาการรถจากเจ้าของ'], ['toolbox', 'เลือกอะไหล่ที่น่าจะเสีย'], ['spanner', 'ขัน เติม หรือเปลี่ยนให้พอดี']],
  up: [['toolbox', 'มุมนั่งรอกาแฟฟรี', 'ลูกค้าใจเย็นขึ้น 25%'], ['spanner', 'ประแจลม', 'ขันครั้งเดียว ช่องเขียวกว้างขึ้น'], ['jack', 'เครื่องอ่านอาการรถ', 'ชี้อะไหล่ที่เสียหลัง 5 วินาที']],
  from: (g, c) => c.sx < 200 ? -90 : 490,
  desk(g) { g.parts = SM_L[0].slice(); this.grid(g); g.dk.onpointerdown = e => { const a = e.target.closest('button'); if (!a) return; e.preventDefault(); if (a.dataset.p) this.part(g, a.dataset.p, a); else if (a.dataset.act) this.key(g, true); }; const up = () => { if (SFT.cur === g) this.key(g, false); }; g.dk.addEventListener('pointerup', up); g.dk.addEventListener('pointercancel', up); },
  off() { },
  grid(g) {
    const c = g.sel; g.job = null; g.dk.innerHTML = `<div class="smSay"><small>${c ? 'เลือกอะไหล่ให้คันนี้' : 'รอรถเข้าอู่'}</small></div><div class="smG${g.parts.length < 5 ? ' two' : ''}">${g.parts.map((p, i) => `<button data-p="${p}" data-key="${i + 1}" class="${c?.did?.includes(p) ? 'ok' : ''}">${sftPic(p, 4)}<b>${SM_P[p][0]}</b></button>`).join('')}</div>`; g.hintP = '';
  },
  phase(g, ph) { if (SM_L[ph].length) { g.parts.push(...SM_L[ph]); if (!g.job) this.grid(g); sftBig(g, ph === 1 ? 'รถเข้าสองคัน' : 'อะไหล่มาเพิ่ม'); } else sftBig(g, 'รถเสียหลายจุด'); },
  enter(g, c) { c.need = c.a.split('+'); c.did = []; c.at = 0; },
  bubble: (g, c) => `<span class="smT">${c.need.map(p => `<span data-n="${p}">${SM_P[p][2][c.y]}</span>`).join('')}</span>`,
  arrive(g, c) { FX.play('pop'); if (!g.sel) { g.sel = c; if (!g.job) this.grid(g); this.ring(g); } }, pick(g, c) { if (g.job || g.sel === c) return; g.sel = c; FX.play('click'); this.grid(g); this.ring(g); },
  ring(g) { for (const c of g.q) c.el?.classList.toggle('on', c === g.sel); },
  sel(g) { g.sel = g.q.find(c => c.st === 'wait') || null; this.grid(g); this.ring(g); }, tap(g, x) { const c = g.q.find(q => q.st === 'wait' && Math.abs(q.x - x) < 90); if (c) this.pick(g, c); },
  part(g, p, b) {
    const c = g.sel; if (!c || c.st !== 'wait' || g.job || c.did.includes(p)) return;
    if (!c.need.includes(p)) { b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return sftSlip(g, c, `ไม่ใช่${SM_P[p][0]}`); }
    FX.play('ding'); const how = SM_P[p][1], J = g.job = { c, p, how, v: 0, n: how === 'swap' ? 4 : how === 'bolt' && g.up < 2 ? 2 : 1, z: how === 'bolt' ? [.5 - (g.up > 1 ? .17 : .12) + (c.i % 5 - 2) * .06, g.up > 1 ? .34 : .24] : [.66, g.up > 1 ? .26 : .2] };
    g.dk.innerHTML = `<div class="smJ" data-h="${how}"><div class="smW">${sftPic(p, 7)}${how === 'bolt' ? sftPic('spanner', 5, 'smS') : ''}</div><p>${{ bolt: 'กดตอนเข็มอยู่ในช่องเขียว', fill: 'กดค้างเพื่อเติม ปล่อยในช่องเขียว', swap: 'แตะรัวๆ เพื่อเปลี่ยนของใหม่' }[how]}</p><div class="smM"><i style="left:${J.z[0] * 100}%;width:${J.z[1] * 100}%"></i><u></u></div><button data-act="1" data-key="1" class="smB">${{ bolt: 'ขัน!', fill: 'เติม', swap: 'เปลี่ยน' }[how]}</button></div>`; if (how === 'swap') g.dk.querySelector('.smM i').remove();
  },
  key(g, down) {
    const J = g.job; if (!J || g.over) return; const hit = J.v >= J.z[0] && J.v <= J.z[0] + J.z[1], w = g.dk.querySelector('.smW');
    const nice = () => { w.classList.remove('hit'); void w.offsetWidth; w.classList.add('hit'); J.n--; if (J.n <= 0) this.fitted(g); }, bad = s => { FX.play('fail'); J.c.left -= 1.2; J.c.no = sftNow(); sftPop(g, J.c.x, 130, s, '#ffb3a6', 17); };
    if (J.how === 'bolt') { if (!down || J.stop > sftNow()) return; J.stop = sftNow() + 260; if (hit) { FX.play('bang'); nice(); } else bad('ยังไม่แน่น'); }
    else if (J.how === 'swap') { if (!down) return; FX.play('step'); J.v = 1 - (J.n - 1) / 4; nice(); }
    else if (down) J.on = 1; else if (J.on) { J.on = 0; if (hit) nice(); else { if (J.v > J.z[0]) { bad('ล้นแล้ว'); J.v = 0; } } }
  },
  fitted(g) { const { c, p } = g.job; c.did.push(p); c.el?.querySelector(`[data-n="${p}"]`)?.classList.add('ok'); g.job = null; if (c.need.every(x => c.did.includes(x))) { sftDone(g, c, c.a); } else { FX.play('chime'); this.grid(g); } },
  left(g, c) { if (g.job?.c === c) { g.job = null; this.sel(g); } },
  tick(g, dt, t) {
    const J = g.job; if (J) { const u = g.dk.querySelector('.smM u'); if (J.how === 'bolt') { if (!(J.stop > sftNow())) J.v = .5 - .5 * Math.cos(t / 1000 * (3.6 + g.ph * .35)); u.style.left = J.v * 100 + '%'; } else { if (J.how === 'fill' && J.on) { J.v = Math.min(1.02, J.v + dt * .62); if (J.v > 1) this.key(g, false); } u.style.width = Math.min(1, J.v) * 100 + '%'; } }
    const c = g.sel; if (c?.st === 'wait') { c.at += dt; const nx = c.need.find(p => !c.did.includes(p)), show = !J && (g.first && g.n <= 2 || g.up > 2 && c.at > 5) ? nx : ''; if (g.hintP !== show) { g.hintP = show; g.dk.querySelectorAll('[data-p]').forEach(b => b.classList.toggle('hint', b.dataset.p === show)); } }
    sftTip(g.first && g.n <= 2 && c ? J ? '' : `อาการนี้น่าจะเป็น <b>${SM_P[c.need.find(p => !c.did.includes(p)) || c.need[0]][0]}</b> แตะเลย` : '');
  },
  draw(g, x) {
    for (const c of g.q) {
      const im = wgImg(`bld/w_${c.car}_s`), w = 150, lift = g.job?.c === c ? 7 : 0, dir = c.st === 'in' ? c.from < c.sx : c.st === 'out' ? c.dir > 0 : c.sx < 200, y = 252, sh = c.no && sftNow() - c.no < 300 ? Math.sin(sftNow() / 25) * 2 : 0; if (!im) continue; const h = w * im.naturalHeight / im.naturalWidth;
      x.fillStyle = 'rgba(20,14,8,.26)'; x.beginPath(); x.ellipse(c.x, y - 2, w * .47, 7, 0, 0, 7); x.fill(); if (lift) sftDraw(x, 'jack', c.x - 20, y + 4, 34);
      x.save(); x.translate(c.x + sh, y - lift); if (dir) x.scale(-1, 1); x.drawImage(im, -w / 2, -h, w, h); x.restore();
      if (c.st === 'wait') { const q = { ...c, x: c.x + (c.sx < 200 ? 62 : -62) }; sftMan(g, x, q, y + 20, 74); if (g.sel === c) sftMark(x, c.x, y - h - 6); }
    }
  },
};
