'use strict';
// 🛕 temple and weddings: praying, alms, fortune sticks, bells, the ceremony. A building or spot pressed ('type.action') → who does it (how it works: server/act.js).
const D = require('./data'), EER = require('./eerie'), FAM = require('./family'), MR = require('./marry');
module.exports = town => {
  const {
    accounts, addItem, areaId, cd, credit, dayKey, eCap, enLog, famChanged, famWed, hhmm, hourNow, joy, lk, lvl, markMe, money, need, now, nxEv, online, pay, rint,
    send, spend, stat, toast, wedView,
  } = town;
  return {
    'wed.buy': (a, m, s) => {                        // 💍 a ring: one at a time, used up when a proposal is accepted
      const R = Object.hasOwn(D.RINGS, m.tier) && D.RINGS[m.tier]; if (!R) return;
      if (a.ring) return toast(a, 'คุณมีแหวนอยู่แล้ว', '💍', false); if (a.spouse || a.fam?.id) return toast(a, 'คุณแต่งงานแล้ว', '💞', false);
      if (R.gems) { if ((a.gems || 0) < R.gems) return toast(a, `เพชรไม่พอ (ต้องใช้ 💎${R.gems})`, '💎', false); a.gems -= R.gems; } else if (!pay(a, R.price)) return;
      a.ring = m.tier; a.sd = true; markMe(a); send(a, wedView(a));
      return toast(a, `ได้${R.icon}${R.name}แล้ว! ขอเพื่อนสนิท หรือแฟนที่เป็นชาวเมืองแต่งงานได้เลย`, R.icon);
    },
    'wed.propose': (a, m, s) => {
      if (!cd(a, 'wedask', 5000)) return;
      const b = online.get(+m.id), err = MR.canPropose(a, b, now()); if (err) return toast(a, err, '💍', false);
      if (!b.ws) return toast(a, `${b.name}ไม่ได้ออนไลน์`, '💍', false);
      if (town.wed) return toast(a, 'ตอนนี้มีงานแต่งอีกคู่อยู่ รอให้จบก่อนนะ', '💒', false);
      b.wedAsk = { from: lk(a), at: now() }; send(b, { t: 'wedask', id: a.id, name: a.name, ring: a.ring });
      return toast(a, `💍 ขอ${b.name}แต่งงานแล้ว รอคำตอบนะ...`, '💍');
    },
    'wed.bless': (a, m, s) => {
      if (!town.wed?.began) return toast(a, 'ตอนนี้ไม่มีพิธีแต่งงาน', '💒', false);
      if (lk(a) === town.wed.a || lk(a) === town.wed.b) return toast(a, 'เจ้าบ่าวเจ้าสาวรอรับคำอวยพรอยู่นะ 😊', '💒', false);
      town.wed.bless = town.wed.bless || []; if (town.wed.bless.includes(lk(a))) return toast(a, 'อวยพรไปแล้ว ขอบคุณนะ', '🎉', false);
      town.wed.bless.push(lk(a)); addItem(a, 'wedcake', 1); joy(a, 8); markMe(a);
      for (const x of [town.wed.a, town.wed.b]) { const o = accounts.get(x); if (o?.ws) toast(o, `🎉 ${a.name} อวยพรให้คุณทั้งคู่`, '🎉'); }
      return toast(a, '🎉 อวยพรแล้ว ได้ 🎂 ขนมแต่งงาน', '🎂');
    },
    // ---------------- the temple
    'wpray.pray': (a, m, s) => {
      if (!cd(a, 'pray', 60000)) return;
      const has = (a.inv.offering || 0) > 0;
      if (has) addItem(a, 'offering', -1); else if (!pay(a, D.TEMPLEQ.pray)) return;
      const amu = (a.inv.amulet || 0) > 0, mins = D.TEMPLEQ.blessMin * (amu ? 2 : 1);
      a.bless = now() + mins * 60000; joy(a, has ? 12 : 8); stat(a, 'pray'); stat(a, 'merit'); markMe(a);
      send(a, { t: 'tfx', kind: 'pray' }); nxEv(a, 'pray');
      if (a.prayDay !== dayKey()) {         // 🙏 merit of the day: the first prayer each (real) day gives energy + money, every 5th day also gems
        a.prayDay = dayKey(); a.prayDays = (a.prayDays || 0) + 1;
        const cash = Math.min(600, 150 + lvl(a) * 20), en = 25, gem = a.prayDays % 5 === 0 ? 3 : 0;
        enLog(a, Math.min(eCap(a), a.energy + en) - a.energy, 'ทำบุญประจำวัน'); a.energy = Math.min(eCap(a), a.energy + en); credit(a, cash); if (gem) a.gems = (a.gems || 0) + gem; markMe(a);
        toast(a, `🪷 บุญประจำวัน! +⚡${en} +${money(cash)}${gem ? ` +💎${gem}` : ''} · ทำบุญมาแล้ว ${a.prayDays} วัน (ครบทุก 5 วันรับ 💎3)`, '🪷');
      }
      setTimeout(() => { const s = EER.merit(hourNow(), a.name); if (s) toast(a, s, '🕯️', false); }, 1800);   // 🌙 at night the merit goes to... you
      return toast(a, `🙏 ไหว้พระขอพร${has ? 'ด้วยชุดธูปเทียนดอกไม้' : ` (ค่าธูปเทียน ${money(D.TEMPLEQ.pray)})`} · ได้รับพร ${mins} นาที${amu ? ' (ผ้ายันต์นำโชค 🧧 x2)' : ''}: รายได้ทุกอย่าง +5% ✨ ความสุขเพิ่ม`, '🙏');
    },
    'wpray.wish': (a, m, s) => {                    // 👶 married to a townsperson: ask for a child (two real days)
      const err = FAM.wish(a, now()); if (err) return toast(a, err, '👶', false);
      joy(a, 8); famChanged(a); send(a, { t: 'tfx', kind: 'pray' }); return toast(a, '🙏 ขอพรแล้ว อีก 2 วันนกกระสาจะมาส่งที่บ้าน', '👶');
    },
    'wed.npc': (a, m, s) => famWed(a),
    'wpray.alms': (a, m, s) => {                    // monks: the morning alms round through town
      if (!need(a, 'monk')) return;
      if (a.alms) return toast(a, 'กำลังบิณฑบาตอยู่ เดินตามลูกศรไปจุดต่อไป', '🙏', false);
      const h = hourNow(); if (h < D.TEMPLEQ.almsFrom || h >= D.TEMPLEQ.almsTo) return toast(a, `ออกบิณฑบาตได้ช่วงเช้า ${hhmm(D.TEMPLEQ.almsFrom)}–${hhmm(D.TEMPLEQ.almsTo)}`, '🌅', false);
      if ((a.almsDay || -1) === D.dayAt(now())) return toast(a, 'วันนี้ออกบิณฑบาตไปแล้ว พรุ่งนี้เช้าค่อยออกใหม่', '🙏', false);
      if (!spend(a, 6)) return;
      const doors = D.STATIONS.filter(x => x.type === 'door' && x.area === 'town' && x.house === undefined && !x.renov).sort(() => Math.random() - .5);
      const pts = []; for (const d of doors) { if (pts.length >= D.TEMPLEQ.almsStops) break; if (pts.every(p => Math.hypot(p[0] - d.x, p[1] - d.y) > 12)) pts.push([d.x, d.y + 1.2, d.label]); }
      a.alms = { pts, got: pts.map(() => 0), t0: now() }; a.almsDay = D.dayAt(now()); markMe(a);
      return toast(a, `🙏 ออกบิณฑบาต ${pts.length} จุด เดินตามลูกศรได้เลย ครบแล้วกลับมาที่โบสถ์`, '🙏');
    },
    'siamsi.shake': (a, m, s) => {
      if (!cd(a, 'siamsi', 20000)) return;
      if (!pay(a, 10)) return;
      const n = rint(1, 28), f = D.FORTUNES[(n * 7 + D.dayAt(now())) % D.FORTUNES.length];
      joy(a, 2); markMe(a); nxEv(a, 'siamsi');
      return send(a, { t: 'siamsi', n, text: f, luck: ['ดีมาก', 'ดี', 'ปานกลาง', 'ดีมาก', 'ดี'][n % 5] });
    },
    'wbell.ring': (a, m, s) => {
      if (!cd(a, 'bell', 3000, true)) return;
      for (const o of online.values()) if (o.ws && areaId(o) === 'temple') send(o, { t: 'tfx', kind: 'bell', x: s.x, y: s.y - 2.2, by: a.id });
      if (cd(a, 'bellJoy', 60000, true)) { joy(a, 2); markMe(a); }
      return;
    },
  };
};
