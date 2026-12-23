'use strict';
// 🖼️ profile photo, titles, mail, photo crop (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ---- profile photo, titles by rarity, mail
let myPic = '', mySPic = '', mailList = [], tradeChat = [];
const infoCache = new Map();
// 🙂 default profile picture (no photo uploaded): one of 16 townsfolk + a pastel background, picked from the name so everyone sees the same
const AV_M = [0, 2, 4, 6, 8, 9, 10, 12, 13, 14], AV_F = [1, 3, 5, 7, 11, 15], AV_BG = ['#F6C8C8', '#F9DDA8', '#CDE7B0', '#B8E0E8', '#C9D3F5', '#E3C8F0', '#FFE7A0', '#F5D0B5'];
let myAvp = '';   // 🙂 the picture the player picked ('n:b'), '' = random from the name
const avHash = s => { let h = 2166136261; for (const c of String(s || '')) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
const avPk = avp => /^\d+:\d+$/.test(avp || '') ? avp.split(':').map(Number) : null;
const avIdx = (name, g, avp) => avPk(avp)?.[0] ?? (g === 'f' ? AV_F : AV_M)[avHash(name) % (g === 'f' ? AV_F : AV_M).length];
const avBgI = (name, avp) => avPk(avp)?.[1] ?? (avHash(name) >>> 8) % AV_BG.length;
const avPic = (name, g, avp) => `assets/avatar/a${avIdx(name, g, avp)}.webp?v=1`;
const avBg = (name, avp) => AV_BG[avBgI(name, avp)] || AV_BG[0];
const avSt = (pic, name, avp) => pic ? '' : ` style="background:${avBg(name, avp)}!important"`;   // the pastel circle behind a default picture
// 🙂 no photo and no picked picture: the character's own face (a random townsperson looked like somebody else: a chef for a player with no job)
const CFACE = new Map();
function charFace(p) {
  if (!chImg || !p?.lk) return '';
  const k = JSON.stringify([p.of || '', p.g, p.lk, p.dye || 0]), t = performance.now(); let e = CFACE.get(k);
  if (!e || e.n < 8 && t > e.t) {   // drawn again a few times: an outfit's own sheet may still be on its way
    const c = document.createElement('canvas'); c.width = c.height = 120; drawCharTo(c.getContext('2d'), { of: p.of, g: p.g, lk: p.lk, dye: p.dye }, 60, 190, 172 / CH_REF, 'front', 0);
    e = { url: c.toDataURL(), n: (e?.n || 0) + 1, t: t + 600 * (e?.n || 1) }; if (CFACE.size > 60) CFACE.clear(); CFACE.set(k, e);
  }
  return e.url;
}
const facePic = (pic, name, g, avp, p) => pic || !avPk(avp) && charFace(p) || avPic(name, g, avp);
const facePng = () => facePic('', me?.name, me?.gender, myAvp, P.get(myId));
function paintPortrait() {
  const im = $('#mePortrait'); const src = myPic || facePng(); if (im.getAttribute('src') !== src) im.src = src;
  if (myPic) im.style.removeProperty('background'); else im.style.setProperty('background', avBg(me?.name, myAvp), 'important');
  const box = im.parentElement, f = me?.frame ?? -1; let el = box.querySelector('.pfx');
  box.classList.toggle('hasFrame', f >= 0);
  if (f < 0) { el?.remove(); return; }
  const sz = Math.round(im.getBoundingClientRect().width * 1.62) || 100, html = frameHtml(f, sz);
  if (!el || el.dataset.k !== f + ':' + sz) { el?.remove(); box.insertAdjacentHTML('beforeend', html); }
}
// a profile frame drawn over a photo of size ~ sz/1.6 centred in the same box (the frame's hole sits on the centre)
let FRAMES_AT = null;
fetch('assets/frames.json?v=3').then(r => r.json()).then(j => { FRAMES_AT = j; if (me) paintPortrait(); }).catch(() => { });
function frameHtml(id, sz, fit = true) {
  if (!FRAMES_AT || id < 0) return '';
  const [hx, hy] = FRAMES_AT.holes[id] || [.5, .5], c = FRAMES_AT.cols, sp = id >= 24, sz0 = sz;
  // fit: the frame grows a little (the layout makes room for it) and the photo shrinks a little so the photo fills the frame's hole without the ring covering it
  let ps = 100;
  if (fit && FRAMES_AT.hr?.[id]) { sz = Math.round(sz * 1.18); ps = Math.max(80, Math.min(100, Math.round(2 * FRAMES_AT.hr[id] * sz / (sz0 / 1.62) * 1.06 * 50) * 2)); }
  const hole = sp && id !== 36 && FRAMES_AT.hr?.[id] ? `--hx:${Math.round(hx * sz)}px;--hy:${Math.round(hy * sz)}px;--hr:${(FRAMES_AT.hr[id] * sz - .5).toFixed(1)}px;` : '';   // the glow stays round the ring, never over the face (36 = the web with its spider in the middle)
  return `<span class="pfx ${sp ? 'sp g' + id : ''}${hole ? ' ho' : ''}" data-k="${id}:${sz0}" data-ps="${ps}" style="${hole}--fs:${sz}px;background-position:${-(id % c) * sz}px ${-Math.floor(id / c) * sz}px;transform:translate(${Math.round(-hx * sz)}px,${Math.round(-hy * sz)}px)"></span>`;
}
let godFindRes = null, ledgerRes = null, payRes = null, payAdm = null, payBackRef = '';
const paySel = { pack: 'p100', m: 'slip', to: '' };
let payOpenRef = '';
// 🏮 the festival poster after entering the game, once a day while the event runs ("coming soon" until the night itself)
// 🦊 nine-tail outfit launch sale: 💎800 until o.sale, then o.full (the server's price follows the same clock)
const ofSale = o => !!(o?.sale && Date.now() + clockOff < o.sale);
const ofGems = o => o.full && !ofSale(o) ? o.full : o.gems;
function foxBox(pop) {
  const o = G.outfitDefs?.kitsune; if (!ofSale(o) || (me.outfits || []).includes('kitsune')) return '';
  const d = Math.max(1, Math.ceil((o.sale - Date.now() - clockOff) / 864e5));
  return `<div class="foxBan">${pop ? '<button class="pbX" title="ปิด">✕</button>' : ''}<div class="foxSmoke"></div><canvas data-of="kitsune" width="72" height="96"></canvas><canvas data-of="kitsune" data-og="${me.gender === 'f' ? 'm' : 'f'}" width="72" height="96"></canvas>
    <div class="foxTx"><b>🦊 ชุดจิ้งจอกเก้าหาง</b><small>ออร่าควันชมพูลอยรอบตัว · มีทั้งชายและหญิง</small><div class="foxPr">ราคาเปิดตัว <b>💎${o.gems}</b> <s>💎${o.full.toLocaleString()}</s></div><small>เหลืออีก ${d} วัน · ซื้อที่ร้านแฟชั่น 👗</small></div>
    ${pop ? '<button class="primary big foxGo">👗 ไปร้านแฟชั่น</button>' : B(`💎${o.gems} ซื้อเลย`, { t: 'act', st: 'fashion', a: 'outfit', id: 'kitsune' }, 'primary', (me.gems || 0) < o.gems)}</div>`;
}
function foxBanner() {   // once a day while the sale runs
  if (nbQuiet() || !me || $('#foxPop')) return;
  const html = foxBox(true); if (!html) return;
  const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); let seen = ''; try { seen = localStorage.getItem('lt_foxban') || ''; } catch { }
  if (seen === day) return;
  if ($('#lkBan') || $('#payBan') || $('#dailyWrap')?.offsetParent || !$('#tut')?.classList.contains('hidden') && $('#tut')?.offsetParent) return void setTimeout(foxBanner, 2500);
  try { localStorage.setItem('lt_foxban', day); } catch { }
  const el = document.createElement('div'); el.id = 'foxPop'; el.innerHTML = html;
  const close = () => el.remove();
  el.querySelector('.pbX').onclick = close; el.onclick = e => { if (e.target === el) close(); };
  el.querySelector('.foxGo').onclick = () => { close(); setGuide('fashion', false, true); };
  el.querySelectorAll('[data-of]').forEach(drawOfCv);
  document.body.appendChild(el); FX.play('chime');
}
function lkBanner() {
  if (nbQuiet()) return;   // newcomer's first day: one thing at a time
  if (!me || !lkOnC() || $('#lkBan')) return;
  const day = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); let seen = ''; try { seen = localStorage.getItem('lt_lkban') || ''; } catch { }
  if (seen === day) return;
  const dw = $('#dailyWrap'); if ((dw && dw.offsetParent) || !$('#tut')?.classList.contains('hidden') && $('#tut')?.offsetParent) return void setTimeout(lkBanner, 1500);
  try { localStorage.setItem('lt_lkban', day); } catch { }
  const fest = day === G.lk.day, past = day > G.lk.day;
  const el = document.createElement('div'); el.id = 'lkBan';
  el.innerHTML = `<div class="lkBox"><button class="pbX" title="ปิด">✕</button><img src="assets/lkbanner.webp?v=1" alt="">
    <div class="lkSoon">${fest ? '🌕 คืนนี้! คืนลอยกระทง รางวัล x2' : past ? '🏮 เทศกาลลอยกระทง ถึง 30 พ.ย.' : '✨ เร็วๆ นี้! คืนลอยกระทง อังคาร 24 พ.ย. ✨'}</div>
    <p>ลอยกระทงที่ท่าน้ำทะเลสาบได้แล้ววันนี้ · ลอยครบ 3 วัน รับ <b>ชุดไทยลอยกระทง</b> ฟรี!</p>
    <button class="primary big lkGo">🏮 ดูกิจกรรม</button></div>`;
  const close = () => el.remove();
  el.querySelector('.pbX').onclick = close; el.onclick = e => { if (e.target === el) close(); };
  el.querySelector('.lkGo').onclick = () => { close(); openPanel({ kind: 'lkev' }); send({ t: 'lkv' }); };
  document.body.appendChild(el); FX.play('chime');
}
// 🎟️ Town Pass panel (Valor-style): side-scrolling track, premium row on top + free row below, big card for the next 10th tier; 👑 shop view with two cards
let passRes = null, passShop = false;
const passIco = (r, of) => r.outfit ? (of ? ['🎽', 'ชุดพิเศษ'] : ['💎', r.gems || 0]) : r.eggs ? ['🥚', '×' + r.eggs] : r.gems ? ['💎', r.gems] : ['💰', r.money >= 1000 ? r.money / 1000 + 'k' : r.money];
function passShopHtml(R, back) {
  const sum = (a, k) => a.reduce((s, r) => s + (r[k] || 0), 0), pG = sum(R.premR, 'gems'), pE = sum(R.premR, 'eggs'), pM = sum(R.premR, 'money');
  const ic = (a, n) => a.map((r, i) => [r, i + 1]).filter(([r]) => r.outfit || r.eggs || r.gems >= 20).slice(-n).reverse().map(([r, t]) => { const [e, q] = passIco(r, R.of); return `<i><b>${e}</b><small>${q}</small><u>${t}</u></i>`; }).join('');
  return `<h2>🎟️ พาสเมือง · ${esc(R.s)}</h2><div class="vp vpShop"><div class="vpHero"></div>
    <div class="vpCard"><span class="vpBadge">🆓</span><h3>พาสฟรี</h3><ul><li>💎 เพชรรวม ${sum(R.free, 'gems')}</li><li>🥚 ไข่สัตว์เลี้ยง ${sum(R.free, 'eggs')} ใบ</li><li>💰 เงินรวม ${money(sum(R.free, 'money'))}</li><li>⭐ เล่น 1 นาที = 1 แต้ม</li></ul><div class="vpIcs">${ic(R.free, 3)}</div><div class="vpPrice">ฟรี</div><button disabled>✅ มีแล้ว</button></div>
    <div class="vpCard gold"><span class="vpBadge">👑</span><h3>พาสพรีเมียม</h3><ul>${R.of ? '<li>🎽 ชุดพิเศษประจำเดือน (ไม่มีขายที่อื่น)</li>' : ''}<li>💎 เพชรรวม ${pG}+</li><li>🥚 ไข่สัตว์เลี้ยง ${pE} ใบ</li><li>💰 เงินรวม ${money(pM)}</li><li>🔥 รับย้อนหลังได้${back > 0 ? `ทันที ${back} ช่อง` : ''}</li></ul><div class="vpIcs">${ic(R.premR, 6)}</div>
      <div class="vpPrice">฿${R.thb}</div>${R.prem ? '<button disabled>✅ มีแล้วเดือนนี้</button>' : ''}<div class="vpBtns">${B('🎁 ส่งของขวัญ', { fn: 'passGift' }, 'vpGift', !R.pay)}${R.prem ? '' : B('ซื้อ', { fn: 'passBuy' }, 'vpBuy', !R.pay)}</div></div>
    </div>${B('‹ กลับไปหน้ารางวัล', { fn: 'passTab', v: 0 })}`;
}
function passHtml() {
  const R = passRes; if (!R) return `<h2>🎟️ พาสเมือง</h2><div class="sub">กำลังโหลด…</div>`;
  if (R.from) { const d = Math.max(0, Math.ceil((R.from - Date.now() - clockOff) / 864e5)); return `<h2>🎟️ พาสเมือง</h2><div class="jobbox" style="text-align:center"><b style="font-size:18px">🎉 เริ่ม 1 ธ.ค. นี้!${d ? ` (อีก ${d} วัน)` : ''}</b><br><small>เล่นเก็บแต้มรับรางวัล 30 ขั้น ทั้งสายฟรีและสายพรีเมียม 👑<br>รางวัลรวม 💎350+ ไข่สัตว์เลี้ยง เงิน และชุดพิเศษประจำเดือน</small></div>`; }
  const N = R.free.length, tier = Math.min(N, Math.floor(R.p / R.pts)), days = Math.max(0, Math.ceil((R.end - Date.now() - clockOff) / 864e5));
  const back = tier - R.g.length, can = tier - R.f.length + (R.prem ? back : 0);
  if (passShop) return passShopHtml(R, back);
  const cell = (tr, t) => { const r = (tr === 'g' ? R.premR : R.free)[t - 1], got = R[tr].includes(t), lock = tr === 'g' && !R.prem, [e, q] = passIco(r, R.of);
    const in_ = `<b>${e}</b><small>${q}</small>${got ? '<u>✅</u>' : lock ? '<u>🔒</u>' : ''}`;
    return !got && !lock && t <= tier ? `<button class="vpC ok" data-m="${esc(JSON.stringify({ t: 'tpass', op: 'claim', n: t, tr }))}">${in_}<em>รับ</em></button>` : `<div class="vpC${got ? ' got' : ''}${lock ? ' lock' : ''}">${in_}</div>`; };
  let cols = ''; for (let t = 1; t <= N; t++) cols += `<div class="vpCol${t <= tier ? ' on' : ''}${t % 10 ? '' : ' ms'}" data-t="${t}"><b class="vpN">${t}</b>${cell('g', t)}${cell('f', t)}</div>`;
  const mt = Math.min(N, Math.ceil((tier + 1) / 10) * 10);
  return `<h2>🎟️ พาสเมือง · ${esc(R.s)}</h2><div class="vp">
    <div class="vpTop"><b class="vpEm">${tier}</b><div class="vpInfo"><small>⏳ เหลือ ${days} วัน · เล่น 1 นาที = 1 แต้ม</small><div class="vpBar"><i style="width:${tier >= N ? 100 : Math.round(R.p % R.pts / R.pts * 100)}%"></i></div></div><small class="vpPts">${tier < N ? `⭐ ${R.p % R.pts}/${R.pts}` : '🏆 ครบ!'}</small></div>
    <div class="vpTrack"><div class="vpSide"><div class="vpLab g"><b>👑</b><small>พรีเมียม${R.prem ? '' : ' 🔒'}</small></div><div class="vpLab f"><b>🆓</b><small>ฟรี</small></div></div>
      <div class="vpScroll">${cols}</div>
      <div class="vpCol vpMile"><b class="vpN">${mt}</b>${cell('g', mt)}${cell('f', mt)}</div></div>
    <div class="vpBot">${can ? B(`🎁 รับทั้งหมด (${can})`, { t: 'tpass', op: 'claim', n: 'all', tr: 'f' }, 'primary') + (R.prem && back ? ' ' + B('💎 รับพรีเมียมทั้งหมด', { t: 'tpass', op: 'claim', n: 'all', tr: 'g' }, 'primary') : '') : '<span></span>'}
      ${B(R.prem ? '👑 พรีเมียมแล้ว' : '👑 เปิดพาสพรีเมียม', { fn: 'passTab', v: 1 }, 'vpOpen')}</div></div>`;
}
setInterval(() => { const b = $('#passBtn'); if (!b || !me) return; const n = Math.max(0, me.tp || 0); b.classList.toggle('tpHas', n > 0); $('#meGems')?.classList.toggle('tpHas', n > 0); const s = b.querySelector('s'); if (s) s.textContent = n > 9 ? '9+' : n || ''; }, 1500);
function payAdminHtml() {
  const R = payAdm, back = B('‹ กลับ', { fn: 'open', kind: 'god' }) + ' ';
  if (!R) return `<h2>${back}💎 รายการเติมเงิน</h2><div class="sub">กำลังโหลด…</div>`;
  const rows = R.list.map(o => { const st = PAY_ST[o.st] || [o.st, '#999'];
    return `<div class="item" style="display:block"><div class="nm"><b>${esc(o.n || o.l)}</b> <span class="tag">${esc(o.l)}</span> · 💎${o.gems}${o.bonus ? '+' + o.bonus : ''} · <b>฿${o.thb}</b> ${o.sb ? '<span class="tag">🧪 ทดสอบ</span> ' : ''}<b style="color:${st[1]}">${st[0]}</b><small>#${o.ref} · ${esc(o.m)} · ${new Date(o.t).toLocaleString('th-TH')}${o.back ? ' · แจ้งล่าสุด ' + esc(o.back) : ''}${o.by ? ' · โดย ' + esc(o.by) : ''}${o.why ? '<br>⚠️ ' + esc(o.why) : ''}</small></div>
      ${o.st === 'paid' ? `<div class="grid2">${B('↩️ ดึงของคืน', { fn: 'payVoid', ref: o.ref, paid: 1 }, 'warn')}</div>` : o.st === 'void' ? `<div class="grid2">${B('✅ คืนของให้ (เงินเข้าจริง)', { fn: 'payOk', ref: o.ref }, 'warn')}</div>` : `<div class="grid2">${B('🔄 ตรวจสลิปอีกครั้ง', { fn: 'payRecheck', ref: o.ref })}${B('✅ เติมให้ด้วยมือ', { fn: 'payOk', ref: o.ref }, 'warn')}${B('🗑️ ยกเลิกรายการ', { fn: 'payVoid', ref: o.ref })}</div>`}</div>`; }).join('');
  return `<h2>${back}💎 รายการเติมเงิน</h2>
    <div class="sub">${R.on ? '🟢 เปิดรับเงิน' : '🔴 ปิดอยู่'} · Paddle ${R.beam ? (R.beam === 2 ? '🧪 Sandbox' : '✅') : '❌ (ตั้ง PADDLE_API_KEY + PADDLE_CLIENT_TOKEN)'} · พร้อมเพย์ ${esc(R.pp || '— (ตั้ง PROMPTPAY_ID)')} · ${R.to ? 'ชื่อ ' + esc(R.to) : 'ยังไม่ได้ตั้ง PAY_NAME'} · Slip2Go ${R.sk ? '✅' : '❌ (ตั้ง SLIP2GO_SECRET)'} · ${R.recv ? 'ตรวจชื่อผู้รับ ✅' : '⚠️ ยังไม่ได้ตั้ง SLIP_RECEIVER: ทุกสลิปต้องรอแอดมินกดยืนยัน'}</div>
    <div class="grid2"><div class="item"><div class="nm">วันนี้<small style="color:var(--good)">฿${R.today.toLocaleString()} (${R.todayN} รายการ)</small></div></div><div class="item"><div class="nm">รวมทั้งหมด<small style="color:var(--good)">${R.total.toLocaleString()} LC (${R.n} รายการ)</small></div></div></div>
    ${R.review ? `<div class="jobbox">🔎 รอตรวจสอบ ${R.review} รายการ: เช็กว่าเงินเข้าในแอปธนาคารก่อนกดเติมด้วยมือ</div>` : ''}
    <div class="list">${rows || '<div class="sub">ยังไม่มีรายการ</div>'}</div>`;
}
function ledgerHtml(p) {
  const back = p.admin ? B('‹ กลับ', { fn: 'open', kind: 'god' }) + ' ' : '';
  if (!ledgerRes) return `<h2>${back}💸 ประวัติการเงิน</h2><div class="sub">กำลังโหลด…</div>`;
  const L = (ledgerRes.list || []).slice().reverse(), dayOf = t => new Date(t).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' });
  const today = dayOf(Date.now() + clockOff), td = L.filter(e => dayOf(e[0]) === today);
  const inc = td.filter(e => e[1] > 0).reduce((s, e) => s + e[1], 0), out = td.filter(e => e[1] < 0).reduce((s, e) => s - e[1], 0);
  const cats = {}; for (const e of td) if (e[1] < 0) cats[e[2]] = (cats[e[2]] || 0) - e[1];
  const top = Object.entries(cats).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, v]) => `${esc(k)} ${money(v)}`).join(' · ');
  let cur = '', rows = '';
  for (const e of L) {
    const d = dayOf(e[0]); if (d !== cur) { cur = d; rows += `<div class="secT">${d === today ? 'วันนี้' : d}</div>`; }
    const tm = new Date(e[0]).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });
    rows += `<div class="item"><div class="nm">${esc(e[2])}${e[4] > 1 ? ` <small style="display:inline">×${e[4]} ครั้ง</small>` : ''}<small>${tm} · คงเหลือ ${money(e[3])}</small></div><b style="color:${e[1] > 0 ? 'var(--good)' : 'var(--bad)'};white-space:nowrap">${e[1] > 0 ? '+' : '−'}${money(Math.abs(e[1]))}</b></div>`;
  }
  return `<h2>${back}💸 ประวัติการเงิน${ledgerRes.who ? ` · ${esc(ledgerRes.who)}` : ''}</h2>
    <div class="grid2"><div class="item"><div class="nm">📈 รายรับวันนี้<small style="color:var(--good)">+${money(inc)}</small></div></div><div class="item"><div class="nm">📉 รายจ่ายวันนี้<small style="color:var(--bad)">−${money(out)}</small></div></div></div>
    ${top ? `<div class="sub">จ่ายมากสุดวันนี้: ${top}</div>` : ''}<div class="sub">เก็บ 150 รายการล่าสุด · รายการเดียวกันที่ติดกันในเวลาใกล้กันจะรวมเป็นบรรทัดเดียว</div>
    <div class="list">${rows || '<div class="sub">ยังไม่มีรายการ (เริ่มบันทึกตั้งแต่อัปเดตนี้)</div>'}</div>`;
}
function godFindHtml() {
  if (!godFindRes) return '';
  if (!godFindRes.list.length) return `<div class="sub">ไม่พบผู้เล่นที่ตรงกับ "${esc(godFindRes.q)}"</div>`;
  const d = t => t ? new Date(t).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' }) : '—';
  return `<div class="list">${godFindRes.list.map(x => `<div class="item" style="display:block"><div class="nm"><b>${esc(x.name)}</b> <span class="tag">ID: ${esc(x.login)}</span> ${x.on ? '<span class="tag" style="background:var(--good)">ออนไลน์</span>' : ''}
    <small>💰 ${money(x.money)} · 🏦 ${money(x.bank)} · 💎 ${x.gems} · 💼 ${esc(x.career)}${x.house ? ` · 🏠 บ้าน #${x.house}` : ''}${x.sus?.rows?.length ? `<br>🛡️ <b style="color:${x.sus.score >= 20 ? 'var(--bad)' : 'inherit'}">จับตา 24 ชม. (คะแนน ${x.sus.score})</b>: ${x.sus.rows.map(([k, n]) => `${esc(k)} ×${n}`).join(' · ')}` : ''}${x.alts?.length ? `<br>🔗 บัญชีที่อาจเป็นคนเดียวกัน: ${x.alts.map(o => `<b${o.ban ? ' style="color:var(--bad)"' : ''}>${esc(o.name || o.login)}</b> (${esc(o.login)} · ${o.how}${o.ban ? ' · 🚫 แบนอยู่' : ''})`).join(', ')}` : ''}${x.en ? `<br>⚡ พลังงานตอนนี้ ${x.en.now} · 1 ชม.ล่าสุด: ${x.en.rows.length ? x.en.rows.map(([k, d, n]) => `${esc(k.replace(/^-/, ''))} ${d > 0 ? '+' : ''}${d} (${n})`).join(' · ') : 'ยังไม่มีข้อมูล'}` : ''}${x.doc ? `<br>${x.doc.bot ? '🤖 <b style="color:var(--bad)">หมอ: เหมือนบอท</b>' : x.doc.sus ? '🚩 <b style="color:var(--bad)">หมอ: น่าสงสัย</b>' : '🩺 หมอ'} ${x.doc.n} เคสล่าสุด · ถูก ${x.doc.acc}% · ตอบหลังตรวจเสร็จเฉลี่ย ${(x.doc.med / 1000).toFixed(1)} วิ · จังหวะคลาด ±${((x.doc.sd ?? 0) / 1000).toFixed(2)} วิ ${x.doc.sd == null ? '' : x.doc.sd < 150 ? '(เท่ากันผิดปกติ)' : '(ไม่เท่ากัน แบบคน)'}` : ''}<br>📱 ${esc(String(x.phone || '—'))} · เข้าเกม ${x.days} วัน · ${x.gmail ? 'ผูก Google แล้ว' : 'ไม่ได้ผูก Google'}<br>สมัคร ${d(x.created)} · ออนไลน์ล่าสุด ${x.on ? 'ตอนนี้' : x.last ? d(x.last) : esc(x.lastDay || '—')}</small></div>
    ${x.ban ? `<div class="jobbox" style="margin-top:4px">🚫 <b style="color:var(--bad)">ถูกแบน${x.ban.until ? ' ถึง ' + new Date(x.ban.until).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) : 'ถาวร'}</b>${x.ban.why ? ' · ' + esc(x.ban.why) : ''} <small>(โดย ${esc(x.ban.by || '')})</small> ${B('✅ ปลดแบน', { fn: 'godUnban', login: x.login }, 'good')}</div>`
      : `<div class="rowf" style="margin-top:4px"><select id="godBanD_${esc(x.login)}"><option value="1">1 วัน</option><option value="3">3 วัน</option><option value="7">7 วัน</option><option value="30">30 วัน</option><option value="0">ถาวร</option></select><input id="godBanW_${esc(x.login)}" maxlength="80" placeholder="เหตุผลการแบน">${B('🚫 แบน', { fn: 'godBan', login: x.login }, 'warn')}</div>`}
    <div style="margin-top:4px">${B(x.mod ? '🛡️ ถอดผู้ช่วยดูแล' : '🛡️ ตั้งเป็นผู้ช่วยดูแล', { fn: 'godMod', login: x.login, on: x.mod ? 1 : 0 }, x.mod ? 'warn' : '')}</div>
    <div class="rowf" style="margin-top:4px"><input id="godPin_${esc(x.login)}" type="text" inputmode="numeric" maxlength="8" placeholder="PIN ใหม่ 4–8 หลัก">${B('🔑 ตั้ง PIN', { fn: 'godPin', login: x.login }, 'warn')}</div>
    <div class="rowf" style="margin-top:4px"><input id="godGem_${esc(x.login)}" type="text" inputmode="numeric" maxlength="7" placeholder="💎 จำนวน (ติดลบ = หัก)"><input id="godGemW_${esc(x.login)}" type="text" maxlength="80" placeholder="เหตุผล (ผู้เล่นเห็น)">${B('💎 ส่งเพชร', { fn: 'godGem', login: x.login }, 'good')}</div><div class="rowf" style="margin-top:4px"><input id="godCash_${esc(x.login)}" type="text" inputmode="numeric" maxlength="9" placeholder="💰 เงิน (ติดลบ = หัก) ใช้ช่องเหตุผลด้านบน">${B('💰 ส่งเงิน', { fn: 'godCash', login: x.login }, 'good')}</div><div class="rowf" style="margin-top:4px"><input id="godBank_${esc(x.login)}" type="text" inputmode="numeric" maxlength="10" placeholder="🏦 เงินธนาคาร (ติดลบ = หัก)">${B('🏦 ปรับธนาคาร', { fn: 'godBank', login: x.login }, 'warn')}</div><div class="grid2" style="margin-top:4px">${B('💸 ดูประวัติการเงิน', { fn: 'godLedger', login: x.login })}${B('🔄 รีเซ็ต Lv.บริษัท', { fn: 'godResetXp', login: x.login }, 'warn')}</div><div class="grid2" style="margin-top:4px">${B('💳 ให้บัตรรายเดือน + 💎', { fn: 'godCard', login: x.login, gems: 1 }, 'good')}${B('💳 ต่อบัตรอย่างเดียว', { fn: 'godCard', login: x.login })}</div>${x.cardTo ? `<small>💳 บัตรรายเดือนใช้ได้ถึง ${d(x.cardTo)}</small>` : ''}${x.buys?.length ? `<div class="rowf" style="margin-top:4px"><select id="godRf_${esc(x.login)}">${x.buys.map(([k, n, p, g]) => `<option value="${esc(k)}">${esc(n)} · ${g ? '💎' + g : money(p)}</option>`).join('')}</select>${B('↩️ คืนของ+คืนเงิน', { fn: 'godRefund', login: x.login }, 'warn')}</div>` : ''}</div>`).join('')}</div>`;
}
function econHtml() {   // today's pump board and the economy mood (stats panel)
  const e = me.econ; if (!e) return '';
  const d = e.next - e.litre, arr = Math.abs(d) < .05 ? 'ทรงตัว' : d > 0 ? `ขึ้น ${d.toFixed(2)} LC` : `ลง ${(-d).toFixed(2)} LC`;
  const mood = e.mood === 'slow' ? '📉 ซบเซา' : e.mood === 'boom' ? '📈 คึกคัก' : '➖ ปกติ';
  return `<div class="grid2"><div class="item"><div class="nm">⛽ ราคาน้ำมัน<small>${e.litre.toFixed(2)} LC/ลิตร · พรุ่งนี้${arr}</small></div></div><div class="item"><div class="nm">🏛️ เศรษฐกิจวันนี้<small>${mood}</small></div></div></div>`;
}
function frameRows() {
  const own = me.frames || [], cur = me.frame ?? -1, pic = myPic || facePng();
  const card = f => { const has = own.includes(f.id), on = cur === f.id;
    const btn = f.locked && !has ? (me.admin ? B(on ? 'ใส่อยู่ ✓' : '👑 ลองใส่', { t: 'frame', op: 'wear', id: on ? -1 : f.id }, on ? 'primary' : '') : `<small>🔒 ${f.id === 30 ? 'ที่ลับครบ 5 จุด' : f.id === 36 ? 'ตำราลับครบ 10 เล่ม' : 'เร็วๆ นี้'}</small>`)
      : has ? B(on ? 'ถอด' : 'ใส่', { t: 'frame', op: 'wear', id: on ? -1 : f.id }, on ? '' : 'good') : f.gem ? B(`💎${f.gem}`, { t: 'frame', op: 'buy', id: f.id }, 'primary', (me.gems || 0) < f.gem && !me.gemInf) : B(money(f.price), { t: 'frame', op: 'buy', id: f.id }, 'good', me.money < f.price);
    return `<div class="frmCard ${on ? 'on' : ''} ${f.locked && !has ? 'lock' : ''}"><div class="fprev"><img src="${pic}"${avSt(myPic, me.name, myAvp)} alt="">${frameHtml(f.id, 64, false)}</div><b>${esc(f.name)}</b>${btn}</div>`; };
  const sec = (t, list) => `<div class="secT">${t}</div><div class="frmGrid">${list.map(card).join('')}</div>`;
  const mineF = G.frameDefs.filter(f => own.includes(f.id)); const rest = (x, y) => G.frameDefs.slice(x, y).filter(f => !own.includes(f.id));   // yours first, to put one on or take it off without looking for it
  return (mineF.length ? sec('✅ กรอบที่มีแล้ว', mineF) : '') + sec('💍 กรอบโลหะและอัญมณี', rest(0, 12)) + sec('🌸 กรอบน่ารัก', rest(12, 24)) + sec('✨ กรอบพิเศษ (เรืองแสง · กาแล็กซีได้จากที่ลับครบ 5 จุด)', rest(24));
}
const RAR = ['', 'ธรรมดา', 'ไม่ธรรมดา', 'หายาก', 'มหากาพย์', 'ตำนาน', 'พิเศษ', 'ในตำนาน', 'ผู้สนับสนุน', 'เหนือตำนาน'];   // 9: outfits with a rank of their own (OUTFITS.rar)
const RAR_COL = ['#ffd34d', '#e8e8e8', '#7be07b', '#62b8ff', '#d08cff', '#ffb43c', '#ffd34d', '#ff6bd6', '#ff9be6'];
const titleHtml = (t, r) => { const [a, b] = (t || '').split('\n'); return a ? `<span class="ttl rar${r || 1}">«${esc(a)}»</span>${b ? `<small class="ttlCp">${esc(b)}</small>` : ''}` : ''; };   // b = 💞 the couple's line
// shrink a photo from the album to a small square JPEG before it is sent (kept under ~20 KB)
function pickPhoto() {
  // the input must be in the page for iOS Safari to open the photo picker
  let inp = document.getElementById('picIn');
  if (!inp) { inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.id = 'picIn'; inp.style.display = 'none'; document.body.appendChild(inp); }
  inp.value = '';
  inp.onchange = () => {
    const f = inp.files?.[0]; if (!f) return;
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => { URL.revokeObjectURL(url); cropOpen(im); };
    im.onerror = async () => {   // some phones' photos (HEIC…) won't open as an <img>: try the decoder once more, then say what to do
      URL.revokeObjectURL(url);
      try { const bm = await createImageBitmap(f), c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; c.getContext('2d').drawImage(bm, 0, 0); const m2 = new Image(); m2.onload = () => cropOpen(m2); m2.src = c.toDataURL('image/jpeg', .92); }
      catch { toast('เปิดรูปนี้ไม่ได้ (ไฟล์แบบ HEIC/RAW) · ลองแคปหน้าจอรูปนั้นแล้วเลือกรูปแคปแทน', '🖼️', false); }
    };
    im.src = url;
  };
  inp.click();
}
// ---- crop the picked photo: drag to move, pinch / wheel / slider to zoom; the circle is what others see
let crop = null;
function cropOpen(im) {
  const C = $('#cropCv'), S = C.width;
  crop = { im, z: 1, cx: im.width / 2, cy: im.height / 2, pts: new Map(), pinch: 0 };
  const base = () => S / Math.min(im.width, im.height), k = () => base() * crop.z;
  const fix = () => { const h = S / 2 / k(); crop.cx = clamp(crop.cx, h, im.width - h); crop.cy = clamp(crop.cy, h, im.height - h); };
  crop.draw = () => {
    fix(); const g = C.getContext('2d'), kk = k();
    g.fillStyle = '#222'; g.fillRect(0, 0, S, S);
    g.drawImage(im, S / 2 - crop.cx * kk, S / 2 - crop.cy * kk, im.width * kk, im.height * kk);
    g.save(); g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.rect(0, 0, S, S); g.moveTo(S - 4, S / 2); g.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2); g.fill('evenodd');
    g.strokeStyle = '#ffd770'; g.lineWidth = 3; g.beginPath(); g.arc(S / 2, S / 2, S / 2 - 4, 0, 7); g.stroke(); g.restore();
  };
  const zoomTo = z => { crop.z = clamp(z, 1, 5); $('#cropZoom').value = crop.z; crop.draw(); };
  const sc = () => S / C.getBoundingClientRect().width;   // css px -> canvas px
  C.onpointerdown = e => { C.setPointerCapture(e.pointerId); crop.pts.set(e.pointerId, [e.clientX, e.clientY]); if (crop.pts.size === 2) { const [a, b] = [...crop.pts.values()]; crop.pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); crop.pz = crop.z; } };
  C.onpointermove = e => {
    const old = crop.pts.get(e.pointerId); if (!old) return;
    crop.pts.set(e.pointerId, [e.clientX, e.clientY]);
    if (crop.pts.size === 2) { const [a, b] = [...crop.pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (crop.pinch) zoomTo(crop.pz * d / crop.pinch); return; }
    crop.cx -= (e.clientX - old[0]) * sc() / k(); crop.cy -= (e.clientY - old[1]) * sc() / k(); crop.draw();
  };
  C.onpointerup = C.onpointercancel = e => { crop.pts.delete(e.pointerId); if (crop.pts.size < 2) crop.pinch = 0; };
  C.onwheel = e => { e.preventDefault(); zoomTo(crop.z * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); };
  $('#cropZoom').oninput = e => zoomTo(+e.target.value);
  $('#cropZoom').value = 1;
  $('#cropX').onclick = $('#cropNo').onclick = () => { $('#crop').classList.add('hidden'); crop = null; };
  $('#cropOk').onclick = () => {
    const O = 384, c = document.createElement('canvas'); c.width = c.height = O; const g = c.getContext('2d'), kk = k() * O / S;
    g.fillStyle = '#fff'; g.fillRect(0, 0, O, O);
    g.drawImage(im, O / 2 - crop.cx * kk, O / 2 - crop.cy * kk, im.width * kk, im.height * kk);
    let q = .9, fmt = c.toDataURL('image/webp', .5).startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg', d = c.toDataURL(fmt, q); while (d.length > 78000 && q > .3) { q -= .08; d = c.toDataURL(fmt, q); }
    send({ t: 'pic', data: d }); $('#crop').classList.add('hidden'); crop = null;
  };
  $('#crop').classList.remove('hidden'); crop.draw();
}
const achTodo = () => (me?.ach || []).filter(x => !(me.achGot || []).includes(x));
const achRew = a => a.g || (me.achReward || [])[a.r || 1] || 0;
// Each path follows existing achievements. Only the chosen stat is saved.
const DREAMS = {
  fish: ['🎣', 'เจ้าแห่งสายน้ำ', 'Master angler', 'ตกปลา', 'Fish caught'],
  harvest: ['🌱', 'เกษตรกรมือทอง', 'Master grower', 'เก็บเกี่ยว', 'Harvests'],
  cooked: ['🍳', 'เชฟประจำเมือง', 'Town chef', 'ปรุงอาหาร', 'Dishes cooked'],
  treated: ['🩺', 'หมอขวัญใจเมือง', 'Town doctor', 'รักษาคนไข้', 'Patients treated'],
  delivered: ['🛵', 'นักส่งอาหาร', 'Food courier', 'ส่งอาหาร', 'Orders delivered'],
  storyDone: ['📖', 'นักฟังเรื่องเล่า', 'Story collector', 'จบเรื่องชาวเมือง', 'Town stories finished'],
  garage: ['🚗', 'นักสะสมรถ', 'Vehicle collector', 'สะสมพาหนะ', 'Vehicles owned'],
  worth: ['💰', 'เศรษฐีประจำเมือง', 'Town tycoon', 'ทรัพย์สินรวม (LC)', 'Net worth (LC)']
};
function dreamPath(key) {
  if (!Object.hasOwn(DREAMS, key)) return null;
  const steps = G.ach.filter(a => a.stat === key && !a.secret).sort((a, b) => a.n - b.n);
  if (!steps.length) return null;
  const got = a => (me.achGot || []).includes(a.id);
  const unlocked = a => got(a) || (me.ach || []).includes(a.id);
  const next = steps.find(a => !unlocked(a));
  const value = me.stats?.[key] || 0;
  const en = window.LT_LANG === 'en', labels = DREAMS[key];
  return { steps, got, unlocked, value, next, name: labels[0] + ' ' + labels[en ? 2 : 1], unit: labels[en ? 4 : 3] };
}
function dreamLink(from) {
  const en = window.LT_LANG === 'en', path = dreamPath(me.lifeGoal);
  const heading = en ? 'Life goals' : 'ความฝันของฉัน';
  const progress = path && (path.next ? Math.min(path.next.n, path.value).toLocaleString() + '/' + path.next.n.toLocaleString() : '✓');
  return B(path ? path.name + ' · ' + progress + ' ›' : '🌟 ' + heading + ' ›',
    { fn: 'open', kind: 'dreams', set: { from } }, 'dreamLink');
}
// First seven active days, then permanent milestones. All counts come from the server.
function passportCard(p) {
  if (!p) return '';
  const en = window.LT_LANG === 'en';
  const tasks = en ? ['Catch a fish', 'Pray at the temple', 'Harvest a crop', 'Cook a dish', 'Finish a job task', 'Craft an item', 'Collect litter in the running game']
    : ['ตกปลาให้ได้สักตัว', 'ไหว้พระที่วัด', 'เก็บเกี่ยวพืช', 'ทำอาหาร', 'ทำงานอาชีพให้สำเร็จ', 'คราฟต์ของ', 'เก็บขยะในเกมวิ่ง'];
  const badges = [[3, en ? 'Explorer' : 'นักสำรวจ'], [7, en ? 'Local' : 'คนคุ้นเมือง'],
    [30, en ? 'Regular' : 'ขาประจำ'], [100, en ? 'Town legend' : 'ตำนานเมือง']];
  const next = badges.find(([n]) => p.days < n);
  const label = p.today ? (en ? '✓ Stamped · Tomorrow' : '✓ ได้ตราแล้ว · พรุ่งนี้ลอง') : (en ? 'Try today' : 'วันนี้ลอง');
  const stars = p.paired ? (en ? '✓ Star earned today' : '✓ วันนี้ได้ดาวแล้ว') :
    p.evening ? (en ? 'Open now' : 'กำลังจัดกิจกรรม') : (en ? 'Daily' : 'ทุกวัน');
  return `<section class="townPassport jobbox">
    <b>📒 ${en ? 'Town passport' : 'สมุดตราชาวเมือง'} · ${p.days} ${en ? 'days' : 'วัน'}</b>
    <div class="passportWeek">${Array.from({length:7}, (_, i) => `<span class="${i < p.days ? 'stamped' : ''}">${i < p.days ? '✓' : i+1}</span>`).join('')}</div>
    <div>${label} · <b>${tasks[p.days % 7]}</b></div>
    <details><summary>${next ? (en ? 'Next badge' : 'เหรียญถัดไป') + ' · ' + next[1] + ' ' + p.days + '/' + next[0] : (en ? 'All badges earned' : 'ได้เหรียญครบแล้ว')}</summary>
      <p>${en ? 'Any one activity earns a stamp per Thai day. Missed days keep your progress.' : 'เลือกทำข้อไหนก็ได้ รับวันละหนึ่งตราตามเวลาไทย ขาดวันได้ ตราเดิมยังอยู่'}</p>
      <p>${tasks.join(' · ')}</p>
      ${badges.map(([n, title]) => `<div>${p.days >= n ? '🏅' : '○'} ${title} · ${n} ${en ? 'days' : 'วัน'}</div>`).join('')}
    </details>
    <details><summary>⭐ ${p.pairs} · ${stars} · 20:00–21:00 ${en ? 'TH' : 'น. ไทย'}</summary>
      <p>${en ? 'Fish with another signed-in player in the same area, within 12 tiles. Catch a fish each within five minutes while both online during the event. Each earns one star per day.' : 'ชวนเพื่อนที่มีบัญชีไปตกปลาในพื้นที่เดียวกัน ห่างกันไม่เกิน 12 ช่อง ตกให้ได้คนละตัวภายใน 5 นาทีช่วงกิจกรรม อยู่ในเกมทั้งคู่จนตกได้ รับดาวคนละดวงต่อวัน'}</p>
    </details></section>`;
}
function dreamsPanel(from) {
  const en = window.LT_LANG === 'en', path = dreamPath(me.lifeGoal);
  let current = '';
  if (path) {
    const { name, unit, value, steps, next, got, unlocked } = path;
    const progress = next ? Math.min(value, next.n) : steps[steps.length - 1].n;
    const target = next ? next.n : progress;
    const rows = steps.map(a => {
      const status = got(a) ? (en ? 'Claimed' : 'รับแล้ว') : unlocked(a)
        ? B((en ? 'Claim' : 'รับ') + ' 💎' + achRew(a), { t: 'achclaim', id: a.id }, 'primary')
        : '💎' + achRew(a);
      return `<li><span>${unlocked(a) ? '✅' : a === next ? '➜' : '○'} ${a.n.toLocaleString()} ${a.nt ? '' : '🏅 ' + esc(a.title)}</span><span>${status}</span></li>`;
    }).join('');
    current = `<section class="dreamNow"><strong>${name}</strong>
      <div>${unit} · ${next ? progress.toLocaleString() + ' / ' + target.toLocaleString() : en ? 'All milestones reached!' : 'สำเร็จครบทุกขั้นแล้ว!'}</div>
      <progress aria-label="${unit}" max="${target}" value="${progress}"></progress>
      <ul>${rows}</ul>${B(en ? 'Stop tracking' : 'เลิกติดตาม', { t: 'lifeGoal', id: '' })}</section>`;
  }
  const choices = Object.keys(DREAMS).map(key => {
    const d = dreamPath(key);
    if (!d) return '';
    const active = me.lifeGoal === key;
    return B((active ? '✓ ' : '') + d.name + ' · ' + d.steps.filter(d.unlocked).length + '/' + d.steps.length,
      { t: 'lifeGoal', id: key }, active ? 'primary' : '', active);
  }).join('');
  return `${pcBk({ fn: 'open', kind: from === 'profile' ? 'profile' : 'achv' })}<h2>🌟 ${en ? 'Life goals' : 'ความฝันของฉัน'}</h2><div class="dreams">
    <p>${en ? 'Pick a goal. Switch anytime and keep your progress. Rewards are shared with Achievements.' : 'เลือกความฝันได้ทีละข้อ เปลี่ยนได้เสมอ สถิติเดิมยังอยู่ รางวัลชุดเดียวกับหน้าความสำเร็จ'}</p>
    ${current}${passportCard(me.passport)}<b>${en ? 'Choose a goal · milestones reached' : 'เลือกความฝัน · จำนวนขั้นที่สำเร็จ'}</b><div class="dreamChoices">${choices}</div></div>`;
}
function achvPanel() {
  const todo = achTodo(), sum = todo.reduce((t, id) => t + achRew(G.ach.find(x => x.id === id) || {}), 0), got = (me.ach || []).length;
  const st = a => (me.achGot || []).includes(a.id) ? 2 : (me.ach || []).includes(a.id) ? 0 : 1;
  const pct = a => Math.min(1, (me.stats?.[a.stat] || 0) / a.n);
  const rows = G.ach.slice().sort((x, y) => st(x) - st(y) || (st(x) === 1 ? pct(y) - pct(x) : 0) || (x.r || 1) - (y.r || 1)).map(a => {
    const s2 = st(a), c = a.c ? G.careers[a.c] : null, pv = Math.min(a.n, me.stats?.[a.stat] || 0);
    if (a.secret && s2 === 1) return `<div class="item"><div class="em">❔</div><div class="nm"><b>??? ความสำเร็จลับ</b><small>ยังเป็นความลับ... ลองสังเกตสิ่งรอบตัว ฟังชาวเมืองคุยกัน</small></div><span class="tag">💎?</span></div>`;
    const btn = s2 === 0 ? B(`🎁 รับ 💎${achRew(a)}`, { t: 'achclaim', id: a.id }, 'primary') : s2 === 2 ? '<span class="tag">รับแล้ว ✓</span>' : `<span class="tag">💎${achRew(a)}</span>`;
    if (a.nt) return `<div class="item ${s2 === 2 ? 'done' : ''}"><div class="em">${s2 === 1 ? '🔒' : '⭐'}</div><div class="nm"><b>${esc(a.title)}</b> <span class="tag">ไม่มีฉายา</span><small>${a.desc} · ${pv.toLocaleString()}/${a.n.toLocaleString()}</small><div class="wbar"><u style="width:${pct(a) * 100}%"></u></div></div>${btn}</div>`;
    return `<div class="item ${s2 === 2 ? 'done' : ''}"><div class="em">${s2 === 1 ? '🔒' : '🏅'}</div><div class="nm">${titleHtml(a.title, a.r)} <span class="rtag r${a.r || 1}">${RAR[a.r || 1]}</span>${c ? ` <span class="tag">${c.icon} ${c.name}</span>` : ''}<small>${a.desc} · ${pv.toLocaleString()}/${a.n.toLocaleString()}</small><div class="wbar"><u style="width:${pct(a) * 100}%"></u></div></div>${btn}</div>`;
  }).join('');
  return `<h2>🏅 ความสำเร็จ</h2><div class="sub">ปลดล็อกแล้ว ${got}/${G.ach.length} · ได้เพชร 💎5–20 ตามความยาก พร้อมฉายาบนหัว · ⭐ ความสำเร็จเล็กๆ ได้ 💎1–3 (ไม่มีฉายา)</div>
    ${dreamLink('achv')}
    ${todo.length ? `<div class="jobbox">🎁 รอรับรางวัล ${todo.length} รายการ รวม <b>💎${sum}</b>${B('รับทั้งหมด', { t: 'achclaim', id: 'all' }, 'primary big')}</div>` : ''}
    <div class="list">${rows}</div>`;
}
