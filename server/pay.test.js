'use strict';
// node server/pay.test.js — real-money top-ups end to end (≈1 min): boots the real server against a fake Slip2Go,
// pays with real orders over the socket, restarts, and checks the daily backup + /restore. Scratch data dir, no network.
const assert = require('node:assert/strict');
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const WS = require('ws');
const ROOT = path.join(__dirname, '..'), PORT = 3990, MOCK = 3991, DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'paytest-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const T = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { fails++; console.log('FAIL', name, '\n    ', e.message); } };

// ---- fake Slip2Go: qrCode -> what it answers
const slips = {}; let srvClock = 0;   // the game server's (shifted) now
const slip = (qr, amount, o = {}) => { slips[qr] = { code: o.code || '200000', data: { transRef: o.ref || 'TR' + qr, amount, dateTime: o.noTime ? undefined : new Date(o.when ?? srvClock() + 60e3).toISOString(), receiver: { account: { name: { th: o.to || 'ร้านทดสอบ', en: 'TESTSHOP' } } } }, http: o.http }; return qr; };
const links = {}; let linkN = 0;   // fake Paddle: transactions by id
const mock = http.createServer((q, r) => { let b = ''; q.on('data', d => b += d); q.on('end', () => {
  if (q.url.startsWith('/transactions')) {   // 💳 fake Paddle
    r.writeHead(200, { 'Content-Type': 'application/json' });
    if (q.method === 'POST') { const j = JSON.parse(b), id = 'txn_' + (++linkN); links[id] = { id, status: 'ready', currency_code: j.currency_code, custom_data: j.custom_data, items: j.items, details: { totals: { grand_total: j.items[0].price.unit_price.amount } }, auth: q.headers.authorization }; return r.end(JSON.stringify({ data: { id, checkout: { url: 'https://pay.example/' + id } } })); }
    return r.end(JSON.stringify({ data: links[q.url.split('/').pop()] || {} }));
  }
  const qr = JSON.parse(b || '{}').payload?.qrCode, s = slips[qr];
  if (!s) { r.writeHead(200, { 'Content-Type': 'application/json' }); return r.end(JSON.stringify({ code: '200404', message: 'not found' })); }
  r.writeHead(s.http || 200, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(s.http ? { message: 'down' } : { code: s.code, data: s.data }));
}); });

let srv = null, log = '';
async function boot(shift) {
  srvClock = () => Date.now() + shift; log = '';
  srv = spawn(process.execPath, ['server/index.js'], { cwd: ROOT, env: { ...process.env, FLY_APP_NAME: '', DATABASE_URL: '', PORT, DATA_DIR: DIR, ADMINS: 'adm1', PAY_PAUSED: '0',
    TEST_CLOCK_SHIFT: String(shift), SLIP2GO_SECRET: 'test', SLIP2GO_API: `http://localhost:${MOCK}`, PROMPTPAY_ID: '0812345678', PAY_NAME: 'ทดสอบ', SLIP_RECEIVER: 'ร้านทดสอบ', PADDLE_API_KEY: 'k1', PADDLE_CLIENT_TOKEN: 'test_t1', PADDLE_API: `http://localhost:${MOCK}` }, stdio: ['ignore', 'pipe', 'pipe'] });
  srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
  for (let i = 0; i < 80 && !/running on/.test(log); i++) await sleep(250);
  if (!/running on/.test(log)) throw new Error('server did not boot:\n' + log);
}
// stop the test server: ask nicely (it saves first), force it after 8 s, and never wait on one that already exited
async function stop() {
  if (!srv || srv.exitCode !== null || srv.signalCode !== null) return;
  const gone = new Promise(r => srv.once('exit', r)); srv.kill('SIGINT');
  if (await Promise.race([gone.then(() => 1), sleep(8000).then(() => 0)])) return;
  srv.kill('SIGKILL'); await gone;
}
// never hang the whole `npm test`: give up after 4 minutes, kill the server, report it
const WATCHDOG = setTimeout(() => { console.log('FAIL (timeout): pay test took over 4 min\n' + log.split('\n').slice(-15).join('\n')); try { srv?.kill('SIGKILL'); } catch { } process.exit(1); }, 240000);
WATCHDOG.unref();
process.on('exit', () => { try { if (srv && srv.exitCode === null) srv.kill('SIGKILL'); } catch { } });
function join(name, cname = name) {
  return new Promise((res, rej) => {
    const w = new WS(`ws://localhost:${PORT}/ws`, { headers: { Origin: `http://localhost:${PORT}` } }); w.got = [];
    const go = c => w.send(JSON.stringify({ t: 'login', name, pin: '1234', create: c, cname, gender: 'm', shirt: 0 }));
    w.on('open', () => go(0)); w.on('error', rej);
    w.on('message', d => { const m = JSON.parse(d); w.got.push(m); if (m.t === 'loginfail') { w.close(); return rej(new Error(m.msg)); } if (m.t === 'newchar') go(1); if (m.t === 'init') w.id = m.id; if (m.t === 'me' && !w.ok) { w.ok = 1; res(w); } });
  });
}
const send = (w, m) => w.send(JSON.stringify(m));
const last = (w, t) => [...w.got].reverse().find(m => m.t === t);
const toasts = w => w.got.filter(m => m.t === 'toast').map(m => m.msg || m.text || '');
async function view(w) { w.got = []; send(w, { t: 'pay', op: 'view' }); await sleep(900); return last(w, 'pay'); }
async function buy(w, pack) { w.got = []; send(w, { t: 'pay', op: 'buy', pack }); await sleep(900); return last(w, 'payqr')?.ref; }
async function pay(w, ref, qr) { w.got = []; send(w, { t: 'pay', op: 'slip', ref, qr }); await sleep(1300); const v = last(w, 'pay'); return v?.my?.find(o => o.ref === ref); }
const Q = s => 'QR-TEST-0000000000-' + s;   // the game wants 20+ printable characters

