'use strict';
// 💰 money: markets, bank, cards, auction, stalls, gems (never the real-money top-up: that stays in index.js). What the page asks → who does it (how it works: server/cmd.js).
const AU = require('./auction'), D = require('./data'), MKT = require('./market'), SF = require('./safety'), STL = require('./stalls');
module.exports = town => {
  const {
    ADS, ADS_GAME, GEM_DAY, GEM_RATE, accounts, aucView, bankOp, cardClaim, cd, cleanText, credit, dayKey, donate, eCap, enLog, faceOf, feed, gachaOp,
    godInf, joy, ledAdd, ledSweep, lk, lottoOp, markMe, mkt, money, nmOp, now, online, paperView, passOp, pay, payBills, placeMarketOrder, send,
    sendRoster, sponOp, stallOp, stallView, stalls, stat, stockTrade, toast, wkAucTick,
  } = town;
  return {
    ledger: (a, m) => { ledSweep(a); return send(a, { t: 'ledger', list: (a.ledger || []).slice(-150) }); },
    morder: (a, m) => { if (!cd(a, 'morder', 1500, true)) return; return placeMarketOrder(a, m); },
    lotto: (a, m) => { if (!cd(a, 'lotto', 400, true)) return; return lottoOp(a, m); },
    tpass: (a, m) => { if (!cd(a, 'tpass', 300, true)) return; return passOp(a, m); },
    gemswap: (a, m) => {   // 💎 → ฿: 1 gem = GEM_RATE baht, at most GEM_DAY gems a day
      if (!cd(a, 'gsw', 800, true)) return;
      if (godInf(a)) return toast(a, 'แอดมินเพชรไม่จำกัด แลกเป็นเงินไม่ได้', '💎', false);
      const d = dayKey(), u = a.gsw?.d === d ? a.gsw : (a.gsw = { d, n: 0 }), n = Number.isFinite(+m.n) ? Math.floor(+m.n) : 0;
      if (n < 10) return toast(a, 'แลกขั้นต่ำ 💎10', '💎', false);
      if (u.n + n > GEM_DAY) return toast(a, `วันนี้แลกได้อีก 💎${GEM_DAY - u.n} (วันละไม่เกิน 💎${GEM_DAY})`, '💎', false);
      if ((a.gems || 0) < n) return toast(a, `เพชรไม่พอ (มี 💎${a.gems || 0})`, '💎', false);
      a.gems -= n; u.n += n; const got = n * GEM_RATE; a.money += got; ledAdd(a, got, `💎 แลกเพชร ${n} เม็ด`); a.sd = true; markMe(a);
      return toast(a, `แลก 💎${n} ได้ ${money(got)} แล้ว · วันนี้แลกไป 💎${u.n}/${GEM_DAY}`, '💎');
    },
    bankop: (a, m) => { if (a.down) return; if (!cd(a, 'bankop', 400, true)) return; if (!['deposit', 'withdraw', 'borrow', 'repay'].includes(m.op)) return; return bankOp(a, { a: m.op, amt: m.amt }); },   // banking from the phone app
    stock: (a, m) => { if (a.down) return; if (!cd(a, 'stock', 400, true)) return; return stockTrade(a, m); },   // trading from the phone app
    nm: (a, m) => nmOp(a, m),
    spon: (a, m) => sponOp(a, m),
    auc: (a, m) => { wkAucTick(); return send(a, aucView(a)); },
    aucbid: (a, m) => {                         // 🏆 bid baht on this week's lot: paid now, handed back if someone outbids you
      if (!cd(a, 'aucbid', 1500)) return;
      wkAucTick();
      const amt = Math.floor(+m.amt);
      if (!(amt > 0) || amt > 1e9) return toast(a, 'ใส่ราคาเป็นตัวเลข', '🏆', false);
      if (a.money < amt) return toast(a, `เงินไม่พอ (มี ${money(a.money)})`, '💸', false);
      const r = AU.bid(town.auc, a, amt); if (!r.ok) return toast(a, r.msg, '🏆', false);
      a.money -= amt; a.sd = true; town.dirty = true; markMe(a);
      const o = r.refund && accounts.get(r.refund.login);
      if (o) { o.money += r.refund.amt; o.sd = true; if (o.ws) { markMe(o); toast(o, `🏆 ${a.name} ประมูลแซงคุณ! คืนเงิน ${money(r.refund.amt)} แล้ว`, '🏆'); send(o, aucView(o)); } }
      feed(`🏆 ${a.name} เสนอราคา ${money(amt)} ประมูล ${D.FURNITURE[town.auc.lot].name}`);
      send(a, aucView(a)); return toast(a, `เสนอราคา ${money(amt)} แล้ว คุณนำอยู่!`, '🏆');
    },
    stall: (a, m) => stallOp(a, m),
    gacha: (a, m) => gachaOp(a, m),
    stalltheme: (a, m) => {
      if (!cd(a, 'stth', 400, true)) return;
      const id = String(m.id || ''); const def = STL.THEMES.find(x => x.id === id); if (!def) return;
      const owned = (a.stallThemes ||= ['classic']); if (!owned.includes('classic')) owned.push('classic');
      if (!owned.includes(id)) {
        if (def.cur === 'gem') { if (!godInf(a)) { if ((a.gems || 0) < def.cost) return toast(a, `เพชรไม่พอ (ต้องใช้ ${def.cost} 💎)`, '💎', false); a.gems -= def.cost; } }
        else if (def.cost > 0) { if (!pay(a, def.cost)) return; }
        owned.push(id);
      }
      a.stallTheme = id; const st0 = stalls.get(lk(a)); if (st0) st0.theme = id;
      a.sd = true; markMe(a); send(a, stallView(a));
      return toast(a, `${def.icon} เปลี่ยนธีมแผงลอยเป็น "${def.name}" แล้ว!`, '🏮');
    },
    treat: (a, m) => {                          // 👑 High-priced Town-Wide Treat (Gems 💎)
      if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะเลี้ยงคนทั้งเมืองได้', '👑', false);
      const tk = String(m.k || ''), T = Object.prototype.hasOwnProperty.call(D.TREATS, tk) ? D.TREATS[tk] : null; if (!T) return;
      if (!cd(a, 'treat', 15000)) return;
      if (!godInf(a) && (a.gems || 0) < T.gems) return toast(a, `เพชรไม่พอ (ต้องใช้ 💎${T.gems})`, '💎', false);
      if (!godInf(a)) a.gems -= T.gems;
      a.sd = true; town.dirty = true;
      let cnt = 0;
      for (const o of online.values()) {
        if (o.guest) continue;
        cnt++;
        if (T.money) credit(o, T.money);
        if (T.giveGems) o.gems = (o.gems || 0) + T.giveGems;
        if (T.full) { o.energy = 100; o.hunger = 100; o.happy = 100; }
        o.sd = true; markMe(o);
        send(o, { t: 'fw', k: 'l', n: a.name });
        toast(o, `${T.icon} ${a.name} เลี้ยง «${T.name}» ทั้งเมือง! คุณได้รับ ${T.giveGems ? `💎${T.giveGems} + ` : ''}${money(T.money)}${T.full ? ' + พลังเต็ม 100%' : ''}`, T.icon, true);
      }
      joy(a, 15); markMe(a);
      feed(`👑${T.icon} ${a.name} เปย์ «${T.name}» (💎${T.gems}) เลี้ยงชาวเมืองทุกคน ${cnt} คน!`);
      return toast(a, `👑 เลี้ยง «${T.name}» ให้ชาวเมือง ${cnt} คนเรียบร้อย!`, T.icon);
    },
    paperad: (a, m) => {                        // 📰 Player Headlines & Ads in Morning Paper
      if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะลงข่าวหนังสือพิมพ์ได้', '📰', false);
      const txt = cleanText(m.text, 80).replace(/\s+/g, ' ').trim();
      if (txt.length < 4) return toast(a, 'เขียนข้อความอย่างน้อย 4 ตัวอักษรนะ', '📰', false);
      if (SF.badName(txt)) return toast(a, 'ข้อความมีคำไม่เหมาะสม กรุณาแก้ไขก่อนส่ง', '⚠️', false);
      if (!cd(a, 'paperad', 30000)) return;   // (after the text checks: a text to fix must not cost the wait)
      const gold = !!m.gold;
      if (gold) {
        if (!godInf(a) && (a.gems || 0) < 20) return toast(a, 'เพชรไม่พอ (พาดหัวกรอบทองใช้ 💎20)', '💎', false);
        if (!godInf(a)) a.gems -= 20;
      } else {
        if (!godInf(a) && (a.money || 0) < 2000) return toast(a, 'เงินไม่พอ (ลงข่าวทั่วไปใช้ 2,000 LC)', '💸', false);
        if (!godInf(a)) a.money -= 2000;
      }
      town.paperAds.push({ id: now(), by: a.name, l: lk(a), text: txt, gold, t: now() });
      if (town.paperAds.length > 12) town.paperAds.shift();
      a.sd = true; town.dirty = true; markMe(a);
      const pv = paperView(); for (const o of online.values()) send(o, pv);
      feed(`📰${gold ? '🌟' : ''} ${a.name} ลงพาดหัวหนังสือพิมพ์: "${txt}"`);
      return toast(a, gold ? '🌟 ลงพาดหัวกรอบทองหน้าหนึ่งเรียบร้อย!' : '📰 ลงข่าวในหนังสือพิมพ์ Lifetown เรียบร้อย!', '📰');
    },
    cardclaim: (a, m) => { if (!cd(a, 'cardclaim', 1500, true)) return; cardClaim(a); return sendRoster(); },
    paybills: (a, m) => payBills(a),
    donate: (a, m) => donate(a, m),
    adstart: (a, m) => { if (ADS_GAME) a._adAt = now(); return; },
    adreward: (a, m) => {                       // the player chose to watch a rewarded ad and watched it to the end
      if (!ADS_GAME) return;
      const _adDt = now() - (a._adAt || 0); a._adAt = 0;
      if (_adDt < 5000 || _adDt > 180000) return toast(a, 'กรุณาดูโฆษณาให้จบก่อนรับรางวัล', '🎁', false);
      const day = new Date(now() + 7 * 3600e3).toISOString().slice(0, 10);
      if (a.adDay !== day) { a.adDay = day; a.adN = 0; }
      if (a.adN >= ADS.daily) return toast(a, `วันนี้รับรางวัลจากโฆษณาครบ ${ADS.daily} ครั้งแล้ว พรุ่งนี้มาใหม่นะ`, '🎁', false);
      if (!cd(a, 'adrw', ADS.gap)) return;
      a.adN++; a.gems = (a.gems || 0) + ADS.gems; enLog(a, Math.min(eCap(a), a.energy + ADS.energy) - a.energy, 'ดูโฆษณา'); a.energy = Math.min(eCap(a), a.energy + ADS.energy); markMe(a); stat(a, 'adsWatched');
      return toast(a, `🎁 ขอบคุณที่ดูโฆษณา! ได้ 💎${ADS.gems} และพลังงาน +${ADS.energy} (วันนี้ ${a.adN}/${ADS.daily})`, '🎁');
    },
    mkbook: (a, m) => { if (D.ITEMS[m.id] && cd(a, 'mkbook', 250, true)) send(a, { t: 'mkbook', id: m.id, ...MKT.book(MKT.offers(accounts.values(), a, m.id), faceOf) }); return; },   // 🏪 who sells it, at what price
    stockhist: (a, m) => { const s = mkt.find(x => x.id === m.id); if (s) send(a, { t: 'stockhist', id: s.id, i: town.stockI, c: s.hist }); return; },
  };
};
