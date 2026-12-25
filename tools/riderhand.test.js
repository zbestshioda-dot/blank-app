'use strict';
// 🥡 an admin (any career) can take rider orders, so the page must offer the hand-over by job('rider'), never by me.career; tapping the customer hands it over
const assert = require('assert'), src = require('./client_src.js').src();
assert(!/career === 'rider' \?? ?(for )?\(\(?(const j of )?me\.jobs/.test(src), "orders in hand are asked with job('rider')");
const line = src.match(/const custJob = .*/)[0], f = (me, any) => new Function('me', 'job', line + '; return custJob;')(me, () => any);
const me = { career: 'chef', jobs: [{ id: 7, mine: true, npc: 1, state: 'picked' }, { id: 8, mine: false, npc: 1 }] };
assert.strictEqual(f(me, true)({ id: -2007 }).id, 7); assert.strictEqual(f(me, true)({ id: -2008 }), null); assert(!f(me, false)({ id: -2007 }));
assert(/custJob\(o\); if \(j\?\.state === 'picked'\) return send\(\{ t: 'order_deliver'/.test(src));
console.log('ok   rider hands the food over');
