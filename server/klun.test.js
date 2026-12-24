'use strict';
const assert = require('assert'), K = require('./klun.js'), D = require('./data.js');
const T = (n, f) => { f(); console.log('ok  ', n); };
T('he runs away from you, not past you', () => { const S = [[10, 50], [70, 50], [50, 90], [52, 50]]; assert.deepStrictEqual(K.flee(S, [50, 50], [48, 50], () => 0), [70, 50]); });
T('cornered: the farthest spot; no spots: nowhere', () => { assert.deepStrictEqual(K.flee([[49, 50], [40, 50]], [50, 50], [51, 50]), [40, 50]); assert.strictEqual(K.flee([], [1, 1], [2, 2]), null); });
T('stays a while in the bar, then goes; outside he strolls or goes there', () => { assert.equal(K.next(1, 2), 'stay'); assert.equal(K.next(1, 0), 'out'); assert.equal(K.next(0, 0, () => .1), 'bar'); assert.equal(K.next(0, 0, () => .9), 'walk'); });
T('the bar is there, its door too, and he is quicker running than walking', () => { const d = D.STATIONS.find(s => s.id === 'door_bar'), r = D.ROOMS.find(q => q.id === d.to); assert.ok(r && !D.blocked(r.spawn.x, r.spawn.y) && !D.blocked(r.outside.x, r.outside.y)); assert.ok(K.RUN > 3 && K.WALK < 2); });
T('the owner says one thing only, the page has the same words', () => assert.ok(require('fs').readFileSync(__dirname + '/../public/jobstaff.js', 'utf8').includes(K.OWNER)));
