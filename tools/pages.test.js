'use strict';
// 📖 the pages anybody can read: up to date with the game, linked together, one home address (lifetown.asia), no secrets given away
const fs = require('fs'), path = require('path'), assert = require('assert');
const P = f => path.join(__dirname, '..', 'public', f), read = f => fs.readFileSync(P(f), 'utf8'), D = require('../server/data.js'), { build, PAGES } = require('./build_pages.js');
const made = build();
for (const [f, s] of Object.entries(made)) assert(fs.existsSync(P(f)) && read(f) === s, `public/${f} is old: run  node tools/build_pages.js`);
const map = read('sitemap.xml'), all = ['index.html', 'guide.html', 'story.html', 'terms.html', 'privacy.html', 'refund.html', 'currency.html', ...Object.keys(made)];
for (const f of all) {
  const s = read(f), url = 'https://lifetown.asia/' + (f === 'index.html' ? '' : f);
  assert(s.includes(`<link rel="canonical" href="${url}">`), f + ': its home address (canonical) must be ' + url);
  assert(map.includes(`<loc>${url}</loc>`), f + ' is missing in sitemap.xml');
  if (f === 'index.html') continue;
  for (const [, u] of s.matchAll(/(?:src|href)="\/?((?:assets\/)?[\w./-]+\.(?:webp|png|jpg|css|html|js))(?:\?[^"]*)?"/g)) assert(fs.existsSync(P(u)), `${f}: no file ${u}`);
}
const lg = read('index.html'), more = lg.slice(lg.indexOf('<section id="lgMore"'), lg.indexOf('</section>', lg.indexOf('<section id="lgMore"')));
for (const [k] of PAGES) assert(more.includes(`/${k}.html`), 'the front page has no link to ' + k + '.html');
for (const [, u] of more.matchAll(/src="([^"?]+)/g)) assert(fs.existsSync(P(u)), 'front page: no file ' + u);
assert(more.includes((Object.keys(D.CAREERS).length - 1) + ' อาชีพ'), 'front page: the number of jobs changed (index.html + lang_en.js)');
const text = Object.values(made).join('\n');
for (const c of Object.values(D.CAREERS)) if (c.secret) assert(!text.includes(c.name), 'a hidden job is named on a public page');
for (const i of Object.values(D.RAREFISH.ITEMS)) if (i.set) assert(!text.includes(i.name), 'a rare fish is named on a public page');
for (const s of Object.values(made)) assert(!/undefined|NaN|\[object/.test(s), 'a page has a hole in it');
console.log('pages.test.js ok');
