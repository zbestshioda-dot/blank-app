'use strict';
/* 🛵 the rider's app in the phone: the order in hand first (a real map of the way, three steps, one big button), then the orders waiting, best paid first with the shortest way marked.
   (part of game.js: the server puts this file back at its `//#part riderview.js` line) The orders come in me.jobs (orderView in server/index.js). Look = the "🛵 Rider app" block at the end of style.css */
const rjTown = (area, x, y) => { const g = G.dfee?.gate[area?.startsWith('yard') ? 'housing' : area]; return g || (area && area !== 'town' ? AREA[area]?.outside : null) || { x, y }; };   // where that is on the town's own map (the road out, a building's door)
const rjFrom = j => { const s = STN(j.src === 'market' ? 'market' : 'restaurant'); return s ? { ...outPos(s.x, s.y) } : null; };
const rjTo = j => { const p = j.npc ? j.dest : P.get(j.custId); return p ? rjTown(j.npc ? j.area : areaOf(p.x, p.y)?.id, p.x, p.y) : null; };
const rjLen = (a, b) => a && b ? Math.max(5, Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 2 / 5) * 5) : 0, rjM = d => d ? `${d} ม.` : '';   // a square = about 2 m
const rjWhere = j => j.npc ? AREA[j.area]?.name || '' : 'ผู้เล่น อยู่ที่ไหนก็ไปหาได้';
const rjPic = j => `<span class="rjF">${itemIco(j.item, 58, 46)}${j.qty > 1 ? `<u>x${j.qty}</u>` : ''}</span>`;
function rjMap(j) {   // me → the shop → the customer, on the town's map as it looks this season
  const T = AREA.town, a = areaOf(me.x, me.y), I = rjTown(a?.id, me.x, me.y), S = j.state === 'taken' ? rjFrom(j) : null, C = rjTo(j), L = [I, S, C].filter(Boolean); if (!T || L.length < 2) return '';
  const x0 = Math.min(...L.map(p => p.x)), x1 = Math.max(...L.map(p => p.x)), y0 = Math.min(...L.map(p => p.y)), y1 = Math.max(...L.map(p => p.y)), A = innerWidth > innerHeight * 1.2 ? 1.15 : 2.1, h = Math.max(20, (y1 - y0) * 1.6 + 6, ((x1 - x0) * 1.3 + 8) / A), w = h * A;
  const x = (x0 + x1 - w) / 2, y = (y0 + y1 - h) / 2 - h * .1, u = h / 62, pin = (p, c, t) => `<g transform="translate(${p.x} ${p.y}) scale(${u})"><path d="M0 0C-6-7-7-9-7-12a7 7 0 0114 0c0 3-1 5-7 12z" fill="${c}" stroke="#fff" stroke-width="1.4"/><circle cy="-12" r="2.7" fill="#fff"/><text x="${p.x < x + w * .6 ? 9 : -9}" y="-9.5" text-anchor="${p.x < x + w * .6 ? 'start' : 'end'}" font-size="7.6" font-weight="700" stroke="#fffaf0" stroke-width="2.8" paint-order="stroke" fill="#3f2715">${t}</text></g>`;
  return `<svg class="rjMap" style="background:${SEA_MAPG[SEA.k] || '#a9cf8b'}" viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="แผนที่ทางไปส่ง"><image href="assets/maps/town${SEA.k ? '_' + SEA.k : ''}.webp?v=92${SEA.k ? 's' + SEA_V : ''}" x="${T.x}" y="${T.y}" width="${T.w}" height="${T.h}" preserveAspectRatio="none"/>
    <polyline points="${L.map(p => p.x + ',' + p.y).join(' ')}" fill="none" stroke="#fff" stroke-width="${u * 3.4}" stroke-linejoin="round" stroke-linecap="round"/><polyline class="go" points="${L.map(p => p.x + ',' + p.y).join(' ')}" fill="none" stroke="#f0702a" stroke-width="${u * 1.9}" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${u * 3.4} ${u * 3}" style="--d:${u * -6.4}"/>
    ${S ? pin(S, '#3c8a42', j.src === 'market' ? 'ตลาด' : 'ร้านอาหาร') : ''}${C ? pin(C, '#d2412f', 'ลูกค้า') : ''}<g transform="translate(${I.x} ${I.y}) scale(${u})"><circle r="5.4" fill="#2f86d8" opacity=".3"><animate attributeName="r" values="3;8;3" dur="1.8s" repeatCount="indefinite"/></circle><circle r="3.1" fill="#2f86d8" stroke="#fff" stroke-width="1.4"/></g></svg>`;
}
function rjMine(j, first) {
  const got = j.state === 'picked', go = got ? j.npc ? { fn: 'guidePt', x: j.dest.x, y: j.dest.y, area: j.area, label: `ส่งให้ ${j.cust}` } : { fn: 'guide', key: 'p' + j.custId } : { fn: 'guide', key: j.src === 'market' ? 'market' : 'restaurant' }, d = rjLen(rjTown(areaOf(me.x, me.y)?.id, me.x, me.y), got ? rjTo(j) : rjFrom(j));
  return `<div class="rjN${first ? ' on' : ''}">${first ? rjMap(j) : ''}<ol class="rjS">${['รับงาน', j.src === 'market' ? 'รับของที่ตลาด' : 'รับอาหาร', 'ส่งลูกค้า'].map((t, i) => { const at = got ? 2 : 1; return `<li class="${i < at ? 'ok' : i === at ? 'now' : ''}"><i></i>${t}</li>`; }).join('')}</ol>
    <div class="rjT">${rjPic(j)}<span><b>${esc(G.items[j.item].name)}</b><small>ส่งให้ <span data-raw>${esc(j.cust)}</span> · ${rjWhere(j)}</small></span><em>${money(j.pay || j.fee)}</em></div>
    ${B(`${got ? 'พาไปหาลูกค้า' : j.src === 'market' ? 'พาไปตลาด' : 'พาไปร้าน'}${d ? ` · ${rjM(d)}` : ''}`, go, 'good rjGo')}${got ? '' : B('คืนออเดอร์นี้', { t: 'order_drop', id: j.id }, 'rjX')}</div>`;
}
function riderJobs() {
  const all = me.jobs || [], mine = all.filter(j => j.mine).sort((a, b) => (b.state === 'picked') - (a.state === 'picked')), lic0 = !!lic('driving'), full = mine.length >= 3, e = Math.ceil(5 * (G.energyMul || 1));
  const open = all.filter(j => !j.mine && j.state === 'open').map(j => ({ ...j, d: rjLen(rjFrom(j), rjTo(j)) })).sort((a, b) => (b.pay || 0) - (a.pay || 0)), nearest = open.length > 1 ? open.filter(j => j.d).sort((a, b) => a.d - b.d)[0]?.id : 0;
  const card = (j, i) => `<div class="rjO">${rjPic(j)}<span class="rjI"><b>${esc(G.items[j.item].name)}</b><small>${j.src === 'market' ? 'ตลาด' : 'ร้านอาหาร'} → <span data-raw>${esc(j.cust)}</span></small><small>${rjWhere(j)}${j.d ? ` · ${rjM(j.d)}` : ''}</small></span><em>${money(j.pay || j.fee)}${j.tip ? '<small>รวมทิป</small>' : ''}</em>
    ${open.length > 1 && !i ? '<u>เงินดีสุด</u>' : j.id === nearest ? '<u class="n">ใกล้สุด</u>' : ''}${lic0 ? B(full ? 'ถือครบ 3 งานแล้ว' : `รับงานนี้ <small>⚡${e}</small>`, { t: 'order_take', id: j.id }, 'good', full) : ''}</div>`;
  return `<div class="rj"><div class="rjH">${pplFace('me', me.name)}<span><b>${mine.length ? `กำลังส่ง ${mine.length} งาน` : lic0 ? 'พร้อมรับงาน' : 'อีกนิดเดียวก็เริ่มได้'}</b><small>ถือได้ 3 งานพร้อมกัน</small></span><i class="rjB">${[0, 1, 2].map(i => `<s${i < mine.length ? ' class="on"' : ''}></s>`).join('')}</i></div>
    ${lic0 ? '' : `<div class="rjL"><b>สอบใบขับขี่ก่อน</b><small>ตอบ 3 ข้อที่โชว์รูมรถ ${money(G.licenses.driving.price)} ใช้ได้ตลอดไป</small>${B('พาไปสอบ', { fn: 'guide', key: 'dealer' }, 'good')}</div>`}
    ${eerRiderCard()}${mine.map((j, i) => rjMine(j, !i)).join('')}
    ${open.length ? `<h4>งานที่รออยู่ ${open.length}</h4>${open.map(card).join('')}` : `<div class="rjW"><i></i><b>${mine.length ? 'ยังไม่มีงานใหม่' : 'กำลังหางานให้…'}</b><small>มีออเดอร์เมื่อไหร่จะเด้งบอกทันที</small></div>`}</div>`;
}
