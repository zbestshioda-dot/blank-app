'use strict';
// node tools/news.test.js — the update pop-up only shows when NEWS[0].v is new to the player:
// a reused id means players who saw the old entry never see the new one.
const src = require('fs').readFileSync(require('path').join(__dirname, '../public/news.js'), 'utf8');
// the file must really run: on 24 Dec a line slipped outside its [ ] and no player saw any pop-up (the checks below only read the text)
let NW; try { NW = new Function(src + '; return NEWS')(); } catch (e) { console.log('FAIL news.js does not run:', e.message); process.exit(1); }
const odd = NW.find(n => !n.v || !n.d || !Array.isArray(n.items) || !n.items.length || n.items.some(x => typeof x !== 'string')); if (odd) { console.log('FAIL NEWS entry is broken:', odd.v); process.exit(1); }
const i = src.indexOf('const NEWS = ['), ids = [...src.slice(i).matchAll(/\{ v: '([^']+)'/g)].map(m => m[1]);
const dup = ids[0] && ids.indexOf(ids[0]) !== ids.lastIndexOf(ids[0]) ? [ids[0]] : [];
if (!ids.length) { console.log('FAIL NEWS not found'); process.exit(1); }
if (dup.length) { console.log('FAIL NEWS ids reused (pick a new id):', [...new Set(dup)].join(', ')); process.exit(1); }
// two entries in a row with the very same lines (e.g. '🔧 แก้บั๊ก' ×5) just clutter the list: merge them into one
const old = require('fs').readFileSync(require('path').join(__dirname, '../public/news_old.js'), 'utf8'), W = {}; new Function('window', old)(W);   // 📚 the older ones, read only by who asks for them
if (W.NEWS_OLD.some(n => !n.v || !n.d || !Array.isArray(n.items) || !n.items.length)) { console.log('FAIL news_old.js: an entry is broken'); process.exit(1); }
if (W.NEWS_OLD.some(n => n.v === ids[0])) { console.log('FAIL NEWS id reused (it is in news_old.js, pick a new id):', ids[0]); process.exit(1); }
const its = [...src.slice(i).matchAll(/\{ v: '[^']+', d: '[^']*', items: (\[.*?\]) \}/g)].map(m => m[1]);
const rep = its.findIndex((x, k) => k && x === its[k - 1]);
if (rep > 0) { console.log('FAIL NEWS: entries', rep, 'and', rep + 1, 'have the same lines; merge them'); process.exit(1); }
console.log('ok   NEWS top id', ids[0], 'is unique');
