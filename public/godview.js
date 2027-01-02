'use strict';
/* 👑 God mode (admins): the first page tells what waits for you, one box finds players and orders alike, a player has a page of their own.
   A new order = one line in gvCmds (it is then found by the search, and by its key in a tab). (part of game.js: `//#part godview.js`; look = public/css/godview.css; counts = server/godhome.js) */
let GVH = null;                                                    // the first page's numbers from the server
const GV = { q: '', p: '', give: 'cash', at: 0, use: (() => { try { return JSON.parse(localStorage.lt_gv || '{}'); } catch { return {}; } })() };
// key: icon, name, line under it, what a tap sends, on now?, o = { all: everybody in town sees it, sw: a switch, w: more words to find it by }
const gvCmds = () => {
  const g = me.god || {}, G1 = (op, id) => ({ t: 'god', op, ...(id ? { id } : {}) }), sw = (i, n, s, op, on, w = '') => [i, n, s, G1(op), !!on, { sw: 1, w }], ev = (i, n, s, op, on, w = '', id) => [i, n, s, G1(op, id), !!on, { all: 1, w }];
  return {
    fill: ['💯', 'สเตตัสเต็ม', 'หายป่วย ฟื้นจากหมดสติด้วย', G1('fill'), 0, { w: 'พลังงาน เลือด สุขภาพ energy full' }],
    sea: ['🏝️', 'หมู่บ้านกลางน้ำ', 'ไปดูแมพใหม่ที่ยังไม่เปิด ผู้เล่นยังเข้าไม่ได้', G1('sea'), 0, { w: 'เกาะ ทะเล แมพ' }],
    boatstep: ['⛵', 'เลื่อนขั้นซ่อมเรือชายฮู้ด', 'กดทีละขั้นเพื่อดูเรือที่ท่าประภาคาร 0 ถึง 4 วนไป', G1('boatstep'), 0, { w: 'เรือ ท่าเรือ ฮู้ด ซ่อม' }],
    seastep: ['🔨', 'เลื่อนขั้นซ่อมหมู่บ้านกลางน้ำ', 'กดทีละขั้นเพื่อดูฉากตอนซ่อมเสร็จ 0 ถึง 5 วนไป', G1('seastep'), 0, { w: 'ทะเล ซ่อม แมพใหม่ สะพาน' }],
    warp: sw('✨', 'วาร์ป', 'เปิดแล้วแตะบนแผนที่เพื่อไปทันที', 'warp', g.warp, 'แผนที่ ไปที่ teleport'),
    invis: sw('👻', 'ล่องหน', 'ไม่ขึ้นบนแผนที่และรายชื่อออนไลน์ แชทใกล้ๆ ยังเห็น', 'invis', g.invis, 'หายตัว ซ่อน'),
    lock: sw('🛡️', 'ล็อกสเตตัสเต็ม', 'ไม่หิว ไม่ป่วย ไม่หมดสติ', 'lock', g.lock, 'อมตะ'),
    nocd: sw('⚡', 'ไม่มีคูลดาวน์', 'ทุกอย่างไม่ต้องรอ', 'nocd', g.nocd, 'รอ cooldown'),
    doors: sw('🚪', 'เข้าได้ทุกอาคาร', 'ร้านปิดหรือบ้านคนอื่นก็เข้าได้', 'doors', g.doors, 'ประตู บ้าน'),
    alljobs: sw('💼', 'ทำงานได้ทุกอาชีพ', 'ปิดแล้วทำได้เฉพาะงานตัวเอง', 'alljobs', g.alljobs !== false, 'งาน'),
    inf: sw('♾️', 'เงินกับเพชรไม่จำกัด', 'ปิดแล้วกลับไปใช้เงินจริงของคุณ', 'inf', me.monInf, 'ฟรี'),
    cloak: sw('🌑', 'ชุดคลุมแอดมินกับออร่า', 'ทุกคนเห็น', 'cloak', g.cloak, 'ชุด'),
    wings: sw('🕊️', 'ปีกนางฟ้าตอนเดิน', 'ตอนบินมีปีกให้เองอยู่แล้ว', 'wings', g.wings, 'บิน'),
    mayor: sw('🏛️', 'ลองชุดนายกเมือง', 'วงทอง เปลวไฟทอง และลิมูซีน', 'mayortry', g.mayorTry, 'รถ'),
    title: sw('🏅', `ฉายา «${esc(G.adminTitle || 'นายกเทศมนตรี')}»`, 'ปิดแล้วขึ้นฉายาที่เลือกไว้แทน', 'notitle', !g.notitle, 'ฉายา'),
    noname: sw('🙈', 'ซ่อนชื่อและฉายาบนหัว', 'ผู้เล่นไม่เห็นชื่อคุณ ของคนอื่นยังอยู่ครบ', 'noname', g.noname, 'ฉายา ไม่มีชื่อ'),
    plain: sw('🏷️', 'ชื่อบนหัวแบบธรรมดา', 'ไม่มีสีรุ้งกับมงกุฎ', 'plain', g.plain, 'ป้ายชื่อ สี'),
    gender: ['🚻', me.gender === 'f' ? 'เปลี่ยนเป็นผู้ชาย' : 'เปลี่ยนเป็นผู้หญิง', 'ชุดที่เพศใหม่ใส่ไม่ได้จะถูกถอด', G1('gender'), 0, { w: 'เพศ' }],
    fish: ev('🏆', 'แข่งตกปลา', 'รอบละ 15 นาที จบแล้วส่งรางวัล', 'fishcomp', FCS.on, 'ปลา'),
    rain: ev('🌧️', 'ฝนตก', '4 นาที', 'rain', wd?.ev?.id === 'rain', 'อากาศ'),
    newyear: ev('🎆', 'ปีใหม่', 'ลองเทศกาล 10 นาที', 'fest', wd?.fest?.id === 'newyear', 'เทศกาล พลุ', 'newyear'),
    cny: ev('🧧', 'ตรุษจีน', 'ลองเทศกาล 10 นาที', 'fest', wd?.fest?.id === 'cny', 'เทศกาล', 'cny'),
    valentine: ev('💘', 'วาเลนไทน์', 'ลองเทศกาล 10 นาที', 'fest', wd?.fest?.id === 'valentine', 'เทศกาล', 'valentine'),
    gang: ['🏴', 'ทดสอบแก๊ง', 'แก๊งคุณยึดย่านว่างที่ยืนอยู่ คลัง +200,000 กดซ้ำเพื่อปล่อย', G1('gangtest'), 0, { w: 'ย่าน' }],
    stats: ['📊', 'กราฟผู้เล่นกับรายได้', 'การกลับมาเล่น และระบบที่คนใช้', G1('stats'), 0, { w: 'วัดผล สถิติ', go: 1 }],
    pay: ['💎', 'รายการเติมเงิน', 'ยอดขาย ตรวจสลิป', { fn: 'openPayAdmin' }, 0, { w: 'สลิป ขาย', go: 1 }],
    reps: ['🚩', 'รายงานผู้เล่น', 'ปิดเสียง หรือเตะออก 10 นาที', { fn: 'gvReps' }, 0, { w: 'ผู้ช่วยดูแล ปิดเสียง', go: 1 }],
    sus: ['🛡️', 'ผู้เล่นน่าสงสัย', 'เรียงจากคะแนนจับตาสูงสุด', { fn: 'godSus' }, 0, { w: 'โกง บอท', go: 1 }],
    review: ['📝', 'ถามความเห็นผู้เล่น', 'โหวตและพิมพ์ตอบ', { fn: 'godTab', tab: 'review' }, 0, { w: 'รีวิว โหวต', go: 1 }],
    book: ['👻', 'ประวัติการสิง', 'ใครสิงใคร เมื่อไหร่', { fn: 'godTab', tab: 'book' }, 0, { go: 1 }],
    post: ['📣', 'ข้อความลงเฟส', 'ข่าวอัปเดตพร้อมลิงก์เกม', { fn: 'open', kind: 'fbpost' }, 0, { w: 'โพสต์ ข่าว', go: 1 }],
  };
};
const gvRow = (C, k) => { const [i, n, s, , on, o] = C[k], m = { fn: 'gvDo', k };
  return o.sw ? fkSw(`<i>${i}</i>${n}`, s, on, m) : o.all ? `<button class="fkSw stPk gvE ${on ? 'on' : ''}" data-m="${svJ(m)}"><span><b><i>${i}</i>${n}</b><small>${s}</small></span><em>${on ? 'หยุด' : 'เริ่ม'}</em></button>` : fkRow(i, n, s, m); };
