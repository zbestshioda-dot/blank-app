'use strict';
// 🚶 moving about, vehicles, what is in your hand and bag. What the page asks → who does it (how it works: server/cmd.js).
const CRIME = require('./crime'), D = require('./data'), HOLD = require('./hold'), NBM = require('./newbie'), VP = require('./vpaint'),
  WWRIDE = require('./wwride');
module.exports = town => {
  const {
    EMOJIS, ST, UMB, addItem, areaId, bots, cd, cleanText, dist, enterRoom, ev, exitRoom, fbKick, flingOff, goHome, hasLic, hasUmb, hatchEgg, hopOff,
    inJail, joy, markMe, money, moveCap, nbEv, now, online, passengersOf, pay, place, presenceChanged, rideOff, riding, send, sendRoster, specChanged,
    standNear, standUp, taxiCall, teleport, toast, umbNpc, useItem, wwIn, znIn,
  } = town;
  return {
    kick: (a, m) => fbKick(a, m),
    rideoff: (a, m) => { if (a.fun) { rideOff(a); markMe(a); } return; },
    hold: (a, m) => { if (!cd(a, 'hold', 250, true) || !HOLD.hold(a, m, D.ITEMS)) return; markMe(a); sendRoster(); return; },   // ✋ an item from the bag in the hand (everyone sees it)
    umbcol: (a, m) => { if (!hasUmb(a) || !(m.c >= 0 && m.c < 6) || !cd(a, 'umbcol', 1000)) return; a.umbc = m.c | 0; markMe(a); sendRoster(); return toast(a, '🎨 เปลี่ยนสีร่มแล้ว', '☂️'); },
    umbbuy: (a, m) => {                         // buying from the umbrella man (only while he is in the square)
      const n = umbNpc(); if (!n || areaId(a) !== n.area || dist(a, n) > 3.5) return toast(a, 'เดินเข้าไปใกล้ลุงชัยอีกนิด', '☂️', false);
      if (!ev('rain')) return toast(a, 'ลุงชัยเก็บร้านแล้ว รอฝนตกครั้งหน้านะ', '☂️', false);
      if (CRIME.refuses(a, 'buy')) return toast(a, 'ลุงไม่ขายให้โจรหรอก ไปทำความดีมาก่อนเถอะ', '🦹', false);
      if (hasUmb(a)) return toast(a, 'มีร่มอยู่ในกระเป๋าแล้ว ใช้ได้ตลอด ไม่ต้องซื้อเพิ่ม', '☂️', false);
      if (!pay(a, UMB.price)) return;
      if (m.c >= 0 && m.c < 6) a.umbc = m.c | 0;   // 🎨 the colour picked at uncle Chai's
      addItem(a, 'umbrella', 1); markMe(a); sendRoster();
      return toast(a, `ซื้อ ☂️ร่มกันฝน ${money(UMB.price)} · กางให้เองตอนฝนตกข้างนอก ไม่เปียก ไม่เป็นหวัด`, '☂️');
    },
    enter: (a, m) => enterRoom(a, m),
    exit: (a, m) => exitRoom(a),
    toss: (a, m) => {                          // 🗑️ throw items away from the bag
      const it = D.ITEMS[m.item], have = a.inv?.[m.item] || 0, n = Math.min(have, Math.max(1, Math.floor(+m.n) || 1)); if (!it || !have || !cd(a, 'toss', 300)) return;
      addItem(a, m.item, -n); markMe(a); return toast(a, `🗑️ ทิ้ง ${it.icon || ''}${it.name} ${n} ชิ้นแล้ว`, '🗑️');
    },
    use: (a, m) => D.ITEMS[m.item]?.egg ? (cd(a, 'use', 600) && hatchEgg(a, m.item)) : useItem(a, m.item),
    pn: (a, m) => { a.pn = String(m.k || '').slice(0, 24); return; },   // the window that is open (its name only): for an admin who follows this player
    spec: (a, m) => { const id = Math.trunc(+m.id) || 0; if (a.specOn !== id) { a.specOn = id; specChanged(); } return; },
    rest: (a, m) => {
      if (a.down) return;
      if (riding(a) && passengersOf(a).length) return flingOff(a);   // 🤸 the driver's rest button flings passengers off
      if (m.on === false) { if (a.pose === 'rest') { a.pose = null; sendRoster(); markMe(a); } return; }
      standUp(a); a.pose = 'rest'; markMe(a); sendRoster();
      return toast(a, 'นั่งพักหลับตา ช่วยแก้ง่วง · อยากได้พลังงานและเลือดคืน ไปเล่นสวนสนุก 🎡 หรือนอนที่เตียงในบ้าน 🛏️ · เดินเพื่อลุก', '😌');
    },
    run: (a, m) => {
      const on = !!m.on && a.energy > D.RUN.minEnergy;
      if (m.on && !on) toast(a, 'เหนื่อยเกินไป วิ่งไม่ไหว พักหรือกินอะไรก่อน', '🥵', false);
      if (a.run && !on) a.runT = now();        // moves already in flight were sent at running speed
      a.run = on; return markMe(a);
    },
    afk: (a, m) => { const on = !!m.on; if (a.afk !== on) { a.afk = on; presenceChanged(a); } return; },
    emo: (a, m) => {                           // an emoji over your head for everyone nearby
      const e = EMOJIS.includes(m.e) ? m.e : null; if (!e || !cd(a, 'emo', 1500, true)) return;
      const msg = { t: 'emo', id: a.id, e }, here = areaId(a);
      let near = 0; for (const o of online.values()) if (areaId(o) === here && dist(o, a) <= 16) { send(o, msg); if (o !== a && dist(o, a) <= 8) near++; }
      if (near || bots().some(n => n.area === here && dist(n, a) <= 8)) nbEv(a, 'social');   // the town's AI folk count too (a quiet server must not block a newcomer)
      if (a.afk) { a.afk = false; presenceChanged(a); }
      return;
    },
    rescue: (a, m) => {                          // 🆘 the player is stuck (can't walk, nothing responds): clear what pins them and take them to the town square
      if (inJail(a)) return toast(a, 'อยู่ในห้องขัง ออกไม่ได้จนกว่าจะพ้นโทษ', '🚔', false);
      if (a.down) return toast(a, 'คุณหมดสติอยู่ รอหมอหรือรอฟื้นก่อน', '💤', false);
      if (!cd(a, 'rescue', 60000)) return;
      if (a.pass) hopOff(a); if (a.fun) rideOff(a); a.ride = ''; a.cast = null; a.fixId = 0;
      const g = D.GATES.town_from_housing; console.log(`[rescue] ${a.name} from ${a.x.toFixed(1)},${a.y.toFixed(1)} (${areaId(a) || '-'})`);
      teleport(a, g.x, g.y); sendRoster();
      return toast(a, 'พากลับเข้าเมืองแล้ว 🏙️ ถ้ายังติดอยู่ แจ้งบั๊กอีกครั้งได้เลย', '🆘');
    },
    unstick: (a, m) => {                         // the client could not walk for a while: drop anything that pins the player, resync the position
      if (!cd(a, 'unstick', 3000, true)) return;
      if (a.cast) a.cast = null; if (a.pose && a.pose !== 'jail' && !a.down) standUp(a);
      if (D.blocked(a.x, a.y)) { const n = standNear(areaId(a), a.x, a.y); if (n) { a.x = n[0]; a.y = n[1]; } }
      console.log(`[unstick] ${a.name} at ${a.x.toFixed(1)},${a.y.toFixed(1)} ${cleanText(m.why || '', 160)}`);
      place(a, a.x, a.y); markMe(a); return;
    },
    transit: (a, m) => {                        // 🏍️ Win Motorsai / 🚌 Bus 99 Fast Travel (5-10 LC, free for Day-1 newcomers)
      if (a.down || inJail(a) || a.hgI != null) return toast(a, 'ตอนนี้เดินทางไม่ได้', '🚫', false);
      if (!cd(a, 'transit', 3000)) return;
      const from = ST[m.from], home = m.to === 'home', to = home ? from : ST[m.to];
      if (!from || from.type !== 'transit' || !to || to.type !== 'transit' || (!home && from === to)) return;
      if (areaId(a) !== from.area || Math.hypot(a.x - from.x, a.y - from.y) > (from.r || 1.9) + 1.5) return toast(a, 'เดินเข้าไปใกล้จุดวิน/ป้ายรถเมล์ก่อน', '📍', false);
      if (home && !a.hown) return toast(a, 'คุณยังไม่มีบ้าน', '🏠', false);
      if (home && (wwIn(a) || znIn(a))) return toast(a, 'คุณเข้าร่วมกิจกรรมอยู่ กลับบ้านไม่ได้จนกว่าจะจบ!', '🚫', false);
      const freeNb = NBM.isV2(a) && !a.nb?.done;
      const fee = freeNb ? 0 : (from.fee || 5);
      if (fee > 0 && !pay(a, fee)) return;
      if (home) { standUp(a); if (a.ride) a.ride = ''; toast(a, `${from.icon} ${from.kind === 'win' ? 'วินมอไซค์' : 'รถเมล์สาย 99'}ส่งถึงบ้านแล้ว! ${fee ? `(ค่าโดยสาร ${money(fee)})` : '(ฟรีสำหรับมือใหม่!)'}`, from.icon); return goHome(a, a); }   // 🏠 the only ride home now (the HUD button is gone)
      standUp(a); if (a.ride) a.ride = '';
      teleport(a, to.x, to.y); markMe(a); sendRoster();
      return toast(a, `${from.icon} นั่ง${from.kind === 'win' ? 'วินมอไซค์' : 'รถเมล์สาย 99'}มาถึง ${to.label} แล้ว! ${fee ? `(ค่าโดยสาร ${money(fee)})` : '(ฟรีสำหรับมือใหม่!)'}`, from.icon);
    },
    gohome: (a, m) => { if (a.down) return toast(a, 'หมดสติอยู่ กลับบ้านไม่ได้', '🏥', false); if (inJail(a)) return toast(a, 'ติดคุกอยู่ กลับบ้านไม่ได้', '🔒', false); if (areaId(a) === 'haunt' || String(areaId(a) || '').startsWith('r_haunt')) return toast(a, 'อยู่ในบ้านผีสิง วาร์ปกลับไม่ได้!', '👻', false); return toast(a, 'กลับบ้านได้ที่วินมอไซค์ 🏍️ หรือป้ายรถเมล์ 🚌', '🏠', false); },   // (old clients: the free warp home is gone)
    hopoff: (a, m) => { if (a.pass) hopOff(a); return; },
    wheelie: (a, m) => {                        // pop a wheelie on your bike (just for show, and a little fun)
      const v = riding(a); if (!v || v.kind !== 'moto' || v.mount || a.ride === 'escoot' || !cd(a, 'whl', 1800, true)) return;
      for (const o of online.values()) if (o.ws && dist(o, a) < 30) send(o, { t: 'whl', id: a.id });
      if (cd(a, 'whlJoy', 20000, true)) joy(a, 1);
      return;
    },
    ride: (a, m) => {                           // get on / off one of your vehicles
      const k = String(m.v || '');
      if (!k || a.ride === k && !m.on) { if (D.VEHICLES[a.ride]?.fly && D.blocked(a.x, a.y)) return toast(a, 'หาที่โล่งลงจอดก่อน 🚁', '🚁', false); a.ride = ''; }
      else {
        const v = D.VEHICLES[k]; if (!v || !(a.vehicles || []).includes(k)) return;
        if (a.cast) return toast(a, 'เก็บเบ็ดก่อนถึงจะขึ้นรถได้', '🎣', false);
        if (areaId(a) === 'toxic') return toast(a, '⛏️ ในเหมืองป่าพิษห้ามใช้พาหนะ เดินเท่านั้น', '⛏️', false);
        { const w = WWRIDE.rideBlock(town.ww, a.id); if (w) return toast(a, w, '🐺', false); }
        if (a.pass) hopOff(a);
        if (v.license && !hasLic(a, v.license)) return send(a, { t: 'needlic', why: `ขับ${v.name}` });
        a.ride = k;
      }
      a.mvb = moveCap(a); markMe(a); return sendRoster();
    },
    vpaint: (a, m) => {                         // 🎨 paint one of your vehicles (server/vpaint.js)
      const k = String(m.v || ''), sh = ST.paintshop; if (areaId(a) !== sh.area) return toast(a, 'ทำสีรถได้ที่อู่ช่างเปี๊ยกเท่านั้น', '🎨', false);
      const e = VP.paint(a, k, m.h, pay); if (e) return toast(a, e, '🎨', false);
      a.sd = true; markMe(a); sendRoster(); return toast(a, `🎨 ทำสี ${D.VEHICLES[k]?.name || ''} เสร็จแล้ว! (${money(VP.COST)})`, '🎨');
    },
    taxi: (a, m) => taxiCall(a, m),
  };
};
