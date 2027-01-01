'use strict';
/* 🏴 the gang window (24 Dec, user ask: pretty and fun to use): the gang's pennant with its people under it, what the week still owes them, the vault, who holds which district, the base, the members, the ranking.
   (part of game.js: the server puts this file back at its `//#part gangview.js` line, inside game.js's wrapper) The base's house + lot = gHqBox in bigsign.js. Look = public/css/gangview.css */
const GG_ROLE = { boss: 'หัวหน้า', vice: 'รองหัวหน้า', mem: 'สมาชิก' };
const ggFlag = (icon, color, c = '') => `<span class="ggF ${c}" style="--g:${esc(color)}"><i>${esc(icon)}</i></span>`;   // a pennant in the gang's colour
const ggFace = l => window.__gangs?.fc?.[l];   // members' faces come with the gang list, never with the state sent every few seconds
const ggNum = n => Number(n || 0).toLocaleString('en-US');
const ggList = L => L.map(r => `<button class="ggR" data-m="${svJ({ fn: 'fkPop', k: 'ggOther', id: r.id })}"><s>${r.rank}</s>${ggFlag(r.icon, r.color)}<span><b data-raw>${esc(r.name)}</b><small>${r.n}/${r.cap} คน</small></span><em>${ggNum(r.wpts)}<small>แต้ม</small></em></button>`).join('');
const ggPod = L => L.length < 3 ? ggList(L) : `<div class="ggPod">${[1, 0, 2].map(i => { const r = L[i]; return `<button class="p${i + 1}" data-m="${svJ({ fn: 'fkPop', k: 'ggOther', id: r.id })}">${ggFlag(r.icon, r.color, i ? '' : 'big')}<b data-raw>${esc(r.name)}</b><small>${ggNum(r.wpts)} แต้ม</small><s>${i + 1}</s></button>`; }).join('')}</div>${ggList(L.slice(3))}`;
function gangPanel(p) {
  const g = me.gang, GL = window.__gangs || { list: [], icons: ['🐉'], colors: ['#e0584a'], create: 20000 };
  if (!window.__gangs && !gangPanel.asked) { gangPanel.asked = 1; send({ t: 'gang', op: 'list' }); }
  const T = g ? [['hq', 'แก๊ง'], ['dist', 'ย่าน'], ['deco', 'ฐาน'], ['mem', 'สมาชิก'], ['rank', 'อันดับ']] : [['list', 'หาแก๊ง'], ['new', 'ตั้งแก๊งใหม่']];
  let gt = p.gtab === 'req' ? 'mem' : p.gtab; if (!T.some(t => t[0] === gt)) gt = T[0][0];
  const body = { hq: ggHome, dist: ggDist, deco: ggDeco, mem: ggMem, rank: () => `<p class="fkTip">แต้มเริ่มนับใหม่ทุกวันจันทร์ แก๊งที่ 1 ได้ขึ้นป้ายใหญ่กลางเมืองทั้งสัปดาห์</p>${ggPod(GL.list)}`, list: ggFind, new: ggNew }[gt](g || GL, p, GL);
  return `<h2>แก๊ง</h2><div class="fk gg"${g ? ` style="--g:${esc(g.color)}"` : ''}>${fkTabBar(T.map(([k, n]) => [k, '', n, { fn: 'gangTab', tab: k }, k === 'mem' && g?.req.length || k === 'hq' && g?.wmsn?.tiers.some(t => t.done && !t.claimed && g.mine >= g.wmsn.min)]), gt)}${body}</div>`;
}
// ------------------------------------------------------------------ no gang yet
function ggFind(GL) {
  const L = GL.list;
  return `${owStrip('s:thug', `<img src="${tcSrc('suea', 'h')}" alt="" draggable="false"><p><b>เสี่ยเสือ</b>อยากมีพวกไหม หาแก๊งอยู่ หรือตั้งเองก็ได้</p>`)}<div class="ggH0"><b>ยังไม่ได้อยู่แก๊งไหน</b><small>เข้าแก๊งแล้วทำภารกิจด้วยกัน ยึดย่าน และมีบ้านแก๊งไว้พัก</small></div>${L.length ? `<div class="fkHd"><b>แก๊งในเมือง</b><small>แตะดูรายละเอียด</small></div>${ggList(L)}` : `<p class="fkNo">ยังไม่มีแก๊งในเมือง</p><div class="fkBt ggB">${B('ตั้งแก๊งแรกของเมือง', { fn: 'gangTab', tab: 'new' }, 'primary')}</div>`}`;
}
function ggNew(GL, p) {
  const ic = p.gic || GL.icons[0], co = p.gco || GL.colors[0], short = GL.create - me.money;
  return `<div class="ggH" style="--g:${esc(co)}">${pplPic({ c: 'ggP', bg: 5, h: .74, L: [{ f: pplMe() }] })}${ggFlag(ic, co, 'hang')}</div>
    <div class="ggN"><input id="gName" maxlength="14" placeholder="ชื่อแก๊ง 2–14 ตัว" value="${esc(p.gnm || '')}" aria-label="ชื่อแก๊ง"></div>
    <div class="fkHd"><b>ตรา</b></div><div class="ggIc">${GL.icons.map(i => B(i, { fn: 'gset', set: { gic: i } }, i === ic ? 'on' : '')).join('')}</div>
    <div class="fkHd"><b>สี</b></div><div class="ggIc co">${GL.colors.map((c, i) => `<button class="${c === co ? 'on' : ''}" aria-label="สีที่ ${i + 1}" data-m="${svJ({ fn: 'gset', set: { gco: c } })}"><i style="background:${c}"></i></button>`).join('')}</div>
    <div class="fkBt ggB">${B(`ตั้งแก๊ง ${money(GL.create)}`, { fn: 'gang', op: 'create' }, 'primary', short > 0)}</div><p class="fkTip ggC">${short > 0 ? `เงินสดยังขาดอีก ${money(short)}` : 'เริ่มรับสมาชิกได้ 10 คน อัปเกรดบ้านแล้วรับได้มากขึ้น'}</p>`;
}
// ------------------------------------------------------------------ the gang's own page
function ggHome(g) {
  const wm = g.wmsn, pc = Math.round(g.inc * 100), N = g.next, top = wm?.tiers.at(-1).goal || 1, P = g.party, pl = P ? Math.ceil((P.until - Date.now() - clockOff) / 60000) : 0;
  const L = g.mem.filter(m => m.l !== g.my).sort((a, b) => b.on - a.on || b.p - a.p).slice(0, 4).map(m => ({ f: ggFace(m.l), n: m.n })).filter(x => x.f); L.splice(Math.floor(L.length / 2), 0, { f: pplMe(), n: P0name() });
  const can = wm?.tiers.find(t => t.done && !t.claimed), next = wm?.tiers.find(t => !t.done);
  return `<div class="ggH">${pplPic({ c: 'ggP', bg: 5, h: .66, L })}${ggFlag(g.icon, g.color, 'hang')}</div>
    <div class="ggT"><b data-raw>${esc(g.name)}</b><small>${g.ln} · สมาชิก ${g.mem.length}/${g.cap} คน · อันดับ ${g.rank} สัปดาห์นี้</small></div>
    ${g.dis ? `<div class="ggWarn"><b>แก๊งจะถูกยุบใน ${Math.max(1, Math.ceil((g.dis - Date.now() - clockOff) / 36e5))} ชม.</b>${g.role === 'boss' ? B('ยกเลิก', { fn: 'gang', op: 'disundo' }) : ''}</div>` : ''}
    ${g.note ? `<p class="ggNote">${esc(g.note)}</p>` : ''}
    ${wm ? `<section class="ggW"><h3>ภารกิจสัปดาห์นี้<span>${ggNum(g.wpts)} แต้ม</span></h3><div class="ggTk"><u><s style="width:${Math.min(100, ggAt(g.wpts, wm.tiers))}%"></s></u>${wm.tiers.map((t, i) => `<i class="t${i + 1} ${t.claimed ? 'got' : t.done ? 'ok' : ''}" style="left:${(i + 1) / wm.tiers.length * 100}%"><img src="assets/hud/gift.webp?v=d3" alt=""><small>${ggNum(t.goal)}</small></i>`).join('')}</div>
      ${can ? `<p>${can.name} สำเร็จแล้ว คุณได้ ${fkCoin(can.money)} ${fkGem(can.gems)}</p>${g.mine < wm.min ? `<p class="fkTip">ทำแต้มเองอีก ${wm.min - g.mine} แต้มก่อน ถึงจะรับได้</p>` : ''}<div class="fkBt">${B('รับรางวัล', { t: 'gang', op: 'wclaim', i: can.i }, 'primary', g.mine < wm.min)}</div>` : next ? `<p>อีก ${ggNum(next.goal - g.wpts)} แต้มถึง${next.name} <span>ทุกคนได้ ${fkCoin(next.money)} ${fkGem(next.gems)}</span></p>` : '<p>ครบทุกขั้นแล้วสัปดาห์นี้ เก่งมาก!</p>'}
      <div class="ggDay ${g.msn.done ? 'ok' : ''}"><b>วันนี้</b><span class="fkBar"><s style="width:${Math.min(100, g.msn.prog / g.msn.goal * 100)}%"></s><b>${ggNum(Math.min(g.msn.prog, g.msn.goal))}/${ggNum(g.msn.goal)}</b></span><em>${g.msn.done ? 'สำเร็จ' : fkCoin(g.msn.pay)}</em></div></section>` : ''}
    <button class="ggV" data-m="${svJ({ fn: 'fkPop', k: 'ggGive' })}"><canvas data-spr="gi17" width="96" height="80"></canvas><span><small>คลังแก๊ง</small><b>${ggNum(g.bank)} LC</b></span><em>ฝากเงิน</em></button>
    ${pl > 0 ? `<div class="ggPt on"><b>ปาร์ตี้หมูกระทะ! เหลือ ${pl} นาที</b><small>แขก ${P.n} คน · ${P.pay ? `คุณได้ค่าจ้าง +${Math.round(P.pay * 100)}%` : 'เข้าฐานแก๊งตอนนี้ ได้ค่าจ้างเพิ่ม'}</small></div>` : P?.pay ? `<div class="ggPt on"><b>โบนัสปาร์ตี้: ค่าจ้าง +${Math.round(P.pay * 100)}%</b></div>` : ''}
    <div class="fkBt ggB">${B(g.restLeft ? `พักได้อีกใน ${Math.ceil(g.restLeft / 60)} นาที` : `พักที่บ้านแก๊ง ⚡+${g.rest}`, { fn: 'gang', op: 'rest' }, 'primary', !!g.restLeft)}${P && pl <= 0 && !P.pay && g.role !== 'mem' ? B('จัดปาร์ตี้', { fn: 'fkPop', k: 'ggParty' }) : ''}</div>
    <div class="fkHd"><b>บ้านแก๊ง</b><small>${g.ln} เลเวล ${g.lvl}</small></div>
    <div class="ggUp"><ul>${pc ? `<li>รายได้ทุกคน <b>+${pc}%</b></li>` : ''}<li>พลังงานสูงสุด <b>+${3 * g.lvl}</b> เลือด <b>+${2 * g.lvl}</b></li><li>พักได้ <b>+${g.rest}</b> ทุก 30 นาที</li><li>รับสมาชิก <b>${g.cap}</b> คน</li></ul>
      ${N ? `<h4>ขั้นต่อไป: ${N.n}</h4><p>${[N.inc ? `รายได้ +${Math.round(N.inc * 100)}%` : '', `พัก +${N.rest}`, `${N.cap} คน`].filter(Boolean).join(' · ')}</p>
      ${[['เงินคลัง', g.bank, N.cost], ['แต้มรวม', g.pts, N.pts]].map(([n, v, m]) => `<div class="ggNd ${v >= m ? 'ok' : ''}"><small>${n}</small><span class="fkBar"><s style="width:${Math.min(100, v / m * 100)}%"></s><b>${ggNum(v)} / ${ggNum(m)}</b></span></div>`).join('')}
      <div class="fkBt">${g.role === 'boss' ? B('อัปเกรดบ้าน', { fn: 'gang', op: 'upgrade' }, 'primary', g.bank < N.cost || g.pts < N.pts) : ''}</div>${g.role === 'boss' ? '' : '<p class="fkTip">หัวหน้าแก๊งเป็นคนกดอัปเกรด</p>'}` : '<h4>บ้านแก๊งสูงสุดแล้ว</h4>'}</div>
    ${fkRow('⚙️', 'จัดการแก๊ง', g.role === 'boss' ? 'เปลี่ยนชื่อ ออก หรือยุบแก๊ง' : 'ออกจากแก๊ง', { fn: 'fkPop', k: 'ggSet' })}`;
}
const P0name = () => P.get(myId)?.name || me.name || '';
const ggAt = (v, T) => { let a = 0; for (let i = 0; i < T.length; i++) { const lo = i ? T[i - 1].goal : 0; if (v < T[i].goal) return a + (v - lo) / (T[i].goal - lo) * 100 / T.length; a += 100 / T.length; } return 100; };   // the three presents stand evenly, however far apart their goals are
FKPOP.ggGive = q => { const g = me.gang; if (!g) return ''; const a = q.amt || 1000;
  return `<h3 class="ggPh">ฝากเงินเข้าคลังแก๊ง</h3><p class="mdX">ใช้อัปเกรดบ้าน แต่งฐาน และจัดปาร์ตี้ด้วยกัน<br>ทุก 50 LC แก๊งได้ 1 แต้ม</p><div class="fkChips ggAm">${[500, 1000, 5000, 20000].map(n => B(ggNum(n), { fn: 'fkPopSet', set: { amt: n } }, n === a ? 'on' : '', me.money < n)).join('')}</div>
    <div class="ggN"><input id="gAmt" type="number" min="100" value="${a}" inputmode="numeric" aria-label="จำนวนเงิน"></div><div class="fkBt ggB">${B('ฝากเงิน', { fn: 'gang', op: 'donate' }, 'primary')}</div><p class="fkTip ggC">เงินสดของคุณ ${money(me.money)}</p>`; };
