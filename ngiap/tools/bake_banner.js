// 🎮 แบนเนอร์ของ Last life ในหน้าแรกของ Lifetown: ถ่ายจากฉากในเกมจริง แล้วใส่ชื่อด้วยฟอนต์ของเกม
// node ngiap/tools/bake_banner.js   แล้วขยับ ?v= ของ pick_lastlife.webp ใน public/index.html
const path = require('path'), fs = require('fs'), os = require('os'), { chromium } = require('playwright'), { start } = require('../server/index.js');
const OUT = path.join(__dirname, '../../public/assets/login/pick_lastlife.webp');
(async () => {
  const s = await start(0, fs.mkdtempSync(path.join(os.tmpdir(), 'bn-'))), br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 660, height: 270 }, deviceScaleFactor: 3 });
  await pg.goto(`http://127.0.0.1:${s.port}/town.html`); await pg.waitForFunction('window.__tw&&document.body.classList.contains("ready")'); await pg.click('#go'); await pg.waitForTimeout(300);
  if (await pg.locator('#jobX').isVisible().catch(() => false)) await pg.click('#jobX');
  await pg.addStyleTag({ content: '#hud{display:none!important}' });
  await pg.evaluate(() => {
    const g = __tw.g, v = __tw.v, p = g.p; g.z.length = 0; g.evt = g.rainAt = 1e9; g.birds = []; g.t = 0; g.ck = 2030; const X = 62, Y = 72.6; Object.assign(p, { x: X, y: Y, a: .12, light: 1 }); g.gain(p, g.mk('light')); g.gain(p, g.mk('machete'));
    const q = g.piles.find(q => q.bike === 3); if (q) Object.assign(q, { x: X - 3.1, y: Y + .2, a: 0 }); [[4.2, -1.1], [5.2, .5], [6, -.7], [6.7, 1.3], [7.6, .1], [8.4, -1.6]].forEach(([x, y], i) => { const z = g.addZ(X + x, Y + y); z.a = Math.PI + (i % 3 - 1) * .2; z.st = 'idle'; });
    g.step = () => { }; g.near = () => null; v.cam = null; document.querySelectorAll('.say').forEach(e => e.remove());
  });
  await pg.waitForTimeout(900); const shot = (await pg.screenshot({ type: 'png' })).toString('base64');
  const url = await pg.evaluate(async b => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode(); await document.fonts.load('700 60px "Chakra Petch"', 'Last life เอา'); const W = 1100, H = 450, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
    const Z = 1.42, sw = im.width / Z, sh = im.height / Z; c.filter = 'brightness(1.32) contrast(1.04) saturate(1.1)'; c.drawImage(im, im.width * .24, im.height * .14, sw, sh, 0, 0, W, H); c.filter = 'none'; const g = c.createLinearGradient(0, H, 0, H * .5); g.addColorStop(0, 'rgba(6,9,10,.9)'); g.addColorStop(.55, 'rgba(6,9,10,.35)'); g.addColorStop(1, 'rgba(6,9,10,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.lineJoin = 'round'; c.textBaseline = 'alphabetic'; const T = (t, x, y, f, k, w) => { c.font = f; c.strokeStyle = '#080b0c'; c.lineWidth = w; c.strokeText(t, x, y); c.fillStyle = k; c.fillText(t, x, y); }; T('Last life', 44, 372, '700 128px "Chakra Petch"', '#f0a84a', 16); T('เอาชีวิตรอดในเมืองติดเชื้อ', 50, 420, '700 34px "Chakra Petch"', '#ece8d4', 9); return cv.toDataURL('image/webp', .86);
  }, shot);
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); console.log(OUT, fs.statSync(OUT).size); await br.close(); s.close(); process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
