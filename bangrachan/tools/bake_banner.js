// 🎮 the banner of this game on the login page of Lifetown: drawn with the game's own puppets and font.
// node bangrachan/tools/bake_banner.js   then bump ?v= of pick_bangrachan.webp in public/index.html
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const PUB = path.join(__dirname, '../public/'), OUT = path.join(__dirname, '../../public/assets/login/pick_bangrachan.webp');
(async () => {
  const br = await chromium.launch(), pg = await br.newPage(); await pg.goto('file://' + PUB + 'index.html'); 
  const url = await pg.evaluate(async () => {
    await document.fonts.load('700 60px Srisakdi', 'บางระจัน'); await document.fonts.load('700 60px Niramit', 'ไฟหลังจอหนัง');
    const W = 1100, H = 450, k = H / 200, w = W / k, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.scale(k, k);
    ART.scene(w, 'camp', 'dusk', { seed: 5, lv: 3, wall: 6 })(c);
    const at = (x, y, s, f, fn) => { c.save(); c.translate(x, y); c.scale(s * f, s); fn(); c.restore(); };
    const man = (x, y, s, look, o, f = 1) => at(x, y, s, f, () => ART.man(c, look, o || {}));
    const L = id => D.H[id].look;
    man(208, 181, 1.12, L('chan'), { atk: .5, mood: 'angry' });
    man(42, 182, 1.12, L('taen'), { mood: 'angry' });
    man(124, 186, 1.2, L('thongmen'), { atk: .35, mood: 'angry' });
    const text = (s, x, y, font, fill, lw) => { c.font = font; c.textAlign = 'center'; c.lineJoin = 'round'; c.strokeStyle = '#1c0b07'; c.lineWidth = lw; c.strokeText(s, x, y); c.fillStyle = fill; c.fillText(s, x, y); };
    const g = c.createLinearGradient(0, 40, 0, 100); g.addColorStop(0, '#fff0b8'); g.addColorStop(1, '#f0a92c');
    text('บางระจัน', 372, 92, '700 60px Srisakdi', g, 11);
    text('ไฟหลังจอหนัง', 372, 124, '700 23px Niramit', '#fff3d6', 7);
    return cv.toDataURL('image/webp', .84);
  });
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); console.log(OUT, fs.statSync(OUT).size); await br.close();
})().catch(e => { console.error(e.message); process.exit(1); });
