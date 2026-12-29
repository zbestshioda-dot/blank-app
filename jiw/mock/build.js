'use strict';
// puts the story and the fonts (OFL, @fontsource) into the mock-up so it is one file: node jiw/mock/build.js <node_modules>
const fs = require('fs'), path = require('path'), M = process.argv[2], F = [['K2D', 'k2d', 500], ['K2D', 'k2d', 700], ['Mali', 'mali', 700]], U = { thai: 'U+0E01-0E5B,U+200C-200D,U+25CC', latin: 'U+0000-00FF,U+2000-206F,U+00D7' };
const css = F.flatMap(([n, d, w]) => Object.keys(U).map(s => `@font-face{font-family:${n};font-weight:${w};font-display:swap;unicode-range:${U[s]};src:url(data:font/woff2;base64,${fs.readFileSync(path.join(M, '@fontsource', d, 'files', `${d}-${s}-${w}-normal.woff2`)).toString('base64')}) format('woff2')}`)).join('\n');
fs.writeFileSync(path.join(__dirname, 'screen.html'), fs.readFileSync(path.join(__dirname, 'screen.src.html'), 'utf8').replace('/*FONTS*/', () => css).replace('/*STORY*/', () => fs.readFileSync(path.join(__dirname, '../story/story.js'), 'utf8')));
