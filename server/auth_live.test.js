'use strict';
// node server/auth_live.test.js — PIN login on the real server (≈20 s): wrong PINs lock longer each time, the owner is told,
// the right PIN still works after the lock, and old sha256 PINs are upgraded to scrypt. Scratch data dir, no network.
const assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), { spawn } = require('child_process');
const WS = require('ws');
const ROOT = path.join(__dirname, '..'), PORT = 3992, DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'pintest-'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const T = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { fails++; console.log('FAIL', name, '\n    ', e.message); } };

let srv = null, log = '';
async function boot(shift = 0) {
  log = '';
  srv = spawn(process.execPath, ['server/index.js'], { cwd: ROOT, env: { ...process.env, FLY_APP_NAME: '', DATABASE_URL: '', PORT, DATA_DIR: DIR, TEST_CLOCK_SHIFT: String(shift), PIN_UPGRADE_MS: '500', WATCHDOG: '0' } });
  srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
  for (let i = 0; i < 80 && !/running on/.test(log); i++) await sleep(250);
  if (!/running on/.test(log)) throw new Error('server did not boot:\n' + log);
}
async function stop() { srv.kill('SIGINT'); await new Promise(r => srv.on('exit', r)); }
// one login try → 'in' (got the game) or the fail message; keeps the socket in w when logged in
function login(name, pin, keep) {
  return new Promise((res, rej) => {
    const w = new WS(`ws://localhost:${PORT}/ws`, { headers: { Origin: `http://localhost:${PORT}` } }); w.got = [];
    const go = c => w.send(JSON.stringify({ t: 'login', name, pin, create: c, cname: name, gender: 'm', shirt: 0 }));
    w.on('open', () => go(0)); w.on('error', rej);
    w.on('message', d => { const m = JSON.parse(d); w.got.push(m);
      if (m.t === 'newchar') go(1);
      if (m.t === 'loginfail') { w.close(); res(m.msg); }
      if (m.t === 'me' && !w.ok) { w.ok = 1; if (keep) res(w); else { setTimeout(() => { w.close(); res('in'); }, 300); } } });
  });
}
const saved = () => JSON.parse(fs.readFileSync(path.join(DIR, 'players.json'), 'utf8'));
const rec = l => { const s = saved(); return (Array.isArray(s) ? s : Object.values(s)).find(r => r?.login === l); };

(async () => {
  try {
    await boot();
    assert.equal(await login('pinA', '1234'), 'in'); await stop();   // the server saves on exit
    await T('new account: PIN saved as scrypt', async () => assert.match(rec('pinA')?.hash || '', /^s\$[0-9a-f]{64}$/));
    await boot();
    await T('3 wrong PINs: no lock yet; 4th: locked 1 min, even the right PIN waits', async () => {
      for (let i = 0; i < 3; i++) assert.doesNotMatch(await login('pinA', '0000'), /ลองใหม่ได้ในอีก/);
      assert.match(await login('pinA', '0001'), /ลองใหม่ได้ในอีก 1 นาที/);
      assert.match(await login('pinA', '1234'), /ล็อกไว้/);
    });
    await stop();
    // the lock survives a restart; 61 s later the right PIN gets in, and the owner is warned about the 4 wrong PINs
    await boot(61e3);
    await T('after the lock: right PIN logs in, owner warned, lock cleared', async () => {
      const w = await login('pinA', '1234', true); await sleep(5600);
      assert.ok(w.got.some(m => m.t === 'toast' && /PIN ผิด 4 ครั้ง/.test(m.msg)), w.got.filter(m => m.t === 'toast').map(m => m.msg).join(' | '));
      w.close(); await stop(); assert.ok(!rec('pinA').pinLock); assert.ok(!rec('pinA').pinBad);
    });
    // an old account with a sha256 PIN: wrapped at boot, then fully scrypt after its next login
    const s = saved(), list = Array.isArray(s) ? s : Object.values(s), r = list.find(x => x?.login === 'pinA');
    r.hash = crypto.createHash('sha256').update(r.salt + ':' + '5678').digest('hex');
    fs.writeFileSync(path.join(DIR, 'players.json'), JSON.stringify(s));
    await boot(61e3);
    await sleep(3000); await stop();
    await T('old sha256 PIN: wrapped in scrypt in the background', async () => assert.match(rec('pinA').hash, /^w\$/));
    await boot(61e3);
    await T('wrapped old PIN: wrong one refused, right one logs in, then plain scrypt', async () => {
      assert.notEqual(await login('pinA', '1234'), 'in');
      assert.equal(await login('pinA', '5678'), 'in'); await stop();
      assert.match(rec('pinA').hash, /^s\$/);
    });
  } catch (e) { fails++; console.log('FAIL', e.message); }
  finally { if (srv && srv.exitCode === null) await stop(); fs.rmSync(DIR, { recursive: true, force: true }); }
  if (fails) { console.log(log.slice(-2000)); process.exitCode = 1; }
})();
