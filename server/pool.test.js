'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), POOL = require('./pool'), D = require('./data');
const P = D.POOL;
for (let i = 0; i < 10; i++) { const q = POOL.seat(P, i); assert.ok(POOL.inWater(P, q.x, q.y), 'swimmer ' + i + ' starts in the water'); }
assert.ok(!POOL.inWater(P, P.x0 + .5, P.y0 + 3) && !POOL.inWater(P, P.x0 + 5, P.y0 + .6), 'not on the tiled rim');
const deck = D.STATIONS.find(s => s.id === 'ride_pool'); assert.ok(!POOL.near(P, deck.x, deck.y) && !D.blocked(deck.x, deck.y), 'out of the pool you stand on the deck');
assert.ok(POOL.deep(P, P.x0 + 3, P.y0 + 3) > POOL.deep(P, P.x0 + .2, P.y0 + 3), 'deeper towards the middle');
// the page must draw the same lines, or swimmers are pulled back
const src = fs.readFileSync(path.join(__dirname, '../public/amusement.js'), 'utf8'), fn = n => new Function('G', 'return ' + new RegExp(`const ${n} = (.*?};)`).exec(src)[1])({ pool: P });
const inW = fn('inPoolW'), nearW = fn('nearPoolW'), deepW = fn('poolDeep');
for (let x = P.x0 - 1; x < P.x1 + 1; x += .13) for (let y = P.y0 - 1; y < P.y1 + 1; y += .13) {
  assert.strictEqual(inW(x, y), POOL.inWater(P, x, y)); assert.strictEqual(nearW(x, y), POOL.near(P, x, y)); assert.strictEqual(deepW(x, y), POOL.deep(P, x, y));
}
console.log('ok   pool: ten swimmers start in the water, the rim is dry, page and server agree');
