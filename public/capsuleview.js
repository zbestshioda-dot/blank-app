'use strict';
/* 📮 the time capsule by the fountain (28 Dec, user ask): the chest in the square and its window: write (until midnight 31 December) → wait → open and read (from 31 January 19:00).
   What is in the letters comes from the server only when it may be read (server/town_capsule.js, rules capsule.js).
   (part of game.js: the server puts this file back at its `//#part capsuleview.js` line) Look = public/css/capsuleview.css, pictures tools/cut_capsule.py, test tools/visitview.test.js, design docs/design/capsule.md */
let CPV = null; const CP_V = 1, CPI = {}, cpImg = k => `assets/capsule/cap_${k}.webp?v=${CP_V}`, cpNow = () => Date.now() + clockOff;
const cpShut = () => CPV?.ph === 'shut' || CPV?.ph === 'open' && !CPV.op;   // the lid is down: buried, and until I open mine
const cpNear = () => { const m = P.get(myId), s = STN('capsule'); return !!(m && s && areaOf(m.x, m.y)?.id === s.area && Math.hypot(m.x - s.x, m.y - s.y) < 4); };
const cpBtn = (t, m) => cpNear() ? B(t, m, 'primary') : B('พาไปที่หีบ', { fn: 'guide', key: 'capsule' }, 'primary');
const cpDay = t => { const d = new Date(t + 7 * 36e5); return `${d.getUTCDate()} ${MN_S[d.getUTCMonth()]}`; }, MN_S = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const cpFace = p => pplFace(p, 44);
// ---- the window
function capsulePanel() {
  const v = CPV; if (!panel.cp) { panel.cp = 1; send({ t: 'cap', op: 'view' }); } if (!v) return '<h2>แคปซูลเวลา</h2><div class="fk tcp"><p class="tcN">กำลังโหลด...</p></div>';
  const head = (t, s) => `<div class="tcH"><img src="${cpImg(cpShut() ? 'shut' : 'open')}" alt=""><div><b>${t}</b><small>${s}</small></div></div>`, sum = `<p class="tcN">ทั้งเมืองฝากไว้ ${v.all.toLocaleString('en-US')} ฉบับ${v.in && v.ph !== 'open' ? ` · มีคนเขียนถึงคุณ ${v.in} ฉบับ` : ''}</p>`;
  if (v.ph === 'write') return `<h2>แคปซูลเวลา</h2><div class="fk tcp">${head('เขียนวันนี้ อ่านเดือนหน้า', `ฝังคืน 31 ธ.ค. เที่ยงคืน เปิดได้ 31 ม.ค. ทุ่มตรง<br>เหลือเวลาเขียน <span class="qcd" data-t="${v.shut}"></span>`)}
    <div class="fkHd"><b>ถึงตัวเอง</b></div>${v.me ? cpNote(v.me, 'หยิบมาแก้', { fn: 'fkPop', k: 'cpWr' }) : `<div class="tcE"><p>อีก 1 เดือนคุณจะมาเปิดอ่านเอง พร้อมเทียบว่าตัวคุณวันนี้กับวันนั้นต่างกันแค่ไหน</p><div class="fkBt">${cpBtn('เขียนถึงตัวเอง', { fn: 'fkPop', k: 'cpWr' })}</div></div>`}
    <div class="fkHd"><b>ถึงเพื่อน</b><small>${v.fr.length}/${v.max}</small></div>${v.fr.map(f => cpNote(f.x, 'หยิบมาแก้', { fn: 'fkPop', k: 'cpWr', p: f.p, n: f.n }, f.n)).join('')}${v.fr.length < v.max ? `<div class="tcE"><p>เพื่อนจะรู้แค่ว่ามีคนเขียนถึง แต่ไม่รู้ว่าใคร จนกว่าจะเปิด</p><div class="fkBt">${cpNear() ? B('เลือกเพื่อน', { fn: 'fkPop', k: 'cpTo' }, 'flat') : ''}</div></div>` : ''}${sum}</div>`;
  if (cpShut()) { const my = (v.mine || 0) + v.in, open = v.ph === 'open';
    return `<h2>แคปซูลเวลา</h2><div class="fk tcp">${head(open ? my ? 'เปิดได้แล้ว' : 'เปิดกันแล้ว' : 'ฝังไว้แล้ว', open ? my ? 'รออยู่ใต้ดินมาตั้งแต่ปีใหม่' : 'ปีใหม่หน้ามาฝังกันใหม่' : `เปิดได้ 31 ม.ค. ทุ่มตรง<br>อีก <span class="qcd" data-t="${v.open}"></span>`)}
      <div class="tcE tcB"><p>${my ? `มีจดหมายรอคุณ <b>${my} ฉบับ</b>${v.mine && my > 1 ? ' รวมฉบับที่คุณเขียนถึงตัวเอง' : ''}` : 'รอบนี้ไม่มีจดหมายถึงคุณ'}</p>${open && my ? `<div class="fkBt">${cpBtn('เปิดอ่าน', { t: 'cap', op: 'open' })}</div>` : ''}</div>${sum}</div>`; }
  const w = v.was, i = v.is, row = (t, a, b) => `<div><small>${t}</small><b>${a}</b><u></u><b>${b}</b></div>`, job = c => esc(G.careers[c]?.name || '-');
  return `<h2>แคปซูลเวลา</h2><div class="fk tcp">${head('จดหมายจากปีใหม่', `อ่านซ้ำได้เสมอ`)}
    ${w ? `<div class="fkHd"><b>จากตัวคุณเอง</b><small>เขียนเมื่อ ${cpDay(w.t)}</small></div>${cpNote(w.x)}<div class="tcC">${pplPic({ bg: 'dusk', h: .74, d: .06, L: [{ f: w.f || {}, n: tr('วันนั้น'), x: 30 }, { f: i.f, n: tr('วันนี้'), x: 70 }] })}<div class="tcR">${row('อาชีพ', job(w.c), job(i.c))}${row('เลเวล', w.lv, i.lv)}${row('เงิน', money(w.m), money(i.m))}${w.h || i.h ? row('บ้านขั้น', w.h || '-', i.h || '-') : ''}</div></div>` : ''}
    ${v.got.length ? `<div class="fkHd"><b>จากเพื่อน</b><small>${v.got.length} ฉบับ</small></div>${v.got.map(l => `<div class="tcL">${cpFace(l.f)}<div><b data-raw>${esc(l.n)}</b>${cpNote(l.x)}<div class="fkBt">${B('เขียนตอบ', { fn: 'cpBack', n: l.n }, 'flat')}</div></div></div>`).join('')}` : ''}${sum}</div>`;
}
const cpNote = (x, b, m, n) => `<div class="tcP">${n ? `<small>ถึง <span data-raw>${esc(n)}</span></small>` : ''}<p data-raw>${esc(x)}</p>${b ? `<div class="fkBt">${cpNear() ? B(b, m, 'flat') : ''}</div>` : ''}</div>`;
// ---- writing: a sheet of paper over the window (what is typed stays when the numbers behind it move)
const CP_ST = ['ตอนนี้ฉันกำลังตั้งใจ', 'อยากให้ถึงวันนั้นแล้ว', 'อย่าลืมนะว่า'];
FKPOP.cpWr = q => { const old = q.p ? CPV?.fr?.find(f => f.p === q.p)?.x : CPV?.me; return `<div class="tcQ"><h3>${q.p ? `ถึง <span data-raw>${esc(q.n)}</span>` : 'ถึงตัวฉัน ในอีก 1 เดือน'}</h3>${q.p ? '' : `<div class="fkChips">${CP_ST.map(s => `<button data-m="${svJ({ fn: 'cpAdd', s })}">${s}</button>`).join('')}</div>`}
  <textarea id="cpTxt" class="tcT" maxlength="${CPV?.len || 300}" placeholder="เขียนอะไรก็ได้ จะไม่มีใครอ่านจนกว่าจะถึงวันเปิด">${esc(old || '')}</textarea><div class="fkBt">${B('หย่อนลงหีบ', { fn: 'cpPut', p: q.p || '' }, 'primary')}${old ? B('หยิบออก', { fn: 'cpPut', p: q.p || '', del: 1 }, 'flat') : ''}</div></div>`; };
