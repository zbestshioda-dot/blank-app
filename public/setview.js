'use strict';
/* 🎟️🆕⚙️🐞 invite a friend, what is new, settings, bug report (24 Dec, user ask: pretty and fun to use).
   (part of game.js: the server puts this file back at its `//#part setview.js` line, inside game.js's wrapper) Look = the "🗂️ Sixteen windows" block at the end of style.css */
// ------------------------------------------------------------------ 🎟️ an invitation card with your code on it
function invitePanel() {
  const R = window.__ref, box = h => `<h2>ชวนเพื่อน</h2><div class="fk iv">${fkName('ชวนเพื่อน')}${h}</div>`; if (!R) return box('<p class="fkNo">กำลังโหลด…</p>');
  const max = R.max || 20, got = Math.min(R.paid || 0, max);
  return box(`<div class="ivC">${pplPic({ bg: 1, L: [{ f: pplMe(), x: 33 }, { f: { g: me.gender === 'f' ? 'm' : 'f', lk: { hair: 'brown' }, of: '' }, x: 67 }], h: .86, d: .04 })}<div><small>มาเล่น Lifetown ด้วยกัน ใช้โค้ดนี้นะ</small><b>${R.code}</b></div></div>
    <div class="fkBt ivB">${B('ส่งให้เพื่อน', { fn: 'refShare' }, 'primary')}${B('คัดลอกโค้ด', { fn: 'refCopy' })}</div>
    <div class="ivS"><span>${nbImg('egg', 58)}<b>เพื่อนได้</b><small>ไข่สัตว์เลี้ยงปริศนา 1 ใบ ทันทีที่เข้าเกมครั้งแรก</small></span><span><em>${nbImg('egg', 58)}${fkGem(R.gems)}</em><b>คุณได้</b><small>ไข่สุ่ม 1 ใบกับเพชร เมื่อเพื่อนเล่นครบ ${R.need || 30} นาที</small></span></div>
    <div class="ivN"><b>ชวนมาแล้ว ${R.n} คน</b><span class="fkBar"><s style="width:${got / max * 100}%"></s><b>ได้รางวัลแล้ว ${got}/${max}</b></span><small>รางวัลส่งไปที่จดหมาย</small></div>
    ${R.canUse ? `<div class="fkHd"><b>มีโค้ดของเพื่อนไหม</b><small>ใช้ได้ใน 3 วันแรก</small></div><div class="ivU"><input id="refIn" maxlength="8" placeholder="โค้ด 6 ตัว" autocomplete="off" aria-label="โค้ดของเพื่อน">${B('ใช้โค้ด', { fn: 'refUse' }, 'primary')}</div>` : R.by ? '<p class="fkTip">คุณใช้โค้ดของเพื่อนไปแล้ว</p>' : ''}`);
}
// ------------------------------------------------------------------ 🆕 what is new: the newest one open, the older ones on a line of days
const nwLi = t => { const m = /^((?:<b>)?)\s*(\p{Extended_Pictographic}[\u200d\ufe0f\p{Extended_Pictographic}]*)\s*(.*)$/su.exec(t); return `<li><i>${m ? m[2] : '•'}</i><span>${m ? m[1] + m[3] : t}</span></li>`; };
const nwHead = t => { const s = t.replace(/<[^>]*>/g, '').replace(/^\p{Extended_Pictographic}[\u200d\ufe0f\p{Extended_Pictographic}]*\s*/u, ''), m = /^(.{8,70}?):\s/.exec(s); return m ? m[1] : s; };   // (a long one is cut by the page after two lines)
function newsHtml(p) {
  if (p?.brief) {   // the pop-up after an update: only the top 3 lines (put the big ones first in NEWS)
    const i = NEWS.findIndex(n => n.v === p.since), L = NEWS.slice(0, i < 1 ? 1 : i).flatMap(n => n.items), more = L.length - 3;
    return `<h2>มีอะไรใหม่</h2><div class="fk nw auto">${fkName('มีอะไรใหม่')}<div class="nwT"><i></i><ul>${L.slice(0, 3).map(nwLi).join('')}</ul></div>${more > 0 ? `<p class="fkTip">และอีก ${more} อย่าง</p>` : ''}<div class="fkBt ptB">${B('ไปเล่นเลย', { fn: 'nwOk' }, 'primary')}${B('ดูทั้งหมด', { fn: 'open', kind: 'news' })}</div></div>`;
  }
  const n = p.n || 8, [f, ...L] = NEWS.slice(0, n), more = NEWS.length - n;
  return `<h2>อัปเดต</h2><div class="fk nw">${fkName('อัปเดต')}<div class="nwT"><i></i><header><u>ล่าสุด</u><b>${f.d}</b></header><ul>${f.items.map(nwLi).join('')}</ul></div>
    <div class="fkHd"><b>ก่อนหน้านี้</b></div><div class="nwL">${L.map(x => `<details><summary><small>${x.d}</small><b>${esc(nwHead(x.items[0]))}</b>${x.items.length > 1 ? `<em>อีก ${x.items.length - 1} อย่าง</em>` : ''}</summary><ul>${x.items.map(nwLi).join('')}</ul></details>`).join('')}</div>
    ${more > 0 ? `<div class="fkBt ptB">${B('ดูเก่ากว่านี้', { fn: 'mtab', set: { n: n + 10 } })}</div>` : ''}</div>`;
}
// ------------------------------------------------------------------ 🐞 bug report
const BG_Q = ['เดินไม่ได้', 'กดแล้วไม่ทำงาน', 'ของหาย', 'เงินไม่เข้า', 'ภาพเพี้ยน', 'เกมกระตุก'];
const bugPanel = () => `<h2>แจ้งบั๊ก</h2><div class="fk bz">${fkName('แจ้งบั๊ก')}<div class="bzH"><img src="assets/hud/bug.webp" alt=""><span><b>เจออะไรแปลกๆ เล่าให้ฟังหน่อย</b><small>ทีมงานเห็นตำแหน่งและรุ่นเครื่องให้เอง แก้เสร็จจะส่งจดหมายไปบอก</small></span></div>
    <div class="fkChips">${BG_Q.map(t => `<button data-m="${svJ({ fn: 'bzPut', v: t })}">${t}</button>`).join('')}</div>
    <div class="bzF"><textarea id="bugIn" maxlength="600" placeholder="ทำอะไรอยู่ แล้วเกิดอะไรขึ้น เช่น เดินเข้าโรงพยาบาลแล้วติดผนัง" aria-label="เกิดอะไรขึ้น"></textarea><div id="bugPrev">${bugPrev()}</div></div>
    <div class="fkBt ptB">${B('แนบรูป', { fn: 'bugPic' })}${B('ส่งให้ทีมงาน', { fn: 'bug' }, 'primary')}</div>
    <div class="bzS"><span><b>ตัวติด เดินไปไหนไม่ได้?</b><small>พากลับจัตุรัสให้ทันที ใช้ได้ทุก 1 นาที</small></span>${B('พากลับเมือง', { t: 'rescue' })}</div></div>`;
