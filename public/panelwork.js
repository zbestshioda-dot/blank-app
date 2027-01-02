'use strict';
// 💼 windows at work: ranch, rider, shaman (part of game.js: the server puts it back in place, see server/static.js;
// renderPanel in renderpanel.js calls these by the window's kind)
function panRanch() {   // 🐄 the ranch office board: what each barn gives, one picture row each
  const R = G.ranch, rows = R.barns.map(b => { const W = R.work[b.k], it = G.items[W.item], x = W.extra && G.items[W.extra[0]]; return `<div class="item"><div class="em">${b.icon}</div><div class="nm">${b.label}<small>${W.feed} รอ ${W.sec} วินาที</small></div><b class="rcG"><span>${itemIco(W.item, 34, 30)}${W.n}+</span>${x ? `<span>${itemIco(W.extra[0], 34, 30)}${W.extra[1]}</span>` : ''}</b></div>`; }).join('');
  return `<h2>🐄 ฟาร์มปศุสัตว์</h2><div class="jobbox${me.career === 'rancher' ? ' ok' : ''}">${me.career === 'rancher' ? '<b>คุณเป็นคนเลี้ยงสัตว์แล้ว</b><br>ไปที่หน้าโรงเรือน แล้วกดปุ่มใหญ่เพื่อให้อาหาร' : '<b>อยากเลี้ยงสัตว์ไหม</b><br>คุยกับลุงทุ่งข้างป้ายนี้เพื่อสมัครงาน'}</div><div class="list">${rows}</div>
        <div class="sub">ให้อาหารใช้พลังงาน 5 ต่อครั้ง เลเวลยิ่งสูงยิ่งเก็บได้มาก ของที่ได้ขายที่ตลาดหรือเอาไปทำอาหารได้</div><div class="grid2">${B(brReady() ? '🐣 รับลูกสัตว์ ไข่ฟักแล้ว!' : '🥚 ผสมพันธุ์สัตว์', { fn: 'brOpen' }, brReady() ? 'primary' : '')}${B(HNZ.v?.lv ? '🐔 ไก่ของฉัน' : '🐔 เลี้ยงไก่ที่บ้าน', { fn: 'open', kind: 'hens' })}</div>`;
}
function panRider() {
  return `<h2>🛵 ศูนย์ไรเดอร์ส่งอาหาร</h2><div class="sub">${hoursTxt('rider')} · เข้าทำงานแล้วได้มอเตอร์ไซค์ขับฟรี · รับออเดอร์ผ่านแอพในมือถือ 📱</div>${staffHint('rider')}${job('rider') ? riderJobs() : ''}`;
}
function panShamanjoin() {
  return `<h2>🧿 หมอผีสายดำ</h2><div class="rwW gold"><i>🧿</i><p><b>อาชีพลับ หมอผี</b>${G.careers.shaman.desc}</p>${B('🧿 ยอมเป็นศิษย์', { t: 'shamanjoin' }, 'primary big', me.jobWait > 0)}</div>${me.career !== 'none' ? `<div class="sub">สมัคร = ลาออกจากงาน${G.careers[me.career]?.name || ''}</div>` : ''}`;
}
