'use strict';
// The page code is split into parts: public/game.js holds `//#part ground.js` lines, and the server puts each part in that
// place when it sends game.js (server/static.js). Tools that read "the game code" use this: files() = game.js + its parts,
// src() = game.js with the parts put in (what players really get); css() = the same for style.css and public/css/.
const fs = require('fs'), path = require('path'), R = p => path.join(__dirname, '..', p), STA = require('../server/static.js');
const game = () => fs.readFileSync(R('public/game.js'), 'utf8');
const files = () => ['public/game.js', ...STA.partNames(game()).map(n => 'public/' + n)];
const src = () => STA.parts('game.js', Buffer.from(game()), n => fs.readFileSync(R('public/' + n), 'utf8')).toString('utf8');
const css = () => STA.parts('style.css', fs.readFileSync(R('public/style.css')), n => fs.readFileSync(R('public/' + n), 'utf8')).toString('utf8');
module.exports = { files, src, css };
if (require.main === module) console.log(files().join('\n'));
