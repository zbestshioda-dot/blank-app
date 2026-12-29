'use strict';
// 💼 windows at work: ranch, rider, shaman (part of game.js: the server puts it back in place, see server/static.js;
// renderPanel in renderpanel.js calls these by the window's kind)
function panRanch() {   // 🐄 the ranch office board: what the job is and what the barns give
  const R = G.ranch, rows = R.barns.map(b => { const W = R.work[b.k], it = G.items[W.item]; return `<div class="item"><div class="em">${b.icon}</div><div class="nm">${b.label}<small>${W.feed} → รอ ${W.sec} วิ → ${W.got} ${it.icon}${it.name} x${W.n}+${W.extra ? ` + ${G.items[W.extra[0]].icon}${G.items[W.extra[0]].name} x${W.extra[1]}` : ''}</small></div></div>`; }).join('');
  return `<h2>🐄 ฟาร์มปศุสัตว์</h2><div class="sub">อาชีพคนเลี้ยงสัตว์ ใช้พลังงาน 5 ต่อการให้อาหาร 1 ครั้ง · เลเวลยิ่งสูงยิ่งเก็บได้มากขึ้น · ของขายที่ตลาดกลาง (วางขายให้ผู้เล่นได้ราคาดีกว่า) เชฟเอาไปทำ 🍳ไข่เจียว 🍛กะเพราหมูไข่ดาว 🍚ข้าวผัดหมู 🍖สเต็กเนื้อ 🥗น้ำตกเนื้อ 🍮พุดดิ้งนม</div>
        ${me.career === 'rancher' ? '<div class="jobbox ok">✅ คุณเป็นคนเลี้ยงสัตว์แล้ว ไปที่หน้าโรงเรือนแล้วกดปุ่มเพื่อให้อาหาร</div>' : '<div class="jobbox">✍️ อยากทำงานนี้? คุยกับ <b>ลุงทุ่ง</b> ข้างป้ายนี้เพื่อสมัคร</div>'}<div class="list">${rows}</div>${B(brReady() ? '🐣 รับลูกสัตว์ ไข่ฟักแล้ว!' : '🥚 ผสมพันธุ์สัตว์เลี้ยง', { fn: 'brOpen' }, brReady() ? 'primary' : '')}${B(HNZ.v?.lv ? 'ไก่ของฉัน' : 'ซื้อเล้าไก่ไปเลี้ยงที่บ้าน', { fn: 'open', kind: 'hens' })}`;
}
function panRider() {
  return `<h2>🛵 ศูนย์ไรเดอร์ส่งอาหาร</h2><div class="sub">${hoursTxt('rider')} · เข้าทำงานแล้วได้มอเตอร์ไซค์ขับฟรี · รับออเดอร์ผ่านแอพในมือถือ 📱</div>${staffHint('rider')}${job('rider') ? `<div class="jobbox">🧡 <b>แย่งลูกค้า!</b> ไรเดอร์ส้มคู่แข่งจะโผล่มาแย่งลูกค้าเป็นพักๆ (จุดสีส้มบนมินิแมพ) วิ่งไปชนแล้วสู้กันแบบผลัดกันเลือกท่า ชนะได้ค่าส่ง+ทิป · ${me.rival ? `ตอนนี้ ${esc(me.rival.name)} อยู่ในเมือง!` : B('🔎 ออกตามหาไรเดอร์ส้ม', { t: 'rbseek' }, 'primary')}</div>` + riderJobs() : ''}`;
}
function panShamanjoin() {
  return `<h2>🧿 หมอผีสายดำ</h2><img src="${tcSrc('shaman', 'h')}" alt="" draggable="false" style="display:block;height:min(190px,28dvh);margin:0 auto -4px"><div class="sub">"ฮึ... ความดีเจ้าติดลบถึงก้นบึ้งแล้ว ข้าเห็นแววเจ้า มาเป็นศิษย์ข้าไหม?"</div><div class="jobbox"><b>อาชีพลับ: หมอผี</b><div class="sub">${G.careers.shaman.desc}</div>${B('🧿 ยอมเป็นศิษย์', { t: 'shamanjoin' }, 'primary big', me.jobWait > 0)}</div>${me.career !== 'none' ? `<div class="sub">สมัคร = ลาออกจากงาน${G.careers[me.career]?.name || ''}</div>` : ''}`;
}
