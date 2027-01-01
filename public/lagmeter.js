'use strict';
// 🐌 how smooth the game runs for this player (part of game.js: the server puts this file back at its `//#part lagmeter.js` line; owner, 2 Jan). Counted while walking: pictures a second, late
// pictures, stops. The line: a small question to the server every 15 s. Every few minutes the sums go to the server (server/lagstat.js, no name kept), God → 📊 วัดผล → ความลื่น shows them.
const LG = { last: 0, n: 0, sum: 0, late: 0, stop: 0, ms: [], ask: 0, t0: 0, sent: 0, rtt: 0, wn: 0, ws: 0 };
const LG_EVERY = 300e3, LG_FIRST = 120e3, LG_MIN = 30e3;   // ms between two reports, before the first, ms of walking needed (not pictures: the slowest phones draw few)
addEventListener('visibilitychange', () => { LG.last = LG.ask = 0; });
function lagFrame(t, idle) {
  const d = t - LG.last; LG.last = t; if (d === t || idle || document.hidden || t < 25e3 || !me || me.guest || LD.on) return;
  LG.n++; LG.sum += d; LG.wn++; LG.ws += d; if (d > 55) LG.late++; if (d > 300) LG.stop++;
}
// 🧱 pushing against something for half a second = one bump, kept by the tile that stops you (only counted again after you have moved)
const LGB = { t: 0, map: new Map() };
function lagBump(on, x, y, dt) { const was = LGB.t; LGB.t = on ? was + dt : 0; if (!on || was >= .5 || LGB.t < .5 || areaOf(x, y)?.kind !== 'map') return; const k = Math.floor(x) + ',' + Math.floor(y); if (LGB.map.size < 200 || LGB.map.has(k)) LGB.map.set(k, (LGB.map.get(k) || 0) + 1); }
const lagMid = L => L.length ? [...L].sort((a, b) => a - b)[L.length >> 1] : 0;
function lagPong() { if (!LG.ask) return; LG.ms.push(Math.round(performance.now() - LG.ask)); if (LG.ms.length > 20) LG.ms.shift(); LG.ask = 0; LG.rtt = lagMid(LG.ms.slice(-3)); }
setInterval(() => {
  if (!G || !me || me.guest || document.hidden || !ws || ws.readyState !== 1) { LG.ask = 0; return; }
  const t = performance.now(); LG.t0 ||= t;
  if (!LG.ask) { LG.ask = t; send({ t: 'ping' }); }
  if (LG.sum < LG_MIN || t - (LG.sent || LG.t0) < (LG.sent ? LG_EVERY : LG_FIRST)) return;
  send({ t: 'lag', f: Math.round(1000 * LG.n / LG.sum), s: Math.round(LG.late / LG.n * 100), z: LG.stop, r: lagMid(LG.ms), d: TOUCH_UI || IOS ? IOS ? 'ios' : 'and' : 'pc', w: (navigator.deviceMemory || 8) <= 4 || (navigator.hardwareConcurrency || 8) <= 4 ? 1 : 0, e: FX_LOW || DPR_LOW || AUTO30 ? 1 : 0, b: [...LGB.map].sort((p, q) => q[1] - p[1]).slice(0, 8).map(([k, n]) => [...k.split(',').map(Number), n]) });
  LG.sent = t; LG.n = LG.sum = LG.late = LG.stop = 0; LG.ms = []; LGB.map.clear();
}, 15e3);
// 📊 God → วัดผล → ความลื่น
const LG_D = { and: 'มือถือ Android', 'and-w': 'Android เครื่องเล็ก', ios: 'iPhone, iPad', 'ios-w': 'iPhone, iPad', pc: 'คอมพิวเตอร์', 'pc-w': 'คอมพิวเตอร์ เครื่องเล็ก' };
function gdLag(V, p) {
  if (!V?.all.n) return '<p class="fkNo">ยังไม่มีข้อมูล รอผู้เล่นเดินเล่นสัก 2 นาที</p>';
  const A = V.all, pc = (v, n) => n ? Math.round(v / n * 100) : 0, N = V.day.length, k = p.lk === 'net' ? 1 : 0, today = Math.floor((Date.now() + 7 * 3600e3) / 864e5), [mins, stops, max] = V.sv;
  const box = L => `<div class="gvX gdBx">${L.join('')}</div>`, bar = (l, v, of, x) => `<div class="gdGs"><div><b>${esc(l)}</b><b>ช้า ${pc(v, of)}%</b></div><span class="fkBar"><s style="width:${pc(v, of)}%"></s></span><p>${x}</p></div>`;
  const why = pc(A.dev, A.n) < 5 && pc(A.net, A.n) < 5 ? 'ส่วนใหญ่ลื่นดี' : A.dev >= A.net ? 'ส่วนใหญ่แลคที่เครื่อง' : 'ส่วนใหญ่แลคที่เน็ต';
  return `<div class="gvS gdS3"><span><b>${pc(A.dev, A.n)}%</b><small>เครื่องวาดไม่ทัน</small></span><span><b>${pc(A.net, A.n)}%</b><small>เน็ตช้า</small></span><span><b>${stops} ครั้ง</b><small>เซิร์ฟเวอร์สะดุด</small></span></div>
    ${gvHd(why, `วัด ${A.n.toLocaleString('en-US')} ครั้งใน 7 วัน`)}<div class="fkChips">${[['', 'เครื่องช้า'], ['net', 'เน็ตช้า']].map(([x, n], i) => `<button class="${i === k ? 'on' : ''}" data-m="${svJ({ fn: 'qtab', set: { lk: x } })}">${n}</button>`).join('')}</div>
    ${gdChart(V.day.map(d => d ? d[k] : null), { key: 'ls', sel: p.ls, max: 100, xl: i => asDay(today - N + 1 + i), fmt: v => v + '%' })}
    ${gvHd('เครื่องแบบไหน', '')}${box(V.dev.map(r => bar(LG_D[r.k] || r.k, r.dev, r.n, `${r.fps} ภาพต่อวินาที${r.ms ? ` · เน็ตตอบใน ${r.ms} ms` : ''} · วัด ${r.n} ครั้ง`)))}
    ${V.place.length ? gvHd('ช้าที่ไหน', 'ที่ที่เครื่องวาดไม่ทันบ่อยสุด') + box(V.place.map(r => bar(r.k, r.dev, r.n, `วัด ${r.n} ครั้ง`))) : ''}
    ${V.bump?.length ? gvHd('ชนบ่อยที่ไหน', 'เดินติดเกินครึ่งวินาที') + `<div class="gvX gdBx">${V.bump.map(r => `<div class="gdGs"><div><b>${esc(r.k)}</b><b>${r.n} ครั้ง</b></div><p>ผู้เล่นรายงาน ${r.w} รอบ</p></div>`).join('')}</div>` : ''}
    <p class="fkTip">${A.full ? `ลดภาพให้แล้วแต่ยังช้า ${A.full} จาก ${A.dev} ครั้ง · ` : ''}เซิร์ฟเวอร์ค้างนานสุด ${(max / 1000).toFixed(1)} วินาที ใน ${Math.round(mins / 60)} ชม. · ไม่เก็บชื่อ ไม่นับแอดมิน</p>`;
}
