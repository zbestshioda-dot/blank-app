'use strict';
/* 📊 God mode's two number pages: วัดผล (four tabs, charts you tap) and รายการเติมเงิน (what needs you first, then every order), + 📝 asking the players: the question, their votes and what they typed.
   Numbers = adminStats / payAdminView in server/index.js, rules of the questions = server/review.js. (part of game.js: the server puts this file back at its `//#part goddata.js` line; look = public/css/goddata.css) */
let aStats = null;
function asDay(d) { const t = new Date(d * 864e5); return `${t.getUTCDate()}/${t.getUTCMonth() + 1}`; }
// 📊 one row of bars; a tap on a bar shows that day (or hour) in big above it. v: null = not known yet
// day: 1 = also how much up or down from the day before; goal = a dashed line
const gdPct = (a, b) => a == null || b == null ? null : b ? Math.round((a - b) / b * 100) : a ? 100 : 0;
const gdUp = d => `<em class="gdU ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d == null ? 'รอข้อมูล' : d ? `${d > 0 ? '▲ ขึ้น' : '▼ ลง'} ${Math.abs(d)}%` : 'เท่าเดิม'}</em>`;
// win: so many bars fit, the rest is reached by dragging the chart sideways (it opens at the newest day; gdAt keeps the place over a redraw)
function gdChart(v, o) {
  const N = v.length, w = Math.min(N, o.win || N), g = o.goal || 0, max = o.max || Math.max(1, g * 1.05, ...v.filter(x => x != null)), s = Math.min(N - 1, Math.max(0, o.sel ?? N - 1)), f = o.fmt || (x => x.toLocaleString('en-US'));
  const cmp = !o.day || v[s] == null ? '' : s === N - 1 ? '<small>วันนี้ยังไม่จบ</small>' : s && v[s - 1] != null ? `<small>${gdUp(gdPct(v[s], v[s - 1]))} จากวันก่อน</small>` : '', st = Math.ceil(w / 5);
  const bars = `<div class="gdB">${g ? `<s style="bottom:${Math.min(100, g / max * 100).toFixed(1)}%"></s>` : ''}${v.map((x, k) => `<button class="${k === s ? 'on' : ''}${x == null ? ' no' : ''}" aria-label="${o.xl(k)}" data-m="${svJ({ fn: 'qtab', set: { [o.key]: k } })}"><i style="height:${x ? Math.max(3, Math.round(x / max * 100)) : 0}%"></i></button>`).join('')}</div>`;
  return `<div class="gdC"><div class="gdCt"><span><small>${o.xl(s)}${o.tip ? o.tip(s) : ''}</small><b>${v[s] == null ? 'ยังไม่ครบวัน' : f(v[s])}</b></span><span>${cmp}<small>${g ? `เส้นประ = เป้า ${f(g)}` : `สูงสุด ${f(Math.max(0, ...v.map(x => x || 0)))}`}</small></span></div>
    ${o.win ? `<div class="gdS" data-s="${o.key}${w}"><div style="width:${(N / w * 100).toFixed(2)}%">${bars}<div class="gdX">${v.map((_, k) => `<span>${(N - 1 - k) % st ? '' : o.xl(k)}</span>`).join('')}</div></div></div>` : `${bars}<div class="gdX">${[0, Math.floor((N - 1) / 2), N - 1].map(k => `<span>${o.xl(k)}</span>`).join('')}</div>`}</div>`;
}
// ↔️ dragging: a finger scrolls the row by itself, a mouse is helped here; a drag never counts as a tap on a bar
const GDS = { d: null, end: 0 }, gdFar = e => e.scrollWidth - e.clientWidth - e.scrollLeft;
function gdAt(body) { for (const e of body.querySelectorAll('.gdS')) e.scrollLeft = e.scrollWidth - e.clientWidth - (panel?.gs?.[e.dataset.s] || 0); }
$('#panelBody').addEventListener('scroll', e => { if (panel && e.target.classList?.contains('gdS')) (panel.gs ||= {})[e.target.dataset.s] = Math.max(0, gdFar(e.target)); }, true);
$('#panelBody').addEventListener('pointerdown', e => { const s = e.pointerType === 'mouse' && !e.button && e.target.closest('.gdS'); GDS.end = 0; if (s) GDS.d = { s, x: e.clientX, l: s.scrollLeft, on: 0 }; });
addEventListener('pointermove', e => { const d = GDS.d; if (!d) return; const x = e.clientX - d.x; if (!d.on && Math.abs(x) < 5) return; d.on = 1; d.s.classList.add('drag'); d.s.scrollLeft = d.l - x; });
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => { const d = GDS.d; if (!d) return; GDS.d = null; d.s.classList.remove('drag'); if (d.on) GDS.end = performance.now(); });
$('#panelBody').addEventListener('click', e => { if (GDS.end && performance.now() - GDS.end < 300 && e.target.closest('.gdS')) { e.stopPropagation(); e.preventDefault(); } GDS.end = 0; }, true);
// 🕗 when the town is busiest: average players online per hour of day (last 7 days), the best hour and each day's peak
function onlineBlock(S, p) {
  const O = S.on; if (!O || !O.since) return '<div class="gvX"><b>ช่วงเวลาที่คนออนไลน์เยอะสุด</b><small>เริ่มเก็บข้อมูลแล้ว (ทุก 5 นาที) · กลับมาดูอีกสักวันจะเห็นกราฟ</small></div>';
  const hh = h => `${String(h).padStart(2, '0')}:00`, best = O.avg.reduce((b, v, h) => v != null && (b < 0 || v > O.avg[b]) ? h : b, -1);
  const top = O.top ? (() => { const d = new Date(O.top[1] * 1000 + 7 * 3600e3); return `${d.getUTCDate()}/${d.getUTCMonth() + 1} เวลา ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; })() : '';
  const days = O.days.slice().reverse().map(([dk, [n, h, m]]) => `<tr><td>${+dk.slice(8)}/${+dk.slice(5, 7)}</td><td>${n} คน</td><td>${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}</td></tr>`).join('');
  return `${gvHd('คนออนไลน์แต่ละชั่วโมง', 'เฉลี่ย 7 วัน เวลาไทย')}<div class="gvS gdS2"><span><b>${best >= 0 ? `${hh(best)}–${hh((best + 1) % 24)}` : '–'}</b><small>ช่วงที่คนเยอะสุด</small></span><span><b>${O.top ? O.top[0] + ' คน' : '–'}</b><small>พร้อมกันสูงสุด ${top}</small></span></div>
    ${gdChart(O.avg, { key: 'sh', sel: p.sh ?? Math.max(0, best), xl: hh, tip: i => O.max[i] != null ? ` · เคยสูงสุด ${O.max[i]} คน` : '', fmt: v => v + ' คน' })}
    <details class="gvD"><summary>ยอดสูงสุดรายวัน</summary><table class="asTbl"><tr><th>วัน</th><th>สูงสุด</th><th>เวลา</th></tr>${days}</table></details>`;
}
function campaignUrl(key, paid, clip) {
  if (!campaignChannels.includes(key)) return '';
  return location.origin + '/?utm_source=' + key + '&utm_medium=' + (paid ? 'paid' : 'organic') + (campaignClips.includes(clip) ? '&utm_content=' + clip : '');
}
function acquisitionHtml(rows, clips = []) {
  if (!rows) return '';
  const en = window.LT_LANG === 'en';
  const names = { facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', discord: 'Discord', line: 'LINE',
    invite: en ? 'Invite link' : 'ลิงก์ชวนเพื่อน', share: en ? 'Shared link' : 'ลิงก์แชร์', pot: en ? 'Shabu link' : 'ลิงก์นัดกินชาบู', card: en ? 'Postcard' : 'โปสการ์ด',
    unknown: en ? 'Untagged' : 'ไม่ทราบช่องทาง', legacy: en ? 'Before tracking' : 'ก่อนเริ่มเก็บข้อมูล' };
  const rate = (n, total) => total ? `${n}/${total} (${Math.round(n * 100 / total)}%)` : '–';
  const titles = en ? {fish:'First catch', home:'Home visit', chef:'Chef'} : {fish:'ปลาตัวแรก', home:'เยี่ยมบ้าน', chef:'ชีวิตเชฟ'};
  const cards = list => list.map(r => {
    const key = r.key.replace(/_paid$/, ''), paid = r.key !== key;
    const name = names[key] + (paid ? en ? ' · Paid' : ' · โฆษณา' : '') + (r.clip ? ' · ' + titles[r.clip] : '');
    return `<div class="asCard"><b>${esc(name)} · ${r.n} ${en ? 'signups' : 'บัญชีใหม่'}</b>
      <div>D1 ${rate(r.d1, r.n1)} · D7 ${rate(r.d7, r.n7)}</div>
      <div>${en ? 'Redeemed a friend code' : 'ใช้โค้ดเพื่อนสำเร็จ'} ${r.referred}/${r.n}</div>
      <div>${en ? 'First week payers' : 'ผู้เติมในสัปดาห์แรก'} ${rate(r.payers, r.eligible)} · ${r.eligible ? '฿' + r.thb.toLocaleString('en-US') : '–'}</div></div>`;
  }).join('');
  const links = campaignChannels.map(key => `<div class="campaignLinks"><b>${names[key]}</b>
    ${B(en ? 'Copy post link' : 'คัดลอกลิงก์โพสต์', { fn: 'copyCampaign', key, paid: false })}
    ${B(en ? 'Copy ad link' : 'คัดลอกลิงก์โฆษณา', { fn: 'copyCampaign', key, paid: true })}</div>`).join('');
  return `<details class="gvD campaignStats"><summary>📊 ${en ? 'Signup sources and links' : 'ช่องทางผู้สมัครและลิงก์โปรโมต'}</summary>
    <p>${en ? 'Signup link tags over 30 days. Exact D1/D7 use completed Thai days. First-week payments cover signup day through day +6 for mature accounts. A dash means no eligible accounts.' : 'แยกตามป้ายลิงก์ตอนสมัครใน 30 วัน นับ D1/D7 ตรงวันไทยที่จบแล้ว ยอดเติมนับวันสมัครถึงวันที่ +6 เฉพาะบัญชีที่ครบช่วงแล้ว ขีดหมายถึงยังไม่มีบัญชีที่วัดได้'}</p>
    <details><summary>🔗 ${en ? 'Copy links for each channel' : 'คัดลอกลิงก์แต่ละช่องทาง'}</summary>
      <select class="campaignClip" aria-label="${en ? 'Clip' : 'คลิป'}"><option value="">${en ? 'General link' : 'ลิงก์ทั่วไป'}</option>${campaignClips.map(k => `<option value="${k}">${titles[k]}</option>`).join('')}</select>
      ${links}</details>
    <details><summary>🎬 ${en ? 'Signups by clip' : 'ผู้สมัครแยกตามคลิป'}</summary>${cards(clips) || (en ? 'No signups yet' : 'ยังไม่มีผู้สมัคร')}</details>
    ${cards(rows) || (en ? 'No signups yet' : 'ยังไม่มีผู้สมัคร')}</details>`;
}
const gdBaht = v => '฿' + Math.round(v || 0).toLocaleString('en-US');
// a long page of titled lists → one drawer per title, the first one open
const gdFold = html => { const [head, ...L] = html.split('<div class="secT">'); return head + L.map((s, i) => { const k = s.indexOf('</div>'); return `<details class="gvD gdD"${i ? '' : ' open'}><summary><span>${s.slice(0, k).replace(/ ?(\(.+\)|· .+|: \d.*)$/, (_, x) => `<small>${x.replace(/^[·:] /, '')}</small>`)}</span></summary>${s.slice(k + 6)}</details>`; }).join(''); };
// the last 7 whole days against the 7 before them, and against the goal (set by an admin, kept with the town; none set = a suggested one)
const GD_G = { active: ['คนเข้าเล่น', 'เฉลี่ยต่อวัน', v => Math.round(v).toLocaleString('en-US')], newN: ['คนใหม่', 'รวม 7 วัน', v => Math.round(v).toLocaleString('en-US')], d1: ['กลับมาวันถัดไป', 'ของคนใหม่', v => +v.toFixed(1) + '%', 30], d7: ['กลับมาวันที่ 7', 'ของคนใหม่', v => +v.toFixed(1) + '%', 10], thb: ['รายได้', 'รวม 7 วัน', v => gdBaht(v)] };
function gdWk(S, k) {
  const N = S.newN.length, sum = L => L.reduce((t, i) => t + (S[k][i] || 0), 0), all = S.newN.map((_, i) => i).filter(i => i < N - 1 && S[k][i] != null), W = [all.slice(-7), all.slice(-14, -7)], ret = k === 'd1' || k === 'd7';
  const [a, b] = W.map(L => { if (L.length < (ret ? 1 : 7)) return null; if (!ret) return k === 'active' ? sum(L) / 7 : sum(L); const n = L.reduce((t, i) => t + S.newN[i], 0); return n ? L.reduce((t, i) => t + S[k][i] * S.newN[i], 0) / n : null; });
  const set = S.goals?.[k] || 0, nice = v => { const m = v > 1000 ? 100 : v > 100 ? 10 : 1; return Math.max(1, Math.ceil(v / m) * m); }, goal = set || GD_G[k][3] || nice((b ?? a ?? 0) * 1.1);
  return { a, b, d: gdPct(a, b), set, goal, at: a == null ? null : Math.floor(a / goal * 100) };
}
function gdWeek(S) {
  const R = Object.keys(GD_G).map(k => [k, gdWk(S, k)]), hit = R.filter(([, r]) => r.at >= 100).length;
  return `${gvHd('เป้าหมายประจำสัปดาห์', `7 วันล่าสุด ถึงเป้า ${hit} จาก ${R.length}`)}<div class="gdW">${R.map(([k, r]) => { const [t, s, f] = GD_G[k];
    return `<button class="${r.at >= 100 ? 'hit' : ''}" data-m="${svJ({ fn: 'fkPop', k: 'gdGoal', g: k })}"><span class="gdWa"><span><b>${t}</b><small>${s}</small></span><strong>${r.a == null ? '–' : f(r.a)}</strong>${gdUp(r.d)}</span><span class="gdWb"><u><s style="width:${Math.min(100, r.at || 0)}%"></s></u></span><span class="gdWc"><small>${r.set ? 'เป้า' : 'เป้าแนะนำ'} ${f(r.goal)}${r.at == null ? '' : r.at >= 100 ? ' · ถึงเป้าแล้ว' : ` · ได้ ${r.at}%`}</small><small>${r.b == null ? '' : `7 วันก่อนหน้า ${f(r.b)}`}</small></span></button>`; }).join('')}</div><p class="fkTip">แตะแถวเพื่อตั้งเป้าเอง</p>`;
}
FKPOP.gdGoal = q => { const g = GD_G[q.g], S = aStats; if (!g || !S) return ''; const r = gdWk(S, q.g), pc = q.g === 'd1' || q.g === 'd7', base = r.a ?? r.b ?? 0;
  return `<div class="ckX gdP"><h4>ตั้งเป้า: ${g[0]}</h4><p>${g[1]} · ตอนนี้ ${r.a == null ? '–' : g[2](r.a)}</p><input id="gdGv" type="text" inputmode="numeric" maxlength="9" aria-label="เป้าหมาย" value="${r.goal}"><div class="fkChips">${(pc ? [2, 5, 10] : [10, 20, 50]).map(v => `<button data-m="${svJ({ fn: 'gdGadd', v: Math.max(1, Math.ceil(pc ? base + v : base * (1 + v / 100))) })}">เพิ่ม ${v}${pc ? ' จุด' : '%'}</button>`).join('')}</div><div class="fkBt">${B('บันทึกเป้า', { fn: 'gdGset', g: q.g }, 'primary')}${r.set ? B('ใช้เป้าแนะนำ', { fn: 'gdGset', g: q.g, clr: 1 }) : ''}</div></div>`; };
FN.gdGadd = m => { const e = $('#gdGv'); if (e) e.value = m.v; };
FN.gdGset = m => { const v = m.clr ? 0 : +String($('#gdGv')?.value || '').replace(/[^\d.]/g, ''); if (!m.clr && !(v > 0)) return toast('ใส่ตัวเลขเป้าหมาย', '🎯', false); if (panel) panel.pop = null; send({ t: 'god', op: 'goal', k: m.g, v }); };
const GD_M = { active: ['คนเข้าเล่น', v => v + ' คน'], newN: ['คนใหม่', v => v + ' คน'], thb: ['รายได้', gdBaht], d1: ['กลับมาวันถัดไป', v => v + '%', 100], d7: ['กลับมาวันที่ 7', v => v + '%', 100] };
const GD_T = [['', 'ภาพรวม'], ['new', 'คนใหม่'], ['use', 'การเล่น'], ['eco', 'เงินในเมือง'], ['gs', 'ของในเมือง'], ['lag', 'ความลื่น'], ['br', 'บางระจัน'], ['ng', 'Last life']];
function aStatsHtml(p = {}) {
  const S = aStats, top = fkTop('กลับ', { fn: 'gdBack' }, 'วัดผล'); if (!S) return `<h2>วัดผล</h2><div class="fk gv gd">${top}<p class="fkNo">กำลังโหลด…</p></div>`;
  const N = S.newN.length, last = a => a[N - 1] || 0, st = (v, l) => `<span><b>${v}</b><small>${l}</small></span>`, t = GD_T.some(x => x[0] === p.gt) ? p.gt : '', k = GD_M[p.gm] ? p.gm : 'active', M = GD_M[k], H = S.hist || S, HN = H[k].length, z = [14, 30, HN].includes(p.gz) ? p.gz : 14;
  const ret = (l, r) => `<span><b>${r?.eligible ? r.pct + '%' : '–'}</b><small>${l}<br>${r?.eligible ? `${r.returned} จาก ${r.eligible} คน` : 'รอข้อมูลครบวัน'}</small></span>`;
  const body = {
    '': () => `<div class="gvS">${st(S.online, 'ออนไลน์')}${st(last(S.active), 'เข้าวันนี้')}${st(last(S.newN), 'คนใหม่วันนี้')}${st(gdBaht(last(S.thb)), 'รายได้วันนี้')}</div>${gdWeek(S)}
      ${gvHd(`ย้อนหลัง ${HN} วัน`, 'ลากกราฟดูวันเก่า แตะแท่งดูวันนั้น')}<div class="fkChips">${Object.keys(GD_M).map(x => `<button class="${x === k ? 'on' : ''}" data-m="${svJ({ fn: 'qtab', set: { gm: x } })}">${GD_M[x][0]}</button>`).join('')}</div>${gdChart(H[k], { key: 'sd', win: z, sel: p.sd, xl: i => asDay(H.d0 + i), fmt: M[1], max: M[2], day: 1, goal: (g => k === 'newN' || k === 'thb' ? Math.round(g / 7) : g)(gdWk(S, k).goal), tip: k === 'thb' ? i => ` · ${H.payers?.[i] || 0} คนเติม` : 0 })}<div class="fkChips gdZ">${[14, 30, ...(HN > 30 ? [HN] : [])].map(n => `<button class="${n === z ? 'on' : ''}" data-m="${svJ({ fn: 'qtab', set: { gz: n } })}">${n === HN && n > 30 ? 'ทั้งหมด' : n + ' วัน'}</button>`).join('')}</div>
      <details class="gvD"><summary>ดูเป็นตาราง</summary><table class="asTbl"><tr><th>วัน</th><th>ใหม่</th><th>เข้าเล่น</th><th>วันถัดไป</th><th>วันที่ 7</th><th>รายได้</th></tr>${S.newN.map((_, i) => N - 1 - i).map(i => `<tr><td>${asDay(S.d0 + i)}</td><td>${S.newN[i]}</td><td>${S.active[i]}</td><td>${S.d1[i] ?? '–'}${S.d1[i] != null ? '%' : ''}</td><td>${S.d7[i] ?? '–'}${S.d7[i] != null ? '%' : ''}</td><td>${gdBaht(S.thb[i])}</td></tr>`).join('')}</table></details>
      <p class="fkTip">ผู้เล่นทั้งหมด ${S.total.toLocaleString('en-US')} คน ไม่นับแอดมิน</p>`,
    new: () => `<div class="gvS gdS2">${ret('กลับมาวันถัดไป', S.retention?.d1)}${ret('กลับมาวันที่ 7', S.retention?.d7)}</div>${gdFold(asExtra(S, 'new'))}${acquisitionHtml(S.acquisition, S.clipStats)}`,
    use: () => `${onlineBlock(S, p)}${gdSys(S.use?.sys)}${gdFold(asExtra(S, 'use') + asUse(S.use, S.wN))}`,
    br: () => gdBang(S.br),
    ng: () => gdNgiap(S.ng),
    gs: () => gdGoods(S.goods),
    lag: () => gdLag(S.lag, p),
    eco: () => gdFold(asEco(S.eco)) || '<p class="fkNo">ยังไม่มีข้อมูล</p>',
  }[t]();
  return `<h2>วัดผล</h2><div class="fk gv gd">${top}<div class="gvK gdK">${GD_T.map(([x, n]) => `<button class="${x === t ? 'on' : ''}" data-m="${svJ({ fn: 'qtab', set: { gt: x } })}">${n}</button>`).join('')}</div>${body}<div class="fkBt gvM">${B('โหลดใหม่', { fn: 'god', op: 'stats' })}</div></div>`;
}
// 📦 goods in hand of those who played this week, beside what the first building asks for (server/goodscount.js: sums only)
const GD_B = ['ยังไม่มีที่ใช้ในแผน', 'ศาลาตลาดริมน้ำ', 'โรงเพาะชำเมือง', 'โคมประภาคาร'];
function gdGoods(V) {
  if (!V) return '<p class="fkNo">ยังไม่มีข้อมูล</p>';
  const N = v => Math.round(v).toLocaleString('en-US'), row = r => { const p = r.want ? Math.round(r.act / r.want * 100) : 0, ch = r.d.length > 1 ? r.d[r.d.length - 1] - r.d[0] : null;
    return `<div class="gdGs"><div><b>${esc(r.name)}</b><b>${N(r.act)}${r.want ? ` / ${N(r.want)}` : ''}</b></div>${r.want ? `<span class="fkBar"><s style="width:${Math.min(100, p)}%"></s><b>${N(p)}%</b></span>` : ''}
      <p>${r.act ? `มีอยู่ ${N(r.n)} คน · คนที่มีมากสุดถือ ${Math.round(r.top / r.act * 100)}%${r.want ? `<br>วันแรกส่งได้สูงสุด ${N(r.cap)}` : ''}` : 'ยังไม่มีใครมี'}<br>ทั้งเมือง รวมคนที่หายไป ${N(r.all)}${ch == null ? '' : ` · ${r.d.length - 1} วันที่ผ่านมา ${ch >= 0 ? '+' : ''}${N(ch)}`}</p></div>`; };
  return `<p class="fkTip">ของในมือคนที่เข้าเล่นใน 7 วัน (${N(V.wN)} คน) รวมที่ลงขายอยู่ ไม่นับแอดมิน · ตัวเลขหลัง / คือเป้าที่ร่างไว้ · ส่งได้วันละ ${V.give} ชิ้นต่อคนต่ออย่าง</p><div class="fkBt gdCp">${B('คัดลอกตัวเลข', { fn: 'gdCopy' }, 'flat')}</div>${[1, 2, 3, 0].map(b => gvHd(GD_B[b], '') + `<div class="gvX gdBx">${V.rows.filter(r => r.b === b).map(row).join('')}</div>`).join('')}`;
}
// 🧭 every system as one row, all its doors together, the least used first (server/usage.js); nothing is called unused before seven whole days are counted
function gdSys(V) {
  if (!V) return '';
  const row = r => `<div class="asBar"><span>${esc(r.n)}</span><i><u style="width:${Math.min(100, r.pct)}%;background:${r.low ? '#f2a35c' : r.keep ? '#c9b48a' : '#8fb3ff'}"></u></i><b>${r.u} คน · ${r.pct}%</b></div>`, box = L => `<div class="gvX gdBx">${L.map(row).join('')}</div>`;
  const ok = V.days >= V.need && V.wN >= V.min, low = V.sys.filter(r => r.low), rest = V.sys.filter(r => !r.low && !r.keep), keep = V.sys.filter(r => r.keep);
  return `${gvHd('ระบบที่คนใช้น้อย', `จากคนเล่น ${V.wN} คนใน 7 วัน`)}<p class="fkTip">${ok ? 'สีส้ม = คนใช้ไม่ถึง 5% ควรซ่อนหรือรวมกับอย่างอื่น' : V.wN < V.min ? `ต้องมีคนเล่นอย่างน้อย ${V.min} คนถึงจะตัดสินได้` : `นับการเปิดหน้าต่างครบ ${V.days}/${V.need} วัน ระบบที่ดูจากหน้าต่างยังตัดสินไม่ได้`} · รวมทุกทางเข้าของระบบเดียวกันแล้ว</p>
    ${low.length ? box(low) : ''}<details class="gvD"><summary>ระบบอื่น ${rest.length} อย่าง น้อยไปมาก</summary>${box(rest)}</details><details class="gvD"><summary>ห้ามซ่อน ${keep.length} อย่าง</summary>${box(keep)}</details>
    <div class="fkBt gdCp">${B('คัดลอกตัวเลข', { fn: 'gdCopy' }, 'flat')}</div>`;
}
// all of it as plain text, to paste to whoever plans the next step: sums only
const gdText = S => [`คนเล่นใน 7 วัน ${S.wN} · นับหน้าต่าง ${S.use?.sys?.days ?? 0}/7 วัน`, 'ระบบ | คน | % | ครั้ง | นับมากี่วัน', ...(S.use?.sys?.sys || []).map(r => `${r.n}${r.keep ? ' (ห้ามซ่อน)' : ''} | ${r.u} | ${r.pct} | ${r.c} | ${r.days}`), '', 'ของ | คนเล่น 7 วันมี | เป้า | กี่คน | คนมากสุดถือ | วันแรกส่งได้ | ทั้งเมือง | รายวัน', ...(S.goods?.rows || []).map(r => `${r.name} | ${r.act} | ${r.want} | ${r.n} | ${r.top} | ${r.cap} | ${r.all} | ${r.d.join(' ')}`)].join('\n');
FN.gdCopy = () => {
  const t = gdText(aStats), ok = () => toast('คัดลอกแล้ว วางในแชทได้เลย', '📋'), old = () => { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); const y = document.execCommand('copy'); a.remove(); y ? ok() : toast('คัดลอกไม่ได้ ลองถ่ายภาพหน้าจอแทน', '📋', false); };
  navigator.clipboard?.writeText ? navigator.clipboard.writeText(t).then(ok, old) : old();
};
// 🎬 the trial of game 3: is it fun? the four questions of its GDD 10.3, where people stop, what they said (numbers: server/bangrachan.js)
function gdBang(R) {
  if (!R?.seen) return '<p class="fkNo">ยังไม่มีใครเปิดเกมบางระจัน</p>';
  const ok = R.rules.filter(r => r.ok === 1).length, no = R.rules.filter(r => r.ok === 0).length, bar = (l, v, of, col, x) => `<div class="asBar"><span>${esc(l)}</span><i><u style="width:${of ? Math.min(100, Math.round(v / of * 100)) : 0}%;background:${col}"></u></i><b>${x}</b></div>`, m = v => v ?? '–';
  const box = h => `<div class="gvX gdBx">${h}</div>`, say = L => box(L.length ? L.map(([l, v]) => bar(l, v, L[0][1], '#f2a35c', v + ' คน')).join('') : '<div class="sub">ยังไม่มีคนตอบ</div>');
  return `<div class="gvS"><span><b>${R.seen}</b><small>เปิดเกม</small></span><span><b>${R.played}</b><small>ได้เล่นจริง</small></span><span><b>${m(R.first)}</b><small>นาที ครั้งแรก</small></span><span><b>${m(R.min)}</b><small>นาที รวมต่อคน</small></span></div>
    ${gvHd('ผ่านเกณฑ์ไหม', no ? `ไม่ผ่าน ${no} ข้อ ควรแก้ก่อนทำออนไลน์` : ok === 4 ? 'ผ่านครบ ไปขั้นต่อไปได้' : `ผ่าน ${ok} จาก 4 ข้อ ที่เหลือรอข้อมูล`)}<div class="gdW">${R.rules.map((r, i) => { const p = r.m ? Math.round(r.k / r.m * 100) : 0; return `<div class="gdBr${r.ok === 1 ? ' hit' : ''}"><span class="gdWa"><span><b>${esc(r.name)}</b><small>${r.k} จาก ${r.m} คน</small></span><strong>${r.m ? p + '%' : '–'}</strong><em class="gdU ${r.ok === 1 ? 'up' : r.ok === 0 ? 'dn' : ''}">${r.ok === 1 ? 'ผ่าน' : r.ok === 0 ? 'ไม่ผ่าน' : 'รอครบ 10 คน'}</em></span><span class="gdWb"><u><s style="width:${Math.min(100, p)}%"></s></u></span><span class="gdWc"><small>${i === 3 ? 'เกณฑ์ เกิน 50%' : `เกณฑ์ ${r.pc}% ขึ้นไป`}</small></span></div>`; }).join('')}</div>
    ${gvHd('ไปถึงด่านไหน', 'เทียบกับคนที่ได้เล่นจริง')}${box(R.reach.map(([v, t, g], i) => bar(`ชนะด่าน ${i + 1}${i === 4 || i === 9 ? ' แม่ทัพ' : ''}`, v, R.played, '#7fd38a', `${v} คน${t ? ` · นาที ${Math.round(t)}` : ''}`) + (g ? `<div class="sub">หยุดก่อนผ่านด่านนี้ ${g} คน (หายไปเกิน 2 วัน)</div>` : '')).join(''))}<p class="fkTip">แพ้คนละราว ${R.lose ?? 0} ครั้ง${R.auto == null ? '' : ` · เปิดสู้เอง ${R.auto}% ของศึก`}</p>
    ${gvHd('อะไรสนุกที่สุด', '')}${say(R.best)}${gvHd('อะไรน่าเบื่อที่สุด', '')}${say(R.dull)}<p class="fkTip">ไม่เก็บชื่อ 1 เบราว์เซอร์นับเป็น 1 คน ล้างแล้วเข้าใหม่จะนับเป็นคนใหม่ รวมเครื่องของแอดมินด้วย</p>`;
}
// 🧟 the one-room trial of game 4: the three questions of its GDD 21.1 (numbers: server/ngiap.js)
function gdNgiap(R) {
  if (!R?.seen) return '<p class="fkNo">ยังไม่มีใครเปิดห้องทดลองของ Last life (ย่านแรกที่เปิดให้เล่นยังไม่นับ)</p>';
  const ok = R.rules.filter(r => r.ok === 1).length, no = R.rules.filter(r => r.ok === 0).length, bar = (l, v, of, x) => `<div class="asBar"><span>${esc(l)}</span><i><u style="width:${of ? Math.min(100, Math.round(v / of * 100)) : 0}%;background:#7fd38a"></u></i><b>${x}</b></div>`, box = h => `<div class="gvX gdBx">${h}</div>`;
  return `<div class="gvS"><span><b>${R.seen}</b><small>เปิดหน้า</small></span><span><b>${R.begun}</b><small>กดเล่น</small></span><span><b>${R.played}</b><small>เล่นจบรอบ</small></span><span><b>${R.med ?? '–'}</b><small>รอบต่อคน</small></span></div>
    ${gvHd('ผ่านเกณฑ์ไหม', no ? `ไม่ผ่าน ${no} ข้อ แก้จนผ่านหรือหยุด` : ok === 3 ? 'ผ่านครบ เปิดเล่นกับเพื่อนได้' : `เล่นจบรอบแล้ว ${R.played} จาก 10 คน`)}<div class="gdW">${R.rules.map(r => { const p = r.m ? Math.round(r.k / r.m * 100) : 0; return `<div class="gdBr${r.ok === 1 ? ' hit' : ''}"><span class="gdWa"><span><b>${esc(r.name)}</b><small>${r.k} จาก ${r.m} คน</small></span><strong>${r.m ? p + '%' : '–'}</strong><em class="gdU ${r.ok === 1 ? 'up' : r.ok === 0 ? 'dn' : ''}">${r.ok === 1 ? 'ผ่าน' : r.ok === 0 ? 'ไม่ผ่าน' : 'รอครบ 10 คน'}</em></span><span class="gdWb"><u><s style="width:${Math.min(100, p)}%"></s></u></span><span class="gdWc"><small>เป้า ${r.max ? 'ไม่เกิน' : 'อย่างน้อย'} ${r.pc}%</small></span></div>`; }).join('')}</div>
    ${gvHd('แต่ละรอบเป็นยังไง', `${R.rounds} รอบ`)}${box(bar('ถึงวิทยุ', R.radio, R.rounds, R.radio + ' รอบ') + bar('รอดกลับบ้าน', R.win, R.rounds, R.win + ' รอบ') + bar('รอดและไม่ถูกกัด', R.clean, R.rounds, R.clean + ' รอบ'))}<p class="fkTip">รอบละราว ${R.sec ?? 0} วินาที · เล่นด้วยมือถือ ${R.touch} จาก ${R.played} คน</p>
    ${gvHd('คิดว่าตายเพราะอะไร', '')}${box(R.why.length ? R.why.map(([l, v]) => bar(l, v, R.why[0][1], v + ' ครั้ง')).join('') : '<div class="sub">ยังไม่มีคนตอบ</div>')}<p class="fkTip">นับเฉพาะห้องทดลอง ย่านแรกที่เปิดให้เล่นยังไม่นับ ไม่เก็บชื่อ 1 เบราว์เซอร์นับเป็น 1 คน</p>`;
}
// 🧭 what people really did (last 7 days) and what quitters were doing just before they stopped
function asUse(U, wN) {
  if (!U) return '';
  const bar = (label, n, of, col, extra = '') => { const p = of ? Math.round(n / of * 100) : 0; return `<div class="asBar"><span>${esc(label)}</span><i><u style="width:${Math.min(100, p)}%;background:${col}"></u></i><b>${n}${extra}</b></div>`; };
  const low = u => wN >= 20 && u / wN < .05;   // used by under 5% of this week's players: a candidate to hide or merge
  const use = U.use.length ? U.use.map(([n, u, c]) => bar((low(u) ? '🔻 ' : '') + n, u, wN || U.use[0][1], low(u) ? '#f2a35c' : '#8fb3ff', ` คน · ${c.toLocaleString()} ครั้ง`)).join('') : '<div class="sub">เริ่มเก็บตั้งแต่อัปเดตนี้ รอข้อมูลสักวัน</div>';
  const q = rows => rows.map(([n, v]) => bar(n, v, U.quitN, '#f27b6b', U.quitN ? ` · ${Math.round(v / U.quitN * 100)}%` : '')).join('');
  return `<div class="secT">🧭 ระบบไหนมีคนใช้จริง (${U.days || 0} วันล่าสุด)</div><div class="sub">นับจากการกดใช้จริง · ตัวเลขแรก = จำนวนคน (เทียบกับคนที่เข้าเล่นใน 7 วัน) · ครั้ง = กดทั้งหมด</div>
    <details class="sub" open><summary>ดู ${U.use.length} อันดับ</summary>${use}</details>
    <div class="sub">🔻 = ใช้ไม่ถึง 5% ของคนที่เข้าเล่นสัปดาห์นี้ (ควรซ่อนหรือรวมกับอย่างอื่น) · ต้องมีคนเล่นอย่างน้อย 20 คนถึงจะตัดสิน</div>
    ${U.days >= 7 && U.zero?.length ? `<details class="sub"><summary>💤 ไม่มีใครใช้เลย 7 วัน: ${U.zero.length} อย่าง</summary>${U.zero.map(esc).join(' · ')}</details>` : U.zero ? `<div class="sub">💤 รายการ "ไม่มีใครใช้เลย" จะขึ้นเมื่อเก็บข้อมูลครบ 7 วัน (ตอนนี้ ${U.days || 0} วัน)</div>` : ''}
    <div class="secT">🚪 คนที่เลิกเล่น (หายไป 3 วันขึ้นไป ใน 30 วัน): ${U.quitN} คน</div>
    ${U.quitN ? `<div class="sub">ทำอะไรเป็นอย่างสุดท้ายก่อนหาย (เริ่มเก็บตั้งแต่อัปเดตนี้ คนเก่าจะขึ้นเป็น ?)</div>${q(U.quitLast)}
    <div class="sub" style="margin-top:6px">เล่นไปกี่วันก่อนเลิก</div>${q(U.quitDays)}
    <div class="sub" style="margin-top:6px">เล่นไปนานแค่ไหนรวม</div>${q(U.quitMin)}
    <div class="sub" style="margin-top:6px">เลเวลตอนเลิก</div>${q(U.quitLv)}` : ''}`;
}
// 💰 money made and gone in town (server/ecostat.js: what only changes hands is on its own line)
function asEco(E) {
  if (!E?.days?.length) return '';
  const max = Math.max(1, ...E.days.flatMap(d => [d.in, d.out])), W = E.days.slice(-7), pc = (a, b) => b ? Math.round(a / b * 100) : 0;
  const bar = (label, v, of, col, extra = '') => `<div class="asBar"><span>${esc(label)}</span><i><u style="width:${Math.round(v / of * 100)}%;background:${col}"></u></i><b>${money(v)}${extra}</b></div>`;
  const days = W.map(d => { const n = d.in - d.out; return `<div class="sub" style="margin-top:6px">${d.k.slice(5)} · สุทธิ <b style="color:${n >= 0 ? 'var(--ok)' : 'var(--bad)'}">${n >= 0 ? '+' : ''}${money(n)}</b>${d.sup != null ? ` · เงินทั้งเมือง ${money(d.sup)}` : ''}</div>${bar('เกิดใหม่', d.in, max, '#7fd38a')}${bar('หายไป', d.out, max, '#f27b6b')}<div class="sub">ย้ายที่เฉยๆ ${money(d.move)}${d.gem ? ` · จากแลกเพชร ${money(d.gem)}` : ''}</div>`; }).join('');
  const none = '<div class="sub">ยังไม่มีข้อมูล</div>', list = (rows, col) => rows.length ? rows.map(([n, v]) => bar(n, v, rows[0][1], col)).join('') : none;
  const car = E.car.length ? E.car.map(([n, v, k, mn, lv]) => bar(n, v, E.car[0][1] || 1, '#8fb3ff') + `<div class="sub" style="margin:-2px 0 6px;text-align:right">${k} คน${k ? ` · เฉลี่ย ${money(Math.round(v / k / E.n))}/คน/วัน` : ''}${mn ? ` · ${money(mn)}/นาทีที่เล่น` : ''}${lv.length ? `<br>${lv.map(([b, m]) => `เลเวล ${b}: ${money(m)}/นาที`).join(' · ')}` : ''}</div>`).join('') : none;
  const row = c => `<tr>${c.map(x => `<td>${x}</td>`).join('')}</tr>`, tbl = (h, R) => `<table class="asTbl"><tr>${h.map(x => `<th>${x}</th>`).join('')}</tr>${R.map(row).join('')}</table>`;
  const sh = E.sh.length ? tbl(['อาชีพ', 'กะ', 'S', 'A', 'B', 'C', 'ไม่ผ่าน', 'ได้/นาที'], E.sh.map(([n, r]) => { const t = r.S + r.A + r.B + r.C + r.x; return [esc(n), t, ...['S', 'A', 'B', 'C', 'x'].map(g => pc(r[g], t) + '%'), r.min ? Math.round(r.pay / r.min).toLocaleString() : '–']; })) : none;
  const ms = E.ms.length ? tbl(['อาชีพ', 'สำเร็จ', 'หมดเวลา', 'ยกเลิก', 'นาที', 'ใช้เวลา', 'ดาว', 'ข้ามเกม', 'ได้/นาที'], E.ms.map(([n, r]) => [esc(n), r.ok, r.late, r.quit, r.ok ? (r.min / r.ok).toFixed(1) : '–', r.ok ? pc(r.part, r.ok) + '%' : '–', r.ok ? (r.star / r.ok).toFixed(1) : '–', r.gm ? pc(r.sk, r.gm) + '%' : '–', r.min ? Math.round(r.pay / r.min).toLocaleString() : '–'])) : none;
  return `<div class="secT">💰 เงินเกิดใหม่และหายไป (รายวัน)</div><div class="sub">ไม่รวมแอดมิน · ฝากถอน แลกของ และผู้เล่นจ่ายให้ผู้เล่น ไม่นับเป็นเงินใหม่ · การ์ดบริษัทกับคาสิโนนับเฉพาะส่วนต่าง · "เงินทั้งเมือง" = เงินสดกับธนาคาร จดเองทุก 10 นาที</div>${days}
    <div class="secT">⬆️ เงินใหม่มาจากไหน (7 วัน)</div>${list(E.src, '#7fd38a')}
    <div class="secT">⬇️ เงินหายไปทางไหน (7 วัน)</div>${list(E.sink, '#f27b6b')}
    <div class="secT">🔁 แค่ย้ายที่ (7 วัน)</div>${list(E.move, '#c9b48a')}
    <div class="secT">👷 รายได้จากงานแยกอาชีพ (7 วัน)</div><div class="sub">คน = เข้าเล่นใน 7 วันที่มีอาชีพนี้ตอนนี้ · ต่อนาทีคิดเฉพาะวันที่จดเวลาไว้ · แยกตามเลเวลเริ่มเก็บจากอัปเดตนี้ (${E.full} วันแล้ว ควรรอ 7–14 วันก่อนตัดสิน)</div>${car}${E.off ? `<div class="sub">ออฟฟิศ ${E.off[0]} คน · เลเวลที่โชว์เฉลี่ย ${E.off[1]} · เลเวลที่ใช้คิดเงินเฉลี่ย ${E.off[2]}</div>` : ''}
    <div class="secT">🕒 เกรดกะแยกอาชีพ (7 วัน)</div>${sh}
    <div class="secT">⏱️ เวลาทำภารกิจ (7 วัน)</div><div class="sub">ใช้เวลา = เทียบกับเวลาที่ให้</div>${ms}`;
}
// 📊 newcomer drop-off, which systems get used, play time (bars: plain HTML, no chart library)
function asExtra(S, part) {
  if (S.nbStep == null) return '';
  const bar = (label, n, of, col) => { const p = of ? Math.round(n / of * 100) : 0; return `<div class="asBar"><span>${esc(label)}</span><i><u style="width:${p}%;background:${col}"></u></i><b>${n} · ${p}%</b></div>`; };
  const nb = S.nbN ? [bar('สมัครแล้ว', S.nbN, S.nbN, '#8fb3ff'), ...S.nbName.map((t, i) => bar(`${i + 1}. ${t.split(' (')[0]}`, S.nbStep[i], S.nbN, '#7fd38a')), bar('🎉 ครบทุกข้อ', S.nbDone, S.nbN, '#ffd34d')].join('') : '<div class="sub">ยังไม่มีผู้เล่นใหม่ใน 30 วัน</div>';
  const ft = S.wN ? S.feat.map(([n, v]) => bar(n, v, S.wN, '#f2a35c')).join('') : '<div class="sub">ยังไม่มีข้อมูล</div>';
  const ten = S.firstTen;
  const stages = ['ยังไม่เหวี่ยงเบ็ด', 'เหวี่ยงแล้ว', 'ปลากินเบ็ด', 'ตวัดติด', 'จับปลาได้', 'ขายปลาแล้ว'];
  const fishing = ten ? `<div class="secT">🎣 10 นาทีแรกหลังสมัคร · ${ten.n} คน</div>
    <div class="sub">เฉพาะบัญชีใหม่หลังเริ่มแยกยอดขายปลาจากสินค้าอื่น ย้อนหลัง 30 วัน รอครบ 10 นาที นับขั้นที่ไปได้ไกลที่สุดคนละหนึ่งครั้ง</div>
    ${ten.n ? stages.map((label, i) => bar(label, ten.counts[i], ten.n, '#65b4da')).join('') +
    `<div class="sub">เคยแตะก่อนปลากินเบ็ด ${ten.early} คน (นับซ้ำกับขั้นด้านบนได้)</div>` : ''}` : '';
  if (part === 'use') return `<div class="secT">🧭 ระบบไหนมีคนใช้ (คนที่เล่นใน 7 วัน: ${S.wN} คน)</div>${ft}
    <div class="secT">⏱️ เวลาเล่น</div><div class="sub">เข้าเล่นเฉลี่ย (ค่ากลาง) <b>${S.daysMed}</b> วันต่อคน · เวลาเล่นสะสม (ค่ากลาง) <b>${S.playMed}</b> นาที${S.playN ? ` จาก ${S.playN} คน` : ''} (เริ่มนับตั้งแต่อัปเดตนี้)</div>`;
  return `<div class="secT">🌱 ผู้เล่นใหม่ติดอยู่ตรงไหน (คนที่ได้ภารกิจมือใหม่: ${S.nbN} คน)</div><div class="sub">แต่ละข้อทำข้ามลำดับได้ · สมัครใน 30 วันทั้งหมด ${S.allN ?? S.nbN} คน พบการเล่นวันเดียว <b>${S.once}</b> คน (${(S.allN ?? S.nbN) ? Math.round(S.once / (S.allN ?? S.nbN) * 100) : 0}%)</div>${nb}
    ${S.ftue?.n ? `<div class="secT">🧭 มือใหม่รุ่นใหม่ (v2) ทีละขั้น: ${S.ftue.n} คน</div><div class="sub">กลับมาวันที่ 2 ขึ้นไป <b>${S.ftue.back}</b> คน (${Math.round(S.ftue.back / S.ftue.n * 100)}%)</div>${S.ftue.rows.map(([l, n]) => bar(l, n, S.ftue.n, '#9b86e0')).join('')}` : ''}
    ${S.lost?.rows.length ? asLost(S.lost, bar) : ''}${S.back ? asBack(S.back, S.total, bar) : ''}${S.next?.n ? asNext(S.next, bar) : ''}${S.ment?.n ? asMent(S.ment, bar) : ''}${S.tour?.n ? asTour(S.tour, bar) : ''}${fishing}${S.seal ? `<div class="secT">🏅 ตราผู้เล่นรุ่นแรก</div><div class="sub">ได้แล้ว <b>${S.seal.n}</b> คน (ทอง ${S.seal.gold}) · ยังทันได้ก่อนสิ้นปี ${S.seal.near} คน</div>` : ''}`;
}
// 🤝 the pair book (server/mentor.js stats)
const asMent = (N, bar) => { const pc = ([a, b]) => b ? `<b>${Math.round(a / b * 100)}%</b> (${a}/${b})` : 'ยังไม่มีคนครบ 7 วัน'; return `<div class="secT">🤝 สมุดคู่พี่เลี้ยง: ${N.n} คู่</div>${bar('กำลังทำอยู่', N.on, N.n, '#8fb3ff')}${bar('ทำจนจบ', N.ok, N.n, '#ffd34d')}${N.s.map((n, i) => bar(['ทักทาย', 'งานแรก', 'แต่งบ้าน', 'เยี่ยมบ้าน', 'ตกปลา', 'สวนสนุก', 'ไหว้พระ'][i], n, N.n, '#7fd38a')).join('')}
    <div class="sub">ยังกลับมาหลัง 7 วัน: มีพี่เลี้ยง ${pc(N.d7)} · มาด้วยโค้ดแต่ไม่มีพี่เลี้ยง ${pc(N.d70)}</div>`; };
// 📔 the town book + the hints (server/tour.js stats)
const asTour = (T, bar) => `<div class="secT">📔 สมุดเที่ยวเมือง: ${T.n} คน</div>${bar('เปิดสมุดแล้ว', T.op, T.n, '#4bb8a8')}${bar('ครบอย่างน้อย 1 แถวและรับเพชร', T.row, T.n, '#ffd34d')}${bar('ครบทั้งเล่ม', T.all, T.n, '#7fd38a')}${bar('ปิดคำใบ้', T.off, T.n, '#e58a7a')}
    <div class="sub">กด "พาไป" <b>${T.go}</b> ครั้ง ได้ลองจริง <b>${T.w}</b> · คำใบ้ขึ้น <b>${T.hs}</b> ครั้ง กดตาม <b>${T.ht}</b></div>
    <div class="sub">วันนี้ลองอันนี้ ขึ้น <b>${T.nn}</b> วัน ลองจริงในวันนั้น <b>${T.nw}</b></div>
    <div class="sub">ช่องที่คนลองน้อยสุด: ${T.low.map(([t, n]) => `${esc(t)} <b>${n}</b>`).join(' · ')}</div>`;
// 🧭 where the first steps lose people (server/newbie.js stuckView)
const LOST_N = { pier: 'เดินไปท่าน้ำ', fish: 'ตกปลาตัวแรก', sell: 'ขายปลา', veg: 'ปลูกผัก', job: 'สมัครงาน', work1: 'งานแรก', furn: 'แต่งบ้าน', egg: 'รับไข่', chat: 'ทักคน', story: 'เรื่องลึกลับ' };
const asLost = (N, bar) => `<div class="secT">🧭 มือใหม่หลงตรงไหน (30 วัน: ${N.n} คน)</div>${N.rows.map(([g, r]) => bar(LOST_N[g] || g, r.lost, N.n, '#e8a15a') + `<div class="sub">กดปุ่มใหญ่แล้วไม่เกิดอะไร <b>${r.tap}</b> · เดินผิดทาง <b>${r.away}</b> · ค้างนาน <b>${r.long}</b> · เลิกเล่นตรงนี้ <b>${r.left}</b></div>`).join('')}<div class="sub">เลิกเล่นก่อนจบช่วงแรก (หายเกิน 1 วัน) รวม <b>${N.left}</b> คน</div>`;
// 🪧 the three signs for newcomers (server/nextgoal.js stats)
const asBack = (B, n, bar) => `<div class="secT">🌅 คนที่หายไปแล้วกลับมา (ห่าง 7 วันขึ้นไป): ${B.gift[0]} คน</div>${bar('มาวันที่ 2', B.gift[1], B.gift[0], '#7fd38a')}${bar('มาวันที่ 3', B.gift[2], B.gift[0], '#7fd38a')}<div class="sub">ขาด 1 วันแล้วนับต่อให้ ใน 30 วัน: <b>${B.saved}</b> คน · เปิดแจ้งเตือนไว้ <b>${B.push}</b> คน จาก ${n}</div>`;
const asNext = (N, bar) => `${N.ways && Object.keys(N.ways).length ? `<div class="secT">🌱 ชีวิตแรกที่คนใหม่เลือก</div>${Object.entries(N.ways).sort((a, b) => b[1] - a[1]).map(([k, n]) => bar(NW.find(w => w[0] === k)?.[1] || k, n, Object.values(N.ways).reduce((s, v) => s + v, 0), '#7fd38a')).join('')}` : ''}<div class="secT">🪧 ป้าย 3 ทางของผู้เล่นใหม่: ${N.n} คน</div>${bar('เลือกป้ายเองอย่างน้อย 1 ครั้ง', N.pick, N.n, '#8fb3ff')}${bar('ทำเสร็จอย่างน้อย 1 อย่าง', N.one, N.n, '#7fd38a')}${bar('ทำเสร็จครบ 4 อย่าง', N.four, N.n, '#ffd34d')}${bar('ปิดป้ายในตั้งค่า', N.off, N.n, '#e58f8f')}
    <div class="sub">ป้ายขึ้นเอง <b>${N.pop}</b> ครั้ง · กด ✕ <b>${N.x}</b> · ปล่อยให้พับเอง <b>${N.idle}</b> (กด ✕ เกินครึ่ง = เลิกขึ้นเองทั้งเมือง)</div>
    <div class="sub">เลือกทาง: ใกล้สุด <b>${N.lanes[0]}</b> · เงินเยอะสุด <b>${N.lanes[1]}</b> · ของใหม่ <b>${N.lanes[2]}</b></div>
    ${N.box[0] + N.box[1] + N.box[2] + N.wait ? `<div class="sub">🎁 กล่องของขวัญที่เปิดแล้ว: เงิน <b>${N.box[0]}</b> · ของแต่งบ้าน <b>${N.box[1]}</b> · เพชร <b>${N.box[2]}</b> · ยังไม่เปิด <b>${N.wait}</b></div>` : ''}
    ${N.top.length ? `<div class="sub">ทำเสร็จบ่อยสุด: ${N.top.map(([t, n]) => `${esc(t)} <b>${n}</b>`).join(' · ')}</div>` : ''}`;
// 💎 top-up orders: slips that wait for you first
const PO_ST = { review: ['รอตรวจ', 'wt'], new: ['รอโอน', 'nw'], paid: ['สำเร็จ', 'ok'], void: ['ยกเลิก', 'no'] }, PO_HOW = { slip: 'สลิปพร้อมเพย์', beam: 'พร้อมเพย์อัตโนมัติ', paddle: 'บัตร' };
const poGot = o => o.gems ? `💎${o.gems}${o.bonus ? ` +${o.bonus}` : ''}` : esc(o.pack || 'แพ็ก'), poT = t => new Date(t).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }), poDay = t => new Date(t).toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short' });
let poQ = '';
function payAdminHtml(p = {}) {
  const R = payAdm, top = fkTop('กลับ', { fn: 'gdBack' }, 'รายการเติมเงิน'); if (!R) return `<h2>รายการเติมเงิน</h2><div class="fk gv gd">${top}<p class="fkNo">กำลังโหลด…</p></div>`;
  const cnt = k => R.list.filter(o => o.st === k).length, f = p.pf && (p.pf === 'all' || PO_ST[p.pf]) ? p.pf : R.review ? 'review' : 'all', st = (v, l) => `<span><b>${v}</b><small>${l}</small></span>`, bad = [!R.on && 'ปิดรับเงินอยู่', !R.beam && 'ยังไม่ได้ตั้งค่า Paddle', !R.pp && 'ยังไม่ได้ตั้งเบอร์พร้อมเพย์', !R.sk && 'ยังไม่ได้ตั้งค่าตัวตรวจสลิป', !R.recv && 'ยังไม่ได้ตั้งชื่อผู้รับ ทุกสลิปต้องรอคุณกดยืนยัน', !R.to && 'ยังไม่ได้ตั้งชื่อบัญชี'].filter(Boolean);
  const D = R.days || [];
  return `<h2>รายการเติมเงิน</h2><div class="fk gv gd">${top}<div class="gvS gdS3">${st(gdBaht(R.today), `วันนี้ ${R.todayN} รายการ`)}${st(gdBaht(R.month), 'เดือนนี้')}${st(gdBaht(R.total), `ทั้งหมด ${R.n.toLocaleString('en-US')} รายการ`)}</div>
    ${D.length ? gdChart(D, { key: 'sp', win: 14, sel: p.sp, xl: i => asDay(R.d0 + i), fmt: gdBaht, day: 1 }) : ''}
    ${R.review && f !== 'review' ? `<div class="gvT gdT"><button data-m="${svJ({ fn: 'qtab', set: { pf: 'review' } })}"><i>🔎</i><span>สลิปรอคุณตรวจ</span><b>${R.review}</b></button></div>` : ''}
    <div class="gvQ"><input id="poQ" type="search" maxlength="30" autocomplete="off" placeholder="หาชื่อ ไอดี หรือเลขรายการ" aria-label="หารายการ" value="${esc(poQ)}"></div>
    <div class="fkChips">${[['all', 'ทั้งหมด', R.list.length], ...Object.keys(PO_ST).map(k => [k, PO_ST[k][0], cnt(k)])].filter(([k, , n]) => n || k === 'all' || k === f).map(([k, n, c]) => `<button class="${f === k ? 'on' : ''}" data-m="${svJ({ fn: 'qtab', set: { pf: k } })}">${n} ${c}</button>`).join('')}</div>
    <div id="poL">${poList(f)}</div>
    <details class="gvD"><summary>การรับเงิน <em class="${bad.length ? 'bad' : ''}">${bad.length ? `ต้องดู ${bad.length}` : 'พร้อม'}</em></summary>${bad.map(b => `<p class="gdBad">${b}</p>`).join('')}<ul class="gvI"><li><small>พร้อมเพย์</small><b data-raw>${esc(R.pp || '–')}</b></li><li><small>ชื่อบัญชี</small><b data-raw>${esc(R.to || '–')}</b></li><li><small>Paddle</small><b>${R.beam ? R.beam === 2 ? 'โหมดทดสอบ' : 'เปิดอยู่' : 'ปิด'}</b></li><li><small>ตรวจสลิปอัตโนมัติ</small><b>${R.sk ? 'เปิดอยู่' : 'ปิด'}</b></li></ul></details>
    <div class="fkBt gvM">${B('โหลดใหม่', { t: 'god', op: 'payorders' })}</div></div>`;
}
const poActs = o => o.st === 'paid' ? B('ดึงของคืน', { fn: 'payVoid', ref: o.ref, paid: 1 }, 'bad') : o.st === 'void' ? B('คืนของให้ เงินเข้าจริง', { fn: 'payOk', ref: o.ref }, 'primary') : `${B('เงินเข้าแล้ว เติมให้', { fn: 'payOk', ref: o.ref }, 'primary')}${o.m === 'slip' || o.st === 'review' ? B('ตรวจสลิปอีกครั้ง', { fn: 'payRecheck', ref: o.ref }) : ''}${B('ยกเลิก', { fn: 'payVoid', ref: o.ref }, 'bad')}`;
function poList(f) {
  const q = poQ.trim().toLowerCase(), L = payAdm.list.filter(o => (f === 'all' || o.st === f) && (!q || [o.n, o.l, o.ref, o.tn].some(v => String(v || '').toLowerCase().includes(q)))); let day = '';
  const sum = d => L.filter(o => o.st === 'paid' && poDay(o.t) === d).reduce((s, o) => s + o.thb, 0);
  return (f === 'review' && L.length ? '<p class="fkTip">เปิดแอปธนาคารดูก่อนว่าเงินเข้าจริง แล้วค่อยกดเติมให้</p>' : '') + (L.map(o => { const d = poDay(o.t), h = d === day ? '' : (day = d, `<div class="gdDay"><b>${d}</b>${sum(d) ? `<span>${gdBaht(sum(d))}</span>` : ''}</div>`), S = PO_ST[o.st] || [o.st, ''];
    return `${h}<div class="gdO ${S[1]}"><button data-m="${svJ({ fn: 'fkPop', k: 'poOne', ref: o.ref })}"><span><b data-raw>${esc(o.n || o.l)}</b><small>${poGot(o)} · ${PO_HOW[o.m] || esc(o.m)} · ${poT(o.t)}${o.sb ? ' · ทดสอบ' : ''}</small></span><span><b>${gdBaht(o.thb)}</b><em>${S[0]}</em></span></button>${o.st === 'review' ? `${o.why ? `<p>${esc(o.why)}</p>` : ''}<div class="fkBt">${poActs(o)}</div>` : ''}</div>`; }).join('') || `<p class="fkNo">${f === 'review' && !q ? 'ตรวจครบทุกสลิปแล้ว' : 'ไม่มีรายการ'}</p>`);
}
FKPOP.poOne = q => { const o = payAdm?.list.find(o => o.ref === q.ref); if (!o) return ''; const li = (a, b) => b ? `<li><small>${a}</small><b data-raw>${esc(String(b))}</b></li>` : '';
  return `<div class="ckX gdP"><h4>${gdBaht(o.thb)}</h4><p>${poGot(o)} · ${(PO_ST[o.st] || [o.st])[0]}</p><ul class="gvI">${li('ผู้เล่น', o.n)}${li('ไอดี', o.l)}${li('ส่งเป็นของขวัญให้', o.tn)}${li('เลขรายการ', o.ref)}${li('ช่องทาง', PO_HOW[o.m] || o.m)}${li('สั่งเมื่อ', new Date(o.t).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }))}${li('จ่ายเมื่อ', o.paidT && new Date(o.paidT).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }))}${li('ทำโดย', o.by)}${li('แจ้งล่าสุด', o.back)}${li('หมายเหตุ', o.why)}</ul><div class="fkBt">${poActs(o)}${B('ดูผู้เล่น', { fn: 'poWho', login: o.l })}</div></div>`; };
FN.gdBack = () => { openPanel({ kind: 'god' }); FN.godTab({ tab: 'home' }); };
FN.poWho = m => { openPanel({ kind: 'god' }); FN.gvP({ login: m.login }); };
document.addEventListener('input', e => { if (e.target.id !== 'poQ') return; poQ = e.target.value; const r = $('#poL'); if (!r || !payAdm) return; const p = panel || {}; r.innerHTML = poList(poQ.trim() ? 'all' : p.pf || (payAdm.review ? 'review' : 'all')); bindPanel(r); });

// 📝 asking the players. They tap 1–4, type, or both; what they typed is seen by admins only
const REV_L = ['😞 ไม่ชอบ', '😐 เฉยๆ', '🙂 ดี', '😍 ดีมาก'];
let revList = null, revCur = null;
const revBars = p => `<div class="revBars">${REV_L.map((l, i) => { const n = p.c[i], w = p.total ? Math.round(n * 100 / p.total) : 0;
  return `<div class="rv${p.mine === i + 1 ? ' mine' : ''}"><span class="rl">${l}</span><span class="rt"><span class="rf" style="width:${w}%"></span></span><span class="rn">${n}</span></div>`; }).join('')}<small>โหวตแล้ว ${p.total} คน · เฉลี่ย ${p.avg || '-'} / 4</small></div>`;
const revOpen = p => { revCur = p; openPanel({ kind: 'revans', rn: p.mine || 0 }); };
function revAsk(p) {
  const d = popup(`📝 <span class="bL"><b>แอดมินขอความเห็น</b><br></span>${esc(p.q)}`, [...REV_L.map((l, i) => [l, i > 1 ? 'good' : '', () => send({ t: 'review', op: 'vote', id: p.id, n: i + 1 })]), ['✏️ พิมพ์ตอบ', 'rvTy', () => revOpen(p)]], 120000, 'soft');
  d.classList.add('revAsk'); FX.play('ding');
}
function revShow(p) {
  if (panel?.kind === 'revans') closePanel();
  if (p.sent) return toast('ส่งถึงแอดมินแล้ว ขอบคุณนะ', '📝');
  popup(`📝 ขอบคุณที่รีวิว!<br><b>${esc(p.q)}</b>${revBars(p)}`, [['✏️ พิมพ์บอกเพิ่ม', 'good', () => revOpen(p)], ['ปิด', '', () => { }]], 15000).classList.add('revAsk');
}
function revAnsHtml(p) {
  const r = revCur; if (!r) return '';
  return `<h2>ความเห็นของคุณ</h2><div class="fk rva">${fkName('ความเห็นของคุณ')}<h4>${esc(r.q)}</h4><div class="rvF">${REV_L.map((l, i) => { const [e, ...t] = l.split(' '); return `<button class="${p.rn === i + 1 ? 'on' : ''}" aria-pressed="${p.rn === i + 1}" data-m="${svJ({ fn: 'revPick', n: i + 1 })}"><i>${e}</i><b>${t.join(' ')}</b></button>`; }).join('')}</div>
    <textarea id="revTx" maxlength="300" rows="4" placeholder="ชอบหรือไม่ชอบตรงไหน อยากให้แก้อะไร พิมพ์ได้เลย" aria-label="ความเห็นของคุณ">${esc(r.say || '')}</textarea><p class="fkTip">แอดมินเท่านั้นที่เห็นข้อความนี้</p><div class="fkBt">${B('ส่งความเห็น', { fn: 'revSend' }, 'primary')}</div></div>`;
}
Object.assign(FN, {
  revPick(m) { if (!panel) return; revCur = { ...revCur, say: $('#revTx')?.value || '' }; panel.rn = m.n; FX.play('click'); refreshPanel(true); },
  revSend() { const s = ($('#revTx')?.value || '').trim(), n = panel?.rn || 0; if (!s && !n) return toast('เลือกหน้า หรือพิมพ์ก่อนส่ง', '📝', false); send({ t: 'review', op: 'answer', id: revCur.id, n, s }); },
  revNew() { const e = $('#revQ'), q = e?.value.trim() || ''; if (q.length < 3) return toast('พิมพ์คำถามก่อน', '📝', false); if (!confirm(`ถามผู้เล่นทุกคนเลยไหม?\n${q}`)) return; send({ t: 'review', op: 'new', q }); e.value = ''; e.blur(); },
  revEx(m) { const e = $('#revQ'); if (e) { e.value = m.v; e.focus(); } },
  revOp(m) { if (m.op === 'del' && !confirm('ลบคำถามนี้กับคำตอบทั้งหมด?')) return; send({ t: 'review', op: m.op, id: m.id }); },
});
function revAdmin() {
  const L = revList || [], day = t => new Date(t).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' });
  return `<div class="gvC"><b>ถามใหม่</b><textarea id="revQ" maxlength="120" rows="2" placeholder="เช่น ระบบจัดบ้านใหม่เป็นยังไงบ้าง?" aria-label="คำถาม"></textarea><div class="fkChips">${['อยากให้เพิ่มอะไรในเกม', 'ตรงไหนเล่นแล้วงง', 'อาชีพไหนสนุกที่สุด', 'เครื่องกระตุกบ้างไหม'].map(v => `<button data-m="${svJ({ fn: 'revEx', v })}">${v}</button>`).join('')}</div><div class="fkBt">${B('ถามผู้เล่นทุกคน', { fn: 'revNew' }, 'primary')}</div><small>คนที่ยังไม่ออนไลน์จะเห็นตอนเข้าเกม</small></div>
    ${revList ? L.map((p, i) => { const S = p.says || []; return `<div class="gvC gdR"><em class="${p.open ? 'on' : ''}">${p.open ? 'กำลังถาม' : 'ปิดแล้ว'}</em><h4>${esc(p.q)}</h4><div class="gdRn"><span><b>${p.avg || '–'}</b><small>เต็ม 4</small></span>${revBars(p)}</div>
      <details class="gvD"${i || !S.length ? '' : ' open'}><summary>ข้อความจากผู้เล่น <em>${S.length}</em></summary>${S.map(s => `<div class="gvB"><b data-raw>${esc(s.s)}</b><small>${s.v ? REV_L[s.v - 1] + ' · ' : ''}<button data-m="${svJ({ fn: 'gvP', login: s.l })}" data-raw>${esc(s.n || s.l)}</button> · ${day(s.t)}</small></div>`).join('') || '<p class="fkNo">ยังไม่มีใครพิมพ์</p>'}</details>
      <div class="fkBt">${B(p.open ? 'หยุดถาม' : 'ถามต่อ', { fn: 'revOp', op: 'close', id: p.id })}${B('ลบ', { fn: 'revOp', op: 'del', id: p.id }, 'bad')}</div></div>`; }).join('') || '<p class="fkNo">ยังไม่เคยถามอะไร</p>' : '<p class="fkNo">กำลังโหลด…</p>'}<div class="fkBt gvM">${B('โหลดใหม่', { t: 'review', op: 'list' })}</div>`;
}
