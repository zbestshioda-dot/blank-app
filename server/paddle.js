// 💳 Paddle (https://paddle.com): card / Apple Pay / Google Pay / PayPal via the Paddle overlay checkout. Replaces Beam.
// The game never trusts the webhook or the return link: it always asks Paddle itself (GET transaction with our key)
// and credits only a transaction Paddle says is paid/completed, for this order ref, in THB, for at least the price.
// Keys live only in the server environment (Fly.io secrets):
//   PADDLE_API_KEY       API key (Developer tools → Authentication). Sandbox keys contain "_sdbx_" → sandbox API.
//   PADDLE_CLIENT_TOKEN  client-side token (same page; starts with test_ in sandbox, live_ in live). Public, shown to the browser.
//   PADDLE_SANDBOX=1     optional: force sandbox
// Paddle dashboard: Checkout → Checkout settings → Default payment link = <PUBLIC_URL>/pay
// Webhook (optional, makes it instant): Notifications → <PUBLIC_URL>/paddle/hook, event transaction.completed
const KEY = (process.env.PADDLE_API_KEY || '').trim();
const TOKEN = (process.env.PADDLE_CLIENT_TOKEN || '').trim();
const SANDBOX = /^(1|true|yes)$/i.test(process.env.PADDLE_SANDBOX || '') || /_sdbx_/.test(KEY) || /^test_/.test(TOKEN);
const API = (process.env.PADDLE_API || (SANDBOX ? 'https://sandbox-api.paddle.com' : 'https://api.paddle.com')).replace(/\/+$/, '');
const ON = !!(KEY && TOKEN);

const amt = thb => Math.round(thb * 100);   // THB in satang

async function call(method, path, body) {
  const r = await fetch(API + path, {
    method, signal: AbortSignal.timeout(20000),
    headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, j };
}

// body of "create transaction" (non-catalog item: no products to set up in the dashboard)
function txnBody(ref, thb, name, payUrl) {
  const nm = String(name || 'Lifetown').slice(0, 100);
  return {
    items: [{ quantity: 1, price: { name: nm, description: nm, unit_price: { amount: String(amt(thb)), currency_code: 'THB' }, product: { name: nm, tax_category: 'standard' } } }],
    currency_code: 'THB', collection_mode: 'automatic', custom_data: { ref },
    ...(payUrl ? { checkout: { url: payUrl } } : {}),
  };
}
// -> { ok, id, url, why }
async function createTxn(ref, thb, name, payUrl) {
  try {
    const r = await call('POST', '/transactions', txnBody(ref, thb, name, payUrl));
    const d = r.j.data || {}, url = d.checkout?.url;
    if (r.status >= 300 || !d.id || !String(url || '').startsWith('https:')) return { ok: false, why: ['Paddle', r.status, r.j.error?.code, r.j.error?.detail].filter(Boolean).join(' ') };
    return { ok: true, id: String(d.id), url };
  } catch (e) { return { ok: false, why: 'ติดต่อ Paddle ไม่ได้ ' + (e.message || e) }; }
}
// Paddle transaction vs our order -> 'paid' | 'open' | 'dead' | 'bad' (+ why)
function judge(o, d) {
  const st = String(d.status || '').toLowerCase();
  if (st === 'paid' || st === 'completed') {
    if (String(d.custom_data?.ref || '') !== o.ref) return { st: 'bad', why: 'เลขรายการจาก Paddle ไม่ตรงกัน' };
    const tot = d.details?.totals || {};
    const cur = String(d.currency_code || tot.currency_code);
    if (cur !== 'THB' || +tot.grand_total + 1e-6 < amt(o.thb)) return { st: 'bad', why: `ยอดที่ Paddle รับ (${tot.grand_total}) ไม่ถึงราคา ฿${o.thb}` };
    return { st: 'paid' };
  }
  if (st === 'canceled') return { st: 'dead' };
  return { st: 'open' };
}
// -> { st, why, retry }
async function checkTxn(o) {
  if (!o.bid) return { st: 'open' };
  try {
    const r = await call('GET', '/transactions/' + encodeURIComponent(o.bid));
    if (r.status >= 300) return { st: 'open', retry: true, why: 'Paddle ' + r.status };
    return judge(o, r.j.data || {});
  } catch (e) { return { st: 'open', retry: true, why: 'ติดต่อ Paddle ไม่ได้ ' + (e.message || e) }; }
}
// a webhook body -> our order ref, or ''. Only a hint: the order is always re-checked.
function hookRef(j) { return String(j?.data?.custom_data?.ref || '').replace(/\D/g, '').slice(0, 20); }

// /pay: the "default payment link" page (paddle_page.html). Paddle.js opens the checkout for ?_ptxn=…, then back to the game.
const PAGE = require('fs').readFileSync(__dirname + '/paddle_page.html', 'utf8');
const payPage = () => PAGE.replace('%SANDBOX%', SANDBOX ? "Paddle.Environment.set('sandbox');" : '').replace('%TOKEN%', JSON.stringify(TOKEN));

module.exports = { ON, SANDBOX, amt, txnBody, createTxn, judge, checkTxn, hookRef, payPage };
