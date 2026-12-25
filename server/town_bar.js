'use strict';
// 🍸 the night bar: drinks, stage, brawls: what runs in town. Rules = the files required here. Moved out of index.js (how it is joined: server/cmd.js `join`);
// a value index.js replaces is read and written as `town.name`, so is what a part further down the list in index.js gives.
const D = require('./data');
module.exports = town => {
const {
  accounts, addXp, allJobs, areaId, cd, clamp, credit, earn, feed, hCap, jobPay, lk, markMe, money, now, online, pay, quest, send, stat, toast,
} = town;

// 🍸 the night bar: how drunk someone is (it wears off with time), the karaoke stage and a bar fight (one of each at a time)
const drunkLv = a => a.dk ? Math.max(0, a.dk.v - (now() - a.dk.t) / 60000 * D.BAR.sober) : 0;
// when the tipsy / very drunk looks wear off (others see you sway until then)
const drunkPub = a => { const v = drunkLv(a), B0 = D.BAR, at = lim => v > lim ? now() + (v - lim) / B0.sober * 60000 : 0; return v > B0.tipsy ? [Math.round(at(B0.tipsy)), Math.round(at(B0.drunk))] : 0; };
let barBrawl = null;
const inBar = a => areaId(a) === 'r_bar';
const barView = () => {
  const t = now();
  if (town.barStage && town.barStage.until < t) town.barStage = null;
  if (barBrawl && barBrawl.until < t) barBrawl = null;
  return { sg: town.barStage ? { id: town.barStage.id, n: town.barStage.name, song: town.barStage.song, until: town.barStage.until, tips: town.barStage.tips } : null, br: barBrawl ? { n: barBrawl.name, until: barBrawl.until } : null };
};
const barTell = () => { for (const o of online.values()) if (inBar(o)) markMe(o); };

// A guest's streak belongs to one game night, including the hours after midnight.
const barStreak99 = new WeakMap();
function drink99(a, id, t) {
  const h = D.hourAt(t);
  if (h >= D.CLOCK.dawn && h < D.CLOCK.dusk) return barStreak99.delete(a);
  const night = D.dayAt(t) - (h < D.CLOCK.dawn ? 1 : 0);
  let run = barStreak99.get(a);
  if (!run || run.night !== night || run.id !== id) {
    run = { id, night, count: 0 };
    barStreak99.set(a, run);
  }
  if (++run.count === 3) send(a, { t: 'bar99' });
}
function barAct(a, s, m) {
  const B0 = D.BAR, t = now();
  if (s.type === 'bar' && m.a === 'drink') {
    const d = B0.drinks[m.id]; if (!d) return;
    if (!cd(a, 'bdrink', 1200, true)) return;
    if (d.drunk > 0 && drunkLv(a) >= B0.max - 5) return toast(a, 'บาร์เทนเดอร์ไม่ขายแอลกอฮอล์ให้แล้ว คุณเมามากเกินไป! ลองน้ำเปล่าหรือกาแฟดำก่อนนะ', '🙅', false);
    if (!pay(a, d.price)) return;
    drink99(a, m.id, t);
    a.dk = { v: clamp(drunkLv(a) + d.drunk, 0, B0.max), t };
    if (d.health) a.health = clamp(a.health + d.health, 1, hCap(a));
    town.joy(a, d.happy); stat(a, 'drinks'); markMe(a); town.sendRoster(); town.FX0(a, 'pick');
    const bt = [...online.values()].find(o => o !== a && o.career === 'bartender' && inBar(o));   // 🍸 a bartender on shift gets a tip
    if (bt) { earn(bt, Math.max(5, Math.round(d.price * .15)), true); toast(bt, `💵 ${a.name} สั่ง${d.icon}${d.name} ทิปให้คุณ ${money(Math.max(5, Math.round(d.price * .15)))}`, '🍸'); }
    const v = drunkLv(a);
    if (d.drunk > 0 && v >= B0.brawl && !barView().br && Math.random() < B0.brawlChance) {   // 🥊 too much: a fight breaks out, the police are called
      barBrawl = { lk: lk(a), name: a.name, until: t + B0.brawlFor * 1000 };
      town.joy(a, -6); feed(`🚨 ${a.name} เมาอาละวาดที่บาร์ชิลล์ราตรี! ตำรวจกำลังไป`);
      for (const o of online.values()) if (o.career === 'police' && o !== a) toast(o, '🚨 แจ้งเหตุ: มีคนเมาก่อเรื่องที่บาร์ชิลล์ราตรี! รีบไประงับเหตุที่เคาน์เตอร์บาร์ ได้รางวัล', '🚓');
      barTell();
      return toast(a, `🥴 คุณเมาจนหาเรื่องคนอื่น! มีคนแจ้งตำรวจแล้ว... (ถ้าตำรวจมาจะโดนปรับ ${money(B0.brawlFine)})`, '🚨', false);
    }
    return toast(a, `${d.icon} ${d.name} ${d.drunk < 0 ? 'สร่างขึ้นหน่อยแล้ว' : v >= B0.drunk ? 'เริ่มเดินเซแล้วนะ 🥴' : v >= B0.tipsy ? 'กรึ่มๆ กำลังดี 😊' : 'ชื่นใจ!'}`, d.icon);
  }
  if (s.type === 'bar' && m.a === 'calm') {   // 🚓 an officer calms the fight down
    const br = barView().br; if (!br) return toast(a, 'ตอนนี้ไม่มีเหตุวุ่นวายในบาร์', '🍸', false);
    if (a.career !== 'police' && !allJobs(a)) return toast(a, 'ต้องเป็นตำรวจถึงจะระงับเหตุได้ (ไปสมัครที่สถานีตำรวจ)', '👮', false);
    if (barBrawl.lk === lk(a)) return toast(a, 'คุณเป็นคนก่อเรื่องเองนะ!', '🥴', false);
    const p = Math.round(B0.brawlPay * jobPay(a)), o = accounts.get(barBrawl.lk);
    barBrawl = null; earn(a, p); quest(a, 'job_police'); addXp(a, 1); town.joy(a, 6); markMe(a);
    if (o) { const f = Math.min(Math.max(0, Math.floor(o.money)), B0.brawlFine); o.money -= f; o.dk = { v: Math.min(drunkLv(o), B0.tipsy), t: now() }; markMe(o); if (o.ws) toast(o, `👮 ${a.name} มาระงับเหตุแล้ว โดนปรับ ${money(f)} · สร่างเมาขึ้นเยอะเลย`, '🚓', false); }
    feed(`🚓 ${a.name} ระงับเหตุวุ่นวายที่บาร์ได้สำเร็จ`); barTell(); town.sendRoster();
    return toast(a, `🚓 ระงับเหตุเรียบร้อย! ได้รางวัล ${money(p)}`, '🚓');
  }
  if (s.type === 'bstage' && m.a === 'sing') {   // 🎤 hold the stage for a minute
    const st0 = barView().sg; if (st0 && st0.id !== a.id) return toast(a, `${st0.n} กำลังร้องอยู่ รอคิวก่อนนะ`, '🎤', false);
    if (st0) return toast(a, 'คุณกำลังร้องอยู่แล้ว', '🎤', false);
    if (!cd(a, 'bsing', B0.singCd * 1000)) return;
    const song = B0.songs[+m.i] || B0.songs[Math.floor(Math.random() * B0.songs.length)];
    town.barStage = { id: a.id, lk: lk(a), name: a.name, song, until: t + B0.sing * 1000, tips: 0 };
    town.joy(a, B0.singJoy + (drunkLv(a) >= B0.tipsy ? 4 : 0)); stat(a, 'sing'); markMe(a); town.sendRoster();
    for (const o of online.values()) if (inBar(o) && o !== a) toast(o, `🎤 ${a.name} ขึ้นเวทีร้องเพลง "${song}" · ให้ทิปได้ที่เวที`, '🎶');
    barTell(); return toast(a, `🎤 ขึ้นเวทีแล้ว! ร้องเพลง "${song}" · คนในบาร์ให้ทิปได้นะ`, '🎶');
  }
  if (s.type === 'bstage' && m.a === 'tip') {
    const st0 = barView().sg, amt = +m.amt; if (!st0) return toast(a, 'ตอนนี้ไม่มีใครร้องเพลง', '🎤', false);
    if (st0.id === a.id) return toast(a, 'ทิปตัวเองไม่ได้นะ 😆', '🎤', false);
    if (!B0.tips.includes(amt) || !cd(a, 'btip', 1500, true)) return;
    const o = online.get(st0.id); if (!o) return;
    if (!pay(a, amt)) return;
    town.barStage.tips += amt; credit(o, amt, a); town.joy(o, 2); markMe(a);
    toast(o, `💵 ${a.name} ทิปให้ ${money(amt)}! ร้องต่อเลย 🎶`, '🎤'); barTell();
    return toast(a, `💵 ทิป ${money(amt)} ให้${o.name}แล้ว`, '🎤');
  }
}

return {
  barAct, barView, drunkLv, drunkPub, inBar,
};
};
