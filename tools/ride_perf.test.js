'use strict';
const assert = require('node:assert/strict');
const read = name => require('node:fs').readFileSync(require.resolve('../public/' + name + '.js'), 'utf8');

function crowd() {
  const src = read('drawing');
  const loop = src.slice(src.indexOf('PAX.clear();'), src.indexOf('  { const q = lostDog();'));
  const P = new Map(), PETST = new Map();
  for (let id = 0; id < 100; id++) P.set(id, { id, rx: id, ry: 0, pt: id === 90 });
  P.get(2).ps = 1;
  P.get(1).veh = 'car';
  PETST.set(90, { id: 90, x: 1, y: 0 });
  const result = new Function('P', 'PETST', `
    let checks = 0;
    const PAX = new Map(), ents = [], TRYON = false, G = {}, vis = x => x < 5;
    const inMyDim = p => { checks++; return p.id !== 4; };
    const roomOf = () => false, petOnBike = () => false;
    ${loop}
    return [ents.map(e => e[2].id), PAX.get(1)[0].id, checks];
  `)(P, PETST);
  console.log('100 players, dimension checks:', result[2]);
  assert.deepEqual(result.slice(0, 2), [[0, 1, 3, 90], 2]);
  return result[2];
}

async function ride() {
  const src = require('./client_src').src();
  const timers = [], images = [];
  class Image {
    constructor() { images.push(this); }
    set src(value) { this.url = value; if (!value) this.onerror?.(); }
    get src() { return this.url; }
  }
  const load = new Function('Image', 'setInterval', `
    const HALF_ATLAS = true, SNOW = false, AV = 1, seaSrc = () => '';
    const IOS = false;
    ${src.slice(src.indexOf('const BLDI'), src.indexOf('function aDraw('))}
    return bldImg;
  `)(Image, fn => timers.push(fn));
  load('old');
  await images[0].onload();
  for (let i = 0; i < 31; i++) timers[0]();
  timers[1]();
  for (let i = 0; i < 12; i++) load('road' + i);
  const active = () => images.filter(im => im.src).length;
  console.log('Concurrent requests after eviction:', active());
  assert.equal(active(), 4);
  timers[0](); timers[0]();
  load('road11');
  images[1].onerror();
  assert.ok(images[12].src);
  assert.equal(active(), 5); // one failed plus four active
  load('road4');
  images[2].onerror();
  assert.equal(images.length, 14);
  assert.match(images.at(-1).src, /road4\.webp/);
}
const checks = crowd();
ride().catch(err => { console.error(err); process.exitCode = 1; });
assert.equal(checks, 6);
