'use strict';
// node tools/play.js [--login id] [--set key=val,...] [--phone] [--out shot.png] [--wait ms] [--js "code run in the page"]
//   [--meta gangs.json] town data ·  [--click "css|css"] trusted taps · [--hold "ArrowRight:1500|ArrowUp:800"] hold keys · [--shots 6] frames while holding · [--drag "css:dx:dy"] press and slide ("~css..." long-press first) · [--steps "c:css|d:a>b|t:x,y|k:Key:ms|w:ms|s:name"] in order · [--after "js"] print a value at the end
//   an admin: ADMINS=tester1 node tools/play.js --cname Somchai (an admin's login can't be the character's name)
//   [--phase 0.5] time of day (0.5 = noon, 0.75 = evening, 0.95 = night) · [--eco 0|1] battery saver off/on
//   [--tour "x,y|x,y"] one screenshot per spot (camera only, OUT_t1..) · [--noui] hide the HUD · [--size 1600x900]
//   [--hook file.js] run `module.exports = async page => {}` after the taps (e.g. find which CSS rule wins) · [--bench 8] measure the town renderer for N seconds (ms per frame per part, fps) · [--prof 8] CPU profile, top functions · [--cpu 4] slow the CPU down 4x like a phone
// Boots the game on a scratch data dir (never /data), makes a test account, optionally edits its save
// (e.g. --set career=police,virtue=1000,x=26.5,y=50.6), logs in with a real browser, clears the
// anti-bot check and the newcomer tutorial with trusted clicks, then screenshots and prints page errors.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const WS = require('ws'), { chromium, devices } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const LOGIN = arg('login', 'tester1'), PIN = '1234', PORT = +arg('port', 3999), OUT = arg('out', path.join(os.tmpdir(), 'play.png'));
const DIR = arg('dir', fs.mkdtempSync(path.join(os.tmpdir(), 'lt-'))), ROOT = path.join(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let srv = null;
async function boot() {
  srv = spawn(process.execPath, ['server/index.js'], { cwd: ROOT, env: { ...process.env, PORT, DATA_DIR: DIR, ...(process.argv.includes('--uitest') ? { LT_UITEST: '1' } : {}) }, stdio: ['ignore', 'pipe', 'pipe'] });
  let log = ''; srv.stdout.on('data', d => log += d); srv.stderr.on('data', d => log += d);
  for (let i = 0; i < 60 && !/running on/.test(log); i++) await sleep(250);
  if (!/running on/.test(log)) throw new Error('server did not boot:\n' + log);
  srv.log = () => log;
}
async function stop() { if (!srv) return; srv.kill('SIGINT'); await new Promise(r => srv.on('exit', r)); srv = null; }
function makeAccount() {   // the character creator flow over the socket
  return new Promise((res, rej) => {
    const w = new WS(`ws://localhost:${PORT}/ws`, { headers: { Origin: `http://localhost:${PORT}` } }), go = c => w.send(JSON.stringify({ t: 'login', name: LOGIN, pin: PIN, create: c, cname: arg('cname', LOGIN), gender: 'm', shirt: 0 }));
    w.on('open', () => go(0)); w.on('error', rej);
    w.on('message', d => { const m = JSON.parse(d); if (m.t === 'newchar') go(1); if (m.t === 'me') { w.close(); res(); } if (m.t === 'fail') { w.close(); rej(new Error(m.msg)); } });
  });
}
// 📏 renderer bench (runs in the page): wraps the big drawing steps with timers. Part times flush the canvas after each
// step (so the drawing really happens inside the timer); 'frame' and 'fps' are measured without that, the way players see it.
const BENCH = secs => new Promise(done => {
  const PF = window.__lt.PF, t0 = performance.now(); let gaps = [], last = 0;
  PF.on = true; PF.flush = true; PF.t = {}; PF.n = 0;
  const tick = t => {
    if (!PF.flush) { if (last) gaps.push(t - last); last = t; }
    if (PF.flush && performance.now() - t0 > secs * 500) {   // half the time: per-part costs (canvas flushed between parts)
      const n = PF.n || 1; window.__bp = Object.fromEntries(Object.entries(PF.t).map(([k, v]) => [k, +(v / n).toFixed(2)])); window.__bp.frames = PF.n;
      PF.flush = false; PF.t = {}; PF.n = 0;
    }
    if (performance.now() - t0 < secs * 1000) return requestAnimationFrame(tick);
    PF.on = false; gaps.sort((a, b) => a - b); const n = PF.n || 1, tot = Object.values(PF.t).reduce((a, b) => a + b, 0) / n;
    done({ parts: window.__bp, drawMs: +tot.toFixed(2), fps: +(1000 * gaps.length / gaps.reduce((a, b) => a + b, 0)).toFixed(1), slow95: +(gaps[Math.floor(gaps.length * .95)] || 0).toFixed(1), eco: window.__lt.eco, dpr: window.__lt.dpr });
  };
  requestAnimationFrame(tick);
});
(async () => {
  try {
    await boot(); await makeAccount(); await sleep(300); await stop();
    const set = arg('set', '');
    if (set) {   // edit the save while the server is down
      const f = path.join(DIR, 'players.json'), all = JSON.parse(fs.readFileSync(f)), a = all.find(x => x.login === LOGIN);
      for (const kv of String(set).split(',')) { const [k, v] = kv.split('='); a[k] = v === '' ? '' : v[0] === '{' ? JSON.parse(v.replace(/;/g, ',')) : v[0] === '[' ? v.slice(1, -1).split('|').filter(Boolean).map(x => isNaN(+x) ? x : +x) : isNaN(+v) ? v : +v; }   // {"a":1;"b":2} = an object (; for commas)
      if (!set.includes('created=')) a.created = 1;   // an "old" account (crimes and similar need 1 day)
      fs.writeFileSync(f, JSON.stringify(all));
    }
    if (arg('meta')) {   // --meta file.json: merge into the town's shared data (gangs, districts…); "LOGIN" in it = the test account
      const f = path.join(DIR, 'players.json'), all = JSON.parse(fs.readFileSync(f)); let mt = all.find(x => x && x.login === '__meta'); if (!mt) all.push(mt = { login: '__meta' });
      Object.assign(mt, JSON.parse(fs.readFileSync(arg('meta'), 'utf8').replace(/LOGIN/g, LOGIN))); fs.writeFileSync(f, JSON.stringify(all));
    }
    await boot();
    const VID = arg('video') ? { recordVideo: { dir: String(arg('video')), size: arg('phone') ? { width: 540, height: 960 } : { width: 1280, height: 720 } } } : {};   // --video dir: record a .webm
    const b = await chromium.launch(), ctx = await b.newContext(arg('phone') ? { ...VID,  ...devices['Pixel 7'], ...(arg('size') ? { viewport: { width: +String(arg('size')).split('x')[0], height: +String(arg('size')).split('x')[1] } } : {}) } : { ...VID, viewport: { width: +String(arg('size', '1100x650')).split('x')[0], height: +String(arg('size', '1100x650')).split('x')[1] }, deviceScaleFactor: 1 });
    const p = await ctx.newPage(), errs = [];
    p.on('pageerror', e => errs.push(process.env.PW_STACK ? e.stack : e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    if (arg('eco') != null) await p.addInitScript(v => { try { localStorage.setItem('lt_eco', v); } catch { } }, String(arg('eco')));
    if (arg('lang') != null) await p.addInitScript(v => { try { localStorage.setItem('lt_lang', v); } catch { } }, String(arg('lang')));
    if (arg('init')) await p.addInitScript(String(arg('init')));   // --init "code": runs before the page's own scripts (e.g. patch JSON.parse to dress up a server message)
    if (arg('cpu')) { const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: +arg('cpu') }); }
    await p.goto(`http://localhost:${PORT}/${arg('phase') ? '?phase=' + arg('phase') : ''}`); await p.waitForTimeout(2000);
    if (await p.locator('#otherAcct').isVisible().catch(() => false)) await p.click('#otherAcct');
    if (await p.locator('.lpG').first().isVisible().catch(() => false)) await p.click('.lpG[data-game=town]');   // 🎮 which game?
    await p.fill('#inName', LOGIN); await p.fill('#inPin', PIN); await p.click('#loginGo');
    await p.waitForTimeout(4000);
    let tut = false;   // the newcomer tutorial hides the whole HUD and can start a few seconds late: skip it before anything is measured
    for (let i = 0; i < 20; i++) {   // trusted clicks: the anti-bot button and the tutorial's skip
      const on = await p.evaluate(() => document.body.classList.contains('obOn')).catch(() => false); if (on) tut = true; else if (i > (tut ? 5 : 11)) break;
      const hc = p.locator('#hcBox button'); if (await hc.isVisible().catch(() => false)) await hc.click().catch(() => { });
      for (const w of ['#reqs .req button:text-is("ข้ามเลย"),#reqs .req button:text-is("Skip")', '#obSkip', 'button:text-is("ข้าม")']) { const sk = p.locator(w).first(); if (await sk.isVisible().catch(() => false)) await sk.click().catch(() => { }); }   // (ข้าม asks once more: ข้ามเลย)
      await p.waitForTimeout(500);
    }
    await p.waitForTimeout(+arg('wait', 1000));
    if (arg('js')) { await p.evaluate(String(arg('js'))).catch(e => errs.push('js: ' + e.message)); await p.waitForTimeout(800); }   // --js "code": run in the page before the screenshot (open a panel, ...)
    // trusted input (the game ignores synthetic clicks as anti-bot): --click "sel1|sel2" taps each in turn; --hold "ArrowRight:1500" holds keys
    for (const sel of String(arg('click', '')).split('|').filter(Boolean)) { if (!await p.locator(sel).first().isVisible().catch(() => false)) { console.log('click: not on screen ' + sel); continue; } await p.locator(sel).first().click({ timeout: 3000 }).catch(e => errs.push('click ' + sel + ': ' + e.message.split('\n')[0])); await p.waitForTimeout(600); }
    const drag = async kv => {   // "css:dx:dy" press on it and slide by dx,dy · "a>b" slide from a's centre to b's centre
      const hold = kv[0] === '~'; if (hold) kv = kv.slice(1);
      let [sel, dx, dy] = kv.split(':'); const [from, to] = sel.split('>'), box = async c => p.locator(c).first().boundingBox().catch(() => null), bb = await box(from); if (!bb) return console.log('drag: not on screen ' + from);
      const x = bb.x + bb.width / 2, y = bb.y + bb.height / 2; if (to) { const tb = await box(to); dx = tb.x + tb.width / 2 - x; dy = tb.y + tb.height / 2 - y; }
      await p.mouse.move(x, y); await p.mouse.down(); if (hold) await p.waitForTimeout(500);   // "~a>b" = long-press first
      for (let i = 1; i <= 10; i++) { await p.mouse.move(x + dx * i / 10, y + dy * i / 10); await p.waitForTimeout(30); }
      await p.mouse.up(); await p.waitForTimeout(500);
    };
    for (const kv of String(arg('drag', '')).split('|').filter(Boolean)) await drag(kv);
    // --steps "c:css|d:a>b|t:x,y|w:600|s:name|h:x,y,ms" in order: h = press and hold, c = tap, d = drag, t = tap at screen x,y, w = wait ms, s = screenshot OUT_name.png
    for (const st of String(arg('steps', '')).split('|').filter(Boolean)) {
      const [k, v] = [st[0], st.slice(2)];
      if (k === 'c') await p.locator(v).first().click().catch(e => console.log('steps: ' + e.message.split('\n')[0])); else if (k === 'd') await drag(v);
      else if (k === 'k') { const [key, ms] = v.split(':'); await p.keyboard.down(key); await p.waitForTimeout(+ms); await p.keyboard.up(key); }   // k:ArrowRight:800 hold a key
      else if (k === 't') { const [x, y] = v.split(',').map(Number); await p.mouse.click(x, y); } else if (k === 'w') await p.waitForTimeout(+v);
      else if (k === 's') await p.screenshot({ path: OUT.replace(/\.png$/, `_${v}.png`) });
      else if (k === 'h') { const [x, y, ms] = v.split(',').map(Number); await p.mouse.move(x, y); await p.mouse.down(); await p.waitForTimeout(ms || 700); await p.screenshot({ path: OUT.replace(/\.png$/, '_hold.png') }); await p.mouse.up(); }   // h:x,y,ms press and hold (shot while held)
      await p.waitForTimeout(400);
    }
    if (arg('after')) console.log('after: ' + JSON.stringify(await p.evaluate(String(arg('after'))).catch(e => 'js: ' + e.message)));   // --after "code": print a value after the taps
    if (arg('hook')) await require(require('path').resolve(String(arg('hook'))))(p).catch(e => errs.push('hook: ' + e.message));   // --hook file.js: module.exports = async page => {...} (CSS rule hunting, custom checks)
    const shots = +arg('shots', 0);   // --shots 6: also saves OUT_1..6 every 150 ms while the keys are held (to judge motion)
    for (const kv of String(arg('hold', '')).split('|').filter(Boolean)) {
      const [key, ms] = kv.split(':'); await p.keyboard.down(key);
      for (let i = 1; i <= shots; i++) { await p.waitForTimeout(150); await p.screenshot({ path: OUT.replace(/\.png$/, `_${i}.png`) }); }
      await p.waitForTimeout(Math.max(0, +ms - shots * 150)); await p.keyboard.up(key);
    }
    if (arg('noui')) await p.addStyleTag({ content: 'body > *:not(canvas):not(#game):not(#wrap) { visibility: hidden !important }' });
    for (const [i, xy] of String(arg('tour', '')).split('|').filter(Boolean).entries()) { await p.evaluate(v => { window.__camAt = v; }, xy.split(',').map(Number)); await p.waitForTimeout(900); await p.screenshot({ path: OUT.replace(/\.png$/, `_t${i + 1}.png`) }); }
    await p.screenshot({ path: OUT });
    if (arg('prof')) {   // --prof 8: CPU profile for N seconds, prints the functions that eat the most time (self ms)
      const cdp = await ctx.newCDPSession(p); await cdp.send('Performance.enable'); const pm = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value])), m0 = await pm(); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start');
      await p.waitForTimeout(+arg('prof') * 1000); const { profile: pr } = await cdp.send('Profiler.stop'), self = {}, dt = {}, m1 = await pm();
      console.log('metrics: ' + ['LayoutCount', 'RecalcStyleCount', 'LayoutDuration', 'RecalcStyleDuration', 'ScriptDuration', 'TaskDuration', 'Nodes', 'JSHeapUsedSize'].map(k => `${k}=${/Duration/.test(k) ? ((m1[k] - m0[k]) * 1000).toFixed(0) + 'ms' : /Count/.test(k) ? m1[k] - m0[k] : Math.round(m1[k])}`).join(' '));
      pr.samples.forEach((id, i) => { dt[id] = (dt[id] || 0) + (pr.timeDeltas[i] || 0); });
      for (const n of pr.nodes) { const f = n.callFrame, k = `${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`; self[k] = (self[k] || 0) + (dt[n.id] || 0) / 1000; }
      console.log('prof:\n' + Object.entries(self).sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `  ${v.toFixed(0).padStart(6)}ms  ${k}`).join('\n'));
    }
    if (arg('bench')) console.log('bench: ' + JSON.stringify(await p.evaluate(BENCH, +arg('bench'))));
    console.log(`screenshot: ${OUT}\ndata dir: ${DIR}\npage errors: ${errs.length ? '\n  ' + errs.join('\n  ') : 'none'}`);
    const se = srv.log().split('\n').filter(l => /error|\[msg\]|\[tick\]/i.test(l)); if (se.length) console.log('server errors:\n  ' + se.join('\n  '));
    await b.close(); await stop(); process.exitCode = errs.length ? 1 : 0;
  } catch (e) { console.error('FAIL', e.message); await stop(); process.exitCode = 1; }
})();
