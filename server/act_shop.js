'use strict';
// 🛍️ shops: clothes, tools, workshop, vehicles, pets, furniture, plants, gifts. A building or spot pressed ('type.action') → who does it (how it works: server/act.js).
const CR = require('./craft'), CRIME = require('./crime'), D = require('./data'), FARM = require('./farm'), FXP = require('./fxplace'), GR = require('./gear'),
  LOOKS = require('./looks'), OSEA = require('./outfitsea');
module.exports = town => {
  const {
    FURN_MULTI_MAX, FX0, PET_LEASH, addItem, cd, clamp, comfort, eqSweep, fbase, feed, godInf, isAdmin, joy, ledSweep, markMe, money, moveCap, nbEv, now, pay, quest,
    sendRoster, stat, tier, toast, wear,
  } = town;
  return {
    'craft.make': (a, m, s) => {                  // 🔨 workshop: make a craft-only piece from materials
      if (!cd(a, 'craft', 800)) return;
      const r = CR.craft(a, String(m.rid || ''), D); if (!r.ok) return toast(a, r.msg, '🔨', false);
      joy(a, 5); stat(a, 'crafted'); markMe(a); town.wdAt = 0;
      return toast(a, r.msg + (a.hown ? ' ส่งไปที่บ้านแล้ว · จัดวางได้ด้วย 🛋️ จัดบ้าน' : ' เก็บไว้ให้ก่อน มีบ้านเมื่อไหร่วางได้เลย'), r.f.icon);
    },
    'craft.gbuy craft.gsend craft.smelt toolshop.gbuy toolshop.gsend craft.gcancel toolshop.gcancel': (a, m, s) => {   // 🛠️ buy a starter piece, send one to be upgraded, smelt ore
      if (!cd(a, 'craft', 600)) return;
      nbEv(a, 'tool');
      if (m.a === 'gcancel') { const r = GR.cancel(a, +m.i | 0); if (r.ok) { ledSweep(a, '🛠️ ยกเลิกอัปเกรด'); markMe(a); town.wdAt = 0; } return toast(a, r.msg, '🛠️', r.ok); }   // ↩️ wrong tap: all back
      { const t = m.a === 'gbuy' ? String(m.g || '') : GR.parse(String(m.k || ''))?.t, mineGear = t === 'pick' || t === 'ppe';   // ⛏️🦺 only at the workshop; career tools + reel at the tool shop
        if (m.a !== 'smelt' && mineGear !== (s.type === 'craft')) return toast(a, mineGear ? 'อีเต้อและชุด PPE รับ/อัปเกรดได้ที่ 🔨 โรงช่างคราฟเท่านั้น' : 'อุปกรณ์อาชีพและรอกเบ็ด ซื้อ/อัปเกรดที่ 🛠️ ร้านอุปกรณ์', '🛠️', false); }
      const r = m.a === 'gbuy' ? GR.buy(a, String(m.g || '')) : m.a === 'gsend' ? GR.send(a, String(m.k || '')) : GR.smelt(a, String(m.o || ''));
      if (!r.ok) return toast(a, r.need ? `ของไม่พอ: ${money(r.cost)} ${Object.entries(r.need).map(([k, q]) => `${D.ITEMS[k].icon}${D.ITEMS[k].name} ${a.inv[k] || 0}/${q}`).join(' · ')}` : r.msg, '🛠️', false);
      if (r.cost) ledSweep(a, '🛠️ โรงช่างอุปกรณ์');
      markMe(a); town.wdAt = 0; return toast(a, r.msg, r.fail ? '🔥' : '🛠️', !r.fail);
    },
    'craft.swap': (a, m, s) => {                  // 🔁 parts of other jobs → parts of your own
      if (!cd(a, 'craft', 600)) return;
      const r = GR.swap(a, m.give); if (!r.ok) return toast(a, r.msg, '🛠️', false);
      ledSweep(a, '🛠️ โรงช่างอุปกรณ์'); markMe(a); town.wdAt = 0;
      return toast(a, `แลกแล้ว ได้${D.ITEMS[r.id].name} x${r.n}`, '🛠️');
    },
    'craft.shard': (a, m, s) => {                 // 💎 gem shards for the legend recipes
      if (!cd(a, 'craft', 800)) return;
      const r = CR.buyShard(a, m.n, D); if (!r.ok) return toast(a, r.msg, '💎', false);
      markMe(a); town.wdAt = 0; return toast(a, r.msg, '💎');
    },
    'balloon.buy': (a, m, s) => {
      const B = D.BALLOONS[m.id]; if (!B) return; a.balloons = a.balloons || [];
      if (a.balloons.includes(m.id)) return toast(a, 'มีลูกโป่งสีนี้แล้ว', '🎈', false);
      if (B.gems) { if ((a.gems || 0) < B.gems) return toast(a, `เพชรไม่พอ (ต้องใช้ 💎${B.gems})`, '💎', false); a.gems -= B.gems; }
      else if (!pay(a, B.price)) return;
      a.balloons.push(m.id); a.balloon = m.id; markMe(a); sendRoster(); FX0(a, 'pick');
      return toast(a, `🎈 ได้${B.name}แล้ว! ถืออยู่ในมือ (เปลี่ยนสีหรือเก็บได้ที่ร้านลูกโป่ง)`, '🎈');
    },
    'balloon.hold': (a, m, s) => {
      if (m.id && !(a.balloons || []).includes(m.id)) return;
      a.balloon = m.id || ''; markMe(a); sendRoster(); return;
    },
    'fashion.buy barber.buy': (a, m, s) => {
      if (!LOOKS.soldAt(s.type, m.cat)) return toast(a, s.type === 'barber' ? 'ร้านทำผมทำได้แค่ผมกับหน้าตา' : 'ย้อมผม/เปลี่ยนหน้าได้ที่ร้านทำผม 💈', '💈', false);
      const cat = D.LOOKS[m.cat], it = cat && cat[m.id]; if (!it) return;
      const W = a.wardrobe; if ((W[m.cat] || []).includes(m.id) || LOOKS.freeLook(m.cat, m.id)) return wear(a, m);
      if (!pay(a, it.price)) return;
      W[m.cat] = [...(W[m.cat] || []), m.id]; joy(a, 8); wear(a, m);
      return toast(a, `ซื้อ${it.name}แล้ว ใส่ให้เลย!`, '💇');
    },
    'fashion.outfit': (a, m, s) => {                // whole outfits: bought once, then worn / taken off from here or the settings
      const it = D.OUTFITS[m.id]; if (!it) return; if (it.adm && !isAdmin(a)) return toast(a, 'ชุดนี้เปิดให้เฉพาะแอดมินทดสอบก่อนครับ', '🔒', false);
      const v = it.g || (m.v === 'm' || m.v === 'f' ? m.v : '');   // ♂/♀ version (user 20 Dec): anyone may wear either; women-only outfits have only ♀
      if ((a.outfits || []).includes(m.id)) { const sw = v && a.outfit === m.id && (a.ofg || a.gender) !== v; a.outfit = a.outfit === m.id && !sw ? '' : m.id; if (v) a.ofg = v; markMe(a); return sendRoster(); }
      if (!it.price && !it.gems || it.nosale) return;
      const shut = OSEA.closed(it, D.dateAt(now())); if (shut) return toast(a, shut, '🍂', false);
      const nm = (v || a.gender) === 'f' && it.nf ? it.nf : it.name;
      if (it.gems) { if (!godInf(a) && (a.gems || 0) < it.gems) return toast(a, `เพชรไม่พอ ต้องใช้ 💎${it.gems}`, '💎', false); if (!godInf(a)) a.gems -= it.gems; }
      else if (!pay(a, it.price)) return;
      a.outfits = [...(a.outfits || []), m.id]; a.outfit = m.id; a.ofg = v || a.gender; FXP.fresh(a); joy(a, 15); markMe(a); sendRoster();
      if (it.price >= 250000 || it.gems) feed(`👗 ${a.name} ถอย${nm}มาใส่ ${it.gems ? `💎${it.gems}` : `ราคา ${money(it.price)}`}!`);
      return toast(a, `ซื้อ${nm}แล้ว ใส่ให้เลย! (ถอด/ใส่ได้ที่ ⚙️ ตั้งค่า หรือที่ร้านนี้)`, '👗');
    },
    'police.redeem': (a, m, s) => {                // 🦹 the special quest: pick up rubbish round town for virtue only, until virtue is 0
      if (!CRIME.crookOf(a)) return toast(a, 'เควสนี้สำหรับคนที่ความดีติดลบจากการทำผิดเท่านั้น', '👮', false);
      a.redeem = 1; markMe(a); return toast(a, `👮 รับเควส "ทำความดีชดเชย" แล้ว: เดินไปเก็บขยะที่ถังขยะทั่วเมือง ถังละ +${CRIME.BIN_V} ความดี (ไม่ได้เงิน) จนความดีกลับมาเป็น 0`, '🧹');
    },
    'toolshop.buy': (a, m, s) => toast(a, 'ร้านอุปกรณ์เปลี่ยนระบบแล้ว ส่งอัปเกรดได้จากรายการด้านบน', '🛠️', false),
    'toolshop.buy_old': (a, m, s) => {
      const c = m.career, def = D.TOOLS[c]; if (!def) return;
      const cur = tier(a, c);
      if (cur >= 3) return toast(a, `${def.name}ของคุณอัปเกรดสูงสุดแล้ว`, 'ℹ️', false);
      if (!pay(a, D.TOOL_PRICES[cur])) return;
      a.tools = { ...a.tools, [c]: cur + 1 }; markMe(a); eqSweep(a);
      if (cur + 1 === 3) feed(`🛠️ ${a.name} อัปเกรด${def.name}ถึงระดับสูงสุด!`);
      return toast(a, `อัปเกรด ${def.icon}${def.name} เป็นระดับ ${cur + 1}: ${def.fx[cur]}`, '🛠️');
    },
    'petshop.buy': (a, m, s) => {                                  // adopt a pet at a pet shop (kept forever) and bring it out
      m.id = m.pet; const P = D.PETS[m.id]; if (!P || P.adm || P.bred) return;
      if (P.until && s.type !== 'xmasshow') return toast(a, '🎄 ของรุ่นจำกัด ซื้อได้ที่มุมโชว์คริสต์มาสริมถนนลานจัตุรัส', '🎄', false);
      if (P.until && now() >= P.until && !(a.pets || []).includes(m.id)) return toast(a, 'หมดเขตขายแล้ว (ของรุ่นจำกัด)', '🎄', false);
      a.pets = a.pets || [];
      if (a.pets.includes(m.id)) return toast(a, `คุณมี${P.name}แล้ว`, 'ℹ️', false);
      if (P.gem) { if (!godInf(a) && (a.gems || 0) < P.gem) return toast(a, `เพชรไม่พอ ต้องใช้ 💎${P.gem} (มี 💎${a.gems || 0})`, '💎', false); if (!godInf(a)) a.gems -= P.gem; feed(`💎 ${a.name} รับ${P.icon}${P.name} สัตว์เลี้ยงออร่ามาเลี้ยง!`); }
      else if (!pay(a, P.price)) return;
      a.pets.push(m.id); a.pet = m.id; markMe(a); joy(a, 6 + P.rar * 3); sendRoster();
      if (P.until) feed(`🎄 ${a.name} ได้${P.icon} ${P.name}แล้ว! ของรุ่นจำกัด ขายถึง 31 ธ.ค. เท่านั้น`);
      return toast(a, `${P.icon} รับ${P.name}มาเลี้ยงแล้ว! มันเดินตามคุณไปทุกที่ — แตะที่ตัวมันเพื่อเล่นด้วย`, '🐾');
    },
    'petshop.leash': (a, m, s) => {                                // a leash: walk your pet on a lead (switch it on / off in the 🐾 app)
      if (a.leash) return toast(a, 'คุณมีสายจูงแล้ว เปิด/ปิดได้ในแอพ 🐾 สัตว์เลี้ยง', 'ℹ️', false);
      if (!pay(a, PET_LEASH)) return;
      a.leash = 1; a.leashOn = 1; markMe(a); sendRoster();
      return toast(a, '🦮 ซื้อสายจูงแล้ว! ใส่ให้สัตว์เลี้ยงเรียบร้อย (ถอดได้ในแอพ 🐾)', '🦮');
    },
    'pshop.buy sweets.buy': (a, m, s) => {
      const id = m.item, it = D.ITEMS[id]; if (!it || !(s.items || (s.type === 'sweets' ? D.SWEETS : D.PSHOP).items).includes(id)) return;
      const q = clamp(Math.floor(+m.qty) || 1, 1, 20), unit = Math.ceil(it.base * D.PSHOP.markup);
      if (!pay(a, unit * q)) return;
      addItem(a, id, q); markMe(a); quest(a, 'buy', q); joy(a, 1);
      return toast(a, `ซื้อ ${it.icon}${it.name} x${q} ${money(unit * q)} · ใส่กระเป๋าแล้ว (กดใช้ในกระเป๋า 🎒)`, it.icon);
    },
    'tshop.buy': (a, m, s) => {
      const id = m.item, it = D.ITEMS[id]; if (!it || !D.TSHOP.items.includes(id)) return;
      const q = clamp(Math.floor(+m.qty) || 1, 1, 20), unit = Math.ceil(it.base * D.TSHOP.markup);
      if (!pay(a, unit * q)) return;
      addItem(a, id, q); markMe(a); quest(a, 'buy', q);
      return toast(a, `ซื้อ ${it.icon}${it.name} x${q} ${money(unit * q)} · อนุโมทนาบุญ 🙏`, '🪔');
    },
    'plantshop.seed': (a, m, s) => {                // 🌱 seed packets + 🪓🚿 the tools, into the bag
      const id = String(m.item || ''), pr = FARM.shopPrice(id, D.CROPS); if (!pr || !D.ITEMS[id]) return;
      const tool = Object.hasOwn(FARM.TOOL_PRICE, id); if (tool && a.inv?.[id] > 0) return toast(a, `มี${D.ITEMS[id].name}แล้ว`, 'ℹ️', false);
      const q = tool ? 1 : clamp(Math.floor(+m.qty) || 1, 1, 50);
      if (!pay(a, pr * q)) return;
      addItem(a, id, q); markMe(a);
      return toast(a, `ซื้อ ${D.ITEMS[id].icon}${D.ITEMS[id].name} x${q} แล้ว · อยู่ในกระเป๋า`, D.ITEMS[id].icon);
    },
    'furnshop.buy plantshop.buy': (a, m, s) => {                  // the furniture shop (and the plant nursery: garden pieces and potted plants only): delivered to your own house
      if (!a.hown) return toast(a, 'ต้องมีบ้านของตัวเองก่อน ซื้อบ้านได้ที่คุณจิ๋ม สำนักงานอสังหาฯ 🏡', '🛋️', false);
      if ((m.hfloor || m.hwall) && s.type === 'furnshop') {             // a floor or a wallpaper for the house: bought once, then chosen per storey in the home menu
        const fl = !!m.hfloor, id = String(m.hfloor || m.hwall), def = (fl ? D.HOME_FLOORS : D.HOME_WALLS)[id], key = fl ? 'hfl' : 'hwl';
        if (!def) return; if (!def.price || (a[key] || []).includes(id)) return toast(a, `มี${def.name}แล้ว`, 'ℹ️', false);
        if (!pay(a, def.price)) return;
        a[key] = [...(a[key] || []), id]; joy(a, 3); markMe(a);
        return toast(a, `ซื้อ${fl ? 'พื้น' : 'วอลเปเปอร์'} "${def.name}" แล้ว · เปลี่ยนได้ที่ 🛋️ จัดบ้าน › แท็บพื้น/ผนัง`, fl ? '🟫' : '🎨');
      }
      const f = D.FURNITURE[m.item]; if (!f || f.gift || f.craft) return;   // craft-only pieces come from the workshop
      if (f.nosale) return toast(a, 'แปลงผักเลิกขายแล้ว · ซื้อจอบที่ร้านต้นไม้ แล้วขุดดินในสวนเองได้เลย', '⛏️', false);
      if (s.type === 'plantshop' && f.cat !== 'garden' && !D.PLANT_INDOOR.includes(m.item)) return toast(a, 'ร้านต้นไม้ขายแต่ต้นไม้และของแต่งสวนนะ', '🌳', false);
      let key = m.item;
      if (f.multi) {                        // walls, doors, screens, garden pieces: buy as many as you need (up to 20 at a time)
        const max = f.max || FURN_MULTI_MAX, have = a.furniture.filter(k => fbase(k) === m.item).length, q = Math.min(clamp(Math.floor(+m.qty) || 1, 1, 20), max - have);
        if (q <= 0) return toast(a, `มี${f.name}ครบ ${max} ชิ้นแล้ว`, 'ℹ️', false);
        if (!pay(a, f.price * q)) return;
        const add = []; for (let n = 1, made = 0; made < q; n++) { const k = n === 1 ? m.item : `${m.item}#${n}`; if (!a.furniture.includes(k)) { add.push(k); made++; } }
        a.furniture = [...a.furniture, ...add]; joy(a, 1); markMe(a); town.wdAt = 0;
        return toast(a, `ซื้อ ${f.icon}${f.name} x${q} แล้ว (มี ${have + q} ชิ้น) · ส่งไปคลังบ้าน (ไม่อยู่ในกระเป๋า) วางได้ด้วยปุ่ม 🛋️ จัดบ้าน`, f.icon);
      } else if (a.furniture.includes(m.item)) return toast(a, `มี${f.name}แล้ว`, 'ℹ️', false);
      if (f.gem) { if (!godInf(a) && (a.gems || 0) < f.gem) return toast(a, `เพชรไม่พอ ต้องใช้ 💎${f.gem} (มี 💎${a.gems || 0})`, '💎', false); if (!godInf(a)) a.gems -= f.gem; }
      else if (!pay(a, f.price)) return;
      a.furniture = [...a.furniture, key]; joy(a, 5); markMe(a); town.wdAt = 0;
      return toast(a, `ซื้อ ${f.icon}${f.name} ส่งไปที่บ้านเลขที่ ${a.house + 1} แล้ว · ความสบาย +${f.comfort} (รวม ${comfort(a)}) · จัดวางได้ด้วยปุ่ม 🛋️ จัดบ้าน`, f.icon);
    },
    'dealer.buy dealer.sell': (a, m, s) => {   // the car showroom
      const v = D.VEHICLES[m.v]; if (!v) return;
      const own = (a.vehicles || []).includes(m.v);
      if ((v.hidden || v.admin && !isAdmin(a)) && !own) return toast(a, 'รุ่นนี้เลิกขายแล้ว', '🚗', false);
      if (v.locked && !own && m.a === 'buy') return toast(a, '🔒 รุ่นนี้ยังไม่เปิดขาย รอติดตามเร็วๆ นี้', '🚁', false);
      if (m.a === 'sell') {
        if (!own || !cd(a, 'dealer', 500, true)) return; if (v.gem) return toast(a, 'รถพิเศษ (เพชร) ขายคืนไม่ได้', '💎', false);
        if (m.v === 'police' && a.policeCar) return toast(a, 'รถสายตรวจเป็นของสถานีตำรวจ (ยืมใช้) ขายไม่ได้', '🚓', false);
        if (m.v === 'delivery' && a.riderBike) return toast(a, 'รถคันนี้เป็นของศูนย์ไรเดอร์ (ยืมใช้) ขายไม่ได้', '🛵', false); const back = Math.round(v.price * .6);
        a.vehicles = a.vehicles.filter(x => x !== m.v); if (a.ride === m.v) a.ride = ''; a.money += back; markMe(a); sendRoster();
        return toast(a, `ขาย${v.name}ให้โชว์รูม ได้ ${money(back)} (60%)`, '💰');
      }
      if (own) return toast(a, `มี${v.name}แล้ว`, 'ℹ️', false);
      if (v.until && now() >= v.until) return toast(a, 'หมดเขตขายแล้ว (ของรุ่นจำกัด)', '🎄', false);
      if (v.until && s.type !== 'xmasshow') return toast(a, '🎄 ของรุ่นจำกัด ซื้อได้ที่มุมโชว์คริสต์มาสริมถนนลานจัตุรัส', '🎄', false);
      if (v.job && a.career !== v.job) return toast(a, `${v.name} ขายเฉพาะตำรวจ`, '🚓', false);
      if (v.license && !(a.licenses || []).includes(v.license)) return toast(a, 'ต้องมีใบขับขี่ก่อน สอบได้ที่โชว์รูมรถ 🪪', '🪪', false);
      if (v.gem && isAdmin(a)) { /* admins: unlimited diamonds */ }
      else if (v.gem) { if ((a.gems || 0) < v.gem) return toast(a, `เพชรไม่พอ ต้องใช้ 💎${v.gem} (มี 💎${a.gems || 0})`, '💎', false); a.gems -= v.gem; }
      else if (!pay(a, v.price)) return;
      a.vehicles = [...(a.vehicles || []), m.v]; a.ride = m.v; eqSweep(a); joy(a, 15); a.mvb = moveCap(a); markMe(a); sendRoster();
      if (v.until) feed(`🎄 ${a.name} ได้${v.icon} ${v.name}แล้ว! ของรุ่นจำกัด ขายถึง 31 ธ.ค. เท่านั้น`);
      if (v.gem || v.price >= 250000) feed(`${v.gem ? '💎' : ''}${v.icon} ${a.name} ถอย${v.name}${v.gem ? ' รุ่นพิเศษ!' : 'ป้ายแดง!'}`);
      return toast(a, `ได้${v.name}แล้ว! กดปุ่ม ${v.icon} ขี่/ลงรถ ได้ทุกที่นอกอาคาร`, v.icon);
    },
  };
};
