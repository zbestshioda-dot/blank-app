'use strict';
// 🎡 play and rest: fair, arcade, treasure cave, fortune, rides, seats, gym, secrets, gates. A building or spot pressed ('type.action') → who does it (how it works: server/act.js).
const D = require('./data'), DG = require('./dungeon'), FORT = require('./fortune'), POOL = require('./pool'), TM = require('./tomes'), crypto = require('crypto');
module.exports = town => {
  const {
    DGC, FX0, bots, cd, dayKey, dgFinish, dgLeft, dgView, eggOf, ev, feed, funEgg, furnOf, gymUsers, hourNow, joy, ledSweep, lkFloat, lkSky, markMe, money, now, nxEv,
    online, pay, pick, place, plushGot, quest, rideOff, send, sendRoster, standUp, stat, teleport, toast, txEnter, wwIn, znIn,
  } = town;
  return {
    // ---------------- 🎈 balloon seller: buy a colour once, then hold whichever you like (or none)
    'lk.float': (a, m, s) => lkFloat(a, s, m),
    'fairgame.start': (a, m, s) => {             // 🎪 a temple-fair game: pay, play the mini-game on the phone, then 'fair' op 'end' with the score
      const G0 = D.FAIR.games[s.k]; if (!G0) return;
      if (!cd(a, 'fairg', 1500)) return;
      if (!pay(a, G0.price)) return;
      a.fairG = { k: s.k, t: now(), id: crypto.randomBytes(6).toString('hex') };
      return send(a, { t: 'fairgo', k: s.k, id: a.fairG.id, name: G0.name });
    },
    'arcm.start': (a, m, s) => {                 // 🕹️ an arcade machine: pay a coin, play on the phone, tickets by score ('fair' op 'end')
      const G0 = D.ARCADE.games[s.k]; if (!G0) return;
      if (!cd(a, 'fairg', 1500)) return;
      if (!pay(a, G0.price)) return;
      a.fairG = { k: s.k, t: now(), id: crypto.randomBytes(6).toString('hex'), arc: 1 };
      return send(a, { t: 'fairgo', k: s.k, id: a.fairG.id, name: G0.name, icon: G0.icon });
    },
    'dg.view': (a, m, s) => send(a, dgView(a)),
    'dg.enter': (a, m, s) => {
      if (a.dg) return send(a, dgView(a));
      if (!cd(a, 'dg', 800)) return;
      const extra = dgLeft(a) <= 0; if (extra && !(a.dgTorch > 0)) return toast(a, `วันนี้ลงถ้ำครบ ${DGC.perDay} รอบแล้ว (ใช้ 🔥 คบเพลิงสำรองได้)`, '🗝️', false);
      if (!pay(a, DGC.ticket)) return;
      if (extra) a.dgTorch--; else a.dgd = { d: dayKey(), n: (a.dgd?.d === dayKey() ? a.dgd.n : 0) + 1 };
      const g = DG.start(Math.random); g.pot += a.dgPot || 0; a.dgPot = 0;
      if (a.dgCharm > 0) { a.dgCharm--; DG.relic(g, Math.random); }   // 🧿 the charm: start with one relic
      a.dg = g; a.dgRes = null; a.sd = true; markMe(a); return send(a, dgView(a));
    },
    'dg.door dg.act dg.leave': (a, m, s) => {
      const g = a.dg; if (!g || !cd(a, 'dgact', 250, true)) return;
      if (m.a === 'door') DG.pick(g, +m.i, Math.random);
      else if (m.a === 'act') DG.act(g, String(m.x), Math.random, [0, 1, 2].includes(m.q) ? m.q : 1);
      else DG.leave(g);
      if (g.over) dgFinish(a); a.sd = true; town.dirty = true; return send(a, dgView(a));
    },
    'dg.furn': (a, m, s) => {                        // 🗝️ coin-shop furniture: one of each, to the house (or kept until they have one)
      const f = D.FURNITURE[m.k]; if (!f?.dgc) return; if (furnOf(a).includes(m.k)) return toast(a, `มี${f.name}แล้ว`, '🪙', false);
      if ((a.dgc || 0) < f.dgc) return toast(a, `เหรียญโบราณไม่พอ (ต้องใช้ 🪙${f.dgc})`, '🪙', false);
      a.dgc -= f.dgc; if (a.hown) a.furniture = [...(a.furniture || []), m.k]; else a.keep = [...(a.keep || []), m.k];
      a.sd = true; markMe(a); town.wdAt = 0; toast(a, `ได้ ${f.icon} ${f.name}!${a.hown ? ' ส่งไปที่บ้านแล้ว' : ' เก็บไว้ให้จนกว่าจะมีบ้าน'}`, '🪙'); return send(a, dgView(a));
    },
    'dg.buy': (a, m, s) => {
      const it = Object.hasOwn(DGC.shop, m.k) && DGC.shop[m.k]; if (!it) return; if ((a.dgc || 0) < it.coin) return toast(a, `เหรียญโบราณไม่พอ (ต้องใช้ 🪙${it.coin})`, '🪙', false);   // (hasOwn: 'constructor' etc. must not count as an item)
      if (m.k === 'potion' && (a.dgPot || 0) >= 3) return toast(a, 'มียาติดตัวครบ 3 ขวดแล้ว', '🧪', false);
      a.dgc -= it.coin; if (m.k === 'torch') a.dgTorch = (a.dgTorch || 0) + 1; else if (m.k === 'potion') a.dgPot = (a.dgPot || 0) + 1; else a.dgCharm = (a.dgCharm || 0) + 1;
      a.sd = true; markMe(a); toast(a, `ได้ ${it.icon} ${it.name}`, it.icon); return send(a, dgView(a));
    },
    'claw.start': (a, m, s) => {                 // 🧸 claw machine: the toys and whether each one would hold are fixed now; the aim is the player's
      const C = D.ARCADE.claw, P = Object.keys(D.ARCADE.prizes).filter(k => k !== 'py_gold');
      if (!cd(a, 'fairg', 1500)) return;
      if (!pay(a, C.price)) return;
      const toys = Array.from({ length: C.n }, (_, i) => ({ id: P[Math.floor(Math.random() * P.length)], x: +((i + .5) / C.n + (Math.random() - .5) * .06).toFixed(3) }));
      if (Math.random() < C.gold) toys[Math.floor(Math.random() * C.n)].id = 'py_gold';
      const hold = toys.map(t => Math.random() < (C.hold[t.id] ?? C.holdDef) ? 1 : 0);
      a.fairG = { k: 'claw', t: now(), id: crypto.randomBytes(6).toString('hex'), arc: 1, toys, hold }; nxEv(a, 'claw');
      return send(a, { t: 'fairgo', k: 'claw', id: a.fairG.id, name: 'ตู้คีบตุ๊กตา', icon: '🧸', toys });
    },
    'arcade.buy': (a, m, s) => {                 // 🎟️ prize counter: tickets -> a plush toy
      const cost = D.ARCADE.prizes[m.id]; if (!cost) return;
      if (!cd(a, 'aprize', 500, true)) return;
      if ((a.tix || 0) < cost) return toast(a, `ตั๋วไม่พอ (ต้องใช้ 🎟️${cost})`, '🎟️', false);
      a.tix -= cost; plushGot(a, m.id); markMe(a);
      return toast(a, `🎉 แลกได้${D.ITEMS[m.id].name}แล้ว! อยู่ในกระเป๋า`, '🧸');
    },
    'lksky.go lksky.release': (a, m, s) => lkSky(a, s),
    // ---------------- 🔮 fortune teller's tent: pick a topic (money / work / love), pay a few coins, draw one tarot card, once a day
    'fortune.read': (a, m, s) => {
      const F = D.FORTUNE, d = dayKey(), topic = String(m.topic || ''), bd = Math.floor(+m.bd);
      if (!F.topics[topic] || !(bd >= 0 && bd <= 6)) return;
      if (a.fortune?.d === d) return toast(a, 'วันนี้คุณดูดวงไปแล้ว พรุ่งนี้มาใหม่นะ', '🔮', false);
      if (!cd(a, 'fortune', 1500, true)) return;
      if (!pay(a, F.price)) return;
      const id = pick(Object.keys(D.TAROT)), r = Math.random() < .35 ? 1 : 0, good = D.TAROT[id].s[r] > 0;
      a.fortune = { d, topic, id, r, good: good ? 1 : 0, paid: good ? F.bonus : 0, bd, sees: FORT.lifeSees(bd, topic, good, d + (a.login || ''), now()), luck: FORT.lifeLuck(bd, d + (a.login || ''), now()) };
      if (good) { a.money += F.bonus; a.earned = (a.earned || 0) + F.bonus; joy(a, 6); }
      stat(a, 'tarot'); markMe(a); FX0(a, 'pick');
      return;
    },
    // ---------------- getting around
    'gate.go': (a, m, s) => {
      const g = D.GATES[s.to]; if (!g) return;
      if (wwIn(a) && D.areaAt(g.x, g.y)?.id !== 'town') return toast(a, '🌕 คืนหมาป่า: ผู้เข้าร่วมออกนอกเมืองไม่ได้จนกว่าจะฟ้าสาง!', '🐺', false);
      if (znIn(a) && ['park_in', 'housing_in', 'temple_in', 'field_in', 'toxic_in'].includes(s.to)) return toast(a, '🧟 คืนปล่อยผี: ผู้เข้าร่วมออกนอกเมืองไม่ได้ เอาตัวรอดในเมืองให้ได้!', '🚧', false);
      if (!cd(a, 'door', 1200, true)) return;
      teleport(a, g.x, g.y); if (s.to === 'toxic_in') txEnter(a); return;
    },
    'ride.play': (a, m, s) => {                    // amusement park: buy a ticket and get on (walking away gets you off)
      const R = D.RIDES[s.k]; if (!R) return;
      if (a.fun?.k === s.k) return toast(a, `คุณเล่น${R.name}อยู่แล้ว เดินออกเพื่อลง`, 'ℹ️', false);
      const riders = [...online.values(), ...bots()].filter(o => o !== a && o.fun?.k === s.k);
      if (riders.length >= R.cap) return toast(a, `${R.name}เต็มแล้ว (${R.cap} คน) รอคิวสักครู่`, '⏳', false);
      if (R.price && !pay(a, R.price)) return;   // the park is free now
      const used = new Set(riders.map(o => o.fun.slot)); let slot = 0; while (used.has(slot)) slot++;
      standUp(a); a.cast = null; a.pose = 'fun'; a.fun = { k: s.k, slot, until: now() + R.mins * 60000 };
      if (s.k === 'bumper') place(a, s.cx - 3 + (slot % 4) * 2, s.cy + .3, true); else if (s.k === 'pool') { const q = POOL.seat(D.POOL, slot); place(a, q.x, q.y, true); } else place(a, s.x, s.y);   // bumper cars: you drive it yourself inside the arena
      markMe(a); sendRoster(); joy(a, 2); stat(a, 'rides'); nxEv(a, 'ride');
      return toast(a, s.k === 'bumper' ? `🚗 ขึ้นรถบั๊มพ์แล้ว! ขับไปชนคนอื่นได้เลย ได้พลังงาน เลือด และความสุขทุกวินาที (${R.mins} นาที) · กดปุ่ม "ลงจากรถ" เพื่อออก` : `${R.icon} ขึ้น${R.name}แล้ว! ได้พลังงาน เลือด และความสุขทุกวินาที (${R.mins} นาที) · เดินออกเพื่อลง`, R.icon);
    },
    'ride.stop': (a, m, s) => { if (a.fun) { rideOff(a); markMe(a); } return; },
    'seat.sit': (a, m, s) => {
      for (const o of online.values()) if (o !== a && o.seat === s.id) return toast(a, 'ที่นั่งนี้มีคนนั่งแล้ว', '🪑', false);
      standUp(a); a.pose = 'seat'; a.seat = s.id; place(a, s.x, s.y); quest(a, 'sit'); sendRoster(); if (cd(a, 'sitjoy', 10 * 60e3, true)) joy(a, 3);   // once per 10 min: sitting up and down no longer farms happiness
      return toast(a, 'นั่งเล่นที่โต๊ะ คุยกับคนรอบๆ ได้ (เดินเพื่อลุก) · อยากได้พลังงานคืนไปสวนสนุกหรือนอนที่เตียงในบ้าน', '🪑');
    },
    'chair.sit': (a, m, s) => {                       // the desks are just furniture now: office work is running documents
      return toast(a, 'งานบริษัทตอนนี้คือส่งเอกสาร 📄 รับงานได้ที่ฝ่ายบุคคล (เคาน์เตอร์หน้าออฟฟิศ)', '📄', false);
    },
    'gym.use': (a, m, s) => {                         // 🏋️ step onto a machine (or off it again)
      if (a.gym?.idx === s.idx) { standUp(a); markMe(a); return toast(a, 'พักจากเครื่องแล้ว', '🏋️'); }
      const M = D.GYM[s.k]; if (!M) return;
      const u = gymUsers[s.idx]; if (u && u !== a && u.ws && u.gym?.idx === s.idx) return toast(a, `${u.name} กำลังใช้เครื่องนี้อยู่`, M.icon, false);
      if (M.energy < 0 && a.energy < 8) return toast(a, 'เหนื่อยเกินไป ลองเล่นโยคะ หรือกินอะไรก่อนนะ', '😮‍💨', false);
      if (!((a.gymPass || 0) > now())) {     // 🎫 no day pass yet: buy one now
        if (!cd(a, 'gympass', 1500) || !pay(a, D.GYM_PASS.price)) return;
        a.gymPass = now() + D.GYM_PASS.hours * 3600e3; ledSweep(a, '🏋️ บัตรฟิตเนสรายวัน');
        toast(a, `ซื้อบัตรฟิตเนส ${money(D.GYM_PASS.price)} แล้ว ใช้ได้ ${D.GYM_PASS.hours} ชม.`, '🎫');
      }
      standUp(a); gymUsers[s.idx] = a; a.gym = { idx: s.idx, k: s.k, acc: 0 }; a.pose = 'gym'; place(a, s.x, s.y); sendRoster(); markMe(a);
      return toast(a, 'กดปุ่มใหญ่เล่นเกม เห็นผลไวขึ้นถึง 2 เท่า', M.icon);
    },
    'wish.toss': (a, m, s) => {                    // the wishing fountain: a 10 LC coin, a fortune, and once a day maybe 1,000 LC back
      const E = D.EGG, e = eggOf(a), d = dayKey(); if (e.d !== d) { e.d = d; e.wn = 0; e.ww = 0; }
      if (!cd(a, 'wish', 1200, true)) return;
      if (e.wn >= E.wishDay) return toast(a, `วันนี้โยนเหรียญครบ ${E.wishDay} ครั้งแล้ว น้ำพุขอพักก่อน พรุ่งนี้มาใหม่นะ`, '⛲', false);
      if (!pay(a, E.wishCost)) return;
      e.wn++; const win = !e.ww && Math.random() < 1 / E.wishOdds, f = pick(D.FORTUNES);
      if (win) { e.ww = 1; a.money += E.wishWin; a.earned += E.wishWin; stat(a, 'wishwin'); joy(a, 8); feed(`⛲✨ ${a.name} โยนเหรียญที่น้ำพุแล้วได้ ${money(E.wishWin)}!`); }
      markMe(a); send(a, { t: 'egg', k: 'wish', win: win ? E.wishWin : 0, f }); nxEv(a, 'wish');
      if (ev('rain')) setTimeout(() => a.ws && funEgg(a, 'wish_rain'), 600);
      if (e.wn >= Math.min(10, E.wishDay)) setTimeout(() => a.ws && funEgg(a, 'wish_10'), 1100);
      return;
    },
    'tome.take': (a, m, s) => {                    // 📕 a secret tome (server/tomes.js): order, weekly unlock, its own condition
      if (!cd(a, 'tome', 1500, true)) return;
      const r = TM.take(a, s.n, { h: hourNow(), rain: ev('rain'), dow: TM.thaiDow(now()) }, now(), town.tomeFirst);
      if (r.err) return toast(a, `✨ ${r.err}`, r.have ? '📕' : '✨', false);
      a.gems = (a.gems || 0) + TM.GEMS + (r.done ? TM.DONE_GEMS : 0); stat(a, 'tomes', a.tome.length, true); joy(a, 8);
      if (r.done) { a.frames = a.frames || []; if (!a.frames.includes(TM.DONE_FRAME)) a.frames.push(TM.DONE_FRAME); a.frame = TM.DONE_FRAME; }
      if (r.first) { town.bugsDirty = true; town.dirty = true; for (const p of online.values()) if (p !== a) toast(p, `📕 ${a.name} เป็นคนแรกที่เจอตำราลับเล่มที่ ${s.n + 1}!`, '🥇'); }
      const T = TM.TOMES[s.n];
      feed(r.done ? `🧠📕 ${a.name} ไขตำราลับครบทั้ง 10 เล่ม!` : r.first ? `📕✨ ${a.name} เป็นคนแรกของเมืองที่เจอตำรา "${T.name}"!` : `📕 ${a.name} เจอตำราลับเล่มที่ ${s.n + 1}`);
      markMe(a); send(a, { t: 'egg', k: 'tome', n: s.n, name: T.name, clue: T.clue, code: T.code, got: a.tome.length, gems: TM.GEMS + (r.done ? TM.DONE_GEMS : 0), first: r.first ? 1 : 0, done: r.done ? 1 : 0 });
      return;
    },
    'secret.read': (a, m, s) => {                  // one of the five little signs in the corners of town
      const E = D.EGG, e = eggOf(a);
      if (e.s.includes(s.n)) return toast(a, `🪧 "คุณเจอที่ลับแล้ว!" · ป้ายนี้คุณเจอไปแล้ว (${e.s.length}/5)`, '🪧', false);
      e.s.push(s.n); a.gems = (a.gems || 0) + E.secretGems; stat(a, 'secrets', e.s.length, true); joy(a, 6);
      let frame = false;
      if (e.s.length >= 5) { a.frames = a.frames || []; if (!a.frames.includes(E.secretFrame)) { a.frames.push(E.secretFrame); frame = true; } }
      feed(e.s.length >= 5 ? `🗺️ ${a.name} เจอที่ลับครบทั้ง 5 จุดในเมือง!` : `🪧 ${a.name} เจอที่ลับในเมือง! (${e.s.length}/5)`);
      markMe(a); send(a, { t: 'egg', k: 'secret', n: e.s.length, gems: E.secretGems, frame: frame ? D.FRAMES[E.secretFrame].name : '' });
      return;
    },
  };
};
