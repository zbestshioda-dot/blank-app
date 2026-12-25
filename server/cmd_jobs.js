'use strict';
// 💼 jobs, shifts, missions, study. What the page asks → who does it (how it works: server/cmd.js).
const D = require('./data'), GR = require('./gear'), GYMBEAT = require('./gymbeat'), TRASHRUN = require('./trashrun'), TX = require('./toxic'),
  WPAY = require('./workpay');
module.exports = town => {
  const {
    addItem, addXp, allJobs, apply, areaId, arrestAct, bailAct, begSpot, boost, cd, clamp, crimeAct, depressed, detAct, docAmb, earn, ghostGive, hCap,
    jobGame, jobPay, joy, markMe, misAct, money, nearPlayer, need, now, placeOrder, quest, rbAct, resign, riderAct, rint, rivalSpawn, send, sendRoster,
    shadowAct, shiftAct, standUp, stat, studyAct, toast, utAct, utCraft, workRow,
  } = town;
  return {
    'mine.hit': (a, m) => {   // ☠️ swing the pickaxe at a rock / ore in the toxic forest
      const n = a.tox?.nodes[+m.i]; if (!n || areaId(a) !== 'toxic' || a.down || Math.hypot(a.x - n.x, a.y - n.y) > TX.CFG.reach) return;
      if (!cd(a, 'mine', TX.CFG.hitMs, true)) return;
      const r = TX.hit(n, GR.level(a, 'pick'), a.energy); if (r.err) return toast(a, r.err, '⛏️', false);
      a.energy = Math.max(0, a.energy - r.energy * D.ENERGY_MUL); send(a, { t: 'tnode', i: n.i, hp: n.hp });
      if (r.broke) { stat(a, 'mined'); const g = Object.entries(r.got); for (const [k, q] of g) addItem(a, k, q);
        if (g.length) toast(a, 'ได้ ' + g.map(([k, q]) => `${D.ITEMS[k].icon}${D.ITEMS[k].name} x${q}`).join(' ') + (g.some(([k]) => k.startsWith('or_')) ? ' · ถลุงที่ 🔨 โรงช่าง' : ''), '⛏️'); }
      markMe(a); return;
    },
    minigame: (a, m) => {                      // (mini-games were removed from the game)
      return;
      const max = { math: 40, mail: 45, memo: 30 }[m.game]; if (!max) return;
      if (a.desk >= 0) {                    // students: just something to break the boredom (a little happiness, no money)
        if (!cd(a, 'minigame', 15000, true)) return;
        const sc = clamp(Math.floor(+m.score) || 0, 0, max); joy(a, sc >= 10 ? 4 : 2);
        return toast(a, `🎮 คะแนน ${sc} · หายเบื่อแล้ว ความสุข +${sc >= 10 ? 4 : 2}`, '🎮');
      }
      if (a.career !== 'office' || !(a.chair >= 0) || !cd(a, 'minigame', 15000, true)) return;
      const sc = clamp(Math.floor(+m.score) || 0, 0, max), day = D.dayAt(now());
      if (a.mgDay !== day) { a.mgDay = day; a.mgPaid = 0; }
      const bonus = Math.min(300 - a.mgPaid, Math.round(sc * 2 * jobPay(a)));
      joy(a, sc >= 10 ? 3 : 1);
      if (bonus > 0) { a.mgPaid += bonus; earn(a, bonus); return toast(a, `🎮 คะแนน ${sc} · โบนัส ${money(bonus)} ความสุข +${sc >= 10 ? 3 : 1}${a.mgPaid >= 300 ? ' (ครบโบนัสวันนี้แล้ว)' : ''}`, '🎮'); }
      return toast(a, `🎮 คะแนน ${sc} · ความสุขเพิ่มขึ้น (โบนัสเงินวันนี้ครบแล้ว)`, '🎮');
    },
    beg: (a, m) => {                           // beggars can sit down anywhere
      if (a.down || !need(a, 'beggar')) return;
      if (m.on === false || a.pose === 'beg') { if (a.pose === 'beg') { standUp(a); markMe(a); toast(a, 'เลิกนั่งขอทานแล้ว', '🥣'); } return; }
      if (depressed(a)) return toast(a, 'ไม่มีจิตใจจะทำอะไร...', '😞', false);
      standUp(a); a.pose = 'beg'; a.seat = null; if (now() - (a.begT || 0) > 60000) a.begAt = now() + rint(4, 8) * 1000; markMe(a); sendRoster();   // 🥣 the first coin always comes within seconds
      const m2 = begSpot(a);
      return toast(a, `นั่งขอทานตรงนี้แล้ว ${m2 >= 1.1 ? '— ทำเลดี คนผ่านเยอะ 👍' : m2 >= 0.9 ? '— คนผ่านพอสมควร' : '— ที่นี่คนผ่านน้อย ลองไปหน้าร้านหรือจัตุรัส'} (เดินเพื่อลุก)`, '🥣');
    },
    crime: (a, m) => crimeAct(a, m),
    arrest: (a, m) => arrestAct(a, m),
    bail: (a, m) => bailAct(a, m),
    shamanjoin: (a, m) => {   // 🧿 the black shaman walks the town pavements: at virtue -1000 he lets you become his apprentice
      if ((a.virtue || 0) > -1000) return toast(a, 'หมอผีไม่สนใจคุณ... (ต้องมีค่าความดี -1000)', '🧿', false);
      if (areaId(a) !== 'town' || a.y < 28.5 || a.y > 35.5 || a.x < 3 || a.x > 93) return toast(a, 'หมอผีอยู่ไกลเกินไป', '🧿', false);
      return apply(a, 'shaman');
    },
    ghostgive: (a, m) => ghostGive(a, m),
    'trashrun.end': (a, m) => {                  // the run is over (crashed or quit): pay for what was picked up, if it is plausible
      if (!a.run0 || a.career !== 'beggar' && !allJobs(a)) return;
      const sec = (now() - a.run0) / 1000; a.run0 = 0; a.runNext = now() + 15000;
      // plausibility, from how the run is built: at most 30 m/s, at most ~6 pieces of rubbish per 8 m row, one coin per row
      const n = k => clamp(Math.floor(+m[k] || 0), 0, 9999), cups = n('cups'), cans = n('cans'), bottles = n('bottles'), coins = n('coins'), dist = n('dist'), items = cups + cans + bottles + coins;
      const why = dist > sec * 31 + 40 ? `ระยะทาง ${dist} ม. เกินกว่าที่วิ่งได้ใน ${Math.round(sec)} วินาที` : items > dist * .8 + 8 ? `เก็บของ ${items} ชิ้น มากเกินกว่าที่มีบนถนน ${dist} ม.` : coins > dist / 8 + 2 ? `เหรียญ ${coins} เหรียญ มากเกินกว่าที่มีบนถนน ${dist} ม.` : '';
      if (why) { markMe(a); return toast(a, `⚠️ ผลการวิ่งผิดปกติ ไม่ได้รับเงิน: ${why} (ถ้าเล่นปกติแล้วเจอแบบนี้ กด 🐞 แจ้งบัคได้เลย)`, '⚠️', false); }
      const row = dist >= 100 ? workRow(a, 'beggar') : null, { raw, pay, record, bonus } = TRASHRUN.pay({ cups, cans, bottles, coins, dist }, boost(a, 'beggar') + WPAY.bonus(row), a.stats?.runBest || 0, jobPay(a));   // rules: server/trashrun.js
      if (pay > 0) earn(a, pay); addXp(a, Math.min(2, (cups + cans + bottles) / 25)); stat(a, 'trash', cups + cans + bottles); joy(a, 3); if (pay > 0) quest(a, 'job_beggar'); markMe(a);
      if (dist > (a.stats?.runBest || 0)) stat(a, 'runBest', dist, true);
      return toast(a, `🗑️ วิ่งได้ ${dist} ม. เก็บขยะ ${cups + cans + bottles} ชิ้น เหรียญ ${coins}${record ? ` · 🏆 สถิติใหม่! โบนัส ${money(bonus)}` : ''} · ขายได้ ${money(pay)}${raw > pay ? ` (เต็มเพดานต่อรอบ จากที่คิดได้ ${money(raw)})` : ''}${WPAY.bonus(row) ? ' · ' + WPAY.words(row) : ''}`, '♻️');
    },
    study: (a, m) => studyAct(a, m),
    questquit: (a, m) => {   // the ✕ on the quest chip: drop a lost-dog / thief case from anywhere
      if (!a.dogq || !cd(a, 'qquit', 800, true)) return;
      const th = a.dogq.kind === 'thief'; if (th) a.thiefNext = now() + D.THIEFQ.next; else a.dogNext = now() + D.DOGQ.next;
      a.dogq = null; markMe(a); return toast(a, th ? 'ยกเลิกเคสจับโจรแล้ว' : 'ยกเลิกเคสหมาหายแล้ว', 'ℹ️', false);
    },
    mission: (a, m) => misAct(a, m),
    docamb: (a, m) => docAmb(a),
    gymbeat: (a, m) => { const g = GYMBEAT.beat(a.pose === 'gym' ? a.gym : null, now(), m.miss); if (g) { a.gymB = GYMBEAT.best(a.gymB, a.gym.k, g.n); a.happy = Math.min(100, (a.happy ?? 80) + g.happy); if (!a.down) a.health = Math.min(hCap(a), a.health + g.health); if (D.GYM[a.gym.k]?.cap) a.gym.acc += g.acc; } return; },   // 🏋️ a tap on the beat (rules: server/gymbeat.js)
    det: (a, m) => detAct(a, m),
    ut: (a, m) => m.op === 'craft' ? utCraft(a, m.id) : utAct(a, m),
    shadow: (a, m) => shadowAct(a, m),
    rb: (a, m) => rbAct(a, m),
    rbseek: (a, m) => { if (a.career !== 'rider' && !allJobs(a)) return; if (a.rival || a.rb) return toast(a, 'มีไรเดอร์ส้มอยู่แล้ว ตามจุดสีส้มบนมินิแมพ', '🧡', false); if (now() < (a.rbSeekAt || 0)) return toast(a, `ยังไม่มีข่าว รออีก ${Math.ceil((a.rbSeekAt - now()) / 1000)} วินาที`, '⏳', false); a.rbSeekAt = now() + 60000; if (!rivalSpawn(a, 1)) toast(a, 'ออกไปข้างนอกในตัวเมืองก่อนนะ', '🏙️', false); return; },
    resign: (a, m) => resign(a),
    jg: (a, m) => jobGame(a, m),
    sh: (a, m) => shiftAct(a, m),
    alms_give: (a, m) => {                     // put food in a monk's bowl
      const o = nearPlayer(a, m.to, 5), id = String(m.item || ''), it = D.ITEMS[id];
      if (!o || o.career !== 'monk') return toast(a, 'เดินเข้าไปใกล้พระก่อน', '🙏', false);
      if (!it?.eat || !(a.inv[id] > 0)) return toast(a, 'ไม่มีอาหารชิ้นนี้ในกระเป๋า', '🎒', false);
      if (!cd(a, 'almsg', 8000)) return;
      addItem(a, id, -1); addItem(o, id, 1); joy(a, 6); a.bless = Math.min(Math.max(a.bless || 0, now()) + 10 * 60000, now() + 30 * 60000); stat(a, 'merit'); markMe(a); markMe(o);   // stacks up to 30 min, never forever
      if (cd(o, 'almsxp', 30000, true)) addXp(o, .3);
      send(a, { t: 'tfx', kind: 'pray' });
      toast(o, `🙏 ${a.name} ใส่บาตร ${it.icon}${it.name}`, '🙏');
      return toast(a, `🙏 ใส่บาตร ${it.icon}${it.name} ให้${o.name}แล้ว ได้บุญ ความสุขเพิ่ม และได้รับพร 10 นาที (รายได้ +5%)`, '🙏');
    },
    order: (a, m) => placeOrder(a, m),
    order_take: (a, m) => riderAct(a, m),
    order_drop: (a, m) => riderAct(a, m),
    order_deliver: (a, m) => riderAct(a, m),
    order_cancel: (a, m) => riderAct(a, m),
  };
};
