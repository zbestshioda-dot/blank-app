'use strict';
/* 🕒 plays a work shift like a person, for tools/play.js: the grades in server/shift.js (PAR) are set from it.
   BOT=good|ok|slow|0 KIND=police OUT=<path without .png> SHOTS=lobby,3,50,100,160,end node tools/play.js --set career=police,x=283.6,y=20,energy=100 --hook $PWD/tools/shift_bot.js --phone
   good = quick hands and few mistakes, ok = a usual player, slow = the first try; 0 = nobody plays (pictures of the start only) */
const S = { good: { think: 900, tap: 230, err: .03 }, ok: { think: 1600, tap: 380, err: .1 }, slow: { think: 2700, tap: 600, err: .2 } };
module.exports = async page => {
  const k = process.env.KIND || 'police', out = process.env.OUT, bot = S[process.env.BOT], shots = String(process.env.SHOTS || '').split(',').filter(Boolean), snap = async n => { if (out) await page.screenshot({ path: `${out}_${n}.png` }); };
  let y = 0; const real = setInterval(() => page.mouse.move(1, ++y % 9).catch(() => { }), 350);   // (the game drops taps made by a script unless a real pointer has just moved)
  try { await run(); } finally { clearInterval(real); }
  async function run() {
  await page.evaluate(k => __lt.sftOpen(k), k); await page.waitForTimeout(1300); if (shots.includes('lobby')) await snap('lobby');
  if (process.env.BOT === undefined) return; await page.evaluate(() => { const L = document.querySelector('.sftStart'); L && L.click(); }); await page.waitForFunction(() => __lt.sft, null, { timeout: 8000 });
  if (bot) await page.evaluate(({ k, bot }) => {
    const wait = ms => new Promise(r => setTimeout(r, ms * (.75 + Math.random() * .5))), tap = async e => { if (!e || !e.isConnected) return; e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); await wait(bot.tap); }, q = s => document.querySelector(s), oops = () => Math.random() < bot.err; let g = __lt.sft;
    const play = {
      async police() { const c = g.q.find(c => c.st === 'wait'); if (!c) return wait(60); await wait(bot.think * (1 + g.ph * .22)); const bad = c.a !== 'ok', seen = !oops(); if (bad && seen) await tap(q(`.sftDk [data-w="${c.a}"]`)); await tap(q(`[data-a="${bad === seen ? 'no' : 'ok'}"]`)); await wait(300); },
      async chef() {
        const i = g.pots.findIndex(p => p && (p.st === 'burnt' || p.st === 'ready' && g.q.some(c => c.st === 'wait' && c.a === p.d.id))); if (i >= 0) { await wait(bot.think * .3); return tap(q(`[data-pot="${i}"]`)); }
        const c = g.q.filter(c => c.st === 'wait').sort((a, b) => a.left - b.left).find(c => g.pots.filter(p => p?.d.id === c.a).length < g.q.filter(o => o.st === 'wait' && o.a === c.a).length); if (!c || !g.pots.includes(null)) return wait(120); await wait(bot.think * .7); if (oops()) await tap(q('[data-in]:not(.on)')); g.put.length && await tap(q('[data-clr]')); for (const id of g.menu[c.a].in) await tap(q(`[data-in="${id}"]`));
      },
      async mech() {
        const c = g.sel, J = g.job; if (!c || c.st !== 'wait') return wait(100);
        if (!J) { await wait(bot.think * 1.1); const nx = c.need.find(p => !c.did.includes(p)); if (oops()) await tap([...document.querySelectorAll('[data-p]')].find(b => !c.need.includes(b.dataset.p))); return tap(q(`[data-p="${nx}"]`)); }
        const b = q('.smB'), up = () => b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); if (J.how === 'swap') return tap(b); const lag = oops() ? 260 : 40; while (g.job === J && __lt.sft === g) { if (J.how === 'fill' && !J.on) await tap(b); if (J.v > J.z[0] + .03 && J.v < J.z[0] + J.z[1] - .02) { await new Promise(r => setTimeout(r, lag)); if (J.how === 'fill') up(); else await tap(b); return wait(bot.tap); } await new Promise(r => setTimeout(r, 12)); }
      },
      async doctor() {
        const L = g.q.filter(c => c.st === 'wait').sort((a, b) => a.left - b.left), c = L[0]; if (!c) return wait(100); if (g.sel !== c) await tap(c.el); await wait(bot.think); if (['hot', 'dizzy', 'belly'].includes(c.w) && !c.xd) { await tap(q(`[data-x="${c.w === 'hot' ? 0 : 1}"]`)); await wait(800 + bot.think * .4); }
        if (g.sel !== c) return; if (oops()) await tap([...document.querySelectorAll('[data-m1]')].find(b => b.dataset.m1 !== c.a)); return tap(q(`[data-m1="${c.a}"]`));
      },
    }[k];
    (async () => { while (__lt.sft === g && !g.over) { if (!g.on) { await wait(100); continue; } await play(); } })();
  }, { k, bot });
  const t0 = Date.now(); for (const s of shots.filter(s => /^\d/.test(s)).map(Number)) { await page.waitForTimeout(Math.max(0, t0 + s * 1000 - Date.now())); await snap(s); }
  if (!bot || shots.includes('stop')) return; await page.waitForFunction(() => !__lt.sft, null, { timeout: 200e3 }); await page.waitForTimeout(1200); if (shots.includes('end')) await snap('end');
  console.log('SHIFT', k, process.env.BOT, await page.evaluate(() => { const t = document.querySelector('.sftE'); return t ? t.innerText.replace(/\s+/g, ' ') : 'no end card'; }));
  }
};
