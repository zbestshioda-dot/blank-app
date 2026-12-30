'use strict';
/* 💡 things one could play for weeks without finding (25 Dec, user-set): each is on the how-to-play page (NH_X in newscene.js), and the guide says it once, at the moment it can be used.
   + the little sign over your head while you stand still: tap yourself. It stops for good after the first tap.
   (part of game.js: the server puts this file back at its `//#part knowhow.js` line) What was told is kept on the device (lt_kh) */
const KH = { sign: 0, next: 0, at: 0, still: 0, x: 0, y: 0, walk: 0, got: new Set((lsGet('lt_kh') || '').split(',').filter(Boolean)) };
const khHas = k => KH.got.has(k), khDone = k => { if (k === 'self') KH.sign = 0; if (KH.got.has(k)) return; KH.got.add(k); lsSet('lt_kh', [...KH.got].join(',')); };
const KH_TIP = [
  ['run', () => KH.walk > 60 && me.energy > 20, () => TOUCH_UI ? 'กดปุ่มใหญ่ค้างไว้ จะวิ่งได้เลย' : 'กด Shift ค้างไว้ จะวิ่งได้เลย'],
  ['home', () => me.career !== 'none' && !khHas('self'), () => 'แตะที่ตัวเราเอง เลือกไปทำงานหรือกลับบ้านได้'],
  ['car', () => crMine().length > 1, () => 'มีรถหลายคันแล้ว เลือกคันที่จะขี่ได้ในกระเป๋า'],
];
function khSign(px, yTop, t) {
  if (KH.sign <= t) return; const fs = Math.max(11, Math.round(TS * .27)), h = fs * 1.6;
  sign('👆 แตะที่ตัว ไปทำงาน/กลับบ้าน', px, yTop - 4 - h / 2 + Math.sin(t / 300) * 1.5, { size: fs, h, bg: 'rgba(255,205,84,.97)', color: '#4a2a0c' });
}
function khTick() {
  const m = P.get(myId), t = performance.now(); if (!m || !me || !G) return;
  const d = Math.hypot(m.x - KH.x, m.y - KH.y); KH.x = m.x; KH.y = m.y; if (d > .05) { KH.still = t; if (d < 6) KH.walk += d; KH.sign = 0; }
  if (obOn() || NXT.want || ngBusy() || $('#notices').firstChild || !$('#selfMenu')?.isConnected && $('#selfMenu')) return;
  if (!khHas('self') && me.career !== 'none' && !roomOf(m.x, m.y) && !m.pose && t - KH.still > 9000 && t > KH.next) { KH.sign = t + 7000; KH.next = t + 150e3; return; }
  if (t < 60e3 || t - KH.at < 180e3 || t - KH.still < 1200 || KH.sign > t) return;
  const f = KH_TIP.find(([k, when]) => !khHas(k) && when()); if (!f) return;
  KH.at = t; khDone(f[0]); const e = document.createElement('div'); e.className = 'tbHint khT'; e.setAttribute('role', 'status');
  e.innerHTML = `${dlgFace('pic:fah', null, 46)}<span><small>พี่ฟ้าบอก</small>${esc(tr(f[2]()))}</span><button type="button" class="tbHx" aria-label="ปิด"></button>`; e.querySelector('.tbHx').onclick = q => { q.stopPropagation(); stgEnd(); FX.play('click'); };
  stage(e, 9000, { low: true, shapes: ['', 'slim'], show: () => FX.play('pop') });
}
setInterval(khTick, 700);
