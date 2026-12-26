// The fight on map 1: hero, monsters, pet, loot, camera. Numbers in data.js, rules in rules.js, pictures in art.js.
const Game = (() => {
  const $ = i => document.getElementById(i), H = D.HERO, M = D.MAP, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const cv = $('c'), g = cv.getContext('2d'); let W = 844, scale = 1;
  let p, pet, foes, loot, fx, cam, box, chest, pots, at, now, slow, stop, shake, state, tally, best = 0;
  const say = (x, y, t, o = {}) => fx.push({ k: 'say', x, y, t, age: 0, ms: 700, ...o });
  const act = (o, a, keep) => { if (o.act !== a || !keep) { o.act = a; o.t = 0; } };

  // the bag stays in this browser until the game has a server
  const KEY = 'ltoField1', kept = () => { try { return JSON.parse(localStorage[KEY]) || {}; } catch { return {}; } }, keep = () => { try { localStorage[KEY] = JSON.stringify({ lv: p.lv, exp: p.exp, coins: p.coins, got: p.got, box: p.box, own: p.own, bar: p.bar, bag: p.bag, buff: p.buff, best: p.best, pin: p.pin, won: p.won, plots: p.plots, seed: p.seed, care: p.care, house: p.house, baby: p.baby, plus: p.plus, fails: p.fails, heart: p.heart, dry: p.dry, sword: p.sword, who: p.who, pet: pet.k }); } catch { } };
  const atk = () => Rules.attack(D.SWORDS[p.sword].atk, p.lv, p.plus[D.SWORDS[p.sword].name]) * (ate('ข้าวผัดไข่') ? D.FOOD.atk : 1);
  function begin() {
    const K = kept(); p = { who: p?.who || K.who, x: 200, z: 312, dir: 1, act: 'stand', t: 0, lv: K.lv || 1, exp: K.exp || 0, sta: H.sta, cd: {}, got: K.got || {}, box: K.box || {}, own: K.own || Object.keys(D.THINGS).filter(k => Rules.thing(k).kind === 'weapon').slice(0, (K.sword || 0) + 1), bar: K.bar || ['ดาบไม้', PILL], bag: K.bag || 0, buff: K.buff || {}, best: K.best || {}, pin: K.pin || 'ดาบทุ่งนา', won: K.won || 0, plots: K.plots, seed: K.seed, care: K.care, house: K.house || {}, baby: K.baby, plus: K.plus || {}, fails: K.fails || {}, heart: K.heart, dry: K.dry || 0, coins: K.coins || 0, sword: K.sword || 0, hold: null, want: null, double: 0 };
    for (const k of [...p.own, ...Object.keys(p.got)]) if (!p.bar.includes(k) && Rules.usable(k)) shelve(k);
    if (p.own.includes(p.pin)) p.pin = Object.keys(D.MAKE).find(k => !p.own.includes(k)) || p.pin;
    p.got[PILL] = Math.max(p.got[PILL] || 0, D.PILL.n); p.hp = life(); p.had = { coins: p.coins };
    pet = { k: pet?.k || K.pet, bark: 0, x: 130, z: 322, dir: 1, act: 'stand', t: 0, idle: 0, cd: 0, bag: null };
    foes = []; loot = []; pots = M.breaks.map(([k, x, z]) => ({ ...D.BREAK[k], x, z, open: 0, t: 0 })); fx = []; cam = 0; box = null; chest = null; at = 0; now = 0; slow = 0; stop = 0; shake = 0; state = 'play'; tally = { kills: 0, perfect: 0, hurt: 0, got: {} };
    $('end').hidden = true; document.body.classList.remove('yard'); Yard.leave(); say(330, 200, M.name, { big: 1, ms: 1800 }); hud(1);
  }
  // life with what you wear and what you ate
  const PILL = 'ยาลูกกลอน', ate = k => Object.values(p.buff).some(b => b && Rules.base(b.k) === k);
  const life = () => Math.round((Rules.life(p.lv) + p.own.reduce((n, k) => n + (Rules.thing(k).hp || 0), ate('พักผ่อน') ? D.REST.life : 0)) * (ate('กล้วยบวชชี') ? D.FOOD.hp : 1));
  // a new thing you can use looks for an empty place on the bar by itself
  const shelve = k => { if (p.bar.includes(k)) return; for (let i = 0; i < D.BAR[0] * D.BAR[1]; i++) if (!p.bar[i]) { p.bar[i] = k; return; } };
  const size = () => D.BAGS[p.bag].n;
  // into the bag; when it is full the pet carries the materials home to the chest
  function put(k, n = 1) {
    if (!Rules.fits(p.got, k, n, size())) { if (Rules.stow(p.got, p.box)) say(pet.x, pet.z - 56, 'คาบของกลับหีบให้แล้ว!', { ms: 1500, c: '#ffd23f' }); if (!Rules.fits(p.got, k, n, size())) { p.box[k] = (p.box[k] || 0) + n; return; } }
    p.got[k] = (p.got[k] || 0) + n; if (Rules.usable(k)) shelve(k);
  }
  // take a thing in the hand: a sword is worn at once, food and pills wait for the big button; the same place twice = used now
  function hold(k) {
    const t = Rules.thing(k); if (!t) return; if (t.kind === 'weapon') { p.sword = D.SWORDS.findIndex(w => w.name === k); p.hold = null; keep(); return; }
    if (!p.got[k]) { p.hold = null; return say(p.x, p.z - 104, 'หมดแล้ว', { ms: 700 }); }
    if (p.hold === k) { p.hold = null; if (now - p.held < 600) p.want = { k, at: now }; } else { p.hold = k; p.held = now; }
  }
  // eat or swallow: 1 = done. Also from the bag window and at home
  function use(k, quiet) {
    const t = Rules.thing(k), no = m => { p.hold = null; if (!quiet) say(p.x, p.z - 104, m, { ms: 800 }); return 0; }; if (!p.got[k]) return no('หมดแล้ว');
    if (t.kind === 'med') { if (p.cd.pill) return no('รอก่อน'); if (p.hp >= life()) return no('เลือดเต็มอยู่'); p.cd.pill = D.PILL.cd; const h = Math.round(life() * D.PILL.heal); p.hp = Math.min(life(), p.hp + h); say(p.x, p.z - 104, '+' + h, { c: '#3ea34a' }); }
    else { const was = life(); p.buff[t.slot] = { k, left: D.FOOD.mins[Rules.stars(k) - 1] * 60000 }; p.hp = Math.min(life(), p.hp + Math.max(0, life() - was)); say(p.x, p.z - 104, t.note, { c: '#3ea34a', ms: 1400 }); }
    Rules.pay(k, 1, p.got); if (p.hold === k) p.hold = null; Sound.play('heal'); fx.push({ k: 'leaf', x: p.x, y: p.z - 50, age: 0, ms: 700 }); keep(); return 1;
  }
  // home: no foes, full of life, the yard's own step and pictures (yard.js)
  function home() {
    foes = []; loot = []; pots = []; fx = []; box = chest = null; slow = stop = shake = 0; p.hp = life(); p.hold = p.want = null; p.cd = {}; act(p, 'stand'); p.x = Yard.M.length - 150; p.z = 300; p.dir = -1; Object.assign(pet, { x: p.x + 60, z: 306, bag: null, prey: null, cd: 0, idle: 0 }); act(pet, 'stand');
    cam = Yard.M.length; state = 'yard'; $('end').hidden = true; document.body.classList.add('yard'); Yard.enter(); say(p.x - 60, 150, 'กลับถึงบ้านแล้ว', { big: 1, ms: 1600, c: '#ffd23f' }); keep(); hud(1);
  }
  const petCd = () => P().cd * (Yard.happy(p) ? D.HAPPY : 1);
  const free = () => ['stand', 'blink', 'run', 'guard'].includes(p.act);
  const near = (o, r) => foes.filter(f => f.hp > 0).map(f => [f, Math.hypot(f.x - o.x, (f.z - o.z) * 1.6)]).filter(a => a[1] < r).sort((a, b) => a[1] - b[1])[0]?.[0];

  // ---- hero
  function strike(k) {
    const m = D.MOVES[k], f = near(p, 190); if (Math.abs(In.x) > .3) p.dir = Math.sign(In.x); else if (f) p.dir = Math.sign(f.x - p.x) || p.dir;
    if (f) p.z += clamp(f.z - p.z, -14, 14);            // lines you up: no aiming
    p.done = new Set; p.move = m; p.chain = 0; act(p, k); Sound.play('swing'); if (m.cd) p.cd[k] = m.cd * (ate('น้ำตะไคร้') ? D.FOOD.cd : 1);
  }
  function hero(dt) {
    p.t += dt; p.sta = Math.min(H.sta, p.sta + H.staBack * (ate('ข้าวเหนียวหมูปิ้ง') ? D.FOOD.sta : 1) * dt / 1000); for (const k in p.cd) p.cd[k] = Math.max(0, p.cd[k] - dt); p.safe = Math.max(0, (p.safe || 0) - dt);
    const m = D.MOVES[p.act];
    if (p.act === 'down') { if (p.t > 1500) finish(0); return; }
    if (p.act === 'win') { if (p.t > Art.time(p.who, 'win') + 300) finish(1); return; }
    if (p.act === 'roll') { const s = p.t < H.rollMs * .8 ? H.rollSpeed : 90; p.x += p.rx * s * dt / 1000; p.z += p.rz * s * .5 * dt / 1000; if (p.t >= H.rollMs) act(p, 'stand'); }
    else if (p.act === 'knock' || p.act === 'getup') { if (p.act === 'knock' && p.t < 380) p.x -= p.dir * 150 * dt / 1000; if (Art.done(p.who, p.act, p.t)) { act(p, p.act === 'knock' ? 'getup' : 'stand'); p.safe = 900; } }
    else if (['hurt', 'drink', 'eat'].includes(p.act)) { if (Art.done(p.who, p.act, p.t)) act(p, 'stand'); }
    else if (m) {
      if (p.t < m.on[1]) p.x += p.dir * (m.step || 0) * dt / m.on[1];
      if (p.t >= m.on[0] && p.t <= m.on[1]) for (const f of foes) if (f.hp > 0 && !p.done.has(f) && Rules.inReach(m, (f.x - p.x) * p.dir - f.wide, f.z - p.z)) { p.done.add(f); wound(f, m.dmg, m.push, m.heavy, p.dir); if (p.act === 'hit3' && f.hp > 0 && ate('ต้มยำกุ้ง')) f.burn = { n: D.FOOD.burn.n, t: 0 }; }
      if (p.t >= m.on[0] && p.t <= m.on[1]) for (const o of pots) if (!o.open && Rules.inReach(m, (o.x - p.x) * p.dir - 14, (o.z - p.z) * .7)) smash(o);
      if (m.next && (In.tap('hit') || (In.hit && p.t > m.on[1]))) p.chain = 1;
      if (p.t >= m.ms) { if (p.chain) strike(m.next); else act(p, 'stand'); }
    }
    if (!m && !free() || (m && p.t < m.on[1])) { if (!(m && p.t > 60 && p.t < m.on[0])) return bound(); }
    // from here: standing, running, or the tail of a blow, which a roll may cut short
    if (In.tap('roll') && p.sta >= H.roll) { const l = Math.hypot(In.x, In.y); p.rx = l > .2 ? In.x / l : p.dir; p.rz = l > .2 ? In.y / l : 0; if (Math.abs(p.rx) > .2) p.dir = Math.sign(p.rx); p.sta -= H.roll; act(p, 'roll'); Sound.play('roll'); puff(p.x, p.z); return; }
    if (m) return bound();
    for (const k of ['spin', 'lunge']) if (In.tap(k)) { if (!p.cd[k]) return strike(k); }
    if (In.tap('pill')) p.want = { k: PILL, at: now }; if (p.hold && In.tap('hit')) p.want = { k: p.hold, at: now };
    if (p.want) { const w = p.want; p.want = null; In.hit = 0; if (now - w.at < 900 && use(w.k)) { act(p, Rules.thing(w.k).kind === 'med' ? 'drink' : 'eat'); return; } }
    if (!p.hold && (In.tap('hit') || In.hit)) return strike('hit1');
    const l = Math.hypot(In.x, In.y);
    if (l > .15) { p.x += In.x * H.speed * dt / 1000; p.z += In.y * H.speed * .62 * dt / 1000; if (Math.abs(In.x) > .15) p.dir = Math.sign(In.x); act(p, 'run', 1); p.rest = 0; }
    else { p.rest = (p.rest || 0) + dt; act(p, near(p, 260) ? 'guard' : p.rest > 2500 && p.rest % 5000 < 1540 ? 'blink' : 'stand', 1); }
    bound();
  }
  const bound = () => { const b = lock() && box; p.x = clamp(p.x, b ? b[0] : cam + 34, b ? b[1] : M.length - 40); p.z = clamp(p.z, D.GROUND[0], D.GROUND[1]); };
  function ouch(f, part) {
    if (p.safe > 0 || ['knock', 'getup', 'down', 'win'].includes(p.act)) return;
    const r = p.act === 'roll' ? Rules.rolled(p.t) : '';
    if (r) { if (r === 'perfect' && p.saved !== f.swing) { p.saved = f.swing; slow = 600; p.double = 1; tally.perfect++; Sound.play('perfect'); say(p.x, p.z - 118, 'หลบสวย!', { c: '#1f7fd0', big: 1, ms: 900 }); } return; }
    const n = Math.round(life() * part); p.hp -= n; tally.hurt++; say(p.x, p.z - 104, '-' + n, { c: '#d3261b' }); shake = 160; fx.push({ k: 'pic', i: 28, x: p.x + p.dir * 8, y: p.z - 52, age: 0, ms: 170, r: 62 }); p.dir = Math.sign(f.x - p.x) || p.dir;
    if (p.hp <= 0) { p.hp = 0; act(p, 'down'); state = 'down'; } else if (part > .18) act(p, 'knock'); else { act(p, 'hurt'); p.x -= p.dir * 10; p.safe = 500; } Sound.play('hurt');
  }

  // ---- monsters
  function spawn(i) {
    const G = M.groups[i]; box = [Math.max(40, G.x - D.ARENA), Math.min(M.length - 40, G.x + D.ARENA)]; say(cam + W / 2, 150, G.foes[0] === 'KING' ? 'พญาหนู!' : G.foes[0] === 'RAT' ? 'ตัวหัวหน้ามาแล้ว!' : 'มาแล้ว!', { big: 1, c: '#ffd23f', ms: 900 }); G.foes.forEach((k, n) => { const boss = k === k.toUpperCase(), d = D.FOES[k.toLowerCase()], left = n % 3 === 2 && i > 0, king = k === 'KING', hp = Rules.foeLife(d.hp, Rules.attack(D.SWORDS[0].atk, M.level), boss && !king);
      foes.push({ k: k.toLowerCase(), d, boss, king, wide: king ? 46 : boss ? 11 : 0, size: boss && !king ? D.DROP.bossSize : 1, hp, max: hp, x: left ? cam - 50 - n * 20 : cam + W + 40 + n * 46, z: rnd(D.GROUND[0], D.GROUND[1]), dir: -1, act: 'walk', t: 0, wait: 500 + n * 500, side: n % 2 ? 1 : -1 }); });
  }
  const lock = () => at > 0 && foes.some(f => f.hp > 0);
  function wound(f, k, push, heavy, dir) {
    const n = Rules.damage(atk(), k, p.double); f.hp -= n; f.flash = 90; stop = heavy ? 80 : 45;
    fx.push({ k: 'burst', x: f.x - dir * 6, y: f.z - f.d.h * f.size * .55, age: 0, ms: heavy ? 260 : 200, r: heavy ? 96 : 60, a: rnd(-.4, .4) }); say(f.x + rnd(-10, 10), f.z - f.d.h * f.size - 6, n + '', { c: p.double ? '#1f7fd0' : heavy ? '#e2571b' : '#fff' });
    if (heavy) { shake = 110; if (Math.random() < .6) say(f.x + dir * 30, f.z - f.d.h * f.size - 30, ['ผัวะ!', 'ฉัวะ!', 'เปรี้ยง!'][Math.random() * 3 | 0], { big: 1, c: '#ffd23f', ms: 520 }); }
    if (f.king && heavy) f.ow = 230; p.double = 0; Sound.play(heavy ? 'heavy' : 'hit'); f.vx = f.king ? 0 : dir * push * (f.boss ? .35 : 1) * 6;
    if (f.hp <= 0) { act(f, 'dead'); f.mark = null; f.vx = f.king ? 0 : dir * 260; fall(f); if (f.king) { slow = 900; for (const o of foes) if (o !== f && o.hp > 0) { o.hp = 0; act(o, 'dead'); } } } else if (!f.boss && (heavy || f.act !== 'warn' && f.act !== 'hit')) { act(f, 'hurt'); }
  }
  function fall(f) {
    tally.kills++; const up = Rules.grow(p, Rules.exp(M.level) * (f.d.exp || (f.boss ? 6 : 1))); if (up) { p.hp = life(); Sound.play('up'); say(p.x, p.z - 124, `เลเวล ${p.lv}!`, { big: 1, c: '#ffd23f', ms: 1500 }); }
    const heal = D.SWORDS[p.sword].heal; if (heal && p.hp > 0) p.hp = Math.min(life(), p.hp + Math.round(life() * heal));
    const D2 = Rules.drops(f.d, M.id, f.boss); if (D2.some(d => d.name === D.DROP.gemName)) p.dry = 0; else if (++p.dry >= D.DROP.gemSure) { p.dry = 0; D2.push({ k: 'rare', name: D.DROP.gemName, n: 1 }); }
    for (const d of D2) for (let i = d.k === 'coin' ? 1 : d.n; i > 0; i--) loot.push({ ...d, n: d.k === 'coin' ? d.n : 1, x: f.x, z: clamp(f.z + rnd(-10, 14), ...D.GROUND), y: 30, vy: 150, vx: rnd(-70, 70), age: 0 });
  }
  function foe(f, dt) {
    f.t += dt; f.flash = Math.max(0, (f.flash || 0) - dt); if (f.vx) { f.x += f.vx * dt / 1000; f.vx *= Math.exp(-dt / 90); if (Math.abs(f.vx) < 6) f.vx = 0; if (box) f.x = clamp(f.x, box[0] - 10, box[1] + 10); }
    if (f.burn && f.hp > 0 && (f.burn.t += dt) > D.FOOD.burn.ms) { const n = Math.max(1, Math.round(atk() * D.FOOD.burn.dmg)); f.burn.t = 0; f.hp = Math.max(1, f.hp - n); f.flash = 90; say(f.x + rnd(-10, 10), f.z - f.d.h * f.size - 6, n + '', { c: '#ff9a2e' }); if (!--f.burn.n) f.burn = null; }     // the fire never takes the last bit
    if (f.king) return king(f, dt);
    const d = f.d, dx = p.x - f.x, dz = p.z - f.z, reach = d.reach * f.size;
    if (f.act === 'dead') return; if (f.stun > 0) { f.stun -= dt; act(f, 'hurt', 1); return; }
    if (f.act === 'hurt') { if (f.t > 260) { act(f, 'idle'); f.wait = Math.max(f.wait || 0, 250); } return; }
    if (f.act === 'warn') { if (f.t >= d.warn * f.late) { act(f, 'hit'); f.swing = {}; f.did = 0; } return; }
    if (f.act === 'hit') { if (f.t < 150 && d.reach && !d.round) f.x += f.dir * 90 * dt / 1000; if (!f.did && f.t > 60) { if (Rules.inReach({ reach: reach + 10, round: d.round }, dx * f.dir, dz)) { f.did = p.act !== 'roll' || !!Rules.rolled(p.t); ouch(f, f.boss ? 1 / 3 : d.hurt); } if (f.t > 170) f.did = 1; } if (f.t > (d.round ? 520 : 260)) { act(f, 'idle'); f.wait = d.rest; } return; }
    f.wait = (f.wait || 0) - dt; if (Math.abs(dx) > 4) f.dir = Math.sign(dx);
    const busy = foes.filter(o => o.hp > 0 && (o.act === 'warn' || o.act === 'hit')).length, turn = f.wait <= 0 && state === 'play';
    if (turn && Math.abs(dx) < reach - 12 && Math.abs(dz) < 16 && busy < 2) { act(f, 'warn'); f.late = bark(); Sound.play('warn'); return; }
    const far = turn ? reach - 24 : 130 + (f.side + 1) * 22, tx = p.x - Math.sign(dx || 1) * far, tz = turn ? p.z : p.z + f.side * 26, mx = tx - f.x, mz = clamp(tz, ...D.GROUND) - f.z, l = Math.hypot(mx, mz);
    if (l > 7) { const s = d.speed * (turn ? 1 : .7) * dt / 1000 / l; f.x += mx * s; f.z += mz * s; act(f, 'walk', 1); } else act(f, 'idle', 1);
    for (const o of foes) if (o !== f && o.hp > 0 && Math.abs(o.x - f.x) < 34 && Math.abs(o.z - f.z) < 14) { f.x += (f.x < o.x ? -1 : 1) * 26 * dt / 1000; f.z += (f.z < o.z ? -1 : 1) * 14 * dt / 1000; }
    f.z = clamp(f.z, ...D.GROUND);
  }

  // ---- the Rat King: every blow shows its red ground first, and he rests after it
  const talk = (f, t, o) => say(clamp(f.x, cam + 110, cam + W - 110), Math.max(132, f.z - 160), t, o);      // below his life bar, never off the screen
  function king(f, dt) {
    const K = D.KING, m = f.mark, dx = p.x - f.x, dz = p.z - f.z, rest = (a, ms) => { f.mark = null; act(f, a); f.wait = ms; }, hurt = q => { const r = p.act === 'roll' && Rules.rolled(p.t); if (!f.did) ouch(f, q); f.did = p.act !== 'roll' || !!r; };
    if (m) m.left = Math.max(0, m.left - dt);
    f.ow = Math.max(0, (f.ow || 0) - dt);
    if (f.act === 'dead') {        // he gives up, says why he came, and runs
      if (f.t > K.end[1] && !f.beg) { f.beg = 1; f.dir = Math.sign(dx) || -1; talk(f, 'ยอมแล้ว! ข้าแค่หนีมันมา...', { ms: 1000 }); }
      if (f.t > K.end[1] + 1000 && f.beg === 1) { f.beg = 2; talk(f, 'มันอยู่ใต้ดิน!', { ms: 900 }); }
      if (f.t > K.end[2]) { f.dir = 1; f.x += 420 * dt / 1000; if (f.t % 160 < dt) puff(f.x - 40, f.z); } return;
    }
    if (f.act === 'rage') { if (Art.done('king', 'rage', f.t)) rest('idle', 200); return; }
    if (f.act === 'walk' && !f.seen) { f.x -= 120 * dt / 1000; if (f.x < box[1] - 150) { f.seen = 1; act(f, 'laugh'); f.wait = 1500; talk(f, 'ฮ่าๆๆ ข้าวนี้ของข้า!', { ms: 1700 }); } return; }
    if (f.act === 'crouch') { if (m.left > 380) { m.x = clamp(p.x, box[0], box[1]); m.z = p.z; } f.dir = Math.sign(m.x - f.x) || f.dir; if (!m.left) { act(f, 'leap'); f.from = [f.x, f.z]; } return; }
    if (f.act === 'leap') { const k = Math.min(1, f.t / K.slam.fly); f.x = f.from[0] + (m.x - f.from[0]) * k; f.z = f.from[1] + (m.z - f.from[1]) * k; f.up = Math.sin(k * Math.PI) * 120; if (k === 1) { f.up = 0; shake = 260; Sound.play('heavy'); for (const s of [-60, 0, 60]) puff(f.x + s, f.z + 6); if (Rules.onMark(m, p.x, p.z)) hurt(K.slam.hurt); rest('flat', K.slam.open); } return; }
    if (f.act === 'wind') { if (!m.left) { act(f, 'hit'); Sound.play('swing'); } return; }
    if (f.act === 'hit') { if (m && f.t < 170) { if (Rules.onMark(m, p.x, p.z)) hurt(K.swing.hurt); } else f.mark = null; if (f.t > 390) rest('idle', K.swing.open); return; }
    if (f.act === 'ready') { if (!m.left) { act(f, 'dash'); f.end = clamp(f.x + f.dir * K.dash.len, box[0] + 20, box[1] - 20); } return; }
    if (f.act === 'dash') { f.x += f.dir * K.dash.speed * dt / 1000; if (f.t % 160 < dt) puff(f.x - f.dir * 40, f.z); if (Math.abs(p.x - f.x) < 62 && Math.abs(p.z - f.z) < K.dash.rz) hurt(K.dash.hurt); if ((f.x - f.end) * f.dir >= 0) { shake = 120; rest('tired', K.dash.open); } return; }
    if (f.act === 'call') { if (f.t > 700 && !f.did) { f.did = 1; Sound.play('warn'); const d = D.FOES.rat, hp = Rules.foeLife(d.hp, Rules.attack(D.SWORDS[0].atk, M.level)); for (const s of [-1, 1]) foes.push({ k: 'rat', d, size: 1, wide: 0, hp, max: hp, x: s < 0 ? cam - 40 : cam + W + 40, z: rnd(...D.GROUND), dir: -s, act: 'walk', t: 0, wait: 700, side: s }); } if (Art.done('king', 'call', f.t)) rest('idle', 500); return; }
    f.wait -= dt; if (['laugh', 'flat', 'tired', 'puzzled'].includes(f.act)) { if (f.wait > 0) return; f.wait = 250; act(f, 'idle'); }
    f.dir = Math.abs(dx) > 8 ? Math.sign(dx) : f.dir;
    if (f.wait > 0 || state !== 'play') { act(f, 'idle', 1); return; }
    f.did = 0; f.swing = {}; const near = Math.abs(dx) < 135 && Math.abs(dz) < 24, n = f.calls || 0;
    if (!f.mad && f.hp < f.max * K.rage.at) { f.mad = 1; act(f, 'rage'); shake = 200; Sound.play('warn'); talk(f, 'โมโหแล้วนะ!', { c: '#ff8a5c', ms: 1200 }); return; }
    if (f.hp < f.max * (K.call[n] || 0)) { f.calls = n + 1; act(f, 'call'); talk(f, 'พวกเรา มานี่!', { ms: 1200 }); return; }
    const go = near && f.last !== 'swing' ? 'swing' : f.last === 'slam' ? 'dash' : f.last === 'dash' || Math.random() < .5 ? 'slam' : 'dash';
    if (!near && f.last === 'swing' && Math.abs(dx) < 260 && !f.walked) { f.walked = 1; f.wait = 0; }
    if (go === 'dash' && Math.abs(dz) > 14) { f.z += clamp(dz, -1, 1) * f.d.speed * 1.4 * (f.mad ? K.rage.speed : 1) * dt / 1000; act(f, 'walk', 1); return; }     // lines up first
    f.last = go; Sound.play('warn'); const q = f.q = (f.mad ? K.rage.quick : 1) * bark();
    if (go === 'slam') { act(f, 'crouch'); f.mark = { x: p.x, z: p.z, rx: K.slam.rx, rz: K.slam.rz, left: K.slam.warn * q, all: K.slam.warn * q + K.slam.fly }; }
    else if (go === 'swing') { act(f, 'wind'); f.mark = { x: f.x + f.dir * 74, z: f.z, rx: K.swing.rx, rz: K.swing.rz, left: K.swing.warn * q, all: K.swing.warn * q }; }
    else { act(f, 'ready'); f.mark = { x: f.x, z: f.z, len: K.dash.len, dir: f.dir, rz: K.dash.rz, left: K.dash.warn * q, all: K.dash.warn * q }; }
  }

  // which picture of the king: getting up, giving up, or the flinch after a heavy blow
  function kingAct(f) {
    const E = D.KING.end; if (f.act === 'dead') return f.t < E[0] ? 'flat' : f.t < E[1] ? 'cry' : f.t < E[2] ? 'beg' : 'walk';
    if (f.act === 'flat' && f.t > 420) return f.wait < 260 ? 'rise' : 'dizzy';
    return f.ow > 0 && ['idle', 'walk', 'tired', 'puzzled'].includes(f.act) ? 'hurt' : f.act;
  }
  // ---- the pet: follows, fetches what fell far away, pounces when asked; the dog holds on and barks before a blow
  const P = () => D.PETS[pet.k];
  function bark() {        // a blow is coming: 1 = nobody barked, more = that much longer to get away
    if (!P().bark || pet.bark > 0 || ['pounce', 'hold'].includes(pet.act)) return 1; pet.bark = P().barkCd; if (!pet.bag) { act(pet, 'bark'); pet.dir = Math.sign(p.x - pet.x) || 1; } Sound.play('dog'); say(pet.x, pet.z - 56, 'โฮ่ง!', { c: '#ffd23f', ms: 600 }); return P().bark;
  }
  function kitty(dt) {
    pet.t += dt; pet.cd = Math.max(0, pet.cd - dt); pet.bark -= dt; const go = (x, z, v, a) => { const dx = x - pet.x, dz = z - pet.z, l = Math.hypot(dx, dz); if (l < 5) return 1; pet.x += dx / l * Math.min(l, v * dt / 1000); pet.z += dz / l * Math.min(l, v * dt / 1000); if (Math.abs(dx) > 3) pet.dir = Math.sign(dx); act(pet, a, 1); };
    if (pet.act === 'pounce') { const f = pet.prey; if (pet.t > 180 && pet.t < 400) { pet.x += clamp(f.x - pet.dir * 26 - pet.x, -900 * dt / 1000, 900 * dt / 1000); pet.z += (f.z + 2 - pet.z) * .3; } if (pet.t > 390 && f) { pet.prey = null; if (f.hp > 0) { wound(f, f.king && P().king || P().dmg, 20, 1, pet.dir); if (!f.king && f.hp > 0) { f.stun = P().stun; if (pet.k === 'dog') { pet.prey = f; act(pet, 'hold'); return; } } } } if (Art.done(pet.k, 'pounce', pet.t)) act(pet, 'stand'); return; }
    if (pet.act === 'hold') { const f = pet.prey; if (f.hp > 0 && f.stun > 0) { pet.x += (f.x - pet.dir * 30 * f.size - pet.x) * .3; pet.z += (f.z + 2 - pet.z) * .3; } else { pet.prey = null; act(pet, 'free'); } return; }
    if (['bark', 'free'].includes(pet.act) && !Art.done(pet.k, pet.act, pet.t)) return;
    if (In.tap('pet') && !pet.cd && state === 'play') { const f = near(pet, P().reach) || near(p, P().reach); if (f) { pet.prey = f; pet.cd = petCd(); pet.dir = Math.sign(f.x - pet.x) || 1; act(pet, 'pounce'); Sound.play(pet.k); return; } say(pet.x, pet.z - 52, 'ไม่มีศัตรูใกล้ๆ', { ms: 800 }); }
    if (pet.bag) { if (go(p.x - p.dir * 26, p.z + 4, 190, 'carry')) { take(pet.bag); pet.bag = null; } return; }
    const far = loot.find(l => l.age > 900 && Math.hypot(l.x - p.x, l.z - p.z) > 150);
    if (far && (pet.k === 'cat' || !foes.some(f => f.hp > 0))) { if (go(far.x, far.z, 230, 'run')) { pet.bag = far; loot.splice(loot.indexOf(far), 1); } return; }
    const hx = p.x - p.dir * 62, dist = Math.hypot(hx - pet.x, p.z + 8 - pet.z);
    if (dist > 46 || pet.act === 'run' && dist > 14) { go(hx, clamp(p.z + 8, D.GROUND[0], D.GROUND[1] + 6), dist > 120 ? 250 : 180, 'run'); pet.idle = 0; return; }
    pet.idle += dt; if (near(pet, 230) && state === 'play') { act(pet, 'angry', 1); pet.dir = p.dir; return; }
    if (pet.idle > 14000) act(pet, 'sleep', 1); else { const a = P().idle[Math.floor(pet.idle / 3000) % 4]; act(pet, a, 1); }
  }
  let row = 0;
  function take(l) { const up = 100 + (row = (row + 1) % 3) * 19; if (l.k === 'coin') { p.coins += l.n; Sound.play('coin'); say(p.x, p.z - up, '+' + l.n + ' เบี้ย', { c: '#ffd23f' }); } else { put(l.name, l.n); tally.got[l.name] = (tally.got[l.name] || 0) + l.n; Sound.play('part'); say(p.x, p.z - up, l.name + ' +1', { c: l.k === 'rare' ? '#c79bff' : '#fff', ms: 1000 }); } }
  function open() { chest.open = 1; Sound.play('up'); fx.push({ k: 'burst', x: chest.x, y: chest.z - 34, age: 0, ms: 320, r: 120, a: 0 }); const drop = (k, name, n) => loot.push({ k, name, n, x: chest.x, z: clamp(chest.z + rnd(4, 26), ...D.GROUND), y: 34, vy: 190, vx: rnd(-90, 60), age: 0 }); for (const [k, n] of Object.entries(M.chest)) if (k === 'coins') for (let i = 0; i < 4; i++) drop('coin', '', n / 4); else for (let i = 0; i < n; i++) drop('part', k, 1); }
  function smash(o) { o.open = 1; Sound.play('heavy'); fx.push({ k: 'puff', x: o.x, y: o.z - 8, age: 0, ms: 420 }); stop = 40; const l = { x: o.x, z: o.z + 6, y: 26, vy: 170, vx: rnd(-40, 40), age: 0 }; loot.push(o.part ? { ...l, k: 'part', name: o.part, n: 1 } : { ...l, k: 'coin', n: o.coins }); if (o.raw && Math.random() < o.rawAt) loot.push({ ...l, k: 'part', name: o.raw[Math.random() * o.raw.length | 0], n: 1, vx: rnd(-60, 60) }); }
  const puff = (x, z) => fx.push({ k: 'puff', x, y: z, age: 0, ms: 420 });

  function step(dt) {
    if (state === 'yard') { Yard.step(dt); if (state !== 'yard') return; if (pet.care > 0) pet.t += dt; else { if (D.CARE.some(c => c.k === pet.act)) act(pet, 'stand'); kitty(dt); } cam += (clamp(p.x - W * .5, -130, Math.max(-130, Yard.M.length + 60 - W)) - cam) * Math.min(1, dt / 220); return; }
    now += dt; for (const k in p.buff) if ((p.buff[k].left -= dt) <= 0) { delete p.buff[k]; p.hp = Math.min(p.hp, life()); } hero(dt); for (const f of foes) foe(f, dt); foes = foes.filter(f => f.act !== 'dead' || f.t < (f.king ? D.KING.end[3] : 900)); kitty(dt);
    // near = flies to you, a bit away = the pet brings it, left far behind = simply yours: nothing is lost, nobody waits for it
    loot = loot.filter(l => { l.age += dt; if (l.y > 0 || l.vy > 0) { l.vy -= 520 * dt / 1000; l.y = Math.max(0, l.y + l.vy * dt / 1000); l.x = clamp(l.x + l.vx * dt / 1000, cam + 20, cam + W - 20); if (!l.y) l.vy = 0; return 1; } const dx = p.x - l.x, dz = p.z - l.z, d = Math.hypot(dx, dz); if (d > 520 && l.age > 900) { take(l); return 0; } if (l.age > 450 && d < 150 && p.hp > 0) { const v = 420 * dt / 1000 / d; l.x += dx * v; l.z += dz * v; if (d < 24) { take(l); return 0; } } return 1; });
    if (state === 'play') {
      const G = M.groups[at]; if (G && !lock() && p.x > G.x) { spawn(at); at++; }
      if (!G && !lock() && !chest) chest = { x: M.length - 130, z: 300, open: 0 };
      if (chest && !chest.open && Math.abs(p.x - chest.x) < 62) open();
      if (chest?.open && !loot.length && !pet.bag && free()) { state = 'win'; if (!p.won++) p.coins += M.first; keep(); act(p, 'win'); Sound.play('up'); }
    }
    const want = clamp(p.x - W * .4, lock() ? Math.max(0, box[0] - 60) : cam, M.length - W * .6); cam += (want - cam) * Math.min(1, dt / 220);
  }

  // ---- drawing
  const text = (t, x, y, px, c) => { g.font = `600 ${px}px Mitr,sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = px * .28; g.strokeStyle = Art.INK; g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  const shade = (x, z, r) => { g.fillStyle = 'rgba(60,30,8,.26)'; g.beginPath(); g.ellipse(x, z, r, r * .22, 0, 0, 7); g.fill(); };
  function draw() {
    const sx = shake > 0 ? rnd(-3, 3) : 0; g.setTransform(scale, 0, 0, scale, 0, 0); g.imageSmoothingEnabled = true; const c = Math.round(cam * scale) / scale; Art.back(g, c, W, scale); g.translate(-c + sx, shake > 0 ? rnd(-2, 2) : 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium';
    const yard = state === 'yard'; for (const [i, x, k, flip] of (yard ? Yard.M : M).scene) if (x > c - 130 && x < c + W + 130) Art.prop(g, i, x, 262, k, flip); if (yard) Yard.ground(g); else Art.prop(g, state === 'win' || state === 'end' && chest?.open ? 11 : 10, M.length + 60, 266, .62);
    for (const f of foes) if (f.mark) {
      const m = f.mark, k = 1 - m.left / (D.KING[f.last].warn * f.q); g.strokeStyle = 'rgba(190,20,12,.9)'; g.lineWidth = 2.5;
      for (const [q, c2] of [[1, 'rgba(214,32,20,.25)'], [clamp(k, .02, 1), 'rgba(214,32,20,.45)']]) { g.fillStyle = c2; g.beginPath(); if (m.len) g.roundRect(m.dir > 0 ? m.x : m.x - m.len * q, m.z - m.rz, m.len * q, m.rz * 2, 14); else g.ellipse(m.x, m.z, m.rx * q, m.rz * q, 0, 0, 7); g.fill(); if (q === 1) g.stroke(); }
    }
    for (const f of foes) if (f.act === 'warn' && f.hp > 0) {   // red ground = a blow is coming here; it fills up
      const r = f.d.reach * f.size + 10, k = Math.min(1, f.t / f.d.warn), cx = f.d.round ? f.x : f.x + f.dir * r * .5, rx = f.d.round ? r : r * .56; g.fillStyle = 'rgba(214,32,20,.25)'; g.strokeStyle = 'rgba(190,20,12,.9)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(cx, f.z, rx, 21, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(214,32,20,.5)'; g.beginPath(); g.ellipse(cx, f.z, rx * k, 21 * k, 0, 0, 7); g.fill();
    }
    const L = [...(yard ? Yard.list(g) : []), ...foes.filter(f => f.king).map(f => [f.z, () => { shade(f.x, f.z, 66 - (f.up || 0) * .2); const a = kingAct(f); if (f.act === 'dead') g.globalAlpha = clamp((D.KING.end[3] - f.t) / 300, 0, 1); Art.draw(g, 'king', a, a === 'hurt' ? 230 - f.ow : f.t * (f.mad && a === 'walk' ? 1.6 : 1), f.x + (['crouch', 'wind', 'ready'].includes(f.act) ? Math.sin(f.t / 16) * 1.5 : 0), f.z - (f.up || 0) - (f.act === 'dash' ? Math.abs(Math.sin(f.t / 70)) * 7 : 0), f.dir, { lit: f.flash > 0 }); g.globalAlpha = 1; if (['flat', 'tired', 'dizzy'].includes(a) && f.act !== 'dead') Art.pic(g, 'fx', 29, f.x + f.dir * 20, f.z - (a === 'flat' ? 84 : a === 'tired' ? 150 : 158), 40); }]),
      ...foes.filter(f => !f.king).map(f => [f.z, () => { shade(f.x, f.z, 26 * f.size); if (f.act === 'dead') g.globalAlpha = clamp((900 - f.t) / 350, 0, 1); Art.draw(g, f.k, f.stun > 0 ? 'dizzy' : f.act, f.act === 'hit' ? f.t * (f.d.round ? .5 : 1) : f.t, f.x + (f.act === 'warn' && f.t > f.d.warn * f.late * .6 ? Math.sin(f.t / 14) * 1.5 : 0), f.z, f.d.round && f.act === 'hit' && f.t % 130 < 65 ? -f.dir : f.dir, { size: f.size, lit: f.flash > 0 || f.act === 'warn' && f.t % 220 < 70 }); if (f.act === 'warn') Art.pic(g, 'fx', 30, f.x - f.dir * 20 * f.size, f.z - f.d.h * f.size - 4, 26); g.globalAlpha = 1;
      if (f.hp > 0 && (f.hp < f.max || f.boss)) { const w = 44 * f.size, y = f.z - f.d.h * f.size - 14; g.fillStyle = Art.INK; g.fillRect(f.x - w / 2 - 2, y - 2, w + 4, 8); g.fillStyle = '#f6d7a0'; g.fillRect(f.x - w / 2, y, w, 4); g.fillStyle = '#d3261b'; g.fillRect(f.x - w / 2, y, w * f.hp / f.max, 4); if (f.boss) text('ตัวหัวหน้า', f.x, y - 7, 13, '#ffd23f'); } }]),
      [p.z, () => { shade(p.x, p.z, 28); if (p.safe > 0 && p.act !== 'roll' && now % 160 < 70) g.globalAlpha = .45; const hop = p.act === 'win' ? Math.max(0, Math.sin((p.t - 170) / 340 * Math.PI)) * 18 * (p.t > 170 && p.t < 510) : 0; Art.draw(g, p.who, p.act, p.act === 'roll' ? p.t * 340 / H.rollMs : p.t, p.x, p.z - hop, p.dir, { sword: ['drink', 'eat', 'pick'].includes(p.act) || yard ? -1 : D.SWORDS[p.sword].pic, tool: yard && { dig: 36, water: 37, hammer: 38 }[p.act] }); g.globalAlpha = 1; slash(); }],
      [pet.z, () => { shade(pet.x, pet.z, 18); Art.draw(g, pet.k, pet.act, pet.t, pet.x, pet.z, pet.dir); }],
      ...pots.filter(o => o.x > c - 60 && o.x < c + W + 60).map(o => [o.z, () => { if (!o.open) shade(o.x, o.z - 3, 26); Art.prop(g, o.pic + o.open, o.x, o.z, o.k); }]),
      ...(chest ? [[chest.z, () => { shade(chest.x, chest.z - 6, 40); Art.pic(g, 'items', chest.open ? 31 : 30, chest.x, chest.z - 34, 82, 0, -1); if (!chest.open) Art.pic(g, 'fx', 20 + Math.floor(now / 160) % 4, chest.x + 26, chest.z - 66, 34); }]] : []),
      ...loot.map(l => [l.z - 3, () => thing(l)])];
    L.sort((a, b) => a[0] - b[0]).forEach(a => a[1]());
    for (const f of fx) { const k = f.age / f.ms;
      const n = Math.min(3, k * 4 | 0);
      if (f.k === 'burst') Art.pic(g, 'fx', 4 + n, f.x, f.y, f.r, f.a);
      else if (f.k === 'puff') Art.pic(g, 'fx', 8 + n, f.x, f.y - 14, 74);
      else if (f.k === 'leaf') Art.pic(g, 'fx', 24 + n, f.x, f.y - k * 16, 96);
      else if (f.k === 'pic') Art.pic(g, 'fx', f.i, f.x, f.y, f.r);
      else { g.globalAlpha = k > .7 ? (1 - k) / .3 : 1; text(f.t, f.x, f.y - 26 * Math.min(1, k * 2.4), f.big ? 24 : 17, f.c || '#fff'); g.globalAlpha = 1; } }
    const K = foes.find(f => f.king && f.seen && f.hp > 0); if (K) { g.setTransform(scale, 0, 0, scale, 0, 0); const w = Math.min(320, W * .6), x = (W - w) / 2; g.fillStyle = Art.INK; g.beginPath(); g.roundRect(x - 4, 74, w + 8, 18, 8); g.fill(); g.fillStyle = '#5b2a2a'; g.fillRect(x, 78, w, 10); g.fillStyle = '#e2571b'; g.fillRect(x, 78, w * Math.max(0, K.hp) / K.max, 10); text(K.d.name, W / 2, 70, 17, '#ffd23f'); }
    if (state === 'play' && at > 0 && !lock() && at < M.groups.length && now % 900 < 600) { g.setTransform(scale, 0, 0, scale, 0, 0); text('ไปต่อ', W - 62, 172, 22, '#fff'); g.beginPath(); g.moveTo(W - 34, 154); g.lineTo(W - 14, 165); g.lineTo(W - 34, 176); g.closePath(); g.lineWidth = 6; g.strokeStyle = Art.INK; g.stroke(); g.fillStyle = '#ffd23f'; g.fill(); }
  }
  function slash() {   // the white trail of the blade: row 1 = a crescent, row 4 = a ring
    const m = D.MOVES[p.act]; if (!m || p.t < m.on[0] - 10) return; const k = (p.t - m.on[0]) / (m.on[1] - m.on[0] + 60), n = clamp(k * 4 | 0, 0, 3); if (k > 1) return;
    g.save(); g.translate(p.x, p.z - 48); g.scale(p.dir, 1);
    if (p.act === 'hit1') Art.pic(g, 'fx', n, 34, 2, 124, .25); else if (p.act === 'hit2') { g.scale(1, -1); Art.pic(g, 'fx', n, 34, 4, 124, .35); } else if (p.act === 'hit3') Art.pic(g, 'fx', n, 40, 4, 164, .45);
    else if (p.act === 'spin') { g.scale(1, .8); Art.pic(g, 'fx', 12 + (p.t < 280 ? p.t / 45 % 3 | 0 : 3), 0, 6, 236); }
    else { g.scale(1.5, .5); Art.pic(g, 'fx', n, 26, 6, 130); }
    g.restore();
  }
  function thing(l) {
    const y = l.z - l.y - 14; shade(l.x, l.z, 9); if (l.k === 'coin') return Art.pic(g, 'fx', 16 + Math.floor(l.age / 90) % 4, l.x, y, 24);
    if (l.k === 'rare') Art.pic(g, 'fx', 20 + Math.floor(l.age / 140) % 4, l.x, y, 58); Art.pic(g, 'items', Rules.thing(l.name).pic, l.x, y, 30);
  }

  // ---- what the page shows
  const icon = k => `<i class="ic${Rules.thing(k).kind === 'weapon' ? ' w' : ''}" style="${Art.css(Rules.thing(k).pic)}"></i>`, bagHtml = b => Object.entries(b).filter(a => a[1] > 0).map(([k, n]) => `<span title="${k}">${icon(k)}${n}</span>`).join('');
  // a recipe as pictures: what you have of what it needs
  const needHtml = need => Object.entries(need).map(([k, v]) => { const h = Rules.have(k, p.got, p.box); return `<span title="${k}" class="${h < v ? 'no' : 'ok'}">${icon(k)}${Math.min(h, v)}/${v}</span>`; }).join('');
  const ready = () => Object.keys(D.MAKE).find(k => !p.own.includes(k) && !Rules.lacks(D.MAKE[k], p.got, p.box).length);
  let was = '';
  function hud(force) {
    const max = life(), s = [p.hp, max, p.sta | 0, p.lv, p.exp, p.coins, p.hold, p.sword, p.pin, p.own.length, ...Object.values(p.buff).map(b => b.k + (b.left / 1000 | 0)), JSON.stringify([p.got, p.box, p.bar]), state, state === 'yard' && Yard.label() + Yard.off(), ...['spin', 'lunge', 'pill'].map(k => Math.ceil((p.cd[k] || 0) / 100)), Math.ceil(pet.cd / 100)].join(); if (s === was && !force) return; was = s;
    $('hp').style.width = p.hp / max * 100 + '%'; $('hpt').textContent = `${p.hp} / ${max}`; $('sta').style.width = p.sta + '%'; $('exp').style.width = p.exp / Rules.expFor(p.lv) * 100 + '%'; $('lv').textContent = p.lv; $('coin').textContent = p.coins + ' เบี้ย';
    const pin = !p.own.includes(p.pin) && D.MAKE[p.pin]; $('got').innerHTML = pin ? needHtml(pin) : ''; $('buff').innerHTML = Object.values(p.buff).map(b => `<span>${icon(b.k)}${time(b.left / 1000 | 0)}</span>`).join('');
    const h = $('hit'); h.textContent = p.hold ? Rules.thing(p.hold).kind === 'med' ? 'ใช้ยา' : 'กิน' : state === 'yard' ? Yard.label() : 'ตี'; h.classList.toggle('use', !!p.hold || state === 'yard'); h.classList.toggle('off', state === 'yard' && !!Yard.off()); Bag.draw();
    for (const [k, t, m] of [['spin', p.cd.spin, D.MOVES.spin.cd], ['lunge', p.cd.lunge, D.MOVES.lunge.cd], ['pet', pet.cd, petCd()]]) { const b = document.querySelector(`[data-k=${k}]`); b.style.setProperty('--cd', (t || 0) / m * 100 + '%'); b.dataset.s = t ? Math.ceil(t / 1000) : ''; b.classList.toggle('cd', t > 0); }
  }
  const time = v => `${v / 60 | 0}:${String(v % 60).padStart(2, '0')}`;
  function finish(won) {
    if (state === 'end') return; state = 'end'; keep(); const s = Math.round(now / 1000), key = 'ltoBest1'; let old = 0; try { old = +localStorage[key] || 0; if (won && (!old || s < old)) localStorage[key] = s; } catch { }
    $('et').textContent = won ? 'ผ่านแมพแล้ว!' : 'ล้มแล้ว'; const rows = won ? [['เวลา', time(s) + (!old || s < old ? ' ดีที่สุด' : ` (ดีที่สุด ${time(old)})`)], ['ปราบได้', tally.kills + ' ตัว'], ['หลบสวย', tally.perfect + ' ครั้ง'], ['ได้เงิน', p.coins - p.had.coins + ' เบี้ย']] : [['ปราบได้', tally.kills + ' ตัว'], ['ของและเงิน', 'ไม่หาย']];
    $('er').replaceChildren(...rows.flatMap(r => r.map((t, i) => Object.assign(document.createElement(i ? 'dd' : 'dt'), { textContent: t }))));
    $('eg').innerHTML = won ? bagHtml(tally.got) : '';
    const mk = ready(); $('mk').textContent = mk ? `ของครบแล้ว! กลับบ้านไปประกอบ${mk}` : won ? 'กลับบ้านไปทำกับข้าว ประกอบของ หรือขายของก็ได้' : 'กินกับข้าวก่อนออกไป จะสู้ง่ายขึ้น'; $('mk').classList.toggle('yes', !!mk); $('home2').classList.toggle('yes', !!mk);
    $('go').textContent = won ? 'เล่นอีกรอบ' : 'ลุกขึ้นสู้ต่อ'; $('go').onclick = won ? begin : () => { foes = []; at = Math.max(0, at - 1); p.hp = life(); put(PILL, p.got[PILL] ? 0 : 1); act(p, 'getup'); p.safe = 1500; p.x = clamp(p.x, cam + 60, Math.max(cam + 60, (M.groups[at]?.x || 200) - 60)); state = 'play'; $('end').hidden = true; }; $('end').hidden = false; $('go').focus({ preventScroll: true });
  }
  function fit() {
    const w = innerWidth, h = innerHeight, r = Math.min(3, devicePixelRatio || 1), tall = h > w * .85; document.body.classList.toggle('tall', tall); $('help').textContent = tall ? 'หมุนจอเป็นแนวนอน จะเห็นกว้างกว่า' : 'เดิน WASD หรือลูกศร · ตี J · หลบ K · ท่า U I · คู่หู O · ยา H · แถบ 1–8 · กระเป๋า B'; const s = tall ? Math.min(w / 470, h * .6 / D.VIEW) : h / D.VIEW, H = Math.round(D.VIEW * s); document.body.style.setProperty('--stage', H + 'px'); cv.style.height = H + 'px'; cv.width = Math.round(w * r); cv.height = Math.round(H * r); W = w / s; scale = s * r;
  }
  // who you play and who walks with you: two pages of two pictures, one tap each; changing later keeps level, coins and things
  const pick = k => new Promise(ok => { $('who').hidden = false; $('whot').textContent = k === 'who' ? 'เลือกตัวเอก' : 'เลือกคู่หู'; for (const b of document.querySelectorAll('[data-who],[data-pet]')) { b.hidden = !(k in b.dataset); b.onclick = () => { $('who').hidden = true; Sound.wake(); Sound.play('up'); ok(b.dataset[k]); }; } });
  const petBtn = () => { $('petb').textContent = P().name; };
  async function swap() {
    const n = await pick('who'), k = await pick('pet'); $('wait').hidden = false;
    try { await Promise.all([Art.who(n), Art.who(k)]); p.who = n; Object.assign(pet, { k, prey: null }); act(pet, 'stand'); act(p, p.hp > 0 ? 'win' : 'down'); petBtn(); keep(); } catch { } $('wait').hidden = true;
  }
  let last = 0;
  function loop(t) {
    requestAnimationFrame(loop); let dt = Math.min(50, t - last); last = t; if (!p) return;
    shake = Math.max(0, shake - dt); fx = fx.filter(f => (f.age += dt) < f.ms);
    if (stop > 0) stop -= dt; else { if (slow > 0) { slow -= dt; dt *= .3; } if (Bag.open || Home.open); else if (state !== 'end') step(dt); else { p.t += dt; pet.t += dt; } }
    draw(); hud();
  }
  async function start() {
    addEventListener('resize', fit); fit(); In.start(); Bag.start(); Home.start(); $('snd').onclick = e => { e.currentTarget.setAttribute('aria-pressed', !!Sound.flip()); e.currentTarget.blur(); }; $('home2').onclick = home; Yard.start(); cv.onpointerup = e => tapAt(e.clientX, e.clientY);
    const all = Promise.all([Art.ready(), document.fonts?.load('600 20px Mitr', 'กA').catch(() => 0)]); all.catch(() => 0); let K = kept(); for (const k of ['who', 'pet']) if (!K[k]) { K[k] = await pick(k); try { localStorage[KEY] = JSON.stringify(K); } catch { } }
    try { await Promise.all([all, Art.who(K.who), Art.who(K.pet)]); } catch (e) { $('wait').textContent = 'โหลดรูปไม่ได้ ลองเปิดใหม่อีกครั้ง'; return; }
    $('wait').hidden = true; begin(); p.who = K.who; pet.k = K.pet; if (p.won) home(); petBtn(); requestAnimationFrame(loop);
  }
  const tapAt = (x, y) => { if (state === 'yard' && !Home.open && !Bag.open) { const k = scale / (cv.width / cv.clientWidth); Yard.tap(x / k + cam, y / k); } };
  const picHtml = i => `<i class="ic" style="${Art.css(i)}"></i>`;
  const boom = (x, y) => { fx.push({ k: 'burst', x, y, age: 0, ms: 320, r: 130, a: 0 }); for (const s of [-60, 0, 60]) puff(x + s, 290); shake = 150; };
  return { start, begin, home, say, act, puff, boom, text, tapAt, pic: picHtml, keep, life, put, hold, use, icon, needHtml, ready, swap, hud, get s() { return { p, pet, foes, loot, chest, state, at, cam, W, now, tally }; } };
})();
Game.start();
