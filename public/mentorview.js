'use strict';
/* 🤝 the pair book (step 1 of docs/design/mentor.md): a newcomer and the friend who invited them, 7 things, 5 of them = a lamp each + a title. Five lamps between the two light up one by one.
   Rules: server/mentor.js + town_mentor.js. (part of game.js: `//#part mentorview.js`) Look = public/css/mentorview.css */
let MTO = null;
const MTO_S = {   // a thing: [picture, name, what to do for the newcomer, for the helper]
  hi: ['💌', 'ทักทายหากัน', 'ส่งคำทักทายคนละ 1 ครั้ง'], job: ['💼', 'งานชิ้นแรกของน้อง', 'ทำภารกิจอาชีพให้จบ 1 งาน', 'น้องทำภารกิจอาชีพจบ 1 งาน'], home: ['🪑', 'แต่งบ้านชิ้นแรก', 'วางของแต่งบ้าน 1 ชิ้นในบ้านคุณ', 'น้องวางของแต่งบ้าน 1 ชิ้น'], visit: ['🏡', 'พี่ไปเยี่ยมบ้านน้อง', 'รอพี่เลี้ยงแวะมาที่บ้านคุณ', 'ไปที่บ้านของน้องตอนน้องออนไลน์'],
  fish: ['🎣', 'ตกปลาข้างกัน', 'ตกให้ได้คนละ 2 ตัว'], ride: ['🎡', 'เที่ยวสวนสนุก', 'เล่นเครื่องเล่นไหนก็ได้ คนละ 1 รอบ'], pray: ['🙏', 'ไหว้พระด้วยกัน', 'ไหว้พระที่วัดคนละ 1 ครั้ง'] };
