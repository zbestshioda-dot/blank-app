'use strict';
/* 🏆 the ranks window (24 Dec, user ask): the top three stand on marble pedestals as they look in town, everyone else in rows below.
   (part of game.js: the server puts this file back at its `//#part rankview.js` line, inside game.js's wrapper) Look = public/css/rankview.css */
function rankPanel(p) {
  const rt = p.rt || (p.tab === 'week' ? 'week' : 'rich'), T = (k, t) => [k, '', t, { fn: 'qtab', set: { rt: k } }];
  return `<h2>อันดับ</h2><div class="fk rk">${fkTabBar([T('rich', 'เศรษฐี'), T('week', 'สัปดาห์นี้'), T('fish', 'นักตกปลา'), T('job', 'แต่ละอาชีพ')], rt)}${rt === 'job' ? rkJobs() : rt === 'week' ? rkWeek() : rkTop(rt)}
    ${fkRow('🏴', 'อันดับแก๊ง', 'แก๊งไหนแกร่งสุดในเมือง', { fn: 'openGang', set: { gtab: 'rank' } })}</div>`;
}
const rkGang = r => r.g ? `<span style="color:${esc(r.g.col || '')}">${esc(r.g.i || '🏴')}</span> <span data-raw>${esc(r.g.n)}</span>` : '';
const rkJob = r => r.c && r.c !== 'none' && G.careers[r.c] ? esc(G.careers[r.c].name) : 'ว่างงาน';
// nobody yet: you, grey, on the empty pedestal, and the way to get there
const rkNone = (bg, t, s, go = '') => `<div class="rkS rkN">${pplPic({ bg, L: [] })}<div><div></div><div class="p1"><u></u><canvas data-ppl="${esc(JSON.stringify({ h: .94, L: [{ ...pplMe(), pic: 0, x: 50 }] }))}"></canvas><s></s><b>ที่ของคุณ?</b></div><div></div></div></div><div class="rkE"><b>${t}</b><small>${s}</small>${go ? `<div class="fkBt">${go}</div>` : ''}</div>`;
function rkTop(rt) {
  const L = (rt === 'rich' ? wd?.lb : wd?.lbf) || [], val = r => rt === 'rich' ? money(r.w) : `${(r.fk || 0).toFixed(1)} กก.`, me1 = r => r.name === me.name ? ' me' : '';
  if (!L.length) return rkNone(rt === 'rich' ? 11 : 2, 'แท่นที่ 1 ยังว่างอยู่', rt === 'fish' ? 'ตกปลาตัวใหญ่สุดของเมือง ชื่อคุณจะขึ้นตรงนี้' : 'คนแรกได้ขึ้นที่ 1 เลย', rt === 'fish' ? B('ไปตกปลา', { fn: 'guide', key: 'pier_l1' }, 'primary') : '');
  const pod = i => { const r = L[i]; return r ? `<div class="p${i + 1}${me1(r)}"><u></u>${r.ch ? `<canvas data-ppl="${esc(JSON.stringify({ h: .94, L: [{ g: r.ch.g, lk: r.ch.lk || {}, of: r.ch.of || '', x: 50 }] }))}"></canvas>` : '<canvas></canvas>'}<s></s><b data-raw>${esc(r.name)}</b><em>${val(r)}</em></div>` : '<div></div>'; };
  const n0 = Date.now() + clockOff, d0 = new Date(n0 + 7 * 3600e3), end = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate()) - 7 * 3600e3 + (7 - (d0.getUTCDay() + 6) % 7) * 864e5, R = G.rich || [];   // next Monday 00:00 (Thai time)
  return `<div class="rkS">${pplPic({ bg: rt === 'rich' ? 11 : 2, L: [] })}<div>${pod(1)}${pod(0)}${pod(2)}</div></div>
    ${rt === 'rich' && R.length ? `<div class="rkG"><span><b>รางวัลทุกวันจันทร์</b><small>แจกทางจดหมายในอีก <span class="qcd" data-t="${end}"></span></small></span><div>${[['1', R[0]], ['2', R[1]], ['3', R[2]], [`4–${R.length}`, R[3]]].map(([n, g]) => `<span><small>อันดับ ${n}</small>${fkGem(g)}</span>`).join('')}</div><small>ที่ 1 ได้ฉายา “เศรษฐีอันดับ 1 ของเมือง” 7 วัน</small></div>` : ''}
    ${rt === 'rich' ? eerRank0() : ''}${L.slice(3).map((r, i) => `<div class="rkR${me1(r)}"><i>${i + 4}</i><span><b data-raw>${esc(r.name)}</b><small>${rkJob(r)}${r.g ? ` · ${rkGang(r)}` : ''}${rt === 'fish' && r.fr ? ` · ถือ ${r.fr} สถิติ` : ''}</small></span><em>${val(r)}</em></div>`).join('')}
    ${rt === 'fish' ? `<p class="fkTip">เรียงตามจำนวนปลาหนักสุดของเมืองที่ถืออยู่ ถ้าเท่ากันดูตัวที่หนักสุด</p>${fkRow('📜', 'สถิติปลาแต่ละชนิด', 'ใครตกได้ตัวหนักสุด', { fn: 'fishRecs' })}` : '<p class="fkTip">นับเงินสด เงินฝาก และทรัพย์สินทั้งหมด</p>'}`;
}
function rkJobs() {
  const C = wd?.lbc || {}, ks = Object.keys(G.careers).filter(c => C[c]?.length);
  return ks.length ? `<div class="rkJ lzP">${ks.map(c => `<section>${pplPic({ bg: JB_BG[c] ?? 0, L: [{ f: { ...(C[c][0].name === me.name ? pplMe() : pplIn(C[c][0].name) || C[c][0].ch || {}), of: c }, x: 50 }], h: .9, d: .04 })}<div><b>${esc(G.careers[c].name)}</b>${C[c].map((r, i) => `<p class="${r.name === me.name ? 'me' : ''}"><i class="m${i + 1}">${i + 1}</i><span data-raw>${esc(r.name)}</span><em>Lv.${r.lv}</em></p>`).join('')}</div></section>`).join('')}</div>` : '<p class="fkNo">ยังไม่มีใครติดอันดับ</p>';
}
// ---- 🗓️ this week: every contest that starts again on Monday on one page (server/weekranks.js)
let RKW = null;
const rkMon = () => { const d = new Date(Date.now() + clockOff + 7 * 3600e3); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - 7 * 3600e3 + (7 - (d.getUTCDay() + 6) % 7) * 864e5; };
// name, what is counted, backdrop, what the winners wear, the way there
const RK_W = {
  town: ['ช่วยเรื่องของเมือง', 'แต้ม', 0, '3 อันดับแรกได้ฉายาคนปั้นเมือง 7 วัน', { fn: 'open', kind: 'week' }], home: ['บ้านสวย', 'หัวใจ', 1, 'ที่ 1 ได้ฉายาบ้านสวยที่สุดในเมือง', { fn: 'openHomes' }],
  chef: ['เชฟ', 'ดาว', 4, 'ที่ 1 ได้ฉายาเชฟประจำสัปดาห์', { fn: 'guide', key: 'kitchen' }], photo: ['ช่างภาพ', 'ดาว', 7, 'ที่ 1 ได้ฉายาช่างภาพประจำสัปดาห์', { fn: 'guide', key: 'staff_photographer' }],
  cave: ['ลงถ้ำสมบัติ', 'ชั้น', 9, 'ที่ 1 ได้ฉายานักล่าสมบัติ', { fn: 'guide', key: 'cave' }], love: ['คู่รัก', 'แต้มรัก', 10, 'ที่ 1 ได้ฉายาคู่รักแห่งเมือง', { fn: 'openCouple' }], cab: ['ตู้เกมของเมือง', 'คะแนน', 6, '3 อันดับแรกได้เพชร', { fn: 'guide', key: 'towncab' }],
};
function rkWeek() {
  if (!panel.wq || performance.now() - panel.wq > 30e3) { panel.wq = performance.now(); send({ t: 'wkrank' }); }
  if (!RKW) return '<p class="fkNo">กำลังเปิดอันดับ…</p>';
  const L = RKW.L.filter(([k]) => RK_W[k]).sort((a, b) => !!b[1].length - !!a[1].length), card = ([k, top, mine]) => {
    const [t, u, bg, win, go] = RK_W[k], in3 = mine && mine[0] <= 3; if (!top.length) return '';
    return `<section>${pplPic({ bg, L: top[0][2] ? [{ f: top[0][2], x: 50 }] : [], h: .9, d: .04 })}<div><b>${t}</b>${top.map(([n, v], i) => `<p class="${in3 && mine[0] === i + 1 ? 'me' : ''}"><i class="m${i + 1}">${i + 1}</i><span data-raw>${esc(n)}</span><em>${(+v).toLocaleString()} ${u}</em></p>`).join('')}${mine && !in3 ? `<p class="me"><i>${mine[0]}</i><span>คุณ</span><em>${(+mine[1]).toLocaleString()} ${u}</em></p>` : ''}</div><div class="rkWg"><small>${win}</small><div class="fkBt">${B('ไปเลย', go)}</div></div></section>`; };
  const no = L.filter(x => !x[1].length);
  return `<p class="fkTip rkWt">เริ่มนับใหม่ทุกวันจันทร์ อีก <span class="qcd" data-t="${rkMon()}"></span></p>${no.length === L.length ? rkNone(0, 'สัปดาห์นี้ยังไม่มีใครเริ่ม', 'เลือกแข่งได้เลย คนแรกได้ขึ้นที่ 1') : `<div class="rkJ rkW lzP">${L.map(card).join('')}</div>`}
    ${no.length ? `${no.length === L.length ? '' : '<div class="fkHd"><b>ยังไม่มีใครเริ่ม</b><small>คนแรกได้ขึ้นที่ 1 เลย</small></div>'}<div class="fkChips rkWn">${no.map(([k]) => B(RK_W[k][0], RK_W[k][4])).join('')}</div>` : ''}`;
}
