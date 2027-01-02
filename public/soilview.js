'use strict';
/* 🌱 your garden bed (28 Dec, user-set: make it pretty; was a long list in panelhome.js). Three tabs:
   the bed as it really looks (your soil, your plants; tap a cell = that cell's card), the seeds as cards, the hoe and the can with their next step.
   Rules: soilFarm / gardHire in server/town_rooms.js, FARM in server/farm.js. Look = public/css/soilview.css
   (part of game.js: the server puts this file back at its `//#part soilview.js` line) */
const SLV_SEA = ['🌷 ใบไม้ผลิ', '☀️ ร้อน', '🍂 ใบไม้ร่วง', '❄️ หนาว'], SLV_W = 7, SLV_H = 4;
const slvNow = () => Date.now() + clockOff, slvNpc = id => wd?.mk?.[id]?.npc || Math.round(G.items[id].base * .5);
const slvHave = id => (me.inv?.['sd_' + id] || 0) + (me.fseed?.[id] || 0);   // seed packets in the bag + the free ones
const slvMin = c => Math.round(c.grow / 6) / 10;
const slvGo = set => ({ fn: 'qtab', set });
// a plant from the garden sheet (5 pictures a row): 0 sown … 3 nearly there, 4 ripe
function slvPlant(id, st) {
  const a = CROP_ART[id]; if (!a) return `<i class="ybP em">${G.items[id].icon}</i>`;
  const c = st === 4 ? 20 + a[1] : st * 5 + a[0];
  return `<i class="ybP" style="background-position:${c % 5 * 25}% ${Math.floor(c / 5) / 11 * 100}%"></i>`;
}
function slvGrow(pl) {   // [stage 0–4, how far 0–1]
  const left = pl[1] - slvNow(), all = pl[6] ? Math.max(1, pl[1] - pl[6]) : G.crops[pl[0]].grow * 1000 * (pl[2] === 0 ? 2 : 1), p = clamp(1 - left / all, 0, 1);
  return left <= 0 ? [4, 1] : [Math.min(3, Math.floor(p * 4)), p];
}
// the part of the bed around one cell, drawn with the same soil and plants as the garden
function slvMap(h, bed, k) {
  const cr = h[10] || {}, at = new Map(bed.map(o => { const p = furnPos(h, o); return [`${Math.floor(p[1])},${Math.round(p[2]) - 1}`, o]; }));
  const xy = [...at].find(q => q[1] === k)[0].split(',').map(Number), xs = [...at.keys()].map(s => +s.split(',')[0]), ys = [...at.keys()].map(s => +s.split(',')[1]);
  const span = (v, a, b, n) => { const w = b - a + 1; return w <= n ? [a, w] : [clamp(v - (n >> 1), a, b - n + 1), n]; };
  const [x0, w] = span(xy[0], Math.min(...xs), Math.max(...xs), SLV_W), [y0, r] = span(xy[1], Math.min(...ys), Math.max(...ys), SLV_H), now = slvNow(); let html = '';
  for (let y = y0; y < y0 + r; y++) for (let x = x0; x < x0 + w; x++) {
    const o = at.get(`${x},${y}`); if (!o) { html += '<span></span>'; continue; }
    const pl = cr[o], ripe = pl && pl[1] <= now, dry = pl && !ripe && pl[2] === 0, i = +soilSprite(at, x, y).slice(6);
    html += `<button class="${o === k ? 'on' : ''}${ripe ? ' ok' : ''}" data-m="${svJ(slvGo({ cell: o }))}" aria-label="${pl ? esc(G.items[pl[0]].name) : 'ช่องว่าง'}" style="background-position:${i / 15 * 100}% ${pl && !dry && !ripe ? 100 : 0}%">${pl ? slvPlant(pl[0], slvGrow(pl)[0]) : ''}${dry ? '<u></u>' : ''}</button>`;
  }
  return `<div class="ybM" style="--n:${w}">${html}</div>`;
}
// 🌾 one cell: what grows here, how long, the three stars it can earn, what you can do to it
function slvCell(h, k) {
  const pl = (h[10] || {})[k];
  if (!pl) return `<div class="ybC no"><span class="ybV"><img src="assets/farmtool/seeds.webp" alt=""></span><div><b>ช่องนี้ว่าง</b><small>ถือเมล็ด หันหาช่องว่าง แล้วกดปุ่มใหญ่</small></div><div class="fkBt">${B('เลือกเมล็ด', slvGo({ soil: 'seed' }), 'primary')}</div></div>`;
  const it = G.items[pl[0]], [st, p] = slvGrow(pl), ripe = st === 4, box = furnPos(h, 'yship')?.[0] === 9, n = Number(pl[2] === 1) + Number(!!pl[3]) + Number(!!pl[4]);
  const star = (on, t, no) => `<span class="${on ? 'on' : ''}"><i>⭐</i>${on ? t : no}</span>`;
  return `<div class="ybC"><span class="ybV">${slvPlant(pl[0], st)}</span><div><b>${esc(it.name)}</b>${ripe ? '<small class="ok">สุกแล้ว เก็บได้เลย</small>' : `<small><span class="cd" data-t="${pl[1]}"></span></small><span class="fkBar"><s style="width:${Math.round(p * 100)}%"></s></span>`}</div>
    <div class="ybS">${star(pl[2] === 1, 'ชุ่มน้ำ', 'ยังไม่รดน้ำ')}${star(pl[4], 'ใส่ปุ๋ยแล้ว', 'ไม่ได้ใส่ปุ๋ย')}${star(pl[3], 'ตรงฤดู', 'นอกฤดู')}</div>
    <p>${box ? `ส่งขายช่องนี้ได้ราคา ×${[1, 1.5, 2, 3][n]}` : `วางกล่องส่งขายในสวน แล้วขายช่องนี้ได้ราคา ×${[1, 1.5, 2, 3][n]}`}${pl[5] ? ' · ผักยักษ์ เก็บได้เพิ่ม 2 ชิ้น' : ''}</p>
    ${ripe || !pl[4] ? `<div class="fkBt">${ripe ? B('เก็บใส่กระเป๋า', { t: 'yfarm', op: 'harvest', k }, 'primary') + (box ? B('ส่งขายตามดาว', { t: 'yfarm', op: 'ship', k }) : '') : B('ใส่ปุ๋ย 5 LC เร็วขึ้น 15%', { t: 'yfarm', op: 'fertilize', k }, '', me.money < 5)}</div>` : ''}</div>`;
}
// 🧟 the hired gardener, a zombie (GARD in server/farm.js; he himself = gardzombie.js)
function slvHand() {
  const g = G.gard, left = (me.gdn || 0) - slvNow(), on = left > 0, full = left > (g.max - 1) * 864e5;
  return `<div class="ybH${on ? ' on' : ''}">${gzFace()}<div><b>${on ? `พี่เปื่อยดูแลอยู่ อีก ${gzLeft(left)}` : 'จ้างพี่เปื่อย ซอมบี้คนสวน'}</b><small>${on ? 'เดินรดน้ำอยู่ในสวน แตะตัวเพื่อคุย' : 'มาเดินดูแลในสวน ไม่กัดคน'} หว่านแล้วรดน้ำให้ทันที โตไวขึ้นอีก 15%</small></div>${full ? '' : `<div class="fkBt">${B(on ? `ต่อ 1 วัน ${money(g.price)}` : `จ้าง 1 วัน ${money(g.price)}`, { t: 'yfarm', op: 'gard' }, on ? '' : 'primary', me.money < g.price)}</div>`}</div>`;
}
// 🧺 ป้าสอย, the hired picker (PICKER in server/farm.js; she herself = picker.js)
function slvPick() {
  const g = G.picker, k = me.pk || {}, left = (k.t || 0) - slvNow(), on = left > 0, full = left > (g.max - 1) * 864e5, box = furnPos(wd.houses[me.house], 'yship')?.[0] === 9;
  return `<div class="ybH${on ? ' on' : ''}"><img src="${pkFace()}" alt=""><div><b>${on ? `ป้าสอยช่วยเก็บอยู่ อีก ${gzLeft(left)}` : 'จ้างป้าสอย มือเก็บผัก'}</b><small>${on ? pkSum(k) : 'เก็บผักที่โตแล้วใส่กระเป๋าให้ แม้ตอนคุณไม่อยู่ งานที่ป้าทำไม่ได้ EXP และไม่นับภารกิจ'}</small></div>${full ? '' : `<div class="fkBt">${B(on ? `ต่อ 1 วัน ${money(g.price)}` : `จ้าง 1 วัน ${money(g.price)}`, { t: 'yfarm', op: 'pick' }, on ? '' : 'primary', me.money < g.price)}</div>`}</div>
    ${on && (box || k.s) ? fkSw('ให้ป้าส่งลงกล่องขาย', 'ได้เงินตามดาวแทนการใส่กระเป๋า', !!k.s, { t: 'yfarm', op: 'pickto' }) : ''}`;
}
function slvBed(h, k, bed) {
  const cr = h[10] || {}, now = slvNow(), at = panel.cell && bed.includes(panel.cell) ? panel.cell : k, full = bed.filter(o => cr[o]), ripe = full.filter(o => cr[o][1] <= now).length, dry = full.filter(o => cr[o][2] === 0 && cr[o][1] > now).length;
  const bag = Object.entries(me.inv || {}).filter(([id, q]) => q > 0 && G.crops[id]), n = bag.reduce((t, x) => t + x[1], 0), can = me.inv?.wcan > 0;
  return `<div class="ybW"><div class="ybT">${slvMap(h, bed, at)}<div class="ybN"><span><b>${bed.length - full.length}</b>ว่าง</span><span><b>${full.length - ripe}</b>กำลังโต</span><span class="${ripe ? 'ok' : ''}"><b>${ripe}</b>เก็บได้</span></div></div>
    ${slvCell(h, at)}</div>
    ${dry ? fkRow('<img class="ybI" src="assets/bld/ic_wcan.webp" alt="">', `ยังไม่ได้รดน้ำ ${dry} ช่อง`, can ? 'แตะเพื่อถือบัว รดแล้วโตเร็วขึ้นเท่าตัว' : 'ไปซื้อบัวรดน้ำที่ร้านต้นไม้', can ? { fn: 'holdTool', item: 'wcan' } : { fn: 'guide', key: 'plantshop' }, 'hot') : ''}
    ${slvHand()}${slvPick()}
    ${n ? fkRow(itemIco(bag.sort((x, y) => y[1] - x[1])[0][0], 34, 34), `ผักในกระเป๋า ${n} ชิ้น`, `ไปขายที่ตลาดกลาง ได้ราว ${money(bag.reduce((t, [id, q]) => t + slvNpc(id) * q, 0))}`, { fn: 'guide', key: 'market' }) : ''}
    ${fkSw('ป้ายเวลาเหนือผัก', 'โชว์เวลาที่เหลือในสวน', FARM_TAGS, { fn: 'farmTags' })}
    <p class="fkTip">สปริงเกลอร์กลางแปลงและฝนช่วยรดน้ำให้ ผักที่ไม่ได้รดโตช้าลงครึ่งหนึ่ง</p>`;
}
// 🌰 the seeds you have as cards (tap = in your hand), then what the plant shop sells, this season first
function slvSeeds(need) {
  const now = me.gardenSeason, L = Object.entries(G.crops), mine = L.filter(([id]) => slvHave(id) >= need).sort((x, y) => slvNpc(y[0]) - slvNpc(x[0])), rest = L.filter(([id]) => slvHave(id) < need).sort((x, y) => (y[1].season === now) - (x[1].season === now) || slvNpc(y[0]) - slvNpc(x[0]));
  const card = ([id, c], own) => { const held = heldTool === 'sd_' + id, s = c.season === now;
    return `<${own ? `button data-m="${svJ({ fn: 'holdSeed', crop: id })}"` : 'div'} class="ybK${held ? ' on' : ''}${own ? '' : ' no'}">${s ? '<em>ตรงฤดู</em>' : ''}<span class="ybV">${slvPlant(id, 4)}</span><b>${esc(G.items[id].name)}</b><small>โต ${slvMin(c)} นาที</small><small>ขายได้ ${money(slvNpc(id))}</small>${own ? `<u>${held ? 'ถืออยู่' : `มี ${slvHave(id)} เมล็ด`}</u>` : ''}</${own ? 'button' : 'div'}>`; };
  return `<div class="ybF"><b>ฤดูปลูกตอนนี้ ${SLV_SEA[now]}</b><small>ปลูกผักตรงฤดูได้ดาวเพิ่ม และเก็บได้เพิ่ม 1 ชิ้น</small></div>
    ${mine.length ? `<div class="fkHd"><span><b>เมล็ดที่มี</b><small>แตะเพื่อถือไปหว่าน${need > 1 ? ` ใช้ ${need} เมล็ดต่อแปลง` : ''}</small></span></div><div class="ybG">${mine.map(x => card(x, 1)).join('')}</div>` : ''}
    <div class="fkHd"><span><b>${mine.length ? 'เมล็ดอื่นในร้าน' : 'ยังไม่มีเมล็ด'}</b><small>ซื้อได้ที่ร้านต้นไม้ในเมือง</small></span></div><div class="fkBt ybB">${B('ไปร้านต้นไม้', { fn: 'guide', key: 'plantshop' }, mine.length ? '' : 'primary')}</div><div class="ybG">${rest.map(x => card(x, 0)).join('')}</div>`;
}
// 🛠️ the hoe and the can: three steps in a row, and what the next one asks for
function slvTools() {
  const one = (id, base, what) => {
    const it = G.items[id], own = me.inv?.[id] > 0, lv = me.farmKit?.[id] || 0, L = it.farmLevels, nx = L[lv], q = nx && (me.gup || []).find(u => u && u.t === id), eff = s => s ? s.energy ?? s.reduction : base;
    const step = (src, i) => `<i class="${i <= lv && own ? 'ok' : ''}${i === lv && own ? ' on' : ''}"><img src="assets/${src}.webp" alt=""></i>`;
    const need = nx ? [[me.money >= nx.price, '<img src="assets/hud/coin.webp?v=d3" alt="">', nx.price.toLocaleString('en-US')], ...Object.entries(nx.need).map(([k, n]) => [(me.inv?.[k] || 0) >= n, itemIco(k, 20, 20), `${esc(G.items[k].name)} ${me.inv?.[k] || 0}/${n}`])] : [];
    return `<div class="ybU"><div class="ybL">${[`bld/ic_${id}`, ...L.map(s => 'farmtool/' + s.art)].map(step).join('<s></s>')}</div><b>${esc(own ? L[lv - 1]?.name || it.name : it.name)}</b>
      <p>${!own ? 'ยังไม่มี ซื้อได้ที่ร้านต้นไม้' : what(eff(L[lv - 1]))}${own && nx ? ` <u>ขั้นต่อไป ${esc(nx.name)} · ${what(eff(nx))}</u>` : ''}</p>
      ${own && nx ? q ? `<p>กำลังอัปเกรด <span class="cd" data-t="${q.done}"></span></p>` : `<div class="cvN">${need.map(([ok, ic, t]) => `<i class="${ok ? 'ok' : ''}">${ic}${t}</i>`).join('')}<i class="ok">รอ ${nx.hours} ชม.</i></div>${mkLack(Object.entries(nx.need))}` : own ? '<p>ขั้นสูงสุดแล้ว</p>' : ''}</div>`; };
  const own = me.inv?.hoe > 0 && me.inv?.wcan > 0;
  return `<div class="ybX">${one('hoe', 5, v => `ใช้แรง ${v} ต่อช่อง`)}${one('wcan', 0, v => v ? `ลดเวลาที่เหลือ ${v}%` : 'โตเร็วขึ้นเท่าตัว')}</div><div class="fkBt ybB">${own ? '' : B('ไปร้านต้นไม้', { fn: 'guide', key: 'plantshop' }, 'primary')}${me.inv?.hoe || me.inv?.wcan ? B('ไปร้านอุปกรณ์ ส่งอัปเกรด', { fn: 'guide', key: 'toolshop' }, own ? 'primary' : '') : ''}</div>`;
}
function panYfield(st) {
  const k = st.slice(3), h = wd?.houses?.[me.house];
  if (near?.house !== me.house || !h) return '<h2>🌱 แปลงผัก</h2><div class="sub">แปลงผักของเจ้าของบ้าน</div>';
  const tile = !!G.shop.furniture[fbase(k)]?.tile, pl = (h[10] || {})[k], tab = panel.soil || 'bed', bed = tile ? soilBedOf(h, k) : [k];
  const tabs = fkTabBar([['bed', '', `แปลง<em>${tile ? ` ${bed.length} ช่อง` : ''}</em>`, slvGo({ soil: 'bed' })], ['seed', '', 'เมล็ด', slvGo({ soil: 'seed' })], ['tool', '', 'เครื่องมือ', slvGo({ soil: 'tool' })]], tab);
  const old = () => pl ? `<div class="ybC"><span class="ybV">${slvPlant(pl[0], slvGrow(pl)[0])}</span><div><b>${esc(G.items[pl[0]].name)}</b><small><span class="cd" data-t="${pl[1]}"></span></small></div>${slvGrow(pl)[0] === 4 ? `<div class="fkBt">${B('เก็บใส่กระเป๋า', { t: 'yfarm', op: 'harvest', k }, 'primary')}</div>` : '<p>พอโตเต็มที่ แตะที่ผักในสวนเพื่อเก็บได้เลย</p>'}</div>` : slvCell(h, k);   // the old big field: one plant, three seeds
  return `<h2>แปลงดิน</h2><div class="fk slv">${tabs}${tab === 'seed' ? slvSeeds(tile ? 1 : 3) : tab === 'tool' ? slvTools() : tile ? slvBed(h, k, bed) : old()}</div>`;
}
