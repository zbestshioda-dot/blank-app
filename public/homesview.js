'use strict';
/* 🏡🚌 the pretty homes contest and the tickets of bus 99 (24 Dec, user ask: pretty and fun to use).
   (part of game.js: the server puts this file back at its `//#part homesview.js` line, inside game.js's wrapper) Look = the "🗂️ Sixteen windows" block at the end of style.css */
// ------------------------------------------------------------------ 🏡 the street: who leads the week, whose door is open now (HOMES, couple.js)
const hmPic = lv => mhPic(Math.max(1, Math.min(G.homeLv.length, lv || 1)));
function homesPanel() {
  const H = HOMES, box = h => `<h2>บ้านสวย</h2><div class="fk hm">${fkName('บ้านสวย')}${h}</div>`; if (!H) return box('<p class="fkNo">กำลังโหลด…</p>');
  const dry = new Map(); if (!me.guest && me.waterLeft !== 0) for (const h of wd?.houses || []) if (h?.[13]) dry.set(h[13], dryPlots(h));
  const n0 = new Date(Date.now() + clockOff + 7 * 3600e3), end = Date.UTC(n0.getUTCFullYear(), n0.getUTCMonth(), n0.getUTCDate()) - 7 * 3600e3 + (7 - (n0.getUTCDay() + 6) % 7) * 864e5, top = H.board[0], open = H.open.filter(o => !o.me), rank = H.board.findIndex(x => x.n === me.name) + 1;
  return box(`<div class="hmT"><i></i>${top ? `${hmPic(top.lv)}<div><small>บ้านสวยที่สุดตอนนี้</small><b data-raw>${esc(top.n)}</b><em>${top.hearts} หัวใจ</em></div>` : `${hmPic(me.hown?.lv)}<div><small>สัปดาห์นี้ยังว่างอยู่</small><b>ใครจะได้หัวใจดวงแรก</b></div>`}</div>
    <div class="hmM"><span><b>${H.mine}</b><small>หัวใจของบ้านคุณ${rank ? ` อยู่อันดับ ${rank}` : ''}</small></span><span><b class="qcd" data-t="${end}"></b><small>ก่อนปิดสัปดาห์นี้</small></span></div>
    ${homeBookHtml(H)}
    <div class="fkHd"><b>บ้านที่เปิดอยู่ตอนนี้</b><small>${open.length ? `${open.length} หลัง` : ''}</small></div>
    ${open.length ? `<div class="hmL">${open.map(o => `<button data-m="${svJ({ fn: 'homeVisit', id: o.id })}">${hmPic(o.lv)}<b data-raw>${esc(o.n)}</b><small>${o.h ? `${o.h} หัวใจ` : 'รอหัวใจดวงแรก'}${o.c ? ` ความสบาย ${o.c}` : ''}</small>${dry.get(o.id) ? `<em>สวนอยากได้น้ำ ${dry.get(o.id)} แปลง</em>` : ''}<u>ไปเยี่ยม</u></button>`).join('')}</div>` : '<p class="fkNo">ตอนนี้ไม่มีเพื่อนบ้านออนไลน์ แวะมาใหม่ทีหลังนะ</p>'}
    ${H.board.length > 1 ? `<div class="fkHd"><b>อันดับสัปดาห์นี้</b></div>${H.board.map((x, i) => `<div class="rkR${x.n === me.name ? ' me' : ''}"><i class="m${i + 1}">${i + 1}</i>${x.f ? pplFace(x.f, x.n) : ''}<span><b data-raw>${esc(x.n)}</b></span><em>${x.hearts} หัวใจ</em></div>`).join('')}` : ''}
    <div class="fkHd"><b>รางวัลทุกวันจันทร์</b></div><div class="hmZ">${H.prizes.map((p, i) => `<span><small>อันดับ ${i + 1}</small>${fkCoin(p.money)}<small>เศษอัญมณี ${p.gshard}</small></span>`).join('')}</div>
    <p class="fkTip">เข้าไปในบ้านเพื่อนแล้วกดหัวใจ ได้บ้านละ 1 ครั้งต่อวัน (ไอดีอายุ 3 วันขึ้นไปถึงนับคะแนน) อันดับ 1 ได้ฉายา “บ้านสวยที่สุดในเมือง” 7 วัน</p>`);
}
// ------------------------------------------------------------------ 🚌 bus 99: twelve ticket stubs, one passenger each
const b9Pic = i => `<i class="b9P" style="background-position:${(i / 11 * 100).toFixed(3)}% 0"></i>`, b9Seat = i => PAX99[i].st || `เบาะ ${i + 1}`;
function bus99Panel() {
  const mine = BUS?.mine || [], n = mine.length;
  return `<h2>ตั๋วรถเมล์สาย 99</h2><div class="fk b9">${fkName('ตั๋วรถเมล์สาย 99')}
    <div class="b9H"><i></i><div><small>ทุกคืน 20:00 ถึง 23:00</small><b>${BUS?.on ? 'รถจอดอยู่หน้าวัดแล้ว' : 'รถจะมาจอดหน้าวัด'}</b><small>ขึ้นได้สัปดาห์ละครั้ง เจอผู้โดยสารคืนละคน</small></div></div>
    <div class="b9R"><canvas data-of="bus99" width="72" height="96"></canvas><span><b>${n >= 12 ? 'เจอครบทั้ง 12 คนแล้ว' : `เจอแล้ว ${n} จาก 12 คน`}</b><span class="fkBar"><s style="width:${n / 12 * 100}%"></s></span><small>ครบแล้วได้ ${fkGem(100)} ฉายา “ผู้โดยสารคนที่ 13” และชุดคนขับสาย 99</small></span></div>
    <div class="b9L">${PAX99.map((P, i) => mine.includes(i) ? `<button data-m="${svJ({ fn: 'fkPop', k: 'b9One', i })}">${b9Pic(i)}<span><small>${esc(b9Seat(i))}</small><b>${esc(P.n)}</b></span></button>` : `<div><i class="b9Q">?</i><span><small>${esc(b9Seat(i))}</small><b>ยังไม่เจอ</b></span></div>`).join('')}</div></div>`;
}
FKPOP.b9One = q => { const P = PAX99[q.i]; if (!P || !(BUS?.mine || []).includes(q.i)) return '';
  return `<div class="b9B"><img src="${paxSrc(q.i)}" alt=""></div><h3 class="ggPh">${esc(P.n)}</h3><p class="mdX">${esc(P.who)} ${esc(b9Seat(q.i))}</p><div class="b9S">${P.l.map(x => `<p class="${/^["“]/.test(x) ? 'say' : ''}">${esc(x)}</p>`).join('')}</div>`; };
