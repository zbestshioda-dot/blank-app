'use strict';
/* ☀️ "วันนี้" (28 Dec, user ask: the town's systems felt scattered): the first tab of the quest window. Three cards = three things worth doing today: work, a person, the story.
   Nothing is counted or paid here: every card asks a system that is already there (quests, shifts, fkToday, the main story, the town book, the town's co-op goal) and its button leads there.
   (part of game.js: the server puts this file back at its `//#part today.js` line, inside game.js's wrapper) Look = public/css/today.css, test tools/today.test.js, design docs/design/today.md */
const tdCard = c => `<article class="tdC${c.done ? ' ok' : ''}" data-k="${c.k}"><div class="tdP"${c.bg ? ` style="background-image:url(${c.bg})"` : ''}>${c.pic || ''}</div><div class="tdT"><small>${c.tag}</small><b>${c.t}</b><p>${c.p}</p>${c.bar || ''}</div>${c.done ? '<i class="qbS">วันนี้แล้ว</i>' : ''}<div class="fkBt">${c.b}</div></article>`;
function tdWork() {
  const c = me.career, C = G.careers[c], x = me.quests?.list.find(q => q.career === c), k = sftKind(c), bg = k ? sftUrl(k + '_bg') : '', o = { k: 'work', bg, tag: 'งาน' }, all = B('งานของฉัน', { fn: 'open', kind: 'career' }, 'flat');
  if (c === 'none') return { ...o, pic: '<img class="tdI" src="assets/hud/work.webp?v=d3" alt="">', t: 'เลือกงานแรก', p: `มีให้เลือก ${Object.entries(G.careers).filter(([i, q]) => i !== 'none' && !q.secret).length} งาน บางงานเริ่มได้เลย`, b: B('ดูงานที่รับสมัคร', { fn: 'open', kind: 'career' }, 'primary') };
  if (me.mis) return { ...o, t: esc(me.mis.title || 'งานที่ทำค้างอยู่'), p: esc(tr(me.mis.steps?.[me.mis.i]?.text || 'ทำต่อให้จบ แล้วรับค่าจ้าง')), b: B('ทำต่อ', { fn: 'open', kind: 'career' }, 'primary') };
  const go = k ? B(sftHere(k) ? 'เข้ากะ 90 วินาที' : 'ไปเข้ากะ', { fn: 'sftOpen', k }, 'primary') : B('ไปทำงาน', { fn: 'guide', key: workTarget(c) }, 'primary');
  const bar = x ? `<div class="qbD"><span class="fkBar"><s style="width:${Math.min(100, x.p / x.n * 100)}%"></s><b>${x.p}/${x.n}</b></span>${fkCoin(x.reward)}</div>` : '';
  return { ...o, done: !!x?.done, t: esc(C.name), p: x ? (x.done ? 'เควสต์งานวันนี้ครบแล้ว ทำต่อได้เงินเหมือนเดิม' : esc(tr(x.text).replace(/\s*\([^)]*\)\s*/, ' '))) : 'รับค่าแรงและ EXP อาชีพ', bar, b: go + all };
}
function tdFolk() {
  const o = { k: 'folk', tag: 'ชาวเมือง' }; if (!FOLKS) return { ...o, t: 'ชาวเมือง', p: 'กำลังโหลด...', b: '' };
  const h = fkToday()[0], rq = FOLKS.filter(f => f.req && !f.req.done).length, more = B(rq ? `คำขอ ${rq}` : 'ชาวเมือง', rq ? { fn: 'openJournal' } : { fn: 'openFolks' }, 'flat'), met = FOLKS.some(f => f.talked || f.gave || f.req?.done);
  if (!h) return { ...o, done: 1, pic: fkPic(FOLKS.find(f => !f.gone), true), t: 'ทักทายครบแล้ว', p: 'พรุ่งนี้มีเรื่องใหม่', b: more };
  return { ...o, done: met && h.sc < 3, pic: fkPic(h.f, true), t: esc(fkNm(h.f)), p: h.p, b: fkMeet(h.f) + more };
}
// 🌟 one big card a day: something this player never tried (the server picks it and keeps it until midnight: daily() in server/tour.js). Newcomers have their own signs
function tdTry() {
  const n = me.tour?.n; if (!n || !G.tour || ngOn() || nbQuiet()) return ''; const [k, ok] = n, s = G.tour.st[k], x = s || G.tour.more[k]; if (!x) return '';
  const i = G.tour.rows.findIndex(r => r[1].includes(k)), left = s ? G.tour.rows[i][1].filter(q => !tbHas(q)).length : 0, pic = s ? tbPic(k) : `<img src="assets/${x.pic}.webp" alt="">`;
  const at = STN(s ? s.at : x.go.split(':')[1]), shut = at && [String(at.room || '').slice(2), at.type].find(h => G.hours[h] && !isOpen(h));   // (closed right now: say when it opens, before anybody walks there)
  if (ok) return `<div class="tdN ok" data-k="try"><span class="tdNp">${pic}</span><div class="tdNt"><small>วันนี้ลองอันนี้</small><b>ลอง${esc(x.t)}แล้ว</b><p>พรุ่งนี้มีอย่างใหม่มาชวนอีก</p></div></div>`;
  return `<div class="tdN" data-k="try"><span class="tdNp">${pic}</span><div class="tdNt"><small>วันนี้ลองอันนี้</small><b>${esc(x.t)}</b><p>${esc(x.h)}</p><p class="tdNg">${x.c ? `<span>${esc(x.c)}</span>` : ''}${shut ? `<span class="no">ตอนนี้ปิด ${hoursTxt(shut)}</span>` : ''}${s && !me.tour.r.includes(i) ? `<span>${left > 1 ? `อีก ${left} อย่างครบแถว` : 'ครบแถวพอดี'} ${fkGem(G.tour.pay)}</span>` : ''}</p></div>
    <div class="fkBt">${B('พาไปลอง', s ? { fn: 'tbGo', k } : { fn: 'goTo', g: x.go }, 'primary')}${B('ดูทั้งหมดในเมือง', { fn: 'openTour' }, 'flat')}</div></div>`;
}
// the story is read for today: something in town never tried yet (town book), but not what the other two cards are about
function tdNew() {
  if (tdTry()) return null;   // (the big card on top says it already)
  const no = ['gift', 'job', 'story'], L = me.tour && G.tour ? tbKeys().filter(q => !tbHas(q) && !no.includes(q)) : [], k = L.includes(tbNext()) ? tbNext() : L.find(q => (me.money || 0) >= G.tour.st[q].min) || L[0]; if (!k) return null; const s = G.tour.st[k];
  return { k: 'new', tag: 'ลองของใหม่', pic: tbPic(k), t: esc(s.t), p: esc(s.h), b: B('พาไป', { fn: 'tbGo', k }, 'primary') + B(`ลองแล้ว ${tbKeys().filter(tbHas).length}/24`, { fn: 'openTour' }, 'flat') };
}
function tdStory() {
  const o = { k: 'story', tag: 'เรื่องราว' }; if (!MSV) return { ...o, t: 'รถสาย 99', p: 'กำลังโหลด...', b: '' };
  const n = r9Auto(), day = Math.floor((Date.now() + 7 * 3600e3) / 864e5), open = B('ดูตั๋ว', { fn: 'openMain', ss: n }, 'flat');
  if (n === 1 && MSV.step && !MSV.end) return { ...o, bg: fkMs('ch' + (MSV.ch + 1), 1), tag: `เรื่องราว · บทที่ ${MSV.ch + 1}/${MSV.total}`, t: esc(MSV.chs[MSV.ch]), p: esc(msHint(MSV.step)), b: B('ไปต่อ', { fn: 'tdMs' }, 'primary') + open };
  if (n === 2 && !me.s2?.done) { const s = me.s2 || {}, c = G.s2[s.ch || 0], read = s.dDay === new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), shut = !me.admin && !s.st && c.gate && Object.entries(c.gate).some(([k, v]) => (k === 'shards' ? s.shards || 0 : me.stats?.[k] || 0) < v);
    if (!shut || !read) return { ...o, bg: fkMs(c.bg, 1), tag: `เรื่องราว · บทที่ ${c.ch}`, t: esc(c.t), p: shut ? 'วันนี้มีจดหมายจากชาวเมืองรออ่าน' : s.st ? 'เล่นค้างไว้ ไปต่อได้เลย' : 'มีฉากใหม่รอดูอยู่', b: B(shut ? 'อ่านจดหมาย' : 'ไปต่อ', { fn: 'openMain', ss: 2 }, 'primary') }; }
  if (n === 3) { const s = me.s3 || {}, c = G.s3.ch[s.ch || 0]; if (c && (me.admin || s.st || !s.ch || day > s.cday)) return { ...o, bg: fkMs(c.bg, 1), tag: Number.isInteger(c.ch) ? `เรื่องราว · บทที่ ${c.ch}` : 'บทพิเศษ', t: esc(c.t), p: s.st ? 'เล่นค้างไว้ ไปต่อได้เลย' : 'บทของวันนี้เปิดแล้ว', b: B('ไปต่อ', { fn: 'openMain', ss: 3 }, 'primary') }; }
  return tdNew() || { ...o, done: 1, bg: fkMs('n_pier_dawn', 1), t: 'อ่านของวันนี้ครบแล้ว', p: 'พรุ่งนี้มีบทใหม่ หรือย้อนดูบทเก่าได้', b: open };
}
// 🪧 a newcomer's own goal (nextgoal.js) stays the first thing
const tdGoal = () => { const c = ngOn() && ngCur(); return c ? fkRow('<img class="tdG" src="assets/hud/where.webp?v=d3" alt="">', `เป้าหมายตอนนี้: ${esc(c.t)}`, esc(ngHint(c)), { fn: 'tdGo' }) : ''; };
// 📅🃏 what is for you alone and only today stands first: the one who waits, today's part of แผนซ้อนแผน (meetview.js, plotview.js)
const tdTop = () => { const L = [mtCard(), plCard()].filter(c => c && !c.done); return L.length ? `<div class="tdL tdL${L.length}">${L.map(tdCard).join('')}</div>` : ''; };
function todayPanel() {
  if (!panel.td) { panel.td = 1; send(panel.auto ? { t: 'td', k: 'auto' } : { t: 'td' }); send({ t: 'folks', td: 1 }); } if (!MSV && !panel.tm) { panel.tm = 1; send({ t: 'ms', a: 'view', td: 1 }); }
  const q = me.quests, n = q.list.filter(x => x.done).length, C = COOPV, got = [me.mailN && ['จดหมาย', me.mailN, { fn: 'open', kind: 'mail' }], achTodo().length && ['เหรียญ', achTodo().length, { fn: 'open', kind: 'achv' }], tbOwed().length && ['สมุดเที่ยว', tbOwed().length, { fn: 'openTour' }]].filter(Boolean);
  return `<h2>วันนี้</h2><div class="fk qb td">${qbTabs('now')}${bkTop()}${gstTop()}${tdGoal()}${tdTop()}${tdTry()}${wkCard()}${nghRow()}${dropRow()}${cpCard()}<div class="tdL">${[tdWork(), mtCard() ? null : tdFolk(), plCard()?.done ? plCard() : null, tdStory()].filter(Boolean).map(tdCard).join('')}</div>${mtRow()}${plRow()}
    <button class="fkRow tdQ" data-m="${svJ({ fn: 'open', kind: 'quests', set: { tab: 'day' } })}"><span class="tdS">${q.list.map((x, i) => `<i class="${x.done ? 'ok' : ''}">${x.done ? '✓' : i + 1}</i>`).join('')}</span><span><b>${q.bonus ? 'ได้โบนัสวันนี้แล้ว' : `ครบ 3 เควสต์ รับเพิ่ม ${q.bonusAmount.toLocaleString()} LC`}</b><small>${q.streak ? `ครบติดกัน ${q.streak} วัน` : `ทำแล้ว ${n}/3`}</small></span><u></u></button>
    ${WORKV?.cur ? fkRow('<img src="assets/bld/b_market.webp" alt="" style="width:46px">', `ช่วยกันสร้าง${esc(tr(WORKV.cur.name))}`, `ได้แล้ว ${WORKV.cur.pct}%`, { fn: 'openWorks' }) : ''}${C ? `<div class="tdTown"><b>ทั้งเมืองช่วยกัน</b><small><span>${esc(tr(C.name))}</span> · <span>${C.done ? 'สำเร็จแล้ว' : `คุณช่วย ${C.me}/${C.min} ${esc(tr(C.unit))}`}</span> ${fkGem(C.gems)}</small><span class="fkBar"><s style="width:${Math.min(100, C.got / C.n * 100)}%"></s><b>${C.got.toLocaleString()}/${C.n.toLocaleString()}</b></span></div>` : ''}
    ${got.length ? `<div class="fkHd"><b>รอรับอยู่</b></div><div class="fkChips">${got.map(([t, k, m]) => `<button data-m="${svJ(m)}">${t} <i>${k}</i></button>`).join('')}</div>` : ''}${bkNext()}</div>`;
}
Object.assign(FN, { tdMs() { closePanel(); msGo(); }, tdGo() { const c = ngOn() && ngCur(); if (c) { send({ t: 'td', k: 'goal' }); ngDo(c); } } });
// which card leads people on: counted for God → 📊 → 🧭 (nothing else)
$('#panelBody').addEventListener('click', e => { const c = e.target.closest('.tdC, .tdN'); if (c && e.target.closest('button')) send({ t: 'td', k: c.dataset.k }); }, true);