FKPOP.cpTo = () => { const has = new Set((CPV?.fr || []).map(f => f.p)), L = (me.contacts || []).filter(c => !has.has(c.p)); return `<div class="tcQ"><h3>เขียนถึงใคร</h3>${L.length ? `<div class="tcW">${L.map(c => `<button data-m="${svJ({ fn: 'fkPop', k: 'cpWr', p: c.p, n: c.n })}">${cpFace(c.p)}<b data-raw>${esc(c.n)}</b></button>`).join('')}</div>` : `<p class="tcN">ยังไม่มีเพื่อนในสมุดเบอร์ แลกเบอร์กับคนในเมืองก่อน</p><div class="fkBt">${B('เปิดสมุดเบอร์', { fn: 'open', kind: 'phone', set: { app: 'contacts' } }, 'flat')}</div>`}</div>`; };
Object.assign(FN, {
  cpAdd(m) { const e = $('#cpTxt'); if (!e) return; const t = tr(m.s); e.value = (e.value ? e.value.replace(/\s*$/, ' ') : '') + t + ' '; e.focus(); },
  cpPut(m) { const x = m.del ? '' : $('#cpTxt')?.value.trim(); if (!m.del && !x) return toast('เขียนอะไรสักหน่อยก่อนนะ', '📮'); if (send({ t: 'cap', op: 'put', p: m.p, x }) === false) return; if (!m.del) FX.play('chime'); FN.fkPop({}); },
  cpBack(m) { openPanel({ kind: 'mail', mt: 'w', to: m.n }); const e = $('#mailTo'); if (e) e.value = m.n; },
});
const cpWhat = () => !CPV || CPV.ph === 'write' ? 'เขียนจดหมายถึงตัวเอง' : CPV.ph === 'open' ? 'มาเปิดจดหมาย' : 'เปิดอ่าน 31 ม.ค.';   // under its name in town (drawing.js)
function cpNew(m) { const was = JSON.stringify(CPV); CPV = m; if (was !== JSON.stringify(m) && (panel?.kind === 'capsule' || panel?.kind === 'quests')) { refreshPanel(true); if (panel.pop) fkPopDraw(); } }
// ---- on "วันนี้": while one can write and has not, and when it opens
function cpCard() {
  const v = CPV; if (!v) return ''; const n = (v.mine || 0) + v.in, w = v.ph === 'write' && !v.me, o = v.ph === 'open' && !v.op && n; if (!w && !o) return '';
  return fkRow(`<img class="tdG" src="${cpImg(o ? 'shut' : 'open')}" alt="">`, o ? `จดหมาย ${n} ฉบับในแคปซูล เปิดได้แล้ว` : 'เขียนถึงตัวเองในเดือนหน้า', o ? 'ที่หีบข้างลานน้ำพุ' : `แคปซูลเวลา ปิดคืน 31 ธ.ค.${v.in ? ` · มีคนเขียนถึงคุณ ${v.in} ฉบับ` : ''}`, { fn: 'open', kind: 'capsule' }, 'tcK');
}
const cpNext = () => CPV && CPV.ph !== 'open' && (CPV.me || CPV.mine || CPV.in) ? [{ k: 'cap', at: CPV.open }] : [];
// ---- the chest in the square
const cpPic = k => CPI[k] ||= Object.assign(new Image(), { src: cpImg(k) });
function cpEnts(ents, vis) {
  const s = STN('capsule'); if (!s || !CPV || !vis(s.x, s.y, 4)) return; const y = s.y - .5;
  ents.push([y, 41, { draw(X, Y, t) {
    const k = cpShut() ? 'shut' : 'open', im = cpPic(k); if (!im.complete || !im.naturalWidth) return; const w = TS * (k === 'shut' ? 2.25 : 1.75), h = w * im.naturalHeight / im.naturalWidth, l = Math.round(s.x * TS + X - w / 2), b = Math.round(y * TS + Y);
    softShadow(s.x * TS + X, b - TS * .06, w * .46, TS * .17, .3); ctx.drawImage(im, l, b - Math.round(h), Math.round(w), Math.round(h));
  } }]);
}
