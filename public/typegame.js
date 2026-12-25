'use strict';
/* ⌨️ the office's typing game: three letters a round, four lines each; three lines are put together from word keys (a computer types them), in the fourth one word is wrong: find it. A finished letter gets its stamp.
   Score and pay = the server's (JOBGAMES.type). (part of game.js: `//#part typegame.js`) Look = the "⌨️ Typing" block at the end of style.css */
// [title, line, line, line, last line, the wrong word shown in it, instead of the word at this place]; | = one key
const TY_DOC = [
  ['ใบลาหยุด', 'เรียน|หัวหน้า|ที่เคารพ', 'ผม|ขอลา|หนึ่งวัน', 'เพราะ|แมว|นอนทับ|แขน', 'ลุกขึ้น|ไม่ได้|จริงๆ|ครับ', 'ได้เลย', 1],
  ['แจ้งเรื่องตู้เย็น', 'ถึง|ทุกคน|ในแผนก', 'ข้าวกล่อง|ในตู้เย็น|มีเจ้าของ', 'ใคร|กินไป|รีบ|สารภาพ', 'ไม่งั้น|จะเปิด|กล้อง|วงจรปิด', 'พัดลม', 2],
  ['สั่งซื้อของ', 'ขอสั่ง|กาแฟ|สิบลัง', 'ส่งด่วน|ก่อน|วันจันทร์', 'พนักงาน|เริ่ม|ตาปิด', 'ขอบคุณ|สำหรับ|ความเร็ว', 'ความช้า', 2],
  ['ขอขึ้นเงินเดือน', 'เรียน|ผู้จัดการ|ใจดี', 'ดิฉัน|ทำงาน|มาห้าปี', 'เงินเดือน|ยัง|เท่าเดิม', 'ขอเพิ่ม|สักนิด|นะคะ', 'สักโล', 1],
  ['นัดประชุม', 'ประชุม|พรุ่งนี้|เก้าโมง', 'เรื่อง|ทำไม|ประชุมบ่อย', 'ใช้เวลา|แค่|สามชั่วโมง', 'มีขนม|แจก|ท้ายห้อง', 'ดุ', 1],
  ['ตอบลูกค้า', 'เรียน|ลูกค้า|ที่รัก', 'สินค้า|ส่งไป|แล้วค่ะ', 'แต่|คนส่ง|หลงทาง', 'กรุณา|เปิดไฟ|หน้าบ้าน', 'ปิดไฟ', 1],
  ['ประกาศบริษัท', 'วันศุกร์|นี้|แต่งชุดไทย', 'ใคร|สวยสุด|ได้รางวัล', 'รางวัล|คือ|กลับบ้านเร็ว', 'ห้าม|ยืมชุด|หัวหน้า', 'ซักชุด', 1],
  ['รายงานปัญหา', 'เครื่องพิมพ์|ชั้นสอง|เสียอีกแล้ว', 'กดพิมพ์|หนึ่งแผ่น', 'ออกมา|ร้อยแผ่น', 'ช่วยส่ง|ช่าง|มาด่วน', 'ช้าง', 1],
];
const tyCut = s => tr(s).split('|');
function jgType(g) {
  const N = TY_DOC.map((_, i) => i).sort(() => g.r() - .5).slice(0, 3), all = TY_DOC.flatMap(d => d.slice(1, 5).flatMap(tyCut)); let di = 0, li = 0, got = 0, need = [], keys = [], clean = true, lock = 0;
  const D = () => TY_DOC[N[di]];
  const line = (i, cur) => { const w = tyCut(D()[i + 1]); if (i < li) return `<p class="ok">${w.map(esc).join(' ')}</p>`; if (i > li) return '<p class="wait"><s></s></p>';
    if (li === 3) return `<p class="fix">${w.map((t, k) => `<button data-w="${k}">${esc(k === D()[6] ? tr(D()[5]) : t)}</button>`).join('')}</p>`;
    return `<p class="cur">${w.map((t, k) => k < got ? `<b>${esc(t)}</b>` : `<u></u>`).join('')}</p>`; };
  const paint = () => {
    const fix = li === 3, w = tyCut(D()[li + 1]);
    $('#mgBody').innerHTML = jgHead(g, ` · จดหมาย ${di + 1}/3`) + `<div class="ty"><div class="tyO"><small>${fix ? 'ต้นฉบับ มีคำบนจอไม่ตรง 1 คำ' : 'ต้นฉบับ'}</small><b data-raw>${w.map(esc).join(' ')}</b></div>
      <div class="tyM"><div class="tyP"><h4>${esc(D()[0])}</h4><div data-raw>${[0, 1, 2, 3].map(i => line(i)).join('')}</div><strong>ผ่าน</strong></div></div>
      ${fix ? '<div class="tyF">แตะคำที่พิมพ์ผิดบนจอ</div>' : JG_TILES ? `<div class="tyK" data-raw>${keys.map((t, k) => `<button data-k="${k}"${t[1] ? ' class="dn"' : ''}>${esc(t[0])}</button>`).join('')}</div>` : '<input id="jgIn" class="jgIn" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="พิมพ์ตามต้นฉบับ">'}</div>`;
    const q = s => $('#mgBody').querySelectorAll(s);
    q('[data-w]').forEach(b => b.onclick = () => { if (lock || JG.cur !== g) return; if (+b.dataset.w === D()[6]) { b.textContent = need[+b.dataset.w]; b.className = 'good'; done(); } else miss(b); });
    q('[data-k]').forEach(b => b.onpointerdown = e => { e.preventDefault(); if (lock || JG.cur !== g) return; const k = +b.dataset.k; if (keys[k][1]) return; if (keys[k][0] !== need[got]) return miss(b); keys[k][1] = 1; got++; FX.play('tick99'); paint(); if (got >= need.length) done(); });
    const inp = $('#jgIn'); if (inp) { const norm = v => v.replace(/\s+/g, ''), full = norm(need.join('')); inp.focus(); inp.oninput = () => { const v = norm(inp.value); inp.classList.toggle('bad', !full.startsWith(v)); if (v === full && !lock) { inp.disabled = true; got = need.length; done(); } }; }
  };
  const miss = b => { clean = false; b.classList.add('bad'); g.end -= 2000; FX.play('fail'); if (navigator.vibrate) navigator.vibrate(40); setTimeout(() => b.classList.remove('bad'), 320); };
  const done = () => { lock = 1; g.score++; if (clean) g.end += 1000; jgScore(g); const last = li === 3; FX.play(last ? 'stamp' : 'coin'); if (last) { $('#mgBody .tyP')?.classList.add('okd'); g.end += 900; } setTimeout(() => { if (JG.cur !== g) return; if (last) { di++; li = 0; } else li++; next(); }, last ? 900 : 260); };
  const next = () => {
    if (di >= 3) { g.endWhy = 'จดหมายครบ 3 ฉบับ ส่งได้เลย!'; return jgFinish(g); }
    lock = 0; got = 0; clean = true; need = tyCut(D()[li + 1]); const odd = all.filter(w => !need.includes(w)).sort(() => g.r() - .5).filter((w, i, a) => a.indexOf(w) === i).slice(0, 6 - need.length); keys = [...need, ...odd].sort(() => g.r() - .5).map(w => [w, 0]); paint();
  };
  g.at = () => lock ? null : li === 3 ? `[data-w="${D()[6]}"]` : `[data-k="${keys.findIndex(k => !k[1] && k[0] === need[got])}"]`;   // 🧪 for tools
  g.wall = el => { if (!di) return; const d = document.createElement('div'); d.className = 'tyW'; d.innerHTML = N.slice(0, di).map(i => `<span>${esc(TY_DOC[i][0])}<b>ผ่าน</b></span>`).join(''); el.prepend(d); };
  jgClock(g, 75); next();
}
