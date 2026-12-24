'use strict';
/* 🏆 the ranks window (24 Dec, user ask): the top three stand on marble pedestals as they look in town, everyone else in rows below.
   (part of game.js: the server puts this file back at its `//#part rankview.js` line, inside game.js's wrapper) Look = the "🗂️ Sixteen windows" block at the end of style.css */
function rankPanel(p) {
  const rt = p.rt || 'rich', T = (k, t) => [k, '', t, { fn: 'qtab', set: { rt: k } }];
  return `<h2>อันดับ</h2><div class="fk rk">${fkTabBar([T('rich', 'เศรษฐี'), T('fish', 'นักตกปลา'), T('job', 'แต่ละอาชีพ')], rt)}${rt === 'job' ? rkJobs() : rkTop(rt)}
    ${fkRow('🏴', 'อันดับแก๊ง', 'แก๊งไหนแกร่งสุดในเมือง', { fn: 'openGang', set: { gtab: 'rank' } })}</div>`;
}
const rkGang = r => r.g ? `<span style="color:${esc(r.g.col || '')}">${esc(r.g.i || '🏴')}</span> <span data-raw>${esc(r.g.n)}</span>` : '';
const rkJob = r => r.c && r.c !== 'none' && G.careers[r.c] ? esc(G.careers[r.c].name) : 'ว่างงาน';
function rkTop(rt) {
  const L = (rt === 'rich' ? wd?.lb : wd?.lbf) || [], val = r => rt === 'rich' ? money(r.w) : `${(r.fk || 0).toFixed(1)} กก.`, me1 = r => r.name === me.name ? ' me' : '';
  if (!L.length) return '<p class="fkNo">ยังไม่มีใครติดอันดับ</p>';
  const pod = i => { const r = L[i]; return r ? `<div class="p${i + 1}${me1(r)}"><u></u>${r.ch ? `<canvas data-ppl="${esc(JSON.stringify({ h: .94, L: [{ g: r.ch.g, lk: r.ch.lk || {}, of: r.ch.of || '', x: 50 }] }))}"></canvas>` : '<canvas></canvas>'}<s></s><b data-raw>${esc(r.name)}</b><em>${val(r)}</em></div>` : '<div></div>'; };
  const n0 = Date.now() + clockOff, d0 = new Date(n0 + 7 * 3600e3), end = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate()) - 7 * 3600e3 + (7 - (d0.getUTCDay() + 6) % 7) * 864e5, R = G.rich || [];   // next Monday 00:00 (Thai time)
  return `<div class="rkS">${pplPic({ bg: rt === 'rich' ? 11 : 2, L: [] })}<div>${pod(1)}${pod(0)}${pod(2)}</div></div>
    ${rt === 'rich' && R.length ? `<div class="rkG"><span><b>รางวัลทุกวันจันทร์</b><small>แจกทางจดหมายในอีก <span class="qcd" data-t="${end}"></span></small></span><div>${[['1', R[0]], ['2', R[1]], ['3', R[2]], [`4–${R.length}`, R[3]]].map(([n, g]) => `<span><small>อันดับ ${n}</small>${fkGem(g)}</span>`).join('')}</div><small>ที่ 1 ได้ฉายา “เศรษฐีอันดับ 1 ของเมือง” 7 วัน</small></div>` : ''}
    ${rt === 'rich' ? eerRank0() : ''}${L.slice(3).map((r, i) => `<div class="rkR${me1(r)}"><i>${i + 4}</i><span><b data-raw>${esc(r.name)}</b><small>${rkJob(r)}${r.g ? ` · ${rkGang(r)}` : ''}${rt === 'fish' && r.fr ? ` · ถือ ${r.fr} สถิติ` : ''}</small></span><em>${val(r)}</em></div>`).join('')}
    ${rt === 'fish' ? `<p class="fkTip">เรียงตามจำนวนปลาหนักสุดของเมืองที่ถืออยู่ ถ้าเท่ากันดูตัวที่หนักสุด</p>${fkRow('📜', 'สถิติปลาแต่ละชนิด', 'ใครตกได้ตัวหนักสุด', { fn: 'fishRecs' })}` : '<p class="fkTip">นับเงินสด เงินฝาก และทรัพย์สินทั้งหมด</p>'}`;
}
function rkJobs() {
  const C = wd?.lbc || {}, ks = Object.keys(G.careers).filter(c => C[c]?.length);
  return ks.length ? `<div class="rkJ sfP">${ks.map(c => `<section>${pplPic({ bg: JB_BG[c] ?? 0, L: [{ f: { ...(C[c][0].name === me.name ? pplMe() : pplIn(C[c][0].name) || {}), of: c }, x: 50 }], h: .9, d: .04 })}<div><b>${esc(G.careers[c].name)}</b>${C[c].map((r, i) => `<p class="${r.name === me.name ? 'me' : ''}"><i class="m${i + 1}">${i + 1}</i><span data-raw>${esc(r.name)}</span><em>Lv.${r.lv}</em></p>`).join('')}</div></section>`).join('')}</div>` : '<p class="fkNo">ยังไม่มีใครติดอันดับ</p>';
}
