'use strict';
// node tools/bake_loginfolk.js — 🧑‍⚕️ the townsfolk of the login page (public/loginfolk.js), drawn by the game's own character code into one small
// sheet: public/assets/login/folk.webp (one row per person: 3 walking, front, arms up, back). Run again after the character sheets change, then bump V in public/loginfolk.js.
const fs = require('fs'), path = require('path'), { spawnSync, execFileSync } = require('child_process');
const OUT = path.join(__dirname, '..', 'public', 'assets', 'login'), CELL = { w: 126, h: 122, fx: 63, fy: 118 };
// same order as FOLK in public/loginfolk.js
// (all on the men's sheets: the women's raised arms turn grey with a picked hair style)
const CAST = [
  { of: 'doctor', lk: { hair: '#6b3f26', hs: 'wavy', skin: 'light', face: 'f0' } },
  { of: 'police', lk: { hair: '#2e2622', skin: 'warm', face: 'f0' } },
  { of: 'chef', lk: { hair: '#b57c3e', hs: 'swept', skin: 'light', face: 'f4' } },
  { of: 'rancher', lk: { hair: '#c0552d', hs: 'pony', skin: 'warm', face: 'f7' } },
  { of: 'detective', lk: { hair: '#3a2416', hs: 'm_spiky', skin: 'brown', face: 'f0' } },
  { of: 'merchant', lk: { hair: '#4a2c1a', hs: 'f_bun', skin: 'warm', face: 'f0' } },
  { of: 'fisher', lk: { hair: '#2e2622', hs: 'm_wild', skin: 'brown', face: 'f4' } },
  { of: 'rider', lk: { hair: '#6e4528', hs: 'm_spiky', skin: 'warm', face: 'f4' } },
];
if (require.main === module) process.exit(spawnSync(process.execPath, [path.join(__dirname, 'play.js'), '--wait', '300', '--port', '4932', '--hook', __filename], { stdio: 'inherit' }).status);
module.exports = async page => {
  const url = await page.evaluate(async ({ CAST, C }) => {
    const L = window.__lt, c = document.createElement('canvas'), F = [['side', 0], ['side', 1], ['side', 3], ['front', 0], ['front', 0, 1], ['back', 0]];
    c.width = C.w * F.length; c.height = C.h * CAST.length; const g = c.getContext('2d');
    const draw = () => { g.clearRect(0, 0, c.width, c.height); CAST.forEach((p, r) => F.forEach(([v, s, up], i) => { g.save(); g.beginPath(); g.rect(C.w * i, C.h * r, C.w, C.h); g.clip();
      L.drawCharTo(g, { g: 'm', ...p, armsUp: up }, C.w * i + C.fx, C.h * r + C.fy, 1, v, s, true); g.restore(); })); };
    let last = ''; for (let i = 0, same = 0; i < 40 && same < 5; i++) { draw(); const d = c.toDataURL(); same = d === last ? same + 1 : 0; last = d; await new Promise(r => setTimeout(r, 300)); }   // (sheets, faces and hair arrive one by one: draw until nothing changes)
    return last;
  }, { CAST, C: CELL });
  const png = path.join(OUT, 'folk.png'); fs.writeFileSync(png, Buffer.from(url.split(',')[1], 'base64'));
  execFileSync('python3', ['-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).convert("RGBA").quantize(160,method=Image.FASTOCTREE,dither=0).convert("RGBA").save(sys.argv[2],lossless=True,quality=100,method=6)', png, path.join(OUT, 'folk.webp')]);
  if (process.env.KEEP) fs.copyFileSync(png, process.env.KEEP); fs.unlinkSync(png); console.log('folk.webp', Math.round(fs.statSync(path.join(OUT, 'folk.webp')).size / 1024) + ' KB');
};
