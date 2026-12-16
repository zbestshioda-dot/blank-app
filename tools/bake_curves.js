'use strict';
// node tools/bake_curves.js — 🧊 pre-bake the curved shore / path ground tiles for phones (public/assets/gcurve.json + gcurve/<n>.webp, 64 tiles each).
// Run again after the town map, its look layer (server/decor.js) or the ground textures change (then bump AV in public/game.js).
// A tile whose ground changed since the bake is simply blended live by the phone, so a stale bake is slower, never wrong.
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, '..', 'public', 'assets');
if (require.main === module) {
  const r = require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'play.js'), '--phone', '--wait', '3000', '--hook', __filename], { stdio: 'inherit' });
  process.exit(r.status);
}
module.exports = async page => {
  const r = await page.evaluate(() => window.__lt.gcBake());
  fs.rmSync(path.join(OUT, 'gcurve'), { recursive: true, force: true }); fs.mkdirSync(path.join(OUT, 'gcurve'));
  r.sheets.forEach((d, i) => fs.writeFileSync(path.join(OUT, 'gcurve', i + '.webp'), Buffer.from(d.split(',')[1], 'base64')));
  fs.writeFileSync(path.join(OUT, 'gcurve.json'), JSON.stringify(r.json));
  console.log(`gcurve: ${Object.keys(r.json.k).length} tiles in ${r.sheets.length} sheets`);
};
