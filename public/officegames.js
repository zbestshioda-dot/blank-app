'use strict';
// 💼 office mini-games (while seated at your desk)
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part officegames.js` line, inside game.js's wrapper)
// ------------------------------------------------------------------ office mini-games (only while seated at your desk)
// Something to do during long shifts. The score is sent to the server, which may add a small bonus (capped per day).
const MG = { cur: null, timer: 0 };
const MG_GAMES = {
  math: { icon: '🧮', name: 'คิดเลขเร็ว', desc: '30 วินาที ตอบให้ถูกมากที่สุด (ตอบผิด -2 วิ)' },
  mail: { icon: '📧', name: 'เคลียร์อีเมล', desc: '30 วินาที แยกอีเมลงานกับอีเมลขยะ' },
  memo: { icon: '🗂️', name: 'จับคู่แฟ้ม', desc: 'เปิดการ์ดหาคู่ให้ครบ ยิ่งเปิดน้อยยิ่งได้คะแนน' },
};
const mgBest = k => { try { return +localStorage.getItem('lt_mg_' + k) || 0; } catch { return 0; } };
const mgSetBest = (k, v) => { try { if (v > mgBest(k)) localStorage.setItem('lt_mg_' + k, v); } catch { } };
function mgStop() { clearInterval(MG.timer); MG.timer = 0; MG.cur = null; if (JG.cur) jgStop(true); SFT.lob = null; if (SFT.cur) sftStop(); $('#mg').classList.remove('sftW'); }
function mgClose() { mgStop(); $('#mg').classList.add('hidden'); }
$('#mgX').onclick = () => { FX.play('click'); mgClose(); };
$('#mgBtn').onclick = () => { FX.play('click'); mgMenu(); };
{ const gb = $('#godBtn'); document.body.appendChild(gb); makeDrag(gb, 'lt_god', 1); }   // 👑 its own floating button under the chat, drag it anywhere
{ const fb = document.createElement('button'); fb.id = 'flyBtn'; fb.className = 'round sm hidden'; fb.title = 'บิน (แอดมิน)'; fb.innerHTML = '<span></span><small>บิน</small>';
  fb.style.cssText = 'position:fixed;right:19px;bottom:274px;width:50px;height:50px;z-index:30'; document.body.appendChild(fb); makeDrag(fb, 'lt_fly', 1);
  fb.onclick = () => { FX.play('click'); send({ t: 'god', op: 'fly' }); }; }
$('#godBtn').onclick = () => { FX.play('click'); panel?.kind === 'god' ? closePanel() : openPanel({ kind: 'god' }); };
$('#shabuBtn') && ($('#shabuBtn').onclick = () => { FX.play('click'); window.SHB = null; send({ t: 'shabu', op: 'look' }); openPanel({ kind: 'shabu' }); });
$('#homeBtn').onclick = () => { FX.play('click'); if (picking) return endPick(); if (placing) return; const m = P.get(myId), r = m && areaOf(m.x, m.y); if (ghqHere()) startPick(); else if (inMyHome()) openPanel({ kind: 'homedeco' }); else toast('เปิดจัดบ้านได้เฉพาะในบ้านหรือสวนของคุณ', '🏠', false); };   // in your home: straight into tap-to-move (📦 opens the list)
function favCar() { try { const k = localStorage.getItem('lt_car'); return k && (me.vehicles || []).includes(k) && G.shop.vehicles[k] ? k : ''; } catch { return ''; } }
let rideHold = 0, rideLong = false;   // 🔑 long-press the ride button = pick a car (a 📌 favourite skips the picker)
$('#rideBtn').addEventListener('pointerdown', () => { rideLong = false; clearTimeout(rideHold); rideHold = setTimeout(() => { rideLong = true; FX.play('click'); openPanel({ kind: 'garage' }); }, 550); });
for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) $('#rideBtn').addEventListener(ev, () => clearTimeout(rideHold));
$('#rideBtn').oncontextmenu = e => e.preventDefault();
$('#rideBtn').onclick = () => { if (rideLong) { rideLong = false; return; } FX.play('click'); const vs = (me.vehicles || []).filter(k => G.shop.vehicles[k]), fav = favCar();
  if (me.ride) send({ t: 'ride', v: me.ride, on: 0 }); else if (fav) send({ t: 'ride', v: fav, on: 1 }); else if (vs.length === 1) send({ t: 'ride', v: vs[0], on: 1 }); else openPanel({ kind: 'garage' }); };
function mgMenu() {
  mgStop(); $('#mg').classList.remove('hidden');
  const study = me.desk != null && me.desk >= 0;
  $('#mgBody').innerHTML = `<h2>🎮 มินิเกมฆ่าเวลา</h2><div class="sub">${study ? 'เล่นแก้เบื่อระหว่างนั่งเรียน คาบเรียนยังนับต่อตามปกติ · เล่นจบได้ความสุขเพิ่ม' : 'เล่นได้ระหว่างนั่งทำงาน ค่าแรงยังเดินตามปกติ · ได้คะแนนดีมีโบนัสเล็กน้อยและความสุขเพิ่ม (โบนัสสูงสุดวันละ 300 LC)'}</div>
    <div class="mgList">${Object.entries(MG_GAMES).map(([k, g]) => `<button data-g="${k}"><i>${g.icon}</i><span><b>${g.name}</b><small>${g.desc} · สถิติ ${mgBest(k)}</small></span></button>`).join('')}</div>`;
  $('#mgBody').querySelectorAll('[data-g]').forEach(b => b.onclick = () => { FX.play('click'); mgStart(b.dataset.g); });
}
// a countdown game: draw() paints one round, the timer ends it
function mgTimed(key, secs, round) {
  const g = MG.cur = { key, score: 0, end: performance.now() + secs * 1000, secs };
  const tick = () => {
    if (MG.cur !== g) return;
    const left = Math.max(0, g.end - performance.now());
    const t = $('#mgT'), u = $('#mgU'); if (t) t.textContent = (left / 1000).toFixed(1); if (u) u.style.width = left / (secs * 10) + '%';
    if (!left) mgEnd(key, g.score);
  };
  MG.timer = setInterval(tick, 100);
  g.next = () => { round(g); tick(); };
  g.next();
}
const mgHead = (g, name) => `<h2>${MG_GAMES[g.key].icon} ${name}</h2><div class="mgTop"><span>คะแนน ${g.score}</span><span class="tm">⏱ <b id="mgT"></b></span></div><div class="mgTimer"><u id="mgU"></u></div>`;
function mgStart(key) {
  mgStop(); $('#mg').classList.remove('hidden');
  if (key === 'math') mgTimed('math', 30, g => {
    const op = ['+', '-', '×'][Math.floor(Math.random() * 3)];
    const lv = Math.min(3, Math.floor(g.score / 5)); let a = 2 + Math.floor(Math.random() * (18 + lv * 20)), b = 2 + Math.floor(Math.random() * (12 + lv * 8));   // harder every 5 right answers
    if (op === '-' && b > a) [a, b] = [b, a];
    if (op === '×') { a = 2 + Math.floor(Math.random() * (10 + lv * 3)); b = 2 + Math.floor(Math.random() * 9); }
    const ans = op === '+' ? a + b : op === '-' ? a - b : a * b;
    const opts = new Set([ans]); while (opts.size < 4) opts.add(Math.max(0, ans + Math.floor(Math.random() * 11) - 5));
    $('#mgBody').innerHTML = mgHead(g, 'คิดเลขเร็ว') + `<div class="mgQ">${a} ${op} ${b} = ?</div><div class="mgAns">${[...opts].sort(() => Math.random() - .5).map(v => `<button data-v="${v}">${v}</button>`).join('')}</div>`;
    $('#mgBody').querySelectorAll('[data-v]').forEach(bt => bt.onclick = () => {
      const ok = +bt.dataset.v === ans; bt.classList.add(ok ? 'ok' : 'bad'); FX.play(ok ? 'ding' : 'click');
      if (ok) { g.score++; mgStreak(g); } else { g.end -= 2000; g.st = 0; }
      setTimeout(() => MG.cur === g && g.next(), ok ? 150 : 350);
    });
  });
  if (key === 'mail') {
    const WORK = ['สรุปยอดขายประจำเดือน', 'นัดประชุมทีมบ่ายสอง', 'ใบเสนอราคาลูกค้า', 'แก้ไขสัญญาฉบับใหม่', 'รายงานความคืบหน้าโปรเจกต์', 'ขออนุมัติงบประมาณ', 'ตารางเวรสัปดาห์หน้า', 'ไฟล์นำเสนอผู้บริหาร', 'ใบลาพักร้อน', 'ตรวจสอบใบแจ้งหนี้'];
    const SPAM = ['คุณถูกรางวัล 10 ล้าน!!!', 'กดลิงก์รับเงินฟรีทันที', 'ลดน้ำหนัก 10 โล ใน 3 วัน', 'ยืนยันรหัสผ่านด่วน มิฉะนั้นบัญชีจะถูกปิด', 'เจ้าชายต่างแดนขอโอนเงิน', 'สินเชื่อด่วน ไม่ต้องค้ำ', 'ดูดวงแม่นๆ ฟรี', 'iPhone ราคา 99 LC'];
    const FROM = ['หัวหน้าฝ่าย', 'ฝ่ายบัญชี', 'ลูกค้า', 'HR', 'เพื่อนร่วมงาน'], SFROM = ['no-reply@w1n-prize.xyz', 'lucky@free-money.cc', 'admin@bank-verify.top', 'promo@deal99.biz'];
    mgTimed('mail', 30, g => {
      const spam = Math.random() < .45, subj = spam ? SPAM[Math.floor(Math.random() * SPAM.length)] : WORK[Math.floor(Math.random() * WORK.length)];
      const from = spam ? SFROM[Math.floor(Math.random() * SFROM.length)] : FROM[Math.floor(Math.random() * FROM.length)];
      $('#mgBody').innerHTML = mgHead(g, 'เคลียร์อีเมล') + `<div class="mgMail"><small>จาก: ${esc(from)}</small><b>${esc(subj)}</b></div><div class="mgAns"><button data-s="0">📥 งาน</button><button data-s="1">🗑️ ขยะ</button></div>`;
      $('#mgBody').querySelectorAll('[data-s]').forEach(bt => bt.onclick = () => {
        const ok = (bt.dataset.s === '1') === spam; bt.classList.add(ok ? 'ok' : 'bad'); FX.play(ok ? 'ding' : 'click');
        if (ok) { g.score++; mgStreak(g); } else { g.end -= 2000; g.st = 0; }
        setTimeout(() => MG.cur === g && g.next(), ok ? 120 : 350);
      });
    });
  }
  if (key === 'memo') {
    const icons = ['📁', '📎', '🖇️', '📊', '🖨️', '☕', '📌', '💼'], deck = [...icons, ...icons].sort(() => Math.random() - .5);
    const g = MG.cur = { key, moves: 0, open: [], got: new Set(), t0: performance.now(), lock: false };
    const draw = () => {
      const secs = Math.floor((performance.now() - g.t0) / 1000);
      $('#mgBody').innerHTML = `<h2>🗂️ จับคู่แฟ้ม</h2><div class="mgTop"><span>เปิดไป ${g.moves} ครั้ง · คู่ ${g.got.size / 2}/8</span><span class="tm">⏱ ${secs}</span></div>
        <div class="mgGrid">${deck.map((ic, i) => { const up = g.open.includes(i) || g.got.has(i); return `<button data-i="${i}" class="${up ? (g.got.has(i) ? 'got' : '') : 'dn'}">${up ? ic : '?'}</button>`; }).join('')}</div>`;
      $('#mgBody').querySelectorAll('[data-i]').forEach(bt => bt.onclick = () => {
        const i = +bt.dataset.i; if (g.lock || g.open.includes(i) || g.got.has(i)) return;
        FX.play('click'); g.open.push(i);
        if (g.open.length === 2) {
          g.moves++; const [x, y] = g.open;
          if (deck[x] === deck[y]) { g.got.add(x); g.got.add(y); g.open = []; FX.play('ding'); if (g.got.size === 16) { draw(); return setTimeout(() => MG.cur === g && mgEnd('memo', Math.max(1, 30 - (g.moves - 8) * 2)), 400); } }
          else { g.lock = true; setTimeout(() => { if (MG.cur !== g) return; g.open = []; g.lock = false; draw(); }, 650); }
        }
        draw();
      });
    };
    g.lock = true; deck.forEach((_, i) => g.open.push(i)); draw(); setTimeout(() => { if (MG.cur !== g) return; g.open = []; g.lock = false; g.t0 = performance.now(); draw(); }, 1500);   // a quick peek at every card first
    MG.timer = setInterval(() => { const t = $('#mgBody .tm'); if (t && MG.cur === g) t.textContent = '⏱ ' + Math.floor((performance.now() - g.t0) / 1000); }, 1000);
  }
}
function mgStreak(g) { g.st = (g.st || 0) + 1; if (g.st % 4 === 0) { g.end += 3000; FX.play('coin'); toast(`🔥 ถูกติดกัน ${g.st} ข้อ! +3 วิ`, '🔥'); } }
function mgEnd(key, score) {
  mgStop(); const best = mgBest(key), rec = score > best; mgSetBest(key, score);
  send({ t: 'minigame', game: key, score });
  FX.play('notice');
  $('#mgBody').innerHTML = `<h2>${MG_GAMES[key].icon} ${MG_GAMES[key].name}</h2><div class="mgEnd"><div class="sub">คะแนนของคุณ</div><div class="big">${score}</div><div class="sub">${rec ? '🏆 สถิติใหม่!' : `สถิติ ${best}`}</div></div>
    <div class="grid2">${B('🔁 เล่นอีกครั้ง', { fn: 'mgAgain', key }, 'primary')}${B('🎮 เลือกเกม', { fn: 'mgMenu' })}</div>`;
  bindPanel($('#mgBody'));
}
FN.mgAgain = m => mgStart(m.key);
FN.mgMenu = () => mgMenu();