// ------------------------------------------------------------------ ⚙️ settings, four short pages
const stPk = (t, s, v, m) => `<button class="fkSw stPk" data-m="${svJ(m)}"><span><b>${t}</b>${s ? `<small>${s}</small>` : ''}</span><em>${v}</em></button>`;   // a line whose value goes round with every tap
const stHd = t => `<div class="fkHd"><b>${t}</b></div>`;
function setPanel(p) {
  const L = [['main', 'ทั่วไป'], ['view', 'จอ'], ['btn', 'ปุ่ม'], ['acc', 'บัญชี']], t = L.some(x => x[0] === p.stt) ? p.stt : 'main', T = (k, a, s = '') => fkSw(a, s, FX.opts[k], { fn: 'toggle', k }), vol = Math.round((FX.opts.vol ?? .9) * 100);
  const body = {
    main: () => `${me.quick ? `<div class="mdC stW"><b>ยังไม่ได้ผูกบัญชี</b><small>ตัวละครอยู่แค่ในเครื่องนี้ ตั้ง PIN ไว้จะได้ไม่หาย</small><button data-m="${svJ({ fn: 'qtab', set: { stt: 'acc' } })}">ไปตั้ง PIN</button></div>` : ''}${stPk('ภาษา / Language', '', window.LT_LANG === 'en' ? 'English' : 'ไทย', { fn: 'lang' })}
      ${stHd('เสียงในเกม')}<div class="stV"><span><b>ความดัง</b><em id="volLbl">${vol}%</em></span><input id="volRange" type="range" min="0" max="100" value="${vol}" style="--v:${vol}%" aria-label="ความดัง"></div>${T('music', 'เพลง')}${T('sfx', 'เสียงประกอบ')}${T('ambience', 'เสียงธรรมชาติ')}${TTS_ON ? T('voice', 'ชาวเมืองพูดออกเสียง', 'คุยแล้วพูดให้ฟังเอง') : ''}${T('liteAudio', 'ประหยัดเสียง', 'ลดเสียงที่ซ้อนกัน เหมาะกับเครื่องเก่า')}
      ${stHd('แจ้งเตือน')}${fkSw('เตือนตอนไม่ได้เล่น', /iP(hone|ad|od)/.test(navigator.userAgent) ? 'iPhone ต้องเพิ่มเกมไปหน้าจอโฮมก่อน' : 'มีคนคอมเมนต์ หรือสตรีคใกล้หาย', pushState() === 'on', { fn: 'pushOn' })}
      ${stHd('ช่วยเหลือ')}${fkRow('🎬', 'สอนเล่น', 'ดูฉากเปิดกับวิธีเล่นอีกครั้ง', { fn: 'tut' })}${fkRow('❔', 'ปุ่มต่างๆ ทำอะไร', '', { fn: 'obHelp' })}${fkRow('🐞', 'แจ้งบั๊ก', '', { fn: 'open', kind: 'bug' })}`,
    view: () => { const on = !!document.fullscreenElement, can = !!document.documentElement.requestFullscreen; return `${can ? `${fkSw('เต็มจอ', '', on, { fn: 'fs', mode: on ? 'exit' : 'full' })}${fkRow('🔄', 'หมุนเป็นแนวนอน', '', { fn: 'fs', mode: 'landscape' })}` : '<p class="fkTip stTp">iPhone/iPad อยากเต็มจอ: กดปุ่มแชร์ของเบราว์เซอร์ เลือก “เพิ่มไปยังหน้าจอโฮม” แล้วเปิดเกมจากไอคอน</p>'}
      ${stHd('ขนาด')}${stPk('ตัวหนังสือ', 'หน้าต่าง บทพูด และมือถือ', Math.round(txScale() * 100) + '%', { fn: 'txs' })}${stPk('ปุ่มและหน้าต่าง', 'ปรับตามจอให้อยู่แล้ว', { s: 'เล็ก', m: 'อัตโนมัติ', l: 'ใหญ่' }[window.uiSize?.() || 'm'], { fn: 'uis' })}
      ${stHd('ฤดูกาล')}${T('sky', 'ฝน หิมะ และใบไม้ที่ตกจากฟ้า', 'ปิดแล้วเมืองยังเปลี่ยนตามฤดู')}
      ${stHd('ความลื่น')}${fkSw('ประหยัดแบต', ECO && FX_LOW ? 'ขั้นสูงสุด' : 'เครื่องเย็น แบตอยู่นาน', ECO, { fn: 'eco' })}${TOUCH_UI || IOS ? '' : fkSw('ภาพเบา', 'ลื่นขึ้น ปิดแล้วภาพคมเต็มแต่หนักเครื่อง (โหลดหน้าใหม่)', LITE, { fn: 'lite' })}${stPk('จำนวนภาพต่อวินาที', '30 เครื่องไม่ร้อน', FPS_CAP ? `${FPS_CAP} ภาพ` : 'อัตโนมัติ', { fn: 'fps' })}${fkRow('📊', 'วัดความลื่น', 'กดแล้วเดินไปมา 12 วินาที ส่งผลให้ทีมงานได้', { fn: 'perf' })}
      ${stHd('อื่นๆ')}${fkRow('🖼️', 'วอลเปเปอร์มือถือ', '', { fn: 'open', kind: 'phone', set: { tab: 'wall' } })}${fkRow('↩️', 'คืนค่าหน้าจอ', 'ขนาดและที่วางกลับเป็นค่าแรก ของในเกมไม่หาย', { fn: 'uireset' })}`; },
    btn: () => { const v = document.body.classList.contains('nlt') ? hvGet() : null; return `${TOUCH_UI ? `${stHd('ปุ่มเดิน')}${stPk('ขนาดปุ่มเดิน', '', { s: 'เล็ก', m: 'กลาง', l: 'ใหญ่' }[window.uiJoy?.() || 'm'], { fn: 'joys' })}${fkSw('อยู่กับที่', 'ปิดแล้วลอยตามนิ้ว', JOYFIX, { fn: 'joyfix' })}${fkSw('ถนัดซ้าย', 'ปุ่มเดินไปขวา ปุ่มใช้งานมาซ้าย', window.uiLefty?.(), { fn: 'lefty' })}` : ''}
      ${stHd('บนหน้าจอเกม')}${stPk('ชื่อเหนือหัว', '', { all: 'ทั้งหมด', name: 'แค่ชื่อ', none: 'ซ่อน' }[NAME_MODE], { fn: 'names' })}${fkSw('ล็อกปุ่มไม่ให้เลื่อน', 'กันเผลอลากปุ่มลอย', hudLocked(), { fn: 'hudlock' })}${me.tour ? fkSw('คำใบ้วันละเรื่อง', 'บอกของที่เล่นต่อกันได้ วันละ 1 บรรทัด', !me.tour.off, { fn: 'tbOff' }) : ''}${me.nx ? fkSw('ป้ายเลือกทาง', 'ทำเป้าหมายเสร็จ มี 3 ทางให้เลือกต่อ', !me.nx.off, { fn: 'ngOff' }) : ''}
      ${v ? `${stHd('โชว์หรือซ่อน')}${[['status', 'รูปกับแถบสถานะ'], ['quests', 'กล่องภารกิจ'], ['map', 'แผนที่เล็กกับนาฬิกา'], ['chat', 'หน้าต่างแชท'], ['ticker', 'ข่าววิ่ง'], ['buttons', 'ปุ่มลัด (กระเป๋า พัก ขี่รถ อิโมจิ)']].map(([k, l]) => fkSw(l, '', !!v[k], { fn: 'hudvis', k })).join('')}<p class="fkTip">ปุ่มเดิน ปุ่มใช้งาน และมือถือไม่ถูกซ่อน</p><div class="fkBt ptB">${B('โชว์ครบทุกส่วน', { fn: 'hudvisReset' }, 'flat')}</div>` : ''}`; },
    acc: () => `<div class="stI">${pplFace('me', me.name)}<span><b data-raw>${esc(me.name || '')}</b><small>${me.quick ? 'ยังไม่ได้ผูกบัญชี' : me.gmail ? esc(me.gmail) : 'เข้าด้วย ID กับ PIN'}</small></span></div>
      ${me.quick ? `<div class="mdC"><b>ตั้ง PIN ไว้กันหาย</b><small>ถ้าล้างข้อมูลเบราว์เซอร์หรือเปลี่ยนเครื่องจะเข้าไม่ได้ ตั้งแล้วเข้าด้วย ID <b>${esc(me.qid || '')}</b></small></div><div class="ivU"><input id="qPinIn" inputmode="numeric" maxlength="8" placeholder="PIN 4–8 หลัก" aria-label="PIN ใหม่">${B('ตั้ง PIN', { fn: 'qPin' }, 'primary')}</div>` : ''}
      ${G.gid ? me.gmail ? stPk('Google', 'ย้ายเครื่องก็เข้าได้', 'ผูกแล้ว แตะเพื่อยกเลิก', { t: 'glink', off: 1 }) : fkRow('🔑', 'ผูกกับ Google', 'ย้ายเครื่องก็เข้าได้', { fn: 'gLink' }) : ''}
      ${stHd('คนที่บล็อก')}${(me.blk || []).length ? me.blk.map((n, i) => `<div class="stB"><b data-raw>${esc(n)}</b>${B('เลิกบล็อก', { t: 'block', op: 'off', i })}</div>`).join('') : '<p class="fkTip">ยังไม่ได้บล็อกใคร แตะที่ตัวผู้เล่นแล้วเลือกบล็อกหรือรายงานได้</p>'}
      ${me.admin ? `${stHd('แอดมิน')}${fkRow('👑', 'เปิด God mode', '', { fn: 'open', kind: 'god' })}` : ''}
      <div class="fkBt ptB stO">${B(eerLogout(), { fn: 'logout' })}</div>
      <details class="stR"><summary>เริ่มตัวละครใหม่ทั้งหมด</summary><p>ล้างเงิน ของ บ้าน สวน งาน วุฒิ และความสำเร็จทั้งหมด แล้วเริ่มใหม่ที่จัตุรัส เอาคืนไม่ได้ (ID, PIN, ชื่อ, เบอร์โทร และรายชื่อเพื่อนยังอยู่)</p><input id="resetPin" type="password" inputmode="numeric" maxlength="8" placeholder="PIN ของคุณ" aria-label="PIN ของคุณ"><input id="resetOk" placeholder="พิมพ์คำว่า รีเซ็ต" aria-label="พิมพ์คำว่า รีเซ็ต"><div class="fkBt">${B('ลบแล้วเริ่มใหม่', { fn: 'reset' }, 'bad')}</div></details>`,
  };
  return `<h2>ตั้งค่า</h2><div class="fk stt">${fkTabBar(L.map(([k, n]) => [k, '', n, { fn: 'qtab', set: { stt: k } }, k === 'acc' && me.quick]), t)}${body[t]()}</div>`;
}
Object.assign(FN, {
  nwOk() { closePanel(); },
  bzPut(m) { const e = $('#bugIn'); if (!e) return; const t = tr(m.v); e.value = e.value.trim() ? `${e.value.trim()} ${t}` : `${t}: `; e.focus(); FX.play('click'); },
});
