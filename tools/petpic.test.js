// 🐾 node tools/petpic.test.js : every pet has its big picture for the windows (public/petpic.js)
const fs = require('fs'), path = require('path'), A = path.join(__dirname, '../public/assets/');
const P = JSON.parse(fs.readFileSync(A + 'pets.json')).pets, all = Object.keys(require('../server/data').PETS), bad = [];
const size = f => { const b = fs.readFileSync(f); return b.toString('latin1', 12, 16) === 'VP8L' ? [1 + ((b[21] | b[22] << 8) & 0x3fff), 1 + ((b[22] >> 6 | b[23] << 2 | b[24] << 10) & 0x3fff)] : [0, 0]; };
for (const id of all) {
  const b = P[id]?.b, f = `${A}petbig/${id}.webp`;
  if (!b || Math.max(...b) !== 96) bad.push(`${id}: size ${b}`);
  if (!fs.existsSync(f) || String(size(f)) !== '560,112') bad.push(`${id}: no 560x112 lossless picture`);
}
if (/PET_FACE_L/.test(require('./client_src.js').src())) bad.push('PET_FACE_L is back: every pet sheet faces right');
if (bad.length) { console.error('FAIL', bad.slice(0, 12).join(' | ')); process.exit(1); }
console.log('ok', all.length, 'pets have a big picture');