const gvHd = (t, s = '') => `<div class="fkHd"><b>${t}</b>${s ? `<small>${s}</small>` : ''}</div>`;
const gvList = () => godFindRes?.list || [];
const gvWho = x => fkRowRaw(`${ctcFace(JSON.stringify({ g: x.g, lk: x.lk || {}, of: x.of || '' }), x.name, x.on ? 'on' : '')}`, `<span data-raw>${esc(x.name)}</span>${x.ban ? '<em class="bad">แบนอยู่</em>' : x.sus?.score >= 20 ? '<em class="bad">น่าสงสัย</em>' : x.mod ? '<em>ผู้ช่วย</em>' : ''}`, `<span data-raw>${esc(x.login)}</span> · ${esc(x.career)} · ${x.on ? 'ออนไลน์' : x.last ? friendSeenTxt(x.last) : 'ไม่ออนไลน์'}`, { fn: 'gvP', login: x.login });
const fkRowRaw = (face, t, s, m) => `<button class="fkRow gvW" data-m="${svJ(m)}">${face}<span><b>${t}</b><small>${s}</small></span><u></u></button>`;
// what the box finds: orders on this page at once, players from the server a moment later; "เงิน 5000" = set, add or take your own money
function gvFound() {
  const q = GV.q.trim().toLowerCase(); if (!q) return ''; const C = gvCmds(), n = +(/[\d,]{2,}/.exec(q)?.[0] || '').replace(/,/g, ''), hit = Object.keys(C).filter(k => [C[k][1], tr(C[k][1]), C[k][5].w].some(v => v?.toLowerCase().includes(q))).slice(0, 6), P1 = godFindRes?.q === q ? gvList() : null;
  const cash = /เงิน|money/.test(q) && n > 0 ? `<div class="fkBt gvM">${B(`เพิ่ม ${money(n)}`, { t: 'god', op: 'addmoney', v: n }, 'primary')}${B(`ลด ${money(n)}`, { t: 'god', op: 'submoney', v: n }, '', !!me.monInf)}${B(`ตั้งเป็น ${money(n)}`, { t: 'god', op: 'setmoney', v: n }, '', !!me.monInf)}</div>` : '';
  return `${cash ? gvHd('เงินของฉัน') + cash : ''}${hit.length ? gvHd('คำสั่ง') + hit.map(k => gvRow(C, k)).join('') : ''}${q.length < 2 ? '' : P1 ? P1.length ? gvHd('ผู้เล่น', `${P1.length} คน`) + P1.map(gvWho).join('') : hit.length || cash ? '' : '<p class="fkNo">ไม่พบผู้เล่นหรือคำสั่งนี้</p>' : '<p class="fkNo">กำลังค้นหา…</p>'}`;
}
const gvBox = ph => `<div class="gvQ"><input id="gvQ" type="search" enterkeyhint="search" maxlength="30" autocomplete="off" placeholder="${ph}" aria-label="${ph}" value="${esc(GV.q)}"></div>`;
const GV_TAB = {
  home() {
    if (!GVH || Date.now() - GV.at > 30e3) { GV.at = Date.now(); send({ t: 'god', op: 'home' }); }
    const H = GVH, C = gvCmds(), T = H?.todo || {}, on = Object.keys(C).filter(k => C[k][4] && k !== 'alljobs' && k !== 'title'), st = (v, l) => `<span><b>${v ?? '–'}</b><small>${l}</small></span>`;
    const todo = [['pay', '💎', 'สลิปรอตรวจ', { fn: 'openPayAdmin' }], ['rep', '🚩', 'รายงานผู้เล่น', { fn: 'gvReps' }], ['bug', '🐞', 'บั๊กที่ยังไม่ตอบ', { fn: 'godTab', tab: 'bug' }], ['sus', '🛡️', 'ผู้เล่นน่าสงสัย', { fn: 'godSus' }], ['err', '🚨', 'ข้อผิดพลาดของเซิร์ฟเวอร์', { fn: 'godTab', tab: 'bug' }]].filter(([k]) => T[k]);
    const top = [...new Set([...Object.keys(GV.use).filter(k => C[k]).sort((a, b) => GV.use[b] - GV.use[a]), 'fill', 'warp', 'invis', 'stats'])].slice(0, 4);
    return `<div class="gvS">${st(H?.on, 'ออนไลน์')}${st(H?.today, 'เข้าวันนี้')}${st(H?.fresh, 'คนใหม่')}${st(H && '฿' + H.thb.toLocaleString('en-US'), 'รายได้')}</div>${H?.no ? `<div class="gvNo">🚪 วันนี้เข้าไม่ได้เพราะเน็ตเดียวกันเต็ม: สมัคร ${H.no.signup || 0} · เล่น ${H.no.conn || 0} · เยี่ยมชม ${H.no.guest || 0} ครั้ง</div>` : ''}${gvBox('หาผู้เล่น หรือคำสั่ง เช่น ฝน, เงิน 5000')}
      <div id="gvR">${gvFound()}</div><div id="gvN"${GV.q.trim() ? ' hidden' : ''}>
      ${on.length ? gvHd('เปิดอยู่ตอนนี้', 'แตะเพื่อปิด') + `<div class="fkChips gvO">${on.map(k => `<button data-m="${svJ({ fn: 'gvDo', k })}">${C[k][0]} ${C[k][1]} <u>✕</u></button>`).join('')}</div>` : ''}
      ${H ? todo.length ? gvHd('รอคุณดูแล') + `<div class="gvT">${todo.map(([k, i, n, m]) => `<button data-m="${svJ(m)}"><i>${i}</i><span>${n}</span><b>${T[k]}</b></button>`).join('')}</div>` : '<div class="gvOk"><i>🌤️</i><span><b>เมืองเรียบร้อยดี</b><small>ไม่มีเรื่องรอคุณดูแล</small></span></div>' : ''}
      ${gvHd('ใช้บ่อย')}<div class="gvA">${top.map(k => `<button class="${C[k][4] ? 'on' : ''}" data-m="${svJ({ fn: 'gvDo', k })}"><i>${C[k][0]}</i><b>${C[k][1]}</b></button>`).join('')}</div>
      ${gvHd('ดูข้อมูล')}${['stats', 'pay', 'reps', 'review', 'book', 'post'].map(k => gvRow(C, k)).join('')}</div>`;
  },
  who() {
    const x = GV.p && gvList().find(x => x.login === GV.p); if (x) return gvPlayer(x);
    const C = gvCmds(); return `${gvBox('ไอดี ชื่อในเกม หรือเบอร์')}<div id="gvR">${GV.q.trim() ? gvFound() : gvList().length ? gvHd(godFindRes.sus ? 'น่าสงสัย' : 'ค้นล่าสุด', `${gvList().length} คน`) + gvList().map(gvWho).join('') : ''}</div><div id="gvN"${GV.q.trim() ? ' hidden' : ''}>${gvRow(C, 'sus')}${gvRow(C, 'reps')}</div>`;
  },
  me() {
    const C = gvCmds(), g = me.god || {}, R = L => L.map(k => gvRow(C, k)).join('');
    return `<div class="gvC"><b>เงินของฉัน</b><span>${me.monInf ? 'ไม่จำกัด' : money(me.money)}</span><input id="godMoney" type="text" inputmode="numeric" maxlength="15" placeholder="จำนวนเงิน" aria-label="จำนวนเงิน"><div class="fkBt">${B('เพิ่ม', { fn: 'godMoney' }, 'primary')}${B('ลด', { fn: 'godMoney', op: 'submoney' }, '', !!me.monInf)}${B('ตั้งเป็นเท่านี้', { fn: 'godMoney', op: 'setmoney' }, '', !!me.monInf)}</div>${me.monInf ? '<small>ปิดเงินไม่จำกัดก่อน จึงลดหรือตั้งยอดได้</small>' : ''}</div>
      ${R(['inf', 'fill'])}${gvHd('พลังพิเศษ')}<div class="stV"><span><b>ความเร็ว</b><em id="godSpdV">x${(g.speed || 1).toFixed(1)}</em></span><input id="godSpd" type="range" min="1" max="5" step="0.5" value="${g.speed || 1}" style="--v:${((g.speed || 1) - 1) * 25}%" aria-label="ความเร็ว"></div>${R(['warp', 'sea', 'boatstep', 'seastep', 'invis', 'lock', 'nocd', 'doors', 'alljobs'])}
      ${gvHd('หน้าตา')}<div class="gvC"><b>ชื่อของฉัน</b><input id="godName" maxlength="16" placeholder="ชื่อใหม่ 2–16 ตัว" aria-label="ชื่อใหม่" value="${esc(me.name || '')}"><div class="fkBt">${B('บันทึกชื่อ', { fn: 'godName' }, 'primary')}</div></div>${R(['cloak', 'wings', 'mayor', 'title', 'noname', 'plain', 'gender'])}<div class="gvC"><b>สีชื่อในแชทโลก</b><div class="gvK">${[['rain', 'รุ้ง'], ['gold', 'ทอง'], ['fire', 'ไฟ'], ['ice', 'ฟ้า'], ['pink', 'ชมพู'], ['jade', 'หยก']].map(([k, n]) => `<button class="${(g.cc || 'rain') === k ? 'on' : ''}" data-m="${svJ({ t: 'god', op: 'chatcol', id: k })}">${admChat({ ac: k, name: n })}</button>`).join('')}</div></div>`;
  },
  event() {
    const C = gvCmds(), R = L => L.map(k => gvRow(C, k)).join('');
    return `${gvHd('เกมทั้งเมือง', 'ทุกคนเห็น')}${R(['fish'])}${gvHd('อากาศกับเทศกาล', 'ทุกคนเห็น')}${R(['rain', 'newyear', 'cny', 'valentine'])}
      ${gvHd('ลองดูฤดู', 'เห็นคนเดียว แตะซ้ำเพื่อกลับ')}<div class="gvA">${[['h', '☀️', 'ร้อน'], ['r', '🌧️', 'ฝน'], ['a', '🍂', 'ใบไม้ร่วง'], ['w', '❄️', 'หนาว']].map(([k, i, n]) => `<button class="${SEA.try === k ? 'on' : ''}" data-m="${svJ({ fn: 'seaTry', k })}"><i>${i}</i><b>${n}</b></button>`).join('')}</div>${gvHd('ทดสอบระบบ')}${R(['gang'])}`;
  },
  bug() {
    const L = (bugList || []).filter(b => !b.rep), day = t => new Date(t).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }), neu = L.filter(b => !b.done), old = L.filter(b => b.done);
    const it = b => `<div class="gvB"><b data-raw>${esc(b.text)}</b><small><span data-raw>${esc(b.by)}</span> · ${esc(b.where)} · ${day(b.t)}</small>${b.img ? `<img class="zoomImg" src="${b.img}" alt="">` : ''}${b.st ? `<details><summary>รายละเอียดเครื่อง</summary><code data-raw>${esc(b.st)}</code></details>` : ''}<div class="fkBt">${b.login ? B('ดูผู้เล่น', { fn: 'gvP', login: b.login }) : ''}${b.done ? '' : B('แก้แล้ว แจ้งผู้เล่น', { fn: 'bugReply', bt: b.t, login: b.login || '' }, 'primary')}</div></div>`;
    return `${bugErrs.length ? `<details class="gvD"><summary>🚨 ข้อผิดพลาดของเซิร์ฟเวอร์ <em>${bugErrs.length}</em></summary>${bugErrs.map(r => `<div class="gvB" data-raw><b>${esc(r.msg)}</b><small>×${r.n} · ${esc(r.where)} · ${day(r.last)}</small><code>${esc(r.stack)}</code></div>`).join('')}</details>` : ''}
      ${gvHd('ยังไม่ตอบ', bugList ? `${neu.length} เรื่อง` : '')}${bugList ? neu.map(it).join('') || '<div class="gvOk"><i>🎉</i><span><b>ตอบครบทุกเรื่องแล้ว</b></span></div>' : '<p class="fkNo">กำลังโหลด…</p>'}
      ${old.length ? `<details class="gvD"><summary>แก้แล้ว <em>${old.length}</em></summary>${old.map(it).join('')}<div class="fkBt">${B('ลบที่แก้แล้วออก', { fn: 'gvClear' }, 'flat')}</div></details>` : ''}<div class="fkBt gvM">${B('โหลดใหม่', { t: 'god', op: 'bugs' })}</div>`;
  },
  review: () => revAdmin(),
  book: () => { if (!posBook) send({ t: 'god', op: 'possbook' }); return posBook ? posBook.map(([t, a, w, s]) => `<div class="gvB"><b><span data-raw>${esc(a)}</span> สิง <span data-raw>${esc(w)}</span></b><small>${new Date(t).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })} · ${s ? `นาน ${s < 60 ? `${s} วินาที` : `${Math.round(s / 60)} นาที`}` : 'กำลังดูอยู่'}</small></div>`).join('') || '<p class="fkNo">ยังไม่มีใครสิงใคร</p>' : '<p class="fkNo">กำลังโหลด…</p>'; },
};
// one player: what they have, what looks odd, then every order in its own drawer
function gvPlayer(x) {
  const d = t => t ? new Date(t).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) : '—', L = { login: x.login }, D = (t, h) => `<details class="gvD"><summary>${t}</summary>${h}</details>`, gm = GV.give === 'gems', warn = [];
  if (x.sus?.rows?.length) warn.push([x.sus.score >= 20, `จับตา 24 ชม. คะแนน ${x.sus.score}`, x.sus.rows.map(([k, n]) => `${esc(k)} ×${n}`).join(' · ')]);
  if (x.doc?.bot || x.doc?.sus) warn.push([1, x.doc.bot ? 'งานหมอเหมือนบอท' : 'งานหมอน่าสงสัย', `${x.doc.n} เคส ถูก ${x.doc.acc}% ตอบเฉลี่ย ${(x.doc.med / 1000).toFixed(1)} วิ`]);
  if (x.alts?.length) warn.push([x.alts.some(o => o.ban), 'อาจเป็นคนเดียวกับ', x.alts.map(o => `<span data-raw>${esc(o.name || o.login)}</span> (${esc(o.how)}${o.ban ? ' แบนอยู่' : ''})`).join(', ')]);
  return `<button class="gvBk" data-m="${svJ({ fn: 'gvP', login: '' })}">กลับไปรายชื่อ</button><div class="gvP">${ctcFace(JSON.stringify({ g: x.g, lk: x.lk || {}, of: x.of || '' }), x.name, x.on ? 'on' : '')}<span><b data-raw>${esc(x.name)}</b><small><span data-raw>${esc(x.login)}</span> · ${esc(x.career)}</small><small>${x.on ? 'ออนไลน์อยู่' : `ออนไลน์ล่าสุด ${x.last ? d(x.last) : esc(x.lastDay || '—')}`}</small></span></div>
    <div class="gvS in"><span><b>${gvNum(x.money)}</b><small>เงินสด</small></span><span><b>${gvNum(x.bank)}</b><small>ธนาคาร</small></span><span><b>${gvNum(x.gems)}</b><small>เพชร</small></span><span><b>${x.days}</b><small>วันที่เข้า</small></span></div>
    ${x.ban ? `<div class="gvX bad"><b>ถูกแบน${x.ban.until ? `ถึง ${d(x.ban.until)}` : 'ถาวร'}</b><small>${esc(x.ban.why || 'ไม่ได้ใส่เหตุผล')} · ${esc(x.ban.by || '')}</small><div class="fkBt">${B('ปลดแบน', { fn: 'godUnban', ...L }, 'primary')}</div></div>` : ''}
    ${warn.map(([bad, t, s]) => `<div class="gvX ${bad ? 'bad' : ''}"><b>${t}</b><small>${s}</small></div>`).join('')}
    <div class="fkBt gvM">${B(x.on ? '👻 สิง ดูสดๆ' : '👻 สิงได้ตอนออนไลน์', { fn: 'posGo', ...L }, 'primary', !x.on)}${B('ประวัติการเงิน', { fn: 'godLedger', ...L })}</div>
    <div class="gvC"><b>ส่งของหรือหักคืน</b><div class="gvK">${[['cash', 'เงินสด'], ['bank', 'ธนาคาร'], ['gems', 'เพชร']].map(([k, n]) => `<button class="${GV.give === k ? 'on' : ''}" aria-pressed="${GV.give === k}" data-m="${svJ({ fn: 'gvKind', k })}">${n}</button>`).join('')}</div>
      <input id="gvN1" type="text" inputmode="numeric" maxlength="11" placeholder="${gm ? 'จำนวนเพชร' : 'จำนวนเงิน'}" aria-label="จำนวน"><div class="fkChips">${(gm ? [10, 50, 100, 500] : [1000, 5000, 20000, 100000]).map(v => `<button data-m="${svJ({ fn: 'gvAdd', v })}">+${v.toLocaleString('en-US')}</button>`).join('')}</div>
      <input id="gvW" maxlength="80" placeholder="เหตุผล ผู้เล่นเห็นในจดหมาย" aria-label="เหตุผล"><div class="fkChips">${['ชดเชยบั๊ก', 'รางวัลกิจกรรม', 'เงินไม่เข้า', 'ขอบคุณที่แจ้งบั๊ก'].map(v => `<button data-m="${svJ({ fn: 'gvWhy', v })}">${v}</button>`).join('')}</div><div class="fkBt">${B('ส่งให้', { fn: 'gvGive', ...L }, 'primary')}${B('หักคืน', { fn: 'gvGive', ...L, neg: 1 }, 'bad')}</div></div>
    ${D('ช่วยเหลือ', `<div class="gvF"><input id="godPin_${esc(x.login)}" inputmode="numeric" maxlength="8" placeholder="PIN ใหม่ 4–8 หลัก" aria-label="PIN ใหม่">${B('ตั้ง PIN', { fn: 'godPin', ...L })}</div>${x.buys?.length ? `<div class="gvF"><select id="godRf_${esc(x.login)}" aria-label="ของที่จะคืน">${x.buys.map(([k, n, p, g]) => `<option value="${esc(k)}">${esc(n)} · ${g ? '💎' + g : money(p)}</option>`).join('')}</select>${B('คืนของ คืนเงิน', { fn: 'godRefund', ...L })}</div>` : ''}<div class="fkBt">${B('บัตรรายเดือน + เพชร', { fn: 'godCard', ...L, gems: 1 })}${B('บัตรอย่างเดียว', { fn: 'godCard', ...L })}</div>${x.cardTo ? `<p class="fkTip">บัตรใช้ได้ถึง ${d(x.cardTo)}</p>` : ''}`)}
    ${D('ดูแลและลงโทษ', `${x.ban ? '' : `<div class="gvF"><select id="godBanD_${esc(x.login)}" aria-label="แบนกี่วัน"><option value="1">1 วัน</option><option value="3">3 วัน</option><option value="7">7 วัน</option><option value="30">30 วัน</option><option value="0">ถาวร</option></select><input id="godBanW_${esc(x.login)}" maxlength="80" placeholder="เหตุผล" aria-label="เหตุผล">${B('แบน', { fn: 'godBan', ...L }, 'bad')}</div>`}<div class="fkBt">${B(x.mod ? 'ถอดผู้ช่วยดูแล' : 'ตั้งเป็นผู้ช่วยดูแล', { fn: 'godMod', ...L, on: x.mod ? 1 : 0 })}${B('รีเซ็ตเลเวลบริษัท', { fn: 'godResetXp', ...L })}</div>`)}
    ${D('ข้อมูลบัญชี', `<ul class="gvI"><li><small>เบอร์</small><b data-raw>${esc(String(x.phone || '—'))}</b></li><li><small>Google</small><b>${x.gmail ? 'ผูกแล้ว' : 'ไม่ได้ผูก'}</b></li><li><small>สมัคร</small><b>${d(x.created)}</b></li>${x.house ? `<li><small>บ้าน</small><b>#${x.house}</b></li>` : ''}${x.en ? `<li><small>พลังงานตอนนี้</small><b>${x.en.now}</b></li>` : ''}</ul>${x.en?.rows?.length ? `<p class="fkTip">พลังงาน 1 ชม.ล่าสุด: ${x.en.rows.map(([k, v, n]) => `${esc(k.replace(/^-/, ''))} ${v > 0 ? '+' : ''}${v} (${n})`).join(' · ')}</p>` : ''}${x.doc && !x.doc.bot && !x.doc.sus ? `<p class="fkTip">งานหมอ ${x.doc.n} เคส ถูก ${x.doc.acc}%</p>` : ''}`)}`;
}
const gvNum = n => { n = n || 0; const a = Math.abs(n); return a >= 1e9 ? (n / 1e9).toFixed(a < 1e10 ? 2 : 1) + 'B' : a >= 1e6 ? (n / 1e6).toFixed(a < 1e7 ? 2 : 1) + 'M' : n.toLocaleString('en-US'); };
function godPanel() {
  if (!me.admin) return ''; if (!GV_TAB[godTab]) godTab = 'home'; const T = GVH?.todo || {}, sub = { review: 'ถามความเห็นผู้เล่น', book: 'ประวัติการสิง' }[godTab];
  return `<h2>God mode</h2><div class="fk gv ${godTab}">${sub ? fkTop('กลับ', { fn: 'godTab', tab: 'home' }, sub) : fkTabBar([['home', '👑', 'หน้าแรก'], ['who', '🔎', 'ผู้เล่น', T.sus], ['me', '🧍', 'ตัวฉัน'], ['event', '🎉', 'อีเวนต์'], ['bug', '🐞', 'บั๊ก', T.bug || T.err]].map(([k, i, n, dot]) => [k, '', n, { fn: 'godTab', tab: k }, dot]), godTab)}${GV_TAB[godTab]()}</div>`;
}
let gvLate = 0;
function gvShow() { const r = $('#gvR'); if (!r) return; r.innerHTML = gvFound(); const n = $('#gvN'); if (n) n.hidden = !!GV.q.trim(); bindPanel(r); ctcBind(r); }
document.addEventListener('input', e => {
  if (e.target.id !== 'gvQ') return; GV.q = e.target.value; gvShow(); clearTimeout(gvLate); const q = GV.q.trim().toLowerCase(); if (q.length > 1) gvLate = setTimeout(() => send({ t: 'god', op: 'find', q }), 320);
});
const gvIn = () => $('#gvN1'), gvVal = () => Math.round(+(gvIn()?.value || '').replace(/[^\d]/g, '') || 0);
Object.assign(FN, {
  godTab(m) { godTab = m.tab; GV.p = ''; GV.q = ''; if (m.tab === 'bug') send({ t: 'god', op: 'bugs' }); if (m.tab === 'review') send({ t: 'review', op: 'list' }); if (m.tab === 'home') GV.at = 0; FX.play('click'); $('#panelBody').parentElement.scrollTop = 0; refreshPanel(true); },
  gvDo(m, root) {
    const c = gvCmds()[m.k]; if (!c) return; if (c[5].all && !c[4] && !confirm(`เริ่ม${c[1]}เลยไหม?\nทุกคนในเมืองจะเห็น`)) return;
    GV.use[m.k] = (GV.use[m.k] || 0) + 1; try { localStorage.lt_gv = JSON.stringify(GV.use); } catch { } document.activeElement?.blur?.(); FX.play('click');
    if (c[3].fn) FN[c[3].fn](c[3], root); else send(c[3]); if (m.k === 'warp' && !c[4]) return void setTimeout(() => FN.map(), 250);   // warp on = the map is what you want next
    if (c[5].all) setTimeout(() => { if (panel?.kind === 'god') refreshPanel(true); }, 700);
  },
  gvP(m) { GV.p = m.login; godTab = 'who'; GV.q = ''; if (m.login && !gvList().some(x => x.login === m.login)) send({ t: 'god', op: 'find', q: m.login }); FX.play('click'); $('#panelBody').parentElement.scrollTop = 0; refreshPanel(true); },
  gvReps() { modReps = null; send({ t: 'mod', op: 'reps' }); openPanel({ kind: 'mod' }); },
  godSus() { GV.p = ''; GV.q = ''; godTab = 'who'; send({ t: 'god', op: 'suslist' }); },
  godFind(m) { send({ t: 'god', op: 'find', q: m?.login || GV.p || GV.q }); },
  gvKind(m) { GV.give = m.k; refreshPanel(true); },
  gvAdd(m) { const e = gvIn(); if (e) e.value = (gvVal() + m.v).toLocaleString('en-US'); FX.play('click'); },
  gvWhy(m) { const e = $('#gvW'); if (e) e.value = m.v; FX.play('click'); },
  gvGive(m) {
    const x = gvList().find(x => x.login === m.login), n = gvVal(), why = $('#gvW')?.value.trim() || '', k = GV.give; if (!x) return; if (!n) return toast('ใส่จำนวนก่อน', '💰', false);
    const had = { cash: x.money, bank: x.bank, gems: x.gems }[k] || 0, to = Math.max(0, had + (m.neg ? -n : n)), u = v => k === 'gems' ? `💎${v.toLocaleString('en-US')}` : money(v), nm = { cash: 'เงินสด', bank: 'เงินธนาคาร', gems: 'เพชร' }[k];
    if (!confirm(`${m.neg ? 'หัก' : 'ส่ง'}${nm} ${u(n)}\n${x.name} (${x.login})\n${u(had)} → ${u(to)}${why ? '' : '\n\nยังไม่ได้ใส่เหตุผล'}`)) return;
    send({ t: 'god', op: { cash: 'givemoney', bank: 'givebank', gems: 'givegems' }[k], login: m.login, n: m.neg ? -n : n, why }); gvIn().value = ''; setTimeout(() => FN.godFind(m), 400);
  },
  gvClear() { if (confirm('ลบรายงานที่แก้แล้วออกทั้งหมด?')) send({ t: 'god', op: 'bugclear', done: 1 }); },
});
