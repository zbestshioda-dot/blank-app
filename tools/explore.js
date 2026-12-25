'use strict';
// node tools/explore.js [--min 3] [--seed 1] [--who newbie,police,rich,crook] [--out dir] [--desk]
// 🤖 Explorer bots: plain script, no AI. Boots the game on a scratch data dir (never /data, no real player sees them),
// logs in a few test characters on phone screens at once, and lets each wander for --min minutes: walk to random
// spots/doors/NPCs, open every menu, tap HUD buttons. Everything goes to <out>/log.jsonl; problems get one screenshot
// each and a short ranked <out>/report.md (read only that): page/server errors, stuck walking, empty menus,
// buttons that do nothing, text spilling out of menus, long frames (jank).
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const WS = require('ws'), { chromium, devices } = require('playwright');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const MIN = +arg('min', 3), PORT = +arg('port', 3997), ROOT = path.join(__dirname, '..'), PIN = '1234';
const OUT = path.resolve(String(arg('out', fs.mkdtempSync(path.join(os.tmpdir(), 'lt-explore-'))))), DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-exd-'));
const PERSONAS = { newbie: {}, police: { career: 'police', money: 50000, virtue: 1000, lv: 10 }, rich: { money: 5e6, gems: 5000, lv: 30 }, crook: { virtue: -1000, money: 3000 } };
const WHO = String(arg('who', Object.keys(PERSONAS).join(','))).split(',').filter(k => PERSONAS[k]);
let seed = +arg('seed', Date.now() % 1e6); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
// menus that open with no extra info (others need a player/NPC id and are reached by walking/tapping instead)
const PANELS = 'phone quests homedeco career rank mail bag topup rewards paper news gang pets market ledger keys gems garage friends folks achv tpass tguide storylog stalls settings profile persona n3 journal invite ideas homes lbook cal bus99 tour breed bug bank auras auc eggbook fishrecs furnshop lotto mayor nightmkt couple'.split(' ');
const NOTAP = /logout|out$|lang|del|reset|quit|exit|install|share|fb|pay/i;
fs.mkdirSync(OUT, { recursive: true });
const logF = fs.createWriteStream(path.join(OUT, 'log.jsonl')), issues = new Map(), stat = { actions: 0, panels: {}, walks: 0, reached: 0, taps: 0, areas: new Set() };
const log = o => logF.write(JSON.stringify({ t: Date.now(), ...o }) + '\n');
async function issue(kind, key, who, ctx, page) {   // one entry per unique problem; screenshot the first time
  const k = kind + '|' + key; let it = issues.get(k);
  if (!it) { it = { kind, key, n: 0, who, ctx, shot: null }; issues.set(k, it); if (page && issues.size <= 40) { it.shot = path.join(OUT, `i${issues.size}_${kind}.png`); await page.screenshot({ path: it.shot }).catch(() => { it.shot = null; }); } }
  it.n++; log({ issue: kind, key, who, ctx });
}
let srv = null, srvLog = '';
async function boot() {
  srv = spawn(process.execPath, ['server/index.js'], { cwd: ROOT, env: { ...process.env, PORT, DATA_DIR: DIR }, stdio: ['ignore', 'pipe', 'pipe'] });
  let l = ''; const on = d => { l += d; srvLog += d; }; srv.stdout.on('data', on); srv.stderr.on('data', on);
  for (let i = 0; i < 80 && !/running on/.test(l); i++) await sleep(250);
  if (!/running on/.test(l)) throw new Error('server did not boot:\n' + l);
}
async function stop() { if (!srv) return; srv.kill('SIGINT'); await new Promise(r => srv.on('exit', r)); srv = null; }
const makeAccount = name => new Promise((res, rej) => {
  const w = new WS(`ws://localhost:${PORT}/ws`, { headers: { Origin: `http://localhost:${PORT}` } }), go = c => w.send(JSON.stringify({ t: 'login', name, pin: PIN, create: c, cname: name, gender: rnd() < .5 ? 'm' : 'f', shirt: 0 }));
  w.on('open', () => go(0)); w.on('error', rej);
  w.on('message', d => { const m = JSON.parse(d); if (m.t === 'newchar') go(1); if (m.t === 'me') { w.close(); res(); } if (m.t === 'fail') { w.close(); rej(new Error(m.msg)); } });
});
// in the page: frame gaps (jank) and DOM changes since the last read
const PROBE = () => { window.__ex = { long: 0, worst: 0, mut: 0 }; let last = 0; const f = t => { if (last) { const g = t - last; if (g > 200) window.__ex.long++; if (g > window.__ex.worst) window.__ex.worst = g; } last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
  addEventListener('DOMContentLoaded', () => new MutationObserver(l => { window.__ex.mut += l.length; }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true })); };
