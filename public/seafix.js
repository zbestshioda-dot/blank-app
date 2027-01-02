'use strict';
/* 🔨 mending the village on the water (rules: server/seavillage.js, runs in server/town_sea.js): the window at the broken edge and at the notice board, and the sign over the spot.
   (part of game.js: `//#part seafix.js`; looks = css/seafix.css, its rows come from weekview.css) */
let SVV = null;   // what the server says: { step, goal, got, pct, room, left, mine, lamp, n, top, trial }
const SV_STEP = [['สะพานไปบ้านป้าสมอ', 'สะพานขาด ป้าสมอกลับบ้านไม่ได้ ต้องนอนในเรือน้าพาย', 'เดินไปบ้านป้าสมอได้'], ['ตลาดเรือ', 'ไม่มีท่าให้เรือขายของจอด', 'เรือ 4 ลำเข้ามาจอด'], ['บ้านตาทุ่นกับน้องเม่น', 'บ้านสองหลังร้างมานาน เจ้าของบ้านยังกลับมาไม่ได้', 'ตาทุ่นกับน้องเม่นกลับมาอยู่'], ['กระชังปลา', 'กระชังพัง ปลาหนีออกทะเลหมด', 'มีปลาในกระชัง'], ['หอโคม', 'โคมบนหอดับมานาน ทางด้านหลังหอก็ขาด', 'โคมติด เดินไปบ้านที่ปิดอยู่ได้']];
const SV_K = { wood: ['ไม้', 'wood', 'ตัดไม้ หรือซื้อที่ตลาด'], cloth: ['ผ้า', 'cloth', 'ทอที่โรงช่าง หรือซื้อที่ตลาด'], veg: ['ผัก', 'corn', 'ผักจากสวนชนิดไหนก็ได้'], fish: ['ปลา', 'carp', 'ปลาธรรมดาชนิดไหนก็ได้'], shell: ['เปลือกหอยมุก', 'shell', 'ตกได้ที่ทะเล'], cu: ['ทองแดงแท่ง', 'in_cu', 'หลอมจากแร่ทองแดง'], crystal: ['เศษคริสตัล', 'crystal', 'ขุดได้ในเหมือง'] };
const svIds = k => k === 'veg' ? Object.keys(G.items).filter(i => G.items[i].kind === 'crop' && !G.items[i].ranch) : k === 'fish' ? [...new Set([...G.any.any_fish.ids, ...G.any.any_sea.ids])] : [SV_K[k][1]];
const svHides = s => s.boat ? (s.boat === 'phai') !== svStep() < 2 : s.fix !== undefined && s.fix !== svStep();   // only the spot of the step that is being mended is there
const svNear = () => { const m = P.get(myId); return !!m && G.stations.some(s => s.type === 'seafix' && !svHides(s) && Math.hypot(s.x - m.x, s.y - m.y) < s.r + .8); };
function svList(k, n) { const out = []; for (const id of svIds(k).filter(i => me.inv?.[i] > 0 && !ckKept(i)).sort((a, b) => (G.items[a].base || 0) - (G.items[b].base || 0))) { const q = Math.min(n, me.inv[id]); if (q > 0) out.push([id, q]); n -= q; if (n <= 0) break; } return out; }   // the cheapest first, like the server
function svNeed(k, near) {
  const [nm, ic, how] = SV_K[k], have = svIds(k).reduce((t, i) => t + (ckKept(i) ? 0 : me.inv?.[i] || 0), 0), room = SVV.room?.[k] || 0, full = (SVV.got[k] || 0) >= SVV.goal[k], n = Math.min(have, room);
  const why = full ? 'ครบแล้ว' : !SVV.left ? 'วันนี้คุณส่งครบแล้ว พรุ่งนี้มาใหม่' : have ? `ในกระเป๋ามี ${have}` : how;
  return `<div class="wkB${full ? ' ok' : ''}">${itemIco(ic, 46, 46)}<div><b>${nm}</b><small>${why}</small>${wkBar(SVV.got[k] || 0, SVV.goal[k])}</div>${wkBt(n && near ? B(`ส่ง ${n}`, { fn: 'svAsk', k, n }, 'primary') : '')}</div>`;
}
function seafixPanel() {
  if (!panel.sv) { panel.sv = 1; send({ t: 'sea', op: 'view' }); } if (!SVV) return '<h2>ซ่อมหมู่บ้าน</h2><div class="fk wk"><p class="wkN">กำลังโหลด...</p></div>';
  const i = SVV.step, s = SV_STEP[i], near = svNear(), L = Math.min(SVV.mine, 60);
  const now = s ? `<div class="svH"><small>ขั้นที่ ${i + 1} จาก 5</small><b>${s[0]}</b><p>${s[1]}</p><span class="fkBar"><s style="width:${SVV.pct}%"></s><b>${SVV.pct}%</b></span></div><div class="fkHd"><b>ของที่ต้องใช้</b><small>วันนี้คุณส่งได้อีก ${SVV.left} ชิ้น</small></div><div class="wkG">${Object.keys(SVV.goal).map(k => svNeed(k, near)).join('')}</div>${near ? '' : `<div class="fkBt svGo">${B('ไปที่จุดซ่อม', { fn: 'guide', key: 'sea_fix' + i }, 'primary')}</div>`}`
    : `<div class="svH ok"><small>ครบ 5 ขั้นแล้ว</small><b>หมู่บ้านกลับมาเหมือนเดิม</b><p>ขอบคุณทุกคนที่ช่วยกัน</p></div>`;
  return `<h2>ซ่อมหมู่บ้าน</h2><div class="fk wk${performance.now() - (panel.hit || -9e3) < 900 ? ' svHit' : ''}">${SVV.trial ? '<p class="wkN">ช่วงทดลองของแอดมิน เริ่มนับใหม่ตอนเปิดให้ผู้เล่น</p>' : ''}${SVV.do && !SVV.do.length ? '<p class="wkN">ชาวเลนอนอยู่ ตื่นราวเที่ยง แล้วเดินเล่นทั้งคืน</p>' : ''}${now}
    <div class="fkHd"><b>ของขวัญจากป้าสมอ</b><small>${SVV.lamp ? 'ได้แล้ว' : 'ส่งรวม 60 ชิ้น'}</small></div><div class="wkB${SVV.lamp ? ' ok' : ''}"><img src="assets/bld/sv_shell.webp?v=${AV}${bldTag('sv_shell')}" alt=""><div><b>โคมเปลือกหอย</b><small>ของแต่งบ้าน หาที่อื่นไม่ได้</small>${wkBar(L, 60)}</div></div>
    <div class="fkHd"><b>ทั้งหมด 5 ขั้น</b></div><ol class="svL">${SV_STEP.map(([n, , o], j) => `<li class="${j < i ? 'ok' : j === i ? 'on' : ''}"><i>${j < i ? '✓' : j + 1}</i><b>${n}</b><small>${o}</small></li>`).join('')}</ol>
    ${SVV.top?.length ? `<div class="fkHd"><b>คนที่ช่วยมากสุด</b><small>ช่วยกัน ${SVV.n} คน</small></div><p class="wkP" data-raw>${SVV.top.map(n => `<span>${esc(n)}</span>`).join('')}</p>` : ''}</div>`;
}
Object.assign(FN, {
  svAsk(m) {
    const L = svList(m.k, m.n), n = L.reduce((t, x) => t + x[1], 0); if (!n) return; const go = () => send({ t: 'sea', op: 'give', k: m.k, n, no: svIds(m.k).filter(ckKept) }); if (L.length < 2 && !/veg|fish/.test(m.k)) return go();
    popup(`<b>จะส่งของเหล่านี้</b><div class="wkPk">${L.map(([id, q]) => `<span>${itemIco(id, 32, 26)}<b>${esc(G.items[id].name)}</b><i>x${q}</i></span>`).join('')}</div><small>อยากเก็บชิ้นไหน ให้ล็อกหรือติดดาวในกระเป๋าก่อน</small>`, [['ส่งเลย', 'primary', go], ['ยกเลิก', '', () => { }]], 20000);
  },
});
function svNew(m) {
  const was = SVV, g = m.gave; delete m.gave; SVV = m; if (g) { FX.play('quest'); toast(`ส่ง${SV_K[g[0]][0]} ${g[1]} ชิ้นแล้ว ขอบคุณที่ช่วยกันนะ`, '🔨'); panel && (panel.hit = performance.now()); }
  if (was?.step !== m.step) { clearGroundCache(); G.sea && (G.sea.step = m.step); } for (const d of m.do || []) sfDo(...d); if (JSON.stringify(was) !== JSON.stringify(m) && panel?.kind === 'seafix') refreshPanel(true); }
function svSign(s, px, py) { const q = SV_STEP[svStep()]; if (s.fix === undefined) return near?.id === s.id && sign(s.label, px, py - TS * 2.6, { size: TS * .3, bg: 'rgba(40,58,120,.95)', border: '#ffd77a' }); if (q) signWhat(`ซ่อม${q[0]}`, `${SVV?.pct || 0}%`, px, py - TS * 3, 'rgba(150,84,30,.95)'); }
