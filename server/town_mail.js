'use strict';
// ✉️ letters with gifts, festivals, pet eggs: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data'), FEST = require('./fest'), YGIFT = require('./yeargift');
module.exports = town => {
const {
  credit, feed, isAdmin, markMe, money, now, online, send, toast,
} = town;

// ------------------------------------------------------------------ system letters (with gifts you claim in the mailbox)
// ------------------------------------------------------------------ 🎉 festivals (server/data.js FESTS): which one is on now, its gifts, the New Year fireworks
const BKK = FEST.BKK;
const festNow = (t = now()) => FEST.current(D.FESTS, t, town.festForce), festView = () => FEST.view(festNow(), now());
function festGive(a) {
  const F = festNow(); if (!F || !a.login || F.test && !isAdmin(a)) return;   // a test preview only gives the admin the gifts
  const got = a.festGot || (a.festGot = {}), key = F.f.id + ':' + new Date(F.start + BKK).getUTCFullYear() + (F.test ? 't' : '');
  if (F.f.gift && !got[key]) { got[key] = 1; const g = F.f.id === 'newyear' ? { ...F.f.gift, money: new Date(F.start + BKK).getUTCFullYear() + 1 } : F.f.gift; sysMail(a, F.f.mail || `${F.f.icon} สุขสันต์เทศกาล${F.f.name}!`, g); }   // New Year: ฿ = the new year (2027, 2028 …)
  if (F.f.daily === 'angpao') {
    const dk = key + ':' + town.dayKey(); if (got[dk]) return; got[dk] = 1;
    const tot = D.ANGPAO.reduce((n, x) => n + x[1], 0); let r = Math.random() * tot, amt = D.ANGPAO[0][0]; for (const [v, w] of D.ANGPAO) { if ((r -= w) < 0) { amt = v; break; } }
    const gem = Math.random() < .08 ? 8 : 0;
    sysMail(a, `🧧 อั่งเปาวันนี้มาแล้ว! ซินเจียยู่อี่ ซินนี้ฮวดไช้\n\nเปิดซองดูสิว่าได้เท่าไหร่ (พรุ่งนี้มารับซองใหม่ได้อีกจนจบเทศกาล)`, gem ? { money: amt, gems: gem } : { money: amt });
  }
  for (const k of Object.keys(got)) if (!k.startsWith(F.f.id + ':') && Object.keys(got).length > 40) delete got[k];   // keep the record small
  a.sd = true;
}
let nyShown = 0;
const nyShow = (y, test) => { if (!test) feed(`🎆 สวัสดีปีใหม่ ${y + 543}! พลุทั้งเมืองที่ลานน้ำพุ`); for (const o of online.values()) send(o, { t: 'fw', k: 'ny', y: y + 543 }); };   // 🎆 midnight: public/fireworks.js plays the whole show
function festTick() {
  const S = FEST.show(now(), 16e3); if (S && nyShown !== S.mid) { nyShown = S.mid; setTimeout(nyShow, S.wait, S.year); }
  for (const o of online.values()) festGive(o);
}
setInterval(() => { try { festTick(); town.riftTick(); } catch (e) { console.error('festTick', e); } }, 15e3).unref?.();
const mailTrim = L => { for (let i = L.length - 1; L.length > 50 && i >= 0; i--) if (!(L[i].gift && !L[i].got)) L.splice(i, 1); return L; };   // the newest 50, but an unclaimed gift is never pushed out
function sysMail(o, text, gift, from = '🏙️ เมือง Lifetown', go) {   // go: the letter's button also opens that window (public/gang.js 'mail')
  mailTrim(o.mail = [{ id: now() + '' + (town.mailSeq = (town.mailSeq + 1) % 1000), from, text, t: now(), read: 0, ...(gift ? { gift, got: 0 } : {}), ...(go ? { go } : {}) }, ...(o.mail || [])]);
  o.sd = true; town.dirty = true;
  if (o.ws) { markMe(o); send(o, { t: 'mail', list: o.mail }); toast(o, 'มีจดหมายใหม่ เปิดอ่านที่ ✉️', '📬'); }
}
function mailClaim(a, id, pick) {
  const x = (a.mail || []).find(y => y.id === id); if (!x || !x.gift || x.got) return;
  if (x.gift.pick) { const r = YGIFT.claim(x.gift, pick, now()); if (r.old) return send(a, { t: 'kicked', msg: r.why }); if (!r.outfit) return toast(a, r.why, '🎁', false); x.gift = { outfit: r.outfit }; send(a, { t: 'picked', id, outfit: r.outfit }); }   // 🎁 the year-end gift: one of three
  x.got = 1; x.read = 1; const g = x.gift;
  if (g.eggs) town.addItem(a, 'petegg', g.eggs);
  if (g.gems) a.gems = (a.gems || 0) + g.gems;
  if (g.money) credit(a, g.money);
  if (g.vehicle && D.VEHICLES[g.vehicle] && !(a.vehicles || []).includes(g.vehicle)) a.vehicles = [...(a.vehicles || []), g.vehicle];
  if (g.items) for (const [k, q] of Object.entries(g.items)) if (D.ITEMS[k] && q > 0) town.addItem(a, k, q);
  if (g.outfit && D.OUTFITS[g.outfit] && !(a.outfits || []).includes(g.outfit)) { a.outfits = [...(a.outfits || []), g.outfit]; town.sendRoster(); }
  a.sd = true; markMe(a); send(a, { t: 'mail', list: a.mail });
  toast(a, `รับของขวัญแล้ว:${g.vehicle && D.VEHICLES[g.vehicle] ? ` ${D.VEHICLES[g.vehicle].icon}${D.VEHICLES[g.vehicle].name}` : ''}${g.eggs ? ` 🥚 ไข่สัตว์เลี้ยง x${g.eggs}` : ''}${g.gems ? ` 💎${g.gems}` : ''}${g.money ? ` ${money(g.money)}` : ''}${g.items ? Object.entries(g.items).map(([k, q]) => ` ${D.ITEMS[k]?.icon || ''}${D.ITEMS[k]?.name || k} x${q}`).join('') : ''}${g.outfit ? ` 🎽 ${a.gender === 'f' && D.OUTFITS[g.outfit]?.nf || D.OUTFITS[g.outfit]?.name} (เก็บเข้าตู้เสื้อผ้าแล้ว · ใส่ได้ที่ ⚙️ ตั้งค่า → ชุด)` : ''}${g.eggs ? ' · เปิดไข่ได้ในกระเป๋า 🎒' : ''}`, '🎁');
}
// New Year 2570 gift: everyone who joined by 31 Dec 2569 (Bangkok) gets the Santa outfit by mail, once
const SANTA_END = Date.parse('2027-01-01T00:00:00+07:00');
function santaGift(a) {
  if (a.santa || (a.created || 0) >= SANTA_END || !a.login || a.login === '__meta') return;
  a.santa = 1;
  sysMail(a, `🎄 ถึง ${a.name} ชาวเมืองที่รัก\n\nขอบคุณจากใจที่เลือกมาใช้ชีวิตอยู่ในเมืองเล็กๆ แห่งนี้ ทุกก้าวที่คุณเดิน ทุกงานที่คุณทำ ทุกคำทักทายที่คุณมอบให้เพื่อนบ้าน คือสิ่งที่ทำให้เมืองนี้มีชีวิต\n\nปีนี้เมืองของเราเติบโตขึ้นได้ก็เพราะมีคุณอยู่ด้วย เราจึงขอมอบ ชุดซานต้า ชุดพิเศษที่มีเฉพาะชาวเมืองรุ่นแรกเท่านั้น เป็นของขวัญแทนคำขอบคุณ\n\nขอให้ปีใหม่นี้ของคุณเต็มไปด้วยรอยยิ้ม ความสุข และเรื่องดีๆ ทั้งในเมืองนี้และในชีวิตจริง แล้วมาสร้างความทรงจำด้วยกันต่อนะ ❤️\n\nสวัสดีปีใหม่ 2570 🎁\nด้วยรัก จากทีมงาน Lifetown ชีวิตนี้ปั้นได้`, { outfit: 'santa' });
}
function yearGift(a) { if (YGIFT.due(a, now())) { a.yg = 1; sysMail(a, YGIFT.text(a.name), YGIFT.gift()); } }
function apologyGift(a) {
  if (a.apology1204 || a.guest || !a.login || a.login === '__meta') return;
  if ((a.created || 0) >= Date.parse('2026-12-05T00:00:00+07:00')) { a.apology1204 = 1; return; }   // joined after the bad update: nothing to apologise for
  a.apology1204 = 1;
  a.gems = (a.gems || 0) + 50;
  a.sd = true; town.dirty = true;
  sysMail(a, `🙏 ขออภัยชาวเมือง ${a.name} จากใจจริง\n\nจากการอัพเดทระบบล่าสุดที่เกิดความผิดพลาด ทำให้ข้อมูลบางส่วนและร้านค้ามีปัญหาชั่วคราว ตอนนี้ทีมงานได้ตรวจสอบและแก้ไขระบบบันทึกข้อมูลทั้งหมดให้เสถียรเรียบร้อยแล้วครับ\n\nทางเมืองขอมอบ 💎 50 เพชร (เข้าบัญชีให้เรียบร้อยแล้ว · รับได้ครั้งเดียวต่อบัญชี) เพื่อเป็นการขอโทษและขอบคุณทุกคนที่อดทนรอและอยู่กับ Lifetown เสมอมานะครับ ❤️\n\n— ทีมงาน Lifetown ชีวิตนี้ปั้นได้`);
  setTimeout(() => { if (a.ws) { markMe(a); toast(a, '💎 ขออภัยในความไม่สะดวกจากการอัพเดท! มอบชดเชย 💎50 เพชรเข้าบัญชีให้แล้วครับ', '🙏'); } }, 1800);
}
// a mystery egg: hatches into a pet you do not have yet (rarer ones less often)
// tiers: 1 any normal pet · 2 rarity 3+ · 3 rarity 4+ · 4 the space pets; nothing left to hatch = diamonds back (more for the dearer eggs)
const EGG_POOL = { 1: p => !p.gem && !p.adm && !p.bred, 2: p => !p.gem && !p.adm && !p.bred && p.rar >= 3, 3: p => !p.adm && !p.bred && p.rar >= 4, 4: p => p.space }, EGG_BACK = { 1: 30, 2: 60, 3: 80, 4: 150 };
function hatchEgg(a, id = 'petegg') {
  const tier = D.ITEMS[id]?.egg; if (!tier || !(a.inv[id] > 0)) return;
  town.addItem(a, id, -1);
  return givePet(a, EGG_POOL[tier], EGG_BACK[tier], tier);
}
// a random pet the player does not have yet (rarer ones less often): added, called out and celebrated; all owned = 💎30
function givePet(a, ok = EGG_POOL[1], back = 30, egg = 1) {
  const pool = Object.entries(D.PETS).filter(([k, p]) => ok(p) && !(a.pets || []).includes(k));   // 💎 aura pets and 👽 admin pets are never in normal eggs
  if (!pool.length) { a.gems = (a.gems || 0) + back; markMe(a); toast(a, `คุณมีสัตว์เลี้ยงในไข่ใบนี้ครบแล้ว! ไข่กลายเป็น 💎${back}`, '💎'); return null; }
  const W = { 1: 50, 2: 25, 3: 12, 4: 5, 5: 1.5 }, tot = pool.reduce((t, [, p]) => t + (W[p.rar] || 1), 0);
  let r = Math.random() * tot, id = pool[0][0];
  for (const [k, p] of pool) { r -= W[p.rar] || 1; if (r <= 0) { id = k; break; } }
  const P = D.PETS[id]; a.pets = [...(a.pets || []), id]; a.pet = id; markMe(a); town.sendRoster(); town.joy(a, 8 + P.rar * 3);
  send(a, { t: 'hatch', id, rar: P.rar, egg });
  if (P.rar >= 4) feed(`🥚 ${a.name} ฟักไข่ได้ ${P.icon}${P.name} สุดหายาก!`);
  toast(a, `🐣 ไข่ฟักแล้ว! ได้ ${P.icon}${P.name} มาเลี้ยง เดินตามคุณอยู่`, '🐣');
  return id;
}

return {
  apologyGift, festNow, festView, givePet, hatchEgg, mailClaim, mailTrim, nyShow, santaGift, sysMail, yearGift,
};
};
