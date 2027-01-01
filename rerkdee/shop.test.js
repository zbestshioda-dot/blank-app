'use strict';
// node shop.test.js: only Shopee links, nothing unnamed is shown, no promises, the planets of the chart first
const a = require('assert'), { SHOP, shopFor } = require('./shop'), { TOPIC, DAO } = require('./data');
for (const x of SHOP) { a.match(x.url, /^https:\/\/s\.shopee\.co\.th\/\w+$/); a.ok(TOPIC[x.topic]); a.ok(x.p === null || DAO[x.p]); a.ok(!/รวย|แน่นอน|รักษา|ดวงตก|!/.test(x.name + x.text), x.name); }
a.equal(new Set(SHOP.map(x => x.url)).size, SHOP.length);
const i = (name, p, topic = 1) => ({ name, p, topic }), l = [i('ก', null), i('', 5), i('ข', 3), i('ค', 5), i('ง', 5, 2), i('จ', 4)];
a.deepEqual(shopFor(1, [5, 4], l).map(x => x.name), ['ค', 'จ', 'ก']); a.deepEqual(shopFor(0, [5], l), []);
console.log('ok');
