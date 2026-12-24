'use strict';
/* 📚 the town library: a bookcase with the ten secret tomes (server/tomes.js), the riddle of the next one on a slip of paper, a seat to read, the detective in the corner.
   A tap on a book = the closer look: its open page, or who found it first. (part of game.js: the server puts this file back at its `//#part libraryview.js` line)
   Look = the "📚 Library" block at the end of style.css */
const lbTome = (n, page) => `<i class="${page ? 'liP' : 'liC'}" style="background-position:${page ? n % 6 * 20 : n / 11 * 100}% ${page ? 100 : 0}%"></i>`;
const liOpen = () => me.tomeOpen || 2;
function libraryHtml(st) {
  const got = me.tome || [], F = me.tomeF || {}, open = liOpen(), has = new Set(got.map(o => o.n)), L = got.reduce((x, o) => !x || o.n > x.n ? o : x, null), all = got.length >= 10;
  const book = n => `<button class="liB${has.has(n) ? '' : n < open ? ' q' : ' z'}" data-m="${svJ({ fn: 'fkPop', k: 'tome', n })}" aria-label="เล่มที่ ${n + 1}">${has.has(n) ? lbTome(n) : '<i class="liC no"></i>'}${F[n] && has.has(n) && F[n].n === me.name ? '<u></u>' : ''}<b>${n + 1}</b></button>`;
  const row = a => `<div class="liR">${[0, 1, 2, 3, 4].map(i => book(a + i)).join('')}</div>`;
  const clue = all ? 'ไขครบทุกเล่มแล้ว' : L ? esc(L.clue) : 'เล่มแรกจะตื่นตอนที่ทั้งเมืองหลับ ใกล้ๆ ประตูหอสมุดนี่เอง', next = L ? L.n + 1 : 0;
  return `<div class="fk liv">${fkName('หอสมุดเมือง')}<div class="liK"><div class="liH"><b>ตำราลับที่หายไป</b><span>${got.length}/10</span></div>${row(0)}${row(5)}</div>
    <div class="liN"><small>${all ? 'ตำราทั้งสิบ' : `เบาะแสเล่มที่ ${next + 1}`}</small><p>${clue}</p>${!all && next >= open ? '<em>เล่มนี้ยังไม่ตื่น รอสัปดาห์หน้า</em>' : ''}</div>
    <div class="liD"><span class="liO">${lbTome(got.length % 6, 1)}</span><div><b>มุมอ่านหนังสือ</b><small>ยืมได้ทุก 10 นาที</small><div class="fkBt">${B('อ่านหนังสือ', { t: 'act', st, a: 'read' }, 'primary')}</div></div></div>
    ${STN('staff_detective') ? fkRow(tcSrc('det', 'n') ? `<i class="liF"><img src="${tcSrc('det', 'n')}" alt=""></i>` : '🔍', 'ผู้กองเดช', 'รับคดีนักสืบที่มุมขวาของห้อง', { fn: 'guide', key: 'staff_detective' }) : ''}</div>`;
}
FKPOP.tome = q => { const n = q.n, T = (me.tome || []).find(o => o.n === n), f = (me.tomeF || {})[n], open = n < liOpen(), first = f ? `<p class="liW">คนแรกของเมืองที่เจอ <b data-raw>${esc(f.n)}</b></p>` : '';
  return T ? `<div class="liX">${lbTome(n, 1)}<h4>${esc(T.name)}</h4><p class="liQ">${esc(T.clue)}</p><p>มุมกระดาษมีคำเขียนจางๆ <b class="liZ" data-raw>${esc(T.code)}</b></p>${first}</div>`
    : `<div class="liX"><i class="liC no big${open ? '' : ' z'}"></i><h4>ตำราเล่มที่ ${n + 1}</h4><p>${open ? 'ตื่นแล้ว ซ่อนอยู่ที่ไหนสักแห่งในเมือง ต้องหาตามลำดับ' : 'ยังหลับอยู่ ตื่นเพิ่มสัปดาห์ละเล่ม'}</p>${first}</div>`; };
