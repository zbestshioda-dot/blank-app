/* 📇 the phone's contact list: my number on a card, friends with their own faces (starred → online → offline), one tap to call or to go to them, a tap on the row = number, star, visit, delete.
   Rules + who may see whom: server/contacts.js; look = public/css/contacts.css */
let CTC_FACE = null, CTC_ASK = 0, CTC_KEY = '';   // phone → { g, lk, of }: asked when the list is opened, again when it changed or a minute later
const CTC_CV = new Map();                         // painted faces, kept while the list is drawn again (every few seconds)
const CTC_BG = ['#cfe7f3', '#d3eac6', '#fcdcbf', '#e0d5f2', '#fae7a9', '#f8d3d9'];
const ctcNo = p => String(p || '').replace(/^(\d{3})(\d+)$/, '$1-$2');
const ctcTel = (() => { const px = ['.XXX.........', 'XXXXX........', 'XXXXX........', 'XXXX.........', '.XXX.........', '.XXXX........', '..XXXX.......', '...XXXX...X..', '....XXXXXXXX.', '.....XXXXXXXX', '.......XXXXXX', '........XXXX.']; let d = ''; px.forEach((r, y) => r.replace(/X+/g, (m, x) => { d += `M${x} ${y}h${m.length}v1h-${m.length}z`; return m; })); return `<svg viewBox="0 0 13 12" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`; })();   // ☎️ a real handset (the 📞 emoji is drawn as a mobile)
// a face = the friend's own character; the first letter of the name until it is here, or when we may not see it
const ctcFace = (k, n, dot = '') => `<span class="ctcF ${dot}"><span style="background:${CTC_BG[[...String(n || '')].reduce((x, c) => (x * 31 + c.charCodeAt(0)) >>> 0, 7) % CTC_BG.length]}"><b data-raw>${esc([...String(n || '?')][0].toUpperCase())}</b><canvas data-cf="${esc(k)}" width="112" height="112"></canvas></span></span>`;
const ctcB = (cls, m, label, body, off) => `<button class="${cls}" data-m="${lbJ(m)}" aria-label="${esc(label)}" title="${esc(label)}" ${off ? 'disabled' : ''}>${body}</button>`;
function ctcRow(f, p) {
  const st = f.on ? f.afk ? 'ไม่อยู่หน้าจอ' : esc(f.where || 'ออนไลน์') : friendSeenTxt(f.lastOff), open = p.cx === f.p && !p.cDel;
  const acts = p.cDel ? ctcB('ctcDel', { fn: 'delContact', phone: f.p, n: f.n }, 'ลบเบอร์', 'ลบเบอร์')
    : `${f.on ? ctcB('ctcGo', { t: 'friendgo', phone: f.p }, 'ไปหา', 'ไปหา') : ''}${ctcB('ctcCall' + (f.on ? '' : ' off'), { t: 'call', phone: f.p }, 'โทร', ctcTel, !!call)}`;
  return `<div class="ctcR${open ? ' open' : ''}"><div class="ctcRow" role="button" data-m="${lbJ({ fn: 'ctcOpen', p: f.p })}">${ctcFace(f.p, f.n, f.on ? f.afk ? 'on afk' : 'on' : 'off')}<div class="ctcT"><b><span data-raw>${esc(f.n)}</span>${f.fav ? '<i>⭐</i>' : ''}</b><small>${st}</small></div></div><div class="ctcA">${acts}</div></div>${open ? `<div class="ctcX"><div class="ctcNum">เบอร์ <b>${ctcNo(f.p)}</b>${ctcB('ctcS', { fn: 'ctcCopy', v: f.p }, 'คัดลอก', 'คัดลอก')}</div><div class="ctcXb">${ctcB('ctcS' + (f.fav ? ' on' : ''), { t: 'contact_pin', phone: f.p }, f.fav ? 'เอาออกจากคนโปรด' : 'ตั้งเป็นคนโปรด', '⭐ คนโปรด')}${f.home ? ctcB('ctcS', { t: 'visit', p: f.p }, 'ไปบ้านเพื่อน', '🏡 ไปบ้าน') : ''}${ctcB('ctcS red', { fn: 'delContact', phone: f.p, n: f.n }, 'ลบเบอร์', 'ลบเบอร์')}</div></div>` : ''}`;
}
function ctcBody(p) {
  const F = new Map((me.friends || []).map(f => [f.p, f])), all = (me.contacts || []).map(c => ({ n: c.n, fav: c.fav, ...F.get(c.p), p: c.p })), byN = (x, y) => String(x.n).localeCompare(String(y.n), 'th');
  if (!all.length) p.cDel = 0; else ctcAsk(all.map(f => f.p).join());
  const fav = all.filter(f => f.fav).sort((x, y) => !!y.on - !!x.on || byN(x, y)), on = all.filter(f => !f.fav && f.on).sort(byN), off = all.filter(f => !f.fav && !f.on), abc = off.length > 12;   // a long list is found by letter, a short one by who was here last
  off.sort((x, y) => abc ? byN(x, y) : (y.lastOff || 0) - (x.lastOff || 0) || byN(x, y));
  let edit = ctcB('ctcEd', { fn: 'qtab', set: { cDel: p.cDel ? 0 : 1 } }, 'แก้ไข', p.cDel ? 'เสร็จ' : 'แก้ไข'), letter = '', rows = '';
  const head = (t, n, c = '') => { const h = `<div class="ctcH ${c}"><b>${t}</b><em>${n}</em>${edit}</div>`; edit = ''; return h; };
  if (fav.length) rows += head('คนโปรด', fav.length) + `<div class="ctcG">${fav.map(f => ctcRow(f, p)).join('')}</div>`;
  if (on.length) rows += head('ออนไลน์ตอนนี้', on.length, 'on') + `<div class="ctcG">${on.map(f => ctcRow(f, p)).join('')}</div>`;
  if (off.length) rows += head(fav.length || on.length ? 'ออฟไลน์' : 'เพื่อนของฉัน', off.length) + `<div class="ctcG">${off.map(f => { const l = [...String(f.n || '?')][0].toUpperCase(), h = abc && l !== letter ? `<div class="ctcL" data-raw>${esc(l)}</div>` : ''; letter = l; return h + ctcRow(f, p); }).join('')}</div>`;
  const none = `<div class="ctcNone"><b>ยังไม่มีเพื่อนในเครื่อง</b><p>เดินไปหาผู้เล่นในเมือง กด "คุย" แล้วกด "ขอเบอร์"</p><p>หรือใส่เบอร์ 6 หลักของเพื่อนข้างบน แล้วกด "บันทึก"</p></div>`;
  return `<div class="ctc"><div class="ctcTop"><div class="ctcMe tap" role="button" data-m="${lbJ({ fn: 'ctcCopy', v: me.phone })}">${ctcFace('me', me.name)}<div class="ctcT"><small>เบอร์ของฉัน</small><strong>${ctcNo(me.phone)}</strong><small>แตะเพื่อคัดลอก</small></div><i>📋</i></div>
    <div class="ctcDial"><input id="phIn" inputmode="numeric" maxlength="6" placeholder="ใส่เบอร์ 6 หลัก" aria-label="ใส่เบอร์ 6 หลัก">${ctcB('ctcCall', { fn: 'dialNum' }, 'โทร', ctcTel)}${ctcB('ctcSave', { fn: 'addContact' }, 'บันทึก', 'บันทึก')}</div>
    <div class="ctcSv">${G.taxi ? `<div role="button" data-m="${lbJ({ fn: 'qtab', set: { tab: 'taxi' } })}"><span><b>เรียกแท็กซี่</b><small>${ctcNo(G.taxi.phone)}</small></span><img src="assets/bld/w_taxi_s.webp" alt="" draggable="false"></div>` : ''}<div role="button" data-m="${lbJ({ fn: 'qtab', set: { tab: 'food' } })}"><span><b>สั่งอาหาร</b><small>ส่งถึงตัว</small></span><img src="assets/bld/w_delivery_s.webp" alt="" draggable="false"></div></div></div>
    <div class="ctcList">${rows || none}</div></div>`;
}
const ctcSeg = tab => `<div class="ctcSeg">${[['contacts', 'รายชื่อ'], ['call', call ? 'กำลังคุย' : 'สาย']].map(([k, n]) => `<button class="${tab === k ? 'on' : ''}" data-m="${lbJ({ fn: 'qtab', set: { tab: k } })}">${k === 'call' ? ctcTel : ''}${n}${k === 'call' && call ? '<i></i>' : ''}</button>`).join('')}</div>`;
function ctcCall() {
  if (!call) return `<div class="ctc"><div class="ctcNone"><b>ยังไม่มีสาย</b><p>เลือกเพื่อนที่ออนไลน์จากหน้ารายชื่อ แล้วกดโทร</p></div></div>`;
  call.unread = 0; setTimeout(paintCallChip, 0); if (me.contacts?.length) ctcAsk(me.contacts.map(c => c.p).join());
  return `<div class="ctc"><div class="ctcMe talk">${ctcFace(call.phone, call.with, 'on')}<div class="ctcT"><small>กำลังคุยกับ</small><strong data-raw>${esc(call.with)}</strong><small>${call.payer ? `คุณเป็นคนโทร · ค่าโทร ${money(call.fee)}/นาที · จ่ายแล้ว ${money(call.paid)} (${call.mins} นาที)` : 'อีกฝ่ายเป็นคนจ่ายค่าโทร'}</small></div></div><div id="callMsgs">${callLog.map(m => `<div class="${m.me ? 'me' : ''}"><b>${m.me ? 'คุณ' : esc(m.name)}</b>: ${esc(m.text)}</div>`).join('')}</div>
    <form id="callForm" class="rowf"><input id="callIn" maxlength="120" placeholder="พิมพ์คุยในสาย..." autocomplete="off"><button class="primary" type="submit">ส่ง</button></form><div class="grid2">${B('ย่อหน้าต่าง (คุยต่อได้)', { fn: 'callMin' })}${B('วางสาย', { t: 'call_end' }, 'warn big')}</div></div>`;
}
function ctcAsk(key) { const t = performance.now(); if (key === CTC_KEY && t - CTC_ASK < 60e3) return; CTC_KEY = key; CTC_ASK = t; setTimeout(() => send({ t: 'ctc' }), 0); }
function ctcFaces(m) { CTC_FACE = new Map(m.v.map(f => [f.p, f])); const b = $('#panelBody'); if (b) ctcBind(b); }
function ctcPaint(c) {
  if (!c.isConnected) return; const k = c.dataset.cf, f = k === 'me' ? pplMe() : k[0] === '{' ? JSON.parse(k) : CTC_FACE?.get(k); if (!f) return;
  if (!c._no && (f.pic || avPk(f.avp))) {   // 🙂 their profile picture, if they have one, or the face of their character (1 Jan, user)
    const i = new Image(), b = c.parentNode; i.alt = ''; i.onerror = () => { c._no = 1; b.style.background = ''; i.replaceWith(c); ctcPaint(c); }; i.src = facePic(f.pic, '', f.g, f.avp); if (!f.pic) b.style.background = avBg('', f.avp); c.replaceWith(i); b.classList.add('ok'); return;
  }
  const key = JSON.stringify([f.g, f.lk, f.of]), S = c.width; let t = CTC_CV.get(k);
  if (t?.key !== key) {
    const sh = OUTFIT_SHEET[G.outfitDefs?.[f.of]?.base || f.of];
    if (!chImg || !CH_ATLAS || sh && !chStill(() => svChar(sh, f.g))) { if ((c._n = (c._n || 0) + 1) < 150) setTimeout(() => ctcPaint(c), 90); return; }
    t = lbCv(S, S); t.key = key; const z = 76, s = S / z; chStill(() => drawCharTo(t.getContext('2d'), { g: f.g, lk: f.lk, of: f.of }, S / 2, (z + 30) * s, 114 * s / CH_REF, 'front', 0)); CTC_CV.set(k, t);
  }
  const g = c.getContext('2d'); g.clearRect(0, 0, S, S); g.drawImage(t, 0, 0); c.parentNode.classList.add('ok');
}
function ctcBind(root) {   // (called by bindPanel)
  const L = root.querySelectorAll('canvas[data-cf]'); L.forEach(ctcPaint);
  if (!L.length && CTC_CV.size) { for (const t of CTC_CV.values()) t.width = t.height = 0; CTC_CV.clear(); }
}
