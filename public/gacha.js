'use strict';
// 🎱 the gacha machine (part of game.js: the server puts it back in place, see server/static.js). server/gacha.js decides and keeps everything; this only shows it.
// Art: assets/gacha + phone tile, cut by tools/cut_gacha.py. FN.gacha() opens the window, gachaMsg(m) takes what the server says, gcShow(res) plays the capsules.
const GC_V = 2, GC = { m: null, tb: null, tap: 0 };   // m = the last state from the server, tb = prizes + chances (sent once)
const GC_CAP = [['แคปซูลเทา', '#aeb6bd'], ['แคปซูลน้ำเงิน', '#7fa8e6'], ['รางวัลรอง', '#cf9cea'], ['รางวัลใหญ่', '#ffd257']];
const gcOn = () => !!(G?.gacha || me?.admin);   // admins only until one of them opens it for everyone
const gcImg = (n, c = '') => `<img class="${c}" src="assets/gacha/${n}.webp?v=${GC_V}" alt="">`;
const gcMach = c => `<div class="gcMach ${c}">${gcImg('machine')}${gcImg('crank', 'crank')}</div>`;
const gcSplit = k => { const [t, id] = k.split(':'); return { t, id }; };
const gcName = k => { const { t, id } = gcSplit(k); return t === 'w' ? 'ปีกนางฟ้า' : t === 'o' ? ofName(G.outfitDefs[id]) : t === 'p' ? G.pets[id]?.name : t === 'v' ? G.shop.vehicles[id]?.name : t === 'i' ? G.items[id]?.name : t === 's' ? 'ดาว' : ''; };
const gcRar = k => { const { t, id } = gcSplit(k); return t === 'o' ? G.outfitDefs[id]?.rar : 0; };   // the outfit above ตำนาน
const gcText = r => r.k === 'm' ? `${r.n.toLocaleString()} LC` : `${esc(tr(gcName(r.k) || ''))}${r.n > 1 || r.k === 's' ? ` ×${r.n}` : ''}`;
function gcPic(k, big) {   // drawn by bindPanel (wings, outfits on your own character, pets, cars). big = pixels: the outfit sharp, with its light and effect, alive
  const { t, id } = gcSplit(k);
  return t === 'w' ? '<canvas data-wing="pic" width="170" height="140"></canvas>' : t === 'o' ? big ? `<canvas data-wear="${id}" width="${big}" height="${big}"></canvas>` : `<canvas data-of="${id}" width="72" height="96"></canvas>` : t === 'p' ? `<canvas data-pet="${id}" width="168" height="168"></canvas>`
    : t === 'v' ? `<canvas class="fspr" data-spr="w_${id}_s" width="150" height="150"></canvas>` : t === 'i' ? itemIco(id, 40, 40) : t === 's' ? gcImg('star') : '<img src="assets/hud/coin.webp?v=d3" alt="">';
}
const gcPay = n => { const tk = me.inv?.gticket || 0; return tk >= n ? { tk } : { gem: n === 10 ? GC.tb.cost10 : GC.tb.cost }; };
const gcGo = (n, again) => { const p = gcPay(n); return `<button class="gcGo n${n}" data-m='{"fn":"gcSpin","n":${n}}'><b>${again ? `หมุนอีก ${n} ครั้ง` : `หมุน ${n} ครั้ง`}</b><span>${p.tk ? gcImg('ticket') + `ใช้ตั๋ว ${n} ใบ (มี ${p.tk})` : `💎${p.gem}`}</span>${n === 10 && !p.tk ? '<i>ลด 10%</i>' : ''}</button>`; };
function gachaPanel(p) {
  if (p.gk === 'w') return wheelPanel(p);   // 🎡 gwheel.js
  const M = GC.m, T = GC.tb; if (!M || !T) return '<h2>ตู้กาชา</h2><div class="sub">กำลังโหลด…</div>';
  const g = M.g, own = new Set(M.own), pc = w => `${w / 10}%`, sum = c => pc(T.prizes.reduce((t, x) => t + (x.c === c ? x.w : 0), 0));
  const head = c => `<div class="gcH" style="--k:${GC_CAP[c][1]}"><i class="gcCap" style="--c:${c}"></i><b>${GC_CAP[c][0]}</b><em>${sum(c)}</em></div>`;
  const top = T.prizes[0], swap = x => B(gcImg('star') + `แลก ${x.st}`, { fn: 'gcSwap', k: x.k }, g.s >= x.st ? 'primary' : '', g.s < x.st), only = k => gcSplit(k).t === 'p' && G.pets[gcSplit(k).id]?.adm;
  const card = (x, foot) => { const has = own.has(x.k); return `<div class="gcBig c${x.c}${has ? ' has' : ''}">${only(x.k) ? '<i class="only">เฉพาะตู้นี้</i>' : ''}<span class="gcPic">${gcPic(x.k, 300)}</span><small>${esc(gcName(x.k))}</small>${has ? '<span class="tag">มีแล้ว ✓</span>' : foot(x)}</div>`; };
  const mask = T.prizes.find(x => x.k === 'o:' + MASK_OF), rest = T.prizes.filter(x => x.c === 3 && x !== top && x !== mask), row = (c, L) => `<div class="gcList" style="--k:${GC_CAP[c][1]}">${L.map(x => `<div><span class="gcPic">${gcPic(x.k)}</span><b>${gcText(x)}</b><em>${pc(x.w)}</em></div>`).join('')}</div>`;
  const list = p.gt === 'h'
    ? g.h.length ? `<div class="gcList one">${g.h.map(([t, k, n, d]) => { const x = T.prizes.find(q => q.k === k && q.n === n); return `<div style="--k:${GC_CAP[x?.c ?? 0][1]}"><span class="gcPic">${gcPic(k)}</span><b>${gcText({ k, n })}${d ? ` <small>มีแล้ว ได้ดาว ×${d}</small>` : ''}</b><em>${new Date(t).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</em></div>`; }).join('')}</div>` : '<div class="sub">ยังไม่เคยหมุน</div>'
    : `${head(3)}<div class="sub">ชิ้นละ 0.1% · ได้ซ้ำเปลี่ยนเป็นดาว ×${top.dup} · ดาวครบ ${T.stars} แลกชิ้นที่อยากได้ (ปีก ${top.st})</div>
      ${mask ? `<div class="gcTop mask"><canvas data-wear="${MASK_OF}" width="460" height="420"></canvas><div><span class="rtag r9">${RAR[9]}</span><b>${esc(gcName(mask.k))}</b><small>${MASK_TX}</small><div class="gcTopB">${own.has(mask.k) ? '<span class="tag">มีแล้ว ✓</span>' : swap(mask)}</div></div></div>` : ''}<div class="gcGold">${rest.map(x => card(x, swap)).join('')}</div>
      ${head(2)}<div class="sub">ชุดละ ${pc(T.prizes.find(x => x.c === 2).w)} · ได้ซ้ำเปลี่ยนเป็นดาว ×${T.prizes.find(x => x.c === 2).dup}</div><div class="gcGold two">${T.prizes.filter(x => x.c === 2 && x.dup).map(x => card(x, () => '')).join('')}</div>${row(2, T.prizes.filter(x => x.c === 2 && !x.dup))}
      ${[1, 0].map(c => head(c) + row(c, T.prizes.filter(x => x.c === c))).join('')}
      <div class="sub gcRule">โอกาสเท่าเดิมทุกครั้ง · ไม่ได้รางวัลใหญ่ ${T.sure - 1} ครั้งติด ครั้งที่ ${T.sure} ได้แน่นอน (เฉลี่ยราว ${T.avg} ครั้งต่อชิ้น) · ของในตู้แลกเป็นเงินจริงไม่ได้</div>`;
  return `<h2>ตู้กาชา</h2>${gcTabs('m')}<div class="gcHead"><div class="gcTop"><div><i>รางวัลใหญ่สุด</i><b>ปีกนางฟ้า</b><small>โอกาส ${pc(top.w)}</small><div class="gcTopB">${(me.wgs || []).includes('angel') ? wingBtn() : swap(top)}${me.wgo ? '' : B('👀 ลองใส่', { fn: 'tryWings' })}</div></div><canvas data-wing="me" width="560" height="400"></canvas></div>
    <div class="gcHero">${gcMach('')}<div class="gcSide">
      <button class="gcGem" data-m='{"fn":"openTopup"}'>💎<b>${me.gemInf ? '∞' : (me.gems || 0).toLocaleString('en-US')}</b>${G.pay ? '<i>+</i>' : ''}</button>
      <div class="gcSure"><span>รางวัลใหญ่แน่นอนในอีก <b>${T.sure - g.p}</b> ครั้ง</span><s><u style="width:${g.p / T.sure * 100}%"></u></s></div>
      <div class="gcSure st"><span>${gcImg('star')}<b>${g.s}</b>/${T.stars} แลกรางวัลใหญ่</span><s><u style="width:${Math.min(100, g.s / T.stars * 100)}%"></u></s></div>
      ${gcGo(1)}${gcGo(10)}</div></div></div>
    <div class="tabs">${B('🎁 ของในตู้', { fn: 'qtab', set: { gt: '' } }, p.gt === 'h' ? '' : 'primary')}${B('📜 ที่ได้ล่าสุด', { fn: 'qtab', set: { gt: 'h' } }, p.gt === 'h' ? 'primary' : '')}</div>${list}
    ${me.admin ? `<div class="setRow"><span><b>${M.on ? '🟢 เปิดให้ผู้เล่นทุกคนแล้ว' : '🔒 ตอนนี้เห็นเฉพาะแอดมิน'}</b><small>${M.on ? 'ปิดได้ทุกเมื่อ ดาวและตัวนับของผู้เล่นไม่หาย' : 'กดเปิดแล้วทุกคนได้จดหมายพร้อมตั๋วฟรี 1 ใบ'}</small></span>${B(M.on ? 'ปิดตู้' : 'เปิดให้ทุกคน', { fn: 'gcOpen' }, M.on ? 'warn' : 'good')}</div>` : ''}`;
}
// 💎 the big card on top of the diamond shop
const gcCard = () => { const n = me.inv?.gticket || 0; return gcOn() ? `<button class="dsTop gc" data-m='{"fn":"gacha"}'><span class="dsPic"><canvas data-wing="me" width="560" height="400"></canvas>${gcImg('machine')}</span><span class="dsTx"><b>ตู้กาชา</b><strong>ลุ้นปีกนางฟ้า</strong><small>${n ? `มีตั๋วฟรี ${n} ใบ` : 'ชุดหน้ากากยิ้ม สัตว์เลี้ยงอวกาศ'}</small></span><span class="dsPz">${n ? 'หมุนฟรี' : 'ไปหมุน'}</span></button>` : ''; };
// 🏆 somebody in town got a big one (the server says it when their capsules are open): the prize, who, and a way to the machine. One at a time, after an open window closes, never older than a minute
function gcNews(m) {
  if (m.id === myId || !gcOn() || nbQuiet() || (me.blk || []).includes(m.n) || STG.q.some(q => q.el.classList.contains('gcNews'))) return;
  const d = document.createElement('div'), t = Date.now(), top = m.k === 'w:angel'; d.className = 'gcNews' + (top ? ' top' : '');
  d.innerHTML = `<span class="gcPic">${gcPic(m.k, 160)}</span><span class="tx"><b>${esc(m.n)}</b><small>${top ? `ได้${esc(gcName(m.k))} รางวัลใหญ่สุดของตู้กาชา!` : `ได้${esc(gcName(m.k))}จากตู้กาชา!`}</small>${gcRar(m.k) ? `<span class="rtag r9">${RAR[9]}</span>` : ''}</span><button type="button">ไปที่ตู้</button>`;
  d.querySelector('button').onclick = () => { stgEnd(); FX.play('click'); FN.gacha(); };
  stage(d, 7000, { low: true, shapes: ['', 'slim', 'thin'], show: el => { if (Date.now() - t > 6e4) return stgEnd(); bindPanel(el); FX.play('chime'); } });
}
// 🕊️ the wings, once they are yours: on / off, and their row in the wardrobe and the aura window (there also before: where to win them)
const wingBtn = () => B(me.wgo ? 'เก็บปีก' : '🕊️ กางปีก', { t: 'wings', id: 'angel' }, me.wgo ? '' : 'primary');
const wingRow = all => { const has = (me.wgs || []).includes('angel'); return has || all && gcOn() ? `<div class="gcTop row"><div><b>ปีกนางฟ้า</b><small>${has ? 'เดินแล้วลอยเหนือพื้น ขนนกโปรยตามทาง' : 'รางวัลใหญ่สุดในตู้กาชา'}</small><div class="gcTopB">${has ? wingBtn() : B('🎱 ไปตู้กาชา', { fn: 'gacha' }, 'primary')}${me.wgo ? '' : B('👀 ลองใส่', { fn: 'tryWings' })}</div></div><canvas data-wing="me" width="560" height="400"></canvas></div>` : ''; };
function gcSpin(n) {
  const t = performance.now(); if (t - GC.tap < 900) return;
  const p = gcPay(n);
  if (p.gem && !me.gemInf && (me.gems || 0) < p.gem) { document.querySelector('.gcPop')?.remove(); return popup(`เพชรไม่พอ ต้องใช้ 💎${p.gem} (มี 💎${me.gems || 0})`, [...(G.pay ? [['💎 เติมเพชร', 'primary', () => FN.openTopup()]] : []), ['ไว้ก่อน', '', () => { }]]); }
  GC.tap = t; FX.play('reel', .4); document.querySelectorAll('#panelBody .gcMach').forEach(e => { e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }); send({ t: 'gacha', op: 'pull', n });
}
FN.gcSpin = m => gcSpin(m.n);
FN.gacha = m => { send({ t: 'gacha', op: 'look' }); GW.got = null; openPanel({ kind: 'gacha', gk: m?.gk || 'm' }); };   // gk: w the plain wheel, m the machine
FN.mailGo = m => { if (!mailList.find(x => x.id === m.id)?.got) send({ t: 'mailclaim', id: m.id }); FN.gacha(); };   // the opening letter: takes its ticket and goes to the machine
FN.gcSwap = m => popup(`ใช้ดาว ${GC.tb.prizes.find(x => x.k === m.k).st} ดวง แลก <b>${esc(tr(gcName(m.k)))}</b> ไหม?`, [['แลกเลย', 'primary', () => send({ t: 'gacha', op: 'swap', k: m.k })], ['ไว้ก่อน', '', () => { }]]);
FN.gcOpen = () => { if (confirm(GC.m.on ? 'ปิดตู้กาชา ให้เห็นเฉพาะแอดมินไหม?' : 'เปิดตู้กาชาให้ผู้เล่นทุกคนเลยไหม? ทุกคนจะได้จดหมายพร้อมตั๋วหมุนฟรี 1 ใบ (แจกครั้งเดียวต่อคน)')) send({ t: 'gacha', op: 'on', v: GC.m.on ? 0 : 1 }); };
function gachaMsg(m) {
  G.gacha = m.on; if (m.tb) GC.tb = m.tb; if (m.wt) GC.wt = m.wt;
  if (!m.g) { if (GC.m) GC.m.on = m.on; if (panel?.kind === 'gacha' && !gcOn()) return closePanel(); return refreshPanel(true); }   // only the switch was turned
  if (m.res) return gcShow(m);
  if (m.spin) return gwTurn(m);
  GC.m = m; if (panel?.kind === 'gacha') refreshPanel(true);
}
// the capsules: the handle turns, they fall out, open one after another (gold last to breathe), then what you got and what next. A tap anywhere skips to the end.
function gcShow(m) {
  document.querySelector('.gcPop')?.remove();
  const res = m.res, one = res.length === 1, isO = r => r.c === 2 && r.k[0] === 'o', jack = res.some(r => r.k === 'w:angel' && !r.d), d = document.createElement('div'), T = []; let done = 0, ms = 0;
  const at = (after, f) => { ms += after; T.push(setTimeout(() => { if (d.isConnected) f(); }, ms)); };
  d.className = 'hatchPop gcPop';
  d.innerHTML = `<div class="gcStage">${gcMach('big go')}<div class="gcRow ${one ? 'n1' : 'n10'}">${res.map(r => `<div class="gcCell c${r.c}${r.c === 3 ? ' gold' : ''}" style="--c:${r.c};--k:${GC_CAP[r.c][1]}"><i class="ray"></i><i class="gcCap"></i><i class="gcCap up"></i><i class="gcCap lo"></i><span class="gcPic">${gcPic(r.k, one ? 460 : 180)}</span>${r.k === 'm' ? `<b>${r.n >= 1000 ? r.n / 1000 + 'k' : r.n}</b>` : r.n > 1 || r.k === 's' ? `<b>×${r.n}</b>` : ''}${r.d ? '<b class="dup">ซ้ำ</b>' : ''}</div>`).join('')}</div><div class="gcEnd"></div></div><small class="gcSkip">แตะเพื่อข้าม</small>`;
  document.body.appendChild(d); bindPanel(d);
  const cells = [...d.querySelectorAll('.gcCell')], open = i => { if (cells[i].classList.contains('open')) return; cells[i].classList.add('in', 'open'); return res[i].c; };
  const end = () => {
    if (done) return; done = 1; T.forEach(clearTimeout); d.classList.add('fell'); cells.forEach((_, i) => open(i)); d.classList.add('end'); setTimeout(() => d.classList.add('ok'), 450);   // the tap that skips must not press a button that just came up
    GC.m = m; if (panel?.kind === 'gacha') refreshPanel(true);
    // gold first, then the outfits of the second row; in a ten they take the place of the ten capsules, large
    const win = res.filter(r => r.c === 3 || isO(r) && (one || !r.d)).sort((a, b) => b.c - a.c || (b.k[0] === 'w') - (a.k[0] === 'w')), pics = win.filter(r => !r.d), L = new Map(); for (const r of res) if (!win.includes(r)) { const o = L.get(r.k); if (o) { o.n += r.n; if (r.d) o.d += r.d; } else L.set(r.k, { ...r }); }
    if (jack || !one && pics.length) d.classList.add('top'); if (jack) { d.classList.add('flash'); FX.play('levelup'); }
    const use = pics[0], u = use && gcSplit(use.k), box = d.querySelector('.gcEnd');
    box.innerHTML = `${win.length ? `<div class="gcWins n${Math.min(4, pics.length)}">${win.map(r => { const w = r.k[0] === 'w' && !r.d, big = !w && !one && !r.d; return `<div class="gcWin c${r.c}${r.d ? '' : ' got'}${w ? ' jack' : big ? ' big' : ''}" style="--k:${GC_CAP[r.c][1]}">${w ? '<canvas data-wing="me" width="760" height="560"></canvas>' : big ? `<span class="gcPic">${gcPic(r.k, 460)}</span>` : ''}<small>${r.d ? `มีแล้ว เปลี่ยนเป็นดาว ×${r.d}` : w ? 'รางวัลใหญ่สุด!' : gcRar(r.k) ? `<span class="rtag r9">${RAR[9]}</span>` : r.c === 2 ? 'รางวัลรอง!' : 'รางวัลใหญ่!'}</small><b>${gcText(r)}</b></div>`; }).join('')}</div>` : ''}${one && L.size ? `<div class="gcWin one got c${res[0].c}" style="--k:${GC_CAP[res[0].c][1]}"><small>${GC_CAP[res[0].c][0]}</small><b>${gcText(res[0])}</b></div>` : L.size ? `<p>${[...L.values()].sort((a, b) => b.c - a.c).map(r => `<span class="c${r.c}" style="--k:${GC_CAP[r.c][1]}">${r.d ? `${esc(tr(gcName(r.k)))} ซ้ำ → ดาว ×${r.d}` : gcText(r)}</span>`).join('')}</p>` : ''}
      <div class="gcBtn">${u ? `<button class="use">${{ w: '🕊️ กางปีกเลย', o: '👕 ใส่เลย', p: '🐾 พาเดินเลย', v: '🛵 ขึ้นขี่เลย' }[u.t]}</button>` : ''}<button class="ok">ตกลง</button>${gcGo(one ? 1 : 10, 1)}</div>`;
    bindPanel(box); const shut = () => { d.remove(); FX.play('close'); };
    box.querySelector('.ok').onclick = shut; box.querySelector('.gcGo').onclick = () => gcSpin(one ? 1 : 10);
    if (u) box.querySelector('.use').onclick = () => { send(u.t === 'w' ? { t: 'wings', id: u.id } : u.t === 'o' ? { t: 'look', outfit: u.id } : u.t === 'p' ? { t: 'pet.call', id: u.id } : { t: 'ride', v: u.id, on: 1 }); d.remove(); closePanel(); };
  };
  d.onclick = () => { if (!done && ms) { end(); FX.play(res.some(r => r.c === 3) ? 'legend' : 'pop'); } };
  for (let i = 0; i < 7; i++) at(110, () => FX.play('reel', .5));
  at(120, () => { d.classList.add('fell'); });
  cells.forEach((c, i) => at(one ? 60 : 80, () => { c.classList.add('in'); setTimeout(() => FX.play(i % 3 ? 'pop' : 'plop'), 260); }));
  at(one ? 700 : 620, () => { if (one && res[0].c > 1) cells[0].classList.add('shake'); });
  if (one && res[0].c > 1) at(700, () => { });
  cells.forEach((c, i) => { if (!one && res[i].c === 3) at(420, () => { c.classList.add('shake'); }); at(one ? 60 : res[i].c === 3 ? 620 : 170, () => { const k = open(i); FX.play(k === 3 ? 'legend' : k === 2 ? 'chime' : 'pop'); }); if (!one && res[i].c === 3) at(500, () => { }); });
  at(one ? 650 : 500, end);
}
