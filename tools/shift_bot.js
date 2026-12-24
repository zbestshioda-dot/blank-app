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
      async cashier() {
        const c = g.q.find(c => c.st === 'wait'); if (!c?.need) return wait(60); const i = c.need.findIndex(x => !x.ok && !x.on); if (i >= 0) return tap(g.dk.querySelector(`[data-i="${i}"]`)); if (!c.need.every(x => x.ok)) return wait(60);
        await wait(bot.think * (1 + g.ph * .15)); let n = +c.a; if (oops()) n += 5; for (const v of [500, 100, 20, 10, 5]) while (n >= v) { n -= v; await tap(q(`[data-v="${v}"]`)); } await tap(q('.kaGo')); if (c.st === 'wait') { await wait(bot.think * .5); await tap(q('[data-clr]')); } await wait(200);
      },
      async bartender() {
        const c = g.sel, J = g.job; if (!c || c.st !== 'wait') return wait(100); if (J?.how === 'shake') return tap(q('.smB'));
        if (!J) { if (!c.did.length) await wait(bot.think * .8); await wait(bot.think * .3); if (oops()) await tap([...document.querySelectorAll('[data-m2]')].find(b => !c.mx.includes(b.dataset.m2))); return tap(q(`[data-g1="${c.gl}"]:not(.ok),` + c.mx.map(m => `[data-m2="${m}"]:not(.ok)`).join())); }
        const b = q('.smB'), lag = oops() ? 420 : 60; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); while (g.job === J && J.on && J.v < J.z[0] + .02) await new Promise(r => setTimeout(r, 12)); await new Promise(r => setTimeout(r, lag)); b.dispatchEvent(new PointerEvent('pointerup', { bubbles: true })); return wait(bot.tap);
      },
      async teacher() {
        const L = g.q.filter(c => c.st === 'wait'), e = L.find(c => !c.sev && c.t > bot.think / 1000 * .8); if (e) { await wait(bot.think * .35); const r = g.c.getBoundingClientRect(); g.st.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: r.left + (e.kid.x - g.vx) * g.z, clientY: r.top + (e.kid.y - e.kid.h * .7 - g.vy) * g.z })); return wait(bot.tap); }
        const c = g.sel; if (!c || c.st !== 'wait') return wait(80); await wait(bot.think * (c.k === 'home' ? 1.4 : 1)); if (g.sel !== c) return; const B = [...g.dk.querySelectorAll('[data-v]:not(.out)')]; if (oops()) await tap(B.find(b => b.dataset.v !== c.a)); return tap(g.dk.querySelector(`[data-v="${c.a}"]`));
      },
      async detective() {
        const c = g.sel; if (!c || g.lock) return wait(80); await wait(bot.think * (3 + c.say.length * .55 + c.ev.length * .3)); if (g.sel !== c) return; const [e, i] = c.a.split('+'), E = [...g.dk.querySelectorAll('[data-ev]')];
        if (oops() || oops()) { await tap(E.find(b => b.dataset.ev !== e)); await tap(q(`[data-st="${i}"]`)); await wait(bot.think); } await tap(q(`[data-ev="${e}"]:not(.on)`)); await tap(q(`[data-st="${i}"]:not(.on)`));
      },
      async rider() {   // looks ahead only so far, sometimes not at all
        const see = bot.think > 2000 ? 3 : bot.think > 1200 ? 4.2 : 5.5, bad = l => g.ob.some(o => !o.food && !o.hit && o.l === l && o.z > .95 && o.z < see), c = g.sel, f = c && !c.got && g.ob.find(o => o.food && o.n === c.f && o.z < 9), B = d => q(`[data-go="${d}"]`);
        if (g.near && !oops()) { await new Promise(r => setTimeout(r, bot.think * .25)); return tap(q('.rdT')); } if (oops() && oops()) return wait(bot.think);
        const want = [0, 1, 2].sort((a, b) => (bad(a) ? 9 : 0) + (f ? Math.abs(f.l - a) * 3 : 0) + Math.abs(a - g.lane) - ((bad(b) ? 9 : 0) + (f ? Math.abs(f.l - b) * 3 : 0) + Math.abs(b - g.lane)))[0]; if (want !== g.lane) return tap(B(want > g.lane ? 1 : -1)); return wait(60);
      },
      async rancher() {   // walks the dog round behind the animal, then pushes it towards its gate
        const K = g.K, D = g.dog, w = g.an.find(c => c.k === 'wolf' && c.st === 'wait'), step = bot.think > 2000 ? .5 : bot.think > 1200 ? .7 : 1, to = (x, y) => K.aim(g, D.x + (x - D.x) * step, D.y + (y - D.y) * step); g.used = 1; if (w) { K.aim(g, w.x, w.y); return wait(90); }
        const L = g.an.filter(c => c.st === 'wait' && c.k !== 'wolf'); if (!L.includes(g.bt)) { await wait(bot.think * .35); g.bt = L.sort((a, b) => a.y - b.y)[0]; } const c = g.bt; if (!c) return wait(80);
        const gx = [75.5, 200, 324.5][g.X.pens.indexOf(c.k)], off = Math.abs(gx - c.x), ty = off > 40 && c.y < 215 ? c.y : 136, vx = c.x - gx, vy = c.y - ty, n = Math.hypot(vx, vy) || 1, px = c.x + vx / n * 38, py = c.y + vy / n * 34 + (off > 40 ? 6 : 0);
        if (Math.hypot(px - D.x, py - D.y) > 60 && D.y < c.y + 10) to(c.x + (D.x < c.x ? -1 : 1) * 75, c.y + 60); else to(px + (Math.random() - .5) * bot.err * 90, py); return new Promise(r => setTimeout(r, bot.tap * .3));
      },
      async photographer() {   // presses when it sees everybody ready, a moment later; calls dreamers, rings at the cat
        const c = g.sel, K = g.K; if (!c) return wait(80); if (!c.got) { await wait(bot.think * .8); if (oops()) await tap(q(`[data-p]:not([data-p="${c.a}"])`)); return tap(q(`[data-p="${c.a}"]`)); }
        const w = K.wrong(g), T = performance.now(), L = g.grp.m; if (!w) { await wait(bot.think * .22); return tap(q('[data-h=shot]')); } if (oops() && oops()) return tap(q('[data-h=shot]'));
        if (g.ob.some(o => o.k !== 'ball' && !o.off && Math.abs(o.x - 200) < 170) && T > g.bell) { await wait(bot.think * .35); return tap(q('[data-h=bell]')); } if (L.some(m => m.st !== 'ok' && m.st !== 'blink') && T > g.duck) { await wait(bot.think * .3); return tap(q('[data-h=duck]')); } return wait(90);
      },
      async merchant() {   // moves the glass over the thing in a few strokes, both sides, then does the sum
        const c = g.sel, K = g.K; if (!c || c.st !== 'wait') return wait(80); const [x, y, w, h] = K.box(c), look = async () => { for (const [a, b] of [[.25, .25], [.7, .3], [.3, .55], [.7, .6], [.5, .85]]) { if (g.sel !== c) return; g.ln.x = x + w * a; g.ln.y = y + h * b; g.used = 1; await wait(260 + bot.think * .12); } for (const m of c.mk) if (m.s === c.sd && !m.f && !oops()) { const [a, b] = K.spot(c, m); g.ln.x = x + a; g.ln.y = y + b; await wait(500); } };
        await wait(bot.think * .3); await look(); if (c.two && !oops()) { await tap(q('[data-f]')); await look(); } if (g.sel !== c) return; await wait(bot.think * (.5 + c.mk.length * .35)); const F = c.mk.filter(m => m.f), v = F.some(m => m.k === 'peel') ? 'fake' : String(c.full - F.reduce((t, m) => t + ({ crack: 60, rust: 40, tape: 20 }[m.k] || 0), 0));
        await tap(q(`[data-v="${v}"]:not(.out)`) || q('.mcV button:not(.out)')); if (g.sel === c) await wait(bot.think * .5);
      },
      async undertaker() {   // sweeps the torch about, gives what it reads, stays on the grumpy one
        const K = g.K, L = g.gh.filter(c => c.st === 'wait'), T = performance.now(), m = L.find(c => c.k === 'ggrump' && c.lt > .1); g.used = 1; if (m) { K.aim(g, m.x, m.y - 24); return wait(90); }
        const c = L.filter(c => c.lt > .5 && c.k !== 'ggrump')[0]; if (c) { K.aim(g, c.x, c.y - 24); await wait(bot.think * (c.w ? .85 : .6)); if (c.st !== 'wait') return; const o = oops() ? '[data-o]:not([data-o="' + c.a + '"])' : `[data-o="${c.a}"]`; K.aim(g, c.x, c.y - 24); await wait(120); return tap(q(o)); }
        const P = [[70, 210], [200, 200], [330, 210], [330, 265], [200, 265], [70, 265]]; g.bi = ((g.bi ?? -1) + 1) % 6; K.aim(g, ...P[g.bi]); return wait(230 + bot.think * .13);
      },
      async courier() {   // a careful packer looks for the best place, a careless one takes any
        const K = g.K; if (g.away || !g.belt.length) return wait(80); const B = K.best(g); if (!B) return tap(q('[data-v]')); await wait(bot.think * .55); if (g.away) return; let p = K.best(g); if (!p) return; if (oops() || oops()) p = { ...p, c: g.belt[Math.random() * g.belt.length | 0], r: 0, x: Math.random() * 4 | 0, w: 1 };
        if (g.se !== p.c) await tap(q(`[data-i="${p.c.i}"]`)); for (let n = 0; n < p.r; n++) await tap(q('[data-r]')); g.hx = p.x + p.w / 2; await wait(bot.tap); K.drop(g); return wait(bot.tap * .4);
      },
      async office() {   // rests when nobody is about, lets go a moment after the warning
        const K = g.K, c = g.sel, b = g.bs; if (performance.now() < g.lock) return wait(100); if (g.tel) { await wait(bot.think * .5); return K.pick(g); }
        if (g.sk && !b && (!c || c.left > c.pat * .45)) { await wait(bot.tap); K.hold(g, 1); while (g.sl && !g.bs && __lt.sft === g && !g.over) await new Promise(r => setTimeout(r, 40)); await new Promise(r => setTimeout(r, g.bs ? bot.think * .28 + (oops() ? 900 : 0) : 0)); return K.hold(g, 0); }
        if (!c) return wait(60); if (!c.at) await wait(bot.think * .45); if (g.sel !== c) return; const n = oops() && oops() ? (+c.sq[c.at] + 1) % 4 : c.sq[c.at]; return tap(q(`[data-n="${n}"]`));
      },
      async beggar() {   // plays what most of them want, on the beat as well as it can
        const K = g.K, T = performance.now(); if (g.rain && !g.umb) { await wait(bot.think * .6); return tap(q('[data-u]')); } if (g.dog && g.dog.st !== 'off' && Math.abs(g.dog.x - 200) < 150) { await wait(bot.think * .5); return K.shoo(g); }
        if (!g.ws.some(c => c.st === 'hear')) { const n = {}; for (const c of g.ws) if (c.st === 'wait' && (200 - c.x) * c.d > -110) n[c.a] = (n[c.a] || 0) + 1; const k = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; if (k && k !== g.cur) { await wait(bot.think * .6); return tap(q(`[data-n="${k}"]`)); } }
        const B = 820, at = B - (T - g.t0) % B; await new Promise(r => setTimeout(r, Math.max(0, at + (Math.random() - .5) * bot.tap * 1.3))); await tap(q('[data-b]')); 
      },
      async thug() {   // reads the tell, answers; a fake catches the hasty
        const c = g.tl; if (!c) return wait(40); await wait(bot.think * .42); if (g.tl !== c) return; const f = c.sw && performance.now() < c.sw, a = oops() ? 'fist' : f ? c.f : c.a; if (a !== 'push') return tap(q(`[data-a="${a}"]`)); while (g.tl === c && __lt.sft === g) { q('[data-a=push]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true })); await wait(bot.tap * .45); }
      },
      async templeboy() {   // gets behind a leaf and pushes it to the basket, taking others along
        const T = performance.now(); if (g.bl && g.bl.at - T < 700) { await new Promise(r => setTimeout(r, Math.max(0, g.bl.at - performance.now() + (Math.random() - .3) * bot.tap * .9))); await tap(q('[data-b]')); return; }
        const a = g.an; if (a && a.st !== 'off' && Math.abs(a.x - 200) < 175) { await wait(bot.think * .3); g.to = [a.x, a.y - 8]; return wait(260); }
        const X = 330, Y = 234, L = g.lf.filter(l => l.z <= 0); if (!L.length) return wait(100); const l = L.sort((a, b) => Math.hypot(b.x - X, b.y - Y) - Math.hypot(a.x - X, a.y - Y))[Math.random() * Math.min(4, L.length) | 0], d = Math.hypot(l.x - X, l.y - Y) || 1; const bx = l.x + (l.x - X) / d * 24, by = l.y + (l.y - Y) / d * 24;
        g.to = [bx, by]; await wait(Math.hypot(bx - g.b.x, by - g.b.y) / 430 * 1000 + 120 + bot.think * .15); if (oops()) return; g.to = [X, Y]; await wait(d / 430 * 1000 + 100); g.to = [X - 30, Y - 10]; return wait(60 + bot.think * .05);
      },
      async monk() {
        const t = performance.now() - g.t0, c = g.ns.find(c => c.st === 'wait' && !c.bt && c.at > t - 60); if (!c || c.at - t > 200) return new Promise(r => setTimeout(r, 15)); c.bt = 1; const off = (Math.random() + Math.random() - 1) * bot.tap * .75; if (oops()) return; await new Promise(r => setTimeout(r, Math.max(0, c.at - t + off))); g.K.press(g, c.a); if (c.h) { await new Promise(r => setTimeout(r, c.h * 620 - (oops() ? 700 : 40))); } g.K.free(g, c.a);
      },
      async brahmin() {   // draws with a slightly shaky finger, shelters the candle when a spirit breathes in
        const h = g.gh; if (h && h.k !== 'spg' && !h.bt && (h.st === 'blow' || h.st === 'puff' && performance.now() - h.t > 500)) { h.bt = 1; await wait(bot.think * .22); if (oops()) return; g.K.shield(g, 1); while (g.gh === h && ['puff', 'blow'].includes(h.st) && __lt.sft === g) await wait(40); g.K.shield(g, 0); return wait(bot.tap * .6); }
        const c = g.cu; if (!c || c.fin) return wait(40); if (!c.at && !c.bt) { c.bt = 1; await wait(bot.think * .3); } const e = bot.tap / 38, i = Math.min(89, c.at + 3), a = c.p[c.at], b = c.p[i]; g.K.draw1(g, a, [b[0] + (Math.random() - .5) * e, b[1] + (Math.random() - .5) * e]); if (Math.random() < bot.err * .12) { g.K.draw1(g, b, [b[0] + 45, b[1] + 20]); await wait(bot.tap); } return new Promise(r => setTimeout(r, bot.tap * .21 + 20));
      },
      async shaman() {
        const c = g.q.filter(c => c.st === 'wait').sort((a, b) => a.left - b.left).find(c => g.mix.every(i => c.a.includes(i))); if (!c) return wait(80); const L = c.a.split('+').filter(i => !g.mix.includes(i));
        if (L.length) { await wait(bot.think * (g.mix.length ? .3 : .75)); return tap(q(`[data-i="${oops() ? 'rybw'[Math.random() * 4 | 0] : L[0]}"]`)); }
        const B = 820, u = (performance.now() - g.t0) % B, off = (Math.random() + Math.random() - 1) * bot.tap * .55; await new Promise(r => setTimeout(r, Math.max(30, (B - u < 120 ? 2 * B : B) - u + off))); if (g.rdy) g.K.mixIt(g); return new Promise(r => setTimeout(r, 150));
      },
    }[k];
    (async () => { while (__lt.sft === g && !g.over) { if (!g.on) { await wait(100); continue; } await play(); } })();
  }, { k, bot });
  const t0 = Date.now(); for (const s of shots.filter(s => /^\d/.test(s)).map(Number)) { await page.waitForTimeout(Math.max(0, t0 + s * 1000 - Date.now())); await snap(s); }
  if (!bot || shots.includes('stop')) return; await page.waitForFunction(() => !__lt.sft, null, { timeout: 200e3 }); await page.waitForTimeout(1200); if (shots.includes('end')) await snap('end');
  console.log('SHIFT', k, process.env.BOT, await page.evaluate(() => { const t = document.querySelector('.sftE'); return t ? t.innerText.replace(/\s+/g, ' ') : 'no end card'; }));
  }
};
