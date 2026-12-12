'use strict';
// 🗝️ treasure cave panel (the server decides everything; this draws the run and sends the choices)
// (part of game.js, split out 12 Dec: the server puts this file back at its `//#part cave.js` line, inside game.js's wrapper)
// 🗝️ treasure cave: everything is decided on the server; this only draws the run and sends the choices
let DGV = null, DGHIT = 0;
function dgHtml(st) { const h = dgHtml0(st); return h.includes('<h2>') ? h.replace(/<\/h2>/, '</h2><div class="keepEmo">') + '</div>' : h; }   // 🗝️ the cave keeps its emoji icons (doors, hp, attack…): blank without them (bug 12 Dec)
function dgHtml0(st) {
  const V = DGV; if (!V) { send({ t: 'act', st, a: 'view' }); return '<h2>🗝️ ถ้ำสมบัติ</h2><div class="sub">กำลังโหลด...</div>'; }
  const g = V.g, bar = (v, mx, c) => `<span class="dgbar"><span style="width:${Math.max(0, Math.min(100, v / mx * 100))}%;background:${c}"></span></span>`;
  const bag = b => `💰${money(b.money)}${b.coin ? ` · 🪙${b.coin}` : ''}${b.crystal ? ` · 💠${b.crystal}` : ''}${b.shard ? ` · 💎${b.shard}` : ''}`;
  let h = `<h2>🗝️ ถ้ำสมบัติ${g ? ` · ชั้น ${g.f}` : ''}</h2>`;
  if (!g) {
    const r = V.res;
    if (r) h += `<div class="jobbox dgres ${r.over}">${r.over === 'dead' ? `💫 คุณล้มลงที่ชั้น ${r.f} · หน่วยกู้ภัยเก็บเงินกลับมาได้ 30%` : `🏃 ออกจากถ้ำได้ปลอดภัย (ผ่าน ${r.f} ชั้น)`}<br><b>ได้รับ ${bag(r)}</b></div>`;
    h += `<div class="sub">เลือกประตูทีละชั้น · ทุก 5 ชั้นมีบอส · ออกจากถ้ำเมื่อไหร่ก็ได้พร้อมของทั้งหมด แต่ถ้าล้มจะเหลือเงินแค่ 30%</div>
      <div class="dgstat">🎟️ ค่าเข้า ${money(V.ticket)} · วันนี้เหลือ <b>${Math.max(0, V.left)}/${V.perDay}</b> รอบ${V.torch ? ` · 🔥${V.torch}` : ''} · 🪙 ${V.coin} · ลึกสุด ชั้น ${V.best}</div>
      ${V.pot || V.charm ? `<div class="sub">รอบหน้าพกไปด้วย: ${V.pot ? `🧪x${V.pot} ` : ''}${V.charm ? `🧿x${V.charm}` : ''}</div>` : ''}
      ${B(`🕯️ ลงถ้ำ ${money(V.ticket)}`, { t: 'act', st, a: 'enter' }, 'primary', V.left <= 0 && !V.torch)}
      <div class="secT" style="margin-top:8px">🪙 ร้านพ่อค้าเร่ในถ้ำ (ใช้เหรียญโบราณ)</div>
      <div class="list">${Object.entries(V.shop).map(([k, it]) => `<div class="item"><div class="em">${it.icon}</div><div class="nm"><b>${it.name}</b><small>${it.desc}</small></div>${B(`🪙${it.coin}`, { t: 'act', st, a: 'buy', k }, '', V.coin < it.coin)}</div>`).join('')}</div>
      <div class="secT" style="margin-top:8px">🏠 ของแต่งบ้านจากถ้ำ (🪙 เหรียญโบราณ)</div>
      <div class="list">${V.furn.map(f => `<div class="item"><div class="em"><canvas data-spr="${f.spr}" width="40" height="40"></canvas></div><div class="nm"><b>${esc(f.n)}</b><small>${f.has ? 'มีแล้ว' : 'มีได้ชิ้นเดียว'}</small></div>${B(f.has ? '✓' : `🪙${f.c}`, { t: 'act', st, a: 'furn', k: f.k }, 'primary', f.has || V.coin < f.c)}</div>`).join('')}</div>
      <div class="secT" style="margin-top:8px">🏆 ลงลึกสุดสัปดาห์นี้</div><div class="sub">สิ้นสัปดาห์ ที่ 1 ได้ฉายา 🗝️ นักล่าสมบัติ 7 วัน + 💎${V.prize[0]} · ที่ 2 💎${V.prize[1]} · ที่ 3 💎${V.prize[2]}</div>
      <div class="list">${V.top.length ? V.top.map((x, i) => `<div class="item"><div class="em">${['🥇', '🥈', '🥉'][i] || '🗝️'}</div><div class="nm"><b>${esc(x.n)}</b><small>ชั้น ${x.f}</small></div></div>`).join('') : '<div class="sub">ยังไม่มีใครลงถ้ำสัปดาห์นี้ เป็นคนแรกเลย!</div>'}</div>`;
    return h;
  }
  const hit = Date.now() - DGHIT < 600 ? ' dghit' : '';
  h += `<div class="dgme${hit}">❤️ ${bar(g.hp, g.mhp, g.hp < g.mhp * .3 ? '#e04848' : '#3bb36b')} ${g.hp}/${g.mhp} · ⚔️${g.atk} · 🛡️${g.def} · 🧪${g.pot}</div>
    <div class="dgstat">🎒 ${bag(g.bag)}${g.relics.length ? ` · ${g.relics.map(k => `<span title="${esc(V.relics[k][0])}">${V.relics[k][1]}</span>`).join('')}` : ''}</div>`;
  if (g.mon) {
    const M = g.mon;
    h += `<div class="dgmon${M.boss ? ' boss' : ''}"><div class="dgface"><canvas data-spr="mon_${M.id}" width="96" height="96"></canvas></div><b>${esc(M.name)}${M.boss ? ' 🔥บอส' : ''}</b><div>${bar(M.hp, M.mhp, '#c0392b')} ${Math.max(0, M.hp)}/${M.mhp} · โจมตี ${M.atk}</div></div>
      <div class="grid2">${B('⚔️ โจมตี', { t: 'act', st, a: 'act', x: 'atk' }, 'primary')}${B('🛡️ ป้องกัน', { t: 'act', st, a: 'act', x: 'def' })}${B(`🧪 ดื่มยา (${g.pot})`, { t: 'act', st, a: 'act', x: 'pot' }, '', !g.pot || g.hp >= g.mhp)}${B('🏃 หนี', { t: 'act', st, a: 'act', x: 'run' }, '', M.boss)}</div>`;
  } else {
    h += `<div class="sub">${g.f % 5 === 0 ? '🔥 ห้องบอส! เตรียมตัวให้พร้อม' : 'เลือกประตู (คำใบ้ถูก 70%)'}</div>
      <div class="dgdoors">${g.doors.map((d, i) => `<button class="dgdoor" data-m="${esc(JSON.stringify({ t: 'act', st, a: 'door', i }))}"><span>🚪</span><small>${V.hint?.[d] || d}</small></button>`).join('')}</div>
      <div class="grid2">${B(`🧪 ดื่มยา (${g.pot})`, { t: 'act', st, a: 'act', x: 'pot' }, '', !g.pot || g.hp >= g.mhp)}${B('🏃 ออกจากถ้ำพร้อมของ', { t: 'act', st, a: 'leave' }, 'warn')}</div>`;
  }
  h += `<div class="dglog">${g.log.map((s, i) => `<div style="opacity:${1 - i * .14}">${esc(s)}</div>`).join('')}</div>`;
  return h;
}
