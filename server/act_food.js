'use strict';
// 🍳 eating out, take-away, the kitchens. A building or spot pressed ('type.action') → who does it (how it works: server/act.js).
const CHEF = require('./chef'), D = require('./data'), ANYF = require('./anyfish')(D.ANY), VITALS = require('./vitals'), WPAY = require('./workpay');
module.exports = town => {
  const {
    CHEF_MARGIN, accounts, addItem, addXp, allJobs, ate, cd, chefM, clamp, cookUse, eCap, earn, eatFeed, foodSound, infect, isAdmin, jobPay, joy, markMe, money,
    monkFast, need, now, orders, ordersChanged, pay, quest, send, spend, stat, tier, toast, weekKey, workRow,
  } = town;
  return {
    'restaurant.eat bakery.eat': (a, m, s) => {
      const it = D.ITEMS[m.item]; if (!it || !(s.type === 'bakery' ? it.bake : it.menu)) return;
      if (monkFast(a)) return;
      if (!cd(a, 'eat', 4000)) return;
      if (!pay(a, it.base)) { a.cd.eat = 0; return; }
      eatFeed(a, it.eat.hunger, 'กิน ' + it.name);
      if (it.eat.energy && it.bake) a.energy = Math.min(eCap(a), a.energy + it.eat.energy);
      if (it.eat.happy) joy(a, it.eat.happy);
      if (it.base < 100 && !it.bake) infect(a, 'poison', 0.03);
      ate(a, m.item);
      markMe(a); quest(a, 'eat');
      { const tx = VITALS.eatTxt({ ...it.eat, energy: it.bake ? it.eat.energy : 0, health: 0 }); return toast(a, `กิน${it.name}${tx ? ' · ' + tx : ' อร่อย!'}`, it.icon, true, foodSound(m.item, it)); }
    },
    'restaurant.buy bakery.buy': (a, m, s) => {      // take-away: keep it in your bag for later
      const it = D.ITEMS[m.item]; if (!it || !(s.type === 'bakery' ? it.bake : it.menu)) return;
      const q = clamp(Math.floor(+m.qty) || 1, 1, 10);
      if (!pay(a, it.base * q)) return;
      addItem(a, m.item, q); markMe(a);
      return toast(a, `ซื้อ${it.icon}${it.name} x${q} ใส่กระเป๋าแล้ว ${money(it.base * q)} (กินได้ทุกเมื่อในกระเป๋า 🎒)`, '🥡');
    },
    'restaurant.pickup': (a, m, s) => {
      if (!need(a, 'rider')) return;
      const mine = [...orders.values()].filter(o => o.rider === a && o.state === 'taken' && o.src !== 'market');
      if (!mine.length) return toast(a, 'ไม่มีออเดอร์อาหารที่ต้องรับ (ของจากตลาดไปรับที่ตลาดกลาง)', '🛵', false);
      mine.forEach(o => { o.state = 'picked'; if (o.cust) toast(o.cust, `${a.name} รับอาหารแล้ว กำลังไปส่ง`, '🛵'); });
      ordersChanged();
      return toast(a, `รับอาหาร ${mine.length} ออเดอร์แล้ว! ไปส่งให้ลูกค้า (ดูทางในแอพ)`, '🥡');
    },
    'kitchen.cook': (a, m, s) => {                  // start a cooking battle: the ingredients come out of your bag onto the counter
      if (a.cook) return toast(a, 'กำลังทำออเดอร์อยู่ ทำให้เสร็จก่อนนะ', '🍳', false);
      const r = D.RECIPES.find(x => x.id === m.rid); if (!r) return;
      const n = clamp(Math.floor(+m.qty) || 1, 1, 5);   // 🍳 cook several plates in one go
      const no = ANYF.no(m.no), T = ANYF.take(r, a.inv, n, D.ITEMS, no);   // 🐟 `any fish` dishes: which ones go into the pot
      if (!T) return toast(a, 'วัตถุดิบไม่พอ', '🥬', false);
      if (!cd(a, 'cook', 1500) || !spend(a, 12 + 6 * (n - 1))) return;
      for (const [k, q] of Object.entries(T.used)) addItem(a, k, -q);
      const comps = T.comps.map(([ing, ops, any]) => ({ ing, ops, ...(any ? { any } : {}), k: 0, at: 'pantry', t: 0, prog: 0, ready: false, burnt: false }));
      const sec = 40 + comps.reduce((s0, c) => s0 + 14 + c.ops.reduce((x, o) => x + D.COOK[o] + 10, 0), 0);   // roomy timer
      const limit = Math.round(sec * 1.35 * 1000), t = now();
      a.cook = { rid: r.id, n, used: T.used, ...(no.length && T.comps.some(c => c[2]) ? { no } : {}), comps, hand: -1, plated: false, t0: t, limit, until: t + limit, ckAt: 0 };
      markMe(a); return toast(a, `🔥 ออเดอร์เข้า! ${D.ITEMS[r.id].icon}${D.ITEMS[r.id].name}${n > 1 ? ` x${n}` : ''} ภายใน ${Math.round(limit / 1000)} วินาที — เริ่มที่ 🧺 ตู้วัตถุดิบ`, '🍳');
    },
    'kitchen.serve': (a, m, s) => {
      const c = a.cook; if (!c || c.hand !== 'plate') return toast(a, !c ? 'ยังไม่มีออเดอร์' : c.plated ? 'ไปยกจานที่ 🍽️ โต๊ะจัดจานก่อน แล้วค่อยมาเสิร์ฟ' : 'ยังไม่มีจานพร้อมเสิร์ฟ · ทำครบทุกอย่างแล้ววางที่ 🍽️ โต๊ะจัดจาน', 'ℹ️', false);
      a.cook = null;
      const it = D.ITEMS[c.rid], left = Math.max(0, (c.until - now()) / c.limit), extra = Math.random() < 0.2 * tier(a, 'chef') + (left > .5 ? .1 : 0) ? 1 : 0;
      const cn = c.n || 1, row = a.career === 'chef' ? workRow(a, 'chef') : null, tip = Math.round(CHEF_MARGIN * (.5 * cn + (row ? .6 : 0)) * left * jobPay(a) * (1 + WPAY.bonus(row)));   // a small tip (was 35% of the dish's price: cooking paid far more than other jobs); chefs a bit more per round (22 ธ.ค.)
      addItem(a, c.rid, cn + extra); if (a.career === 'chef' || allJobs(a)) addXp(a, cn, 'chef'); quest(a, 'cook', cn); stat(a, 'cooked', cn + extra); if (tip > 0) earn(a, tip); markMe(a);
      if (Math.random() < 0.02) infect(a, 'injury');
      let ord = 0, st = 0;   // 👨‍🍳 chefs only: a customer order filled pays the cook's fee again; ⭐ stars for the chef of the week
      if (a.career === 'chef') {
        CHEF.orders(a, D.RECIPES, now()); if (CHEF.fill(a, c.rid, now())) { ord = Math.round(chefM(c.rid) * jobPay(a)); earn(a, ord); CHEF.orders(a, D.RECIPES, now()); }
        st = CHEF.stars(left, c.bad); CHEF.addStars(a, st, weekKey()); a.sd = true; markMe(a);
      }
      send(a, { t: 'kfx', kind: 'serve' });
      return toast(a, `🛎️ เสิร์ฟ ${it.icon}${it.name}${cn > 1 ? ` x${cn}` : ''} สำเร็จ!${st ? ` ${'⭐'.repeat(st)}` : ` เหลือเวลา ${Math.round(left * 100)}%`}${extra ? ' · ทำไว ได้เพิ่มอีก 1 จาน!' : ''}${tip ? ` · ทิป ${money(tip)}` : ''}${WPAY.bonus(row) ? ' · ' + WPAY.words(row) : ''}${ord ? ` · 📋 ตรงออเดอร์ลูกค้า +${money(ord)}` : ''}`, '🍳');
    },
    'kitchen.board': (a, m, s) => send(a, { t: 'kboard', top: CHEF.board([...accounts.values()].filter(o => !isAdmin(o)), weekKey()), me: CHEF.weekStars(a, weekKey()), ord: a.career === 'chef' ? CHEF.orders(a, D.RECIPES, now()) : [] }),
    'kpantry.use kboard.use kpan.use kpot.use kgrill.use kplate.use': (a, m, s) => cookUse(a, s),
    'kitchen.buy': (a, m, s) => {                   // anyone can cook now (the chef career is closed)
      const id = m.item, it = D.ITEMS[id];
      if (!it || !D.RECIPES.some(r => !r.catch && id in r.in)) return;   // 🎣 catch-recipe fish are never sold here
      const q = clamp(Math.floor(+m.qty) || 1, 1, 20), cost = Math.ceil(D.ITEMS[id].base * 1.3) * q;
      if (!pay(a, cost)) return;
      addItem(a, id, q); a.sd = true; markMe(a);
      return toast(a, `ซื้อ ${it.icon}${it.name} x${q} ราคา ${money(cost)} (แพงกว่าซื้อจากผู้เล่นมาก)`, '🛒');
    },
  };
};