FKPOP.ggParty = () => { const P = me.gang?.party; return P ? `<h3 class="ggPh">ปาร์ตี้หมูกระทะ</h3><p class="mdX">จัดในฐานแก๊ง 30 นาที วันละครั้ง คนที่มาได้ค่าจ้าง +5% และเพิ่มอีกคนละ 1% สูงสุด 15% จนถึง 1 ชม. หลังงานเลิก</p>${P.why ? `<p class="mdX"><b>${esc(P.why)}</b></p>` : ''}<div class="fkBt ggB">${B(`จัดเลย ${money(P.cost)} จากคลัง`, { fn: 'gang', op: 'gdparty' }, 'primary', !!P.why)}</div>` : ''; };
FKPOP.ggSet = () => { const g = me.gang; if (!g) return ''; const boss = g.role === 'boss';
  return `<h3 class="ggPh">จัดการแก๊ง</h3>${boss ? `<div class="ggN"><input id="gRename" maxlength="14" placeholder="ชื่อแก๊งใหม่" aria-label="ชื่อแก๊งใหม่"></div><div class="fkBt ggB">${B('เปลี่ยนชื่อ 💎300', { fn: 'gang', op: 'rename' }, 'primary', !me.admin && (me.gems || 0) < 300)}</div>` : ''}
    <div class="fkBt ggB">${B('ออกจากแก๊ง', { fn: 'gang', op: 'leave' })}${boss ? g.dis ? B('ยกเลิกยุบแก๊ง', { fn: 'gang', op: 'disundo' }) : B('ยุบแก๊ง', { fn: 'gang', op: 'disband' }, 'bad') : ''}</div>`; };
