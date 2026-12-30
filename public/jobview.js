'use strict';
/* 💼 the jobs window (24 Dec, user ask: pretty and fun to use): your own job as a staff card (you in uniform, level, rank, pay, the job at hand), and the job board where every poster shows YOU in that job's uniform; tap = what the work is, what you need, the way there.
   (part of game.js: the server puts this file back at its `//#part jobview.js` line, inside game.js's wrapper) Look = public/css/jobview.css */
const JB_BG = { office: 0, merchant: 4, doctor: 10, police: 0, beggar: 1, monk: 4, cashier: 10, templeboy: 1, undertaker: 5, mechanic: 8, thug: 4, photographer: 1, detective: 5, courier: 0, chef: 4, bartender: 5, teacher: 10, rancher: 7, rider: 0, brahmin: 11, shaman: 5 };
const jbWho = c => STAFF.find(x => x.career === c && !x.keeper), jbMiss = c => (G.careers[c]?.need || []).filter(l => !lic(l)), jbMe = c => ({ ...pplMe(), of: c }), jbAt = c => jbWho(c)?.st || G.careers[c].where, jbPl = c => /^gate_temple|^wat_/.test(G.careers[c].where) ? 'วัด' : String(STN(G.careers[c].where)?.label || AREA[STN(jbAt(c))?.area]?.name || '').replace(/\s*(\(.*|·.*)$/, '');
function jobPanel(p) {
  const none = me.career === 'none', tab = none ? 'find' : p.jt || (p.soc ? 'find' : 'me');
  return `<h2>งาน</h2><div class="fk jb">${none ? fkName('หางาน') : fkTabBar([['me', '', 'งานของฉัน', { fn: 'qtab', set: { jt: 'me' } }], ['find', '', 'หางานใหม่', { fn: 'qtab', set: { jt: 'find' } }]], tab)}${tab === 'me' ? jbMine() : jbFind(p)}</div>`;
}
const jbBar = (v, n) => `<span class="fkBar"><s style="width:${Math.min(100, v / (n || 1) * 100).toFixed(1)}%"></s><b>${(Math.floor(v * 10) / 10).toLocaleString()} / ${Number(n).toLocaleString()}</b></span>`;
function jbMine() {
  const c = me.career, C = G.careers[c], r = me.rank, x = me.jx, xp = x && c !== 'office', ks = Object.keys(G.jobGames || {}).filter(k => G.jobGames[k].career === c);
  const fact = [r?.t && ['ตำแหน่ง', esc(r.t)], r?.sal && ['เงินเดือนวันนี้', `${money(r.sal)} ${r.paid ? '<em>รับแล้ว</em>' : ''}`], x?.pay && ['ค่าแรงเพิ่ม', `+${x.pay}%`], (me.fans || 0) >= 3 && ['ลูกค้าประจำ', `${me.fans} คน`]].filter(Boolean);
  const next = misOnward() && !misWait() ? jbMis(c) : '';   // ⏭️ right after a job: the next three come first
  return `${next}<div class="jbC">${pplPic({ bg: JB_BG[c] ?? 0, L: [{ f: { ...pplMe() }, x: 50 }], h: .82, d: .02 })}<div><small>บัตรพนักงาน</small><b>${esc(C.name)}</b><u>เลเวล ${me.lv}</u>${xp ? '<small>EXP ของงาน</small>' : ''}${xp ? jbBar(x.cur, x.need) : ''}<i data-raw>${esc(me.name)}</i></div></div>
    ${fact.length ? `<dl class="jbF">${fact.map(([t, v]) => `<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}
    ${r?.exam ? `<div class="mdC"><b>พร้อมสอบเลื่อนขั้นแล้ว</b><small>รับงานจาก${esc(jbWho(c)?.short || 'เจ้าหน้าที่')} ทำให้ได้ 2 ดาวขึ้นไป</small></div>` : r?.next ? `<p class="fkTip">ขั้นต่อไป <b>${esc(r.next.t)}</b> ที่เลเวล ${r.next.L} เงินเดือน ${money(r.next.sal)}</p>` : ''}
    ${sftBox(c)}${next ? '' : jbMis(c)}
    ${ks.map(k => `<button class="jbG" data-m="${svJ({ fn: 'guide', key: OWN_AT[c] || jbAt(c) })}"><i>${G.jobGames[k].icon}</i><span><b>${esc(G.jobGames[k].name)}</b><small>เล่นต่อเนื่อง ค่าแรงเพิ่มรอบละ 5% สูงสุด 25%</small></span><u>ไปทำงาน</u></button>`).join('')}
    ${c === 'doctor' && AREA[areaOf(P.get(myId)?.x, P.get(myId)?.y)?.id]?.kind === 'map' ? fkRow('🚑', 'เรียกรถโรงพยาบาลมารับ', 'ฟรี', { t: 'docamb' }) : ''}
    ${jbBook()}${me.admin ? `<div class="fkHd"><b>แอดมิน: เริ่มภารกิจของอาชีพไหนก็ได้</b></div><div class="fkChips">${['office', 'merchant', 'chef', 'doctor', 'police', 'beggar', 'rider'].map(k => `<button data-m="${svJ({ t: 'mission', op: 'start', car: k })}">${esc(G.careers[k].name)}</button>`).join('')}</div>` : ''}
    <div class="fkBt jbQ">${B('ลาออกจากงานนี้', { fn: 'resignAsk' }, 'flat')}</div>`;
}
// 📋 the job at hand (steps as a check list), or whom to ask for one
function jbMis(c) {
  const m = me.mis, w = jbWho(c), cd = Math.max(0, Math.ceil(((me.misNext || 0) - (Date.now() + clockOff)) / 1000));
  if (m?.kind === 'icu') return '<div class="mdC"><b>กำลังทำเคสฉุกเฉินที่ ICU</b><small>ไปที่เตียงคนไข้ให้ทันเวลา</small></div>';
  if (m) return `<article class="jbM"><header><i>${m.icon}</i><span><b>${esc(m.title)}</b><small>เหลือเวลา <b class="miscd"></b></small></span></header>${m.exam ? '<em>ข้อสอบเลื่อนขั้น ต้องได้ 2 ดาว</em>' : ''}<p>${esc(m.story)}</p><ol>${m.steps.map((s, j) => `<li class="${s.done ? 'ok' : j === m.i ? 'on' : ''}">${esc(s.label)}</li>`).join('')}</ol><div class="fkBt">${B('ยกเลิกงานนี้', { t: 'mission', op: 'quit' }, 'flat')}</div></article>`;
  if (!w) return '';
  if (misOnward() && !cd && me.misO?.length) return `<div class="fkHd"><b>เลือกงานต่อได้เลย</b><small>ใช้พลังงาน 5</small></div>${sfPick(c, w.st, me.misO, { fn: 'nextJob' })}`;
  return `<div class="jbW">${fkPic({ name: w.name, lv: 1 })}<span><b>${cd > 0 ? 'งานใหม่กำลังมา' : 'มีงานรออยู่'}</b><small>${cd > 0 ? `อีก ${cd} วินาที ` : ''}คุยกับ${esc(tr(w.short || w.name))}${AREA[STN(w.st)?.area]?.name ? ` ที่${esc(tr(AREA[STN(w.st).area].name))}` : ''}</small></span><button data-m="${svJ({ fn: 'guide', key: w.st })}">ไปรับงาน</button></div>`;
}
// 🕵️ the detective's case notebook
function jbBook() {
  const cs = me.cases || []; if (me.career !== 'detective' && !cs.length) return '';
  return `<div class="fkHd"><b>สมุดคดี</b><small>ปิดแล้ว ${cs.length} คดี</small></div>${cs.slice(-12).reverse().map(c => `<div class="jbB"><b>${c.i || '🔎'} ${esc(c.t)}</b><small>${new Date(c.d).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}</small>${(c.c || []).length ? `<p>${c.c.map(esc).join(' → ')}</p>` : ''}</div>`).join('') || '<p class="fkNo">ยังไม่มีคดี รับคดีแรกกับผู้กองเดชที่หอสมุดเมือง</p>'}`;
}
function jbFind(p) {
  const L = Object.entries(G.careers).filter(([id, c]) => id !== 'none' && id !== me.career && !c.secret && (!p.licensedOnly || !jbMiss(id).length)).map(([id]) => id);
  return `${me.jobWait > 0 ? `<p class="stTip">สมัครงานใหม่ได้ในอีก ${Math.ceil(me.jobWait / 60000)} นาที</p>` : ''}${me.rod ? '' : `<div class="mkAsk"><span><b>ยังไม่มีเงินเลย?</b><small>ซื้อเบ็ด ${money(G.fishing.rod)} กับน้าเล็ก แล้วตกปลาขาย ไม่ต้องสมัครงาน</small></span><button data-m="${svJ({ fn: 'guide', key: 'staff_fishing' })}">พาไป</button></div>`}
    <div class="fkHd"><span><b>รับสมัครอยู่ ${L.length} งาน</b><small>เปลี่ยนงานแล้วรอ 5 นาทีถึงสมัครใหม่ได้</small></span></div>${Object.values(G.careers).some(c => !c.secret && c.need?.length) ? `<div class="fkChips">${[['ทุกงาน', 0], ['ทำได้เลย', 1]].map(([l, v]) => `<button class="${!!p.licensedOnly === !!v ? 'on' : ''}" data-m="${svJ({ fn: 'mtab', set: { licensedOnly: v } })}">${l}</button>`).join('')}</div>` : ''}
    <div class="fkG jbP lzP">${L.map(id => `<button class="fkC" data-m="${svJ({ fn: 'fkPop', k: 'jbOne', id })}"><span>${pplPic({ bg: JB_BG[id] ?? 0, L: [{ f: jbMe(id), x: 50 }], h: .86, d: .04 })}</span><b>${esc(G.careers[id].name)}</b><small>${jbMiss(id).length ? `ต้องมี${esc(G.licenses[jbMiss(id)[0]].name)}` : esc(tr(jbPl(id)))}</small></button>`).join('')}</div>`;
}
FKPOP.jbOne = q => { const id = q.id, C = G.careers[id], w = jbWho(id), miss = jbMiss(id); if (!C) return '';
  return `${pplPic({ c: 'jbBig', bg: JB_BG[id] ?? 0, L: [{ f: jbMe(id), x: 50 }], h: .84, d: .03 })}<h3 class="ggPh">${esc(C.name)}</h3><ul class="jbD">${String(C.desc || '').split(' · ').map(s => `<li>${s}</li>`).join('')}</ul>
    <dl class="bgD">${w ? `<div><dt>สมัครกับ</dt><dd>${esc(tr(w.short || w.name))}</dd></div>` : ''}<div><dt>ที่ไหน</dt><dd>${esc(tr(jbPl(id)))}</dd></div>${(C.need || []).map(l => `<div><dt>${esc(G.licenses[l].name)}</dt><dd class="${lic(l) ? 'ok' : 'no'}">${lic(l) ? 'มีแล้ว' : 'ยังไม่มี'}</dd></div>`).join('')}</dl>
    <div class="fkBt ptB">${id === me.career ? B('ลาออกจากงานนี้', { fn: 'resignAsk' }, 'flat') : miss.length ? B(miss[0] === 'driving' ? 'ไปสอบใบขับขี่' : 'ไปเรียนที่มหาวิทยาลัย', { fn: 'guide', key: G.licenses[miss[0]].where }, 'primary') : B('เดินไปสมัคร', { fn: 'guide', key: jbAt(id) }, 'primary')}</div>`; };
