'use strict';
// plays the games of the seven jobs by itself (public/careergames.js): node tools/play.js --phone --init "localStorage.setItem('lt_news','x')" --hook $PWD/tools/career_bot.js
//   KIND=wheel:🛞:mechanic,wire:🔋:mechanic (none = all) OUT=<path>  → <OUT>_<game>.png halfway + the score of each
const ALL = 'wheel:🛞:mechanic,wire:🔋:mechanic,pipe:🛢️:mechanic,mind:🧘:monk,sling:🙏:monk,simon:📿:monk,mirror:💐:undertaker,drift:🪷:undertaker,path:🕯️:undertaker,pairs:📖:undertaker,guard:🍚:templeboy,swing:🔔:templeboy,serve:🥄:templeboy,slide:🍺:bartender,pour:🍹:bartender,flair:🍾:bartender,shell:🎒:teacher,spell:✏️:teacher,scale:🧪:teacher,tweeze:🩹:doctor,pulse:🩺:doctor,latin:💊:doctor,lie:💬:police,dare:💸:thug,cctv:📹:cashier,hire:👔:office,tale:📖:beggar,board:📌:detective';
module.exports = async p => {
  const W = ms => p.waitForTimeout(ms), at = +process.env.AT || 5000; await W(2500);
  for (const q of (process.env.KIND || ALL).split(',')) {
    const [g, icon, car] = q.split(':'); await p.evaluate(o => { document.querySelector('#miniG')?.remove(); __lt.mini({ ...o, ms: 3000, label: 'ทดสอบเกม', hint: 'คำใบ้' }); }, { g, icon, car, ...(process.env.STUDY ? { study: 1 } : {}) }); await W(600);
    const b = await p.locator('#miniG canvas').boundingBox(), big = await p.locator('#miniG .mgBig').count() ? await p.locator('#miniG .mgBig').boundingBox() : null, X = x => b.x + x * b.width / 400, Y = y => b.y + y * b.height / 220, t0 = Date.now(); let dn = 0, cur = [200, 110], shot = 0, over = -1;
    while (Date.now() - t0 < (+process.env.MAX || 60000)) {
      const a = await p.evaluate(() => { const e = document.querySelector('#miniG'); return e ? { a: e._bot?.(), o: e._over?.() } : null; }); if (!a) break; if (a.o >= 0) { over = a.o; if (!shot) shot = await p.screenshot({ path: `${process.env.OUT}_${g}.png` }); break; }
      const [k, x, y, x2, y2] = a.a || [], H = big ? [big.x + big.width / 2, big.y + big.height / 2] : null;
      if (k === 'tap') { await p.mouse.move(X(x), Y(y)); await p.mouse.down(); await p.mouse.up(); await W(110); }
      else if (k === 'drag') { await p.mouse.move(X(x), Y(y)); await p.mouse.down(); await p.mouse.move(X(x2), Y(y2), { steps: 4 }); await p.mouse.up(); await W(160); }
      else if (k === 'move' || k === 'rel') { if (!dn) { cur = k === 'rel' ? [200, 110] : [x, y]; await p.mouse.move(X(cur[0]), Y(cur[1])); await p.mouse.down(); dn = 1; } else { cur = k === 'rel' ? [cur[0] + x, cur[1] + y] : [x, y]; await p.mouse.move(X(cur[0]), Y(cur[1])); } }
      else if (k === 'hold' && !dn) { await p.mouse.move(...H); await p.mouse.down(); dn = 1; }
      else if (k === 'free' && dn) { await p.mouse.up(); dn = 0; }
      else if (k === 'flick') await p.evaluate(v => document.querySelector('#miniG')._v?.(v), x);
      if (k !== 'move' && k !== 'rel' && k !== 'hold' && k !== 'free' && dn) { await p.mouse.up(); dn = 0; }
      if (!shot && Date.now() - t0 > at) shot = await p.screenshot({ path: `${process.env.OUT}_${g}.png` });
      await W(8);
    }
    if (dn) await p.mouse.up(); console.log('GAME', g, 'score', over.toFixed(2), 'in', ((Date.now() - t0 - 400) / 1000).toFixed(1) + ' s');
  }
};