const mtoAsk = m => send({ t: 'mentor', ...m }), mtoLamp = on => `<img class="${on ? 'on' : ''}" src="assets/bld/x_dlamp.webp?v=${AV}${bldTag('x_dlamp')}" alt="" draggable="false">`;
function mtoMsg(m) {
  const open = panel?.kind === 'mentor'; MTO = m;
  if (m.fin) { FX.play('levelup'); gainText('สมุดคู่สำเร็จ ได้โคมไฟคู่พี่น้องกับฉายา', '🤝'); }
  else if (m.got && MTO_S[m.got]) { FX.play('tick'); gainText(`สมุดคู่: ${MTO_S[m.got][1]}`, MTO_S[m.got][0]); }
  if (open) refreshPanel(true); 
}
const mtoRow = (k, m) => {
  const [ic, t, a, b] = MTO_S[k], ok = m.s[k], v = m[k], me1 = v?.[0], you = v?.[1], n = k === 'fish' ? m.K.fish : 1, half = !ok && v && (me1 || you);
  return `<div class="mtoR${ok ? ' ok' : ''}"><i>${ic}</i><span><b>${t}</b><small>${ok ? 'เสร็จแล้ว' : half ? k === 'fish' ? `คุณ ${me1}/${n} · อีกฝ่าย ${you}/${n}` : me1 ? 'คุณทำแล้ว รออีกฝ่าย' : 'อีกฝ่ายทำแล้ว รอคุณ' : m.role === 'm' && b || a}</small></span><u>${ok ? '✓' : ''}</u></div>`;
};
function mentorPanel(p) {
  if (!p.ask) { p.ask = 1; mtoAsk({ op: 'see' }); }
  const m = MTO, wrap = h => `<div class="fk mto">${fkName('สมุดคู่พี่เลี้ยง')}${h}</div>`; if (!m) return wrap('<p class="fkNo">กำลังโหลด…</p>');
  const prize = (t = 'ครบ 5 อย่าง ได้ทั้งคู่') => `<div class="mtoP"><span>${mtoLamp(1)}${mtoLamp(1)}</span><div><b>${t}</b><small>โคมไฟคู่พี่น้องไว้แต่งบ้าน กับฉายาที่ซื้อไม่ได้</small></div></div>`;
  const pic = (L, n = 0) => `<div class="mtoT">${pplPic({ bg: 0, L, h: .84, d: .04 })}</div>${m.role ? `<div class="mtoL" role="img" aria-label="${n}/5">${Array.from({ length: 5 }, (_, i) => mtoLamp(i < n)).join('')}</div>` : ''}`, mine = { f: pplMe(), n: 'คุณ' };
  if (m.role) {
    const o = m.o || { n: '', f: {} }, n = Object.keys(m.s).length, left = Math.max(0, m.K.need - n), wait = !left && m.min < m.K.playMin, solo = ['hi', 'job', 'home', 'visit'], meet = ['fish', 'ride', 'pray'];
    return wrap(`${pic([{ ...mine, x: 33 }, { f: o.f, n: o.n, x: 67 }], n)}
      <div class="mtoH"><b>${wait ? `อีก ${m.K.playMin - m.min} นาทีก็สำเร็จ` : left ? `อีก ${left} อย่างก็สำเร็จ` : 'สำเร็จแล้ว'}</b><small>${wait ? 'ครบ 5 อย่างแล้ว รอน้องเล่นให้ครบ 30 นาที' : `${m.role === 't' ? 'พี่เลี้ยงของคุณคือ' : 'น้องใหม่ของคุณคือ'} <b data-raw>${esc(o.n)}</b> · ${o.on ? `<em>ออนไลน์</em>${o.w ? ` ${esc(o.w)}` : ''}` : m.away ? 'ไม่ได้เข้ามา 2 วันแล้ว' : 'ยังไม่ออนไลน์'}`}</small><small>เหลือเวลา <span class="qcd" data-t="${m.end}"></span></small></div>
      <div class="fkBt mtoB">${B('ไปหา', { t: 'mentor', op: 'go' }, 'primary', !o.on)}${B('ส่งคำทักทาย', { fn: 'fkPop', k: 'mtHi' })}</div>
      <div class="fkHd"><b>ทำตอนไหนก็ได้</b></div><div class="mtoG">${solo.map(k => mtoRow(k, m)).join('')}</div>
      <div class="fkHd"><span><b>ทำด้วยกัน</b><small>ยืนใกล้กัน และทำห่างกันไม่เกิน 5 นาที</small></span></div><div class="mtoG">${meet.map(k => mtoRow(k, m)).join('')}</div>${prize()}
      <button class="mtoE" data-m='{"fn":"mtoEnd"}'>จบคู่</button>`);
  }
  if (m.from) return wrap(`${pic([{ ...mine, x: 33 }, { f: m.from.f, n: m.from.n, x: 67 }])}<div class="mtoH"><b><span data-raw>${esc(m.from.n)}</span> เป็นพี่เลี้ยงให้คุณได้</b><small>มีเรื่องสนุกให้ทำ 7 อย่างใน 7 วัน บางอย่างทำคนเดียวได้ บางอย่างไปด้วยกัน</small></div><div class="fkBt mtoB one">${B('เริ่มสมุดคู่', { t: 'mentor', op: 'start' }, 'primary')}</div>${prize()}`);
  const past = m.past ? `<p class="mtoN">${m.past.ok ? `คุณทำสมุดคู่กับ <b data-raw>${esc(m.past.n)}</b> สำเร็จแล้ว` : 'สมุดคู่ของคุณจบไปแล้ว'}</p>` : '', done = m.done ? `<p class="mtoN">คุณดูแลน้องใหม่จนจบแล้ว <b>${m.done}</b> คน</p>` : '';
  const say = m.why === 'young' ? ['อีกหน่อยก็เป็นพี่เลี้ยงได้', `อยู่ในเมืองอีก ${Math.max(1, m.days)} วัน แล้วชวนเพื่อนมาเป็นน้องของคุณได้เลย`] : m.why === 'play' ? ['อีกหน่อยก็เป็นพี่เลี้ยงได้', `เล่นอีกราว ${Math.max(1, m.hrs)} ชั่วโมงก็พร้อมดูแลน้องใหม่`] : m.why === 'off' ? ['ตอนนี้คุณปิดรับน้องใหม่', 'เปิดสวิตช์เมื่อพร้อมได้ทุกเมื่อ'] : ['ชวนเพื่อนมา แล้วดูแลเขา 7 วันแรก', 'เพื่อนที่ใส่โค้ดของคุณจะได้สมุดคู่กับคุณทันที'];
  return wrap(`${pic([mine])}<div class="mtoH"><b>${say[0]}</b><small>${say[1]}</small></div>${m.fresh && !m.past ? `<div class="fkBt mtoB one">${B('ใส่โค้ดของเพื่อน', { fn: 'openInvite' }, 'primary')}</div>` : !m.why ? `<div class="fkBt mtoB one">${B('ชวนเพื่อน', { fn: 'openInvite' }, 'primary')}</div>` : ''}
    ${past}${done}${!m.why || m.why === 'off' ? `<div class="mtoW">${fkSw('รับน้องใหม่', 'ดูแลได้ทีละ 1 คน', !m.off, { t: 'mentor', op: 'sw', on: m.off ? 1 : 0 })}</div>` : ''}${prize()}`);
}
FKPOP.mtHi = () => { const m = MTO; return m?.say ? `<div class="mtoS"><b>ส่งถึง <span data-raw>${esc(m.o?.n || '')}</span></b>${m.say.map((s, i) => `<button data-m="${svJ({ fn: 'mtoSay', i })}">${esc(s)}</button>`).join('')}</div>` : ''; };
FN.mtoSay = m => { mtoAsk({ op: 'say', i: m.i }); FN.fkPop({}); };
FN.mtoOpen = () => { FX.play('click'); openPanel({ kind: 'mentor' }); };
FN.mtoEnd = () => popup(`<b>จบคู่กับ ${esc(MTO?.o?.n || '')}?</b><br>สมุดเล่มนี้จะปิด และไม่ได้โคมไฟ`, [['จบคู่', 'warn', () => mtoAsk({ op: 'end' })], ['ทำต่อ', '', () => { }]]);
