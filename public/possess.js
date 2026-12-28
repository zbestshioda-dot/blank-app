/* 👻 "possess" a player (24 Dec, user-set): admins only. The camera follows somebody everywhere, a sheet tells what they do, look only: my own body waits where it was.
   The server sends what may be seen once a second (server/possess.js: never chat words, phone, PIN). Look = public/css/possess.css
   (part of game.js: the server puts this file back at its `//#part possess.js` line, inside game.js's wrapper) */
var POS = { on: 0, id: 0, v: null, tab: 'act', at: 0, min: 0 }, posBook = null;
const POS_T = [['act', 'ทำอะไร'], ['money', 'เงิน'], ['bag', 'กระเป๋า'], ['quest', 'เควสต์'], ['home', 'บ้านและของ']];
const POS_W = { market: 'ตลาดกลาง', bag: 'กระเป๋า', phone: 'มือถือ', quests: 'เควสต์', bank: 'ธนาคาร', mail: 'จดหมาย', chat: 'แชท', gang: 'แก๊ง', pets: 'สัตว์เลี้ยง', rank: 'อันดับ', achv: 'ความสำเร็จ', profile: 'หน้าผู้เล่น', player: 'ดูผู้เล่นคนอื่น', settings: 'ตั้งค่า', news: 'ข่าวอัปเดต', ledger: 'ประวัติการเงิน', gems: 'ร้านเพชร', topup: 'เติมเพชร', gacha: 'ตู้กาชา', career: 'งานของฉัน', staff: 'คุยกับเจ้าหน้าที่', folks: 'ชาวเมือง', lbook: 'สมุดชีวิต', tour: 'สมุดเที่ยวเมือง', paper: 'หนังสือพิมพ์', bug: 'แจ้งบัค', tpass: 'ทาวน์พาส', homes: 'บ้านสวย', map: 'แผนที่', stock: 'การ์ดบริษัท', lotto: 'ลอตเตอรี่', gear: 'อุปกรณ์', shift: 'หน้าเข้ากะ', story: 'เนื้อเรื่อง', talk: 'กำลังคุย' };
const posTime = t => { const s = Math.max(0, Math.round((Date.now() + clockOff - t) / 1000)); return s < 5 ? 'เมื่อกี้' : s < 60 ? `${s} วิก่อน` : s < 3600 ? `${Math.floor(s / 60)} นาทีก่อน` : new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); };
function posGot(v) {
  if (!me?.admin) return; if (POS.on && v.nx) { Object.assign(POS, { l: v.l, want: v.l }); const L = $('#poss .pzL'); if (L) L.scrollTop = 0; }   // ⏭️ the next one: tab and sheet stay as they are
  else if (!POS.on || POS.l !== v.l) { if (POS.want !== v.l && POS.want !== v.id) return; Object.assign(POS, { on: 1, l: v.l, want: v.l, tab: 'act', min: 0 }); closePanel(); autoPath = null; autoNav = false; joy = null; document.body.classList.add('poss'); FX.play('open'); }
  POS.id = v.id; POS.at = Date.now(); POS.v = v; posDraw();
}
function posEnd(quiet) { if (!POS.on) return; Object.assign(POS, { on: 0, id: 0, v: null, want: '' }); document.body.classList.remove('poss'); $('#poss')?.remove(); if (!quiet) { send({ t: 'god', op: 'possoff' }); FX.play('click'); } }
const posRow = (a, b, c = '', k = '') => `<div class="pzR ${k}"><span>${a}</span>${b ? `<b>${b}</b>` : ''}${c ? `<small>${c}</small>` : ''}</div>`;
function posBody(v) {
  const none = t => `<p class="psNo">${t}</p>`; if (v.tab !== POS.tab) return none('กำลังโหลด');
  if (v.tab === 'act') return (v.acts || []).map(([t, s, n]) => posRow(esc(s), n > 1 ? `×${n}` : '', posTime(t))).join('') || none('ยังไม่ได้กดทำอะไรตั้งแต่คุณเริ่มสิง');
  if (v.tab === 'money') return (v.led || []).map(e => posRow(esc(lgSplit(e[2])[1]) + (e[4] > 1 ? ` ×${e[4]}` : ''), `${e[1] > 0 ? '+' : '−'}${Math.abs(e[1]).toLocaleString()}`, `${posTime(e[0])} · เหลือ ${money(e[3])}`, e[1] > 0 ? 'up' : 'dn')).join('') || none('ยังไม่มีรายการเงิน');
  if (v.tab === 'bag') { const L = Object.entries(v.inv || {}).filter(([, n]) => n > 0); return (v.gear || []).map(([n, l]) => posRow(esc(n), `+${l}`, 'อุปกรณ์')).join('') + (L.length ? `<div class="pzG">${L.map(([id, n]) => `<div>${G.items[id] ? mkPic(id) : ''}<b>×${n}</b><small>${esc(G.items[id]?.name || id)}</small></div>`).join('')}</div>` : none('กระเป๋าว่าง')); }
  if (v.tab === 'quest') return (v.q || []).map(([t, p, n, d]) => posRow(esc(t), d ? 'เสร็จแล้ว' : `${Math.min(p, n)}/${n}`)).join('') || none('ไม่มีเควสต์');
  const h = v.home || {}; return posRow('บ้าน', h.own >= 0 ? `เลเวล ${h.own}` : 'ยังไม่มีบ้าน', h.own >= 0 ? `ความสบาย ${h.cf}` : '') + posRow('รถ', '', esc((h.cars || []).join(' · ')) || 'ไม่มี') + posRow('สัตว์เลี้ยง', '', esc((h.pets || []).join(' · ')) || 'ไม่มี') + posRow('เฟอร์นิเจอร์', '', esc((h.f || []).map(([n, q]) => q > 1 ? `${n} ×${q}` : n).join(' · ')) || 'ไม่มี');
}
function posDraw() {
  const v = POS.v; let e = $('#poss');
  if (!e) {
    e = document.createElement('div'); e.id = 'poss'; e.innerHTML = '<div class="psTop"><div><b data-raw></b><small></small></div><button data-x aria-label="เลิกสิง">เลิกสิง</button></div><div class="psNav"><button data-d="-1">‹ ก่อนหน้า</button><span></span><button data-d="1">คนถัดไป ›</button></div><div class="psBox"><div class="psNow"></div><div class="psTabs"></div><div class="pzL"></div></div>'; document.body.appendChild(e);
    e.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; if ('x' in b.dataset) return posEnd(); FX.play('click'); if (b.dataset.d) return send({ t: 'god', op: 'possnext', d: +b.dataset.d }); if (b.dataset.t) { if (POS.tab === b.dataset.t && !POS.min) POS.min = 1; else { POS.min = 0; POS.tab = b.dataset.t; e.querySelector('.pzL').scrollTop = 0; send({ t: 'god', op: 'posstab', tab: POS.tab }); } posDraw(); } });
  }
  const A = areaOf(v.x, v.y), w = String(v.pn || '').split(':')[0], last = v.last, set = (q, h) => { const x = e.querySelector(q); if (x._h !== h) { x._h = h; x.innerHTML = h; } }; e.classList.toggle('min', !!POS.min); e.classList.toggle('off', !v.on);
  e.querySelector('.psTop b').textContent = v.n; set('.psTop small', `${esc(v.c)} เลเวล ${v.lv} · ${esc(A?.name || (A?.label ? shortLbl(A.label) : 'ในเมือง'))}`);
  set('.psNav span', v.of ? `${v.at || '–'} / ${v.of}` : ''); e.querySelector('.psNav').classList.toggle('one', v.of < 2 && v.at > 0);
  set('.psNow', `<p><b>${esc(v.do)}</b>${v.pn ? `<span>เปิดหน้าต่าง ${esc(POS_W[w] || w)}</span>` : ''}</p><p class="m"><span>${money(v.m)}</span><span>ธนาคาร ${money(v.b)}</span><span>เพชร ${v.g.toLocaleString()}</span><span>พลังงาน ${v.en}</span></p>${last ? `<p class="${last[1] > 0 ? 'up' : 'dn'}">${last[1] > 0 ? 'ได้' : 'จ่าย'} ${money(Math.abs(last[1]))} จาก ${esc(lgSplit(last[2])[1])} · ${posTime(last[0])}</p>` : ''}`);
  set('.psTabs', POS_T.map(([k, l]) => `<button data-t="${k}" class="${k === POS.tab && !POS.min ? 'on' : ''}">${l}</button>`).join('')); set('.pzL', POS.min ? '' : posBody(v));
}
Object.assign(FN, { posGo(m) { POS.want = m.id || m.login; send({ t: 'god', op: 'poss', login: m.login, id: m.id }); } });
// every player: the name of the window that is open (never what is in it), only when it changes
let posPn = '';
const posKind = p => { const t = p.kind === 'phone' ? p.tab || 'home' : p.kind === 'bank' ? p.btab : p.kind === 'bag' ? p.gtab : ''; return String(p.kind || '') + (t ? ':' + t : ''); };   // (which page of the phone, bank or bag: God → 🧭 counts them apart)
setInterval(() => {
  if (POS.on && (Date.now() - POS.at > 9000 || !me)) { posEnd(1); toast('หลุดจากการสิงแล้ว', '👻', false); }   // the line dropped
  if (!me || ws?.readyState !== 1) { posPn = ''; return; }
  const k = SFT.cur ? 'shift' : msQ ? 'story' : dlgQ ? 'talk' : panel ? posKind(panel) : ''; if (k !== posPn) { posPn = k; send({ t: 'pn', k }); }
}, 1000);
