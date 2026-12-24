'use strict';
// 🎬 scenes of the main story (all three parts, rules in mainstory.js + season3.js): which picture stands behind a line, authored lines → lines for the page.
// The page plays them in public/storyscene.js. Pictures: public/assets/ms/<key>.webp; a key with a slash = from assets/ (end/true = the picture of an ending).
const FS = require('fs'), DIR = require('path').join(__dirname, '../public/assets/');
const file = k => DIR + (k.includes('/') ? k : 'ms/' + k) + '.webp', has = k => FS.existsSync(file(k));
// or(wanted, now): the drawing we still wait for (prompts: docs/design/story_pictures.md) and the one shown until its file is in public/assets/ms
const WANT = new Map();
const or = (want, now) => { if (has(want)) return want; WANT.set(want, now); return now; };
// '@npc:text' = that person speaks · '~key' = from here on this picture · '>text' = what the player answered (watching again) · else the narrator. {n} stays in: the page puts the name there
const say = (arr, bg, nameOf = id => id) => {
  const out = [];
  for (const l of arr || []) {
    const t = String(l);
    if (t[0] === '~') { bg = t.slice(1); continue; }
    if (t[0] === '>') { out.push({ me: 1, x: t.slice(1), bg }); continue; }
    const m = t.match(/^@(\w*):([\s\S]*)$/); out.push(m ? { s: m[1] || null, nm: nameOf(m[1]), x: m[2], bg } : { x: t, bg });
  }
  return out;
};
// a chapter is over: what the punched ticket at the end of the scene says
const fin = (n, t, r, next) => ({ n, t, pay: r?.money || 0, gems: r?.gems || 0, next: next || '' });
module.exports = { file, has, or, WANT, say, fin };
