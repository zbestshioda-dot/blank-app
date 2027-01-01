'use strict';
// Two disposable accounts on an isolated server. No browser or external services.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { setTimeout: sleep } = require('node:timers/promises');
const WS = require('ws');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'town-friends-'));
const port = 3994, sockets = [];
// Start at the previous Thai noon so the day boundary never splits a scenario.
const start = Date.now(), noon = Math.floor((start - 5 * 3600000) / 86400000) * 86400000 + 5 * 3600000;
let shift = noon - start;
let srv;
async function boot() {
  srv = spawn(process.execPath, ['server/index.js'], {
    cwd: path.resolve(__dirname, '..'), stdio: ['ignore', 'pipe', 'inherit'],
    env: { PATH: process.env.PATH, DATA_DIR: dir, PORT: port, WATCHDOG: '0', TEST_CLOCK_SHIFT: String(shift) }
  });
  let ready = false;
  srv.stdout.on('data', chunk => { if (chunk.toString().includes('running on')) ready = true; });
  await until('startup', () => ready, 20000);
}
async function until(label, check, ms = 5000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (check()) return;
    await sleep(40);
  }
  assert.fail('Timed out waiting for ' + label);
}
async function join(name, source = 'unknown') {
  const ws = new WS('ws://localhost:' + port + '/ws', { origin: 'http://localhost:' + port });
  sockets.push(ws);
  const client = { me: {}, messages: [], send: m => ws.send(JSON.stringify(m)), close: () => ws.close() };
  const login = create => client.send({ t: 'login', name, source, cname: name, pin: '1234', create, gender: 'm', shirt: 0 });
  ws.on('message', raw => {
    const m = JSON.parse(raw);
    if (m.t === 'newchar') login(1);
    if (m.t === 'folks') client.folks = m.list;
    if (m.t === 'roster') client.who = m.players;
    if (m.t === 'info') client.info = m;
    if (m.t === 'egg' && m.id === 'zero_cash') client.bonus = m.cash;
    if (m.t === 'stalls') {
      client.stall = m.mine;
      client.sales = m.sales;
      client.list = m.list;
    }
    if (m.t === 'wedinfo') client.book = m.spouse?.book;
    if (m.t === 'wd' && m.houses) client.houses = m.houses;
    if (m.t === 'me') Object.assign(client.me, m);
    if (['toast', 'call', 'ring', 'call_fee', 'call_msg', 'coop'].includes(m.t)) client.messages.push(m);
  });
  await once(ws, 'open');
  login(0);
  await until('login', () => client.me.phone);
  return client;
}
async function test() {
  await boot();
  const a = await join('sunbird'), b = await join('moonbird', 'tiktok_paid');
  b.send({ t: 'lifeGoal', id: 'fish' });
  await until('goal selected', () => b.me.lifeGoal === 'fish');
  a.send({ t: 'folks' });
  await until('resident schedules', () => a.folks);
  const elder = a.folks.find(n => n.id === 'choei');
  const club = require('./data').STATIONS.find(s => s.id === 'fishclub');
  assert.equal(elder.area, 'town');
  assert(Math.hypot(elder.x - club.x, elder.y - club.y) < 4);
  assert(elder.plan.time && elder.plan.activity);
  console.log('ok   resident schedule and lakeside location received over WebSocket');
  b.send({ t: 'bio', v: '  ชอบตกปลา <b>\n ทักมาได้  ' + 'ก'.repeat(200) });
  await until('a few words about yourself', () => b.me.bio);
  assert(b.me.bio.startsWith('ชอบตกปลา b ทักมาได้ กก') && b.me.bio.length === 100);
  await until('somebody else in town', () => a.who?.find(p => p.name === 'moonbird'));
  a.send({ t: 'info', id: a.who.find(p => p.name === 'moonbird').id });
  await until('read on the player page', () => a.info?.bio === b.me.bio);
  console.log('ok   a few words about yourself: cleaned, kept short, read by others');
  const friend = () => a.me.friends?.find(f => f.p === b.me.phone);
  a.send({ t: 'contact_add', phone: b.me.phone });
  await until('online contact', () => friend()?.on);
  for (const on of [true, false]) {
    b.send({ t: 'afk', on });
    await until('friend AFK=' + on, () => friend()?.afk === on, 3000);
  }
  for (const p of [a, b]) p.send({ t: 'coop' });
  const goal = p => p.messages.find(m => m.t === 'coop');
  await until('shared goal', () => goal(a) && goal(b));
  assert.equal(goal(a).name, goal(b).name);
  assert.equal(goal(a).n, goal(b).n);
  a.send({ t: 'call', phone: b.me.phone });
  const ring = () => b.messages.find(m => m.t === 'ring');
  await until('ring', ring);
  b.send({ t: 'req_ans', id: ring().id, ok: true });
  const both = open => [a, b].every(p => p.messages.some(m => m.t === 'call' && m.open === open));
  await until('call connected', () => both(true));
  await until('caller charged', () => a.messages.some(m => m.t === 'call_fee'));
  assert(!b.messages.some(m => m.t === 'call_fee'));
  b.send({ t: 'call_msg', text: 'hello' });
  await until('peer message', () => a.messages.some(m => m.t === 'call_msg' && !m.me && m.text === 'hello'));
  b.send({ t: 'call_end' });
  await until('hang up', () => both(false));
  await until('public home', () => friend()?.home === 1);
  a.send({ t: 'visit', p: b.me.phone });
  const toast = (player, phrase) => player.messages.some(m => m.t === 'toast' && m.msg.includes(phrase));
  await until('visit', () => toast(b, 'มาเยี่ยมบ้าน'));
  a.send({ t: 'homeact', op: 'dine' });
  await until('dine', () => toast(a, 'อิ่มอร่อย'));
  await until('meal status', () => a.me.dinedAt === b.me.house && b.me.house >= 0);
  await sleep(3100);
  a.send({ t: 'homeact', op: 'dine' });
  await until('daily meal limit', () => toast(a, 'ไปแล้ว พรุ่งนี้'));
  await sleep(3100);
  a.send({ t: 'homeact', op: 'water' });
  await until('empty garden', () => toast(a, 'ไม่มีผักที่ต้องรดน้ำ'));
  b.close();
  await until('offline contact', () => friend()?.on === false, 3000);
  assert.equal(friend().home, 0);
  console.log('ok   two players: presence, shared goal, call, fee, chat, visit, meal limit and disconnect');
}
async function stop() {
  for (const ws of sockets) ws.terminate();
  if (srv.exitCode === null && !srv.signalCode) {
    const exited = once(srv, 'exit');
    srv.kill('SIGINT');
    const timer = setTimeout(() => srv.kill('SIGKILL'), 8000);
    await exited;
    clearTimeout(timer);
  }
}

