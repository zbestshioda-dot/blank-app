'use strict';
// node ghostco/tools/shots.js <โฟลเดอร์>   ภาพหน้าหลักๆ ที่จอมือถือ + แผ่นรวมตัวละคร
const { chromium } = require('playwright'), path = require('path'), out = process.argv[2], url = 'file://' + path.join(__dirname, '../public/index.html');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 390, height: 844 } }), s = n => p.screenshot({ path: `${out}/${n}.png` });
  p.on('pageerror', e => console.log('ERR', e.message)); await p.goto(url); await p.waitForTimeout(600); await s('1home');
  await p.click('#call'); await s('2calls'); await p.click('.cc'); await s('3talk'); await p.click('.lines button:nth-child(2)'); await p.waitForTimeout(800); await s('4say'); await p.click('.say'); await s('5prep'); await p.click('#drive'); await p.waitForTimeout(2300); await p.click('.say'); await p.waitForTimeout(300); await p.click('.say'); await p.waitForTimeout(200); await s('6house');
  for (const r of ['bed', 'store', 'living', 'kitchen', 'under', 'bath']) { await p.click(`[data-r=${r}]`); await p.waitForTimeout(150); await s('r_' + r); await p.click('#out'); }
  await p.setViewportSize({ width: 1200, height: 900 });
  await p.evaluate(() => { document.body.innerHTML = '<div style="background:#5b7;display:flex;flex-wrap:wrap;gap:6px;height:900px">' + ['khem', 'noi', 'boss', 'smorn', 'tee', 'nok', 'chok', 'dech', 'may', 'chai', 'yak', 'jaem', 'muay'].map((x, i) => `<div style="width:88px">${ART.person(x, ['calm', 'scare', 'happy', 'sly', 'sad'][i % 5])}</div>`).join('') + [...D.CASES, ...D.WHO.map((_, i) => ({ kind: ['am', 'krasue', 'pret'][i % 3], id: `q-x-${i}-0-0` }))].map((c, i) => `<div style="width:140px" class="${i % 2 ? 'mad' : ''}">${ART.ghost(c.kind, c.id)}</div>`).join('') + '</div>'; }); await s('sheet'); await b.close();
})();