(async () => {
  await new Promise(r => mock.listen(MOCK, r));
  const DEC2 = Date.parse('2026-12-02T10:00:00+07:00') - Date.now();
  try {
    // ---- before 1 Dec: the pass is not for sale yet
    await boot(Date.parse('2026-11-30T12:00:00+07:00') - Date.now());
    let A = await join('paya1');
    await T('pass: cannot be bought before 1 Dec', async () => { assert.equal(await buy(A, 'tpass'), undefined); assert.ok(toasts(A).some(t => /1 ธ\.ค\./.test(t)), toasts(A).join(' | ')); });
    A.close(); await stop();

    // ---- 2 Dec
    await boot(DEC2);
    A = await join('paya1'); const B = await join('payb1'), C = await join('payc1');
    let refPass;
    await T('pass: pay 59 with a good slip → premium on, order paid, receipt in the mailbox', async () => {
      refPass = await buy(A, 'tpass'); assert.ok(refPass, 'no order');
      const o = await pay(A, refPass, slip(Q('A'), 59)); assert.equal(o?.st, 'paid', JSON.stringify(o));
      A.got = []; send(A, { t: 'tpass', op: 'view' }); await sleep(600); assert.equal(last(A, 'tpass')?.prem, 1);
      send(A, { t: 'mailget' }); await sleep(500); assert.ok(last(A, 'mail')?.list?.some(x => /ชำระเงินสำเร็จ/.test(x.text) && x.text.includes(refPass)), 'no receipt');
    });
    await T('pass: a second pass the same month is refused at checkout', async () => { assert.equal(await buy(A, 'tpass'), undefined); });
    await T('slip: the same slip cannot pay a second order', async () => {
      const g0 = (await view(A)).gems, ref = await buy(A, 'p100'), o = await pay(A, ref, Q('A'));
      assert.notEqual(o?.st, 'paid'); assert.equal((await view(A)).gems, g0);
    });
    await T('slip: paying less than the price → admin review, nothing given', async () => {
      const g0 = (await view(A)).gems, ref = await buy(A, 'p300'), o = await pay(A, ref, slip(Q('A2'), 10));
      assert.equal(o?.st, 'review'); assert.equal((await view(A)).gems, g0);
    });
    await T('gems: first top-up gets +50%, the second does not', async () => {
      const g0 = (await view(B)).gems;
      let o = await pay(B, await buy(B, 'p100'), slip(Q('B1'), 29)); assert.equal(o?.st, 'paid');
      assert.equal((await view(B)).gems, g0 + 150);
      o = await pay(B, await buy(B, 'p100'), slip(Q('B2'), 29)); assert.equal(o?.st, 'paid');
      assert.equal((await view(B)).gems, g0 + 250 + 20 + 10);   // +20 = 👑 VIP 1 (paid ฿58 in all) · +10 = ✨ VIP 1 monthly shine (฿50+ this month)
    });
    await T('slip: made before the order → admin review (not a dead end), nothing given', async () => {
      const g0 = (await view(B)).gems, o = await pay(B, await buy(B, 'p50'), slip(Q('B3'), 19, { when: srvClock() - 3 * 3600e3 }));
      assert.equal(o?.st, 'review'); assert.equal((await view(B)).gems, g0);
    });
    await T('slip: time missing in Slip2Go\'s answer → admin review', async () => {
      const o = await pay(B, await buy(B, 'p50'), slip(Q('B4'), 19, { noTime: 1 })); assert.equal(o?.st, 'review');
    });
    await T('slip: paid to someone else → admin review, nothing given', async () => {
      const g0 = (await view(C)).gems, o = await pay(C, await buy(C, 'p50'), slip(Q('C1'), 19, { to: 'นายคนอื่น' }));
      assert.equal(o?.st, 'review'); assert.equal((await view(C)).gems, g0);
    });
    await T('Slip2Go down → the order stays open; the same slip works once it is back', async () => {
      const g0 = (await view(C)).gems, ref = await buy(C, 'p100');
      let o = await pay(C, ref, slip(Q('C2'), 29, { http: 503 })); assert.equal(o?.st, 'new', JSON.stringify(o));
      slip(Q('C2'), 29); o = await pay(C, ref, Q('C2')); assert.equal(o?.st, 'paid');
      assert.equal((await view(C)).gems, g0 + 150);
    });
    await T('Slip2Go says "seen before" but no order here used it (our own lost check) → still paid once', async () => {
      const ref = await buy(C, 'p50'), o = await pay(C, ref, slip(Q('C3'), 19, { code: '200501' })); assert.equal(o?.st, 'paid');
    });
    await T('wrong order / someone else\'s order → nothing happens', async () => {
      const ref = await buy(C, 'p50'), g0 = (await view(A)).gems; const o = await pay(A, ref, slip(Q('A9'), 19));
      assert.equal(o, undefined); assert.equal((await view(A)).gems, g0);
    });
    await T('paddle: buy → transaction with the right amount → not paid yet → nothing; PAID → gems once (webhook nudge + check)', async () => {
      const g0 = (await view(C)).gems; C.got = []; send(C, { t: 'pay', op: 'buy', pack: 'p300', m: 'paddle' }); await sleep(1200);
      const url = last(C, 'payredir')?.url, id = url?.split('/').pop(), L = links[id]; assert.ok(L, 'no link ' + JSON.stringify(C.got.map(m => m.t)));
      assert.equal(L.items[0].price.unit_price.amount, '7900'); assert.equal(L.auth, 'Bearer k1');
      const ref = L.custom_data.ref; C.got = []; send(C, { t: 'pay', op: 'check', ref }); await sleep(900); assert.equal(last(C, 'pay').my.find(o => o.ref === ref)?.st, 'new');
      L.status = 'completed';
      await fetch(`http://localhost:${PORT}/paddle/hook`, { method: 'POST', body: JSON.stringify({ event_type: 'transaction.completed', data: { custom_data: { ref } } }) }); await sleep(900);
      assert.equal((await view(C)).my.find(o => o.ref === ref)?.st, 'paid'); const g1 = (await view(C)).gems; assert.ok(g1 >= g0 + 300 && g1 <= g0 + 330, g1 - g0 + '');   // +VIP bonus
      send(C, { t: 'pay', op: 'check', ref }); await sleep(900); assert.equal((await view(C)).gems, g1);
    });
    await T('paddle: paid but less than the price → admin review, nothing given', async () => {
      const g0 = (await view(C)).gems; C.got = []; send(C, { t: 'pay', op: 'buy', pack: 'p1000', m: 'paddle' }); await sleep(1200);
      const L = links[last(C, 'payredir')?.url?.split('/').pop()]; L.status = 'completed'; L.details.totals.grand_total = '100';
      send(C, { t: 'pay', op: 'check', ref: L.custom_data.ref }); await sleep(900);
      assert.equal((await view(C)).my.find(o => o.ref === L.custom_data.ref)?.st, 'review'); assert.equal((await view(C)).gems, g0);
    });
    const gA = (await view(A)).gems, gB = (await view(B)).gems;
    await T('backup: a copy of today is taken shortly after boot', async () => {
      for (let i = 0; i < 40 && !/\[backup\]/.test(log); i++) await sleep(1000);
      assert.ok(/\[backup\] 2026-12-02/.test(log), 'no backup line in the log');
      assert.ok(fs.existsSync(path.join(DIR, 'backups', 'players-2026-12-02.json.gz')));
    });
    for (const w of [A, B, C]) w.close(); await sleep(500); await stop();

    // ---- restart: nothing lost, nothing paid twice
    await boot(DEC2);
    A = await join('paya1'); const B2 = await join('payb1');
    await T('restart: the pass, the gems and the paid order are still there', async () => {
      A.got = []; send(A, { t: 'tpass', op: 'view' }); await sleep(600); assert.equal(last(A, 'tpass')?.prem, 1);
      const v = await view(A); assert.equal(v.gems, gA); assert.equal(v.my.find(o => o.ref === refPass)?.st, 'paid');
    });
    await T('restart: sending the paid slip again gives nothing more', async () => { await pay(A, refPass, Q('A')); assert.equal((await view(A)).gems, gA); });
    await T('restore: /restore puts one player back to the day\'s copy, /restore undo reverts it', async () => {
      const adm = await join('adm1', 'MapleTree');   // Admin logins are reserved display names.
      await pay(B2, await buy(B2, 'p1000'), slip(Q('B9'), 229)); const after = (await view(B2)).gems; assert.ok(after >= gB + 1000, `gems ${after}`);   // + 👑 VIP tier rewards
      send(adm, { t: 'chat', text: '/restore payb1 2026-12-02' }); await sleep(1500);
      let b = await join('payb1'); const restored = (await view(b)).gems; b.close();
      send(adm, { t: 'chat', text: '/restore payb1 undo' }); await sleep(1500);
      b = await join('payb1'); const undone = (await view(b)).gems; b.close(); adm.close();
      assert.ok(restored < after, `restore did not change gems (${restored})`); assert.equal(undone, after);
    });
    A.close(); await stop();

    // ---- last 3 days of the month: next month's pass comes with it
    const prem = async w => { w.got = []; send(w, { t: 'tpass', op: 'view' }); await sleep(600); return last(w, 'tpass')?.prem; };
    await boot(Date.parse('2026-12-30T12:00:00+07:00') - Date.now());
    A = await join('paya1'); let D = await join('payd1');
    await T('late month: someone with this month\'s pass can buy next month\'s', async () => {
      const o = await pay(A, await buy(A, 'tpass'), slip(Q('A30'), 59)); assert.equal(o?.st, 'paid', JSON.stringify(o));
      assert.equal(await buy(A, 'tpass'), undefined, 'a third pass should be refused');
    });
    await T('late month: a new buyer gets this month + next month', async () => {
      const o = await pay(D, await buy(D, 'tpass'), slip(Q('D30'), 59)); assert.equal(o?.st, 'paid'); assert.equal(await prem(D), 1);
      send(D, { t: 'mailget' }); await sleep(500); assert.ok(last(D, 'mail')?.list?.some(x => /เดือนหน้า \(2027-01\)/.test(x.text)), 'receipt does not mention next month');
    });
    A.close(); D.close(); await stop();
    await boot(Date.parse('2027-01-02T12:00:00+07:00') - Date.now());
    A = await join('paya1'); D = await join('payd1');
    await T('new month: both still have premium in January', async () => { assert.equal(await prem(A), 1); assert.equal(await prem(D), 1); });
    A.close(); D.close(); await stop();
  } catch (e) { fails++; console.log('FAIL (crash)', e.stack); try { await stop(); } catch { } }
  mock.close(); fs.rmSync(DIR, { recursive: true, force: true });
  const errs = log.split('\n').filter(l => /\[msg\]|\[tick\]|uncaught|TypeError|ReferenceError/.test(l));
  if (errs.length) { fails++; console.log('server errors:\n  ' + errs.join('\n  ')); }
  console.log(fails ? `\n${fails} FAILED` : '\nall passed'); process.exit(fails ? 1 : 0);
})();
