'use strict';
// 👮 job mini-games (police / cashier / chef)
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part jobgames.js` line, inside game.js's wrapper)
// ------------------------------------------------------------------ job mini-games (police / cashier / chef)
// The server starts a round (energy, cooldown) and pays the score at the end; the game itself is played here.
const JG = { cur: null };
const jgRng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
function jgStop(report) {
  const g = JG.cur; if (!g) return; JG.cur = null;
  clearInterval(g.iv); cancelAnimationFrame(g.raf); if (g.off) g.off();
  if (report) send({ t: 'jg', op: 'end', k: g.k, score: g.score });
}
function jgHead(g, extra = '') { const J = G.jobGames[g.k]; return `<h2>${J.icon} ${esc(J.name)}</h2><div class="mgTop"><span>คะแนน <b id="jgS">${g.score}</b>${extra}</span><span class="tm">⏱ <b id="mgT"></b></span></div><div class="mgTimer"><u id="mgU"></u></div>`; }
function jgClock(g, secs, onEnd) {           // a countdown bar; g.end can be pulled in (wrong answers cost time)
  g.end = performance.now() + secs * 1000;
  g.iv = setInterval(() => {
    if (JG.cur !== g) return;
    const left = Math.max(0, g.end - performance.now()), t = $('#mgT'), u = $('#mgU');
    if (t) t.textContent = (left / 1000).toFixed(1); if (u) u.style.width = left / (secs * 10) + '%';
    if (!left) (onEnd || jgFinish)(g);
  }, 100);
}
const jgScore = g => {
  const s = $('#jgS'); if (s) s.textContent = g.score;
  const J = G.jobGames?.[g.k]; if (!J || g.score < J.max || g.maxT) return;   // full score: nothing more to earn, so end (when the server's time check allows it)
  const wait = Math.max(0, (J.max - 1) / J.rate * 1000 - (performance.now() - g.t0) + 300);
  g.maxT = setTimeout(() => { if (JG.cur === g) { g.endWhy = '🎉 คะแนนเต็มแล้ว! เก่งมาก'; jgFinish(g); } }, wait);
};
function jgFinish(g) {
  if (JG.cur !== g) return;
  jgStop(true); FX.play(g.score > 0 ? 'levelup' : 'fail');
  const J = G.jobGames[g.k];
  $('#mgBody').innerHTML = `<h2>${J.icon} ${esc(J.name)}</h2><div class="mgEnd"><div class="sub">${esc(g.endWhy || 'หมดเวลา!')}</div><div class="sub">คะแนน</div><div class="big">${Math.min(g.score, J.max)}<small>/${J.max}</small></div><div id="jgPay" data-k="${g.k}" class="jgPay"><small>กำลังคิดค่าแรง…</small></div></div>
    <div class="grid2"><span id="jgAgain" style="display:contents"></span>${B('ปิด', { fn: 'jgClose' })}</div>`;
  bindPanel($('#mgBody'));
  // the replay button counts down the rest before it can be pressed (it used to look ready, then nothing happened)
  const until = Date.now() + clockOff + (J.cd || 0) * 1000, cdLeft = () => Math.max(0, Math.ceil((Math.max(me.jgNext?.[g.k] || 0, until) - (Date.now() + clockOff)) / 1000));
  let last = -1; const paint = () => {
    const box = $('#jgAgain'); if (!box) return clearInterval(tm); const c = cdLeft(); if (c === last) return; last = c;
    box.innerHTML = B(c > 0 ? `⏳ พักอีก ${c} วิ` : `🔁 เล่นอีกรอบ ⚡${Math.ceil(J.energy * (G.energyMul || 1))}`, { fn: 'jgGo', k: g.k }, 'primary', c > 0); bindPanel(box);
  }, tm = setInterval(paint, 250); paint();
}
FN.gLink = gLinkOpen;
FN.kHelp = () => popup('🍳 <b>วิธีทำอาหาร</b><br>1. เลือกเมนู กด 🔥 ทำ (ของไม่ครบกด 🛒 ซื้อที่ขาด)<br>2. เดินไป 🧺 ตู้วัตถุดิบ หยิบของ<br>3. 🔪 เขียง / 🍳 กระทะ: ยืนรอจนเสร็จ · 🍲 หม้อ / 🔥 เตาย่าง: สุกเอง แต่ทิ้งนานจะไหม้<br>4. วางที่ 🍽️ โต๊ะจัดจาน แล้วยกไปเสิร์ฟที่เคาน์เตอร์<br>อาหารขายได้แพงกว่าวัตถุดิบหลายเท่า', [['เข้าใจแล้ว', 'primary', () => {}]], 60000);
FN.kBuy = m => { for (const [item, qty] of m.l || []) send({ t: 'act', st: m.st, a: 'buy', item, qty }); };   // 🍳 kitchen: buy every missing ingredient of a dish in one tap
FN.qPin = () => { const v = ($('#qPinIn')?.value || '').trim(); if (!/^\d{4,8}$/.test(v)) return toast('PIN ต้องเป็นตัวเลข 4-8 หลัก', '🔑', false); if (confirm(`จำไว้นะ: ID ${me.qid} · PIN ${v}`)) send({ t: 'qpin', pin: v }); };
FN.adReward = () => adReward();
FN.confirmSell = m => popup('💰 ขายบ้านคืนโครงการ? เฟอร์นิเจอร์และสวนจะหายไปด้วย (ได้เงินคืนบางส่วน)', [['ขายเลย', 'warn', () => send({ t: 'act', st: m.st, a: 'sell' })], ['ยกเลิก', '', () => { }]]);
FN.jgGo = m => send({ t: 'jg', op: 'start', k: m.k });
FN.jgClose = () => { jgStop(true); mgClose(); };
function jgOpen(k, seed) {
  mgStop(); jgStop(false); $('#mg').classList.remove('hidden'); FX.play('work', k);
  $('#mgBody').scrollTop = 0;
  const g = JG.cur = { k, score: 0, r: jgRng(seed), t0: performance.now() };
  ({ spot: jgSpot, shoot: jgShoot, cash: jgCash, slice: jgSlice, type: jgType, stock: jgStock, vend: jgVend, mix: jgMix, ...WG })[k]?.(g);   // WG: workgames.js
}
function jgPaid(m) {   // the server worked out the pay: the real number on the end card (it said "about X+" before)
  const el = $('#jgPay'), J = G.jobGames?.[m.k]; if (!el || el.dataset.k !== m.k) return toast(m.pay > 0 ? `${J?.name}: ค่าแรง ${money(m.pay)}` : `${J?.name}: รอบนี้ยังไม่ได้คะแนน ลองใหม่นะ`, J?.icon, m.pay > 0);
  el.innerHTML = m.pay > 0 ? `<b>+${money(m.pay)}</b>${m.row ? `<small>${esc(m.row)}</small>` : m.more ? '<small>🔥 เล่นต่อทันที ค่าแรงรอบหน้า +5% (สูงสุด +25%)</small>' : ''}` : `<small>${m.score > 0 ? 'วันนี้ได้เงินจากเกมนี้ครบแล้ว' : 'รอบนี้ยังไม่ได้คะแนน ลองใหม่นะ'}</small>`;
}
const jgPick = (g, a) => a[Math.floor(g.r() * a.length)];
function jgCombo(g) {   // quick hands chain: each hit within 1.6 s of the last adds to the combo; every 5 in a row = +1 point and +2 s
  const t = performance.now(); g.cb = t - (g.cbT || 0) < 1600 ? (g.cb || 0) + 1 : 1; g.cbT = t;
  if (g.cb % 5 === 0) { g.score++; g.end += 2000; FX.play('chime'); if (g.cb <= 10 || g.cb % 25 === 0) toast(`⚡ คอมโบ x${g.cb}! +1 คะแนน +2 วิ`, '⚡'); }
}

// 🔍 spot the difference: the same crowd twice; in the right picture one person is someone else - that's the thief
function jgSpot(g) {
  const CROWD = ['🧑', '👩', '🧔', '👵', '👴', '👱', '👧', '👦', '👲', '🧕', '👮', '🤵', '👷', '💂', '👸', '🤠'];   // no two may look the same (👨 and 🧑 are one picture in the game's icons): tools/jgicons.test.js
  g.round = 0;
  const next = () => {
    if (JG.cur !== g) return;
    if (g.round >= 8) { g.endWhy = 'จับโจรครบทุกภาพ เก่งมาก!'; return jgFinish(g); }
    const n = g.round < 3 ? 16 : g.round < 6 ? 20 : 24, L = Array.from({ length: n }, () => jgPick(g, CROWD)), i = Math.floor(g.r() * n), R = L.slice();
    do R[i] = jgPick(g, CROWD); while (R[i] === L[i]);
    const grid = (a, side) => `<div class="jgGrid">${a.map((e, j) => side === 'l' ? `<span>${e}</span>` : `<button data-s="r" data-j="${j}">${e}</button>`).join('')}</div>`;
    $('#mgBody').innerHTML = jgHead(g, ` · ภาพ ${g.round + 1}/8`) + `<div class="sub">แตะคนที่ต่างในภาพที่ 2 = โจรปลอมตัว! (แตะผิด -4 วิ)</div><div class="jgPair">${grid(L, 'l')}${grid(R, 'r')}</div>`;
    g.shown = performance.now();
    $('#mgBody').querySelectorAll('[data-j]').forEach(b => b.onclick = () => {
      const ok = b.dataset.s === 'r' && +b.dataset.j === i;
      if (ok) { b.classList.add('ok'); g.score++; g.round++; jgScore(g); FX.play('ding'); const q = performance.now() - (g.shown || 0) < 4000; if (q) { g.end += 2000; toast('⚡ จับไว! +2 วิ', '🔍'); } setTimeout(next, 350); }
      else { b.classList.add('bad'); g.end -= 4000; FX.play('fail'); if (navigator.vibrate) navigator.vibrate(40); }
    });
  };
  jgClock(g, 45); next();
}

// 🎯 target practice: targets pop up, tap them; cardboard citizens must not be shot
function jgShoot(g) {
  $('#mgBody').innerHTML = jgHead(g) + `<div class="sub">แตะเป้า 🎯 ให้ไว (+1) · เป้าทอง ⭐ (+3) · ห้ามยิงป้ายพลเมือง 🙋 (-2) · ยิ่งนานเป้ายิ่งไว</div><canvas id="jgC" class="jgCan" width="400" height="300"></canvas>`;
  const c = $('#jgC'), x = c.getContext('2d'), T = [], fx = [];
  let spawn = 0, last = performance.now(), aim = null;
  const hit = e => {
    const r = c.getBoundingClientRect(), px = (e.clientX - r.left) * c.width / r.width, py = (e.clientY - r.top) * c.height / r.height; aim = [px, py, performance.now()];
    FX.play('chop');
    for (let i = T.length - 1; i >= 0; i--) { const t = T[i]; if (Math.hypot(px - t.x, py - t.y) < t.r) { T.splice(i, 1);
      if (t.civ) { g.score = Math.max(0, g.score - 2); FX.play('fail'); fx.push([t.x, t.y, '-2', '#ff5a4a', performance.now()]); if (navigator.vibrate) navigator.vibrate(60); }
      else if (t.gold) { g.score += 3; FX.play('coin'); fx.push([t.x, t.y, '⭐ +3', '#ffd700', performance.now()]); }
      else { g.score++; FX.play('ding'); fx.push([t.x, t.y, '+1', '#ffe14d', performance.now()]); }
      jgScore(g); return; } }
  };
  c.addEventListener('pointerdown', hit);
  const loop = now => {
    if (JG.cur !== g) return;
    const dt = Math.min(.05, (now - last) / 1000); last = now; spawn -= dt;
    if (spawn <= 0) { spawn = .45 + g.r() * .45; const el = (now - g.t0) / 1000, gold = g.r() < .08; T.push({ x: 40 + g.r() * 320, y: 50 + g.r() * 210, r: gold ? 20 : 26, civ: !gold && g.r() < .22, gold, born: now, life: (gold ? 800 : 1100 + g.r() * 700) * Math.max(.6, 1 - el / 60) }); }
    x.fillStyle = '#5b3a22'; x.fillRect(0, 0, 400, 300); x.fillStyle = '#7a5130'; for (let i = 0; i < 400; i += 50) x.fillRect(i, 0, 3, 300);
    x.fillStyle = '#c9a26a'; x.fillRect(0, 270, 400, 30);
    for (let i = T.length - 1; i >= 0; i--) {
      const t = T[i], age = now - t.born; if (age > t.life) { T.splice(i, 1); continue; }
      const s = Math.min(1, age / 150, (t.life - age) / 150);
      x.save(); x.translate(t.x, t.y); x.scale(1, s);
      if (t.civ) { x.font = '44px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🙋', 0, 0); }
      else for (const [rr, col] of t.gold ? [[20, '#fff6c0'], [15, '#ffc800'], [9, '#fff6c0'], [4, '#ffc800']] : [[26, '#fff'], [20, '#e53b2c'], [13, '#fff'], [6, '#e53b2c']]) { x.fillStyle = col; x.beginPath(); x.arc(0, 0, rr, 0, 7); x.fill(); }
      x.restore();
    }
    for (let i = fx.length - 1; i >= 0; i--) { const [fx0, fy, tx, col, t0] = fx[i], k = (now - t0) / 600; if (k > 1) { fx.splice(i, 1); continue; } x.globalAlpha = 1 - k; x.fillStyle = col; x.font = '700 22px sans-serif'; x.textAlign = 'center'; x.fillText(tx, fx0, fy - 30 * k); x.globalAlpha = 1; }
    if (aim && now - aim[2] < 250) { x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(aim[0], aim[1], 14, 0, 7); x.moveTo(aim[0] - 20, aim[1]); x.lineTo(aim[0] + 20, aim[1]); x.moveTo(aim[0], aim[1] - 20); x.lineTo(aim[0], aim[1] + 20); x.stroke(); }
    g.raf = requestAnimationFrame(loop);
  };
  g.off = () => c.removeEventListener('pointerdown', hit);
  jgClock(g, 30); g.raf = requestAnimationFrame(loop);
}

// 🍸 bartender: an order comes in; tap the ingredients in the recipe's order (the shelf is shuffled every order). Wrong: -3 s, start the glass again
function jgMix(g) {
  const R = G.bar.recipes, SH = G.bar.shelf;
  const next = () => {
    if (JG.cur !== g) return;
    if (g.score >= 12) { g.endWhy = 'เสิร์ฟครบ 12 ออเดอร์ ลูกค้าติดใจ!'; return jgFinish(g); }
    const [name, icon, need] = jgPick(g, R), shelf = SH.slice().sort(() => g.r() - .5), face = jgPick(g, ['🧑', '👩', '🧔', '👱', '👵', '🧕']);
    let got = 0; const t0 = performance.now();
    const paint = () => {
      $('#mgBody').innerHTML = jgHead(g, ` · ออเดอร์ ${g.score + 1}/12`) + `<div class="sub">${face} ขอ <b>${icon} ${esc(name)}</b> หนึ่งแก้ว!</div>
        <div style="text-align:center;font-size:26px;margin:6px 0">${need.map((e, i) => `<span style="opacity:${i < got ? 1 : .35};margin:0 4px">${i < got ? '✅' : ''}${e}</span>`).join('➜')}</div>
        <div class="sub" style="text-align:center">🥃 แก้ว: ${need.slice(0, got).join(' ') || '(ว่าง)'} · แตะตามลำดับซ้ายไปขวา (ผิด -3 วิ)</div>
        <div class="jgGrid">${shelf.map(e => `<button data-e="${e}">${e}</button>`).join('')}</div>`;
      $('#mgBody').querySelectorAll('[data-e]').forEach(b => b.onclick = () => {
        if (JG.cur !== g) return;
        if (b.dataset.e === need[got]) { got++; FX.play('ding'); if (got >= need.length) { g.score++; const tip = performance.now() - t0 < 5000; if (tip) { g.end += 3000; toast('💰 เสิร์ฟไว ลูกค้าให้ทิป! +3 วิ', '🍸'); } jgScore(g); FX.play('chime'); return setTimeout(next, 300); } paint(); }
        else { got = 0; g.end -= 3000; FX.play('fail'); if (navigator.vibrate) navigator.vibrate(40); paint(); }
      });
    };
    paint();
  };
  jgClock(g, 50); next();
}
// 🧾 cashier: add up the basket, see what the customer paid with, pick the right change
function jgCash(g) {
  const GOODS = [['💧', 'น้ำดื่ม', 10], ['🍞', 'ขนมปัง', 25], ['🥛', 'นมกล่อง', 15], ['🍜', 'บะหมี่กึ่งฯ', 7], ['🥚', 'ไข่ 10 ฟอง', 45], ['🍱', 'ข้าวกล่อง', 39], ['☕', 'กาแฟเย็น', 30], ['🧼', 'สบู่', 22], ['🍫', 'ช็อกโกแลต', 20], ['🍌', 'กล้วย', 18], ['🧃', 'น้ำผลไม้', 12], ['🍦', 'ไอศกรีม', 16]];
  const FACES = ['🧑', '👩', '👵', '👴', '🧔', '👧', '👦', '🧕'];
  const next = () => {
    if (JG.cur !== g) return;
    if (g.score >= 10) { g.endWhy = 'คิดเงินครบ 10 คน ไม่มีผิดเลย!'; return jgFinish(g); }
    const n = 1 + Math.floor(g.r() * 3) + (g.score >= 4 ? 1 : 0), items = Array.from({ length: n }, () => jgPick(g, GOODS)), total = items.reduce((t, i) => t + i[2], 0);
    const paid = [20, 50, 100, 500, 1000].find(v => v >= total + 1 && g.r() < .7) || [50, 100, 500, 1000].find(v => v > total);
    const ans = paid - total, opts = new Set([ans]);
    while (opts.size < 4) { const d = jgPick(g, [-10, -5, -3, -2, -1, 1, 2, 3, 5, 10, 20]); if (ans + d > 0) opts.add(ans + d); }
    $('#mgBody').innerHTML = jgHead(g, ` · ลูกค้า ${g.score + 1}/10`) + `<div class="jgCash"><div class="cust">${jgPick(g, FACES)}<small>"คิดเงินด้วยครับ"</small></div>
      <div class="bill">${items.map(i => `<div><span>${i[0]} ${i[1]}</span><b>${i[2]} LC</b></div>`).join('')}<div class="paid"><span>ลูกค้าจ่าย</span><b>💵 ${paid} LC</b></div></div></div>
      <div class="sub">ต้องทอนเงินเท่าไหร่? (ตอบผิด -5 วิ)</div><div class="mgAns">${[...opts].sort(() => g.r() - .5).map(v => `<button data-v="${v}">${v} LC</button>`).join('')}</div>`;
    $('#mgBody').querySelectorAll('[data-v]').forEach(b => b.onclick = () => {
      if (+b.dataset.v === ans) { b.classList.add('ok'); g.score++; g.st = (g.st || 0) + 1; g.end += g.st % 3 ? 1500 : 4500; if (!(g.st % 3)) toast(`🔥 ทอนถูก ${g.st} คนติด! +3 วิ`, '🧾'); jgScore(g); FX.play('coin'); setTimeout(next, 300); }
      else { b.classList.add('bad'); g.st = 0; g.end -= 5000; FX.play('fail'); if (navigator.vibrate) navigator.vibrate(40); }
    });
  };
  jgClock(g, 60); next();
}

// 🔪 slice the fruit and vegetables: they are thrown up from below, swipe across them; never cut a bomb
function jgSlice(g) {
  $('#mgBody').innerHTML = jgHead(g) + `<div class="sub">ปาดนิ้วผ่านผักผลไม้ให้ขาด (+1) · ฟันทีเดียว 3 ลูกขึ้นไป = คอมโบ! · ห้ามฟันระเบิด 💣 (-5 และเสียเวลา)</div><canvas id="jgC" class="jgCan" width="400" height="440" style="touch-action:none"></canvas>`;
  const c = $('#jgC'), x = c.getContext('2d'), W = 400, H = 440, F = [], parts = [], trail = [], pops = [], stains = [];
  const KINDS = [['🍉', '#e8435a'], ['🍍', '#f5c542'], ['🍎', '#e33b2e'], ['🍊', '#f59a23'], ['🥕', '#f08a24'], ['🥦', '#5fae3a'], ['🍆', '#8a4fb3'], ['🥒', '#6dbb45'], ['🍅', '#e2452f'], ['🍌', '#f2d64b'], ['🥥', '#efe9de'], ['🍋', '#f4e04d'], ['🍇', '#7b4bb0'], ['🌽', '#f2c94c'], ['🍑', '#f7a07a'], ['🥭', '#f6b73c']];
  const SPR = {}, sprite = e => { if (SPR[e]) return SPR[e]; const s = document.createElement('canvas'); s.width = s.height = 80; const q = s.getContext('2d'); q.font = '60px serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(e, 40, 44); return SPR[e] = s; };
  let next = 0, last = performance.now(), down = false, swipeN = 0, shake = 0;
  const t0 = performance.now();
  const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  const segHit = (ax, ay, bx, by, px, py, r) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)); return Math.hypot(ax + dx * t - px, ay + dy * t - py) < r; };
  const cut = (ax, ay, bx, by) => {
    if (JG.cur !== g || Math.hypot(bx - ax, by - ay) < 4) return;
    for (let i = F.length - 1; i >= 0; i--) {
      const f = F[i]; if (!segHit(ax, ay, bx, by, f.x, f.y, f.r)) continue;
      F.splice(i, 1); const ang = Math.atan2(by - ay, bx - ax), now0 = performance.now();
      if (f.bomb) {
        g.score = Math.max(0, g.score - 5); g.end -= 3000; shake = 1; FX.play('fail'); if (navigator.vibrate) navigator.vibrate(150);
        pops.push([f.x, f.y, '💥 -5', '#ff5a4a', now0]); for (let k = 0; k < 30; k++) { const a = Math.random() * 7, v = 80 + Math.random() * 260; parts.push({ juice: k % 2 ? '#ffb347' : '#555', x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .7, r: 3 + Math.random() * 4 }); }
        jgScore(g); continue;
      }
      g.score++; swipeN++; FX.play('chop'); if (navigator.vibrate) navigator.vibrate(15);
      for (const sd of [-1, 1]) parts.push({ half: sd, e: f.e, x: f.x, y: f.y, vx: f.vx + Math.cos(ang + Math.PI / 2) * sd * 80, vy: Math.min(f.vy, 0) * .3 + Math.sin(ang + Math.PI / 2) * sd * 80 - 40, rot: 0, vr: sd * 3, ang, life: 1.6 });
      for (let k = 0; k < 16; k++) { const a = Math.random() * 7, v = 50 + Math.random() * 170; parts.push({ juice: f.col, x: f.x, y: f.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, life: .45 + Math.random() * .4, r: 2 + Math.random() * 3.5 }); }
      stains.push([f.x, f.y, f.col, now0, Math.random() * 7]); if (stains.length > 14) stains.shift();
      if (swipeN === 3) { g.score += 2; pops.push([f.x, f.y - 34, 'คอมโบ! +2', '#ffe14d', now0]); FX.play('coin'); }
      else if (swipeN > 3) { g.score++; pops.push([f.x, f.y - 34, `คอมโบ x${swipeN}! +1`, '#ffe14d', now0]); }
      else pops.push([f.x, f.y, '+1', '#ffffff', now0]);
      jgScore(g);
    }
  };
  const pd = e => { e.preventDefault(); c.setPointerCapture?.(e.pointerId); down = true; swipeN = 0; trail.length = 0; trail.push([...pos(e), performance.now()]); };
  const pm = e => { if (!down) return; e.preventDefault(); const p = pos(e), q = trail[trail.length - 1]; if (q) cut(q[0], q[1], p[0], p[1]); trail.push([...p, performance.now()]); if (trail.length > 24) trail.shift(); };
  const pu = () => { down = false; };
  c.addEventListener('pointerdown', pd); c.addEventListener('pointermove', pm); c.addEventListener('pointerup', pu); c.addEventListener('pointercancel', pu);
  g.off = () => { c.removeEventListener('pointerdown', pd); c.removeEventListener('pointermove', pm); c.removeEventListener('pointerup', pu); c.removeEventListener('pointercancel', pu); };
  const throwWave = () => {
    const el = (performance.now() - t0) / 1000, n = 1 + Math.floor(g.r() * (el > 12 ? 4 : 3));
    for (let i = 0; i < n; i++) {
      const bomb = el > 4 && g.r() < .13, k = jgPick(g, KINDS), x0 = 50 + g.r() * (W - 100);
      F.push({ e: bomb ? '💣' : k[0], col: k[1], bomb, x: x0, y: H + 30, vx: (W / 2 - x0) * (.25 + g.r() * .5) + (g.r() - .5) * 60, vy: -(560 + g.r() * 120), r: 26, rot: 0, vr: (g.r() - .5) * 5 });
    }
    FX.play('whoosh');
  };
  const draw = now0 => {
    if (JG.cur !== g) return;
    g.raf = requestAnimationFrame(draw);
    const dt = Math.min(.05, (now0 - last) / 1000); last = now0;
    if (now0 > next) { throwWave(); next = now0 + 900 + g.r() * 700 - Math.min(400, (now0 - t0) / 60); }
    for (let i = F.length - 1; i >= 0; i--) { const f = F[i]; f.vy += 620 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; if (f.y > H + 60 && f.vy > 0) F.splice(i, 1); }
    for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.vr) p.rot += p.vr * dt; if (p.life <= 0 || p.y > H + 80) parts.splice(i, 1); }
    x.save();
    if (shake > 0) { x.translate((Math.random() - .5) * 10 * shake, (Math.random() - .5) * 10 * shake); shake = Math.max(0, shake - dt * 2.5); }
    // the chopping board
    const bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#c98f55'); bg.addColorStop(1, '#a8703b'); x.fillStyle = bg; x.fillRect(-10, -10, W + 20, H + 20);
    x.strokeStyle = 'rgba(90,50,20,.22)'; x.lineWidth = 2; for (let yy = 18; yy < H; yy += 34) { x.beginPath(); x.moveTo(0, yy); x.bezierCurveTo(W * .3, yy + 6, W * .7, yy - 6, W, yy + 3); x.stroke(); }
    for (const [sx, sy, col, st, a] of stains) { const al = Math.max(0, 1 - (now0 - st) / 6000); if (!al) continue; x.globalAlpha = al * .35; x.fillStyle = col; x.beginPath(); x.ellipse(sx, sy, 26, 15, a, 0, 7); x.fill(); x.globalAlpha = 1; }
    for (const f of F) {
      x.save(); x.translate(f.x, f.y); x.rotate(f.rot); x.drawImage(sprite(f.e), -38, -40, 76, 76);
      if (f.bomb) { const fl = (now0 / 70 | 0) % 2; x.fillStyle = fl ? '#ffe14d' : '#ff7a1a'; x.beginPath(); x.arc(17, -27, 5 + fl * 2, 0, 7); x.fill(); }
      x.restore();
    }
    for (const p of parts) {
      if (p.half) { x.save(); x.translate(p.x, p.y); x.rotate(p.ang); x.beginPath(); x.rect(-50, p.half < 0 ? -50 : 0, 100, 50); x.clip(); x.rotate(-p.ang + p.rot); x.globalAlpha = Math.min(1, p.life * 2); x.drawImage(sprite(p.e), -38, -40, 76, 76); x.restore(); x.globalAlpha = 1; }
      else { x.globalAlpha = Math.min(1, p.life * 2.5); x.fillStyle = p.juice; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill(); x.globalAlpha = 1; }
    }
    // the blade's trail
    const tr = trail.filter(q => now0 - q[2] < 140);
    if (tr.length > 1) { for (const [w, col] of [[11, 'rgba(160,220,255,.35)'], [5, 'rgba(255,255,255,.95)']]) { x.strokeStyle = col; x.lineCap = 'round'; x.lineJoin = 'round'; x.lineWidth = w; x.beginPath(); tr.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke(); } }
    for (let i = pops.length - 1; i >= 0; i--) { const [px, py, txt, col, st] = pops[i], k = (now0 - st) / 900; if (k > 1) { pops.splice(i, 1); continue; }
      x.globalAlpha = 1 - k; x.font = "800 22px 'Kodchasan',sans-serif"; x.textAlign = 'center'; x.lineWidth = 4; x.strokeStyle = 'rgba(0,0,0,.6)'; x.strokeText(txt, px, py - k * 40); x.fillStyle = col; x.fillText(txt, px, py - k * 40); x.globalAlpha = 1; }
    x.restore();
  };
  g.raf = requestAnimationFrame(draw);
  jgClock(g, 40);
}
// ⌨️ office: type the line from the template exactly as shown (a quote, an invoice, a memo...)
function jgType(g) {
  const N = () => Math.floor(g.r() * 900 + 100), M = () => (Math.floor(g.r() * 90 + 10) * 100).toLocaleString();
  const T = [() => `ใบเสนอราคาเลขที่ ${N()}`, () => `ยอดรวม ${M()} LC`, () => `เรียน ผู้จัดการฝ่ายขาย`, () => `ประชุมวันจันทร์ ${Math.floor(g.r() * 5 + 9)}.00 น.`, () => `ใบแจ้งหนี้ INV-${N()}`,
    () => `ส่งของภายใน ${Math.floor(g.r() * 6 + 2)} วัน`, () => `จึงเรียนมาเพื่อโปรดทราบ`, () => `ขอแสดงความนับถือ`, () => `รหัสพนักงาน TT${N()}`, () => `ห้องประชุม ${Math.floor(g.r() * 4 + 1)}0${Math.floor(g.r() * 9 + 1)}`,
    () => `อนุมัติงบ ${M()} LC`, () => `ลูกค้า บริษัท สยามรุ่ง จำกัด`, () => `โทร 02-${N()}-${N()}0`, () => `รายงานยอดขายไตรมาส ${Math.floor(g.r() * 4 + 1)}`, () => `กำหนดส่ง ${Math.floor(g.r() * 28 + 1)} มีนาคม`];
  const norm = v => v.replace(/\s+/g, ' ').trim();
  let want = '';
  const next = () => {
    if (JG.cur !== g) return;
    if (g.score >= 12) { g.endWhy = 'พิมพ์ครบ 12 บรรทัด เป๊ะทุกตัว!'; return jgFinish(g); }
    want = jgPick(g, T)();
    if (JG_TILES) return tiles();
    $('#mgBody').innerHTML = jgHead(g, ` · บรรทัด ${g.score + 1}/12`) + `<div class="jgDoc"><small>📄 ต้นแบบ</small><b>${esc(want)}</b></div>
      <div class="sub">🖥️ พิมพ์ให้ตรงต้นแบบทุกตัวอักษร (ถูกแล้วไปบรรทัดต่อไปเอง)</div><input id="jgIn" class="jgIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="พิมพ์ตรงนี้...">
      <div class="grid2" style="margin-top:6px">${B('⏭️ ข้าม (-5 วิ)', { fn: 'jgTypeSkip' })}</div>`;
    bindPanel($('#mgBody'));
    const inp = $('#jgIn'); inp.focus();
    inp.oninput = () => {
      const v = norm(inp.value), ok = v === norm(want);
      inp.classList.toggle('bad', !norm(want).startsWith(v));
      if (ok) { g.score++; jgScore(g); FX.play('coin'); inp.disabled = true; inp.classList.add('ok'); setTimeout(next, 250); }
    };
  };
  // 📱 phones: typing Thai on a phone keyboard was a chore, so the line comes as word tiles (plus 2 decoys) to tap in order
  const words = t => { const seg = window.Intl?.Segmenter ? [...new Intl.Segmenter('th', { granularity: 'word' }).segment(t)].map(x => x.segment) : t.split(/(\s+)/), out = [];
    for (const w of seg) { if (!w.trim()) { if (out.length) out[out.length - 1] += w; continue; } out.push(w); }
    while (out.length > 6) { let k = 0; for (let i = 1; i < out.length - 1; i++) if (out[i].length + out[i + 1].length < out[k].length + out[k + 1].length) k = i; out.splice(k, 2, out[k] + out[k + 1]); }
    return out; };
  const tiles = () => {
    const need = words(want), decoy = words(jgPick(g, T)()).filter(w => !need.includes(w)).slice(0, 2), deck = [...need, ...decoy].map((w, i) => [w, i]).sort(() => g.r() - .5);
    let got = 0;
    const paint = () => {
      $('#mgBody').innerHTML = jgHead(g, ` · บรรทัด ${g.score + 1}/12`) + `<div class="jgDoc"><small>📄 ต้นแบบ</small><b>${esc(want)}</b></div>
        <div class="jgDoc" style="min-height:30px"><small>🖥️ หน้าจอ</small><b>${esc(need.slice(0, got).join('')) || '<span style="opacity:.4">แตะคำเรียงตามต้นแบบ</span>'}</b></div>
        <div class="sub">แตะคำเรียงจากซ้ายไปขวา · มีคำหลอกปนมา 2 คำ (ผิด -2 วิ)</div><div class="mgAns">${deck.map(([w, i]) => `<button data-i="${i}" ${i < need.length && i < got ? 'disabled style="opacity:.25"' : ''}>${esc(w.trim())}</button>`).join('')}</div>`;
      $('#mgBody').querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
        if (JG.cur !== g) return; const i = +b.dataset.i;
        if (i === got || i < need.length && need[i] === need[got]) { got++; FX.play('ding'); if (got >= need.length) { g.score++; jgScore(g); FX.play('coin'); return setTimeout(next, 250); } paint(); }
        else { b.classList.add('bad'); g.end -= 2000; FX.play('fail'); if (navigator.vibrate) navigator.vibrate(40); setTimeout(() => b.classList.remove('bad'), 300); }
      });
    };
    paint();
  };
  FN.jgTypeSkip = () => { if (JG.cur !== g) return; g.end -= 5000; FX.play('fail'); next(); };
  jgClock(g, 75); next();
}
const JG_TILES = matchMedia('(pointer: coarse)').matches;   // touch screens get the word tiles in the office typing game
// 📦 convenience store: take items out of the box one by one and put each on the empty spot of the shelf that shows it
function jgStock(g) {
  const ROWS = [['🥤 เครื่องดื่ม', ['🥤', '🍵', '🥛', '💧']], ['🍪 ขนม', ['🍪', '🍫', '🍬', '🥨']], ['🧴 ของใช้', ['🧴', '🧻', '🧼', '🪥']]];
  let slots = [], cur = null;
  const fresh = () => { slots = ROWS.map(([, ic]) => Array.from({ length: 6 }, () => ({ ic: jgPick(g, ic), full: g.r() < .4 }))); };
  const draw = () => {
    const empty = slots.flat().filter(s => !s.full);
    if (!empty.length) { fresh(); return draw(); }
    if (!cur || !empty.some(s => s.ic === cur)) cur = jgPick(g, empty).ic;
    $('#mgBody').innerHTML = jgHead(g) + `<div class="sub">หยิบของจากลังแล้วแตะช่องว่างบนชั้นที่มีรูปตรงกัน (วางผิด -3 วิ)</div>
      <div class="jgShelf">${slots.map((r, i) => `<div class="lbl">${ROWS[i][0]}</div><div class="row">${r.map((s, j) => `<button data-s="${i}_${j}" class="${s.full ? 'full' : ''}">${s.ic}</button>`).join('')}</div>`).join('')}</div>
      <div class="jgBoxIt">📦 ลังสินค้า → <b>${cur}</b></div>`;
    $('#mgBody').querySelectorAll('[data-s]').forEach(b => b.onclick = () => {
      const [i, j] = b.dataset.s.split('_').map(Number), s = slots[i][j]; if (s.full) return;
      if (s.ic === cur) { s.full = true; cur = null; g.score++; jgCombo(g); jgScore(g); FX.play('coin'); draw(); }
      else { b.classList.add('bad'); g.cb = 0; g.end -= 3000; FX.play('fail'); if (navigator.vibrate) navigator.vibrate(40); setTimeout(() => b.classList.remove('bad'), 300); }
    });
  };
  fresh(); jgClock(g, 45); draw();
}
// 🥤 merchant: unload the truck into vending machines around town - pick a drink from a crate, drop it in a column that sells it
// art: public/assets/vend/*.webp (tools/cut_vend.py); a waiting customer wants one drink - fill its column for +1
function jgVend(g) {
  const DR = ['🥤', '🧃', '☕', '💧', '🍵', '🥛'], SPOTS = ['หน้าสถานีตำรวจ', 'ป้ายรถเมล์', 'หน้าโรงพยาบาล', 'ทางเดินริมหาด'], V = 'assets/vend/', Q = '?v=1';
  const ic = (d, cls = 'vdI') => `<b class="${cls}" style="background-position:${DR.indexOf(d) * 20}% 0"></b>`;
  let cols = [], hold = null, n = 0, cu = 0, want = null, busy = false;
  const pick = () => { const o = cols.filter(c => c.c < 5).map(c => c.d); want = o.length ? o[Math.floor(g.r() * o.length)] : null; cu = (cu + 1) % 4; };
  const fresh = () => { n++; busy = false; const k = [...DR].sort(() => g.r() - .5).slice(0, 4), d = [...k, ...k].sort(() => g.r() - .5); cols = d.map(x => ({ d: x, c: Math.floor(g.r() * 4) })); pick(); };
  const draw = () => {
    const done = cols.every(c => c.c >= 5);
    if (done && !busy) { busy = true; g.score += 3; jgScore(g); FX.play('chime'); setTimeout(() => { if (JG.cur === g && g.end > performance.now()) { fresh(); draw(); } }, 800); }
    const kinds = [...new Set(cols.map(c => c.d))], sp = (n - 1) % SPOTS.length;
    $('#mgBody').innerHTML = jgHead(g, ` · ตู้ที่ ${n}`) + `<div class="sub">🚚 ตู้${SPOTS[sp]} · หยิบจากลัง แล้วแตะช่องที่ขายเครื่องดื่มนั้น (ผิด -2 วิ) · เติมตู้เต็ม +3 · ทำตามที่ลูกค้าอยากได้ +1</div>
      <div class="vdStage" style="background-image:url(${V}spot${sp}.webp${Q})">
        <div class="vdMac" style="background-image:url(${V}machine.webp${Q});background-position:${done ? 100 : 0}% 0">${done ? '<em>✨ เต็มตู้!</em>' : `<div class="jgVend">${cols.map((c, i) => `<button data-c="${i}" class="${c.c >= 5 ? 'full' : ''}${want === c.d && c.c < 5 ? ' want' : ''}"><i style="opacity:${.3 + c.c * .14}">${ic(c.d)}</i><u>${[0, 1, 2, 3, 4].map(k => `<s${k < c.c ? ' class="on"' : ''}></s>`).join('')}</u></button>`).join('')}</div>`}</div>
        ${want && !done ? `<div class="vdCu" style="background-image:url(${V}customers.webp${Q});background-position:${cu * 100 / 3}% 0">${ic(want, 'vdI vdW')}</div>` : ''}
      </div>
      <div class="jgCrates">${kinds.map(d => `<button data-d="${d}" class="${hold === d ? 'on' : ''}"><b class="vdC" style="background-position:${DR.indexOf(d) * 20}% 0"></b></button>`).join('')}</div>
      ${hold ? '' : '<div class="sub">👆 แตะลังเพื่อหยิบเครื่องดื่ม</div>'}`;
    $('#mgBody').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { hold = b.dataset.d; FX.play('click'); draw(); });
    $('#mgBody').querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const c = cols[+b.dataset.c]; if (!hold || busy) return;
      if (c.d === hold && c.c < 5) {
        c.c++; g.score++; jgCombo(g); FX.play('coin');
        if (want === c.d && !cols.some(x => x.d === want && x.c < 5)) { g.score++; FX.play('chime'); pick(); }
        jgScore(g); if (c.c >= 5 || !cols.some(x => x.d === hold && x.c < 5)) hold = null; draw();
      } else { b.classList.add('bad'); g.cb = 0; g.end -= 2000; FX.play('fail'); if (navigator.vibrate) navigator.vibrate(40); setTimeout(() => b.classList.remove('bad'), 300); }
    });
  };
  fresh(); jgClock(g, 50); draw();
}
// the boxes that start them, shown in the police / store / kitchen panels
function jgBox(k, note) {
  const J = G.jobGames?.[k]; if (!J) return '';
  const cd = Math.max(0, Math.ceil(((me.jgNext?.[k] || 0) - (Date.now() + clockOff)) / 1000));
  const zz = J.career && deskSleeps(J.career);   // 🌙 the job giver is in bed
  return `<div class="jobbox">${J.icon} <b>${esc(J.name)}</b> · ${note}<br><small>ค่าแรง ~${money(J.per)} ต่อคะแนน (สูงสุด ${J.max} คะแนน) + โบนัสเลเวล · 🔥 เล่นต่อเนื่องได้เพิ่มสูงสุด +25%</small>
    <div style="margin-top:6px">${B(zz ? `🌙 เปิดรับ ${hhmm(G.hours[G.deskOf[J.career]][0])} น.` : cd > 0 ? `⏳ พักอีก ${cd} วิ` : `▶️ เริ่มเล่น ⚡${Math.ceil(J.energy * (G.energyMul || 1))}`, { fn: 'jgGo', k }, 'primary big', zz || cd > 0)}</div></div>`;
}
// 📸 photographer: the camera button at photo spots, the album, hire a photographer (server: photoAct + server/photo.js)
function phSpotNear(m0, r0) {
  if (!m0 || !G?.photo || !(me.career === 'photographer' || me.admin) || (r0 && r0.kind === 'room')) return false;
  return G.photo.album.some(x => x.xy && Math.hypot(m0.x - x.xy.x, m0.y - x.xy.y) <= G.photo.near);
}
const PH_EM = { duck: '🦆', rabbit: '🐰', hamster: '🐹', cat: '🐈', dog: '🐕', couple: '👫', family: '👨‍👩‍👧', grad: '🧑‍🎓' };
const phPic = (x, sz = 56) => `<span class="phPic" style="width:${sz}px;height:${sz}px;${PH_BG.includes(x.id) ? phBgSt(x.id) : phSjSt(x.subj)}"></span>`;
$('#camBtn') && ($('#camBtn').onclick = () => { FX.play('click'); window.PHL = null; send({ t: 'photo', op: 'look' }); openPanel({ kind: 'camera' }); });
FN.phHire = m => { const f = Math.floor(+($('#phFee')?.value || 0)); send({ t: 'photo', op: 'hire', id: m.id, fee: f }); };
function phReq(m) {   // 📸 someone wants a photo: accept / decline
  popup(`📸 <b>${esc(m.name)}</b> จ้างคุณถ่ายรูป<br>ค่าจ้าง <b>${money(m.fee)}</b> (ได้เงินเมื่อถ่ายเสร็จ)`, [['📸 รับงาน', 'good', () => send({ t: 'photo', op: 'accept' })], ['ไม่สะดวก', '', () => send({ t: 'photo', op: 'decline' })]], 60000, true);
}
function albumHtml() {
  const A = G.photo, got = me.alb || {}, n = A.album.filter(x => got[x.id]).length;
  const secs = Object.entries(A.cats).map(([c, nm]) => {
    const xs = A.album.filter(x => x.cat === c), k = xs.filter(x => got[x.id]).length;
    return `<div class="secT">${nm} · ${k}/${xs.length}${k === xs.length ? ' ✅' : ` · ครบหมวดได้ 💎${A.gems}`}</div><div class="albG">${xs.map(x => `<div class="albC${got[x.id] ? '' : ' no'}">${phPic(x, 44)}${esc(x.name)}<i>${got[x.id] ? '⭐'.repeat(got[x.id]) : x.chase ? 'จับได้ตอนภารกิจ' : x.place ? 'ไปถ่ายที่จุด' : 'ถ่ายช่วงเวลา'}</i></div>`).join('')}</div>`;
  }).join('');
  return `<h2>📔 อัลบั้มเมือง ${n}/${A.album.length}</h2><div class="sub">ช่างภาพถ่ายรูปที่จุดถ่ายรูป (ปุ่ม 📸 ขึ้นเมื่อเดินไปใกล้) · ภาพยิ่งตรงกลางยิ่งได้ดาว · ช่วงเวลา (เช้า เย็น กลางคืน ฝนตก) ถ่ายได้ที่จุดไหนก็ได้</div>${secs}`;
}
function cameraHtml() {
  const L = window.PHL, A = G.photo, by = Object.fromEntries(A.album.map(x => [x.id, x]));
  const head = `<h2>📸 ถ่ายรูปลงอัลบั้ม</h2><div class="sub">ถ่ายได้รูปละ 1 ครั้ง/วัน · ใช้พลัง 4 · ภาพเบลอถ่ายใหม่ได้ · ยิ่งตรงกลางยิ่งได้เงินและดาวมาก</div>`;
  if (!L) return head + '<div class="sub">กำลังโหลด…</div>';
  const rows = L.here.map(([id, done]) => { const x = by[id]; return x ? itemRowRaw(PH_EM[x.subj] || '📷', `<b>${esc(x.name)}</b>`, (me.alb || {})[id] ? `ในอัลบั้ม ${'⭐'.repeat(me.alb[id])}` : 'ยังไม่มีในอัลบั้ม', done ? B('✅ วันนี้ถ่ายแล้ว', {}, '', true) : B('📸 ถ่าย', { t: 'photo', op: 'shoot', id }, 'primary')) : ''; }).join('');
  const top = (L.top || []).map(([nm, s], i) => `<div class="item"><div class="nm">${['🥇', '🥈', '🥉', '4.', '5.'][i]} ${esc(nm)}<small>${s} ⭐</small></div></div>`).join('');
  return head + `<div class="list">${rows || '<div class="sub">ไม่มีรูปให้ถ่ายตรงนี้ ลองเดินไปจุดอื่น</div>'}</div>${B('📔 เปิดอัลบั้ม', { fn: 'open', kind: 'album' })}
    <div class="secT">🏆 ช่างภาพประจำสัปดาห์ (อันดับ 1 ได้ฉายา + 💎60 · 2: 💎30 · 3: 💎15)</div><div class="list">${top || '<div class="sub">ยังไม่มีใครได้ดาวสัปดาห์นี้</div>'}</div><div class="sub">ของคุณ: ${L.me || 0} ⭐</div>`;
}
