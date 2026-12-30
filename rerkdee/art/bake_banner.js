// The banner of ฤกษ์ดี on the login page of Lifetown, drawn with the page's own sky, plus the picture for shared links.
// node rerkdee/art/bake_banner.js   then bump ?v= of pick_rerkdee.webp in public/index.html
const path = require('path'), fs = require('fs'), { chromium } = require('playwright'), DIR = path.join(__dirname, '..');
(async () => {
  const br = await chromium.launch(), at = Date.UTC(2026, 11, 29, 3, 20);
  for (const [W, H, out, type, big] of [[1100, 450, path.join(DIR, '../public/assets/login/pick_rerkdee.webp'), 'webp', 118], [1200, 630, path.join(DIR, 'share.jpg'), 'jpeg', 140]]) {
    const pg = await br.newPage({ viewport: { width: W, height: H }, reducedMotion: 'reduce' }); await pg.clock.setFixedTime(at); await pg.goto('file://' + DIR + '/index.html');
    await pg.addStyleTag({ content: `.top, main > :not(.hero), footer, .earth > * { display: none !important } .hero { min-height: 0 } .sky { flex: none; height: ${H - 44}px; min-height: 0 } .earth { height: 44px; padding: 0 } .say { bottom: 24px } h1 { font: 700 ${big * 1.02}px/1.3 var(--disp); } .say p { font: 500 ${big * .25}px/1.5 var(--body); color: var(--text); margin: ${big * .1}px 0 0 } #dome .lg { display: none } #dome .sg.on { fill: var(--ink) } #dome g text:not(.sg):not(.n) { font-size: 0 }` });
    await pg.evaluate(() => { document.querySelector('h1').textContent = 'ฤกษ์ดี'; document.querySelector('.say p').textContent = 'ผูกดวงไทย อ่านคำทำนาย 6 เรื่อง'; return document.fonts.ready; }); await pg.waitForTimeout(400);
    // nothing of the sky behind the words
    await pg.evaluate(() => { const r = document.querySelector('.say').getBoundingClientRect(), hit = b => b.width && b.width < 340 && b.right > r.left - 26 && b.left < r.right + 26 && b.bottom > r.top - 10 && b.top < r.bottom; for (const e of [...document.querySelectorAll('#dome :is(circle, path, line, polyline, text, use, rect)')]) if (!e.closest('defs') && !e.matches('use, .sg') && (hit(e.getBoundingClientRect()) || e.getBoundingClientRect().width < 14)) e.remove(); });
    const png = (await pg.screenshot()).toString('base64');
    const url = await pg.evaluate(async ([b, t]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); return c.toDataURL('image/' + t, .86); }, [png, type]);
    fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); console.log(out, fs.statSync(out).size);
  }
  await br.close();
})().catch(e => { console.error(e.message); process.exit(1); });