async function familyTest() {
  await stop();
  const file = path.join(dir, 'players.json');
  const saved = JSON.parse(fs.readFileSync(file, 'utf8'));
  const player = name => Object.values(saved).find(o => o?.login === name);
  const seller = player('sunbird'), buyer = player('moonbird');
  Object.assign(seller, require('./data').SPAWN, { money: 500, hdL: [] });
  seller.inv.water = 3;
  Object.assign(buyer, { money: 10, bank: 100 });
  const since = Date.now() + shift;
  assert.equal(buyer.lifeGoal, 'fish');
  assert.equal(buyer.nb.source, 'tiktok_paid');
  assert.equal(buyer.nb.trackFish, 2);
  const day = Math.floor((since + 7 * 3600000) / 86400000);
  buyer.passport = {days: 7, last: day, pairs: 2, pairDay: day};
  buyer.homeBook = { visits: [{day: '2026-01-01', label: 'cozy', count: 2}] };
  buyer.nb.ev.fishSale = since;
  buyer._eveningCatch = {time: since};
  // Leave one wet crop in each garden to check that they are not paid twice.
  const readyAt = since + 480000;
  function plant(host, dry) {
    host.ycrops = {};
    for (let i = 0; i <= dry; i++) {
      const id = i ? 'gsoil#' + (i + 1) : 'gsoil';
      host.furniture.push(id);
      host.fpos[id] = [9, 9.5 + i % 6, 12 + Math.floor(i / 6)];
      host.ycrops[id] = ['rice', readyAt, i === dry ? 1 : 0];
    }
  }
  plant(seller, 11);
  plant(buyer, 2);
  buyer.hwD = new Date(since + 7 * 3600000).toISOString().slice(0, 10);
  buyer.hwN = 9;
  require('./marry').marry(player('sunbird'), player('moonbird'), 'gold', since);
  fs.writeFileSync(file, JSON.stringify(saved));
  await boot();
  const a = await join('sunbird'), b = await join('moonbird');
  assert.equal(b.me.lifeGoal, 'fish');
  assert.equal(b.me.passport.days, 7);
  assert.equal(b.me.passport.paired, true);
  assert.equal(a.me.passport.days, 0);
  a.send({ t: 'stall', op: 'open', sign: 'Fresh water' });
  await until('stall opened', () => a.stall);
  a.send({ t: 'stall', op: 'add', item: 'water', price: 50, qty: 3 });
  await until('listing', () => a.stall.items.length === 1);
  const before = b.me.inv.water || 0, cash = a.me.money;
  b.send({ t: 'stall', op: 'buy', owner: a.stall.l, id: a.stall.items[0].id, qty: 1 });
  await until('sale', () => b.me.inv.water === before + 1 && a.me.money === cash + 48);
  assert.equal(b.bonus, 100);   // First zero balance triggers the existing town gift.
  assert.equal(b.me.money, b.bonus);
  assert.equal(b.me.bank, 60);
  console.log('ok   stall sale with mixed funds and rounded seller proceeds');
  await until('private receipt', () => a.sales && b.list);
  assert.deepEqual(a.sales, { units: 1, gross: 50, net: 48, recent: [{ item: 'water', qty: 1, gross: 50, net: 48 }] });
  assert.equal(b.sales, null);
  assert(!JSON.stringify(b.list).includes('recent'));
  const order = { t: 'stall', op: 'buy', owner: a.stall.l, id: a.stall.items[0].id, item: 'water', price: 50, qty: 2 };
  for (const invalid of [{ qty: 3 }, { qty: 0 }, { qty: 1.5 }, { qty: 51 }, { price: 49 }, { item: 'bread' }]) {
    await sleep(500);
    const oldList = b.list;
    b.send({ ...order, ...invalid });
    await until('rejected order refresh', () => b.list !== oldList);
    assert.equal(b.list.find(row => row.l === order.owner).items[0].qty, 2);
    assert.equal(b.me.inv.water, before + 1);
    assert.equal(b.me.bank, 60);
    assert.equal(b.me.money, b.bonus);
    assert.equal(a.sales.units, 1);
  }
  console.log('ok   stale stock, invalid quantities and changed quotes rejected without partial sales');
  await sleep(500);
  b.send(order);
  await until('batch receipt', () => a.sales.units === 3);
  assert.equal(a.sales.gross, 150);
  assert.equal(a.sales.net, 145);
  assert.equal(a.sales.recent[0].net, 97);
  await until('exact purchase', () => b.me.inv.water === before + 3);
  assert.equal(b.me.bank, 60);
  assert.equal(b.me.money, 0);
  await sleep(500);
  const sold = b.list;
  b.send(order);
  await until('sold-out refresh', () => b.list !== sold);
  assert.equal(b.me.inv.water, before + 3);
  assert.equal(a.sales.units, 3);
  a.send({ t: 'stall', op: 'close' });
  await until('closed stall', () => !a.stall && !a.sales);
  a.send({ t: 'stall', op: 'open', sign: 'Another day' });
  await until('fresh stall', () => a.stall && !a.sales);
  console.log('ok   seller-only totals, transaction rounding and reset');
  const msg = { t: 'familyPage', since, chapter: 0, pick: 0 };
  a.send(msg);
  await until('first vote', () => a.book?.waiting);
  b.send({ ...msg, pick: 1 });
  await until('shared outcome', () => a.book?.chapter === 1 && b.book?.chapter === 1);
  assert.deepEqual(a.book.results, [1]);
  assert.deepEqual(b.book, a.book);
  assert.deepEqual(a.book.meals, [false, false]);
  await until('both home plots', () => a.me.house >= 0 && b.me.house >= 0);
  for (const [guest, host] of [[a, b], [b, a]]) {
    guest.send({ t: 'sphome' });
    await until('partner visits', () => host.messages.some(m => m.t === 'toast' && m.msg.includes('มาเยี่ยมบ้าน')));
    guest.send({ t: 'homeact', op: 'dine' });
    await until('meal synced', () => guest.book.meals[0] && host.book.meals[1]);
    if (guest === a) assert.deepEqual(b.book.meals, [false, true]);
  }
  assert.deepEqual(a.book.meals, [true, true]);
  assert.deepEqual(b.book.meals, [true, true]);
  console.log('ok   both spouses hosted and saw the same daily goal');
  await sleep(3100);
  const cropState = (viewer, host) => viewer.houses?.[host.me.house]?.[10];
  const rewards = [[a, b, 2, 30, 9], [b, a, 11, 150, 0]];
  for (const [visitor, host, dry, amount, left] of rewards) {
    await until('garden snapshot', () => cropState(visitor, host)?.gsoil);
    const balance = visitor.me.money;
    assert.equal(Object.values(cropState(visitor, host)).filter(c => c[2] === 0).length, dry);
    visitor.send({ t: 'homeact', op: 'water' });
    await until('watering reward', () => visitor.me.money === balance + amount);
    assert.equal(visitor.me.waterLeft, left);
    await until('host notified', () => host.messages.some(m => m.t === 'toast' && m.msg.includes('ช่วยรดน้ำผักในสวนของคุณ')));
    for (const viewer of [visitor, host]) {
      await until('watering visible', () => cropState(viewer, host)?.gsoil?.[2] === 1);
      const crops = cropState(viewer, host);
      assert.equal(crops['gsoil#' + (dry + 1)][1], readyAt);
      assert(crops.gsoil[1] < readyAt && crops.gsoil[1] > since);
    }
  }
  await sleep(3100);
  for (const [visitor, , , , left] of rewards) {
    const balance = visitor.me.money, start = visitor.messages.length;
    visitor.send({ t: 'homeact', op: 'water' });
    await until('duplicate water refused', () => visitor.messages.slice(start).some(m =>
      m.t === 'toast' && m.msg.includes(left ? 'ไม่มีผักที่ต้องรดน้ำ' : 'ครบ 10 ครั้ง')));
    assert.equal(visitor.me.money, balance);
    assert.equal(visitor.me.waterLeft, left);
  }
  console.log('ok   watered plots, growth, owner notification, reward cap, duplicate refusal and daily limit');
  await stop();
  const persisted = Object.values(JSON.parse(fs.readFileSync(file, 'utf8')));
  const restored = persisted.find(row => row?.login === 'moonbird');
  assert.equal(restored.nb.source, 'tiktok_paid');
  assert.equal(restored.nb.ev.fishSale, since);
  assert.equal(restored.lifeGoal, 'fish');
  assert.deepEqual(restored.homeBook.visits, buyer.homeBook.visits);
  assert.equal(restored._eveningCatch, undefined);
  for (const login of ['sunbird', 'moonbird']) {
    const record = persisted.find(row => row?.login === login);
    assert(Object.values(record.ycrops).every(c => c[2] === 1));
    assert.equal(record.hwN, login === 'sunbird' ? 1 : 10);
  }
  await boot();
  const reader = await join('moonbird');
  reader.send({ t: 'wedinfo' });
  await until('saved chapter', () => reader.book?.chapter === 1);
  assert.deepEqual(reader.book.results, [1]);
  assert.deepEqual(reader.book.meals, [true, true]);
  console.log('ok   family chapter synced over WebSocket and retained after restart');
  await stop();
  shift += 86400000;
  await boot();
  const tomorrow = await join('moonbird');
  assert.equal(tomorrow.me.waterLeft, 10);
  assert.equal(tomorrow.me.passport.today, false);
  assert.equal(tomorrow.me.passport.paired, false);
  assert.equal(tomorrow.me.passport.pairs, 2);
  assert.equal(tomorrow.me.passport.days, 7);
  console.log('ok   signup source, first sale, life goal, home book and passport survive restarts and day change');
  tomorrow.send({ t: 'wedinfo' });
  await until('next day', () => tomorrow.book);
  assert.deepEqual(tomorrow.book.meals, [false, false]);
  assert.deepEqual(tomorrow.book.results, [1]);
  console.log('ok   daily watering and meals reset without losing family choices');
}
test().then(familyTest).catch(e => { console.error(e.message); process.exitCode = 1; }).finally(async () => {
  await stop();
  fs.rmSync(dir, { recursive: true, force: true });
});
