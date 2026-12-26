'use strict';
/* 💬 the chat in the phone (23 Dec, user ask "แชทด้วย"): the inbox with the last line of every room and who wrote it, and a real chat room: the talkers' own faces, yours on the right, ready words to tap.
   The small chat box on the map (chatbox.js) shows the same lines. Lines live in chatLog; they carry a name only, so a face shows while that player is in town. Look = public/css/chatroom.css
   (part of game.js: the server puts this file back at its `//#part chatroom.js` line, inside game.js's wrapper) */
const CR_ROOM = { world: ['แชทโลก', 'ทุกคนในเมืองอ่านได้', 'พิมพ์ถึงทุกคน'], near: ['คนใกล้ๆ', 'ลอยเป็นคำพูดบนหัว เห็นเฉพาะคนรอบตัว', 'พิมพ์ถึงคนรอบตัว'], gang: ['แก๊ง', 'อ่านได้เฉพาะคนในแก๊ง', 'พิมพ์ถึงคนในแก๊ง'], sys: ['ข่าวเมือง', 'เรื่องที่เกิดขึ้นในเมือง', ''] };
const CR_SAY = { world: ['สวัสดีครับ', 'สวัสดีค่ะ', 'ใครว่างบ้าง', 'ไปตกปลากันไหม', 'ขอบคุณนะ'], near: ['สวัสดี', 'ชุดสวยจัง', 'ไปด้วยกันไหม', 'ขอเบอร์ได้ไหม', 'บ๊ายบาย'], gang: ['ใครอยู่บ้าง', 'ไปทำภารกิจแก๊งกัน', 'รอแป๊บนะ', 'สู้ๆ'] };
const crIn = (m, r) => blkd(m) || m.call ? false : r === 'sys' ? m.sys : !m.sys && (r === 'gang' ? m.g : r === 'world' ? m.w : !m.w && !m.g);
const crMe = m => m.id ? m.id === myId : m.name === (P.get(myId)?.name || me.name), crOn = () => [...P.values()].filter(x => !x.npc).length;
const crName = m => `${m.vl ? `<span class="vipC v${Math.min(5, m.vl)}${m.vg ? ' vg' : ''}">${m.vl | 0}</span>` : ''}${m.ac ? admChat(m) : `<b${m.adm ? ' class="admN"' : m.vl ? ` class="vipN v${Math.min(5, m.vl)}"` : ''} data-raw>${m.adm ? '👑 ' : ''}${esc(m.name)}</b>`}`;
// a room's lines: one face for a run of lines by the same person
function crHtml(r) {
  let who = null; const L = chatLog.filter(m => crIn(m, r)).slice(-50);
  const wait = CHOUT.filter(q => q.o.ch === r).map(q => `<div class="crL me wt"><div><p data-raw>⏳ ${esc(q.o.text)}</p></div></div>`).join('');   // 📮 not with the server yet
  return L.map(m => { if (m.sys) return `<div class="crS">${esc(m.text)}</div>`; const mine = crMe(m), k = mine ? 'me' : m.name, first = k !== who, big = /^[\p{Extended_Pictographic}️‍\s]{1,12}$/u.test(m.text); who = k;
    return `<div class="crL${mine ? ' me' : ''}${first ? ' f' : ''}">${mine ? '' : first ? `<button class="crF" data-m="${svJ({ fn: 'crWho', n: m.name })}" aria-label="${esc(m.name)}">${pplFace(pplIn(m.name), m.name)}</button>` : '<i></i>'}<div>${first && !mine ? `<small>${crName(m)}</small>` : ''}<p class="${big ? 'big' : ''}" data-raw>${esc(m.text)}</p></div></div>`; }).join('') + wait
    || `<div class="crNo">${r === 'sys' ? 'ยังไม่มีข่าววันนี้' : '<b>ยังไม่มีใครพูดอะไร</b>ทักคนแรกเลยไหม'}</div>`;
}
const chatHtml = () => crHtml(chatTab);
function chatPanel() {
  const gang = !!me.gang; if (!CR_ROOM[chatTab] || chatTab === 'gang' && !gang) chatTab = 'world'; const r = chatTab, R = CR_ROOM[r];
  const tab = k => [k, '', CR_ROOM[k][0], { fn: 'chatTab', tab: k }];
  const face = r === 'sys' ? '' : [...P.values()].filter(x => !x.npc && x.id !== myId && (r === 'world' || r === 'near' && Math.hypot(x.x - me.x, x.y - me.y) < 14)).slice(0, 14);
  return `<h2>แชท</h2><div class="fk fkCh cr-${r}">${fkTabBar(['world', 'near', ...gang ? ['gang'] : [], 'sys'].map(tab), r)}
    <div class="crT">${face?.length ? `<div>${face.map(x => `<button data-m="${svJ({ fn: 'modProf', pid: x.id })}" aria-label="${esc(x.name)}">${pplFace({ g: x.g, lk: x.lk || {}, of: x.of || '' }, x.name, x.afk ? 'on afk' : 'on')}</button>`).join('')}</div>` : ''}<small>${r === 'world' ? `${R[1]} · ออนไลน์ ${crOn()} คน` : r === 'near' && !face.length ? 'ตอนนี้ไม่มีใครอยู่ใกล้ๆ' : R[1]}</small></div>
    <div id="chatMsgs">${chatHtml()}</div>
    ${r === 'sys' ? '' : `<div class="crQ">${CR_SAY[r].map(t => `<button data-m="${svJ({ fn: 'crSay', v: t })}">${t}</button>`).join('')}${['😄', '👋', '❤️', '🙏', '😭'].map(t => `<button class="e" data-m="${svJ({ fn: 'crSay', v: t, add: 1 })}">${t}</button>`).join('')}</div>
    <form id="chatForm"><input id="chatIn" maxlength="120" placeholder="${R[2]}" autocomplete="off" enterkeyhint="send"><button type="submit" aria-label="ส่ง"></button></form>`}</div>`;
}
// a new line while the room is open: only the lines are drawn again, so the keyboard stays up
function crLive() { const b = $('#chatMsgs'); if (panel?.kind !== 'chat' || !b) return; const end = b.scrollHeight - b.scrollTop - b.clientHeight < 90; b.innerHTML = chatHtml(); bindPanel(b); if (end) b.scrollTop = b.scrollHeight; }
// 📥 the inbox: the story people who wrote to you, then the rooms; a tap opens each one
function phInbox() {
  const v = MSV, st = v?.step && !v.end && v.step, f = st?.npc && folkById(st.npc), last = r => [...chatLog].reverse().find(m => crIn(m, r));
  if (st?.npc && !FOLKS && !phInbox.ask) { phInbox.ask = 1; send({ t: 'folks' }); }
  const row = (pic, name, text, m, small = '', c = '') => `<button class="crR ${c}" data-m="${svJ(m)}"><span class="crP">${pic}</span><span><b>${name}</b><i>${text}</i>${small ? `<small>${small}</small>` : ''}</span><u></u></button>`;
  const room = (r, app, none) => { const m = last(r), p = m && !m.sys && pplFace(crMe(m) ? 'me' : pplIn(m.name), m.name); return row((phIco(app) || '📰') + (p || ''), CR_ROOM[r][0], m ? m.sys ? esc(m.text) : `<span data-raw>${crMe(m) ? 'คุณ' : esc(m.name)}: ${esc(m.text)}</span>` : none, { fn: 'chatGo', ct: r }, '', p ? 'two' : ''); };
  const story = !st ? '' : row(f ? folkFace(f, 50) : phIco('เรื่องเล่า'), f ? esc(f.name) : 'เรื่องหลัก', esc(msHint(st)), { fn: 'openMain' }, `บทที่ ${v.ch + 1}: ${esc(v.chs[v.ch] || '')}`, 'hot');
  const cliff = chatCliff() ? `<div class="crR hot"><span class="crP">🕯️</span><span><b>ไม่ระบุชื่อ</b><i>${hoodOn() ? 'ฉันรออยู่แล้ว ที่วัด ตรงทางเข้า 🕯️<br>มาคนเดียวนะ' : 'ฉันรู้แล้วว่าใครอยู่เบื้องหลังเรื่องนี้... แต่ตอนนี้คุยไม่ได้<br>พรุ่งนี้มาเจอฉันที่วัด ตรงทางเข้า 🥚 ไข่ก็จะฟักพอดี'}</i></span></div>` : '';
  const on = (me.friends || []).filter(f => f.on).slice(0, 8); if (on.length) ctcAsk((me.friends || []).map(f => f.p).join());
  return `<div class="cr">${on.length ? `<h4>เพื่อนที่ออนไลน์</h4><div class="crW">${on.map(f => `<button class="crW1" data-m="${svJ({ t: 'call', phone: f.p })}" ${call ? 'disabled' : ''}>${pplFace(f.p, f.n, f.afk ? 'on afk' : 'on')}<b data-raw>${esc(f.n)}</b></button>`).join('')}</div>` : ''}
    ${story || cliff ? `<h4>ข้อความถึงคุณ</h4>${story}${cliff}` : ''}<h4>ห้องแชท</h4>${room('world', 'แชท', 'คุยกับทุกคนที่ออนไลน์อยู่')}${room('near', 'เพื่อน', 'คุยกับคนที่อยู่รอบตัวคุณ')}${me.gang ? room('gang', 'แก๊ง', 'คุยกันเฉพาะคนในแก๊ง') : ''}${room('sys', 'หนังสือพิมพ์', 'เรื่องที่เกิดขึ้นในเมือง')}</div>`;
}
Object.assign(FN, {
  chatGo(m) { chatTab = m.ct; openPanel({ kind: 'chat' }); },
  crWho(m) { for (const o of P.values()) if (!o.npc && o.name === m.n) return FN.modProf({ pid: o.id }); toast('ผู้เล่นออฟไลน์ไปแล้ว', '⚪'); },
  crSay(m) { const i = $('#chatIn'); if (!i) return; i.value = (m.add ? i.value + m.v : tr(m.v)).slice(0, 120); $('#chatForm')?.classList.add('has'); },
});
