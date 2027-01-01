'use strict';
/* 🏪 building the town with goods: the "ส่งของ" half of the build-the-town window (projview.js), and the lakeside pavilion itself, which grows on its lawn as the goods come in.
   Rules = server/works.js, town_works.js. Looks = the cards of weekview.css and projview.css. (part of game.js: the server puts this file back at its `//#part worksview.js` line) */
let WORKV = null;
const wsIds = k => k === 'meal' ? Object.keys(G.items).filter(i => G.items[i].kind === 'meal') : [k], wsName = k => k === 'meal' ? 'อาหารอะไรก็ได้' : G.items[k].name;
const wsHave = k => { const up = mkKeep(); return wsIds(k).reduce((n, i) => n + (ckKept(i) ? 0 : Math.max(0, (me.inv?.[i] || 0) - (up[i] || 0))), 0); };   // locked, starred and what the next upgrade takes stays in the bag
const wsNear = () => { const m = P.get(myId); return !!m && ['proj_box', 'works_market'].some(id => { const s = STN(id); return s && areaOf(m.x, m.y)?.id === s.area && Math.hypot(s.x - m.x, s.y - m.y) <= 3.2; }); };
function worksNew(m) { const was = JSON.stringify(WORKV); WORKV = m; if (was !== JSON.stringify(m) && panel?.kind === 'proj') refreshPanel(true); }
function wsRow(k, C, near) {
  const got = C.got[k] || 0, full = got >= C.need[k], room = C.room[k] || 0, bar = wkBar(got, C.need[k]);
  if (k === 'lc') return `<div class="wkB${full ? ' ok' : ''}"><img src="assets/hud/coin.webp?v=d3" alt=""><div><b>เงินค่าช่าง</b><small>${full ? 'ครบแล้ว' : '100 LC = 1 แต้ม'}</small>${bar}</div>${full || !near ? '' : wkBt([1000, 10000].map(v => B(pvLC(Math.min(v, room)), { t: 'works', op: 'give', k, n: v }, 'primary', me.money < Math.min(v, room))).join(''))}</div>`;
  const have = wsHave(k), n = Math.min(have, room), hot = C.hot === k;
  const why = full ? 'ครบแล้ว' : !room ? 'วันนี้ส่งครบแล้ว' : `ในกระเป๋า ${have} ชิ้น${hot ? ' · ขาดมากสุด แต้ม x2' : ''}`, go = q => ({ fn: 'wsAsk', k, n: q });
  const b = full || !room ? '' : !have ? B('หาของ', { fn: 'wkBuy', id: k === 'meal' ? 'fried_rice' : k }, '') : near ? (n > 10 ? B('ส่ง 10', go(10), '') : '') + B(`ส่ง ${n}`, go(n), 'primary') : '';
  return `<div class="wkB${full ? ' ok' : ''}">${itemIco(k === 'meal' ? 'fried_rice' : k, 46, 46)}<div><b>${esc(wsName(k))}</b><small>${why}</small>${bar}</div>${wkBt(b)}</div>`;
}
function worksHtml() {
  const V = WORKV, C = V?.cur; if (!V) return '<p class="psN">กำลังโหลด…</p>'; const near = wsNear();
  const pic = '<span class="pvP market"><img src="assets/bld/b_market.webp" alt=""></span>';
  const now = C ? `<div class="pvS"><div class="pvG">${pic}</div><div class="pvG on" style="clip-path:inset(${100 - C.pct}% 0 0 0)">${pic}</div><b class="pvN">${C.pct}%</b></div>
    <div class="pvH"><h3>${esc(C.name)}</h3><p>${esc(C.desc)}</p><em>${esc(C.does)}</em></div>
    <div class="fkHd"><b>เมืองต้องการ</b><small>${C.n} คนช่วยแล้ว</small></div><div class="wkG">${Object.keys(C.need).map(k => wsRow(k, C, near)).join('')}</div>${near ? '' : `<div class="fkBt">${B('พาไปส่งของ', { fn: 'guide', key: 'proj_box' }, 'primary')}</div>`}
    <p class="wkN">ส่งได้วันละ ${V.max} ชิ้นต่อชนิด ของที่ล็อกหรือติดดาวจะไม่ถูกส่ง ${V.me >= V.goal ? `คุณเป็นช่างของเมืองแล้ว มี ${V.me.toLocaleString('en-US')} แต้ม` : `แต้มช่างของคุณ ${V.me}/${V.goal} ครบแล้วได้ฉายา ช่างของเมือง กับตู้เครื่องมือช่าง`}</p>` : '';
  const top = C?.top.length ? `<h4>คนที่ช่วยมากที่สุด</h4><div class="pvT">${C.top.map(([n, v], i) => `<div class="r${i}"><i>${i + 1}</i><b data-raw>${esc(n)}</b><span>${v.toLocaleString('en-US')} แต้ม</span></div>`).join('')}</div><p class="pvY">สามคนแรกจะถูกสลักชื่อบนป้าย</p>` : '';
  const done = V.done.map(d => `<div class="pvD">${pic}<div><b>${esc(d.name)}</b><small>${esc(d.does)}</small><small>สร้างโดยคนในเมือง ${d.n} คน นำโดย <span data-raw>${d.top.map(esc).join(', ')}</span></small><div class="fkBt">${B('ดูแผงที่ศาลา', { fn: 'openStalls' }, 'primary')}</div></div></div>`).join('');
  return `<div class="wk">${now}${top}${done ? `<h4>สร้างเสร็จแล้ว</h4>${done}` : ''}</div>`;
}
Object.assign(FN, {
  openWorks() { WORKV?.cur ? openPanel({ kind: 'proj', rt: 'goods' }) : FN.openStalls(); },
  wsAsk(m) {   // food: say which dishes go before they leave the bag
    const up = mkKeep(), no = wsIds(m.k).filter(i => me.inv?.[i] > 0 && (ckKept(i) || up[i] >= me.inv[i])), go = () => send({ t: 'works', op: 'give', k: m.k, n: m.n, no }); if (m.k !== 'meal') return go();
    let left = m.n; const L = []; for (const i of wsIds(m.k).filter(i => me.inv?.[i] > 0 && !no.includes(i)).sort((a, b) => G.items[a].base - G.items[b].base)) { const q = Math.min(left, me.inv[i]); if (q > 0) L.push([i, q]); left -= q; }
    popup(`<b>จะส่งของเหล่านี้</b><div class="wkPk">${L.map(([id, q]) => `<span>${itemIco(id, 32, 26)}<b>${esc(G.items[id].name)}</b><i>x${q}</i></span>`).join('')}</div><small>อยากเก็บชิ้นไหน ให้ล็อกหรือติดดาวในกระเป๋าก่อน</small>`, [['ส่งเลย', 'primary', go], ['ยกเลิก', '', () => { }]], 20000);
  },
});
// ---- on its lawn: a pale plan, and the finished part in full colour from the ground up (b_market is 5 × 3.75 tiles). See-through while you stand behind it
// (pictures of each stage are ordered from Codex: docs/design/pavilion_prompts.md; C.stage 0…3 is sent already)
function worksEnts(ents, vis) {
  const L = G.workPlace?.market; if (!L || !WORKV || !vis(L.cx, L.by, 6)) return; const C = WORKV.cur?.id === 'market' ? WORKV.cur : null;
  ents.push([L.by, 41, { draw(X, Y) {
    const a = ctx.globalAlpha, m = P.get(myId), behind = m && Math.abs(m.rx - L.cx) < L.w / 2 && m.ry < L.by - 1 && m.ry > L.by - 4.2, k = behind ? .45 : 1, H = 3.75, put = () => spr('b_market', L.cx, L.by, X, Y);
    if (!C) { ctx.globalAlpha = a * k; put(); ctx.globalAlpha = a; return; }
    ctx.globalAlpha = a * .3 * k; put(); ctx.globalAlpha = a * k;
    ctx.save(); ctx.beginPath(); ctx.rect((L.cx - L.w / 2) * TS + X, (L.by - H * C.pct / 100) * TS + Y, L.w * TS, H * C.pct / 100 * TS + 1); ctx.clip(); put(); ctx.restore(); ctx.globalAlpha = a;
    if (C.pct < 70) spr('firewood', L.cx - 3.1, L.by, X, Y); if (C.pct < 100) spr('crate', L.cx + 3, L.by, X, Y);
  } }]);
}
function worksSign(s, px, py) {
  const C = WORKV?.cur?.id === 'market' ? WORKV.cur : null; if (!WORKV) return;
  signWhat(s.label + (C ? ` ${Math.floor(C.pct)}%` : ''), C ? 'ช่วยกันสร้าง เอาไม้ ผ้า หอย อาหารมาส่ง' : 'ฝากแผงขายของได้ แตะดูของ', px, py - TS * 4.75, 'rgba(24,84,74,.95)');
}
