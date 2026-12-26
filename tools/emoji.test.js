'use strict';
// node tools/emoji.test.js — 🖼️ no emoji of the phone on screen: every emoji the game writes has a picture (add one in tools/emoji_pics.py), every picture lies inside the sheet
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), A = require('assert'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
const J = JSON.parse(rd('public/assets/icons.json')), bare = s => s.replace(/\uFE0F/g, ''), hud = rd('public/noemoji.js'), have = new Set(Object.keys(J.map).map(bare));
for (const m of hud.slice(hud.indexOf('const ICO'), hud.indexOf('const IRE')).matchAll(/'([^']{1,4})': '[\w/]+'/gu)) have.add(bare(m[1]));
for (const [k, i] of Object.entries(J.map)) A(i >= 0 && i < J.rows * J.cols, k + ' lies outside the sheet');
A(require('./client_src.js').css().includes(`var(--pxrows,${J.rows})`), 'public/css: --pxrows is not ' + J.rows);
const SIGNS = '✓✕✗✔✖★☆✦✧➜➤☐☑❯❮♀♂♪♫⚀⚁⚂⚃⚄⚅♠♦♣♥♟⚥⚛☰⚠⏸⏹⏭⏵▶➡';   // letters of the font, not pictures
const EM = /[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B00-\u2BFF\u23E9-\u23FF\u231A\u231B]\uFE0F?(?:\u200D[\u{1F300}-\u{1FAFF}\u2600-\u27BF]\uFE0F?)*/gu, n = {};
for (const d of ['public', 'server']) for (const f of fs.readdirSync(path.join(R, d))) {
  if (!f.endsWith('.js') || /\.test\.js$|^(lang\w*|news|news_old|godview|possess|noemoji)\.js$/.test(f)) continue;
  for (const l of rd(d + '/' + f).split('\n')) for (const m of l.replace(/(^|\s)\/\/.*/, '').matchAll(EM)) { const e = bare(m[0]); if (!have.has(e) && !SIGNS.includes(e[0]) && !/[\u{1F3FB}-\u{1F3FF}]/u.test(e)) (n[e] = n[e] || new Set()).add(f + ' ' + l.trim().slice(0, 40)); }
}
const bad = Object.entries(n).filter(([, s]) => s.size > 2);
A(!bad.length, 'no picture yet (tools/emoji_pics.py): ' + bad.map(([e, s]) => e + ' ' + [...s][0]).join(' · '));
console.log(`ok   ${have.size} emoji have a picture, ${Object.keys(n).length} rare ones still wait`);
{ // the raw meats look different, and the opening scene's short class names stay inside the opening scene (26 Dec: a card in the workshop was squeezed by its `.gl`)
  const D = require('../server/data'), fs = require('fs'), a = require('assert'), P = __dirname + '/../public/';
  const [x, y] = ['r_pork', 'r_beef'].map(k => fs.readFileSync(P + 'assets/' + D.ITEMS[k].img + '.webp')); a(!x.equals(y), 'pork and beef have their own pictures');
  const css = fs.readFileSync(P + 'css/newscene.css', 'utf8').replace(/url\("[^"]*"\)/g, ''), bare = css.match(/(?:^|[},]|\n)\s*\.[a-z]{2,5}(?=[{:,. ])/g) || [];
  a.deepStrictEqual(bare.map(s => s.replace(/[},\s]/g, '')).filter(s => !/^\.(on|ns|nh)/.test(s)), [], 'bare short names in newscene.css'); console.log('ok   raw meats differ; no loose class names in newscene.css');
}
