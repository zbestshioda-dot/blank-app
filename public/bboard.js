// 📋 daily request board (กระดานคำขอประจำวัน): its window and the notice board's, the name over each, the tracker line and the reward floats
// (part of game.js: the server puts this file back at its `//#part bboard.js` line, inside game.js's wrapper)
// Rules live on the server (server/board.js); this only shows me.bb and sends { t: 'bb', op, i }.
const BB_TIER = [['ง่าย', 'e'], ['กลาง', 'm'], ['ยาก', 'h']];
let bbSentAt = 0;
function bbSend(op, i) { const t = performance.now(); if (t - bbSentAt < 500) return; bbSentAt = t; send({ t: 'bb', op, i }); }   // no double taps
FN.bbTake = m => bbSend('take', m.i); FN.bbSwap = m => bbSend('swap', m.i); FN.bbGive = m => bbSend('give', m.i); FN.bbBox = () => bbSend('box');
function bbLeftTxt() { const ms = Math.max(0, (me.bbLeft || 0) - (Date.now() - (me._bbAt || Date.now()))), h = Math.floor(ms / 36e5), mi = Math.floor(ms % 36e5 / 6e4); return `${h} ชม. ${mi} นาที`; }
// both boards of the square are one cork board in a wooden frame with papers pinned on it (look = public/css/bboard.css)
const BD_FACE = { 'ครูแอน': 'teacher_f', 'ยายมี': 'grandma', 'เชฟโต้ง': 'chef_m', 'คุณนายร้านเค้ก': 'shop_f', 'เสี่ยหมู': 'elder_m' };
const bdFace = c => { const f = BD_FACE[c.npc], k = !f && picOf(c.npc); return k ? `<img class="fkI" src="assets/folk/${k}_h.webp?v=${FK_V}" alt="" draggable="false">` : f ? dlgFace(f, null, 74) : `<em>${c.icon}</em>`; };
const bdPage = (t, h, c = '') => `<h2>${t}</h2><div class="fk auto bd ${c}">${fkName(t)}<div class="bdW">${h}</div></div>`;
function bbPanel() {
  const b = me.bb; if (!b) return bdPage('กระดานคำขอ', '<div class="fkNo">กำลังโหลด...</div>');
  const cards = b.cards.map(c => {
    if (c.done) c = { ...c, have: c.n }; const it = G.items[c.item] || {}, ready = c.have >= c.n, [tn, tc] = BB_TIER[c.i];
    const btn = c.done ? '' : !c.acc ? B('รับงานนี้', { fn: 'bbTake', i: c.i }, 'bdB') : ready ? B('ส่งของ รับรางวัล', { fn: 'bbGive', i: c.i }, 'bdB go') : `<span class="bdB off">ยังขาดอีก ${c.n - c.have}</span>`;
    return `<div class="bdN ${tc}${c.done ? ' done' : ''}"><u class="bdPin"></u><div class="bdH"><span class="bdF">${bdFace(c)}</span><div><b>${esc(c.npc)}</b><i>${tn}</i><p>${esc(c.say)}</p></div></div>
      <div class="bdI"><span>${itemIco(c.item, 46, 42)}</span><div><b>${esc(it.name || c.item)}<em>${c.have}/${c.n}</em></b><s><i style="width:${Math.min(1, c.have / c.n) * 100}%"></i></s></div></div>
      <div class="bdR"><small>รางวัล</small>${fkCoin(c.money)}${c.gems ? fkGem(c.gems) : ''}<span>${c.xp} EXP</span></div>
      ${c.done ? '<strong class="bdS">ส่งแล้ว</strong>' : `<div class="bdD">${btn}${b.rr ? '' : B('เปลี่ยนงาน', { fn: 'bbSwap', i: c.i }, 'bdB sw')}</div>`}</div>`;
  }).join('');
  const all = b.n >= 3;
  return bdPage('กระดานคำขอ', `<div class="bdT"><div class="bdG">${[0, 1, 2].map(i => `<i class="${i < b.n ? 'on' : ''}"></i>`).join('')}</div><div><b>${b.box ? 'วันนี้ครบแล้ว เก่งมาก' : all ? 'ครบ 3 ใบแล้ว เปิดกล่องได้เลย' : `ส่งครบ 3 ใบ ได้กล่องโบนัส`}</b><small>${b.box ? '' : `${fkCoin(b.boxR.money)}${fkGem(b.boxR.gems)}`}<span>งานใหม่ในอีก ${bbLeftTxt()}</span></small></div>${b.box ? '' : all ? B('🎁 เปิด', { fn: 'bbBox' }, 'bdB go') : '<em>🎁</em>'}</div>
    <div class="bdL">${cards}</div>${b.rr ? '' : '<p class="bdP">เปลี่ยนงานที่ไม่ถนัดได้ฟรีวันละ 1 ใบ</p>'}`);
}
// 📋 the town notice board (it was a row of plain buttons): today's paper large, four posters, a job ad
function squarePanel() {
  const p = PAPER, top = p?.items?.[p.top ?? -1], day = p ? NP_DAY[Math.round(Date.parse(p.d) / 864e5) % NP_DAY.length] : ['square'], pic = top ? (NP_PIC[npIco(top)] || ['square'])[0] : day[0];
  const po = (c, t, s, m, art) => `<button class="bdO ${c}" data-m="${svJ(m)}"><u class="bdPin"></u><span>${art}</span><b>${t}</b><small>${s}</small></button>`, c = G.careers.beggar, is = me.career === 'beggar', im = n => `<img src="assets/${n}.webp" alt="" draggable="false">`;
  return bdPage('ประกาศเมือง', `<button class="bdA" data-m="${svJ({ fn: 'paper' })}"><u class="bdPin"></u><small>หนังสือพิมพ์เมือง · ฉบับวันนี้</small><b>${top ? esc(npBare(top)) : 'เมื่อวานเมืองเงียบสงบ'}</b>${im('paper/' + pic)}<em>อ่านทั้งฉบับ</em></button>
    <div class="bdQ">${po('a', 'อันดับเมือง', 'ใครเก่ง ใครรวยที่สุด', { fn: 'open', kind: 'rank' }, '<i class="bdM"></i>')}${po('b', 'ปฏิทินเมือง', 'งานและเทศกาลเดือนนี้', { fn: 'openCal' }, im('paper/fair'))}${po('c', 'แข่งตกปลา', 'ทุกวัน 20:00–20:15', { fn: 'open', kind: 'fishcomp' }, im('paper/lake'))}${po('d', 'สถิติปลาของเมือง', 'ตัวใหญ่ที่สุดที่เคยตกได้', { fn: 'fishRecs' }, im('fish/s/arapaima'))}</div>
    <div class="bdN m bdJ"><u class="bdPin"></u><div class="bdH"><span class="bdF">${dlgFace('beggar_m', null, 74)}</span><div><b>${is ? 'คุณเป็นขอทานอยู่' : 'รับสมัครขอทาน'}</b><p>${is ? 'กดปุ่ม 🥣 นั่งขอทาน หรือวิ่งเก็บขยะที่ถังขยะ' : `ใครก็ทำได้ คุยกับ${esc(STAFF.find(x => x.career === 'beggar' && !x.keeper)?.name.replace(/\s*\(.*$/, '') || 'เจ้าหน้าที่')} ที่ยืนข้างกระดาน`}</p><p>มีเงินเกิน 2,000 LC แล้วพ้นจากขอทานเอง</p></div></div></div>`, 'sq');
}
// 📌 the wooden name over each board; the request board has a red "!" while something waits for you there
function drawBoardSign(s, px, py, t) {
  const rq = s.type === 'bboard', y = py - TS * 3.16, k = TS * .32;
  sign(rq ? '📌 กระดานคำขอ' : '📰 ประกาศเมือง', px, y, { size: k, hang: 1 });
  if (!rq || !me?.bb?.alert) return; const r = TS * .24 * (1 + Math.sin(t / 260) * .08), x = px + TS * 1.38;
  ctx.save(); ctx.fillStyle = '#d8392b'; ctx.strokeStyle = '#fff4dc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - TS * .3, r, 0, 7); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(r * 1.5)}px Kodchasan,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('!', x, y - TS * .29); ctx.restore();
}
// the taken cards under the top bar while you go and find the items (tap = walk arrow to the board when ready)
function bbTrack() {
  let el = $('#bbTrack'); const b = me?.bb, show = b && !obOn?.() && !panel ? b.cards.filter(c => c.acc && !c.done) : [];
  if (!show.length) { if (el) el.classList.add('hidden'); return; }
  if (!el) { el = document.createElement('div'); el.id = 'bbTrack'; document.body.appendChild(el); el.addEventListener('click', () => { FX.play('click'); try { setGuide('bboard', true, true); } catch { } }); }
  const html = show.map(c => `<div class="${c.have >= c.n ? 'ok' : ''}">${G.items[c.item]?.icon || '📦'} ${c.have}/${c.n}${c.have >= c.n ? ' ✅ ไปส่งที่กระดาน' : ''}</div>`).join('');
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = `<b>📋 คำขอวันนี้</b>${html}`; }
  el.classList.remove('hidden');
  // under whatever stands on the left of the screen just now (it had a fixed height and lay over the goal line and the chat button: no tap reached them · 2 Jan)
  const r = el.getBoundingClientRect(), box = q => { const b = q.getBoundingClientRect(); return b.width && b.height && b.left < r.right && b.right > r.left ? b : null; }; let y = 0;
  for (const q of document.querySelectorAll('#card > *, #mailFab, #cbOpen, #chatBox')) { const b = box(q); if (b && b.bottom < innerHeight * .6) y = Math.max(y, b.bottom); }
  if (y) el.style.top = Math.round(y + 7) + 'px';
  const c = box($('#chatBox')), t = y ? y + 7 : r.top; if (c && c.top < t + r.height && c.bottom > t) el.classList.add('hidden');   // the open chat needs the place
}
setInterval(() => { try { if (G && me) bbTrack(); } catch (e) { } }, 500);
// "+150 เหรียญ / +1 EXP" floating up from you after handing in
function bbDone(m) {
  const p = P.get(myId); if (!p) return; FX.play('coin');
  const txt = [m.money && `+${money(m.money)}`, m.xp && `+${m.xp} EXP`, m.gems && `+💎${m.gems}`].filter(Boolean).join(' / ');
  HVST.push({ x: p.x, y: p.y - .6, at: performance.now(), txt });
  if (panel?.kind === 'bboard') setTimeout(() => refreshPanel(true), 50);
}
