'use strict';
const assert = require('node:assert/strict');
const read = file => require('node:fs').readFileSync(require.resolve('../public/' + file + '.js'), 'utf8');
const net = read('network'), loop = read('mainloop');
const packet = net.slice(net.indexOf("case 'ps':"), net.indexOf("case 'whl':"));
const update = loop.slice(loop.indexOf('\n  }\n', loop.indexOf('sendT += dt;')) + 5, loop.indexOf('  stepPets(dt)'));
const receive = new Function('P', 'myId', 'm', 'switch(m.t) {' + packet + '}');
const frame = new Function('P', 'myId', 'dt', 'let liveT = 0, t = 1;\n' + update);

function scenario(fps, speed) {
  const p = { id: 2, x: 0, y: 0, rx: 0, ry: 0 };
  const self = { ...p, id: 1 };
  const players = new Map([[1, self], [2, p]]);
  const send = (x, y = 0) => receive(players, 1, { t: 'ps', p: [[1, 9, 9, 'l'], [2, x, y, 'r']] });
  const step = () => frame(players, 1, 1 / fps);
  const distances = [];
  for (let tick = 1; tick <= 20; tick++) {
    send(tick * speed / 10);
    for (let i = 0; i < fps / 10; i++) {
      const before = p.rx;
      step();
      assert.ok(p.rx >= before && p.rx <= p.x);
      if (tick > 10) distances.push(p.rx - before);
    }
  }
  const spread = (Math.max(...distances) - Math.min(...distances)) / (speed / fps);
  console.log(fps, 'fps, tiles/s', speed, 'step spread %', (spread * 100).toFixed(2));
  for (let i = 0; i < fps; i++) step(); // no packets for a second
  assert.ok(Math.abs(p.x - p.rx) < .001);
  send(p.x + 2, 1);
  step();
  assert.ok(p.rx < p.x && p.ry > 0 && p.ry < 1);
  const remaining = p.moveLeft;
  send(p.x, p.y);
  assert.equal(p.moveLeft, remaining);
  for (const ms of [83, 117, 150, 67, 100, 200]) {
    send(p.x - speed * ms / 1000, 1);
    for (let i = 0; i < Math.round(ms * fps / 1000); i++) {
      const before = p.rx;
      step();
      assert.ok(p.rx >= Math.min(before, p.x) && p.rx <= Math.max(before, p.x));
    }
  }
  assert.equal(p.rx, p.x);
  send(80, 50);
  step();
  assert.deepEqual([p.rx, p.ry, self.x, self.rx], [80, 50, 0, 0]);
  return spread;
}
const samples = [30, 60].flatMap(fps => [3, 10].map(speed => scenario(fps, speed)));
assert.ok(Math.max(...samples) < .01);
