'use strict';
// 🏡 houses and land: buy, sell, rent, furnish, floors, yard, bed. A building or spot pressed ('type.action') → who does it (how it works: server/act.js).
const D = require('./data'), EER = require('./eerie'), FH = require('./freehome');
module.exports = town => {
  const {
    addItem, bedPos, cd, comfort, eCap, enLog, fbase, feed, goHome, hCap, homeUp, hourNow, houses, isAdmin, joy, lk, markMe, money, online, pay, plotGive, send,
    sleepCd, sleepWell, standUp, starterYard, teleport, tenants, toast,
  } = town;
  return {
    'house.buy house.rent': (a, m, s) => toast(a, 'บ้านแจกฟรีแล้ว ดูบ้านของคุณได้ที่คุณจิ๋ม สำนักงานอสังหาฯ (ทางเข้าหมู่บ้าน) 🏡', '🏡', false),
    'house.sell estate.sell': (a, m, s) => {
      if (!a.hown) return toast(a, 'คุณยังไม่มีบ้าน', '🏠', false);
      if (m.a === 'sell' && s.type !== 'estate' && houses[s.house] !== a) return toast(a, 'นี่ไม่ใช่บ้านของคุณ', '🔒', false);
      // 💎 special pieces (diamonds, gifts, crafted, dungeon coins, auction) are not sold back: they move to storage (a.keep) for the next house
      const spec = k => { const f = D.FURNITURE[fbase(k)]; return !!f && (f.gem || f.gift || f.craft || f.dgc || D.AUC_LOTS.includes(fbase(k))); };
      const kept = (a.furniture || []).filter(k => spec(k) && !(a.keep || []).includes(k));
      const freeGf = k => a.yfree && (k === 'gfield' || k === 'gfield#2');
      const back = Math.round(FH.sellBack(a) + (a.furniture || []).reduce((t, k) => t + (spec(k) || freeGf(k) ? 0 : D.FURNITURE[fbase(k)]?.price || 0) * 0.4, 0) + (a.yz || []).reduce((t, z, n) => t + D.YARD.price[n] * 0.5, 0));
      if (a.house >= 0 && houses[a.house] === a) { const r = D.roomAt(a.x, a.y), y = D.areaAt(a.x, a.y); if (r?.house === a.house || y?.yard && y.house === a.house) teleport(a, D.GATES.housing_in.x, D.GATES.housing_in.y); houses[a.house] = null; }
      for (const id of a.aq || []) addItem(a, id, 1); a.aq = [];   // the fish come back to the bag
      if (kept.length) a.keep = [...(a.keep || []), ...kept];
      a.hown = null; a.house = -1; a.furniture = []; a.hlv = 0; a.fpos = {}; a.yz = []; a.ycrops = {}; a.money += back; markMe(a); town.wdAt = 0;
      return toast(a, `ขายบ้านคืนโครงการได้ ${money(back)}${kept.length ? ` · เฟอร์นิเจอร์พิเศษ ${kept.length} ชิ้น (💎/ของรางวัล/คราฟต์) เก็บไว้ให้ ย้ายไปบ้านใหม่ได้` : ''}`, '🏠');
    },
    'estate.buy': (a, m, s) => {                    // buy a home from the agent: a size and a look; it stands in the village whenever you are online
      const T = D.HOME_TIERS[0], st = 0;   // 🏡 everyone starts in the free cabin, then upgrades
      if (a.hown) return toast(a, 'คุณมีบ้านแล้ว (ต่อเติมชั้นและขยายสวนได้ที่บ้าน)', '🏠', false);
      if (!pay(a, T.price)) return;
      a.hown = { style: st, tier: 0, lv: 1, paid: T.price }; a.furniture = (a.furniture || []).filter(k => !D.FURNITURE[fbase(k)]?.field); a.fpos = {}; a.ycrops = {};
      a.hlv = T.floors; a.yz = [0, 2].slice(0, T.zones); a.yfree = 0; starterYard(a);
      plotGive(a, true); markMe(a); town.wdAt = 0; joy(a, 20);
      feed(`🏠 ${a.name} ซื้อ${T.name}หลังใหม่!`);
      send(a, { t: 'share', k: 'house', name: T.name });   // 📤 offer the share card
      return toast(a, `ยินดีด้วย! ได้${T.name}แล้ว 🎉 บ้านของคุณจะตั้งอยู่ในหมู่บ้านตอนที่คุณออนไลน์ · กด "🏠 ไปบ้านฉัน" กับคุณจิ๋มได้เลย`, '🏠');
    },
    'estate.upgrade': (a, m, s) => {                // 🏡 next home level: a bigger, finer house outside (each step costs more)
      if (!a.hown) return toast(a, 'รับบ้านกระท่อมฟรีกับคุณจิ๋มก่อนนะ', '🏠', false);
      return homeUp(a, 'lv', 0, true);
    },
    'estate.style': (a, m, s) => toast(a, 'ตอนนี้เปลี่ยนเป็นระบบอัปเกรดบ้านแล้ว ดูได้ที่คุณจิ๋ม 🏡', '🏡', false),
    'estate.home': (a, m, s) => a.hown ? goHome(a) : toast(a, 'คุณยังไม่มีบ้าน ซื้อกับคุณจิ๋มได้เลย', '🏠', false),
    'estate.visit': (a, m, s) => { const o = online.get(+m.id); if (!o || !o.hown) return toast(a, 'ไม่พบบ้านของคนนี้ตอนนี้', '🏘️', false); return goHome(a, o); },
    'house.list house.rentout': (a, m, s) => {
      return toast(a, 'ระบบประกาศขาย/ปล่อยเช่าบ้านปิดแล้ว ตอนนี้ทุกคนซื้อบ้านของตัวเองได้ที่คุณจิ๋ม', '🏡', false);
      const p = Math.max(0, Math.floor(+m.price) || 0);
      if (m.a === 'list') { a.houseSale = Math.min(p, D.HOUSE_PRICES[s.house] * 4); toast(a, p ? `ประกาศขายบ้าน ${money(a.houseSale)}` : 'ยกเลิกประกาศขายแล้ว', '🪧'); }
      else { a.houseRent = Math.min(p, D.HOUSE_RENT[s.house] * 4); toast(a, p ? `ปล่อยเช่า ${money(a.houseRent)}/วัน (ระหว่างมีผู้เช่า คุณนอนบ้านนี้ไม่ได้)` : 'ยกเลิกปล่อยเช่าแล้ว', '🔑'); }
      markMe(a); town.wdAt = 0; return;
    },
    'house.furnish': (a, m, s) => {
      if (houses[s.house] !== a) return toast(a, 'นี่ไม่ใช่บ้านของคุณ', '🔒', false);
      const f = D.FURNITURE[m.item]; if (!f || f.gift || f.craft || f.nosale) return;
      if (a.furniture.includes(m.item)) return toast(a, `มี${f.name}แล้ว`, 'ℹ️', false);
      if (!pay(a, f.price)) return;
      a.furniture = [...a.furniture, m.item]; markMe(a); town.wdAt = 0;
      return toast(a, `ซื้อ ${f.icon}${f.name} ความสบาย +${f.comfort} (รวม ${comfort(a)})`, f.icon);
    },
    'yzone.unlock': (a, m, s) => {                    // home yard: open up one more zone of ground
      const i = s.idx; if (houses[i] !== a) return toast(a, 'เฉพาะเจ้าของบ้านเท่านั้นที่ขยายสวนได้', '🔒', false);
      return homeUp(a, 'zone', s.z, true);
    },
    'hstair.go hstair.build': (a, m, s) => {   // house floors: stairs up/down, and building the next floor
      const i = s.idx, o = houses[i], tn = tenants[i], master = isAdmin(a) && a.god?.doors;
      const to = s.down ? s.fl - 1 : s.fl + 1;
      if (m.a === 'build') {
        if (o !== a) return toast(a, 'ขยายบ้านได้เฉพาะเจ้าของบ้าน', '🔒', false);
        return homeUp(a, 'floor', 0, true);
      }
      if (!s.down) {
        if (!master && o !== a && !o) return toast(a, 'ขึ้นชั้นบนได้เฉพาะเจ้าของบ้านและเพื่อน', '🔒', false);
        if (!master && to > 1 + ((o && o.hlv) || 0)) return toast(a, o === a ? `ยังไม่มีชั้น ${to} — ต่อเติมได้ ${money(D.FLOOR_PRICE[to])}` : `บ้านหลังนี้ยังไม่มีชั้น ${to}`, '🏗️', false);
      }
      const r = D.floorRoom(i, to); if (!r) return;
      if (!cd(a, 'door', 800, true)) return;
      standUp(a);
      const st = D.STATIONS.find(x => x.type === 'hstair' && x.idx === i && x.fl === to && (s.down ? !x.down : x.down));
      return st ? teleport(a, st.x + (s.down ? (st.x < r.x + (r.fx || 0) + 7 ? 1.3 : -1.3) : -1.4), st.y - .1) : teleport(a, r.spawn.x, r.spawn.y);
    },
    'hbed.sleep': (a, m, s) => {
      const i = s.idx, sp = !!houses[i] && !tenants[i] && a.spouse?.login === lk(houses[i]), own = (houses[i] === a || sp) && !tenants[i], rent = tenants[i] === a;   // 💞 a spouse sleeps there like the owner
      if (!own && !rent) return toast(a, houses[i] === a ? 'บ้านนี้ปล่อยเช่าอยู่ คุณนอนไม่ได้' : 'นอนได้เฉพาะเจ้าของบ้านหรือผู้เช่า', '🔒', false);
      if (houses[i] && bedPos(houses[i]) === undefined) return toast(a, 'ยังไม่ได้วางเตียงในบ้าน วางเตียงก่อนถึงจะนอนได้ (🛋️ จัดบ้าน)', '🛏️', false);
      if (a.utilOff) return toast(a, 'ถูกตัดน้ำตัดไฟเพราะค้างค่าน้ำค่าไฟ! จ่ายบิลที่ธนาคารหรือในแอพมือถือก่อน', '🔌', false);
      if (!sleepCd(a)) return;
      const e = 50 + (own ? comfort(houses[i]) * 2 : 0);
      enLog(a, Math.min(eCap(a), a.energy + e) - a.energy, 'นอนที่บ้าน'); a.energy = Math.min(eCap(a), a.energy + e); a.health = Math.min(hCap(a), a.health + 5); sleepWell(a);
      a.usage = { sleep: (a.usage?.sleep || 0) + 1 }; joy(a, 6 + (own ? comfort(houses[i]) : 0));
      markMe(a);
      if (EER.at317(hourNow())) { const b = EER.busStop(D.STATIONS); if (b) { teleport(a, b.x, b.y + 1); return toast(a, EER.TXT.sleepwalk, '🚏'); } }   // 🌙 went to bed at 03:17: wakes up at the bus stop
      return toast(a, `นอนหลับสบาย พลังงาน +${e} หายง่วงแล้ว 😊`, '😴');
    },
  };
};
