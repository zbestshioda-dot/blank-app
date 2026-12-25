'use strict';
// plays the 13 classes of the university by itself (public/classgames*.js): node tools/play.js --phone --init "localStorage.setItem('lt_news','x')" --hook $PWD/tools/class_bot.js
//   KIND=rocket,moon (none = all) OUT=<path> AT=5000 → <OUT>_<game>.png at that moment + the score of each. A lesson that can't be won by its own bot is broken
process.env.KIND = (process.env.KIND || Object.values(require('../server/study').GAMES).flat().join()).split(',').map(g => `${g}::teacher`).join(',');
process.env.STUDY = 1; process.env.MAX = process.env.MAX || 90000;
module.exports = require('./career_bot.js');