const readEx = p => p.evaluate(() => { const e = { ...window.__ex }; Object.assign(window.__ex, { long: 0, worst: 0, mut: 0 }); return e; }).catch(() => ({}));
const pos = p => p.evaluate(() => { const L = window.__lt, m = L.P.get(L.myId); return m ? { x: m.x, y: m.y } : null; }).catch(() => null);

async function bot(b, who, until) {
  const name = 'ex' + who.slice(0, 8), ctx = await b.newContext(arg('desk') ? { viewport: { width: 1280, height: 800 } } : { ...devices['Pixel 7'] }), p = await ctx.newPage();
  let act = 'login';
  p.on('pageerror', e => issue('page_error', e.message.slice(0, 160), who, act, p));
  p.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_|Failed to load resource/.test(m.text())) issue('console_error', m.text().slice(0, 160), who, act, p); });
  await p.addInitScript(PROBE);
  await p.goto(`http://localhost:${PORT}/`); await sleep(2000);
  if (await p.locator('#otherAcct').isVisible().catch(() => false)) await p.click('#otherAcct');
  if (await p.locator('.lpG').first().isVisible().catch(() => false)) await p.click('.lpG[data-game=town]');
  await p.fill('#inName', name); await p.fill('#inPin', PIN); await p.click('#loginGo'); await sleep(4000);
  for (let i = 0; i < 8; i++) {   // trusted clicks: anti-bot button, tutorial/story skips, daily bonus
    for (const s of ['#hcBox button', 'button:text-is("ข้าม")', 'button:text-is("ข้ามเรื่อง")', '#tutSkip', '#tut.how #tutNext']) { const l = p.locator(s).first(); if (await l.isVisible().catch(() => false)) await l.click().catch(() => { }); }
    await sleep(500);
  }
  if (!await pos(p)) { await issue('login_fail', 'no character after login', who, act, p); return ctx.close(); }
  const queue = [];
  const close = async () => { await p.keyboard.press('Escape').catch(() => { }); await sleep(150); };
  while (Date.now() < until) {
    stat.actions++; const r = rnd();
    try {
      if (r < .45) {   // 🚶 walk to a random spot in this area (doors/NPCs/seats count double)
        const tg = await p.evaluate(rv => { const L = window.__lt, G = L.G, m = L.P.get(L.myId); if (!G || !m) return null;
          const st = G.stations.filter(s => Math.hypot(s.x - m.x, s.y - m.y) < 40), s = st.length && rv[0] < .6 ? st[Math.floor(rv[1] * st.length)] : null;
          const x = s ? s.x : m.x + (rv[1] - .5) * 24, y = s ? s.y + .8 : m.y + (rv[2] - .5) * 24; L.walkTo(x, y); return { x, y, s: s ? (s.type + ':' + (s.id || s.area || '')) : 'spot' }; }, [rnd(), rnd(), rnd()]);
        if (!tg) continue; act = 'walk→' + tg.s; stat.walks++;
        let a = await pos(p), moved = 0, still = 0, prev = a;
        for (let i = 0; i < 24; i++) {
          await sleep(500); const c = await pos(p); if (!c) break; const d = Math.hypot(c.x - prev.x, c.y - prev.y); moved += d; prev = c;
          if (Math.hypot(c.x - tg.x, c.y - tg.y) < 1.5) { stat.reached++; break; }
          still = d < .05 ? still + 1 : 0;
          if (still >= 6) {   // stopped: fine if the walk is over (target unreachable = walk to the nearest tile), a bug if the path is still on
            const [on, blk] = await p.evaluate(() => [window.__lt.apath, /ไปต่อไม่ได้/.test(document.querySelector('#toasts')?.innerText || '')]).catch(() => [0, 0]);
            if (on || blk) await issue('stuck', `${tg.s} near ${c.x.toFixed(0)},${c.y.toFixed(0)}${blk ? ' (ไปต่อไม่ได้)' : ''}`, who, act, p); break; }
        }
        stat.areas.add(await p.evaluate(() => { const L = window.__lt, m = L.P.get(L.myId); return m ? Math.round(m.x / 20) + ',' + Math.round(m.y / 20) : '?'; }).catch(() => '?'));
        if (rnd() < .5 && await p.locator('#actBtn').isVisible().catch(() => false)) { act += ' +actBtn'; await p.locator('#actBtn').click({ timeout: 2000 }).catch(() => { }); await sleep(900); }
      } else if (r < .75) {   // 📋 open a menu: must show something, nothing may spill out sideways
        if (!queue.length) queue.push(...PANELS.map(k => [rnd(), k]).sort((x, y) => x[0] - y[0]).map(x => x[1])); const k = queue.shift(); act = 'panel:' + k; await readEx(p);
        await p.evaluate(k => window.__lt.openPanel({ kind: k }), k); await sleep(900);
        const v = await p.evaluate(() => { const pn = document.querySelector('#panel'), b = document.querySelector('#panelBody'); if (!pn || pn.classList.contains('hidden')) return { open: 0 };
          const W = innerWidth, spill = [...b.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); if (!r.width || (r.right <= W + 2 && r.left >= -2)) return false;
            for (let q = e.parentElement; q && q !== b.parentElement; q = q.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(q).overflowX)) return false;   // inside a sideways-scrolling row: meant to
            return true; }).length;
          return { open: 1, text: b.innerText.trim().length, spill }; });
        stat.panels[k] = (stat.panels[k] || 0) + 1; log({ who, act, ...v });
        if (v.open && v.text < 3) await issue('empty_menu', k, who, act, p);
        if (v.spill) await issue('spill', `${k} (${v.spill} ชิ้นล้นจอ)`, who, act, p);
        if (v.open && rnd() < .6) {   // tap a button inside the menu
          const bs = p.locator('#panelBody button:visible'), n = await bs.count();
          if (n) { const i = Math.floor(rnd() * n), t = (await bs.nth(i).innerText().catch(() => '')).trim().slice(0, 20); if (!NOTAP.test(t)) { act += ` [${t}]`; await bs.nth(i).click({ timeout: 2000 }).catch(() => { }); await sleep(700); } }
        }
        await close();
      } else {   // 👆 tap a HUD button: something on screen must change
        const ids = await p.evaluate(() => [...document.querySelectorAll('button[id]')].filter(b => b.offsetParent && !b.closest('#panel') && !b.disabled).map(b => b.id));
        const id = pick(ids.filter(i => !NOTAP.test(i))); if (!id) continue; act = 'tap:#' + id; stat.taps++;
        await readEx(p); await p.locator('#' + id).first().click({ timeout: 2000 }).catch(() => { }); await sleep(800);
        if (!(await readEx(p)).mut) await issue('no_reaction', '#' + id, who, act, p);
        await close();
      }
      const ex = await readEx(p); if (ex.long >= 3 || ex.worst > 1000) await issue('jank', `${act.split(' ')[0]} (${ex.long} เฟรม >200ms, แย่สุด ${Math.round(ex.worst)}ms)`, who, act, p);
      log({ who, act, ok: 1 });
    } catch (e) { await issue('bot_error', e.message.split('\n')[0].slice(0, 120), who, act, p); await close(); }
  }
  await ctx.close();
}
(async () => {
  try {
    await boot(); for (const w of WHO) await makeAccount('ex' + w.slice(0, 8)); await sleep(300); await stop();
    const f = path.join(DIR, 'players.json'), all = JSON.parse(fs.readFileSync(f));
    for (const w of WHO) { const a = all.find(x => x.login === 'ex' + w.slice(0, 8)); Object.assign(a, PERSONAS[w]); if (w !== 'newbie') a.created = 1; }
    fs.writeFileSync(f, JSON.stringify(all));
    srvLog = ''; await boot();
    const b = await chromium.launch(), until = Date.now() + MIN * 60e3;
    await Promise.all(WHO.map(w => bot(b, w, until).catch(e => issue('bot_error', e.message.split('\n')[0], w, 'setup'))));
    await b.close(); await stop();
    for (const l of srvLog.split('\n').filter(l => /error|\[msg\]|\[tick\]/i.test(l))) issue('server_error', l.slice(0, 160), 'server', '');
    const ORDER = ['page_error', 'server_error', 'console_error', 'login_fail', 'stuck', 'empty_menu', 'no_reaction', 'spill', 'jank', 'bot_error'];
    const list = [...issues.values()].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind) || b.n - a.n);
    const never = PANELS.filter(k => !stat.panels[k]);
    const md = [`# 🤖 explore ${new Date().toISOString().slice(0, 16)} · ${WHO.join(',')} · ${MIN} นาที · seed ${arg('seed', '-')}`,
      `actions ${stat.actions} · walks ${stat.walks} (ถึง ${stat.reached}) · taps ${stat.taps} · menus ${Object.keys(stat.panels).length}/${PANELS.length} · zones ${stat.areas.size}`,
      `## ปัญหา ${list.length}`, ...list.map(i => `- **${i.kind}** ×${i.n} · ${i.key} · ${i.who} · ${i.ctx}${i.shot ? ' · ' + path.basename(i.shot) : ''}`),
      never.length ? `## เมนูที่ยังไม่ได้เปิด\n${never.join(' ')}` : ''].join('\n');
    fs.writeFileSync(path.join(OUT, 'report.md'), md + '\n'); logF.end();
    console.log(`explore: ${list.length} issues (${list.filter(i => /error|stuck|fail/.test(i.kind)).length} serious) → ${path.join(OUT, 'report.md')}`);
  } catch (e) { console.error('FAIL', e.message); await stop(); process.exitCode = 1; }
})();
