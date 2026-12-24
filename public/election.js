'use strict';
/* 🏛️ the town election (23 Dec, user-set: pretty and fun to use; was mayorPanel in gang.js): the mayor in front of the residence, then a wall of campaign posters with the candidates' own characters, and one empty poster with yours on it.
   Tap a poster = the closer look, the vote is given there. The mayor's desk and a candidate's campaign only show for them. Rules: server/mayor.js, server/vote.js; look = the "👥 Phone windows" block at the end of style.css
   (part of game.js: the server puts this file back at its `//#part election.js` line, inside game.js's wrapper) */
const elC = no => 'c' + ((no - 1) % 6 + 1), elPic = (f, c = '') => pplPic({ c: 'elI ' + c, h: 1.06, d: .26, L: [{ f, x: 50 }] });
const elVote = (M, r) => M.voted ? '' : r.l === M.my ? '' : M.lv < M.K.voteLv ? `<small class="elNo2">เลเวล ${M.K.voteLv} โหวตได้</small>` : B('โหวต', { fn: 'fkPop', k: 'cand', l: r.l }, 'primary');
function mayorPanel() {
  const M = window.__mayor; if (!M) return `<h2>เลือกตั้งนายกเมือง</h2><div class="fk">${fkName('เลือกตั้ง')}<p class="fkNo">กำลังเปิดหีบบัตร…</p></div>`;
  const K = M.K, c = M.cur, P0 = c?.pol && M.pol[c.pol], top = Math.max(1, ...M.cands.map(r => r.s)), won = M.cands.find(r => r.l === M.voted), mine = M.cands.find(r => r.l === M.my);
  const hero = c ? `<div class="elH"><div class="elHp">${pplPic({ h: .66, L: [{ f: c.f, x: 53 }] })}</div><div class="elHt"><small>นายกเมืองตอนนี้</small><b data-raw>${esc(c.n)}</b><em>วาระที่ ${c.terms}</em>${c.ann ? `<p data-raw>${esc(c.ann)}</p>` : ''}</div></div>`
    : `<div class="elH no"><div class="elHp"></div><div class="elHt"><small>เก้าอี้นายกยังว่าง</small><b>ใครจะเป็นคนแรก</b><em>ผู้ชนะรอบนี้ได้นั่งทันที</em></div></div>`;
  const pol = c ? `<div class="elPo"><i>${P0 ? P0.n.split(' ')[0] : '📜'}</i><span><small>นโยบายของเมือง</small><b>${P0 ? P0.d : 'นายกยังไม่ได้ประกาศนโยบาย'}</b></span>${c.pol === 'care' ? M.claimed ? '<em>รับแล้ววันนี้</em>' : B(`รับ ${fkCoin(K.care)}`, { fn: 'mayor', op: 'claim' }, 'primary') : ''}</div>` : '';
  const desk = M.isMe ? `<div class="fkHd"><span><b>โต๊ะทำงานนายก</b><small>เห็นเฉพาะคุณ</small></span></div><div class="elD">
      <div class="elS"><span>เงินเดือนวันนี้ ${fkCoin(K.salary)}</span>${M.salDone ? '<em>รับแล้ว</em>' : B('รับเงินเดือน', { fn: 'mayor', op: 'sal' }, 'primary')}</div>
      <b>นโยบาย <small>เปลี่ยนได้ตลอด</small></b><div class="elG">${Object.entries(M.pol).map(([k, v]) => `<button class="${c?.pol === k ? 'on' : ''}" data-m="${svJ({ fn: 'mayor', op: 'pol', k })}"><i>${v.n.split(' ')[0]}</i><b>${v.n.split(' ').slice(1).join(' ')}</b><small>${v.d}</small></button>`).join('')}</div>
      <b>ประกาศถึงชาวเมือง <small>วันละครั้ง</small></b>${M.annDone ? '<p>วันนี้ประกาศแล้ว พรุ่งนี้ประกาศใหม่ได้</p>' : `<div class="elA"><input id="mAnn" maxlength="70" placeholder="อยากบอกอะไรชาวเมือง">${B('ประกาศ', { fn: 'mayor', op: 'ann' }, 'primary')}</div>`}</div>` : '';
  const team = M.run ? `<div class="fkHd"><span><b>ทีมหาเสียงของคุณ</b><small>ชื่อเสียง ${M.run.rep} แต้ม</small></span></div><div class="elD">
      <div class="elS"><span><b>ทำดีให้เมือง ได้แต้มฟรี</b><small>เก็บขยะ ให้ทาน ทำบุญ ช่วยคนไข้ ส่งของ เรียน</small></span><em>${M.run.act || 0}/${M.run.actMax || 6} วันนี้</em></div>
      <span class="fkBar"><s style="width:${100 * (M.run.act || 0) / (M.run.actMax || 6)}%"></s></span>
      <div class="elS"><span><b>จัดขบวนหาเสียง +1 แต้ม</b><small>วันนี้เหลือ ${M.run.left} ครั้ง</small></span>${M.run.left ? B(fkCoin(K.camp), { fn: 'mayor', op: 'camp' }, 'primary', me.money < K.camp) : '<em>ครบแล้ว</em>'}</div></div>` : '';
  const post = r => `<div class="elP ${elC(r.no)}${r.l === M.voted ? ' vt' : ''}${r === M.cands[0] && r.v ? ' ld' : ''}"><button class="elO" data-m="${svJ({ fn: 'fkPop', k: 'cand', l: r.l })}" aria-label="${esc(r.n)}">${elPic(r.f)}<span class="elNo"><small data-raw>${tr('เบอร์') === 'เบอร์' ? 'เบอร์' : 'No.'}</small><b>${r.no}</b></span><b class="elN" data-raw>${esc(r.n)}</b>${r.l === M.voted ? '<i class="qbS">โหวตแล้ว</i>' : ''}</button>
    <div class="elV"><span><b>${r.v}</b> เสียง</span><small>${r === M.cands[0] && r.v ? 'นำอยู่' : r.l === M.my ? 'คุณ' : `ชื่อเสียง ${r.rep}`}</small><u><s style="width:${100 * r.s / top}%"></s></u></div>${elVote(M, r)}</div>`;
  const free = mine || M.isMe && c.terms >= K.maxTerms ? '' : `<div class="elP me"><button class="elO" data-m="${svJ({ fn: 'fkPop', k: 'run' })}">${elPic(pplMe(), 'sh')}<span class="elNo"><small data-raw>${tr('เบอร์') === 'เบอร์' ? 'เบอร์' : 'No.'}</small><b>?</b></span><b class="elN">ที่ว่างนี้ของคุณ</b></button><div class="elV"><small>อยากเป็นนายกไหม</small></div>${B('ลงสมัคร', { fn: 'fkPop', k: 'run' })}</div>`;
  return `<h2>เลือกตั้งนายกเมือง</h2><div class="fk el">${fkName('เลือกตั้ง')}${hero}${pol}${desk}
    <div class="elT"><b>เลือกตั้งนายกคนต่อไป</b><small>${M.voted ? `คุณโหวตให้ <span data-raw>${esc(won?.n || '')}</span> แล้ว` : M.cands.length ? 'เลือกได้ 1 คน แตะโปสเตอร์เพื่อดูใกล้ๆ' : 'ยังไม่มีผู้สมัคร มาเป็นคนแรกสิ'}</small><em>ปิดหีบในอีก ${M.left} วัน</em></div>
    <div class="elW">${M.cands.slice().sort((x, y) => x.no - y.no).map(post).join('')}${free}</div>${team}
    <details class="elR"><summary>กติกาเลือกตั้ง</summary><p>คะแนน = เสียงโหวต × 10 + ชื่อเสียง ใครสูงสุดตอนปิดหีบได้เป็นนายก ${K.weeks} สัปดาห์</p><p>โหวตได้เครื่องละ 1 เสียง ต้องเลเวล ${K.voteLv} ขึ้นไป สมัครมาเกิน 7 วัน และเล่นจริงรวม 60 นาที</p><p>เป็นนายกติดกันได้ไม่เกิน ${K.maxTerms} วาระ</p></details></div>`;
}
FKPOP.cand = q => {
  const M = window.__mayor, r = M?.cands.find(r => r.l === q.l); if (!r) return ''; const can = !M.voted && r.l !== M.my && M.lv >= M.K.voteLv;
  return `<div class="elP big ${elC(r.no)}${r.l === M.voted ? ' vt' : ''}"><div class="elO">${elPic(r.f)}<span class="elNo"><small data-raw>${tr('เบอร์') === 'เบอร์' ? 'เบอร์' : 'No.'}</small><b>${r.no}</b></span><b class="elN" data-raw>${esc(r.n)}</b>${r.l === M.voted ? '<i class="qbS">โหวตแล้ว</i>' : ''}</div></div>
    <div class="mdX"><div class="elK"><span><b>${r.v}</b>เสียงโหวต</span><span><b>${r.rep}</b>ชื่อเสียง</span><span><b>${r.s}</b>คะแนนรวม</span></div>
    ${can ? `<p>โหวตได้คนเดียว เปลี่ยนใจทีหลังไม่ได้</p><div class="fkBt">${B(`หย่อนบัตรให้เบอร์ ${r.no}`, { fn: 'mayor', op: 'vote', l: r.l, n: r.n, sure: 1 }, 'primary')}</div>` : `<p class="fkTip">${r.l === M.my ? 'โปสเตอร์นี้ของคุณ ชวนเพื่อนมาโหวตให้สิ' : M.voted ? r.l === M.voted ? 'คุณเลือกคนนี้ รอลุ้นตอนปิดหีบ' : 'รอบนี้คุณโหวตไปแล้ว' : `ต้องเลเวล ${M.K.voteLv} ขึ้นไปจึงโหวตได้`}</p>`}</div>`;
};
FKPOP.run = () => {
  const M = window.__mayor; if (!M || M.run) return ''; const K = M.K, lv = M.lv < K.minLv;
  return `<div class="elP big me"><div class="elO">${elPic(pplMe())}<span class="elNo"><small data-raw>${tr('เบอร์') === 'เบอร์' ? 'เบอร์' : 'No.'}</small><b>${M.cands.length + 1}</b></span><b class="elN" data-raw>${esc(P.get(myId)?.name || me.name || '')}</b></div></div>
    <div class="mdX"><b>ชนะแล้วได้อะไร</b><ul class="elU"><li><i>💰</i>เงินเดือนวันละ ${K.salary.toLocaleString()} LC</li><li><i>🚘</i>รถลีมูซีนประจำตำแหน่ง</li><li><i>👑</i>ฉายานายกเมืองและวงแหวนทองใต้เท้า</li><li><i>📜</i>เลือกนโยบาย และประกาศถึงทุกคนวันละครั้ง</li></ul>
    <div class="fkBt">${B(`ลงสมัคร ${fkCoin(K.fee)}`, { fn: 'mayor', op: 'run', sure: 1 }, 'primary', lv || me.money < K.fee)}</div><p class="fkTip">${lv ? `ต้องเลเวล ${K.minLv} ขึ้นไป ตอนนี้คุณเลเวล ${M.lv}` : me.money < K.fee ? `เงินยังไม่พอ ขาดอีก ${(K.fee - me.money).toLocaleString()} LC` : 'ค่าสมัครไม่คืน แม้ไม่ชนะ'}</p></div>`;
};
