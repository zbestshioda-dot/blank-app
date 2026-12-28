'use strict';
// Rebuild when the town art changes. One thumbnail per distinct file, shared
// across seasons where possible. A one-pixel gutter prevents colour bleed.
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const root = path.join(__dirname, '../public/assets'), D = require('../server/data');
const names = new Set([...D.PROPS.map(p => p.s), ...D.BUILDINGS.map(b => b.sprite),
  ...D.HOME_LV.map(h => h.spr), 'd_ferry1', 'd_ferry2', 'yg_house', 'yg_mill', 'b_market',
  'b_gym2_f', 'busstop', 'cartstall', 'foodtruck', 'icecream', 'tx_gate']);
const files = [];
for (const dir of ['bld', 'season/w']) for (const n of [...names].sort()) {
  const file = dir + '/' + n + '.webp';
  if (fs.existsSync(path.join(root, file))) files.push(file);
}
execFileSync('montage', [...files, '-tile', '16x', '-background', 'none', '-geometry', '62x62!+1+1',
  '-quality', '80', 'props/town_previews.webp'], { cwd: root, stdio: 'inherit' });
fs.writeFileSync(path.join(root, 'props/town_previews.json'), JSON.stringify(files.map(f =>
  f.replace('bld/', '').replace('season/w/', 'w/').replace('.webp', ''))));
