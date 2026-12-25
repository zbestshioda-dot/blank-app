'use strict';
// node tools/ownshut.test.js — 😴 a character with a face of its own (flag M in tools/build_newchar.py) must close its eyes when it sleeps. How: docs/design/new_picture.md, step 7
const assert = require('assert'), fs = require('fs'), R = f => fs.readFileSync(__dirname + '/' + f, 'utf8');
const NO_EYES = ['admin', 'bear', 'alien', 'alien2', 'knight', 'reaper', 'smilemask', 'ajdang'];   // masks, helmets, dark glasses: nothing to shut
const flag = R('build_newchar.py').match(/^FLAG = dict\(([\s\S]*?)\)/m)[1], ids = [...flag.matchAll(/(\w+)='M'/g)].map(m => m[1]), p = R('../public/pchar.js'), own = p.match(/^const OWN_SHUT = \{.*$/m)[0], fem = p.match(/replace\(\/\^f\(\?=([\w|]+)\)/)[1].split('|');
assert.ok(ids.length >= 10);
for (const id of ids) if (!NO_EYES.includes(id)) { for (const v of ['down0', 'left0']) assert.ok(own.includes(`'${id}:${v}'`), `${id} sleeps with open eyes: add '${id}:${v}' to OWN_SHUT in public/pchar.js (docs/design/new_picture.md, step 7)`); assert.ok(fem.includes(id), `${id}: add it to ownShut in public/pchar.js too, or women wearing it keep their eyes open`); }
console.log('ownshut ok');
