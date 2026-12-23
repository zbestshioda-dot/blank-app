const assert = require('assert'); const C = require('./contacts');
const P = (phone, name, x = {}) => ({ phone, name, gender: 'f', look: { hs: 'bob' }, outfit: 'maid', ...x });
const me = P('100001', 'ฉัน'), mali = P('100002', 'มะลิ', { ws: 1, x: 1 }), ton = P('100003', 'ต้น', { lastOff: 77 }), boss = P('100004', 'แอดมิน', { ws: 1, lastOff: 55 }), all = [me, mali, ton, boss], find = p => all.find(o => o.phone === p);
// saving a number
assert(C.add(me, '999999', find('999999')).err); assert(C.add(me, '100001', me).err); assert(!me.contacts, 'a refused number leaves the list alone');
assert.deepStrictEqual(C.add(me, '100002', mali).ok, ['บันทึกเบอร์ มะลิ แล้ว', '📇']); assert(C.add(me, '100002', mali).err, 'never twice');
C.put(me, ton); C.put(me, ton); C.put(me, boss); assert.deepStrictEqual(me.contacts.map(c => c.p), ['100002', '100003', '100004']);
// star, delete
assert(C.pin(me, '100003') && me.contacts[1].fav); assert(C.pin(me, '100003') && !me.contacts[1].fav); assert(!C.pin(me, '1')); C.pin(me, '100003');
assert(!C.del(me, '1') && me.contacts.length === 3, 'an unknown number deletes nobody');
// the list: a hidden admin never shows as on nor when they left; a renamed friend shows the new name; a number whose owner is gone stays
const R = { find, secret: o => o === boss, away: o => !!o.blk, blocked: o => !!o.blk, home: () => true, doing: () => 'ตัวเมือง', wears: o => o.outfit };
mali.name = 'มะลิใหม่'; me.contacts.push({ p: '100009', n: 'คนเก่า' });
const v = C.view(me, R); assert.deepStrictEqual(v.map(f => [f.n, f.on, f.fav, f.lastOff, f.where, f.home]), [['มะลิใหม่', true, 0, 0, 'ตัวเมือง', 1], ['ต้น', false, 1, 77, '', 0], ['แอดมิน', false, 0, 0, '', 0], ['คนเก่า', false, 0, 0, '', 0]]);
mali.blk = 1; assert.deepStrictEqual([C.view(me, R)[0].on, C.view(me, R)[0].where], [false, '']); assert.deepStrictEqual(C.faces(me, R).map(f => f.p), ['100003', '100004'], 'who blocked me shows no face'); mali.blk = 0;
// faces: who is banned or gone has none, nothing private goes along
ton.ban = 1; assert.deepStrictEqual(C.faces(me, R), [{ p: '100002', g: 'f', lk: { hs: 'bob' }, of: 'maid' }, { p: '100004', g: 'f', lk: { hs: 'bob' }, of: 'maid' }]);
// a full list says so and stays as it is
const f = { ...P('1', 'เต็ม'), contacts: Array.from({ length: C.MAX }, (_, i) => ({ p: 'x' + i, n: 'n' })) }; assert(C.add(f, '100002', mali).err && C.full(f, '100002') && !C.full(f, 'x3')); C.put(f, mali); assert.strictEqual(f.contacts.length, C.MAX);
assert.deepStrictEqual([C.view({}, R), C.faces({}, R), C.del({}, '1')], [[], [], false], 'an account without contacts');
assert.deepStrictEqual([C.face({ gender: 'f', look: { hs: 'bob' }, login: 'secret', phone: '9' }, () => 'maid'), C.face(null, () => ''), C.face({ ban: 1 }, () => '')], [{ g: 'f', lk: { hs: 'bob' }, of: 'maid' }, null, null], 'a face carries no login and no number');
console.log('ok contacts');
