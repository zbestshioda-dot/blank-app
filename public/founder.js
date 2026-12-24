'use strict';
/* 🏅 the first-generation seal at the top right of the player page (24 Dec, user ask): red wax, gold for the town's first 100 people.
   The words on the empty ribbon are written here (two short lines of text turned a little to follow it: no text on a path, old iPhones break Thai there).
   Yours for the first time = the hand stamp comes down on the card once, then never again. Tap it = the closer look.
   (part of game.js: the server puts this file back at its `//#part founder.js` line, inside game.js's wrapper) Rules = server/seal.js, pictures = tools/cut_seal.py, look = the "🏅 The seal" block at the end of style.css
   me.seal = { no, g: gold, at: day they joined, adm, v: 2 = already seen } or { left: days to go, n: my number } · info.seal = the same without v */
const SEAL_V = 1; let SEAL_ST = 0;   // 0 waiting · 1 the hand stamp is on its way · 2 stamped
const sealTxt = (x, f, t, c) => { const k = (x - 220) / 150; return `<text x="0" y="0" transform="translate(${x.toFixed(1)} ${(343 + f * .33 + k * k * 14).toFixed(1)}) rotate(${(k * 10.6).toFixed(1)})" font-size="${f.toFixed(1)}" fill="${c}" text-anchor="middle">${t}</text>`; };
function sealArt(s) {
  const n = String(s.no || ''), w = window.LT_LANG === 'en' ? 4 : 3.3, W = w + .45 + .64 * n.length, f = Math.min(56, 322 / W), x0 = 220 - f * W / 2;   // the word is w letters wide, the number .64 a digit
  return `<img src="assets/seal/${s.g ? 'gold' : 'red'}.webp?v=${SEAL_V}" alt=""><svg viewBox="0 0 440 514" aria-hidden="true">${s.adm ? sealTxt(220, 50, 'ผู้สร้างเมือง', '#5b2c16') : sealTxt(x0 + f * w / 2, f, 'รุ่นแรก', '#5b2c16') + sealTxt(x0 + f * (W - .32 * n.length), f, n, s.g ? '#8f1d22' : '#a3262b')}</svg>`;
}
const sealBtn = (s, name, mine) => !s || s.left ? '' : `<button class="pcSeal${mine && s.v !== 2 && SEAL_ST < 2 ? ' wait' : ''}" ${pcM({ fn: 'fkPop', k: 'seal', s, n: name })} aria-label="ตราผู้เล่นรุ่นแรก">${sealArt(s)}</button>`;
const sealSoon = s => s?.left ? `<div class="pcSoon"><img src="assets/seal/red.webp?v=${SEAL_V}" alt=""><span><b>อีก ${s.left} วัน ได้ตราผู้เล่นรุ่นแรก</b><small>เข้าเกมให้ครบก่อนสิ้นปี · คุณคือคนที่ ${pcNum(s.n)} ของเมือง</small></span></div>` : '';
FKPOP.seal = ({ s, n }) => {
  const d = s.at ? new Date(s.at) : null, day = d ? Math.max(1, Math.ceil((Date.now() + clockOff - s.at) / 864e5)) : 0;
  return `<div class="slP"><div class="slBig">${sealArt(s)}</div><h3>${s.adm ? 'ผู้สร้างเมือง' : 'ผู้เล่นรุ่นแรก'}</h3><p><b data-raw>${esc(n)}</b>${s.adm ? '' : `<span>เข้าเมืองมาเป็นคนที่ ${pcNum(s.no)}</span>`}</p>
    ${d ? `<div class="tbC"><span>📅 ${d.toLocaleDateString(window.LT_LANG === 'en' ? 'en-GB' : 'th-TH', { day: 'numeric', month: 'short', year: 'numeric' })}</span><span>🏡 อยู่มาแล้ว ${pcNum(day)} วัน</span></div>` : ''}
    <small>${s.adm ? 'ตรานี้มีเฉพาะคนที่สร้างเมืองนี้ขึ้นมา' : (s.g ? '<b>ตราทองมีแค่ 100 คนแรกของเมือง</b>' : '') + 'ให้เฉพาะคนที่มาก่อนปีใหม่ 2570 และเข้าเกมครบ 3 วัน หลังจากนั้นไม่มีแจกอีก'}</small></div>`;
};
// the one line that tells you have it: once ever, when you stand still with nothing open
let sealTold = 0;
function sealTick() {
  if (sealTold || !me?.seal || me.seal.left || me.seal.v || ngBusy() || $('#notices').firstChild || GF.on.length || GF.q.length) return; sealTold = 1;
  const d = document.createElement('div'); d.className = 'tbHint'; d.setAttribute('role', 'status');
  d.innerHTML = `<img class="slTell" src="assets/seal/${me.seal.g ? 'gold' : 'red'}.webp?v=${SEAL_V}" alt=""><span>คุณได้ตราผู้เล่นรุ่นแรก</span><button type="button" class="tbHg">ดูตรา</button><button type="button" class="tbHx" aria-label="ปิด"></button>`;
  d.querySelector('.tbHg').onclick = e => { e.stopPropagation(); stgEnd(); FX.play('click'); openPanel({ kind: 'profile' }); }; d.querySelector('.tbHx').onclick = e => { e.stopPropagation(); stgEnd(); FX.play('click'); };
  stage(d, 9000, { low: true, shapes: ['', 'slim'], show: () => { FX.play('pop'); send({ t: 'sealsee', told: 1 }); } });
}
setInterval(sealTick, 900);
function sealBind(root) {
  const b = root.querySelector('.pcSeal'); if (!b) return;
  b.addEventListener('click', e => e.stopPropagation());   // the scene under it opens its own page
  if (b.classList.contains('wait')) sealHit();
}
function sealHit() {   // (called after the page is drawn while the seal still waits)
  if (SEAL_ST) return; SEAL_ST = 1;
  new Image().src = `assets/seal/stamp.webp?v=${SEAL_V}`;
  setTimeout(() => {
    const el = $('.pcSeal.wait'), r = el?.getBoundingClientRect(); if (!r?.width) return void (SEAL_ST = 0);
    const t = document.createElement('img'), w = r.width * .82; t.id = 'sealTool'; t.src = `assets/seal/stamp.webp?v=${SEAL_V}`; t.alt = '';
    t.style.cssText = `left:${r.left + (r.width - w) / 2}px;top:${r.top + r.height * .82 - w * 2.146}px;width:${w}px`; document.body.append(t);
    setTimeout(() => { SEAL_ST = 2; FX.play('stamp'); const s = $('.pcSeal'); s?.classList.remove('wait'); s?.classList.add('hit'); s?.closest('.pcC')?.classList.add('slHit'); send({ t: 'sealsee' }); }, 430);
    setTimeout(() => t.remove(), 1250);
  }, 520);
}