FKPOP.ggOther = q => { const r = window.__gangs?.list.find(x => x.id === q.id), g = me.gang; if (!r) return '';
  return `<div class="ggO" style="--g:${esc(r.color)}">${ggFlag(r.icon, r.color, 'big')}<b data-raw>${esc(r.name)}</b><small>อันดับ ${r.rank} · ${ggNum(r.wpts)} แต้มสัปดาห์นี้</small></div><div class="ggOs"><span><small>หัวหน้า</small><b data-raw>${esc(r.boss)}</b></span><span><small>สมาชิก</small><b>${r.n}/${r.cap} คน</b></span><span><small>บ้าน</small><b>${r.ln}</b></span><span><small>แต้มรวม</small><b>${ggNum(r.pts)}</b></span></div>
    ${g ? g.id === r.id ? '<p class="mdX">แก๊งของคุณเอง</p>' : '' : r.asked ? '<p class="mdX">ส่งคำขอแล้ว รอแก๊งตอบรับ</p>' : `<div class="fkBt ggB">${B(r.n >= r.cap ? 'แก๊งเต็มแล้ว' : 'ขอเข้าแก๊งนี้', { fn: 'gang', op: 'req', id: r.id }, 'primary', r.n >= r.cap)}</div>`}`; };
// ------------------------------------------------------------------ 🗺️ the eight districts
function ggDist(g) {
  const D = g.dist, soon = Date.now() + clockOff < D.start, mineN = D.list.filter(d => d.g?.name === g.name).length;
  return `<div class="ggD0"><b>${soon ? 'เริ่มนับแต้มคืนนี้ 22:00' : mineN ? `แก๊งเราถืออยู่ ${mineN} ย่าน` : 'แก๊งเรายังไม่มีย่าน'}</b><small>วันนี้คุณเก็บแต้มให้แก๊งได้อีก <b>${D.left}</b> จาก ${D.cap}</small><span class="fkBar"><s style="width:${(D.cap - D.left) / D.cap * 100}%"></s></span>${B('ยึดย่านยังไง', { fn: 'fkPop', k: 'ggHow' }, 'flat')}</div>
    ${D.list.map((d, i) => { const e = DIST.find(x => x.n === d.n)?.id, m = EMB.indexOf(e), mx = Math.max(D.min, ...d.top.map(x => x.p), d.mine), us = d.top.some(x => x.name === g.name), L = us || !d.mine ? d.top : [...d.top.slice(0, 2), { icon: g.icon, name: g.name, color: g.color, p: d.mine }];
      return `<section class="ggD ${d.g?.name === g.name ? 'us' : ''}" style="--h:${esc(d.g?.color || '#cbb489')}"><i class="ggE" style="background-image:url(assets/emblems.webp?v=${EMB_V});background-position-x:${Math.max(0, m) / (EMB.length - 1) * 100}%"></i><div><b>ย่าน${esc(d.n)}</b><small>${d.g ? `<i>${esc(d.g.icon)}</i> <span data-raw>${esc(d.g.name)}</span> เป็นเจ้าถิ่น` : 'ยังไม่มีเจ้าถิ่น'}</small>${L.map(x => `<span class="ggL"><s style="width:${Math.max(3, x.p / mx * 100)}%;background:${esc(x.color || '#b99763')}"></s><b data-raw>${esc(x.name)}</b><em>${ggNum(x.p)}</em></span>`).join('') || '<small>ยังไม่มีแก๊งไหนเก็บแต้มที่นี่ เข้าไปก่อนได้เปรียบ</small>'}</div></section>`; }).join('')}`;
}
FKPOP.ggHow = () => { const D = me.gang?.dist; return D ? `<h3 class="ggPh">ยึดย่านยังไง</h3><ol class="ggHow"><li>ทำงาน หาเงิน หรือเดินเล่นในย่าน แก๊งได้แต้มที่ย่านนั้น (คนละไม่เกิน ${D.cap} แต้มต่อวัน)</li><li>ทุกคืน 22:00 แก๊งที่แต้มมากสุดและถึง ${D.min} แต้ม ได้เป็นเจ้าถิ่น ถือได้ไม่เกิน 2 ย่าน</li><li>เจ้าถิ่นทำงานในย่านตัวเองได้เงินเพิ่ม 5% และตั้งฐานแก๊งได้</li><li>หลังตัดสิน แต้มทุกแก๊งลดลงครึ่งหนึ่ง คืนต่อไปแข่งกันใหม่</li></ol>` : ''; };
// ------------------------------------------------------------------ 🛋️ the base: its house, then what stands in it (all paid by the vault)
function ggDeco(g, p) {
  const C = window.__gdc; if (!C) send({ t: 'gang', op: 'gdcat' });
  const sub = p.gdt || 'hq', out = sub === 'out', N = Object.fromEntries((C?.list || []).map(x => [x[0], x])), side = k => (k[1] === 'g') === out, mine = g.gd.filter(side), staff = g.role !== 'mem';
  const chips = `<div class="fkChips ggS">${[['hq', 'บ้าน'], ['in', 'ของในห้อง'], ['out', 'ของในสวน'], ['sty', 'พื้น · ผนัง']].map(([k, n]) => B(n, { fn: 'gset', set: { gdt: k } }, k === sub ? 'on' : '')).join('')}</div>`;
  if (sub === 'hq') return chips + gHqBox(g) + `<div class="ggLx"><b>ความหรูของฐาน ${g.lux || 0}/${g.luxMax || 30}</b><span class="fkBar"><s style="width:${(g.lux || 0) / (g.luxMax || 30) * 100}%"></s></span><small>ของแต่งที่วางไว้ทุก 10,000 LC ได้ 1 แต้ม ยิ่งหรู ตอนพักในฐานยิ่งได้พลังงานเพิ่ม (ตอนนี้ ⚡+${g.lux || 0})</small></div>`;
  if (sub === 'sty') return chips + ggStyle(g);
  return `${chips}<div class="ggBk"><span>คลังแก๊ง <b>${ggNum(g.bank)} LC</b></span>${staff && g.hq ? B('ลากจัดของในฐาน', { fn: 'decoPick' }) : ''}</div>
    ${mine.length ? `<div class="fkHd"><b>ของแก๊ง</b><small>${mine.length} ชิ้น แตะเพื่อย้ายหรือเก็บ</small></div><div class="fkG ggG">${mine.map(k => `<button class="fkC" data-m="${svJ({ fn: 'fkPop', k: 'ggOwn', id: k })}"><span class="ggSp"><canvas data-spr="${gdSpr(k)}" width="96" height="80"></canvas></span><b>${esc(N[k.split('#')[0]]?.[1] || gdName(k))}</b><small>${g.gp[k] ? 'วางอยู่' : 'อยู่ในคลัง'}</small></button>`).join('')}</div>` : ''}
    <div class="fkHd"><b>ร้านของแต่งแก๊ง</b><small>ซื้อด้วยเงินคลัง</small></div><div class="fkG ggG">${(C?.list || []).filter(x => side(x[0])).map(([k, n, pr]) => `<button class="fkC ${g.bank < pr ? 'dim' : ''}" data-m="${svJ({ fn: 'fkPop', k: 'ggBuy', id: k })}"><span class="ggSp"><canvas data-spr="${gdSpr(k)}" width="96" height="80"></canvas></span><b>${esc(n)}</b><small>${fkCoin(pr)}</small></button>`).join('') || '<p class="fkNo">กำลังโหลด</p>'}</div>`;
}
FKPOP.ggOwn = q => { const g = me.gang, k = q.id, at = g?.gp?.[k]; if (!g?.gd.includes(k)) return '';
  return `<div class="ggBig"><canvas data-spr="${gdSpr(k)}" width="192" height="160"></canvas></div><h3 class="ggPh">${esc(gdName(k))}</h3><p class="mdX">${at ? 'วางอยู่ในฐาน' : 'อยู่ในคลัง'}</p>${g.role === 'mem' ? '<p class="fkTip ggC">หัวหน้ากับรองหัวหน้าเป็นคนจัดของ</p>' : `<div class="fkBt ggB">${B(at ? 'ย้ายมาตรงที่ยืน' : 'วางตรงที่ยืน', { fn: 'gang', op: 'gdput', k }, 'primary', !g.hq)}</div><div class="fkBt ggB">${at ? B('กลับด้าน', { fn: 'gang', op: 'gdflip', k, keep: 1 }) + B('เก็บเข้าคลัง', { fn: 'gang', op: 'gdstore', k }) : ''}${g.role === 'boss' ? B('ขายคืนครึ่งราคา', { fn: 'gang', op: 'gdsell', k }, 'flat') : ''}</div><p class="fkTip ggC">${g.hq ? 'ต้องยืนอยู่ในฐานหรือสวนของแก๊งก่อน' : 'ตั้งฐานก่อนถึงจะวางของได้'}</p>`}`; };
