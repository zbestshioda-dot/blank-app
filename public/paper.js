// 📰 the town paper, a real front page: the masthead (the game's own logo on sun rays), a player's gold-framed line, the story of the day with its picture
// (a photo of the place, cut by tools/cut_paper.py, the people of the story drawn in front of it), the three richest on a podium, yesterday's other news,
// the players' small ads with their faces, and a desk where you write one and see it printed while you type. Rules: server/paper.js
const NP_PIC = {   // kind of news → its picture + one line under the headline
  '🎬': ['square', 'ลานน้ำพุกลางเมือง ที่ตั้งของรถเข็นมื้อดึก'], '💍': ['wed', 'ทั้งเมืองร่วมยินดีกับคู่ใหม่ ขอให้รักกันนานๆ'], '👶': ['home', 'บ้านหลังนี้มีสมาชิกใหม่แล้ว'], '🏗️': ['home', 'ผลงานจากเงินลงขันของชาวเมือง'], '🗺️': ['gang', 'สมาชิกแก๊งทำงานในย่านนี้ได้เงินเพิ่ม 5%'],
  '🌅': ['rift', 'ชาวเมืองรวมพลังกันที่น้ำพุจนฟ้าสว่าง'], '🤝': ['square', 'ขอบคุณทุกคนที่ช่วยงานเมืองเมื่อวาน'], '🚌': ['bus', 'รถเมล์สาย 99 โผล่มารับผู้โดยสารกลางดึกอีกครั้ง'], '💘': ['fair', 'คู่รักคู่ใหม่ล่าสุดของเมือง'],
  '🏮': ['mark', 'ของดีในตลาดนัดมีจำกัด ใครมาก่อนได้ก่อน'], '🏢': ['condo', 'ยินดีต้อนรับเพื่อนบ้านใหม่'], '🪑': ['square', 'เดินผ่านเมื่อไหร่ก็เห็นชื่อทุกครั้ง']
};
const NP_DAY = [['sea', 'ประภาคารปลายสะพานปลา'], ['fair', 'ชิงช้าสวรรค์ที่สวนสนุก'], ['temple', 'ลานวัด Lifetown ยามเช้า'], ['lake', 'เรือหงส์กลางบึง'], ['mark', 'ตลาดกลางตั้งแผงแต่เช้า'], ['square', 'น้ำพุกลางจัตุรัส'], ['home', 'บ้านพักนายกเมือง']];   // a quiet day: the picture of the day
const npIco = x => Object.keys(NP_PIC).find(e => x.startsWith(e)) || '', npBare = x => x.replace(/^[^\p{L}\p{N}"“'(]+/u, ''), npLen = x => x.replace(/\p{M}/gu, '').length;
const npT = x => window.tr?.(x) ?? x;   // the whole line at once: in English the names sit inside it
const npNames = (x, who) => who.reduce((h, w) => h.replace(esc(w.n), `<b>${esc(w.n)}</b>`), esc(npT(x)));
const npDoll = (ch, z = 'b') => `<canvas class="npDo" data-np="${esc(JSON.stringify([z, ch ? [ch] : []]))}"></canvas>`;   // z: b = whole body, h = the head up close, p = people in the picture
const npAd = a => `<div class="npAd ${a.gold ? 'gd' : ''} ${panel?.npn === a.t ? 'nw' : ''}">${npDoll(a.ch, 'h')}<div data-raw><p>${esc(a.text)}</p><b>${esc(a.by)}</b></div></div>`;
function npDesk() {   // ✍️ the desk: pick small or gold, type, see it printed
  const g = panel.npg ? 1 : 0, t = panel.npt || '', lack = g ? (me.gemInf ? 0 : 20 - (me.gems || 0)) : 2000 - (me.money || 0), my = { g: me.gender, lk: me.look, of: P.get(myId)?.of };
  const k = (v, nm, pr, tx) => `<button class="npK ${g === v ? 'on' : ''} ${v ? 'gd' : ''}" data-m="${esc(JSON.stringify({ fn: 'npKind', g: v }))}"><b>${nm}</b><i>${tx}</i><span>${pr}</span></button>`;
  return `<div class="npDesk"><div class="npKs">${k(0, 'ประกาศเล็ก', '2,000 LC', 'ลงหน้าประกาศ')}${k(1, 'พาดหัวกรอบทอง', '💎20', 'ขึ้นหน้าหนึ่ง')}</div>
    <textarea id="npTx" rows="2" maxlength="80" placeholder="เช่น รับเพื่อนเข้าแก๊ง นัดเจอที่น้ำพุ 2 ทุ่ม">${esc(t)}</textarea><div class="npCt"><span>ตัวอย่างที่จะพิมพ์</span><span id="npCt">${t.length}/80</span></div>
    <div id="npPv">${npAd({ gold: g, by: me.name, text: t || npT('ข้อความของคุณ'), ch: my })}</div>
    <div class="npRow"><button class="npB no" data-m="${esc(JSON.stringify({ fn: 'npWrite' }))}">ยกเลิก</button><button class="npB" data-m="${esc(JSON.stringify({ fn: 'npPost' }))}" ${lack > 0 ? 'disabled' : ''}>${lack > 0 ? (g ? `ขาดอีก 💎${lack}` : `ขาดเงินสดอีก ${money(lack)}`) : `ลงประกาศ ${g ? '💎20' : '2,000 LC'}`}</button></div></div>`;
}
function paperPanel() {
  const p = PAPER; if (!p) return '<h2>📰 ข่าวเมือง</h2><div class="sub">กำลังโหลด...</div>';
  const top = p.top ?? -1, L = p.items[top], who = p.who || [], day = NP_DAY[Math.round(Date.parse(p.d) / 864e5) % NP_DAY.length], [pic, deck] = L ? NP_PIC[npIco(L)] || ['square', ''] : [day[0], 'วันนี้มาสร้างข่าวกันเถอะ!'];
  const head = L ? npBare(L) : 'เมื่อวานเมืองเงียบสงบ', n = npLen(head), gold = p.ads.filter(a => a.gold).reverse(), ads = p.ads.filter(a => !a.gold).reverse(), rest = p.items.filter((x, i) => i !== top).reverse(), e = me.econ;
  const date = new Date(p.d + 'T12:00:00Z').toLocaleDateString(window.LT_LANG === 'en' ? 'en-GB' : 'th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const d = e ? e.next - e.litre : 0, sec = (c, t, h) => `<section class="${c}"><h4>${t}</h4>${h}</section>`, go = (t, m) => `<button class="npB sm" data-m="${esc(JSON.stringify(m))}">${t}</button>`;
  const pod = i => p.rich[i] ? `<li class="r${i + 1}">${npDoll(p.rich[i][2])}<span class="npSt">${i + 1}</span><b data-raw>${esc(p.rich[i][0])}</b><i>${money(p.rich[i][1])}</i></li>` : '';
  return `<div class="npPage"><header class="npHead"><span class="npFree"><b>ฟรี</b>ทุกเช้า</span><img class="npLogo" src="assets/login/logo.webp?v=9" alt="Lifetown"><p>หนังสือพิมพ์ของชาวเมือง</p></header>
    <div class="npStrip"><b>${date}</b>${e ? `<span>น้ำมันลิตรละ ${e.litre.toFixed(2)} LC${Math.abs(d) < .05 ? '' : `<u class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? 'พรุ่งนี้ขึ้น' : 'พรุ่งนี้ลง'} ${Math.abs(d).toFixed(2)}</u>`}</span><span>${e.mood === 'boom' ? 'เศรษฐกิจคึกคัก' : e.mood === 'slow' ? 'เศรษฐกิจซบเซา ภาษีลดครึ่ง' : 'เศรษฐกิจปกติ'}</span>` : ''}</div>
    ${gold[0] ? npAd(gold[0]) : ''}
    <div class="npCols"><div class="npMain"><article class="npLead"><h3 class="${n > 48 ? 's4' : n > 30 ? 's3' : n > 18 ? 's2' : 's1'}">${npNames(head, who)}</h3>${deck ? `<p class="npDeck">${deck}</p>` : ''}
      <figure><div class="npPh" style="background-image:url(assets/paper/${pic}.webp?v=1)">${who.length ? `<canvas class="npIn" data-np="${esc(JSON.stringify(['p', who]))}"></canvas>` : ''}</div>${L ? '' : `<figcaption>ภาพประจำวัน: <span>${day[1]}</span></figcaption>`}</figure></article>
      ${rest.length ? sec('npNews', 'ข่าวเมื่อวาน', `<ul>${rest.map(x => `<li><i>${npIco(x) || '📰'}</i><span>${esc(npBare(x))}</span></li>`).join('')}</ul>`) : ''}</div>
      <div class="npSide">${p.rich.length ? sec('npRich', 'เศรษฐีประจำเมือง', `<ol>${pod(1)}${pod(0)}${pod(2)}</ol>`) : ''}
      ${p.bday.length ? sec('npBd', 'วันเกิดวันนี้', p.bday.map(b => `<div class="npBo">${folkFace({ name: b }, 58)}<div><b>${esc(b)}</b><p>ให้ของขวัญวันนี้ได้ความสนิท x2</p></div></div>`).join('')) : ''}</div>
    ${sec('npAds', 'ประกาศจากชาวเมือง', `<div class="npAg">${gold.slice(1).map(npAd).join('')}${ads.map(npAd).join('')}${panel?.npw ? '' : `<button class="npAd add" data-m="${esc(JSON.stringify({ fn: 'npWrite' }))}"><i>✏️</i><div><p>ลงประกาศของคุณ</p><b>เริ่มที่ 2,000 LC</b></div></button>`}</div>${panel?.npw ? npDesk() : ''}`)}
    <div class="npCou"><div class="npCo"><img src="assets/lbi/lantern.webp?v=1" alt=""><div><b>ตลาดนัดหน้าศาลาประชาคม</b><p>ทุกวัน 12:00–13:00 และ 21:00–22:00 ของมีจำกัด</p>${go('นำทาง', { fn: 'guide', key: 'square' })}</div></div>
      <div class="npCo"><img src="assets/bld/ad_bench.webp" alt=""><div><b>ม้านั่งที่มีชื่อคุณ</b><p>ทุกคนที่เดินผ่านจะเห็นชื่อคุณลอยอยู่บนม้านั่ง</p>${go('จองม้านั่ง', { fn: 'openSpon' })}</div></div></div></div></div>`;
}
function npDraw(c) {   // people of the paper, on their own small canvas (as sharp as the screen)
  const [z, L] = JSON.parse(c.dataset.np); if (!L.length || !c.isConnected) return;
  const need = L.map(q => !q.of || svChar(OUTFIT_SHEET[q.of] || q.of, q.g));
  if (!chImg || !CH_ATLAS || need.some(x => !x)) return setTimeout(npDraw, 250, c);
  const W = c.clientWidth, H = c.clientHeight, R = Math.min(3, devicePixelRatio || 1); if (!W) return;
  c.width = W * R; c.height = H * R; const g = c.getContext('2d'); g.scale(R, R); g.imageSmoothingEnabled = true;
  if (z === 'h') return drawCharTo(g, { g: L[0].g, lk: L[0].lk || {}, of: L[0].of }, W / 2, H * 1.5, H * 1.44 / CH_REF, 'front', 0);
  const h = z === 'p' ? H * (L.length > 1 ? .45 : .5) : H * .96, y = z === 'p' ? H * .95 : H * .97;
  L.forEach((q, i) => { const x = L.length > 1 ? W * (i ? .62 : .38) : W / 2; svShade(g, x, y, h * .24); drawCharTo(g, { g: q.g, lk: q.lk || {}, of: q.of }, x, y, h / CH_REF, 'front', 0); });
}
function npBind(root) {
  if (!root.querySelector('.npPage')) return; root.querySelectorAll('[data-np]').forEach(npDraw);
  const t = root.querySelector('#npTx'); if (t) t.oninput = () => { panel.npt = t.value; const q = root.querySelector('#npPv p'), c = root.querySelector('#npCt'); if (q) q.textContent = t.value || npT('ข้อความของคุณ'); if (c) c.textContent = t.value.length + '/80'; };
}
function npPrinted() {   // your ad came back with the new paper: the desk closes, the ad gets its stamp
  const a = PAPER.ads[PAPER.ads.length - 1]; if (!panel?.npm || !a || a.by !== me.name || a.t <= panel.npm) return;
  delete panel.npw; delete panel.npt; delete panel.npm; panel.npn = a.t; FX.play('ding'); setTimeout(() => $('#panelBody .npAd.nw')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 80);
}
Object.assign(FN, {
  npWrite() { panel.npw = panel.npw ? 0 : 1; delete panel.npn; refreshPanel(true); if (panel.npw) $('#npTx')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
  npKind(m) { panel.npg = m.g; refreshPanel(true); },
  npPost() { const t = (panel.npt || '').trim(); if (t.length < 4) { $('#npTx')?.focus(); return toast('เขียนข้อความอย่างน้อย 4 ตัวอักษรนะ', '📰', false); } panel.npm = PAPER?.ads.at(-1)?.t || 1; send({ t: 'paperad', text: t, gold: !!panel.npg }); }
});
