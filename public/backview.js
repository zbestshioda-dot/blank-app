'use strict';
/* 🌅 coming back (28 Dec): after the login bonus the "วันนี้" page opens by itself once a day; on top of it what came in while you were away, at its end what waits next, with the time,
   and one button that lets the phone tell you. What waits = `soon` from the server (server/back.js); the garden is never announced (user-set 17 Dec).
   (part of game.js: the server puts this file back at its `//#part backview.js` line, inside game.js's wrapper) Look = the end of public/css/today.css, test tools/backview.test.js, design docs/design/come_back.md */
let BKS = null, BKR = null, BKD = 0;   // what waits next · while you were away (money, letters) · 1 = the bonus of a new day came in this visit
const bkDay = t => Math.floor((t + 7 * 36e5) / 864e5), BK_D = ['วันอาทิตย์', 'วันจันทร์', 'วันอังคาร', 'วันพุธ', 'วันพฤหัส', 'วันศุกร์', 'วันเสาร์'];
// "วันนี้ 22:40", "พรุ่งนี้", "วันเสาร์ 19:00": Thai time, a midnight has no clock
function bkWhen(at, now = Date.now() + clockOff) {
  const n = bkDay(at) - bkDay(now), d = new Date(at + 7 * 36e5), h = d.getUTCHours(), m = d.getUTCMinutes(), c = h || m ? ` ${h}:${String(m).padStart(2, '0')}` : '';
  return tr(n <= 0 ? 'วันนี้' : n === 1 ? 'พรุ่งนี้' : n < 7 ? BK_D[d.getUTCDay()] : cpDay(at)) + c;
}
const BK_T = { egg: ['nb/egg', 'ไข่ฟัก'], story: ['hud/story', 'บทใหม่ของรถสาย 99'], letter: ['hud/mail', 'จดหมายฉบับใหม่จากชาวเมือง'], ride: ['hud/bus', 'รถสาย 99 เที่ยวใหม่'], week: ['hud/news', 'เรื่องใหม่ของเมือง'], vote: ['hud/news', 'เปิดโหวตเรื่องของเมือง'], party: ['nb/firework', 'งานเปิดของเมือง'], act: ['hud/story', 'ตอนใหม่ของเรื่องเมือง'],
  hen: ['items2/r_egg', 'ไข่ตอนเช้า'], pot: ['bld/nbpot_3', 'วงชาบูที่ลานน้ำพุ'], jar: ['bld/hj_jar', 'เปิดโอ่งดอง'],
  cap: ['capsule/cap_shut', 'จดหมายในแคปซูลเปิดได้'], pay: ['nb/coin', 'โบนัสเข้าเมือง'], gift: ['nb/gift', 'ของต้อนรับกลับเมือง'], meet: ['hud/heart', 'นัดกับชาวเมือง'], plot: ['hud/mail', 'แผนซ้อนแผน ตอนต่อไป'] };
const bkRow = x => { const [p, t] = BK_T[x.k]; return `<div class="bkR"><img src="assets/${p}.webp?v=d1" alt=""><span><b>${x.big ? 'รางวัลใหญ่เข้าเมือง' : x.n && x.k === 'egg' ? `ไข่ของ${esc(x.n)}ฟัก` : x.n && x.k === 'meet' ? `นัด${esc(x.w)}กับ${esc(x.n)}` : t}</b>${x.g ? `<small>${fkCoin(x.n)} ${fkGem(x.g)}</small>` : ''}</span><em>${bkWhen(x.at)}</em></div>`; };
function bkNext() {
  const L = [...(BKS || []), ...cpNext()].filter(x => BK_T[x.k] && x.at > Date.now() + clockOff); if (!L.length) return '';
  const s = pushState(), can = G.vapid && (s === 'off' || s === 'no' && /iP(hone|ad|od)/.test(navigator.userAgent));
  return `<div class="fkHd"><b>กลับมาแล้วเจออะไร</b></div><div class="bkL">${L.map(bkRow).join('')}${can ? `<div class="fkBt">${B('ให้มือถือเตือนฉัน', { fn: 'bkBell' }, 'flat')}</div>` : s === 'on' ? '<small class="bkOn">ถึงเวลาแล้วจะเตือนในมือถือ</small>' : ''}</div>`;
}
// on top of the page: only right after coming in
const bkAway = m => { const h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? `${d} วัน` : h ? `${h} ชม.` : `${Math.max(1, m)} นาที`; };
const bkTop = () => BKR?.earned > 0 ? `<div class="bkT"><img src="assets/nb/coin.webp?v=1" alt=""><span><small>ระหว่างที่คุณไม่อยู่ ${bkAway(BKR.offMin)}</small><b>มีเงินเข้า +${money(BKR.earned)}</b></span></div>` : '';
// while you were away: a notice of its own, unless the page of today is about to tell it
function bkRecap(m) {
  BKR = m; if (BKD) return void (panel?.kind === 'quests' && refreshPanel()); bkSay();
}
function bkSay() {
  const m = BKR, L = []; if (!m) return; if (m.earned > 0) L.push(`💰 รายได้ตอนไม่อยู่ <b>+${money(m.earned)}</b>`); if (GSV?.L.length) L.push(`🌼 <b>${esc(gstNames())}</b>แวะมา รออยู่ที่สวน`); if (m.unread > 0) L.push(`📬 จดหมายยังไม่อ่าน <b>${m.unread} ฉบับ</b>`);   // 🌾 ripe crops are not announced (user-set 17 Dec)
  if (L.length) popup(`🌅 <b>${esc(eerWelcome(m.offMin))}</b> <small>(ไม่อยู่ ${bkAway(m.offMin)})</small><br><div style="margin-top:3px;line-height:1.35">${L.join('<br>')}</div>`, [['รับทราบ', 'primary', () => { }]], 14000, 'soft');
}
const bkOn = () => !ngOn() && !obOn() && !!me?.quests;   // newcomers have their own signs
const bkOpen = () => { BKD = 0; openPanel({ kind: 'quests', auto: 1 }); }, bkWalk = () => { BKD = 0; bkSay(); };
FN.bkBell = async () => { send({ t: 'td', k: 'soon' }); await pushOn(true); setTimeout(() => panel?.kind === 'quests' && refreshPanel(), 900); };
