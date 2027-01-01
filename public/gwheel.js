'use strict';
/* 🎡 the plain wheel: first tab of the gacha window (1 Jan, owner: one free spin a day, then LC). Rules and chances = server/wheel.js; the server says where it stops, this only turns it.
   (part of game.js: the server puts this file back at its `//#part gwheel.js` line) Look = the end of public/css/gacha.css, pictures = tools/wheel_art.py, test tools/gwheel.test.js */
const GW = { ang: 0, busy: 0, html: '', got: null, tap: 0, end: null };   // ang = how far it is turned now (degrees) · got = what the last spin gave
const gwImg = (n, c) => `<img class="${c}" src="assets/gacha/${n}.webp?v=1" alt="" draggable="false">`;
const gwWay = (b, free) => free || !b?.f ? 0 : b.n < GC.wt.max ? GC.wt.cost : -1;   // what the next spin costs; -1 = no more today
const gwChip = x => `<span class="gwC c${x.c}"><span class="gcPic">${gcPic(x.k)}</span><b>${gcText(x)}</b></span>`;
const gcTabs = on => `<div class="gwTabs">${[['w', 'วงล้อธรรมดา', me.gcf], ['m', 'ตู้พรีเมียม', me.inv?.gticket]].map(([k, n, dot]) => `<button class="${k === on ? 'on' : ''}" data-m='{"fn":"qtab","set":{"gk":"${k}","gt":""}}'>${n}${dot ? '<em></em>' : ''}</button>`).join('')}</div>`;
function wheelPanel(p) {
  if (GW.busy && GW.html) return GW.html;   // never drawn again while it turns
  const T = GC.wt, b = GC.m?.g.b; if (!T || !b) return '<h2>ตู้กาชา</h2><div class="sub">กำลังโหลด…</div>';
  const c = gwWay(b, me.gcf), left = c ? Math.max(0, T.max - b.n) : T.max, top = T.mile[T.mile.length - 1].at, next = T.mile.find(x => x.at > b.p), g = GW.got;
  const say = g ? `<div class="gwGot c${Math.max(...g.map(x => x.c))}"><small>ได้รับ</small>${gwChip(g[0])}${g[1] ? `<small>แต้มครบ ${g[1].mile} ได้เพิ่ม</small>${gwChip(g[1])}` : ''}</div>`
    : `<div class="gwGot tip">${c ? c < 0 ? 'วันนี้หมุนครบแล้ว พรุ่งนี้มีหมุนฟรีรออยู่' : `พรุ่งนี้หมุนฟรีได้อีก 1 ครั้ง` : 'วันนี้หมุนฟรี 1 ครั้ง'}</div>`;
  const list = p.gt === 'h'
    ? b.h.length ? `<div class="gcList one">${b.h.map(([t, k, n, m]) => `<div style="--k:${GC_CAP[[...T.prizes, ...T.mile].find(x => x.k === k && x.n === n)?.c ?? 0][1]}"><span class="gcPic">${gcPic(k)}</span><b>${gcText({ k, n })}${m ? ` <small>แต้มครบ ${m}</small>` : ''}</b><em>${new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</em></div>`).join('')}</div>` : '<div class="sub">ยังไม่เคยหมุน</div>'
    : `<div class="gcList">${[...T.prizes].sort((a, x) => x.c - a.c || a.w - x.w).map(x => `<div style="--k:${GC_CAP[x.c][1]}"><span class="gcPic">${gcPic(x.k)}</span><b>${gcText(x)}</b><em>${x.w / 10}%</em></div>`).join('')}</div><div class="sub gcRule">โอกาสเท่าเดิมทุกครั้ง · ฟรีวันละ 1 ครั้ง ต่อไปครั้งละ ${money(T.cost)} ไม่เกินวันละ ${T.max} ครั้ง</div>`;
  return GW.html = `<h2>ตู้กาชา</h2>${gcTabs('w')}<div class="gwBox"><div class="gwTop"><span>วันนี้หมุนได้อีก <b>${left + (c ? 0 : 1)}</b> ครั้ง</span><span class="gwLc"><img src="assets/hud/coin.webp?v=d3" alt=""><b>${Math.floor(me.money).toLocaleString('en-US')}</b></span></div>
    <div class="gwW"><div class="gwD" style="transform:rotate(${GW.ang}deg)">${gwImg('wheel', 'bg')}${T.prizes.map((x, i) => `<span class="gwP${i % 2 ? ' d' : ''}" style="--a:${i * 45}deg"><span class="gcPic">${gcPic(x.k)}</span><b>${x.k === 'm' ? x.n.toLocaleString('en-US') : x.n > 1 ? 'x' + x.n : ''}</b></span>`).join('')}</div>
      ${gwImg('pointer', 'pt')}<button class="gwGo${c < 0 ? ' off' : ''}" data-m='{"fn":"gwSpin"}'>${gwImg('hub', 'bg')}<b>${c < 0 ? 'พรุ่งนี้' : 'หมุน'}</b>${c < 0 ? '' : `<small>${c ? c.toLocaleString('en-US') : 'ฟรี'}</small>`}</button></div>${say}
    <div class="gwM"><span>แต้มสะสม <b>${b.p}</b>/${top}${next ? ` · อีก <b>${next.at - b.p}</b> ครั้งได้ ${gcText(next)}` : ''}</span><s><u style="width:${b.p / top * 100}%"></u></s><div>${T.mile.map(x => `<i class="${b.p >= x.at ? 'ok' : ''}" style="left:${x.at / top * 100}%"><span class="gcPic">${gcPic(x.k)}</span><small>${x.at}</small></i>`).join('')}</div></div></div>
    <div class="tabs">${B('ของในวงล้อ', { fn: 'qtab', set: { gt: '' } }, p.gt === 'h' ? '' : 'primary')}${B('ที่ได้ล่าสุด', { fn: 'qtab', set: { gt: 'h' } }, p.gt === 'h' ? 'primary' : '')}</div>${list}`;
}
FN.gwSpin = () => {
  if (GW.busy) return GW.end?.();   // a tap while it turns = straight to the prize
  const t = performance.now(), c = gwWay(GC.m.g.b, me.gcf); if (t - GW.tap < 900) return;
  if (c < 0) return toast('วันนี้หมุนครบแล้ว พรุ่งนี้มีหมุนฟรีรออยู่', '🎡', false);
  GW.tap = t; send({ t: 'gacha', op: 'spin' });
};
// the server has said where: about five turns, slower and slower, a click at every line; then the prize
function gwTurn(m) {
  const from = GW.ang, rest = -m.spin.i * 45 + (Math.random() - .5) * 30 - from, to = from + 360 * (ECO ? 2 : 5) + (rest % 360 + 360) % 360, ms = ECO ? 1600 : 4200, t0 = performance.now(); let line = Math.floor((from + 22.5) / 45), raf = 0;
  GW.busy = 1; GW.got = null; me.gcf = 0;
  const end = () => {
    if (!GW.busy) return; cancelAnimationFrame(raf); clearTimeout(late); GW.ang = to % 360; GW.busy = 0; GW.end = null; GW.got = m.spin.got; GC.m = m;
    const best = Math.max(...m.spin.got.map(x => x.c)); FX.play(best > 2 ? 'legend' : best > 1 ? 'chime' : best ? 'pop' : 'coin');
    if (panel?.kind === 'gacha' && panel.gk === 'w') refreshPanel(true); else toast('วงล้อ: ได้' + m.spin.got.map(x => gcText(x)).join(' + '), '🎡');
  }, late = setTimeout(end, ms + 400);   // (also when the page stands still or the window was closed)
  const step = t => {
    const u = Math.min(1, (t - t0) / ms), a = from + (to - from) * (1 - (1 - u) ** 3.2), d = document.querySelector('#panelBody .gwD'); if (!d || u >= 1) return end();
    d.style.transform = `rotate(${a}deg)`; const n = Math.floor((a + 22.5) / 45); if (n !== line) { line = n; FX.play('reel', .35); d.parentElement.querySelector('.pt').animate?.([{ transform: 'rotate(-14deg)' }, { transform: 'none' }], 110); }
    raf = requestAnimationFrame(step);
  };
  const say = document.querySelector('#panelBody .gwGot'); if (say) { say.className = 'gwGot tip'; say.textContent = '…'; }
  setTimeout(() => GW.busy && (GW.end = end), 500); raf = requestAnimationFrame(step);
}
// "วันนี้": while today's free spin waits
const gwRow = () => me.gcf && gcOn() && !nbQuiet() ? fkRow('<img src="assets/gacha/wheel.webp?v=1" alt="">', 'วงล้อวันนี้หมุนฟรี', 'วันละ 1 ครั้ง ลุ้นไข่สัตว์เลี้ยงกับตั๋วพรีเมียม', { fn: 'gacha', gk: 'w' }) : '';
