// 💳 Beam Checkout (https://beamcheckout.com): a second way to pay. The player goes to Beam's own payment page
// (card incl. foreign cards, PromptPay, e-wallets, mobile banking) and comes back to the game.
// The game never trusts a webhook or the return link: it always asks Beam itself (GET payment link with our key)
// and credits only a link that Beam says is PAID, for this order's ref and this order's amount.
// Keys live only in the server's environment (Fly.io secrets):
//   BEAM_MERCHANT_ID  merchant id from the Beam dashboard
//   BEAM_API_KEY      API key from the Beam dashboard
//   BEAM_SANDBOX=1    use Beam's Playground (no real money) — try this first
//   BEAM_UNIT         'satang' (default, 1 baht = 100) or 'baht': how Beam reads amounts. Check on the Playground
//                     payment page that a ฿19 pack shows ฿19.00.
// Webhook (optional, makes it instant): in the Beam dashboard point it at <PUBLIC_URL>/beam/hook
const MID = (process.env.BEAM_MERCHANT_ID || '').trim();
const KEY = (process.env.BEAM_API_KEY || '').trim();
const SANDBOX = /^(1|true|yes)$/i.test(process.env.BEAM_SANDBOX || '');
const MUL = /^baht$/i.test(process.env.BEAM_UNIT || '') ? 1 : 100;
const API = (process.env.BEAM_API || (SANDBOX ? 'https://playground.api.beamcheckout.com' : 'https://api.beamcheckout.com')).replace(/\/+$/, '') + '/api/v1';
const ON = !!(MID && KEY);

const amt = thb => Math.round(thb * MUL);
const auth = () => 'Basic ' + Buffer.from(`${MID}:${KEY}`).toString('base64');

async function call(method, path, body) {
  const r = await fetch(API + path, {
    method, signal: AbortSignal.timeout(20000),
    headers: { Authorization: auth(), 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, j };
}

// body of "create payment link"
function linkBody(ref, thb, name, back, t) {
  return {
    order: { currency: 'THB', netAmount: amt(thb), referenceId: ref, description: String(name || 'Lifetown').slice(0, 100), orderItems: [{ itemName: String(name || 'Lifetown').slice(0, 100), price: amt(thb), quantity: 1 }] },
    linkSettings: { card: { isEnabled: true }, qrPromptPay: { isEnabled: true }, eWallets: { isEnabled: true }, mobileBanking: { isEnabled: true } },
    redirectUrl: back, collectPhoneNumber: false, collectDeliveryAddress: false,
    expiresAt: new Date(t + 24 * 3600e3).toISOString(),
  };
}
// -> { ok, id, url, why }
async function createLink(ref, thb, name, back, t = Date.now()) {
  try {
    const r = await call('POST', '/payment-links', linkBody(ref, thb, name, back, t));
    const id = r.j.id || r.j.paymentLinkId, url = r.j.url;
    if (r.status >= 300 || !id || !String(url || '').startsWith('https:')) return { ok: false, why: `Beam ${r.status} ${r.j.error?.errorMessage || r.j.message || ''}`.trim() };
    return { ok: true, id: String(id), url };
  } catch (e) { return { ok: false, why: 'ติดต่อ Beam ไม่ได้ ' + (e.message || e) }; }
}
// Beam's answer about a link vs our order -> 'paid' | 'open' | 'dead' | 'bad' (+ why)
function judge(o, j) {
  const st = String(j.status || '').toUpperCase(), ord = j.order || {};
  if (st === 'PAID') {
    if (String(ord.referenceId || '') !== o.ref) return { st: 'bad', why: 'เลขรายการจาก Beam ไม่ตรงกัน' };
    if (String(ord.currency || 'THB') !== 'THB' || +ord.netAmount + 1e-6 < amt(o.thb)) return { st: 'bad', why: `ยอดที่ Beam รับ (${ord.netAmount}) ไม่ถึงราคา ฿${o.thb}` };
    return { st: 'paid' };
  }
  if (st === 'EXPIRED' || st === 'DISABLED' || st === 'VOIDED') return { st: 'dead' };
  if (st === 'REFUNDED') return { st: 'bad', why: 'Beam แจ้งว่ารายการนี้คืนเงินแล้ว' };
  return { st: 'open' };
}
// -> { st, why, retry }
async function checkLink(o) {
  if (!o.bid) return { st: 'open' };
  try {
    const r = await call('GET', '/payment-links/' + encodeURIComponent(o.bid));
    if (r.status >= 300) return { st: 'open', retry: true, why: 'Beam ' + r.status };
    return judge(o, r.j);
  } catch (e) { return { st: 'open', retry: true, why: 'ติดต่อ Beam ไม่ได้ ' + (e.message || e) }; }
}
// a webhook body (payment link paid / charge succeeded) -> our order ref, or ''. Only a hint: the order is always re-checked.
function hookRef(j) { return String(j?.order?.referenceId || j?.data?.order?.referenceId || j?.referenceId || j?.data?.referenceId || '').replace(/\D/g, '').slice(0, 20); }

module.exports = { ON, SANDBOX, MUL, amt, linkBody, createLink, judge, checkLink, hookRef };
