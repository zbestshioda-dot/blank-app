'use strict';
/* 🎓 the desk at the university: the blackboard with today's class (one short game each, user-set 25 Dec: no more sitting and waiting), who studies with you, the way to call a friend, and after the class
   what it gave + one question. The games = classgames*.js; which class is which and what it is worth = server/study.js (part of game.js: `//#part classroom.js`) Look = the "🎓 Classroom" block at the end of style.css */
const KL = { res: null, ans: null, L: 0, inv: {} };
const KL_L = {   // [name of the class, subject, what to do, its picture: a thing of the class sheets, @map = the town from above, @me = your own character]
  rocket: ['จรวดขวดน้ำ', 'วิทยาศาสตร์', 'หมุนจรวด ปั๊มลมให้พอดี แล้วปล่อยให้ตกกลางเป้า ลมเปลี่ยนทุกครั้ง', 'srocket'],
  citymap: ['เมืองเราจากบนฟ้า', 'ภูมิศาสตร์', 'ครูบอกชื่อสถานที่ ปักหมุดลงแผนที่ให้ใกล้ที่สุด', '@map'],
  cake: ['เค้กกับเศษส่วน', 'คณิตศาสตร์', 'เด็กขอเค้กเป็นเศษส่วน กวาดมีดให้ได้ชิ้นพอดี', 'scake'],
  hop: ['โดดยาง', 'พละศึกษา', 'ยางแกว่งมาก็กระโดด ยิ่งนานยิ่งสูง', '@me'],
  micro: ['โลกใบจิ๋ว', 'ชีววิทยา', 'เลื่อนแผ่นแก้วกับหมุนโฟกัส หาเซลล์ที่ครูถาม', 'cpond'],
  jar: ['ไหโบราณ', 'ประวัติศาสตร์', 'ปัดทรายหาเศษไห แล้วต่อกลับให้เป็นใบเดิม', 'sjar'],
  bridge: ['สะพานไม้ไอติม', 'วิศวกรรม', 'ต่อไม้เป็นสามเหลี่ยม แล้วลุ้นให้รถข้ามได้ไม่พัง', 'ptruck'],
  robot: ['หุ่นยนต์ทำตามสั่ง', 'คอมพิวเตอร์', 'เรียงคำสั่งให้ครบก่อน แล้วดูหุ่นยนต์เดินเอง', 'srobot'],
  moon: ['ลงจอดบนดวงจันทร์', 'ฟิสิกส์', 'จุดไอพ่นสู้แรงโน้มถ่วง แตะพื้นให้เบาที่สุด', 'slander'],
  slides: ['พูดหน้าห้อง', 'การสื่อสาร', 'เลือกสไลด์ให้ตรงกับที่พูด และอย่าให้ใครหลับ', 'pscreen'],
  traffic: ['โบกรถกลางแยก', 'กฎจราจร', 'ปล่อยรถทีละฝั่ง รอกลางแยกโล่ง รถพยาบาลไปก่อน', 'scone'],
  rope: ['สนามโหนเชือก', 'ฝึกร่างกาย', 'โหนเชือกข้ามโคลน ปล่อยมือให้ถูกจังหวะ', '@me'],
  finger: ['ลายนิ้วมือ', 'พิสูจน์หลักฐาน', 'หมุนแต่ละวงให้ลายต่อกันเป็นลายเดียว', 'fprint'],
};
const KL_X = { star: 'เล่นได้ดี', mate: 'เรียนกับเพื่อน', teach: 'อาจารย์ช่วยสอน', half: 'ที่เคยนั่งเรียนไว้', ask: 'ตอบคำถามถูก' }, klN = n => '+' + (Math.round(n * 10) / 10);
const klPic = (p, em) => p === '@map' ? `<i class="klE" style="background-image:url(${mapArt('town')?.src || ''})"></i>` : p === '@me' ? pplPic({ c: 'klMe', h: .84, L: [{ f: pplMe() }] }) : sftPic(p, em);
const klGame = (id, n) => { const L = G.study?.[id]; return L ? L[n % L.length] : ''; };
const klMates = () => [...P.values()].filter(q => q.id !== myId && !q.npc && q.pose === 'study');
const klAt = s => klMates().find(q => Math.hypot(q.x - s.x, q.y - s.y) < .6), klMine = s => me?.desk >= 0 && !!me.enrolled && s?.id === 'sdesk' + me.desk;
const klOpen = () => { if (me?.desk >= 0) openPanel({ kind: 'sdesk', st: 'sdesk' + me.desk }); };
FN.klOpen = klOpen;
FN.klGo = () => { KL.res = KL.ans = null; send({ t: 'study', op: 'go' }); };
FN.klNext = () => { KL.res = KL.ans = null; refreshPanel(true); };
FN.klInv = m => { KL.inv[m.p] = Date.now(); send({ t: 'study', op: 'call', p: m.p }); refreshPanel(true); };
FN.klAns = m => { if (KL.ans) return; KL.ans = { i: m.i }; send({ t: 'study', op: 'ans', i: m.i }); };
function klMsg(m) {   // what the server says about a class
  if (m.op === 'in') { KL.res = KL.ans = null; return openPanel({ kind: 'sdesk', st: 'sdesk' + m.i }); }
  if (m.op === 'go') { const L = KL_L[m.g]; if (!L) return; closePanel(); return miniOpen({ g: m.g, study: 1, car: 'teacher', icon: '', label: `${L[1]}: ${L[0]}`, hint: L[2] }); }
  if (m.op === 'end') { KL.res = m; KL.ans = null; openPanel({ kind: 'sdesk', st: 'sdesk' + Math.max(0, me.desk) }); FX.play(m.grad ? 'legend' : m.stars > 2 ? 'levelup' : 'quest'); return; }
  if (m.op === 'ans') { KL.ans = m; if (m.ok && KL.res) { KL.res.parts = [...KL.res.parts, ['ask', m.xp]]; KL.res.xp += m.xp; } FX.play(m.ok ? 'ding' : 'fail'); if (panel?.kind === 'sdesk') refreshPanel(true); return; }
  if (m.op === 'call') { FX.play('ding'); popup(`🎓 <b data-raw>${esc(m.n)}</b> ชวนไปเรียนด้วยกัน<br><small>เรียนพร้อมกัน ได้ EXP เพิ่มทั้งคู่</small>`, [['ไปเลย', 'primary', () => FN.scSit()], ['ไว้ก่อน', '', () => { }]], 20000); }
}
// the end of the game: straight to the server; ✕ = out of the class (it can be started again)
const klDone = r => { $('#miniG')?.remove(); send({ t: 'study', op: 'end', in: r.in }); };
const klQuit = el => { el.remove(); send({ t: 'study', op: 'quit' }); if (me.desk >= 0) klOpen(); };
function klBoard(p, top, big, sub, c = '') { return `<div class="klB ${c}"><div><small>${top}</small><b>${big}</b><em>${sub}</em></div>${p}</div>`; }
const klSeat = (f, n, on, m) => `<${m ? `button data-m="${svJ(m)}"` : 'div'} class="klS${on ? ' on' : ''}">${pplFace(f, n)}<b data-raw>${esc(n)}</b>${on ? `<small>${on}</small>` : ''}</${m ? 'button' : 'div'}>`;
function klHtml() {
  const id = me.enrolled, l = id && G.licenses[id], T = fkName('ห้องเรียน'), wrap = h => `<div class="fk pol sch klas">${T}${h}</div>`;
  if (!SFT.at?.srocket && !KL.L) { KL.L = 1; Promise.all(['study_a', 'study_b', 'teacher'].map(sftLoad)).then(() => { if (panel?.kind === 'sdesk') refreshPanel(true); }); }
  if (KL.res) return wrap(klRes(KL.res));
  if (!l) return wrap(`${klBoard(klPic('scake', 5), 'มหาวิทยาลัย', 'ยังไม่ได้ลงทะเบียน', 'เรียนจบได้วุฒิและ EXP อาชีพ')}<p class="klH">ลงทะเบียนที่เคาน์เตอร์ก่อน แล้วมานั่งโต๊ะไหนก็ได้ ทุกคาบเป็นเกมสั้นๆ ไม่เหมือนกันสักคาบ</p>${B('ไปลงทะเบียน', { fn: 'guide', key: 'school' }, 'primary')}${me.career === 'teacher' ? `<div class="poI">${teachBox()}</div>` : ''}`);
  const n = me.classes || 0, g = klGame(id, n), L = KL_L[g] || KL_L.rocket, seat = me.desk >= 0, mt = klMates(), fr = new Set((me.friends || []).map(f => f.n)), here = mt.slice(0, 4), up = Math.min(30, mt.reduce((s, q) => s + (fr.has(q.name) ? 15 : 10), 0));
  const can = (me.friends || []).filter(f => f.on && !mt.some(q => q.name === f.n)).slice(0, 6); if (can.length) ctcAsk((me.contacts || []).map(c => c.p).join());
  const dots = Array.from({ length: l.classes }, (_, i) => `<s class="${i < n ? 'ok' : i === n ? 'on' : ''}"></s>`).join('');
  return wrap(`${klBoard(klPic(L[3], 6), `${esc(l.name)} คาบ ${n + 1}/${l.classes}`, L[0], L[1])}<i class="klD">${dots}</i>
    <p class="klH">${L[2]}</p>
    ${seat ? B('เริ่มคาบเรียน', { fn: 'klGo' }, 'primary klGo') : B('ไปนั่งเรียน', { fn: 'scSit' }, 'primary klGo')}
    <p class="klF">จบคาบได้ ${l.xp[0]} EXP แน่นอน ยิ่งเล่นดียิ่งได้เพิ่ม ใช้พลังงาน ${Math.ceil(8 * (G.energyMul || 1))}</p>
    <h4>เรียนด้วยกัน ${up || me.tut ? `<small>คาบนี้ได้เพิ่ม ${up + (me.tut ? 20 : 0)}%</small>` : '<small>เพื่อน 1 คน ได้ EXP เพิ่ม 15%</small>'}</h4>
    <div class="klM">${klSeat('me', me.name, 'คุณ')}${here.map(q => klSeat({ g: q.g, lk: q.lk || {}, of: q.of || '' }, q.name, fr.has(q.name) ? '+15%' : '+10%')).join('')}${Array.from({ length: Math.max(0, 3 - here.length) }, () => '<div class="klS no"><i></i><b>ว่าง</b></div>').join('')}</div>
    ${me.tut ? '<p class="klT">อาจารย์เพิ่งมาช่วยสอน คาบนี้ได้ EXP เพิ่ม 20%</p>' : ''}
    ${can.length ? `<div class="klI">${can.map(f => { const w = Date.now() - (KL.inv[f.p] || 0) < 60e3; return `<div>${pplFace(f.p, f.n, 'on')}<b data-raw>${esc(f.n)}</b>${B(w ? 'ชวนแล้ว' : 'ชวนมาเรียน', { fn: 'klInv', p: f.p }, '', w)}</div>`; }).join('')}</div>` : '<p class="klF">เพื่อนในเครื่องที่ออนไลน์อยู่จะขึ้นตรงนี้ กดชวนมาเรียนด้วยกันได้</p>'}`);
}
function klRes(r) {
  const l = G.licenses[r.id] || {}, L = KL_L[r.g] || KL_L.rocket, q = r.q, a = KL.ans, open = q && !a?.op;
  const rows = [['จบคาบ', r.base], ...r.parts.map(([k, v]) => [KL_X[k], v]), ...(r.grad ? [['เรียนจบหลักสูตร', r.grad]] : [])].map(([t, v], i) => `<li style="--i:${i}"><span>${t}</span><b>${klN(v)}</b></li>`).join('');
  const star = `<div class="klZ${a ? ' st' : ''}">${[1, 2, 3].map(i => `<i class="${i <= r.stars ? 'on' : ''}" style="--i:${i}">${sftPic('star', 3)}</i>`).join('')}</div>`;
  return `${klBoard(star, r.grad ? 'เรียนจบแล้ว' : `${esc(l.name)} จบคาบ ${r.n}/${l.classes}`, r.grad ? esc(l.name) : L[0], r.grad ? 'ได้ใบประกาศไปติดผนังแล้ว' : r.stars > 2 ? 'ครูชมหน้าชั้นเลย' : r.stars > 1 ? 'ทำได้ดี' : 'ผ่านแล้ว คาบหน้าเอาใหม่', r.grad ? 'gr' : '')}
    <ul class="klL${a ? ' st' : ''}">${rows}<li class="sum"><span>รวม EXP${me.career === 'none' ? ' (เก็บไว้ให้จนได้งาน)' : ''}</span><b>${klN(r.xp + (r.grad || 0))}</b></li></ul>
    ${q ? `<div class="klQ"><small>${open ? 'คำถามท้ายคาบ ตอบถูกได้ EXP เพิ่ม' : a.ok ? 'ถูกต้อง' : 'ยังไม่ถูก คำตอบคือสีเขียว'}</small><b>${esc(q.q)}</b><div>${q.o.map((o, i) => `<button class="${open ? '' : i === a.ans ? 'ok' : i === a.i ? 'no' : 'dim'}" data-m="${svJ({ fn: 'klAns', i })}" ${open ? '' : 'disabled'}>${esc(o)}</button>`).join('')}</div></div>` : ''}
    ${r.grad ? B('ดูหลักสูตรต่อไป', { fn: 'guide', key: 'school' }, 'primary klGo') : me.desk >= 0 ? B('คาบต่อไป', { fn: 'klNext' }, open ? 'klGo' : 'primary klGo') : B('ไปนั่งเรียนต่อ', { fn: 'scSit' }, 'primary klGo')}`;
}
