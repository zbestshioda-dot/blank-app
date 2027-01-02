'use strict';
// 🏪 buying from and selling to each other: the central market, the fish club's counter, the warehouse, the corner shop. A building or spot pressed ('type.action') → who does it (how it works: server/act.js).
const BD = require('./bids'), CHEF = require('./chef'), D = require('./data'), FARM = require('./farm'), GR = require('./gear'), MKT = require('./market'),
  NBM = require('./newbie');
module.exports = town => {
  const {
    FISH_RATE, NPC_BUY, accounts, addItem, addXp, aucBid, aucClaim, aucStart, bidBest, bidSell, boost, cd, chefM, clamp, credit, earn, feed, foTick, jobPay, lbNote,
    markMe, market, money, msat, need, now, npcBuyPrice, npcSellPrice, orders, ordersChanged, pay, quest, send, sendRoster, spend, stat, tier, toast, trackSale, wstock,
  } = town;
  return {
    'market.list': (a, m, s) => {
      if (!cd(a, 'mkt', 400, true)) return;
      const id = m.item, it = D.ITEMS[id];
      let q = Number.isFinite(+m.qty) ? Math.floor(+m.qty) : 0; const price = Number.isFinite(+m.price) ? Math.floor(+m.price) : 0;
      if (!it || !(q > 0) || !(price > 0)) return toast(a, 'ใส่จำนวนและราคาให้ถูกต้อง', '⚠️', false);
      if ((a.inv[id] || 0) < q) return toast(a, 'มีของไม่พอ', '⚠️', false);
      if (it.egg || it.nosell) return toast(a, 'ของชิ้นนี้วางขายไม่ได้', '🚫', false);
      if (price > it.base * 5) return toast(a, `ตั้งราคาได้ไม่เกิน ${money(it.base * 5)} ต่อชิ้น`, '⚠️', false);
      { const r = bidSell(a, id, q, price); if (r) { if (r.n >= q) return; q -= r.n; } }   // 📢 someone already wants it at this price or more: sold to them first
      if ((a.listings || []).length >= 8) return toast(a, 'วางขายได้พร้อมกันไม่เกิน 8 รายการ', '⚠️', false);
      addItem(a, id, -q);
      a.listings = [...(a.listings || []), { id: town.nextListing++, item: id, qty: q, price, t: now() }];
      markMe(a); town.wdAt = 0;
      return toast(a, `วางขาย ${it.icon}${it.name} x${q} ราคา ${money(price)}/ชิ้น`, '🏷️');
    },
    'market.bid': (a, m, s) => {                    // 📢 post a buy order: the money is held until it fills, is cancelled or 3 days pass
      const id = m.item, it = D.ITEMS[id]; if (!it || it.egg || it.nosell || it.kind === 'gear' && !GR.parse(id)) return toast(a, 'ของชิ้นนี้ประกาศรับซื้อไม่ได้', '⚠️', false);
      const price = Math.floor(+m.price); if (price > it.base * 5) return toast(a, `ตั้งราคารับซื้อได้ไม่เกิน ${money(it.base * 5)} ต่อชิ้น`, '⚠️', false);
      let cheap = Infinity; for (const o of accounts.values()) if (o !== a) for (const L of o.listings || []) if (L.item === id) cheap = Math.min(cheap, L.price);
      if (cheap <= price) return toast(a, `มีคนวางขายอยู่แล้วชิ้นละ ${money(cheap)} กดซื้อในแท็บ "ซื้อ" ได้เลย ถูกกว่า`, '🛍️', false);
      const r = BD.post(a, id, +m.qty, price, now(), town.nextListing++); if (r.err) return toast(a, r.err, '⚠️', false);
      markMe(a); town.wdAt = 0; a.sd = true;
      return toast(a, `📢 ประกาศรับซื้อ ${it.icon}${it.name} x${r.bid.qty} ชิ้นละ ${money(price)} · กันเงินไว้ ${money(r.bid.qty * price)} (ไม่มีคนขายใน 3 วัน คืนเงินให้)`, '📢');
    },
    'market.unbid': (a, m, s) => { const back = BD.cancel(a, +m.id); if (!back) return; markMe(a); town.wdAt = 0; a.sd = true; return toast(a, `ยกเลิกประกาศรับซื้อ คืนเงิน ${money(back)}`, '💰'); },
    'market.fill': (a, m, s) => {                   // 📢 sell into the buy orders
      const id = m.item, q = Math.min(a.inv[id] || 0, Math.floor(+m.qty) || 0); if (!D.ITEMS[id] || q <= 0) return toast(a, 'ไม่มีของชิ้นนี้', '⚠️', false);
      if (!cd(a, 'sell', 300)) return;
      if (!bidSell(a, id, q, Math.max(0, Math.floor(+m.min) || 0))) return toast(a, 'ตอนนี้ไม่มีคนประกาศรับซื้อของชิ้นนี้แล้ว', '📢', false);
      return;
    },
    'market.unlist': (a, m, s) => {
      if (!cd(a, 'mkt', 400, true)) return;
      const L = (a.listings || []).find(x => x.id === +m.id); if (!L) return;
      a.listings = a.listings.filter(x => x !== L); addItem(a, L.item, L.qty); markMe(a); town.wdAt = 0;
      return toast(a, `เก็บ ${D.ITEMS[L.item].name} x${L.qty} กลับเข้ากระเป๋า`, '📦');
    },
    'market.buy': (a, m, s) => {
      if (!cd(a, 'mkt', 400, true)) return;
      const id = m.item, it = D.ITEMS[id]; if (!it) return;
      let want = clamp(Math.floor(+m.qty) || 1, 1, 50), bought = 0, spent = 0;
      const soldBy = new Map(), offers = MKT.offers(accounts.values(), a, id);
      if (!offers.length) return toast(a, 'ตอนนี้ไม่มีผู้เล่นวางขายของชิ้นนี้', '🏪', false);
      for (const [L, o] of offers) {
        while (want > 0 && L.qty > 0 && a.money >= L.price) {
          a.money -= L.price; L.qty--; want--; bought++; spent += L.price; soldBy.set(o, (soldBy.get(o) || 0) + 1);
          credit(o, MKT.net(L.price), a);
        }
        if (L.qty <= 0) o.listings = o.listings.filter(x => x !== L);
        if (want <= 0 || a.money < L.price) break;
      }
      for (const [o, n] of soldBy) { trackSale(id, n); lbNote(o, '💰', `${a.name} ซื้อ ${it.icon}${it.name} ของคุณ ${n} ชิ้น`); stat(o, 'psold', n); if (o.ws) { quest(o, 'sell', n); toast(o, `${a.name} ซื้อ ${it.icon}${it.name} ของคุณ ${n} ชิ้น`, '💰'); } }
      if (!bought) return toast(a, 'เงินไม่พอ', '💸', false);
      addItem(a, id, bought); markMe(a); town.wdAt = 0;
      return toast(a, `ซื้อ ${it.icon}${it.name} x${bought} จากผู้เล่น รวม ${money(spent)}`, '🛍️');
    },
    'cstore.buy': (a, m, s) => {                      // the 24-hour convenience store: always stocked, a little dearer than the market
      const id = m.item, it = D.ITEMS[id]; if (!it || !D.CSTORE.items.includes(id)) return;
      const q = clamp(Math.floor(+m.qty) || 1, 1, 20), unit = Math.ceil(it.base * D.CSTORE.markup);
      if (!pay(a, unit * q)) return;
      addItem(a, id, q); markMe(a); quest(a, 'buy', q);
      if (it.umb) { sendRoster(); return toast(a, `ซื้อ ☂️ร่มกันฝนแล้ว ${money(unit * q)} · เก็บไว้ในกระเป๋า ฝนตกตอนอยู่ข้างนอกจะกางให้เอง ไม่เปียก ไม่เป็นหวัด`, '☂️'); }
      return toast(a, `ซื้อ ${it.icon}${it.name} x${q} ${money(unit * q)} · ขอบคุณที่ใช้บริการ 🙏`, '🏪');
    },
    'market.npcbuy': (a, m, s) => toast(a, 'ร้าน NPC ที่ตลาดกลางเลิกขายแล้ว · ซื้อจากผู้เล่นได้ หรือสั่งให้ไรเดอร์ไปรับมาส่งในแอพ 📱 เดลิเวอรี', '🏪', false),
    'market.npcbuy_old': (a, m, s) => {
      const id = m.item, it = D.ITEMS[id]; if (!it || it.kind === 'fish' && (it.base >= 1000 || it.rar >= 3) || it.menu) return;
      const q = clamp(Math.floor(+m.qty) || 1, 1, 20), unit = npcSellPrice(id);
      if (!pay(a, unit * q)) return;
      addItem(a, id, q); markMe(a);
      return toast(a, `ซื้อ ${it.icon}${it.name} x${q} จากร้าน NPC ${money(unit * q)} (แพงกว่าซื้อจากผู้เล่น)`, '🏪');
    },
    'fishclub.sellall': (a, m, s) => {
      const skip = new Set(Array.isArray(m.skip) ? m.skip.map(String) : []);
      const fish = Object.entries(a.inv || {}).filter(([id, q]) => q > 0 && D.ITEMS[id]?.kind === 'fish' && !D.ITEMS[id].nosell && !skip.has(id));
      if (!fish.length) return toast(a, 'ไม่มีปลาที่ปลดล็อกให้ขาย', '🔒', false);
      if (!cd(a, 'sell', 500)) return;
      let total = 0, qtyAll = 0;
      for (const [id, have] of fish) {
        const q = Math.min(have, 500);
        for (let i = 0; i < q; i++) { total += npcBuyPrice(a, id, FISH_RATE); if (market[id] && !a.ai) market[id].mult = Math.max(0.4, market[id].mult * 0.985); }
        addItem(a, id, -q); qtyAll += q;
      }
      const got = earn(a, Math.round(total)); quest(a, 'sell', qtyAll); NBM.mark(a, 'fishSale', now()); stat(a, 'sold', qtyAll); a.sd = true; markMe(a); town.wdAt = 0;
      send(a, { t: 'fishReceipt', qty: qtyAll, got });
      return toast(a, `💰 ขายปลาทั้งหมด ${qtyAll.toLocaleString()} ตัว ได้เงิน ${money(got)}`, '🎣');
    },
    'market.sell fishclub.sell': (a, m, s) => {
      const id = m.item, it = D.ITEMS[id];
      if (s.type === 'fishclub' && it?.kind !== 'fish') return toast(a, 'สมาคมรับซื้อเฉพาะปลา', '🎣', false);
      const have = a.inv[id] || 0;
      let q = m.qty === 'all' ? have : Math.floor(+m.qty);
      if (!it || !(q > 0)) return toast(a, 'ไม่มีของชิ้นนี้', '⚠️', false);
      if (it.nosell) return toast(a, it.kind === 'gear' ? `${it.name}เป็นของแจกฟรี ขายไม่ได้ · อัปเกรดเป็น +2 แล้วขายได้` : `${it.name}ขายไม่ได้ เก็บไว้คราฟที่โรงช่าง 🔨`, '🚫', false);
      if (it.bake) return toast(a, `${it.name}ขายคืนร้านไม่ได้ กินเองหรือฝากให้เพื่อนเลย 🧁`, '🚫', false);
      q = Math.min(q, have, 500);
      if (q <= 0) return toast(a, 'ไม่มีของชิ้นนี้', '⚠️', false);
      if (!cd(a, 'sell', 300)) return;
      const bidTop = s.type === 'market' ? bidBest(a, id) : 0;   // 📢 a player wants it: the NPC pays half (sell to the player instead)
      const rate = (s.type === 'market' ? FARM.npcRate(it, NPC_BUY) : s.type === 'fishclub' ? FISH_RATE : 0.5) * (bidTop ? .5 : 1);   // the fish club pays far better than the market's NPC
      let total = 0;
      const own = a.career === 'merchant' && it.kind === 'goods' || a.career === 'chef' && it.kind === 'meal' ? msat(a, id) : null;   // a merchant's restock sales only press their own price, not everyone's
      for (let i = 0; i < q; i++) { if (own) { total += npcBuyPrice(a, id, rate) * own[0]; own[0] = Math.max(0.55, own[0] * 0.985); } else { total += npcBuyPrice(a, id, rate); if (!a.ai) market[id].mult = Math.max(0.4, market[id].mult * 0.985); } }
      addItem(a, id, -q);
      if (a.career === 'chef' && it.kind === 'meal') total += CHEF.lvBonus(chefM(id), total, q, jobPay(a));   // 5 ธ.ค.: the level bonus counts the cook's fee only, not the ingredients
      else if ({ merchant: 'goods', farmer: 'crop' }[a.career] === it.kind && !it.ranch || a.career === 'rancher' && it.ranch) total *= jobPay(a) * (a.career === 'rancher' ? 1 + boost(a, 'rancher') : 1);   // your own trade's goods sell better the higher your job level
      const got = earn(a, total); quest(a, 'sell', q);
      if (it.kind === 'fish') NBM.mark(a, 'fishSale', now());
      if (s.type === 'fishclub') send(a, { t: 'fishReceipt', qty: q, got });
      return toast(a, `ขาย ${it.icon}${it.name} x${q} ให้ NPC ได้ ${money(got)}${bidTop ? ` · NPC ให้ครึ่งราคาเพราะมีผู้เล่นรับซื้อชิ้นละ ${money(bidTop)} อยู่!` : ' (วางขายให้ผู้เล่นที่ตลาดกลางได้ราคาดีกว่ามาก)'}`, bidTop ? '📢' : '💰', !bidTop);
    },
    // ---------------- merchant
    'warehouse.auction': (a, m, s) => aucStart(a, m),
    'warehouse.claim': (a, m, s) => aucClaim(a, m.how === 'items' ? 'items' : 'cash'),
    'warehouse.bid': (a, m, s) => aucBid(a, m),
    'warehouse.buy': (a, m, s) => {
      if (!need(a, 'merchant')) return;
      const id = m.item, it = D.ITEMS[id];
      if (!it || !it.wholesale) return;
      let q = clamp(Math.floor(+m.qty) || 1, 1, 10);
      const myStock = wstock(a, id);
      if (myStock < q) q = Math.floor(myStock);
      if (q <= 0) return toast(a, 'สินค้าหมดสต็อก รอเติมของหน่อย', '📦', false);
      const unit = Math.round(it.wholesale * (1 - 0.06 * tier(a, 'merchant')));
      if (a.money < unit * q) return toast(a, `เงินไม่พอ (ต้องใช้ ${money(unit * q)})`, '💸', false);
      if (!spend(a, 4)) return;
      a.money -= unit * q;
      a.wst[id][0] -= q; addItem(a, id, q); addXp(a, 0.5); markMe(a); quest(a, 'buy', q); stat(a, 'wholesale', q);
      return toast(a, `ซื้อ ${it.icon}${it.name} x${q} ราคาส่ง ${money(unit * q)}`, '📦');
    },
    'market.pickup': (a, m, s) => {
      if (!need(a, 'rider')) return;
      const mine = [...orders.values()].filter(o => o.rider === a && o.state === 'taken' && o.src === 'market');
      if (!mine.length) return toast(a, 'ไม่มีออเดอร์ของจากตลาดที่ต้องรับ', '🛵', false);
      mine.forEach(o => { o.state = 'picked'; if (o.cust) toast(o.cust, `${a.name} รับของจากตลาดแล้ว กำลังไปส่ง`, '🛵'); });
      ordersChanged();
      return toast(a, `รับของ ${mine.length} ออเดอร์จากตลาดแล้ว! ไปส่งให้ลูกค้า`, '📦');
    },
    'fishclub.info': (a, m, s) => { return; },
    'fishclub.order': (a, m, s) => {                 // deliver a fish order: first one in gets the pay
      foTick(); const o = town.fishOrders.find(x => x.id === +m.id), it = o && D.ITEMS[o.item];
      if (!o) return toast(a, 'ออเดอร์นี้มีคนส่งไปแล้ว หรือหมดเวลาแล้ว', '📋', false);
      if ((a.inv[o.item] || 0) < o.qty) return toast(a, `ต้องมี ${it.icon}${it.name} ${o.qty} ตัว (มี ${a.inv[o.item] || 0})`, '📋', false);
      if (!cd(a, 'sell', 500)) return;
      town.fishOrders = town.fishOrders.filter(x => x !== o); foTick();
      addItem(a, o.item, -o.qty); credit(a, o.pay); if (o.gems) a.gems = (a.gems || 0) + o.gems;
      stat(a, 'fishorder'); markMe(a); town.wdAt = 0;
      feed(`📋 ${a.name} ส่งออเดอร์ ${it.icon}${it.name} x${o.qty} ให้สมาคมประมง รับ ${money(o.pay)}${o.gems ? ` + 💎${o.gems}` : ''}`);
      return toast(a, `📋 ส่งออเดอร์สำเร็จ! ได้ ${money(o.pay)}${o.gems ? ` + 💎${o.gems}` : ''}`, '💰');
    },
  };
};