FKPOP.ggBuy = q => { const g = me.gang, x = window.__gdc?.list?.find(x => x[0] === q.id); if (!g || !x) return ''; const short = x[2] - g.bank;
  return `<div class="ggBig"><canvas data-spr="${gdSpr(x[0])}" width="192" height="160"></canvas></div><h3 class="ggPh">${esc(x[1])}</h3><p class="mdX">${fkCoin(x[2])}</p><div class="fkBt ggB">${B('ซื้อเข้าฐาน', { fn: 'gang', op: 'gdbuy', k: x[0] }, 'primary', g.role !== 'boss' || short > 0)}</div><p class="fkTip ggC">${g.role !== 'boss' ? 'หัวหน้าแก๊งเป็นคนซื้อ' : short > 0 ? `เงินคลังยังขาดอีก ${money(short)}` : `เงินคลังตอนนี้ ${money(g.bank)}`}</p>`; };
// 🎨 floor / wallpaper: the house styles, bought once by the vault (server/gstyle.js: boss buys, boss/vice switch)
function ggStyle(g) {
  const sec = (fl, defs, mine, cur) => `<div class="fkG ggG">${Object.entries(defs).map(([id, d]) => { const has = !d.price || mine.includes(id), on = cur === id || !cur && !d.price, pr = d.price * (g.stMul || 2);
    return `<button class="fkC ${on ? 'on' : ''}" data-m="${svJ({ fn: 'gang', op: 'gdstyle', w: fl ? 'fl' : 'wl', id, keep: 1 })}" ${on || (has ? g.role === 'mem' : g.role !== 'boss' || g.bank < pr) ? 'disabled' : ''}><span class="ggSp">${styleThumb(fl, id)}</span><b>${esc(d.name)}</b><small>${on ? 'ใช้อยู่' : has ? 'แตะเพื่อใช้' : fkCoin(pr)}</small></button>`; }).join('')}</div>`;
  return `<div class="ggBk"><span>คลังแก๊ง <b>${ggNum(g.bank)} LC</b></span></div><div class="fkHd"><b>พื้น</b><small>ซื้อครั้งเดียวใช้ได้ตลอด</small></div>${sec(true, G.shop.hfloors, g.gfl || [], g.gst?.[0])}<div class="fkHd"><b>ผนัง</b></div>${sec(false, G.shop.hwalls, g.gwl || [], g.gst?.[1])}`;
}
// ------------------------------------------------------------------ 👥 the members (and who is knocking)
function ggMem(g) {
  const on = g.mem.filter(m => m.on).length;
  return `${g.req.length ? `<div class="fkHd"><b>ขอเข้าแก๊ง</b><small>${g.req.length} คน</small></div>${g.req.map(r => `<div class="ggM"><span class="ggFc">${pplFace(ggFace(r.l), r.n)}</span><span><b data-raw>${esc(r.n)}</b><small>รอคำตอบ</small></span><div class="fkBt">${B('รับ', { fn: 'gang', op: 'accept', l: r.l }, 'primary')}${B('ไม่รับ', { fn: 'gang', op: 'deny', l: r.l })}</div></div>`).join('')}` : ''}
    <div class="fkHd"><b>สมาชิก ${g.mem.length} คน</b><small>${on ? `ออนไลน์อยู่ ${on} คน` : ''}</small></div>
    ${g.mem.map(m => `<button class="ggM ${m.on ? 'on' : ''}" data-m="${svJ({ fn: 'fkPop', k: 'ggOne', l: m.l })}"><span class="ggFc">${pplFace(m.l === g.my ? pplMe() : ggFace(m.l), m.n)}</span><span><b data-raw>${esc(m.n)}</b><small>${m.r === 'mem' ? '' : `<u class="${m.r}">${GG_ROLE[m.r]}</u>`}${m.on ? 'ออนไลน์อยู่' : agoTxt(m.ago, m.agd)}</small></span><em>${ggNum(m.p)}<small>แต้ม</small></em></button>`).join('')}${eerGangGhost()}`;
}
FKPOP.ggOne = q => { const g = me.gang, m = g?.mem.find(x => x.l === q.l); if (!m) return ''; const mine = m.l === g.my, act = [];
  if (g.role === 'boss' && !mine) act.push(B(m.r === 'vice' ? 'ปลดจากรองหัวหน้า' : 'ตั้งเป็นรองหัวหน้า', { fn: 'gang', op: 'vice', l: m.l }), B('ส่งต่อตำแหน่งหัวหน้า', { fn: 'gang', op: 'boss', l: m.l }));
  if (g.role !== 'mem' && m.r !== 'boss' && !mine && !(m.r === 'vice' && g.role !== 'boss')) act.push(B('ให้ออกจากแก๊ง', { fn: 'gang', op: 'kick', l: m.l }, 'flat'));
  const f = mine ? pplMe() : ggFace(m.l);
  return `${f ? pplPic({ c: 'ggP one', bg: 5, h: .82, L: [{ f }] }) : ''}<h3 class="ggPh" data-raw>${esc(m.n)}</h3><p class="mdX">${GG_ROLE[m.r]} · ${m.on ? 'ออนไลน์อยู่' : agoTxt(m.ago, m.agd)}</p><div class="ggOs"><span><small>แต้มสัปดาห์นี้</small><b>${ggNum(m.p)}</b></span><span><small>ฝากเข้าคลังรวม</small><b>${ggNum(m.dn)} LC</b></span></div>${act.length ? `<div class="fkBt ggB">${act.join('')}</div>` : ''}`; };
