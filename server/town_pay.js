'use strict';
// 💎 real-money top-up: orders, slips, cards, VIP letters: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const BEAM = require('./beam'), D = require('./data'), MONEY = require('./money'), PADDLE = require('./paddle'), PAY = require('./pay'), VIP = require('./vip');
module.exports = town => {
const {
  accounts, addItem, byPhone, dayKey, dayNum, feed, gdirty, lk, markMe, now, passCanBuy, passLate, passNext, passOn, passPrem, passSeason, payOn, payPv, send,
  sendRoster, sysMail, toast,
} = town;

// ------------------------------------------------------------------ 💎 real-money top-up (PromptPay QR + slip check by Slip2Go, see pay.js)
const PAY_OPEN = 6;   // at most this many unpaid orders per player in 15 minutes
const PAY_TTL = 24 * 3600e3;
function payMine(a) { const l = lk(a); return Object.values(town.payOrders).filter(o => o.l === l && o.st !== 'exp').sort((x, y) => y.t - x.t).slice(0, 10).map(o => ({ ref: o.ref, pack: o.pack, gems: o.gems, bonus: o.bonus || 0, thb: o.thb, m: o.m, t: o.t, st: o.st, why: o.st === 'review' ? o.why || '' : '', ...(o.st === 'new' && o.m === 'slip' ? { qr: PAY.promptPayQR(o.thb) } : {}), ...(o.st === 'new' && o.m !== 'slip' && o.url ? { url: o.url } : {}) })); }
const payMethods = () => MONEY.payMethodsOf(PAY.ON, PADDLE.ON);
function payView(a) {
  return { t: 'pay', on: payOn() ? 1 : 0, pv: payPv() ? 1 : 0, sb: PADDLE.ON && PADDLE.SANDBOX ? 1 : 0, packs: PAY.PACKS, first: a.paidG ? 0 : 1, bonus: PAY.FIRST_BONUS, methods: payMethods(), banks: {}, my: payMine(a), gems: a.gems || 0,
    vipT: a.vipT || 0, stBuy: a.stBuy ? 1 : 0, tpOn: passOn() ? 1 : 0, prem: passCanBuy(a) ? 0 : 1, pLate: passLate() ? 1 : 0, hasAngel: (a.outfits || []).includes('angel') ? 1 : 0, paid: a.paidThb || 0, vip: VIP.TIERS, vm: { ...VIP.monthOf(a, now()), need: VIP.MONTH.map(x => x && x.thb), gems: VIP.MONTH.map(x => x && x.gems) }, rnD: VIP.RENEW_DAYS, rnG: VIP.RENEW_GEMS, to: PAY.NAME, pp: PAY.ppShow() };
}
function payOp(a, m) {
  if (m.op === 'view') return send(a, payView(a));
  if (m.op === 'check' || m.op === 'slip') {
    const o = town.payOrders[String(m.ref || '')]; if (!o || o.l !== lk(a)) return send(a, payView(a));
    if (o.st === 'paid') { send(a, payView(a)); return toast(a, 'รายการนี้สำเร็จแล้ว ของเข้าบัญชีเรียบร้อย ดูรายละเอียดในจดหมาย ✉️', '💎'); }
    if (m.op === 'check') { if (o.m !== 'slip' && o.st === 'new') return cardVerify(o.ref, 'player').then(() => send(a, payView(a))); return send(a, payView(a)); }
    if (o.m !== 'slip') return;
    const qr = String(m.qr || '').trim();
    if (!/^[\x20-\x7e]{20,400}$/.test(qr)) return toast(a, 'อ่าน QR บนสลิปไม่ได้ ลองใช้รูปสลิปเต็มๆ ที่บันทึกจากแอปธนาคาร', '📷', false);
    if (o.st !== 'new' && o.st !== 'review') return toast(a, 'รายการนี้ปิดไปแล้ว กดชำระใหม่อีกครั้ง', '⏳', false);
    if ((o.tries || 0) >= 8) return toast(a, 'ส่งสลิปหลายครั้งเกินไป แจ้งแอดมินพร้อมเลขรายการ #' + o.ref, '⚠️', false);
    o.tries = (o.tries || 0) + 1; o.qr = qr; gdirty();
    toast(a, 'กำลังตรวจสลิป…', '🔎');
    return payVerify(o.ref, 'player').then(() => {
      send(a, payView(a)); const x = town.payOrders[o.ref];
      if (x?.st !== 'paid') toast(a, (x?.why || 'ตรวจสลิปไม่ผ่าน') + (x?.st === 'review' ? ' · แอดมินจะตรวจให้' : ''), '⚠️', false);
    });
  }
  if (m.op !== 'buy') return;
  const how = m.m === 'paddle' ? 'paddle' : 'slip';
  if (!payMethods()[how]) return toast(a, payOn() ? 'ช่องทางนี้ยังไม่เปิด เลือกช่องทางอื่น' : 'ระบบเติมเงินยังไม่เปิดให้บริการ', '💎', false);
  const pk = PAY.PACKS.find(p => p.id === m.pack);
  if (!pk) return toast(a, 'เลือกแพ็กก่อน', '💎', false);
  const g = m.to ? byPhone.get(String(m.to)) : null;   // 🎁 gift to a friend in my contacts
  if (m.to && (!g || g === a || !(a.contacts || []).some(c => c.p === g.phone))) return toast(a, 'ส่งของขวัญได้เฉพาะเพื่อนในรายชื่อโทรศัพท์', '🎁', false);
  if (pk.kind === 'starter' && (g || a.stBuy)) return toast(a, g ? 'แพ็กมือใหม่ซื้อให้เพื่อนไม่ได้' : 'คุณซื้อแพ็กมือใหม่ไปแล้ว (ซื้อได้ครั้งเดียว)', '🎁', false);
  if (pk.kind === 'pass' && !passOn()) return toast(a, 'พาสเมืองเริ่ม 1 ธ.ค. นี้ รอซื้อวันนั้นนะ', '🎟️', false);
  if (!g && pk.kind === 'pass' && !passCanBuy(a)) return toast(a, passLate() ? 'คุณมีพาสเมืองเดือนนี้และเดือนหน้าแล้ว' : 'คุณมีพาสเมืองเดือนนี้แล้ว', '🎟️', false);
  if (!g && pk.kind === 'outfit' && (a.outfits || []).includes(pk.of)) return toast(a, 'คุณมีชุดนี้แล้ว', '👗', false);
  const l = lk(a), t = now(), to = g ? lk(g) : undefined;
  const same = Object.values(town.payOrders).find(o => o.l === l && o.st === 'new' && o.pack === pk.id && o.to === to && o.m === how && t - o.t < 30 * 60e3 && (how === 'slip' || o.url));
  if (same) { send(a, payView(a)); return send(a, how !== 'slip' ? { t: 'payredir', url: same.url } : { t: 'payqr', ref: same.ref }); }   // reuse the open order of the same pack
  if (Object.values(town.payOrders).filter(o => o.l === l && o.st === 'new' && t - o.t < 15 * 60e3).length >= PAY_OPEN) return toast(a, 'มีรายการที่ยังไม่จ่ายหลายรายการแล้ว รอสักครู่ค่อยลองใหม่', '⏳', false);
  let ref; do ref = PAY.newRef(); while (town.payOrders[ref]);
  town.payOrders[ref] = { ref, l, n: a.name, pack: pk.id, gems: pk.gems, thb: pk.thb, m: how, t, st: 'new', ...(g ? { to, tn: g.name } : {}) };
  payPrune(); gdirty();
  if (how === 'slip') { send(a, payView(a)); return send(a, { t: 'payqr', ref }); }
  const o = town.payOrders[ref];   // 💳 Paddle: make a transaction, send the player to /pay (Paddle overlay); back to /?paid=<ref>
  PADDLE.createTxn(ref, pk.thb, (pk.name || `💎${pk.gems}`) + ' · Lifetown', PAY.BASE ? PAY.BASE + '/pay?ref=' + ref : '').then(r => {
    if (!r.ok) { o.st = 'void'; o.why = r.why; gdirty(); console.log('paddle txn fail', ref, r.why); send(a, payView(a)); return toast(a, 'เปิดหน้าชำระเงินไม่สำเร็จ ลองใหม่ หรือใช้ช่องทางอื่น', '💳', false); }
    o.bid = r.id; o.url = r.url; gdirty(); send(a, payView(a)); send(a, { t: 'payredir', url: r.url });
  });
}
// 💳 ask Paddle (or Beam, old orders) whether this order was paid (return link, webhook, poll, admin) -> credit once
async function cardVerify(ref, src) {
  const o = town.payOrders[ref]; if (!o || o.m !== 'beam' && o.m !== 'paddle' || o.st !== 'new' && o.st !== 'review' || o.busy || !o.bid) return;
  o.busy = 1;
  try {
    const r = await (o.m === 'paddle' ? PADDLE.checkTxn(o) : BEAM.checkLink(o));
    if (town.payOrders[ref] !== o || o.st === 'paid' || o.st === 'void') return;
    if (r.st === 'paid') { o.slip = o.m + ':' + o.bid; return payCredit(o, o.m); }
    if (r.st === 'dead' && o.st === 'new') { o.st = 'exp'; gdirty(); return; }
    if (r.st === 'bad' && o.st === 'new') { o.st = 'review'; o.why = r.why; gdirty(); console.log(o.m + ' review', ref, src, r.why); return; }
    if (r.why && src !== 'poll') console.log(o.m + ' check', ref, src, r.why);
  } finally { delete o.busy; }
}
let beamTick = 0;
setInterval(() => {   // 💳 webhooks can be lost: look at open card orders every minute for 2 h, then every 10 min until they expire
  if (!BEAM.ON && !PADDLE.ON) return; beamTick++; const t = now();
  const open = Object.values(town.payOrders).filter(o => (o.m === 'beam' ? BEAM.ON : o.m === 'paddle' && PADDLE.ON) && o.st === 'new' && o.bid && (t - o.t < 2 * 3600e3 || beamTick % 10 === 0)).slice(0, 30);
  (async () => { for (const o of open) await cardVerify(o.ref, 'poll'); })().catch(e => console.error('beamPoll', e));
}, 60e3).unref?.();
const slipBusy = new Set();
async function payVerify(ref, src) {
  if (town.payOrders[ref]?.m === 'beam' || town.payOrders[ref]?.m === 'paddle') return cardVerify(ref, src);
  const o = town.payOrders[ref]; if (!o || o.st === 'paid' || o.st === 'void' || o.busy || o.m !== 'slip' || !o.qr) return;
  if (slipBusy.has(o.qr)) return;
  o.busy = 1; slipBusy.add(o.qr);
  try {
    const r = await PAY.checkSlip(o.qr);
    if (town.payOrders[ref] !== o || o.st === 'paid') return;
    if (!r.ok) { o.why = r.why; if (!r.retry && !r.bad) o.st = 'review'; o.code = r.code; gdirty(); console.log('pay slip', ref, src, r.code, r.why, r.raw ? JSON.stringify(r.raw).slice(0, 400) : ''); return; }
    const used = Object.values(town.payOrders).find(x => x !== o && x.slip === r.transRef && x.st !== 'void') || town.paidSlips.includes(r.transRef);
    o.code = r.code;
    if (used) { o.why = 'สลิปนี้เคยใช้กับรายการอื่นแล้ว'; gdirty(); return; }
    if (r.dup && Object.values(town.payOrders).some(x => x.st === 'paid' && x.slip === r.transRef)) { o.why = 'สลิปนี้เคยใช้เติมไปแล้ว'; gdirty(); return; }
    if (r.dup) console.log('pay slip dup but unused here, continuing', ref, r.transRef);   // Slip2Go remembered our own earlier check
    if (r.amount + 0.001 < o.thb) { o.why = `ยอดในสลิป ฿${r.amount} ไม่ถึงราคา ฿${o.thb}`; o.st = 'review'; o.slip = r.transRef; gdirty(); return; }
    if (!r.when || r.when < o.t - 10 * 60e3) { o.why = r.when ? 'สลิปนี้โอนก่อนกดสั่งซื้อ' : 'อ่านเวลาในสลิปไม่ได้'; o.st = 'review'; o.slip = r.transRef; o.paidAmt = r.amount; gdirty(); console.log('pay slip time', ref, r.when); return; }   // real money: an admin checks it (was a dead end for the player)
    o.slip = r.transRef; o.paidAmt = r.amount;
    if (r.recvOk !== true) { o.st = 'review'; o.why = r.recvOk === false ? 'ชื่อผู้รับเงินในสลิปไม่ตรงกับบัญชีของเกม' : 'รอแอดมินตรวจชื่อผู้รับในสลิป (ยังไม่ได้ตั้ง SLIP_RECEIVER)'; gdirty(); console.log('pay slip review', ref, o.why, JSON.stringify(r.raw?.data?.receiver || {}).slice(0, 300)); return; }
    payCredit(o, 'slip');
  } finally { delete o.busy; slipBusy.delete(o.qr); }
}
function payCredit(o, by) {
  const x = accounts.get(o.to || o.l), b = accounts.get(o.l) || x; if (!x) { o.st = 'review'; o.why = 'ไม่พบบัญชีผู้เล่น'; gdirty(); return; }
  const pk = PAY.PACKS.find(p => p.id === o.pack) || {};
  let got;
  const rb = !o.to && (pk.kind === 'card' || pk.kind === 'title') ? VIP.renewBonus(pk.kind === 'card' ? x.card?.until || 0 : x.vipT || 0, now()) : 0;   // 🔁 renewed in the last 3 days
  if (pk.kind === 'card') {                  // 💳 monthly card: 30 more days (stacks) + 💎100 now; the daily 💎20 is claimed in game
    x.card = { until: Math.max(now(), x.card?.until || 0) + pk.days * 864e5, last: x.card?.last || '' }; x.gems = (x.gems || 0) + pk.gems; o.bonus = 0; o.gave = { gems: pk.gems, card: pk.days * 864e5 };
    got = `บัตรรายเดือน 30 วัน + 💎${pk.gems} ทันที · กดรับ 💎${pk.daily} ทุกวันได้ถึง ${new Date(x.card.until + 7 * 3600e3).toISOString().slice(0, 10)}`;
  } else if (pk.kind === 'pass') {           // 🎟️ this month's premium track (already had it → diamonds instead)
    o.bonus = 0;
    if (!passCanBuy(x)) { x.gems = (x.gems || 0) + D.PASS.refund; o.gave = { gems: D.PASS.refund }; got = `💎${D.PASS.refund} (มีพาสเมืองอยู่แล้ว)`; }
    else {
      const late = passLate(), had = passPrem(x); o.gave = {};
      if (!had) { x.tpassP = passSeason(); o.gave.pass = x.tpassP; }
      if (late) { x.tpassN = passNext(); o.gave.next = x.tpassN; }
      got = had ? `พาสเมืองพรีเมียมเดือนหน้า (${x.tpassN})` : `พาสเมืองพรีเมียมเดือนนี้${late ? ` + เดือนหน้า (${x.tpassN}) ฟรี เพราะซื้อช่วง 3 วันสุดท้ายของเดือน` : ''} (รับรางวัลย้อนหลังได้ทุกขั้นที่ปุ่ม 🎟️)`;
    }
  } else if (pk.kind === 'rename') {         // ✏️ rename card: one free rename, kept until used
    o.bonus = 0; x.rnCard = (x.rnCard || 0) + 1; o.gave = { rn: 1 }; got = 'บัตรเปลี่ยนชื่อ 1 ใบ (กด ✏️ แก้ไขชื่อ ในโปรไฟล์ ใช้ได้ฟรี)';
  } else if (pk.kind === 'starter') {        // 🎁 one-time starter pack
    o.bonus = 0; x.stBuy = 1; x.gems = (x.gems || 0) + pk.gems; addItem(x, 'petegg', pk.eggs); o.gave = { gems: pk.gems, eggs: pk.eggs, st: 1 };
    got = `💎${pk.gems} + 🥚 ไข่สัตว์เลี้ยง x${pk.eggs} (เปิดไข่ได้ในกระเป๋า 🎒)`;
  } else if (pk.kind === 'title') {                 // supporter title: +30 days (stacks), switched on right away
    const T = D.PAY_TITLE; x.vipT = Math.max(now(), x.vipT || 0) + T.days * 86400e3; x.title = T.id; o.bonus = 0; o.gave = { vip: T.days * 86400e3 };
    got = `ฉายาพิเศษ «${T.title}» ใช้ได้ถึง ${new Date(x.vipT + 7 * 3600e3).toISOString().slice(0, 10)} (ใส่ให้แล้ว เปลี่ยนได้ที่ 🏅 ฉายา)`;
  } else if (pk.kind === 'outfit') {         // angel / fairy outfit by gender; if they already had it, refund as diamonds
    const OF = D.OUTFITS[pk.of], nm = x.gender === 'f' && OF.nf ? OF.nf : OF.name; o.bonus = 0;
    if ((x.outfits || []).includes(pk.of)) { x.gems = (x.gems || 0) + 300; o.gave = { gems: 300 }; got = `คุณมี${nm}อยู่แล้ว จึงเปลี่ยนเป็น 💎300 ให้แทน`; }
    else { x.outfits = [...(x.outfits || []), pk.of]; x.outfit = pk.of; o.gave = { of: pk.of }; got = `${nm} (ใส่ให้แล้ว ถอด/ใส่ได้ที่ ⚙️ ตั้งค่า)`; }
  } else {
    o.bonus = o.to || x.paidG ? 0 : Math.round(o.gems * PAY.FIRST_BONUS); if (!o.to) x.paidG = 1;
    x.gems = (x.gems || 0) + o.gems + o.bonus; o.gave = { gems: o.gems + o.bonus, fb: o.bonus ? 1 : 0 }; got = `💎${o.gems}${o.bonus ? ` + โบนัสเติมครั้งแรก 💎${o.bonus}` : ''}`;
  }
  if (rb) { x.gems = (x.gems || 0) + rb; o.gave.gems = (o.gave.gems || 0) + rb; got += ` + โบนัสต่ออายุ 💎${rb}`; }
  b.paidN = (b.paidN || 0) + 1; b.paidThb = (b.paidThb || 0) + o.thb; VIP.addMonth(b, o.thb, now());
  o.st = 'paid'; o.paidT = now(); o.by = by; delete o.why; x.sd = b.sd = true; town.dirty = true; town.saveAt = 0; gdirty();
  console.log('pay credited', o.ref, o.l, o.to || '', o.pack, o.thb, by);
  if (o.to) {
    sysMail(x, `🎁 คุณได้รับของขวัญจาก ${b.name}!\n\nได้รับ ${got}\n\nอย่าลืมขอบคุณเพื่อนนะ 💖`);
    sysMail(b, `🎁 ส่งของขวัญสำเร็จ!\n\n${o.tn || x.name} ได้รับ ${got.replace(/ \(ใส่ให้แล้ว.*\)$/, '')}\nยอดชำระ ฿${o.thb} · รายการ ${o.ref}\n\nขอบคุณที่สนับสนุนเมืองของเรานะ 💖`);
  } else sysMail(x, `💖 ชำระเงินสำเร็จ!\n\nได้รับ ${got}\nยอดชำระ ฿${o.thb} · รายการ ${o.ref}\n\nขอบคุณที่สนับสนุนเมืองของเรานะ 💖${x.gsub ? '' : '\n\n🔑 แนะนำ: ผูกบัญชี Google ที่ ⚙️ ตั้งค่า กันคนเดา PIN และเข้าเกมได้แม้ลืม PIN'}`);
  vipGive(b, true);
  { const mg = VIP.monthGrant(b, now()); if (mg) { const lv = VIP.lvOf(b.paidThb); sysMail(b, `✨ บัตร VIP ${lv} ของคุณเรืองแสงเดือนนี้แล้ว!\n\nเติมเดือนนี้ครบ ฿${VIP.MONTH[lv].thb} ได้รับ 💎${mg}\nบัตรบนป้ายชื่อและในแชทจะวิบวับถึงสิ้นเดือน`); if (b.ws) toast(b, `✨ บัตร VIP เรืองแสงเดือนนี้! +💎${mg}`, '💳'); } }
  for (const y of new Set([x, b])) if (y.ws) { markMe(y); sendRoster(); send(y, payView(y)); }
}
// 👑 reached a new VIP tier: 💎 by mail + tell the town (loud only on a real payment, not the login catch-up)
function vipGive(a, loud) {
  const got = VIP.grant(a); if (!got.length) return; a.sd = true; town.dirty = true;
  const lv = got[got.length - 1].lv, g = got.reduce((s, t) => s + t.gems, 0), nx = VIP.next(a.paidThb);
  sysMail(a, `👑 ยินดีด้วย! คุณขึ้นเป็น VIP ${lv}\n\nได้รับ 💎${g} แล้ว · มีป้าย 👑${lv} ข้างชื่อให้ทุกคนเห็น${nx ? `\nเติมสะสมอีก ฿${nx.thb - (a.paidThb || 0)} ขึ้น VIP ${nx.lv} รับ 💎${nx.gems}` : '\nคุณคือ VIP สูงสุดของเมือง 🏆'}`);
  if (loud) { feed(`👑 ${a.name} ขึ้นเป็น VIP ${lv} ของเมือง Lifetown! ขอบคุณที่สนับสนุนเมือง 💖`); if (a.ws) toast(a, `👑 ขึ้น VIP ${lv}! ได้ 💎${g}`, '👑'); }
}
// ↩️ take back what an order gave (a test payment, a refund or a chargeback) and mark it void; unpaid orders are just cancelled
function payRevoke(o, by) {
  if (o.st !== 'paid') { o.st = 'void'; o.by = by; o.why = 'ยกเลิกโดยแอดมิน'; gdirty(); return 'ยกเลิกรายการแล้ว'; }
  const x = accounts.get(o.to || o.l), b = accounts.get(o.l) || x, pk = PAY.PACKS.find(p => p.id === o.pack) || {};
  const gave = o.gave || (pk.kind === 'title' ? { vip: D.PAY_TITLE.days * 86400e3 } : pk.kind === 'outfit' ? { of: pk.of } : { gems: (o.gems || 0) + (o.bonus || 0), fb: o.bonus ? 1 : 0 });
  let what = '';
  if (x) {
    if (gave.card && x.card) { x.card.until = Math.max(0, x.card.until - gave.card); what = 'บัตรรายเดือน 30 วัน + '; }
    if (gave.vip) { x.vipT = Math.max(0, (x.vipT || 0) - gave.vip); if (x.vipT <= now()) { x.vipT = 0; if (x.title === D.PAY_TITLE.id) x.title = ''; } what = 'ฉายาผู้สนับสนุน 30 วัน'; }
    if (gave.pass && x.tpassP === gave.pass) { x.tpassP = ''; what = 'พาสเมืองพรีเมียม'; }
    if (gave.next && x.tpassN === gave.next) { x.tpassN = ''; what = (what ? what + ' + ' : '') + 'พาสเดือนหน้า'; }
    if (gave.rn) { x.rnCard = Math.max(0, (x.rnCard || 0) - gave.rn); what = 'บัตรเปลี่ยนชื่อ + '; }
    if (gave.st) { x.stBuy = 0; if (gave.eggs) addItem(x, 'petegg', -Math.min(gave.eggs, x.inv?.petegg || 0)); what = 'แพ็กมือใหม่ + '; }
    if (gave.of) { x.outfits = (x.outfits || []).filter(i => i !== gave.of); if (x.outfit === gave.of) x.outfit = ''; what = 'ชุดเทวดา/นางฟ้า'; }
    if (gave.gems) { const had = x.gems || 0; x.gems = Math.max(0, had - gave.gems); if (gave.fb) x.paidG = 0; what = `💎${gave.gems}` + (had < gave.gems ? ` (มีเหลือ 💎${had} จึงหักได้เท่านั้น)` : ''); }
    if (b) { b.paidN = Math.max(0, (b.paidN || 0) - 1); b.paidThb = Math.max(0, (b.paidThb || 0) - o.thb); if (b.paidM && b.paidM.k === VIP.monthKey(o.paidT || 0)) VIP.addMonth(b, -o.thb, o.paidT); const dg = VIP.drop(b); if (dg) what += ` + รางวัล VIP 💎${dg}`; b.sd = true; } x.sd = true; town.dirty = true;
    sysMail(x, `ℹ️ รายการเติมเงิน ${o.ref} ถูกยกเลิก\n\nรายการนี้ไม่ได้มีการชำระเงินจริง (เช่น จ่ายในโหมดทดสอบ) ระบบจึงดึง ${what} คืน\nถ้าคิดว่าผิดพลาด แจ้งแอดมินพร้อมเลขรายการได้เลย`);
    if (x.ws) { markMe(x); sendRoster(); send(x, payView(x)); }
  }
  o.st = 'void'; o.voidT = now(); o.by = by; o.why = 'ดึงของคืนแล้ว: ' + (what || '-'); gdirty();
  console.log('pay revoked', o.ref, o.l, o.pack, by);
  return `ดึงคืนแล้ว: ${what || '-'}`;
}
function payPrune() {
  const t = now(), all = Object.values(town.payOrders);
  for (const o of all) if (o.st === 'new' && t - o.t > PAY_TTL) o.st = 'exp';
  if (all.length > 3000) for (const o of all.sort((x, y) => x.t - y.t).slice(0, all.length - 3000)) if (o.st !== 'review') { if (o.st === 'paid' && o.slip) town.paidSlips.push(o.slip); delete town.payOrders[o.ref]; }
  if (town.paidSlips.length > 50000) town.paidSlips = town.paidSlips.slice(-50000);
}
function payAdminView() {
  const all = Object.values(town.payOrders).sort((x, y) => y.t - x.t), paid = all.filter(o => o.st === 'paid'), d = dayKey();
  const sum = l => l.reduce((s, o) => s + o.thb, 0), today = paid.filter(o => new Date(o.paidT + 7 * 3600e3).toISOString().slice(0, 10) === d);
  return { t: 'payadmin', on: payOn() ? 1 : 0, beam: PADDLE.ON ? (PADDLE.SANDBOX ? 2 : 1) : 0, sb: 0, sk: PAY.SK ? 1 : 0, pp: PAY.ppShow(), to: PAY.NAME, recv: PAY.RECV ? 1 : 0, total: sum(paid), n: paid.length, today: sum(today), todayN: today.length,
    ...(() => { const N = 30, d0 = dayNum() - N + 1, days = Array(N).fill(0); let month = 0; for (const o of paid) { const i = dayNum(o.paidT || o.t) - d0; if (i >= 0 && i < N) days[i] += o.thb; if (new Date((o.paidT || o.t) + 7 * 3600e3).toISOString().slice(0, 7) === d.slice(0, 7)) month += o.thb; } return { d0, days, month }; })(),
    review: all.filter(o => o.st === 'review').length, list: all.filter((o, i) => o.st !== 'exp' && (o.st === 'review' || i < 300)).map(({ busy, ...o }) => o) };
}

return {
  cardVerify, payAdminView, payCredit, payOp, payRevoke, payVerify, vipGive,
};
};
