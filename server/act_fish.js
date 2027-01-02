'use strict';
// 🎣 fishing: rods, casting, the fight, letting fish go. A building or spot pressed ('type.action') → who does it (how it works: server/act.js).
const COACH = require('./coach'), D = require('./data'), EER = require('./eerie'), FISHF = require('./fishfight'), GR = require('./gear'), HOLD = require('./hold'),
  NBM = require('./newbie');
module.exports = town => {
  const {
    addItem, addVirtue, cd, dayKey, eqSweep, fishLv, giveCatch, hourNow, joy, legendRoll, markMe, money, nbEv, now, pay, rareRoll, rareSense, riding, rint, rnd, rodOf,
    rollFish, send, sendRoster, spend, stat, toast,
  } = town;
  return {
    'pier.release merit.release': (a, m, s) => {                   // 🙏 let a fish go in the temple's lotus pond: merit = better fishing luck for a while
      if (s.pool !== 'temple' && s.type !== 'merit') return toast(a, 'ปล่อยปลาทำบุญได้ที่สระบัวในวัดเท่านั้น', '🙏', false);
      const id = m.item, it = D.ITEMS[id];
      if (it?.kind !== 'fish' || !(a.inv[id] > 0)) return toast(a, 'ไม่มีปลาตัวนี้ในกระเป๋า', '⚠️', false);
      if (!cd(a, 'release', 800)) return;
      const t = now(), mins = Math.min(60, Math.max(2, Math.round(it.base / 10)));
      addItem(a, id, -1); a.merit = Math.min(t + 3 * 3600e3, Math.max(a.merit || 0, t) + mins * 60e3);
      stat(a, 'merit'); a.sd = true; markMe(a);
      if (a.vRel?.d !== dayKey()) a.vRel = { d: dayKey(), n: 0 };   // 😇 releasing fish also raises virtue: +2 a fish, up to +50 a day
      const vg = Math.min(2, 50 - a.vRel.n); if (vg > 0) { a.vRel.n += vg; addVirtue(a, vg); sendRoster(); }
      setTimeout(() => { const s = EER.merit(hourNow(), a.name); if (s) toast(a, s, '🕯️', false); }, 1800);   // 🌙 at night the merit goes to... you
      return toast(a, `🙏 ปล่อย ${it.icon}${it.name} คืนสระบัว ได้บุญ +${mins} นาที${vg > 0 ? ` · ความดี +${vg}` : ' · ความดีวันนี้เต็มแล้ว'} · โชคปลาหายากดีขึ้น (เหลือ ${Math.ceil((a.merit - t) / 60e3)} นาที)`, '🙏');
    },
    'fishclub.rod staff.rod': (a, m, s) => {                 // buy a rod (it goes into the bag and into your hand)
      const id = D.RODS[m.rod] ? m.rod : 'bamboo', r = D.RODS[id];
      a.rods = a.rods || [];
      if (a.rods.includes(id)) return toast(a, `คุณมี${r.name}แล้ว`, 'ℹ️', false);
      if (!pay(a, r.price)) return;
      a.rods.push(id); a.rodEq = id; a.rod = 1; markMe(a); eqSweep(a); joy(a, 4); nbEv(a, 'rod');
      return toast(a, `ได้${r.icon}${r.name}แล้ว! ถือไว้ในมือแล้ว · เดินไปริมน้ำที่ไหนก็ได้ (ทะเลสาบ บ่อ ทะเล) แล้วกดปุ่มใหญ่เพื่อเหวี่ยงเบ็ด`, '🎣');
    },
    'pier.cast': (a, m, s) => {                    // cast from the water's edge (the big button); the float lands a couple of tiles out
      if (!rodOf(a)) return toast(a, `ต้องมีเบ็ดตกปลาก่อน — ซื้อได้ที่สมาคมประมง (เริ่ม ${money(D.RODS.bamboo.price)})`, '🎣', false);
      if (a.cast) return;
      if (riding(a)) return toast(a, 'ลงจากรถก่อนถึงจะตกปลาได้', '🎣', false);
      if (HOLD.onHead(a)) return toast(a, HOLD.HEAD_MSG, '🎣', false);
      if (!spend(a, 8)) return;
      const f1 = NBM.easyFish(a) || COACH.on(a), bite = now() + (f1 ? rnd(2000, 3000) : rnd(2500, 7000) / Math.sqrt(rodOf(a).luck)), r = rodOf(a);   // 🌱 a newcomer's first fish bites fast and waits long
      if (f1) NBM.mark(a, 'cast', now());
      a.cast = { state: 'wait', ch: hourNow(), bite, win: FISHF.win(r, fishLv(a), f1), st: s.id, pool: s.pool, x: a.x, y: a.y }; if (!f1) rareSense(a, a.cast); markMe(a);
      return;
    },
    'pier.reel pier.hook': (a, m, s) => {   // strike: too early (only a nibble) scares the fish, inside the bite window hooks it and the fight starts
      const c = a.cast; if (!c) return;
      if (c.state === 'wait' && NBM.firstFish(a)) {
        if (NBM.mark(a, 'early', now())) a.sd = true;
        return;
      }
      if (c.state === 'wait') { c.bite = Math.max(c.bite, now() + 1500); markMe(a); return toast(a, 'ยังไม่ใช่! ทุ่นแค่ไหว รอให้ทุ่นจมก่อนค่อยตวัด', '⏳', false); }
      if (c.state !== 'bite') return;
      const id = NBM.firstFish(a) ? NBM.pickFirst(D.FISH[c.pool] || D.FISH.lake, D.ITEMS) : legendRoll(a, c) || rareRoll(a, c) || rollFish(a, c.pool) || (NBM.easyFish(a) ? (D.FISH[c.pool] || D.FISH.lake).filter(([i]) => i).sort((x, y) => y[1] - x[1])[0]?.[0] : null), it = id ? D.ITEMS[id] : null, rar = it ? it.rar || 1 : 0, r = rodOf(a) || D.RODS.bamboo;
      if (NBM.firstFish(a)) NBM.mark(a, 'hook', now());
      c.state = 'fight'; c.fish = id; c.t0 = now(); c.fight = FISHF.fight(r, fishLv(a), rar, it?.base || 0, !!NBM.easyFish(a), rint(1, 1e9), GR.bonus(GR.level(a, 'reel'))); c.min = c.fight.min;
      markMe(a); return send(a, { t: 'hooked', fight: { ...c.fight, guide: !!NBM.firstFish(a), easy: !!NBM.easyFish(a) } });
    },
    'pier.land': (a, m, s) => {                     // the fish was played out and lifted at the right moment
      const c = a.cast; if (!c || c.state !== 'fight') return;
      if (now() - c.t0 < c.min && !NBM.easyFish(a)) { a.cast = null; markMe(a); return toast(a, 'ดึงแรงเกินไป ปลาหลุด!', '💨', false); }
      a.cast = null; return giveCatch(a, c.fish);
    },
    'pier.lose': (a, m, s) => {                     // the line snapped, the fish ran off with it or the hook slipped
      if (!a.cast) return;
      if (a.cast.state === 'fight' && NBM.easyFish(a) && m.why !== 'cancel') { const f = a.cast.fish; a.cast = null; return giveCatch(a, f); }   // 🌱 the first 3 fish never get away
      const L = a.cast.state === 'fight' && m.why !== 'cancel' && D.ITEMS[a.cast.fish]?.rar === 6 && a.cast.fish, why = L ? `🔱 นั่นมัน${D.ITEMS[L].name}! สายรั้งไม่อยู่ ${rodOf(a)?.luck < 2.4 ? 'ต้องใช้เบ็ดทองคำขึ้นไปกับรอกดีๆ' : 'พรุ่งนี้เวลาเดิมมาแก้มือได้'}` : FISHF.loseMsg(m.why);
      a.cast = null; markMe(a); return toast(a, why, '🎣', false);
    },
  };
};
