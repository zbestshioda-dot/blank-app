'use strict';
/* 🕯️ the house nobody speaks of (words and rules: server/seacase.js, runs in server/town_seacase.js): what everybody said and what was found, side by side, then a name and what proves it; the picture from the shut house.
   The scenes play in the story window (storyscene.js). (part of game.js: `//#part seacase.js`; looks = css/seacase.css) */
let SCV = null, SCP = {};   // what the server says · what is picked: { who, c }, and back: 1 = the picture lies on its face
const scHides = s => s.c !== 'hood' && (svStep() < 5 || s.c !== 'door' && !!SCV?.c.find(x => x[0] === s.c)?.[1]), scOp = (op, o) => send({ t: 'sea', op, ...o });
const scPress = s => scOp(s.c === 'hood' ? 'hood' : s.c === 'door' ? 'enter' : 'look', { id: s.c });
const scFace = id => SCV?.F[id] ? sfPort(id) : '';
const SC_INK = { samo: '#a8502c', tun: '#4f6b3a', phai: '#2c6a86', men: '#8a6410', hood: '#3f4664' };
function scNew(m) {
  SCV = m; const then = () => { if (m.then === 'case') openPanel({ kind: 'seacase' }); else if (m.then === 'photo') { SCP.back = 0; openPanel({ kind: 'seaphoto' }); } else if (m.then === 'end') { FX.play('legend'); toast('ได้เบี้ย 1,000 กับรูปถ่ายจากบ้านที่ปิดไว้ เอาไปวางที่บ้านได้เลย', '🐚'); } };
  if (!m.L) { if (m.then) then(); else if (panel?.kind === 'seacase' || panel?.kind === 'seaphoto') refreshPanel(true); return; }
  FX.play(m.L.length > 7 ? 'chime' : 'page'); const pic = Object.fromEntries(Object.keys(m.F).map(id => [id, scFace(id)]));
  msShow({ title: m.ti, side: 1, then, bg: m.bg, lines: m.L.map(([w, x]) => w === 'me' ? { me: 1, x } : w === 'hood' ? { s: 'hood', nm: 'คนบนเรือ', x } : w ? { s: w, nm: m.F[w].name, pf: pic[w] ? `<canvas class="scF" style="background-image:url(${pic[w]})"></canvas>` : '', x } : { x }) });
}
function seacasePanel() {
  if (!panel.sb) { panel.sb = 1; if (!SCV) scOp('case'); } const V = SCV; if (!V) return '<h2>บ้านที่ไม่มีใครพูดถึง</h2><div class="fk sb"><p class="wkN">กำลังโหลด...</p></div>';
  const open = V.step >= 5, row = (pic, nm, x, ok, btn) => `<div class="scRw${ok ? '' : ' no'}"><span>${pic}</span><div><b>${esc(nm)}</b><p>${ok ? `"${esc(x)}"` : esc(x)}</p></div>${btn || ''}</div>`;
  const pickW = V.can && !V.wait, who = V.q.map(([id, x, lv]) => pickW ? `<button class="scRw pk${SCP.who === id ? ' on' : ''}" data-m="${svJ({ fn: 'scWho', id })}"><span><i class="f" style="background-image:url(${scFace(id)})"></i></span><div><b>${esc(V.F[id].name)}</b><p>"${esc(x)}"</p></div></button>` : row(`<i class="f" style="background-image:url(${scFace(id)})"></i>`, V.F[id].name, x || (lv ? 'ยังไม่ได้ถาม ลองเดินไปคุยดู' : 'ยังไม่ยอมเล่า ต้องเป็นเพื่อนกันก่อน'), !!x)).join('');
  const pic = id => `<i class="scI ${id}"></i>`;
  const clue = V.c.map(([id, nm, x]) => pickW ? `<button class="scRw pk${SCP.c === id ? ' on' : ''}" data-m="${svJ({ fn: 'scClue', id })}"><span>${pic(id)}</span><div><b>${esc(nm)}</b><p>${esc(x)}</p></div></button>` : `<div class="scRw${nm ? '' : ' no'}"><span>${pic(id)}</span><div><b>${nm ? esc(nm) : 'ยังไม่เจอ'}</b><p>${nm ? esc(x) : open ? `ลองหาดู${esc(x)}` : 'ต้องซ่อมหอโคมให้เสร็จก่อน'}</p></div></div>`).join('');
  const n = V.q.filter(x => x[1]).length, c = V.c.filter(x => x[1]).length, tip = V.e ? 'จบเรื่องแล้ว' : V.p ? 'ไปหาคนบนเรือ เขารออยู่ที่ท่า' : V.k ? 'ได้กุญแจแล้ว ไปเปิดบ้านที่ปิดไว้หลังหอโคม' : V.wait ? 'วันนี้ถามผิดคนไปแล้ว พรุ่งนี้ค่อยลองใหม่' : V.can ? 'รู้ครบแล้ว เทียบดูว่าคำพูดของใครไม่ตรงกับของที่เจอ' : `ฟังมาแล้ว ${n}/4 คน · เจอของ ${c}/3 ชิ้น`;
  return `<h2>บ้านที่ไม่มีใครพูดถึง</h2><div class="fk sb sc"><div class="scH">${sbtPic('shut', 230, 190)}<p><b>บ้านที่ไม่มีใครพูดถึง</b>${tip}</p></div>
    <div class="fkHd"><b>${pickW ? 'ใครพูดไม่จริง' : 'คืนพายุ แต่ละคนเล่าว่า'}</b></div><div class="scL">${who}</div>
    <div class="fkHd"><b>${pickW ? 'อะไรยืนยันว่าคนนั้นรู้อยู่แล้ว' : 'ของที่เจอ'}</b></div><div class="scL">${clue}</div>
    ${pickW ? `<div class="sbGo"><div class="fkBt">${B(SCP.who ? `ไปถาม${esc(V.F[SCP.who].name)}` : 'เลือกคนกับของก่อน', { fn: 'scGo' }, 'primary', !(SCP.who && SCP.c))}</div><small>ถามผิดคนแล้วต้องรอพรุ่งนี้</small></div>` : V.p ? `<div class="sbGo"><div class="fkBt">${B('ดูรูปถ่าย', { fn: 'scPhoto' }, 'primary')}</div></div>` : ''}</div>`;
}
// ---- the picture: the four and you, made on the spot with your own face; whoever took it left his shadow
let SC_PH = null;
function scShot() {
  const m = P.get(myId); if (!SCV || !m?.lk || !chImg) return ''; const key = JSON.stringify(m.lk) + m.g; if (SC_PH?.key === key) return SC_PH.src;
  const c = document.createElement('canvas'), W = c.width = 360, H = c.height = 250, g = c.getContext('2d'), R = (f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h); }; g.imageSmoothingEnabled = false;
  for (let i = 0; i < 9; i++) R(['#f7d9a0', '#f6cf97', '#f3c48f', '#efb888', '#e9ab82', '#7fb3ad', '#6ba6a5', '#5b989b', '#4f8b91'][i], 0, i < 5 ? i * 20 : 100 + (i - 5) * 14, W, 20);
  g.fillStyle = '#fff2c8'; g.beginPath(); g.arc(292, 66, 17, 0, 7); g.fill(); for (let i = 0; i < 16; i++) R('#ffffff66', (i * 83) % W, 104 + (i * 29) % 44, 12 + (i * 7) % 20, 2);
  for (let y = 0; y < 7; y++) { R(y % 2 ? '#b57648' : '#a96d43', 0, 148 + y * 15, W, 15); R('#d79a63', 0, 148 + y * 15, W, 1); R('#5f3b2c', 0, 162 + y * 15, W, 1); for (let x = (y * 67) % 110; x < W; x += 110) R('#5f3b2c', x, 148 + y * 15, 1, 15); }
  svLoad(); const s = SVJ?.s.tower; if (s && SVI?.naturalWidth) g.drawImage(SVI, s[0], s[1], s[2], s[3], 14, 10, 66, 140);
  const L = [['phai', 84, 196, 0], ['samo', 134, 206, 0], ['me', 184, 210, 0], ['tun', 236, 204, 0], ['men', 282, 214, 0]];
  for (const [id, x, y] of L) { const f = id === 'me' ? { g: m.g, lk: m.lk } : SCV.F[id]; g.fillStyle = '#0000002e'; g.beginPath(); g.ellipse(x, y, 20, 5, 0, 0, 7); g.fill(); drawCharTo(g, { of: f.of, g: f.g, lk: f.lk, sf: id === 'me' ? '' : id }, x, y, 92 * (f.small || 1) / CH_REF, 'front', 0); }
  g.fillStyle = '#1d120c70'; g.beginPath(); g.moveTo(150, H); g.lineTo(158, 236); g.quadraticCurveTo(164, 226, 174, 225); g.quadraticCurveTo(176, 214, 185, 213); g.quadraticCurveTo(194, 214, 196, 225); g.quadraticCurveTo(206, 226, 212, 236); g.lineTo(220, H); g.fill(); g.fillRect(222, 232, 3, 8); g.fillRect(217, 239, 13, 11);   // his shadow, a lantern in the hand
  const src = c.toDataURL(); if (sfReady(() => panel?.kind === 'seaphoto' && refreshPanel(true)) && s && SVI?.naturalWidth) SC_PH = { key, src }; return src;
}
function seaphotoPanel() {
  const V = SCV; if (!V?.p) { if (!panel.sb) { panel.sb = 1; scOp('case'); } return '<h2>รูปถ่าย</h2><div class="fk sb"><p class="wkN">กำลังโหลด...</p></div>'; }
  const d = new Date(V.d).toLocaleDateString(window.LT_LANG === 'en' ? 'en-GB' : 'th-TH', { day: 'numeric', month: 'long', year: 'numeric' }), b = SCP.back;
  return `<h2>รูปถ่าย</h2><div class="fk sb sc"><div class="scTb"><button class="scPh${b ? ' bk' : ''}" data-m="${svJ({ fn: 'scTurn' })}">${b ? `<p>${V.back.map(x => `<span>${esc(tr(x))}</span>`).join('')}<em data-raw>${esc(me.name)}</em></p>` : `<img src="${scShot()}" alt=""><em>${d}</em>`}</button></div>
    <p class="scCap">${b ? 'ลายมือนี้เป็นของคุณเอง' : 'คนที่ยืนตรงกลางคือคุณ รูปลงวันที่ 13 วันก่อนคุณมาถึงเมือง'}</p><div class="sbGo"><div class="fkBt">${B(b ? 'ดูด้านหน้า' : 'พลิกดูด้านหลัง', { fn: 'scTurn' }, 'primary')}</div></div></div>`;
}
Object.assign(FN, {
  scWho(m) { SCP.who = m.id; FX.play('click'); refreshPanel(true); }, scClue(m) { SCP.c = m.id; FX.play('click'); refreshPanel(true); },
  scGo() { const { who, c } = SCP; if (!who || !c) return; SCP = {}; scOp('guess', { id: who, c }); },
  scTurn() { SCP.back = SCP.back ? 0 : 1; FX.play('page'); refreshPanel(true); }, scPhoto() { SCP.back = 0; openPanel({ kind: 'seaphoto' }); },
});
