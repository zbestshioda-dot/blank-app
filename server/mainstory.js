'use strict';
// 📕 main story "สาย 99 ไม่เคยถึงปลายทาง": 8 chapters, 6 endings, replayable. Plain data + pure helpers (server/index.js msAct does the checks).
// Save: a.ms = { run, ch, st, f: flags, b: bonds, log, bk, bv, end } (only this resets on a new run) · a.endings = { key: { at, run } } (never reset).
// Step kinds: scene (just watch) · talk (near npc) · go (at station, game hours h) · give (items to npc) · do (stat +n since the step began) · choice.
// Lines: 'text' (narration or the step's npc) · '@npc:text' (speaker) · [cond, line] shown only if cond. {n} = player name, {love} = the one you chose.
// cond: 'flag' · '!flag' · 'b:npc>=n' · 'run>=n' · 'seen>=n' (endings collected) · 'love' (picked someone) · 'clues>=n' · 'truth' (true-ending route)
// Option: { t, if, fx: { f: {flag: v}, b: {npc: +n} }, end, lines } — '$love' in b means the one you chose.
const { or } = require('./storyscene');   // '~' + or('wanted picture', 'the one until then') inside a scene = from this line on that picture
const S = (...lines) => ({ k: 'scene', lines });
const T = (npc, ...lines) => ({ k: 'talk', npc, lines });
const GO = (at, label, h, ...lines) => ({ k: 'go', at, label, h, lines });
const GIVE = (npc, item, n, label, ...lines) => ({ k: 'give', npc, item, n, label, lines });
const DO = (npc, stat, n, label, ...lines) => ({ k: 'do', npc, stat, n, label, lines });
const ASK = (npc, id, q, opts) => ({ k: 'choice', npc, id, q, opts });
const O = (t, fx, ...lines) => ({ t, fx, lines });

const CAST = ['somjai', 'joe', 'choei', 'mprang', 'dam', 'may', 'tonkla', 'nuan', 'james', 'd_doctor', 'd_detective', 'd_fortune'];
const LOVE = ['may', 'joe', 'tonkla', 'd_doctor'];
const CLUES = ['c1', 'c2', 'c3', 'c4', 'c5'];
const PAY = [1500, 2000, 2500, 3000, 3500, 4000, 5000, 8000];   // first run; later runs get 20%
const REPLAY_PAY = 0.2, LOVE_NEED = 7, FRIEND_NEED = 4, FRIEND_N = 5;

const { CH, ENDS, END_ORDER } = require('./mainstory_season1')({ ASK, DO, GIVE, GO, O, S, T, or });   // 📕 season 1: chapters 1–8 and the endings
const { apply, clues, cond, endingOf, fresh, lines, optsOf, truthReady } = require('./mainstory_rules')({ CAST, CLUES, FRIEND_N, FRIEND_NEED, LOVE_NEED });   // ⚖️ clues, conditions, choices, which ending
const { EPILOGUE } = require('./mainstory_epilogue')({ or });   // 🌟 the epilogue, chapters 9–10
const { S2, S2_DAILY } = require('./mainstory_season2')({ or });   // 🌌 season 2: chapters 11–18, its daily lines
const { bgOf } = require('./mainstory_pictures')({ CH, S2, or });   // 🖼️ which picture stands behind each scene

module.exports = { EPILOGUE, S2, S2_DAILY, CH, ENDS, END_ORDER, CAST, LOVE, PAY, REPLAY_PAY, fresh, cond, lines, optsOf, apply, endingOf, clues, truthReady, bgOf };
