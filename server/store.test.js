'use strict';
// node server/store.test.js — the players file: round trip, no file = new town, a broken file must stop the boot (never an empty town)
const assert = require('node:assert/strict'), fs = require('fs'), os = require('os'), path = require('path');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lt-store-')); process.env.DATA_DIR = dir; delete process.env.DATABASE_URL; delete process.env.STORAGE;
const S = require('./store'), FILE = path.join(dir, 'players.json');
const T = async (name, fn) => { try { await fn(); console.log('ok  ', name); } catch (e) { console.log('FAIL', name, '\n', e.message); process.exitCode = 1; } };
(async () => {
  await T('no file yet: a new, empty town', async () => assert.deepEqual(await S.loadAll(), []));
  await T('save then load gives the same players', async () => {
    const all = [{ login: 'a', name: 'A', money: 5 }, { login: 'b', name: 'B', money: 7 }];
    await S.save(all, all, true); assert.deepEqual(await S.loadAll(), all);
    all[0].money = 9; await S.save([all[0]], all); assert.equal((await S.loadAll())[0].money, 9);
  });
  await T('a record that cannot be written keeps its last copy, the others are saved', async () => {
    const x = { login: 'a', name: 'A', money: 9 }, y = { login: 'b', name: 'B', money: 7 }; await S.save([x, y], [x, y], true); x.me = x; x.money = 4; y.money = 8; const ce = console.error; let said = 0; console.error = () => said++;
    await S.save([x, y], [x, y], true); console.error = ce; const r = await S.loadAll(); assert.equal(r.find(p => p.login === 'a').money, 9); assert.equal(r.find(p => p.login === 'b').money, 8); assert.ok(said);
  });
  await T('a broken file throws (the server must not open an empty town and save it over everyone)', async () => {
    fs.writeFileSync(FILE, '[{"login":"a"'); await assert.rejects(S.loadAll());
  });
  fs.rmSync(dir, { recursive: true, force: true });
})();
