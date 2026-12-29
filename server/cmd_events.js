'use strict';
// 🎉 what happens in town: nights, fairs, contests, the mayor, building together. What the page asks → who does it (how it works: server/cmd.js).
const CALN = require('./calendar'), CR = require('./craft'), D = require('./data'), FEST = require('./fest'), HM = require('./homes'),
  MY = require('./mayor');
module.exports = town => {
  const {
    DSC, FC, MAYOR, NM, ST, accounts, addItem, arcEnd, areaId, aucEnds, cd, coopView, coupleTop, cuSendAll, cuState, dayKey, ev7Claim, ev7Mark,
    ev7View, faceOf, feed, fishCol, ghostBoard, hgOp, hqGameEnd, isAdmin, joy, lk, lkView, lottoNext, markMe, mayorOp, mayorRoll, money, now, online,
    pay, petBondLv, projGive, projUse, projView, recView, riftBcast, riftFinish, riftStart, send, stat, sus, thNow, toast, voteCount, weekKey,
    weekOp, wkAucTick, wwSendAll, wwSkill, znSendAll,
  } = town;
  return {
    znjoin: (a, m) => { if (!town.zn || town.zn.ph !== 'warn') return; if (m.ok) { town.zn.joined.add(a.id); toast(a, '✅ ลงทะเบียนร่วมคืนปล่อยผีแล้ว! ออกมารอนอกอาคารเลย', '🧟'); } else { town.zn.joined.delete(a.id); toast(a, '🛡️ ข้ามคืนปล่อยผีรอบนี้แล้ว ใช้ชีวิตและเข้าบ้านได้ตามปกติ', '🛡️'); } return znSendAll(); },
    cujoin: (a, m) => { if (!town.cu || town.cu.ph !== 'warn' || a.guest) return; if (m.ok) { town.cu.joined.add(a.id); toast(a, '✅ เข้าร่วม "ใครคือคนร้าย" แล้ว! รอเริ่มเกม', '🕵️'); } else town.cu.joined.delete(a.id); cuSendAll(); return; },
    cuvote: (a, m) => { if (!town.cu || town.cu.ph !== 'vote' || !town.cu.alive.has(a.id)) return; const v = +m.id; if (town.cu.votes.has(a.id)) return toast(a, 'โหวตไปแล้วรอบนี้', '🗳️', false); if (v === a.id || !town.cu.alive.has(v)) return; town.cu.votes.set(a.id, v); toast(a, `🗳️ โหวต ${online.get(v)?.name || ''} แล้ว`, '🗳️'); send(a, cuState(a)); return; },
    wwjoin: (a, m) => { if (!town.ww || town.ww.ph !== 'warn') return; if (m.ok) { town.ww.joined.add(a.id); toast(a, '✅ ลงทะเบียนร่วมคืนหมาป่าแล้ว! เตรียมวิ่งหนีได้เลย', '🐺'); } else { town.ww.joined.delete(a.id); toast(a, '🛡️ ข้ามคืนหมาป่ารอบนี้แล้ว ใช้ชีวิตและเข้าบ้านได้ตามปกติ', '🛡️'); } return wwSendAll(); },
    haunt: (a, m) => hgOp(a, m),
    week: (a, m) => weekOp(a, m),   // 🎬 the story of the week
    cab: (a, m) => town.cabOp(a, m),   // 🕹️ the town's arcade machine
    cap: (a, m) => town.capOp(a, m),   // 📮 the time capsule
    pcd: (a, m) => town.pcdOp(a, m),   // 💌 postcards to friends who have been away
    nyp: (a, m) => town.nypOp(a, m),   // 📸 the group picture of New Year's night
    ngb: (a, m) => town.ngbOp(a, m),   // 🍱 the neighbours' square
    meet: (a, m) => town.meetOp(a, m),   // 📅 an appointment with a townsperson
    plot: (a, m) => town.plotOp(a, m),   // 🃏 แผนซ้อนแผน
    fair: (a, m) => {                       // the end of a fair mini-game: the score is checked against how long the game took
      const g = a.fairG;
      if (g && m.op === 'grab' && g.k === 'claw' && m.id === g.id && g.grab == null) {   // 🧸 the claw closes: tell only now whether that toy holds
        const x = +m.x; if (!Number.isFinite(x)) return;
        let i = -1, best = D.ARCADE.claw.aim; g.toys.forEach((t, j) => { const d = Math.abs(t.x - x); if (d <= best) { best = d; i = j; } });
        g.grab = i; g.gx = x; return send(a, { t: 'clawgrab', i, hold: i >= 0 ? g.hold[i] : 0 });
      }
      if (!g || m.op !== 'end' || m.id !== g.id) return; a.fairG = null;
      if (g.cab) return town.cabEnd(a, g, m);
      if (g.hq) return hqGameEnd(a, g, m);
      if (g.arc) return arcEnd(a, g, m);
      const G0 = D.FAIR.games[g.k], secs = (now() - g.t) / 1000;
      const sc = Math.max(0, Math.min(G0.max, Math.floor(+m.score) || 0)), ok = secs >= G0.min && secs < 180, cash = ok ? G0.pay[Math.min(sc, G0.pay.length - 1)] || 0 : 0;
      const got = [];
      if (cash) { a.money += cash; a.earned = (a.earned || 0) + cash; got.push(money(cash)); }
      if (ok && sc >= G0.max) {
        const _fd = dayKey(); if (a.fairGD !== _fd) { a.fairGD = _fd; a.fairGN = 0; }
        a._fairMax = (a._fairMax || 0) + 1; if (a._fairMax >= 5 && !isAdmin(a)) sus(a, 'fair_max');
        if ((a.fairGN || 0) < 3) { a.fairGN = (a.fairGN || 0) + 1; a.gems = (a.gems || 0) + 1; got.push('💎1'); }
        addItem(a, 'parkplush', 1); got.push('🧸 ตุ๊กตารางวัลใหญ่'); feed(`🎪 ${a.name} เล่น${G0.name}ได้คะแนนเต็ม!`);
      } else { a._fairMax = 0; }
      joy(a, 5); markMe(a); stat(a, 'fairgame');
      return toast(a, `${G0.name}: ได้ ${sc} คะแนน${got.length ? ' · รางวัล ' + got.join(' · ') : ' · เสียดายจัง ลองใหม่นะ'}`, '🎪', !!got.length);
    },
    lkv: (a, m) => { if (!cd(a, 'lkv', 600, true)) return; return send(a, lkView(a)); },
    ev7: (a, m) => { if (!cd(a, 'ev7', 600, true)) return; ev7Mark(a); if (m.op === 'claim') return ev7Claim(a); return send(a, ev7View(a)); },   // (view also counts today for players who stayed online past midnight)
    mayor: (a, m) => { if (a.down) return; if (!cd(a, 'mayor', 400, true)) return; return mayorOp(a, m); },
    coop: (a, m) => send(a, coopView(a)),
    ghost: (a, m) => ghostBoard(a),
    proj: (a, m) => m.op === 'give' ? projGive(a, m) : m.op === 'use' ? projUse(a, m) : send(a, projView(a)),
    fcbait: (a, m) => {                        // 🪱 contest bait: only while the contest runs, 5 for 250 LC
      if (!town.fc || now() > town.fc.end) return toast(a, 'เหยื่อแข่งตกปลาขายเฉพาะช่วงแข่ง (ทุกวัน 20:00)', '🪱', false);
      if (!cd(a, 'fcbait', 800)) return;
      if (!pay(a, 250)) return;
      addItem(a, 'fcbait', 5); markMe(a); return toast(a, 'ได้เหยื่อแข่งตกปลา 🪱 x5 · ใช้เองตอนแข่ง ปลาที่ตกได้หนักขึ้น 20–50%', '🪱');
    },
    frecs: (a, m) => send(a, recView()),
    cal: (a, m) => {                            // 📅 phone app: every timed event in one place
      wkAucTick(); mayorRoll(); const th = thNow(), wk = weekKey(), today20 = Date.parse(th.day + 'T20:00:00+07:00');
      const top = HM.board([...accounts.values()], wk, 1)[0], run = MY.posters(town.elect.c, voteCount(), l => faceOf(accounts.get(l)));
      return send(a, { t: 'cal', fc: town.fc ? { end: town.fc.end } : { at: now() < today20 ? today20 : today20 + 864e5 }, prize: FC.prizes[0], join: FC.join, min: FC.min, weekEnd: aucEnds(),
        auc: town.auc?.lot ? { name: D.FURNITURE[town.auc.lot].name, spr: D.FURNITURE[town.auc.lot].spr, bid: town.auc.bid, by: town.auc.name } : null, home: top || null, lotto: lottoNext()[1], lottoP: 15 * D.DAY_MS, xmas: CR.thMonth() === 12,
        fests: CALN.fests([...D.FESTS, { ...D.LK, icon: '🏮', name: 'ลอยกระทง' }], FEST.range, now()), nm: NM.wins, dist: DSC.hour, elect: { end: CALN.electEnd(wk, MAYOR.weeks), n: run.length, lead: run[0] ? { n: run[0].n, f: run[0].f } : null }, coup: coupleTop()[0] || null });
    },
    rift: (a, m) => {                           // 🌑 Server-Wide Co-op Boss: «เงา 03:17 บุกน้ำพุ»
      if (m.op === 'start') {
        if (!isAdmin(a)) return toast(a, 'เฉพาะแอดมินที่เปิดอีเวนต์ด้วยมือได้', '🔒', false);
        if (town.rift && town.rift.on) return toast(a, 'อีเวนต์รอยแยก 03:17 กำลังทำงานอยู่แล้ว!', '🌑', false);
        riftStart(a.name);
        for (const o of online.values()) {
          send(o, { t: 'msplay', ev: 1, ti: 'เงา 03:17 บุกน้ำพุ!', bg: 's2_rift_boss',
            lines: [
              { x: 'ท้องฟ้าเหนือเมือง Lifetown มืดลงฉับพลัน! นาฬิกาเหนือลานน้ำพุกลางเมืองหยุดนิ่งที่ <b>03:17</b>...', bg: 's2_rift_boss' },
              { x: 'รอยแยกมิติสีม่วงทองเปิดออกกลางน้ำพุ! ชาวเมืองทุกคนรีบเดินไปที่ <b>ลานน้ำพุกลางเมือง</b> แล้วกด <b>✨ ส่งแสงปิดรอยแยก</b> ร่วมแรงกันภายใน 10 นาที!', bg: 's2_rift_boss' }
            ] });
        }
        return;
      }
      if (m.op === 'hit') {
        if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะร่วมปิดรอยแยกได้', '🌑', false);
        if (!town.rift || !town.rift.on) return toast(a, 'ตอนนี้ยังไม่มีรอยแยก 03:17 เปิดอยู่', '🌑', false);
        if (!cd(a, 'rifthit', 4000, true)) return;
        const stWish = ST.wish || { area: 'town', x: 50, y: 34.7 };
        if (!isAdmin(a) && (areaId(a) !== stWish.area || Math.hypot(a.x - stWish.x, a.y - stWish.y) > 12)) {
          return toast(a, 'ต้องเดินไปใกล้ลานน้ำพุกลางเมืองก่อนถึงจะส่งแสงปิดรอยแยกได้!', '📍', false);
        }
        const pLv = a.pet ? petBondLv(a, a.pet) : 0;
        const dmg = 25 + pLv * 3 + (a.s2?.done ? 15 : 0);
        town.rift.hp = Math.max(0, town.rift.hp - dmg);
        const key = lk(a);
        const rec = town.rift.hits[key] || (town.rift.hits[key] = { l: key, name: a.name, dmg: 0, n: 0 });
        rec.dmg += dmg; rec.n++;
        toast(a, `✨ ส่งแสงปิดรอยแยก -${dmg} HP! (เหลือ ${town.rift.hp}/${town.rift.maxHp})`, '✨');
        if (town.rift.hp <= 0) return riftFinish(true);
        return riftBcast();
      }
      return;
    },
    fishcol: (a, m) => fishCol(a, m),
    wwskill: (a, m) => wwSkill(a, m),
  };
};
