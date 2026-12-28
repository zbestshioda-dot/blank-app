'use strict';
/* 🏆 the fishing contest's window and the town's book of the heaviest fish (28 Dec): a lake with the three leaders standing in it, their fish and weights, my own place, prizes, what to do.
   (part of game.js: the server puts this file back at its `//#part fishcompview.js` line) Look = public/css/fishcomp.css */
const fcoLeft = () => { const s = Math.max(0, Math.floor((FCS.end - (Date.now() + clockOff) - (G?.toff || 0)) / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const fcoNext = () => { const d = 864e5, h = 13 * 36e5, n = Date.now() + clockOff; return Math.floor((n - h) / d + 1) * d + h; };   // 20:00 Thai time, today or tomorrow
const fcoFish = (id, c = '') => fishBig(id) ? `<img class="fcoF ${c}" src="${fishBig(id)}" alt="">` : `<span class="fcoF ${c}">${itemIco(id, 64, 52)}</span>`;
const fcoKg = k => `${k.toFixed(2)} กก.`;
function fishCompPanel() {
  const on = FCS.on, top = FCS.top || [], my = FCS.me, pr = FCS.prizes || [5000, 3000, 1500], O = [1, 0, 2].filter(i => top[i]);
  const names = i => ['ที่ 1', 'ที่ 2', 'ที่ 3'][i], bait = me.inv?.fcbait || 0;
  const pic = pplPic({ bg: 2, h: .66, d: -.03, L: O.length ? O.map(i => ({ f: top[i].p || {}, n: top[i].n, x: [50, 19, 81][i], k: i ? .86 : 1.06 })) : [{ f: pplMe(), n: '', x: 50 }] });
  const head = on ? `<div class="fcoH"><small>เหลือเวลา</small><b class="fcoT">${fcoLeft()}</b></div>` : `<div class="fcoH"><small>รอบหน้า 20:00 อีก</small><b class="qcd" data-t="${fcoNext()}"></b></div>`;
  const pod = O.length ? `<div class="fcoP">${[1, 0, 2].map(i => top[i] ? `<div class="p${i + 1}"><i>${i + 1}</i>${fcoFish(top[i].f)}<b>${fcoKg(top[i].kg)}</b><small>${esc(G.items[top[i].f]?.name || '')}</small></div>` : `<div class="p${i + 1} no"><i>${i + 1}</i><small>ยังว่าง</small></div>`).join('')}</div>` : '';
  const up = my && my.rank > 1 && top[my.rank - 2] ? `ต้องหนักกว่า ${fcoKg(top[my.rank - 2].kg)} จึงแซงอันดับ ${my.rank - 1}` : my ? 'คุณนำอยู่ รักษาไว้ให้ได้' : 'ตกได้ตัวแรกก็ติดอันดับทันที';
  const mine = on ? `<div class="fcoM">${my ? fcoFish(my.f) : fcoFish('goldfish')}<span><b>${my ? `คุณอยู่อันดับ ${my.rank}` : 'คุณยังไม่ได้ลงแข่ง'}</b><small>${up}</small></span>${my ? `<em>${fcoKg(my.kg)}</em>` : ''}</div>` : '';
  const rest = top.slice(3).map((e, i) => `<div class="fcoR"><i>${i + 4}</i>${fcoFish(e.f)}<span><b data-raw>${esc(e.n)}</b><small>${esc(G.items[e.f]?.name || '')}</small></span><em>${fcoKg(e.kg)}</em></div>`).join('');
  const prize = `<div class="fkHd"><b>รางวัล</b><small>ส่งทางจดหมายหลังจบ</small></div><div class="fcoZ">${pr.map((x, i) => `<div class="p${i + 1}"><i>${i + 1}</i><b>${money(x)}</b><small>ชิ้นส่วนเพชร ${3 - i}</small></div>`).join('')}</div>
    <p class="fkTip">${names(0)} ได้ฉายา "ราชาตกปลา" 1 วัน · ทุกคนที่ตกได้รับ ${money(FCS.join || 200)}</p>`;
  const how = on ? '' : `<div class="fkHd"><b>แข่งกันยังไง</b></div><div class="fcoW"><p><i>1</i><span>ไปท่าตกปลาไหนก็ได้ ช่วง 20:00–20:15 ทุกวัน</span></p><p><i>2</i><span>ตกให้ได้ตัวหนักที่สุด นับตัวที่หนักสุดตัวเดียว</span></p><p><i>3</i><span>จบแล้วรางวัลมาทางจดหมาย</span></p></div>`;
  return `<h2>แข่งตกปลา</h2><div class="fk auto fco">${fkName('แข่งตกปลา')}<div class="fcoS">${pic}${head}${on ? `<u>${FCS.n || 0} คนลงแข่ง</u>` : ''}</div>${pod}${mine}
    <div class="fkBt fcoB">${B('ไปท่าตกปลา', { fn: 'guidePt', x: 26, y: 67, area: 'town', label: 'ท่าตกปลา' }, 'primary')}${B('สถิติของเมือง', { fn: 'fishRecs' })}</div>
    ${on ? `<div class="fcoM bt"><img class="fcoF" src="assets/items2/fcbait.webp" alt=""><span><b>เหยื่อแข่ง <em>มี ${bait}</em></b><small>ใช้เองตอนแข่ง ปลาหนักขึ้น 20–50%</small></span><div class="fkBt">${B(`5 ชิ้น ${money(250)}`, { fn: 'fcBait' }, 'primary', (me.money || 0) < 250)}</div></div>` : ''}
    ${rest ? `<div class="fkHd"><b>อันดับถัดไป</b></div>${rest}` : ''}${how}${prize}</div>`;
}
function fishRecsPanel() {   // 📜 the heaviest of every kind, ever
  const L = FRECS || [], mineN = L.filter(r => r.n === me.name).length;
  return `<h2>สถิติปลาของเมือง</h2><div class="fk auto fco">${fkTop('แข่งตกปลา', { fn: 'open', kind: 'fishcomp' }, 'สถิติของเมือง')}
    <p class="fkTip">ตัวหนักที่สุดของแต่ละชนิดตลอดกาล ใครตกได้หนักกว่าจะขึ้นชื่อแทน${mineN ? ` · ของคุณ ${mineN} ชนิด` : ''}</p>
    ${!FRECS ? '<p class="fkNo">กำลังเปิดสมุด...</p>' : L.length ? `<div class="fcoG">${L.map((r, i) => `<div class="${r.n === me.name ? 'me' : ''}">${i < 3 ? `<i class="m${i + 1}">${i + 1}</i>` : ''}${fcoFish(r.f)}<b>${esc(G.items[r.f]?.name || r.f)}</b><em>${fcoKg(r.kg)}</em><small data-raw>${esc(r.n)}</small></div>`).join('')}</div>` : '<p class="fkNo">ยังไม่มีใครทำสถิติ ตกตัวแรกแล้วชื่อคุณขึ้นที่นี่</p>'}</div>`;
}
