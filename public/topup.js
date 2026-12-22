'use strict';
// 💎 the diamond shop (part of game.js, split out of profile.js 22 Dec: the server puts it back in place, see server/static.js). Two pages:
//   shopHtml  (panel "gems")  = the shop window: every price on one page, on top the best deal this player can still buy. A tap on a product → the paying page
//   topupHtml (panel "topup") = one product: what you get, for whom, how to pay, then the QR + slip of that order
// Prices and rules live in server/pay.js. Only true numbers here: "better value" is always diamonds per baht against the smallest pack. Pictures of the packs: tools/cut_gempacks.py
// 💎 PromptPay QR (draw) and slip QR (read): small libraries, loaded only when the top-up shop opens
const libLoad = {};
const loadLib = (k, src) => libLoad[k] || (libLoad[k] = new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = () => { delete libLoad[k]; no(new Error('load ' + k)); }; document.head.appendChild(sc); }));
const QR_LIB = 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', JSQR_LIB = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
async function readSlipQR(file) {
  const bmp = await createImageBitmap(file);
  const tries = [1400, 900, 2000, 600];
  if ('BarcodeDetector' in window) { try { const r = await new BarcodeDetector({ formats: ['qr_code'] }).detect(bmp); if (r[0]?.rawValue) return r[0].rawValue; } catch { } }
  await loadLib('jsqr', JSQR_LIB);
  for (const mx of tries) {
    const k = Math.min(1, mx / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    const g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const r = window.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
    if (r?.data) return r.data;
  }
  return '';
}
function bindPay(root) {
  const to = root.querySelector('#payTo'), okB = root.querySelector('#payOk'); if (to) to.onchange = () => { paySel.to = to.value; refreshPanel(true); };
  if (okB) okB.onchange = () => { paySel.ok = okB.checked; root.querySelector('.dsOk')?.classList.remove('miss'); };
  const cv = root.querySelector('#payQr');
  if (cv && cv.dataset.qr) loadLib('qr', QR_LIB).then(() => {
    const q = window.qrcode(0, 'M'); q.addData(cv.dataset.qr); q.make();
    const n = q.getModuleCount(), cell = Math.max(4, Math.floor(260 / (n + 8))), sz = cell * (n + 8), g = cv.getContext('2d');
    cv.width = cv.height = sz; g.fillStyle = '#fff'; g.fillRect(0, 0, sz, sz); g.fillStyle = '#000';
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect((c + 4) * cell, (r + 4) * cell, cell, cell);
    const sv = root.querySelector('#payQrSave'); if (sv) sv.onclick = () => cv.toBlob(async b => {   // 📱 phones: the share sheet has "Save Image" (a download link lands in Files on iPhone, not Photos)
      const name = `promptpay-${cv.dataset.ref}.png`, file = b && new File([b], name, { type: 'image/png' });
      if (file && navigator.canShare?.({ files: [file] })) { try { return await navigator.share({ files: [file] }); } catch (e) { if (e?.name === 'AbortError') return; } }
      const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = name; a.click();
    }, 'image/png');
  }).catch(() => { cv.replaceWith(Object.assign(document.createElement('div'), { className: 'sub', textContent: 'โหลด QR ไม่สำเร็จ ลองปิดแล้วเปิดใหม่ หรือโอนเข้าพร้อมเพย์ตามเลขด้านล่าง' })); });
  const f = root.querySelector('#paySlip'), pk = root.querySelector('#paySlipPick');
  if (pk && f) pk.onclick = () => f.click();
  if (f) f.onchange = async () => {
    const file = f.files?.[0]; f.value = ''; if (!file) return;
    toast('กำลังอ่านสลิป…', '📷');
    let qr = ''; try { qr = await readSlipQR(file); } catch { }
    if (!qr) return toast('หา QR บนสลิปไม่เจอ ใช้รูปสลิปเต็มใบที่บันทึกจากแอปธนาคาร (อย่าครอปจนตัด QR)', '📷', false);
    send({ t: 'pay', op: 'slip', ref: f.dataset.ref, qr });
  };
}
try { const q = new URLSearchParams(location.search); if (q.get('paid')) payBackRef = q.get('paid').replace(/\D/g, '').slice(0, 20); if (q.get('paid') || q.get('paycancel')) history.replaceState(null, '', location.pathname); } catch { }
const PAY_ST = { new: ['⏳ รอชำระ', 'var(--muted,#999)'], paid: ['✅ สำเร็จ', 'var(--good)'], review: ['🔎 รอตรวจสอบ', '#e0913a'], exp: ['หมดอายุ', '#999'], void: ['↩️ ยกเลิกแล้ว', '#c9302c'] };
// ✨ live previews of the paid items: the sparkly supporter title over your own character, and you in the angel / fairy outfit
let ppRaf = 0;
function paintPayPrev(c, t) {
  let W = c.clientWidth, Hh = c.clientHeight; const d = Math.min(2, window.devicePixelRatio || 1); if (!W || !Hh || !me) return;
  if (c.width !== Math.round(W * d)) { c.width = Math.round(W * d); c.height = Math.round(Hh * d); }
  const g = c.getContext('2d'), z = 1.35; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(d * z, 0, 0, d * z, 0, 0);
  const mp = P.get(myId) || {}, kind = c.dataset.pp, angel = kind !== 'title'; W /= z; Hh /= z;
  const p = { id: -77, name: me.name, c: mp.c, g: me.gender, lk: me.look || {}, of: angel ? 'angel' : mp.of, title: kind !== 'angel' ? (G.payTitle?.title || 'ผู้สนับสนุนเมือง') : '', tr: 8 };
  const H = Hh * .56, k = H / CH_REF, px = W / 2, py = Hh * .95, gold = p.g === 'f' ? 'fairy' : 'angel', nm = NAME_MODE;
  ctx = g; NAME_MODE = 'all';
  try {
    if (angel) drawAura(px, py, H, t, false, gold);
    drawCharTo(g, p, px, py, k, 'front', 0);
    if (angel) drawAura(px, py, H, t, true, gold);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    nameAndBubble(p, px, py - H * .97, true, t);
  } finally { ctx = mainCtx; NAME_MODE = nm; }
}
function ppLoop() {
  const cs = document.querySelectorAll('canvas[data-pp]'); if (!cs.length) { ppRaf = 0; return; }
  const t = performance.now(); cs.forEach(c => { if (c.offsetParent) paintPayPrev(c, t); }); ppRaf = requestAnimationFrame(ppLoop);
}
const ppStart = () => whenChars(() => { if (!ppRaf) ppRaf = requestAnimationFrame(ppLoop); });
const hasAngel = () => (me?.outfits || []).includes('angel'), vipOnC = () => (me?.vipT || 0) > Date.now() + clockOff;
// banner shown after entering the game (once a day at most if the player ticks "not today"); the ✕ closes it
function payBanner() {
  if (nbQuiet()) return;
  if (!G?.pay?.on || !me || $('#payBan')) return;
  let skip = ''; try { skip = localStorage.getItem('lt_payban') || ''; } catch { }
  if (skip === new Date().toDateString()) return;
  const dw = $('#dailyWrap'); if ((dw && dw.offsetParent) || $('#lkBan') || !$('#tut')?.classList.contains('hidden') && $('#tut')?.offsetParent) return void setTimeout(payBanner, 1500);   // wait for the daily reward / tutorial to close first
  const showT = !vipOnC(), showA = !hasAngel(); if (!showT && !showA) return;
  const ofn = G.outfitDefs?.angel ? (me.gender === 'f' && G.outfitDefs.angel.nf ? G.outfitDefs.angel.nf : G.outfitDefs.angel.name) : 'ชุดเทวดา';
  const el = document.createElement('div'); el.id = 'payBan';
  el.innerHTML = `<div class="pbBox"><button class="pbX" title="ปิด">✕</button><div class="pbH">✨ ของพิเศษ เฉพาะผู้สนับสนุนเมือง ✨</div>
    <div class="pbRow">${showT ? `<div class="pbIt"><canvas data-pp="title"></canvas><b>💖 ฉายาวิ้งวับ</b><small>30 วัน · ${G.pay.vip} LC</small></div>` : ''}${showA ? `<div class="pbIt"><canvas data-pp="angel"></canvas><b>😇 ${esc(ofn)}</b><small>ใส่ได้ถาวร · ${G.pay.angel} LC</small></div>` : ''}</div>
    <button class="primary big pbGo">💎 ไปร้านเพชร</button><label class="pbNo"><input type="checkbox"> วันนี้ไม่ต้องแสดงอีก</label></div>`;
  const close = () => { try { if (el.querySelector('.pbNo input').checked) localStorage.setItem('lt_payban', new Date().toDateString()); } catch { } el.remove(); };
  el.querySelector('.pbX').onclick = close; el.onclick = e => { if (e.target === el) close(); };
  el.querySelector('.pbGo').onclick = () => { close(); FN.openTopup(); };
  document.body.appendChild(el); ppStart();
}
function gemSwapBox() {   // 💎 → LC (1💎 = 500 LC, up to 💎100 a day; the server checks)
  const g = me?.gems || 0;
  return `<div class="item swapBox"><b>💱 แลกเพชรเป็นเงิน</b> <small>1💎 = 500 LC · วันละไม่เกิน 💎100</small>
    <div class="swapG">${[10, 50, 100].map(n => B(`💎${n}<small>${money(n * 500)}</small>`, { t: 'gemswap', n }, n >= 100 ? 'primary' : '', !me?.gemInf && g < n)).join('')}</div></div>`;
}
function vipBox(R) {   // 👑 VIP tiers from total paid (server/vip.js)
  if (!R.vip) return ''; const paid = R.paid || 0, lv = R.vip.filter(t => paid >= t.thb).length, nx = R.vip[lv];
  const renew = [[me.card?.until, '💳 บัตรรายเดือน'], [R.vipT, '💖 ฉายา']].filter(([u]) => u > Date.now() + clockOff && u - Date.now() - clockOff <= R.rnD * 864e5).map(x => x[1]);
  return `<div class="jobbox"><b><img class="cardIc" src="assets/ui/c_vip.webp" alt=""> VIP ${lv || '-'}</b> · เติมสะสม ฿${paid.toLocaleString()}${nx ? `<br><small>อีก ฿${(nx.thb - paid).toLocaleString()} ขึ้น VIP ${nx.lv} รับ 💎${nx.gems} + ป้าย 👑${nx.lv} ข้างชื่อ</small><div style="height:6px;background:#0002;border-radius:3px;margin-top:4px"><div style="height:100%;width:${Math.min(100, Math.round(paid / nx.thb * 100))}%;background:#f5b400;border-radius:3px"></div></div>` : '<br><small>VIP สูงสุดแล้ว 🏆</small>'}
    <small style="display:block;margin-top:4px;opacity:.8">${R.vip.map(t => `${paid >= t.thb ? '✅' : '👑'}${t.lv} ฿${t.thb}→💎${t.gems}`).join(' · ')}</small>${lv && R.vm ? (R.vm.thb >= R.vm.need[lv] ? `<div style="margin-top:4px">✨ <b>บัตรเรืองแสงเดือนนี้แล้ว</b> (เติมเดือนนี้ ฿${R.vm.thb.toLocaleString()})${R.vm.got ? ` · ได้ 💎${R.vm.gems[lv]} แล้ว` : ''}</div>` : `<div style="margin-top:4px">✨ เติมเดือนนี้อีก ฿${(R.vm.need[lv] - R.vm.thb).toLocaleString()} บัตร VIP ${lv} จะเรืองแสงถึงสิ้นเดือน + 💎${R.vm.gems[lv]}</div>`) : ''}${renew.length ? `<div style="margin-top:4px;color:var(--good)">🔁 ${renew.join(' + ')} ใกล้หมด · ต่ออายุตอนนี้รับโบนัส 💎${R.rnG}</div>` : ''}</div>`;
}
// ---- the shop window
const dsNum = n => n.toLocaleString('en-US'), dsDays = u => Math.max(0, Math.ceil((u - Date.now() - clockOff) / 864e5)), dsPack = id => payRes?.packs.find(p => p.id === id);
const dsCan = (p, to) => !(p.kind === 'outfit' && payRes.hasAngel && !to) && !(p.kind === 'starter' && (payRes.stBuy || to)) && !(p.kind === 'pass' && (payRes.prem && !to || !payRes.tpOn));
const dsBonus = (p, to) => !p.kind && payRes.first && !to ? Math.round(p.gems * payRes.bonus) : 0;
const dsBase = () => payRes.packs.filter(p => !p.kind).reduce((a, p) => p.thb < a.thb ? p : a), dsMore = p => p.gems / p.thb / (dsBase().gems / dsBase().thb);   // diamonds per baht against the smallest pack: the only "better value" this shop ever claims
const dsPic = (p, big) => p.kind === 'outfit' ? '<canvas data-wear="angel" width="220" height="220"></canvas>' : p.kind === 'title' ? big ? '<canvas class="dsMe" data-pp="title"></canvas>' : `<span class="dsTtl">${titleHtml(G.payTitle?.title || 'ผู้สนับสนุนเมือง', 8)}</span>` : `<img src="assets/${{ card: 'ui/c_month', pass: 'ui/c_vip', rename: 'ui/c_rename' }[p.kind] || 'gemshop/' + p.id}.webp?v=2" alt="">`;
function dsText(p) {   // [name, what you get, one more true line]
  const k = p.kind;
  return k === 'starter' ? ['แพ็กมือใหม่', `💎${p.gems} + ไข่สัตว์เลี้ยง ${p.eggs} ใบ`, `ได้เพชร ${dsMore(p).toFixed(1)} เท่าของแพ็กปกติ<br>ซื้อได้ครั้งเดียว`]
    : k === 'card' ? ['บัตรรายเดือน', `💎${p.total} ใน ${p.days} วัน`, `รับ 💎${p.gems} ทันที + กดรับวันละ 💎${p.daily}`]
    : k === 'pass' ? ['บัตร VIP', '💎350+ ไข่ 4 ใบ และเงิน', 'เปิดรางวัลพรีเมียมของพาสเมืองเดือนนี้ รับย้อนหลังได้']
    : k === 'outfit' ? [esc(ofName(G.outfitDefs?.angel) || 'ชุดเทวดา'), 'ชุดพิเศษมีออร่า ใส่ได้ตลอด', 'ไม่มีขายที่ร้านแฟชั่น']
    : k === 'title' ? ['ฉายาพิเศษ', 'ฉายาสีวิ้งวับบนหัว 30 วัน', 'ทุกคนในเมืองเห็น']
    : k === 'rename' ? ['บัตรเปลี่ยนชื่อ', 'เปลี่ยนชื่อได้ 1 ครั้ง', 'ปกติใช้ 💎100']
    : [`💎${dsNum(p.gems + dsBonus(p, paySel.to))}`, dsBonus(p, paySel.to) ? `รวมแถม ${dsNum(dsBonus(p, paySel.to))}` : 'เพชร', ''];
}
const dsLeft = u => dsDays(u) <= payRes.rnD ? `เหลือ ${dsDays(u)} วัน ต่อตอนนี้แถม 💎${payRes.rnG}` : `เหลือ ${dsDays(u)} วัน ซื้อต่อได้`, dsCard = () => dsDays(me.card?.until || 0) > 0;   // (renewing in the last days gives extra gems: server/vip.js)
const dsOwn = p => p.kind === 'card' && dsCard() ? dsLeft(me.card.until) : p.kind === 'title' && vipOnC() ? dsLeft(me.vipT) : p.kind === 'rename' && me.rnCard ? `มีอยู่ ${me.rnCard} ใบ ใช้ที่ ✏️ แก้ไขชื่อ`
  : p.kind === 'pass' && payRes.prem ? 'มีแล้วเดือนนี้' : p.kind === 'pass' && payRes.pLate ? 'ซื้อตอนนี้ได้พาสเดือนหน้าด้วย' : p.kind === 'outfit' && payRes.hasAngel ? 'มีชุดนี้แล้ว' : '';
const dsGems = o => o.gems + (o.bonus || (o.st === 'new' && !o.tn && payRes.first ? Math.round(o.gems * payRes.bonus) : 0));   // (the server adds the first-time extra when the money arrives)
const dsWhat = o => (dsPack(o.pack)?.kind ? dsText(dsPack(o.pack))[0] : `💎${dsNum(dsGems(o))}`) + (o.tn ? ` ให้ ${esc(o.tn)}` : '');
const dsGo = p => esc(JSON.stringify({ fn: 'payPack', id: p.id }));
function shopHtml() {
  const R = payRes, open = R && (R.on || R.pv), wait = (R?.my || []).find(o => o.st === 'new' && (o.qr || o.url)), friends = (me.contacts || []).length;
  const bal = `<span class="dsBal">มี <b>💎${me.gemInf ? '∞' : dsNum(me.gems || 0)}</b></span>`;
  let goods = `<div class="dsH">${bal}</div><div class="sub">${R ? `ระบบเติมเงินยังไม่เปิดให้บริการ${me.admin ? '<br>แอดมิน: ตั้งค่า SLIP2GO_SECRET + PROMPTPAY_ID หรือ PADDLE_API_KEY ใน Fly.io ก่อน' : ''}` : creds?.guest ? 'สมัครบัญชีก่อนถึงจะเติมเพชรได้' : 'กำลังโหลด…'}</div>`;
  if (open) {
    const top = [dsPack('starter'), (!dsCard() || dsDays(me.card.until) <= R.rnD) && dsPack('month'), dsPack('tpass'), dsPack('angel'), dsPack('month')].find(p => p && dsCan(p)), gems = R.packs.filter(p => !p.kind), best = gems.reduce((a, p) => dsMore(p) > dsMore(a) ? p : a), [n, g, w] = dsText(top);   // on top: the best deal this player can still buy
    goods = `<button class="dsTop" data-m="${dsGo(top)}"><span class="dsPic">${dsPic(top, 1)}</span><span class="dsTx"><b>${n}</b><strong>${g}</strong><small>${dsOwn(top) || w}</small></span><span class="dsPz">฿${top.thb}</span></button>
      <div class="dsH"><b>เติมเพชร</b>${bal}</div>${R.first ? `<div class="dsFirst"><img src="assets/gemshop/first.webp?v=2" alt=""><span><b>เติมครั้งแรก แถมเพิ่ม ${Math.round(R.bonus * 100)}%</b><small>จำนวนด้านล่างรวมของแถมแล้ว ใช้ได้ครั้งเดียว</small></span></div>` : ''}
      <div class="dsPacks">${gems.map(p => { const [a, b] = dsText(p), m = Math.round(dsMore(p) * 100 - 100); return `<button class="dsPack${p === best ? ' best' : ''}" data-m="${dsGo(p)}"><span class="dsPic">${dsPic(p)}</span>${m > 0 ? `<i>${p === best ? 'คุ้มสุด ' : ''}+${m}%</i>` : ''}<b>${a}</b><small>${b}</small><span class="dsPz">฿${p.thb}</span></button>`; }).join('')}</div>
      ${gems.length > 1 ? `<div class="dsNote">+% = ได้เพชรต่อบาทมากกว่าแพ็ก ฿${dsBase().thb}</div>` : ''}
      <div class="dsH"><b>ของพิเศษ</b></div>
      <div class="dsList">${['month', 'tpass', 'angel', 'vip', 'rncard', 'starter'].map(dsPack).filter(p => p && p !== top && !(p.kind === 'starter' && R.stBuy) && !(p.kind === 'pass' && !R.tpOn)).map(p => { const [a, b, c] = dsText(p), own = dsOwn(p), can = dsCan(p), gift = !can && friends;
        return `<button class="dsRow" ${can || gift ? '' : 'disabled'} data-m="${dsGo(p)}"><span class="dsPic">${dsPic(p)}</span><span class="dsTx"><b>${a}</b><small>${b}</small><small${own ? ' class="own"' : ''}>${own || c}</small></span><span class="dsPz">${can ? '' : gift ? 'ให้เพื่อน ' : ''}${can || gift ? `฿${p.thb}` : 'มีแล้ว'}</span></button>`; }).join('')}</div>`;
  }
  const want = Object.entries(G.outfitDefs || {}).filter(([id, o]) => o.gems && !o.adm && !o.nosale && (!o.g || o.g === me.gender) && !(me.outfits || []).includes(id)).sort((a, b) => ofGems(b[1]) - ofGems(a[1]))[0];   // the finest outfit you don't have yet
  const use = [want && ['wear', { fn: 'dsFashion', id: want[0] }, `<canvas data-wear="${want[0]}" width="240" height="220"></canvas>`, esc(ofName(want[1])), `💎${dsNum(ofGems(want[1]))} ที่ร้านแฟชั่น`],
    ['pass', { fn: 'openPass' }, '<img src="assets/gemshop/pass.webp?v=1" alt="">', 'พาสเมือง', 'เล่นสะสมแต้ม รับรางวัลฟรี', me.tp > 0 ? me.tp : 0],
    ['sup', { fn: 'open', kind: 'phone', set: { tab: 'support' } }, '<img src="assets/gemshop/support.webp?v=1" alt="">', 'สนับสนุน', 'ช่วยให้เมืองอยู่ต่อ']].filter(Boolean);
  const lv = R?.vip ? R.vip.filter(t => (R.paid || 0) >= t.thb).length : 0, nx = R?.vip?.[lv];
  return `<h2>ร้านเพชร</h2><div class="dsShop">
    ${wait ? `<button class="dsWait" data-m="${esc(JSON.stringify({ fn: 'payShow', ref: wait.ref }))}"><span>รอชำระ: ${dsWhat(wait)} ฿${wait.thb}</span><b>จ่ายต่อ</b></button>` : ''}${gcCard()}${goods}
    <div class="dsH"><b>ใช้เพชรกับอะไรดี</b></div><div class="dsUse n${use.length}">${use.map(([k, m, pic, a, b, n]) => `<button class="${k}" data-m="${esc(JSON.stringify(m))}">${n ? `<i>${n}</i>` : ''}<span class="dsPic">${pic}</span><b>${a}</b><small>${b}</small></button>`).join('')}</div>
    <details class="prefGroup"><summary>แลกเพชรเป็นเงิน และของแจกทั้งเมือง</summary>${gemSwapBox()}
    ${G.treats ? `<div class="list">${Object.values(G.treats).map(tr => `<div class="item"><div class="em">${tr.icon}</div><div class="nm"><b>${esc(tr.name)}</b><small>${esc(tr.desc)}</small></div>${B(`💎${tr.gems}`, { t: 'treat', k: tr.id }, 'primary', !me.gemInf && (me.gems || 0) < tr.gems)}</div>`).join('')}</div>` : ''}</details>
    ${open && R.vip ? `<details class="prefGroup"><summary>VIP${lv ? ' ' + lv : ''}${nx ? ` <small>อีก ฿${dsNum(nx.thb - (R.paid || 0))} ถึง VIP ${nx.lv} รับ 💎${nx.gems}</small>` : ''}</summary>${vipBox(R)}</details>` : ''}
    ${open && R.my?.length ? `<details class="prefGroup"><summary>รายการของฉัน (${R.my.length})</summary><div class="list">${R.my.map(o => { const st = PAY_ST[o.st] || [o.st, '#999'];
      return `<div class="item"><div class="nm">${dsWhat(o)} · ฿${o.thb}<small>${new Date(o.t).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · #${o.ref}${o.why ? '<br>⚠️ ' + esc(o.why) : ''}</small></div><b style="color:${st[1]};white-space:nowrap">${st[0]}</b>${o.st === 'new' && (o.qr || o.url) ? B('จ่ายต่อ', { fn: 'payShow', ref: o.ref }) : ''}</div>`; }).join('')}</div></details>` : ''}</div>`;
}
// ---- the paying page: one product (or one open order)
function topupHtml() {
  const R = payRes, h = `<h2>ชำระเงิน</h2><div class="dsShop pay">${B('‹ ร้านเพชร', { fn: 'open', kind: 'gems' }, 'dsBack')}`;
  if (!R) return `${h}<div class="sub">กำลังโหลด…</div></div>`;
  if (!R.on && !R.pv) return `${h}<div class="sub">ระบบเติมเงินยังไม่เปิดให้บริการ</div></div>`;
  const o = (R.my || []).find(x => x.ref === payOpenRef), pk = dsPack(o?.pack) || dsPack(paySel.pack) || dsPack('p100'), cs = me.contacts || [];
  if (paySel.to && !cs.some(c => c.p === paySel.to)) paySel.to = '';
  if (!R.methods[paySel.m]) paySel.m = Object.keys(R.methods)[0];
  const [n, g, w] = dsText(pk), can = dsCan(pk, paySel.to), card = paySel.m === 'paddle', of1 = Object.keys(R.methods).length > 1, thb = o ? o.thb : pk.thb;
  const hero = `<div class="dsTop pay"><span class="dsPic">${dsPic(pk, 1)}</span><span class="dsTx"><b>${o && !pk.kind ? `💎${dsNum(dsGems(o))}` : n}</b><strong>${o && !pk.kind ? '' : g}</strong><small>${o?.tn ? `ของขวัญให้ ${esc(o.tn)}` : o ? '' : w}</small></span><span class="dsPz">฿${thb}</span></div>`;
  if (o) return `${h}${hero}${o.st === 'paid' ? `<div class="dsBox"><b class="ok">สำเร็จ ของเข้าบัญชีแล้ว</b><small>รายละเอียดอยู่ในจดหมาย ✉️ · #${o.ref}</small>${B('กลับไปร้านเพชร', { fn: 'open', kind: 'gems' }, 'primary big')}</div>`
    : o.st === 'review' ? `<div class="dsBox"><b>แอดมินกำลังตรวจให้</b><small>${esc(o.why || '')}<br>แจ้งแอดมินพร้อมเลขรายการ #${o.ref}</small></div>`
    : o.qr ? `<div class="dsBox qr"><canvas id="payQr" data-qr="${esc(o.qr)}" data-ref="${o.ref}"></canvas>
      <small>พร้อมเพย์ ${esc(R.pp || '')}${R.to ? ` · ชื่อบัญชี <b>${esc(R.to)}</b>` : ''}</small>
      <ol><li>บันทึกรูป QR แล้วเปิดในแอปธนาคาร</li><li>เช็กชื่อบัญชี แล้วโอน <b>฿${thb}</b> พอดี</li><li>กลับมาส่งรูปสลิป ของเข้าทันทีเมื่อตรวจผ่าน</li></ol>
      <div class="grid2"><button type="button" id="payQrSave">💾 บันทึกรูป QR</button><button type="button" class="primary" id="paySlipPick">📷 ส่งสลิป</button></div><input type="file" id="paySlip" data-ref="${o.ref}" accept="image/*" hidden>
      ${B('กลับไปแก้ไข', { fn: 'payHide' }, 'dsLink')}<small>#${o.ref}</small></div>`
    : o.url && o.st === 'new' ? `<div class="dsBox"><b>ยังไม่ได้ชำระ</b><small>ถ้าจ่ายไปแล้ว กดเช็กอีกครั้ง · #${o.ref}</small><div class="grid2">${B('🔄 เช็ก', { fn: 'payCheck', ref: o.ref })}${B('💳 จ่ายต่อ', { fn: 'payGo', url: o.url }, 'primary')}</div>${B('กลับไปแก้ไข', { fn: 'payHide' }, 'dsLink')}</div>`
    : `<div class="dsBox"><b>รายการนี้ปิดแล้ว</b>${B('ชำระใหม่', { fn: 'payHide' }, 'primary')}</div>`}</div>`;
  return `${h}${R.sb ? '<div class="jobbox">🧪 โหมดทดสอบ (Sandbox) ไม่ตัดเงินจริง</div>' : ''}${hero}
    ${pk.kind === 'starter' || !cs.length ? '' : `<label class="dsF"><span>ให้ใคร</span><select id="payTo"><option value="">ซื้อให้ตัวเอง</option>${cs.map(c => `<option value="${esc(c.p)}" ${c.p === paySel.to ? 'selected' : ''}>🎁 ให้ ${esc(c.n)}</option>`).join('')}</select></label>`}
    ${of1 ? `<div class="dsF"><span>จ่ายด้วย</span><div class="dsWay">${B('พร้อมเพย์', { fn: 'payMethod', id: 'slip' }, card ? '' : 'on')}${B('บัตร / PayPal / Apple·Google Pay', { fn: 'payMethod', id: 'paddle' }, card ? 'on' : '')}</div></div>` : ''}
    <label class="dsOk"><input type="checkbox" id="payOk" ${paySel.ok ? 'checked' : ''}><span>ฉันอายุ 18 ปีขึ้นไป หรือผู้ปกครองอนุญาตแล้ว และเข้าใจว่าของที่ซื้อเป็นไอเทมในเกม แลกคืนเป็นเงินไม่ได้</span></label>
    ${!can ? `<button class="primary big" disabled>${dsOwn(pk) || 'ซื้อไม่ได้ตอนนี้'}${cs.length && pk.kind !== 'starter' ? ' · เลือกเพื่อนที่จะให้' : ''}</button>` : R.pv ? `<button class="primary big" disabled>⏳ เปิดชำระเร็วๆ นี้ · ฿${pk.thb}</button>` : B(`ชำระ ฿${pk.thb}`, { fn: 'payBuy' }, 'primary big')}
    <div class="dsNote">${card ? 'ไปหน้าชำระเงินของ Paddle รับบัตรเครดิต/เดบิต (รวมบัตรต่างประเทศ) PayPal Apple Pay Google Pay จ่ายเสร็จกลับเข้าเกม ของเข้าเองไม่ต้องส่งสลิป' : 'สแกน QR จากแอปธนาคารไหนก็ได้ แล้วส่งสลิป ระบบตรวจให้ทันที ใช้ได้เฉพาะสลิปที่โอนหลังกดชำระ'}<br>${cs.length || pk.kind === 'starter' ? '' : 'อยากซื้อเป็นของขวัญ เพิ่มเพื่อนในโทรศัพท์ก่อน<br>'}มีปัญหาแจ้งแอดมินพร้อมเลขรายการ · <a href="/terms.html" target="_blank">ข้อตกลง</a> · <a href="/refund.html" target="_blank">การคืนเงิน</a> · <a href="/currency.html" target="_blank">นโยบายเพชร</a> · <a href="/privacy.html" target="_blank">ความเป็นส่วนตัว</a></div></div>`;
}
let fsWant = '';   // 👗 the outfit tapped in the diamond shop: the fashion shop opens on its page, with it first
Object.assign(FN, {
  openTopup() { openPanel({ kind: 'gems' }); },
  payPack(m) { paySel.pack = m.id; paySel.to = ''; paySel.ok = false; payOpenRef = ''; FX.play('click'); openPanel({ kind: 'topup' }); },
  passBuy() { FN.payPack({ id: 'tpass' }); }, passGift() { FN.payPack({ id: 'tpass' }); },
  payMethod(m) { paySel.m = m.id; refreshPanel(true); },
  payBuy(m, root) {
    if (!paySel.ok) { const l = root.querySelector('.dsOk'); l?.classList.remove('miss'); void l?.offsetWidth; l?.classList.add('miss'); return toast('ติ๊กยืนยันก่อนชำระเงิน', '☑️'); }
    send({ t: 'pay', op: 'buy', pack: paySel.pack, m: paySel.m, ...(paySel.to ? { to: paySel.to } : {}) });
  },
  payShow(m) { payOpenRef = m.ref; openPanel({ kind: 'topup' }); },
  payHide() { const o = payRes?.my?.find(x => x.ref === payOpenRef); if (o) { paySel.pack = o.pack; paySel.ok = false; } payOpenRef = ''; refreshPanel(true); },
  dsFashion(m) { fsWant = m.id; closePanel(); setGuide('fashion', false, true); },   // (through the shop's door: its counter stands in the room, not on the town's map)
});
function offerPop(m) {
  if ($('#payBan') || panel?.kind === 'topup') return;
  const pk = m.pk, el = document.createElement('div'); el.id = 'payBan'; el.className = 'dsOff';
  el.innerHTML = `<div class="pbBox"><button class="pbX" title="ปิด">✕</button>${m.why === 'lv' ? '<small>เลเวลอัปแล้ว!</small>' : ''}<b>${esc(pk.name)}</b><img src="assets/gemshop/starter.webp?v=2" alt="">
    <strong>💎${pk.gems} + ไข่สัตว์เลี้ยง ${pk.eggs} ใบ</strong><small>ซื้อได้ครั้งเดียวต่อบัญชี</small><button class="pbGo">แค่ ฿${pk.thb} ดูเลย</button></div>`;
  const close = () => el.remove();
  el.querySelector('.pbX').onclick = close; el.onclick = e => { if (e.target === el) close(); };
  el.querySelector('.pbGo').onclick = () => { close(); FN.payPack({ id: pk.id }); };
  document.body.appendChild(el); FX.play('chime');
}
// ---- the 💎 button on the HUD: a tag while the first top-up still gives extra, and a glint every 25 s (only then something moves)
let dsShine = 0;
setInterval(() => {
  const b = $('#topupBtn'); if (!b || !me) return;
  const gc = gcOn() && me.gcn, tag = gc ? tr('กาชา') : me.fb ? `+${me.fb}%` : ''; if (b.dataset.tag !== tag) { b.dataset.tag = tag; b.classList.toggle('gc', !!gc); }   // 🎱 until they have looked at the machine once
  $('#meGems')?.classList.toggle('plus', !!G?.pay?.on);
  if (!panel && !ECO && !document.hidden && performance.now() - dsShine > 25000) { dsShine = performance.now(); b.classList.add('shine'); setTimeout(() => b.classList.remove('shine'), 1300); }
}, 1500);
