'use strict';
// ⚙️ help windows: screen, keys, how to play, moderators, auras, more (part of game.js: the server puts it back in place, see server/static.js;
// renderPanel in renderpanel.js calls these by the window's kind)
function panScreen() {
  const fsOn = !!document.fullscreenElement, canFs = !!document.documentElement.requestFullscreen;
  return `<h2>⛶ หน้าจอ</h2><div class="sub">${canFs ? 'เต็มจอซ่อนแถบเบราว์เซอร์ · แนวนอนจะล็อกจอให้เป็นแนวนอน (มือถือ Android)' : 'iPhone/iPad ใช้เต็มจอจากเบราว์เซอร์ไม่ได้: กดปุ่มแชร์ ⬆️ → "เพิ่มไปยังหน้าจอโฮม" แล้วเปิดเกมจากไอคอนจะเต็มจอ · หมุนเครื่องเป็นแนวนอนได้เลย'}</div>
        <div class="grid2">${B(fsOn ? '↙️ ออกจากเต็มจอ' : '⛶ เต็มจอ', { fn: 'fs', mode: fsOn ? 'exit' : 'full' }, fsOn ? '' : 'primary', !canFs)}${B('🔄 เต็มจอ + แนวนอน', { fn: 'fs', mode: 'landscape' }, 'good', !canFs)}</div>
        ${fsOn ? B('📱 แนวตั้ง (ปลดล็อกการหมุน)', { fn: 'fs', mode: 'free' }, 'big') : ''}`;
}
function panKeys(k) {
  const K = (k, d) => `<div class="keyRow"><span>${k.split(' ').map(x => `<kbd>${x}</kbd>`).join('')}</span><em>${d}</em></div>`;
  return `<h2>⌨️ เล่นบนคอม</h2><div class="sub">ใช้ได้ทั้งคีย์บอร์ดและเมาส์ · กด <kbd>H</kbd> เพื่อเปิดหน้านี้อีกครั้ง</div><div class="keyGrid">
        ${K('W A S D', 'เดิน (หรือปุ่มลูกศร)')}${K('Shift', 'กดค้างเพื่อวิ่ง')}${K('E Space', 'ใช้งาน / เข้าอาคาร / ดึงเบ็ด')}${K('F', 'คุยกับคนใกล้ๆ')}
        ${K('R', 'นั่งพัก')}${K('Enter T', 'พิมพ์แชท')}${K('B I', 'กระเป๋า')}${K('P', 'มือถือ')}
        ${K('M', 'แผนที่')}${K('Q', 'เควสต์')}${K('Esc', 'ปิดหน้าต่าง')}${K('H', 'คีย์ลัด (หน้านี้)')}${K('V', '👁️ ซ่อน/แสดงปุ่มทั้งหมด (ถ่ายรูป)')}
        ${K('เมาส์ คลิก', 'คลิกพื้นเพื่อเดินไปตรงนั้น · คลิกคนเพื่อดูข้อมูล')}${K('เมาส์ กดค้าง', 'เดินตามเมาส์')}${K('เมาส์ ล้อ', 'ซูมเข้า/ออก')}</div>`;
}
function panHelp() {
  const R = [['🙋', 'ไปทำงาน กลับบ้าน', 'แตะที่ตัวเราเอง หรือปุ่มบนสุดของแผนที่ · เลือกรถในกระเป๋า แท็บรถ'],
    ['👣', 'เดิน', 'มือถือแตะค้างแล้วลาก · เปิดแผนที่แล้วแตะสถานที่ ตัวละครเดินไปเอง · คอมใช้ WASD หรือลูกศร'],
    ['🟡', 'ปุ่มใหญ่', 'แตะ = เข้าอาคาร ใช้งาน ดึงเบ็ด · กดค้าง = วิ่ง · ออกจากอาคารเดินลงไปที่พรมหน้าประตู'],
    ['💬', 'คุยกับคนอื่น', 'แตะตัวเขาเพื่อดูข้อมูล แล้วกดขอเบอร์ · ถูกปฏิเสธ 2 ครั้งต้องรอ 10 นาที'],
    ['💰', 'ยังไม่มีเงิน', 'ซื้อเบ็ดที่สมาคมประมงแล้วตกปลาขาย · ทุ่นจมแล้วกดตวัด เย่อเข้าฝั่ง แล้วยกตอนมันโผล่'],
    ['💼', 'หางาน', 'คุยกับเจ้าหน้าที่ข้างเคาน์เตอร์ของแต่ละที่ · เปลี่ยนงานแล้วรอ 5 นาที'],
    ['🎓', 'เรียน', 'ลงทะเบียนที่มหาวิทยาลัย 1 คาบ = 1 เกมสั้นๆ ได้ EXP อาชีพทุกคาบ · ใบขับขี่สอบที่โชว์รูมรถ'],
    ['🕐', 'เวลาในเมือง', `1 วันในเกม = ${Math.round(G.dayMs / 60000)} นาทีจริง · ร้านต่างๆ มีเวลาเปิดปิด`],
    ['😌', 'พัก', 'นั่งพักหลับตาแก้ง่วง · พลังงานและเลือดคืนได้ที่สวนสนุก หรือเตียงในบ้าน'],
    ['❤️', 'สุขภาพ', 'ป่วยต้องหาหมอ · แตะแถบสถานะเพื่อดูวิธีเพิ่ม'],
    ['💤', 'ไม่อยู่หน้าจอ', 'ไม่ได้แตะจอ 2 นาที จะขึ้นว่า "ไม่อยู่"']];
  return `<h2>❔ วิธีเล่น</h2><div class="grid2">${B('🎬 สอนเล่น', { fn: 'tut' }, 'primary')}${B('🗺️ เปิดแผนที่', { fn: 'map' })}</div><div class="list noFind">${R.map(([i, t, d]) => `<div class="item"><div class="em">${i}</div><div class="nm">${t}<small>${d}</small></div></div>`).join('')}</div>`;
}
function panMod() {                                    // 🛡️ helpers: player reports, mute, kick (no money / god mode)
  if (!me.mod) return '';
  if (!modReps) send({ t: 'mod', op: 'reps' });
  const L = (modReps || []).map(b => `<div class="bugItem"${b.done ? ' style="opacity:.55"' : ''}><b>${esc(b.by)}</b> <small>${new Date(b.t).toLocaleString('th-TH')}${b.done ? ' · ✅ ดูแล้ว' + (b.by2 ? ' (' + esc(b.by2) + ')' : '') : ''}</small><div>${esc(b.text)}</div><small>📍 ${esc(b.where || '')}</small>
        <div class="grid2" style="margin-top:4px">${B('🔇 ปิดเสียง', { fn: 'modMute', login: b.rep, n: b.rep }, 'warn')}${B('👢 เตะ 10 นาที', { fn: 'modKick', login: b.rep, n: b.rep }, 'bad')}</div>${b.done ? '' : B('✅ ตรวจแล้ว', { fn: 'modDone', bt: b.t, login: b.login }, 'good')}</div>`).join('');
  return `<h2>${me.admin ? B('‹ กลับ', { fn: 'open', kind: 'god' }) + ' ' : ''}🛡️ ผู้ช่วยดูแล</h2><div class="sub">ดูรายงานผู้เล่น · ปิดเสียง · เตะออก 10 นาที · เรื่องเงิน/เติมเพชร/แบนถาวร ส่งต่อแอดมิน</div>${B('🔄 โหลดใหม่', { fn: 'modReload' })}${L || '<div class="sub">ยังไม่มีรายงาน 🎉</div>'}`;
}
function panAuras(p) {
  const owned = me.auras || [], cur = me.aura || '';
  const rows = (me.auraDefs || []).map(a => {
    const has = owned.includes(a.id), on = cur === a.id;
    const btn = on ? B('ถอดออก', { t: 'aura', id: 'off' }) : has ? B('✨ สวมใส่', { t: 'aura', id: a.id }, 'primary') : B(`ซื้อ ${a.cur === 'gem' ? a.cost + ' 💎' : money(a.cost)}`, { t: 'aura', id: a.id }, 'good', a.cur === 'gem' ? (me.gems || 0) < a.cost : me.money < a.cost);
    const tryB = on ? '' : B('👀 ลอง', { fn: 'tryAura', id: a.id });
    return itemRowRaw(a.icon, `<b>${esc(a.name)}</b>`, has ? (on ? 'กำลังสวมใส่อยู่' : 'มีในคลังแล้ว') : (a.cur === 'gem' ? `ราคา ${a.cost} เพชร` : `ราคา ${money(a.cost)}`), `<div class="col2">${tryB}${btn}</div>`);
  }).join('');
  return pcFrom(p) + `<h2>✨ ออร่าเดิน (Walking Auras)</h2><div class="sub">เอฟเฟกต์พิเศษลอยตามตัวเวลาเดินรอบเมือง อวดเพื่อนได้ทั่วเมือง!</div>${fxBox()}${wingRow(1)}<div class="list">${rows}</div>`;
}
function panMore() {                                   // everything that is not an everyday button
  const tile = (kind, icon, label, sub, badge) => `<button class="moreTile" data-m='${JSON.stringify({ fn: 'open', kind })}'><b>${icon}</b><span>${label}${badge ? ' <i class="dot"></i>' : ''}</span><small>${sub}</small></button>`;
  return `<h2>⋯ เมนูเพิ่มเติม</h2><div class="moreGrid">
        ${tile('profile', '🪪', 'โปรไฟล์', 'รูป · ฉายา · สถิติ')}
        ${tile('rewards', '🎁', 'รางวัล', 'เข้าเกมรายวัน · ความสำเร็จ', achTodo().length > 0)}
        ${tile('friends', '👥', 'เพื่อน', 'ใครออนไลน์อยู่')}
        ${tile('rank', '🏆', 'อันดับ', 'เศรษฐีของเมือง')}
        ${tile('help', '❔', 'วิธีเล่น', 'ปุ่มและระบบต่างๆ')}
        ${tile('settings', '⚙️', 'ตั้งค่า', 'เสียง · จอ · รีเซ็ต')}
        ${tile('bug', '🐞', 'แจ้งบัค', 'ส่งถึงทีมงาน')}
        ${me.mod ? tile('mod', '🛡️', 'ผู้ช่วยดูแล', 'รายงานผู้เล่น · ปิดเสียง · เตะ') : ''}
        ${me.admin ? tile('god', '👑', 'God mode', 'แอดมินเท่านั้น') : ''}
      </div>`;
}
