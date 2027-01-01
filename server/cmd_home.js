'use strict';
// 🏡 home, yard and pets. What the page asks → who does it (how it works: server/cmd.js).
const BOX = require('./box'), BR = require('./breed'), COACH = require('./coach'), D = require('./data'), FARM = require('./farm'),
  HM = require('./homes'), HU = require('./homeup'), MR = require('./marry'), NBM = require('./newbie'), SHABU = require('./shabu');
const PLUSH = require('./plush');
module.exports = town => {
  const {
    FX0, PLOT_AREAS, YARD_FL, accounts, addItem, aqAct, areaId, blocks, brdMsg, canVisit, cd, clean, comfort, credit, dayKey, eCap, eatFeed, faceOf,
    fbase, feed, friendOf, furnOf, goHome, godInf, hidden, holdsHome, homeNear, homeUp, houses, impersonates, inOwnHome, isAdmin, isBed, joy, lk,
    markMe, money, nbDaily, nbEv, now, nxEv, online, pay, petBondLv, plotByArea, send, sendRoster, shabuPots, syncBed, teleport, toast, tourHint,
    turnOf, waterCrop, waterLeft, wedView, weekKey, ySprinkle, yardFarm, yardOpen,
  } = town;
  return {
    box: (a, m) => {                           // 📦 home storage box: only inside your own house, once crafted
      if (!(a.furniture || []).includes('cr_box')) return toast(a, 'ต้องมี 📦 กล่องเก็บของก่อน คราฟได้ที่ 🔨 โรงช่างคราฟ', '📦', false);
      const h = holdsHome(a); if (h < 0 || D.roomAt(a.x, a.y)?.house !== h) return toast(a, 'เปิดกล่องเก็บของได้เฉพาะในบ้านตัวเอง', '🏡', false);
      if (!cd(a, 'box', 250)) return;
      const r = BOX.move(a, m.a === 'take' ? 'take' : 'put', String(m.item || ''), m.n, D); if (!r.ok) return toast(a, r.msg, '📦', false);
      markMe(a); return toast(a, r.msg, '📦');
    },
    'nb.eggname': (a, m) => {                   // 🥚 name the newcomer's egg (the pet keeps the name)
      const e = NBM.isV2(a) && a.nb.egg; if (!e || e.h) return;
      const nm = clean(String(m.name ?? '').replace(/[\u0000-\u001f\u007f<>]/g, ''), 12); if (!nm) return;
      e.n = nm; a.sd = true; markMe(a); nbEv(a, 'eggname'); nxEv(a, 'eggname'); return;
    },
    brd: (a, m) => brdMsg(a, m),   // 🥚 pet breeding
    'nb.eggpet': (a, m) => {                    // 🤚 pat the egg
      if (!a.nb || !cd(a, 'eggpet', 800, true)) return;   // counts even with no egg yet (old path gets it at the end) or once it hatched: nobody gets stuck on this step
      const e = a.nb.egg; if (e && !e.h) { e.pat = (e.pat || 0) + 1; if (e.pat <= 5) { if (e.at) e.at = Math.max(now() + 60e3, e.at - 60e3); joy(a, 2); } if (COACH.hatchNow(a, e)) { e.at = now(); nbDaily(a); } a.sd = true; markMe(a); }   // 🧭 coach: the 6th pat hatches it
      nbEv(a, 'eggpet'); return;
    },
    'pet.leash': (a, m) => { if (!a.leash) return toast(a, 'ซื้อสายจูงได้ที่ร้านสัตว์เลี้ยง', '🦮', false); a.leashOn = a.leashOn ? 0 : 1; markMe(a); sendRoster(); return toast(a, a.leashOn ? 'ใส่สายจูงแล้ว' : 'ถอดสายจูงแล้ว', '🦮'); },
    'pet.name': (a, m) => {
      if (!(a.pets || []).includes(m.id)) return;
      const nm = clean(m.name, 12); if (nm && impersonates(nm)) return toast(a, 'ชื่อนี้ใช้ไม่ได้', '🐾', false);
      a.pnames = { ...(a.pnames || {}) }; if (nm) a.pnames[m.id] = nm; else delete a.pnames[m.id];
      markMe(a); sendRoster(); return toast(a, nm ? `ตั้งชื่อว่า "${nm}" แล้ว` : 'ลบชื่อแล้ว', '🐾');
    },
    'pet.call': (a, m) => {                                     // bring one out (or put it away with an empty id)
      if (m.id && !(a.pets || []).includes(m.id)) return;
      a.pet = m.id || ''; markMe(a); sendRoster();
      return toast(a, a.pet ? `เรียก${D.PETS[a.pet].icon}${D.PETS[a.pet].name}ออกมาแล้ว` : 'เก็บสัตว์เลี้ยงแล้ว', '🐾', false);
    },
    'pet.home': (a, m) => town.petHome(a, m),   // 🏠 a pet lives in the house (town_picker.js)
    homeact: (a, m) => {                        // 🏡 social housing: help water a friend's yard or dine together
      if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะทำกิจกรรมบ้านเพื่อนได้นะ', '🏡', false);
      if (!cd(a, 'homeact', 3000)) return;
      const i = plotByArea.get(areaId(a)), o = houses[i];
      if (!o || o === a) return toast(a, 'ต้องอยู่ในบ้านหรือสวนของเพื่อนก่อนนะ', '🏡', false);
      if (o.bh) return toast(a, 'เจ้าของบ้านไม่อยู่ตอนนี้ ไว้มาใหม่นะ', '🏡', false);
      if (blocks(o, a)) return toast(a, 'ทำกิจกรรมที่บ้านนี้ไม่ได้', '🚫', false);
      const dk = dayKey();
      if (m.op === 'water') {
        if (a.hwD !== dk) { a.hwD = dk; a.hwN = 0; }
        if (!waterLeft(a, dk)) return toast(a, 'วันนี้ช่วยรดน้ำสวนเพื่อนครบ 10 ครั้งแล้ว พรุ่งนี้มาใหม่นะ', '💧', false);
        const t = now();
        let watered = 0;
        for (const crop of Object.values(o.ycrops || {})) {
          if (Array.isArray(crop) && waterCrop(crop, t)) watered++;
        }
        if (!watered) return toast(a, `สวนของ ${o.name} ไม่มีผักที่ต้องรดน้ำตอนนี้`, '💧', false);
        a.hwN = (a.hwN || 0) + 1; a.sd = true; const pay0 = Math.min(150, watered * 15);
        credit(a, pay0); joy(a, 4); o.sd = true; town.wdAt = 0;
        if (friendOf(o, a)) MR.bondAdd(a, o, dk);
        markMe(a); if (o.ws) { markMe(o); toast(o, `💧 ${a.name} ช่วยรดน้ำผักในสวนของคุณ ${watered} ช่อง!`, '💧'); }
        return toast(a, `💧 ช่วยรดน้ำสวน ${o.name} ${watered} ช่อง! ได้น้ำใจ ${money(pay0)} · ความสุข +4`, '💧');
      }
      if (m.op === 'dine') {
        if (a.hdD !== dk) { a.hdD = dk; a.hdL = []; }
        if (!Array.isArray(a.hdL)) a.hdL = [];
        if (a.hdL.includes(lk(o))) return toast(a, `วันนี้กินข้าวบ้าน ${o.name} ไปแล้ว พรุ่งนี้ค่อยมาใหม่นะ`, '🍽️', false);
        a.hdL.push(lk(o)); a.sd = true;
        if (a.spouse?.login === lk(o) && o.spouse?.login === lk(a)) {
          send(a, wedView(a));
          if (o.ws) send(o, wedView(o));
        }
        const fe = eatFeed(a, 25, 'กินข้าวบ้านเพื่อน'), e0 = a.energy; a.energy = Math.min(eCap(a), (a.energy || 0) + 15); const gotE = Math.round(fe + a.energy - e0);
        joy(a, 8); if (friendOf(o, a)) MR.bondAdd(a, o, dk);
        markMe(a);
        if (o.ws && PLOT_AREAS[i].has(areaId(o))) { o.energy = Math.min(eCap(o), (o.energy || 0) + 10); joy(o, 6); markMe(o); toast(o, `🍽️ ${a.name} มานั่งกินข้าวด้วยกันที่บ้าน! พลังงาน +10 · ความสุข +6`, '🍽️'); }
        else if (o.ws) toast(o, `🍽️ ${a.name} แวะมาทานข้าวที่บ้านคุณ`, '🍽️');
        return toast(a, `🍽️ กินข้าวบ้าน ${o.name} อิ่มอร่อย! พลังงาน +${gotE}`, '🍽️');
      }
      return;
    },
    homelike: (a, m) => {                       // ❤️ like the home you are standing in (house contest)
      if (!cd(a, 'homelike', 1500)) return;
      const i = PLOT_AREAS.findIndex(set => set.has(areaId(a))), o = i >= 0 ? houses[i] : null;
      if (!o) return toast(a, 'ต้องอยู่ในบ้านหรือสวนของคนอื่นก่อนถึงจะกดถูกใจได้', '🏡', false);
      if (o.bh) return toast(a, `❤️ ถูกใจบ้านของ ${o.name} แล้ว`, '❤️');
      if (blocks(o, a) || blocks(a, o)) return;
      if (m.note !== undefined && (o.id !== m.host || !HM.compliments.includes(m.note) || hidden(o) || hidden(a) || a.guest || !canVisit(a, i))) return;
      const r = HM.like(o, a, { day: dayKey(), week: weekKey(), now: now() }); if (!r.ok) return toast(a, r.msg, '❤️', false);
      o.sd = true; town.dirty = true;
      if (!hidden(a) && !a.guest) HM.remember(o, dayKey(), 'visits', m.note);
      if (m.note) send(a, { t: 'homeSigned' });
      if (r.counted && o.ws) toast(o, `❤️ ${a.name} ถูกใจบ้านคุณ! (สัปดาห์นี้ ${o.hl.n} ❤️)`, '❤️');
      return toast(a, r.msg, '❤️');
    },
    homes: (a, m) => {                          // 🏡 phone app: homes open right now + this week's ranking
      const wk = weekKey();
      const i = plotByArea.get(areaId(a)), host = i == null ? null : houses[i];
      const visiting = host && host !== a && !host.bh && !a.guest && !hidden(a) && !hidden(host)
        && !blocks(host, a) && !blocks(a, host) && canVisit(a, i)
        && !(host.hl?.w === wk && host.hl.by?.[lk(a)] === dayKey());
      return send(a, { t: 'homes', book: a.homeBook || {}, host: visiting ? { id: host.id, name: host.name } : null, open: [...online.values()].filter(o => o.ws && o.hown && o.house >= 0 && !hidden(o) && !blocks(o, a)).map(o => ({ id: o.id, n: o.name, h: o.hl?.w === wk ? o.hl.n : 0, c: comfort(o), lv: HU.lvOf(o, D.HOME_LV), me: o === a ? 1 : 0 })).sort((x, y) => y.h - x.h),
        board: HM.board([...accounts.values()], wk, 10, o => ({ lv: HU.lvOf(o, D.HOME_LV), f: faceOf(o) })), prizes: HM.PRIZES, mine: a.hl?.w === wk ? a.hl.n : 0 });
    },
    wkrank: (a, m) => { if (cd(a, 'wkrank', 400, true)) town.wkRank(a); return; },   // 🗓️ the week's contests (town_ranks.js)
    hen: (a, m) => town.henOp(a, m),   // 🐔 hens and pickling jars at home
    gst: (a, m) => town.gvOp(a, m),   // 🌼 guests in the garden
    homevisit: (a, m) => { const o = online.get(+m.id); if (!o || !o.hown || hidden(o) || blocks(o, a)) return toast(a, 'ไม่พบบ้านของคนนี้ตอนนี้', '🏘️', false); return goHome(a, o); },
    petcare: (a, m) => {                        // 🐾 Companion Pet Bonding & Leveling (Lv.1-10)
      if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะดูแลสัตว์เลี้ยงได้', '🐾', false);
      const pid = m.id && (a.hpet || []).includes(m.id) ? m.id : a.pet;   // (or one that lives at home)
      if (!pid || !D.PETS[pid] || !(a.pets || []).includes(pid)) return toast(a, 'เรียกสัตว์เลี้ยงคู่หูออกมาเดินตามก่อนนะ', '🐾', false);
      if (!cd(a, 'petcare', 1000, true)) return;
      const CARE = { pat: { xp: 10, money: 0, gems: 0, nm: 'ลูบหัว', icon: '🖐️' }, feed: { xp: 25, money: 300, gems: 0, nm: 'ให้อาหารโปรด', icon: '🍖' }, play: { xp: 40, money: 0, gems: 2, nm: 'พาวิ่งเล่น', icon: '🎾' } };
      const act = Object.prototype.hasOwnProperty.call(CARE, String(m.op || '')) ? CARE[m.op] : null;
      if (!act) return;
      if (!a.petBond || typeof a.petBond !== 'object') a.petBond = {};
      const pb = a.petBond[pid] || (a.petBond[pid] = { xp: 0, d: {} });
      if (!pb.d || typeof pb.d !== 'object') pb.d = {};
      const dk = dayKey();
      if (!isAdmin(a) && pb.d[m.op] === dk) return toast(a, `วันนี้คุณ${act.nm}ให้สัตว์เลี้ยงไปแล้ว พรุ่งนี้ค่อยดูแลอีกนะ`, act.icon, false);
      if (act.money > 0 && !godInf(a) && (a.money || 0) < act.money) return toast(a, `เงินไม่พอ (ต้องใช้ ${money(act.money)})`, '💸', false);
      if (act.gems > 0 && !godInf(a) && (a.gems || 0) < act.gems) return toast(a, `เพชรไม่พอ (ต้องใช้ 💎${act.gems})`, '💎', false);
      if (act.money > 0 && !godInf(a)) a.money -= act.money;
      if (act.gems > 0 && !godInf(a)) a.gems -= act.gems;
      const oldLv = petBondLv(a, pid);
      pb.d[m.op] = dk;
      pb.xp = Math.min(900, (pb.xp || 0) + act.xp);
      const newLv = petBondLv(a, pid);
      joy(a, 6); a.sd = true; town.dirty = true; markMe(a);
      const pnm = a.pnames?.[pid] || D.PETS[pid].name;
      if (newLv > oldLv) {
        HM.remember(a, dk, 'pets', pnm, newLv);
        if (newLv === 10) feed(`🏆🐾 สัตว์เลี้ยงคู่หู «${pnm}» ของ ${a.name} เติบโตถึงระดับตำนาน Lv.10 แล้ว!`);
        return toast(a, newLv === BR.LV && BR.plain(D.PETS[pid]) ? `${pnm} สนิทเต็มเลเวล 10 แล้ว! พาไปผสมพันธุ์กับลุงทุ่งได้` : `✨ ${pnm} เลเวลอัปเป็น Lv.${newLv}! บัฟสัตว์เลี้ยงแรงขึ้นแล้ว!`, '🎉', true);
      }
      return toast(a, `${act.icon} ${act.nm}ให้ ${pnm} สำเร็จ! ความสนิท +${act.xp} (Lv.${newLv})`, '🐾');
    },
    aq: (a, m) => aqAct(a, m),
    plush: (a, m) => {                         // 🧸 a claw-machine toy: bag → home, home → bag
      if (!cd(a, 'plush', 250)) return;
      if (m.op === 'bag') { const id = PLUSH.bag(a, String(m.k || ''), D); if (!id) return; markMe(a); town.wdAt = 0; return toast(a, `${D.ITEMS[id].name}กลับเข้ากระเป๋าแล้ว`, '🧸'); }
      const r = PLUSH.home(a, String(m.id || ''), D); if (r.no === 'home') return toast(a, 'ต้องมีบ้านของตัวเองก่อน', '🏡', false); if (r.no === 'full') return toast(a, `วางตุ๊กตาไว้ที่บ้านได้ ${PLUSH.MAX} ตัว`, '🧸', false); if (!r.k) return;
      markMe(a); town.wdAt = 0; return toast(a, `ส่ง${D.ITEMS[m.id].name}ไปที่บ้านแล้ว วางบนเตียง โซฟา หรือโต๊ะได้`, '🧸');
    },
    decor: (a, m) => { a.decor = m.on && inOwnHome(a) ? 1 : 0; return; },
    homeup: (a, m) => { if (m.op !== 'go') return homeUp(a, String(m.op), m.z); if (!homeNear(a) || !a.hown) return; goHome(a); const y = inOwnHome(a) && D.YARDS[a.house]; return y && teleport(a, y.x + y.fx + 16, y.y + y.fy + 11.6); },   // 🏡 'go' = stand before your own front door and look at it
    yfarm: (a, m) => yardFarm(a, m),
    hstyle: (a, m) => {                        // put a floor / wallpaper you own on one storey of your house
      if (!a.hown) return toast(a, 'ต้องมีบ้านของตัวเองก่อน', '🏡', false);
      const fl = Math.round(+m.fl) || 1; if (fl < 1 || fl > 1 + (a.hlv || 0)) return;
      const cur = [...((a.hdeco || {})[fl] || ['fl_wood', 'cream'])];
      if (m.floor) { const d = D.HOME_FLOORS[m.floor]; if (!d || d.price && !(a.hfl || []).includes(m.floor)) return; cur[0] = m.floor; }
      if (m.wall) { const d = D.HOME_WALLS[m.wall]; if (!d || d.price && !(a.hwl || []).includes(m.wall)) return; cur[1] = m.wall; }
      a.hdeco = { ...(a.hdeco || {}), [fl]: cur }; a.sd = true; markMe(a); town.wdAt = 0; return;
    },
    hplace: (a, m) => {                        // arrange your own furniture: put a piece on a floor of your house, or put it away
      const i = a.house; if (i < 0 || houses[i] !== a) return toast(a, 'ต้องมีบ้านของตัวเองก่อน', '🏡', false);
      const k = String(m.k || ''); if (!furnOf(a).includes(k)) return;
      a.fpos = { ...(a.fpos || {}) };
      const fd = D.FURNITURE[fbase(k)];
      if (m.del) {                          // throw away a spare partition piece for half its price back
        if (!fd?.multi || !a.furniture.includes(k)) return;
        const back = a.yfree && (k === 'gfield' || k === 'gfield#2') || FARM.isDug(k) ? 0 : Math.round(fd.price / 2);   // ⛏️ dug soil was free
        a.furniture = a.furniture.filter(x => x !== k); delete a.fpos[k]; if (a.ycrops) delete a.ycrops[k]; if (back) credit(a, back);
        toast(a, back ? `ขาย${fd.name}คืน ได้ ${money(back)}` : `นำ${fd.name} (ชุดแจกฟรี) ออกแล้ว`, '♻️');
      } else if (m.store) { a.fpos[k] = [0]; if (k === 'sbed' || isBed(k)) syncBed(a); if (fd?.tile) { if (a.ycrops) delete a.ycrops[k]; } else toast(a, `เก็บ${fd?.name || ''}เข้าคลังแล้ว`, '📦'); }   // save-ok (putting a piece away, as before)
      else {
        const fl = Math.round(+m.fl) || 1, x = +m.x, y = +m.y;
        if (fl === YARD_FL) {                 // out in the yard: only on ground that has been unlocked
          if (!require('./dig').onYard(x, y, D.YARD)) return toast(a, 'วางตรงนี้ไม่ได้', '⚠️', false);
          if (fd?.tile) {                     // soil tiles sit on the grid, one per cell, and join up with their neighbours
            const cx = Math.floor(x), cy = Math.round(y) - 1;
            if (!yardOpen(a, D.yardZone(cx + .5, cy + .5))) return toast(a, 'พื้นที่นี้ยังไม่ได้ปลดล็อก', '🔒', false);
            if (Object.entries(a.fpos).some(([o, p]) => o !== k && p[0] === YARD_FL && D.FURNITURE[fbase(o)]?.sprk && Math.floor(p[1]) === cx && Math.round(p[2]) - 1 === cy)) return toast(a, 'ช่องนี้มีสปริงเกลอร์อยู่', '💦', false);
            if (Object.entries(a.fpos).some(([o, p]) => o !== k && p[0] === YARD_FL && D.FURNITURE[fbase(o)]?.tile && Math.floor(p[1]) === cx && Math.round(p[2]) - 1 === cy)) return toast(a, 'ช่องนี้มีแปลงดินแล้ว', '🟫', false);
            a.fpos[k] = [fl, cx + .5, cy + 1]; markMe(a); town.wdAt = 0; return;
          }
          if (!yardOpen(a, D.yardZone(x, y))) return toast(a, 'พื้นที่นี้ยังไม่ได้ปลดล็อก', '🔒', false);
          if (fd?.sprk) {                     // sprinklers sit on a grid cell between the soil and water the cells around them
            const cx = Math.floor(x), cy = Math.round(y) - 1;
            if (Object.entries(a.fpos).some(([o, p]) => o !== k && p[0] === YARD_FL && (D.FURNITURE[fbase(o)]?.tile || D.FURNITURE[fbase(o)]?.sprk) && Math.floor(p[1]) === cx && Math.round(p[2]) - 1 === cy)) return toast(a, 'ช่องนี้มีของวางอยู่แล้ว', '💦', false);
            a.fpos[k] = [fl, cx + .5, cy + 1];
            const n = ySprinkle(a); if (n) toast(a, `สปริงเกลอร์รดน้ำผักให้แล้ว ${n} ช่อง 💦`, '💦');
            markMe(a); town.wdAt = 0; return;
          }
        } else if (fl < 1 || fl > 1 + (a.hlv || 0)) return toast(a, 'วางตรงนี้ไม่ได้', '⚠️', false);
        else { const R = D.houseRect(HU.lvOf(a, D.HOME_LV));   // 🏡 every floor grows with the home level
          if (!(x >= R.x0 + .7 && x <= R.x1 - .7 && y >= R.y0 + 1.2 && y <= 9.5)) return toast(a, 'ตรงนี้ยังไม่ได้ขยาย · อัปเกรดบ้านที่คุณจิ๋มเพื่อขยายห้อง', '⚠️', false); }
        a.fpos[k] = [fl, Math.round(x * 20) / 20, Math.round(y * 20) / 20, turnOf(fd, m.flip)]; nxEv(a, 'hplace'); tourHint(a, 'hplace');
        if (k === 'sbed' || isBed(k)) syncBed(a);
      }
      markMe(a); town.wdAt = 0; return;
    },
    shabu: (a, m) => {                         // 🍲 shabu pot: op look / start / add / eat (anywhere inside that home or its yard)
      const h = D.areaAt(a.x, a.y)?.house; if (!(h >= 0) || !houses[h]) return toast(a, 'เข้าไปในบ้านก่อนนะ', '🍲', false);
      const t = now(), potOut = p => p && SHABU.live(p, t) ? { by: p.by, until: p.until, add: p.add, ate: p.ate } : null;
      const tell = () => { const msg = { t: 'shabu', h, mine: houses[h] === a ? 1 : 0, pot: potOut(shabuPots.get(h)) }; for (const o of online.values()) if (o.ws && D.areaAt(o.x, o.y)?.house === h) send(o, { ...msg, mine: houses[h] === o ? 1 : 0 }); };
      if (m.op === 'look') return send(a, { t: 'shabu', h, mine: houses[h] === a ? 1 : 0, pot: potOut(shabuPots.get(h)) });
      if (!cd(a, 'shabu', 800, true)) return;
      let r;
      if (m.op === 'start') { r = SHABU.start(shabuPots, h, a, houses[h] === a, t); if (!r.err) { pay(a, r.cost); markMe(a); toast(a, '🍲 ตั้งหม้อแล้ว! ชวนเพื่อนในบ้านใส่วัตถุดิบ (10 นาที)', '🍲'); } }
      else if (m.op === 'add') { const id = String(m.id || ''); r = SHABU.add(shabuPots.get(h), a, id, D.ITEMS[id], (a.inv || {})[id] || 0, t); if (!r.err) { addItem(a, id, -1); markMe(a); toast(a, `🥢 ใส่${D.ITEMS[id].name}ลงหม้อแล้ว`, '🍲'); } }
      else if (m.op === 'eat') { r = SHABU.eat(shabuPots.get(h), a, t); if (!r.err) { const c = SHABU.boost(a, r.gain, t); joy(a, 5); markMe(a); FX0(a, 'pick'); toast(a, `😋 อร่อย! เพดานพลังงาน +${c}⚡ นาน 30 นาที (${r.n} คนช่วยกันใส่)`, '🍲'); } }
      else return;
      if (r.err) return toast(a, r.err, '🍲', false);
      return tell();
    },
  };
};
