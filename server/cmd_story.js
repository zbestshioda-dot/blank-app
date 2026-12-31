'use strict';
// 📖 the townsfolk, the stories, the secrets. What the page asks → who does it (how it works: server/cmd.js).
const BEF = require('./befriend'), D = require('./data'), EG = require('./eggs'), ML = require('./memlock'), MS = require('./mainstory'),
  S3 = require('./season3'), SC = require('./storyscene');
module.exports = town => {
  const {
    S3_OPEN, ST, addItem, areaId, cd, dayKey, diaryOp, earn, eggMayor, epScene, famOp, feed, folkDo, folkGift, folkLove, folkTalk, folkTalkDesk, folksView,
    isAdmin, joy, klunRun, markMe, money, msAct, msName, now, npcs, rint, send, storyAdv, storyLog, toast,
  } = town;
  return {
    npctalk: (a, m) => { const n = npcs.find(x => x.id === m.id); if (n?.kl) return klunRun(n, a); if (n) { BEF.wait(n, a, now()); eggMayor(a, n); if (n.fid) folkTalk(a, n); } return; },
    npchold: (a, m) => { const n = npcs.find(x => x.id === m.id); if (n) BEF.wait(n, a, now(), true); return; },   // 💬 your window with them is still open: they wait
    folkgift: (a, m) => folkGift(a, m),
    folklove: (a, m) => folkLove(a, m),
    folkdo: (a, m) => folkDo(a, m),
    folktalk: (a, m) => folkTalkDesk(a, m),
    fam: (a, m) => famOp(a, m),
    story: (a, m) => storyAdv(a, m),
    ms: (a, m) => msAct(a, m),
    storylog: (a, m) => storyLog(a, m),
    folks: (a, m) => send(a, folksView(a)),
    diary: (a, m) => { if (cd(a, 'diary', 250, true)) diaryOp(a, m); return; },   // 📔 the life diary (server/town_diary.js)
    eggbook: (a, m) => send(a, { t: 'eggbook', book: EG.BOOK, found: [...new Set([...Object.keys(a.egg?.x || {}), ...Object.keys(a.eggs || {})])], counts: town.eggCounts }),
    memlock: (a, m) => {                       // 🔐 the memory box (rules: server/memlock.js)
      const box = () => send(a, { t: 'memlock', ...ML.view(a._ml), n: a.mlDay === dayKey() ? 3 - (a.mlN || 0) : -1 });
      if (m.op === 'start') {
        if (!cd(a, 'memlock', 1500, true)) return a._ml && box();
        a._ml = ML.open(rint); return box();
      }
      if (m.op === 'guess' && a._ml) {
        const r = ML.guess(a._ml, m.g); if (!r) return;
        if (r.won) {
          const d = dayKey(), firstToday = a.mlDay !== d;
          if (firstToday) { a.mlDay = d; a.mlN = 0; earn(a, 1500); a.gems = (a.gems || 0) + 5; joy(a, 10); a.sd = true; markMe(a); toast(a, '🔓 ถอดรหัสความทรงจำสำเร็จ! รับ 1,500 LC + 💎5 (โบนัสรายวัน)', '🔍'); }
          else if ((a.mlN || 0) < 3) { a.mlN = (a.mlN || 0) + 1; earn(a, 300); joy(a, 4); a.sd = true; markMe(a); toast(a, `🔓 ถอดรหัสสำเร็จ! รับ 300 LC (รอบรอง ${a.mlN}/3 วันนี้)`, '🔍'); }
          else { joy(a, 2); markMe(a); toast(a, '🔓 ถอดรหัสสำเร็จ! (รับรางวัลครบโควตาวันนี้แล้ว)', '🔍'); }
          if (Object.keys(a.endings || {}).length >= 1 && !(a.ep?.st >= 1)) {
            a.ep = { ...(a.ep || {}), st: 1 }; earn(a, 6000); a.gems = (a.gems || 0) + 20; a.sd = true; markMe(a);
            toast(a, '🌟 ผ่านบทที่ 9 «สถานีที่หายไป»! รับ 6,000 LC + 💎20 · ปลดล็อกบทที่ 10 แล้ว!', '📕');
            setTimeout(() => { if (a.ws) epScene(a); }, 1600);   // the box is open: chapter 10 begins
          }
        }
        return box();
      }
      return;
    },
    epilogue: (a, m) => {
      if (!(Object.keys(a.endings || {}).length >= 1)) return toast(a, 'ต้องจบเนื้อเรื่องหลักบทที่ 1–8 อย่างน้อย 1 ฉากจบก่อน', '📕', false);
      if (m.op === 'read') return epScene(a);
      if (m.op === 'choose' && (a.ep?.st || 0) >= 1 && !(a.ep?.done)) {
        const c = MS.EPILOGUE[1], ch = c.choices.find(x => x.id === m.id); if (!ch) return;
        a.ep = { st: 2, done: ch.id }; earn(a, ch.reward.money); a.gems = (a.gems || 0) + ch.reward.gems;
        a.sd = true; town.dirty = true; markMe(a);
        feed(`🌟 ${a.name} จบเนื้อเรื่องภาคต่อ บทที่ 10 «ผู้พิทักษ์เมือง» แล้ว!`);
        return send(a, { t: 'msplay', ss: 1, ep: 1, no: c.ch, ti: c.t, bg: 'epilogue', lines: SC.say([ch.endLine], 'epilogue', msName), fin: SC.fin(c.ch, c.t, ch.reward) });
      }
      return;
    },
    s2: (a, m) => {                             // 🌌 Main Story Season 2 (Chapters 11-18: «เงาใต้เมือง · เสียงเรียกตอน 03:17»)
      if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะเล่นเนื้อเรื่องซีซัน 2 ได้', '🌌', false);
      if (!a.ep?.done && !(Object.keys(a.endings || {}).length >= 1) && !isAdmin(a)) return toast(a, 'ต้องจบเนื้อเรื่องหลักซีซัน 1 อย่างน้อย 1 ฉากจบก่อน', '📕', false);
      if (!cd(a, 's2', 600, true)) return;
      if (!a.s2 || typeof a.s2 !== 'object') a.s2 = { ch: 0, st: 0, mem: 0, sac: 0, log: [], done: '', shards: 0, dDay: '', dCnt: 0 };
      const s2 = a.s2;
      if (typeof s2.st !== 'number') s2.st = 0;
      if (typeof s2.shards !== 'number') s2.shards = 0;
      if (typeof s2.dCnt !== 'number') s2.dCnt = 0;
      if (!Array.isArray(s2.log)) s2.log = [];
      const S2_GATE_LBL = { shards: '🧩 เศษความทรงจำ (จดหมายรายวัน)', fish: '🐟 ตกปลา', harvest: '🌾 เก็บเกี่ยวผัก', dungeon: '⛏️ ลงถ้ำสมบัติ', jobDone: '💼 ทำงานสำเร็จ', cooked: '🍳 ทำอาหาร', merit: '🙏 ทำบุญ/ใส่บาตร', missions: '📋 ภารกิจรายวัน' };
      const s2GateMiss = c => {
        if (!c?.gate) return [];
        const miss = [];
        for (const [k, need] of Object.entries(c.gate)) {
          const cur = k === 'shards' ? (s2.shards || 0) : (a.stats?.[k] || 0);
          if (cur < need) miss.push(`${S2_GATE_LBL[k] || k} (${cur}/${need})`);
        }
        return miss;
      };
      const fmtLines = (arr, bg) => SC.say(arr, bg, msName);
      const out = (c, i, bg, lines, x) => send(a, { t: 'msplay', ss: 2, no: c.ch, ti: c.t, si: i, sn: c.steps.length, bg, lines, ...x });
      const finOf = c => c?.reward ? { fin: SC.fin(c.ch, c.t, c.reward, MS.S2[s2.ch]?.t) } : null;
      const advanceStep = () => {
        const c = MS.S2[s2.ch]; if (!c) return null;
        s2.st++;
        if (s2.st >= c.steps.length) {
          if (c.choices) { s2.st = c.steps.length; return null; }   // finale chapter awaits ending choice
          s2.ch++; s2.st = 0;
          if (c.reward?.money) earn(a, c.reward.money);
          if (c.reward?.gems) a.gems = (a.gems || 0) + c.reward.gems;
          joy(a, 10);
          return c;
        }
        return null;
      };
      if (m.op === 'daily') {
        const dk = dayKey();
        if (!isAdmin(a) && s2.dDay === dk) return toast(a, 'วันนี้คุณอ่านจดหมายจากชาวเมืองไปแล้ว พรุ่งนี้แวะมาอ่านฉบับใหม่นะ 💌', '💌', false);
        const list = MS.S2_DAILY || [];
        const L0 = list[(s2.dCnt || 0) % Math.max(1, list.length)];
        if (!L0) return;
        s2.dDay = dk; s2.dCnt = (s2.dCnt || 0) + 1; s2.shards = (s2.shards || 0) + 1;
        earn(a, 250); joy(a, 5); a.sd = true; town.dirty = true; markMe(a);
        const lines = a.s3?.dead?.[L0.who] != null ? [{ x: `📭 วันนี้ไม่มีจดหมายจาก${msName(L0.who)}`, bg: L0.bg }] : fmtLines(L0.lines, L0.bg);
        return send(a, { t: 'msplay', ss: 2, letter: L0.who, nm: msName(L0.who), ti: L0.t, bg: L0.bg, lines, got: { shards: s2.shards, pay: 250 } });
      }
      if (m.op === 'replay') {
        const ci = Math.floor(+m.i), c = MS.S2[ci];
        if (!c || (ci >= s2.ch && !s2.done && !isAdmin(a))) return toast(a, 'ต้องผ่านบทนี้ก่อนถึงจะดูย้อนหลังได้นะ', '🔒', false);
        const all = [];   // like season 1: what you answered then, else the first way
        for (const st0 of c.steps) {
          const bg = st0.bg || c.bg, o = st0.k === 'choice' && (st0.opts.find(x => s2.log.some(([n, t]) => n === c.ch && t === x.t)) || st0.opts[0]);
          all.push(...fmtLines(st0.lines, bg)); if (o) all.push(...fmtLines([st0.q || '', '>' + o.t], bg), ...fmtLines(o.lines, o.bg || bg));
        }
        const E = c.choices?.find(x => x.id === s2.done); if (E) all.push(...fmtLines(['>' + E.t, ...E.endLines], E.bg || c.bg));
        return send(a, { t: 'msplay', ss: 2, no: c.ch, ti: c.t, bg: all[0]?.bg || c.bg, lines: all, replay: 1 });
      }
      if (m.op === 'adv') {
        if (s2.done) return toast(a, 'คุณจบซีซัน 2 แล้ว สามารถดูย้อนหลังได้ทุกบทครับ', '🌌');
        const c = MS.S2[s2.ch]; if (!c) return;
        if (s2.st === 0 && !isAdmin(a)) {
          const miss = s2GateMiss(c);
          if (miss.length) return toast(a, `เงื่อนไขปลดล็อกบทที่ ${c.ch} ยังไม่ครบ: ${miss.join(' · ')}`, '🔒', false);
        }
        const st = c.steps[s2.st];
        if (!st) return toast(a, 'เลือกฉากจบซีซัน 2 ด้านล่างได้เลย!', '🌅');
        if (st.k === 'choice') {
          return out(c, s2.st, st.bg || c.bg, fmtLines([st.q || ''], st.bg || c.bg), { s2opts: st.opts.map(o => ({ id: o.id, t: o.t })) });
        }
        if (st.k === 'go' && !isAdmin(a)) {
          const stObj = st.at && ST[st.at];
          const okNear = stObj && areaId(a) === stObj.area && Math.hypot(a.x - stObj.x, a.y - stObj.y) <= (stObj.r || 2) + 5;
          const okArea = st.area && st.area !== 'town' && areaId(a) === st.area;
          if (!okArea && !okNear) return toast(a, `ต้องเดินทางไปตามจุดหมายก่อน: ${st.label}`, '📍', false);
        }
        if (st.k === 'give') {
          const need = st.n || 1;
          if (!isAdmin(a) && (a.inv[st.item] || 0) < need) {
            const it = D.ITEMS[st.item];
            return toast(a, `ยังไม่มี ${it ? it.icon + it.name : st.item} ครบ ${need} ชิ้น`, '🎁', false);
          }
          if (!isAdmin(a)) addItem(a, st.item, -need);
        }
        const i = s2.st, F = finOf(advanceStep());
        a.sd = true; town.dirty = true; markMe(a);
        return out(c, i, st.bg || c.bg, fmtLines(st.lines, st.bg || c.bg), F);
      }
      if (m.op === 'pick') {
        if (s2.done) return;
        const c = MS.S2[s2.ch], st = c?.steps?.[s2.st];
        if (!st || st.k !== 'choice') return;
        const o = st.opts.find(x => x.id === m.id); if (!o) return;
        s2.mem = (s2.mem || 0) + (o.mem || 0);
        s2.sac = (s2.sac || 0) + (o.sac || 0);
        s2.log.push([c.ch, o.t]);
        const bg = o.bg || st.bg || c.bg, i = s2.st, F = finOf(advanceStep());
        a.sd = true; town.dirty = true; markMe(a);
        return out(c, i, bg, fmtLines(o.lines, bg), F);
      }
      if (m.op === 'choose' && !s2.done) {
        const lastIdx = MS.S2.length - 1, c = MS.S2[lastIdx];
        if ((s2.ch < lastIdx || s2.st < (c.steps?.length || 0)) && !isAdmin(a)) return toast(a, 'ต้องเล่นให้ถึงบทที่ 18 ก่อนถึงจะเลือกฉากจบได้นะ', '🔒', false);
        const ch = c.choices.find(x => x.id === m.id); if (!ch) return;
        s2.ch = MS.S2.length; s2.st = 0; s2.done = ch.id;
        earn(a, ch.reward.money); a.gems = (a.gems || 0) + ch.reward.gems; joy(a, 20);
        a.sd = true; town.dirty = true; markMe(a);
        feed(`🌌✨ ${a.name} จบเนื้อเรื่องหลักซีซัน 2 «เงาใต้เมือง · เสียงเรียกตอน 03:17» แล้ว!`);
        const ebg = ch.bg || c.bg;
        send(a, { t: 'msplay', ss: 2, no: c.ch, ti: c.t, bg: ebg, lines: [], end: { name: ch.t, tag: '', bg: ebg, lines: fmtLines(ch.endLines, ebg), pay: ch.reward.money, gems: ch.reward.gems, isNew: 1 } });
        return toast(a, `🌌 จบซีซัน 2 สำเร็จ! รับ ${money(ch.reward.money)} + 💎${ch.reward.gems}`, '🏆');
      }
      return;
    },
    s3: (a, m) => {                             // 🎫 Season 3 «คนที่คุณยังไม่ได้บอก» (rules: server/season3.js)
      if (a.guest) return toast(a, 'สมัครบัญชีจริงก่อนถึงจะเล่นซีซัน 3 ได้', '🎫', false);
      if (!S3_OPEN && !isAdmin(a)) return toast(a, 'ซีซัน 3 กำลังจะมาเร็ว ๆ นี้', '🎫', false);   // admins test it first
      if (!a.s2?.done && !isAdmin(a)) return toast(a, 'ต้องจบซีซัน 2 ก่อนถึงจะเริ่มซีซัน 3 ได้', '🌌', false);
      if (!cd(a, 's3', 600, true)) return;
      const s = a.s3 = S3.norm(a.s3), today = S3.dayNum(now());
      S3.meet(s, a); const fmt = (arr, bg) => SC.say((arr || []).map(l => l.replace(/^@\{love\}:/, `@${s.love || 'may'}:`)), bg, msName), no = c => Number.isInteger(c.ch) ? c.ch : 0;   // 0 = an ordinary day between the chapters
      const save = () => { a.sd = true; town.dirty = true; markMe(a); };
      const at = s.st, out = (c, st, L, x) => send(a, { t: 'msplay', ss: 3, s3: 1, no: no(c), ti: c.t, si: at, sn: c.steps.length, bg: L[0]?.bg || st?.bg || c.bg, lines: L, lv: s.love, tk: s.tk, ...x });
      const finish = c => {   // after a step: pay a finished chapter (a silent one says nothing), say if the next step plays straight on
        const fin = S3.advance(s, today);
        if (fin) { earn(a, fin.reward.money); a.gems = (a.gems || 0) + fin.reward.gems; joy(a, 10); }
        save(); const nx = !fin && S3.step(s);
        return { more: nx && ['scene', 'choice', 'mg', 'quiz', 'end'].includes(nx.k) ? 1 : 0, ...(fin && !fin.silent && st.k !== 'end' ? { fin: { ...SC.fin(no(fin), fin.t, fin.reward, S3.CH[s.ch]?.t), tmr: 1 } } : null) };
      };
      if (m.op === 'letter') {
        const who = String(m.who || ''), Lt = Object.prototype.hasOwnProperty.call(S3.LETTER, who) ? S3.LETTER[who] : null;
        if (!Lt || (!S3.letterReady(s, who, today) && !(isAdmin(a) && s.dead[who] != null))) return;
        s.lt[who] = 1; save();
        return send(a, { t: 'msplay', ss: 3, s3: 1, letter: who, nm: msName(who), ti: Lt.t, bg: Lt.bg, lines: fmt(Lt.lines, Lt.bg) });
      }
      const ending = (k, isNew, pay) => ({ k, tag: '', name: S3.ENDS[k].t, isNew, n: Object.keys(s.end || {}).length, total: Object.keys(S3.ENDS).length, pay: pay.money, gems: pay.gems, lines: [] });
      if (m.op === 'ride') {   // 🌅 one more ride from the album of endings
        const k = String(m.k || ''), w = S3.ride(s, k, today); if (!w) return;
        const no = { first: 'ต้องอ่านภาค 3 ให้จบก่อน ถึงจะขึ้นเที่ยวอื่นได้', eight: 'เก็บตั๋วให้ครบแปดใบก่อน ใบสุดท้ายถึงจะมา', day: 'วันนี้ขึ้นเที่ยวใหม่ไปแล้ว พรุ่งนี้ค่อยมาใหม่นะ' }[w]; if (no) return toast(a, no, '🎫', false);
        const isNew = S3.reach(s, k, today), E = S3.ENDS[k], pay = isNew ? S3.END_PAY : { money: 0, gems: 0 };
        if (isNew) { earn(a, pay.money); a.gems = (a.gems || 0) + pay.gems; save(); }
        return send(a, { t: 'msplay', ss: 3, s3: 1, no: 30, ti: E.t, bg: E.bg, lines: fmt(E.lines, E.bg), end: ending(k, isNew, pay) });
      }
      if (m.op === 'replay') {   // replay a finished chapter: the choices you picked (by flag) or the first one
        const ci = Math.floor(+m.i), rc = S3.CH[ci];
        if (!rc || (ci >= s.ch && !isAdmin(a))) return toast(a, 'ต้องผ่านบทนี้ก่อนถึงจะดูย้อนหลังได้นะ', '🔒', false);
        const L = [];
        for (const st0 of rc.steps) {
          if (st0.if && !S3.ok(st0.if, s.f) && ci < s.ch) continue;
          if (st0.k === 'end') { const E = S3.ENDS[S3.endOf(s.f)]; L.push(...fmt(E.lines, E.bg)); continue; }
          const bg = st0.bg || rc.bg; L.push(...fmt(st0.lines, bg));
          if (st0.k === 'choice') { const o = st0.opts.find(x => x.f && s.f[x.f]) || st0.opts[0]; L.push(...fmt([st0.q || '', '>' + o.t, ...o.lines], bg)); }
          if (st0.k === 'mg' && st0.mg !== 'breath') L.push(...fmt((s.mg[ci] || 0) >= 3 ? st0.win : st0.lose, bg));
        }
        return send(a, { t: 'msplay', ss: 3, s3: 1, no: no(rc), ti: rc.t, bg: L[0]?.bg || rc.bg, lines: L, replay: 1 });
      }
      const c = S3.CH[s.ch];
      if (!c) return toast(a, 'จบภาค 3 แล้ว ขึ้นเที่ยวอื่นได้วันละเที่ยว ในหน้าเรื่องหลัก', '🎫');
      if (S3.locked(s, today) && !isAdmin(a)) return toast(a, 'บทต่อไปเปิดพรุ่งนี้นะ วันละ 1 บท 🌙', '🌙', false);
      const st = S3.step(s); if (!st) return;
      if (m.op === 'pick') {
        const o = S3.pick(s, String(m.id || '')); if (!o) return;
        return out(c, st, fmt(o.lines, o.bg || st.bg || c.bg), finish(c));
      }
      if (m.op === 'mg') {
        if (st.k !== 'mg') return; if (st.mg === 'names') S3.write(s, m.who);
        const n = S3.stars(m.n); s.mg[s.ch] = Math.max(s.mg[s.ch] || 0, n);
        return out(c, st, fmt(n >= 3 ? st.win : st.lose, st.bg || c.bg), finish(c));   // (the page shows the stars at the end of its game)
      }
      if (m.op === 'quiz') {   // the answers stay in the player's browser: the server only hears "done"
        if (st.k !== 'quiz') return;
        return out(c, st, fmt(['ตาเฉยพับกระดาษแผ่นเล็กใส่กระเป๋าเสื้อ โดยไม่อ่าน'], st.bg || c.bg), finish(c));
      }
      if (m.op !== 'adv') return;
      if (st.k === 'go' && !isAdmin(a)) {
        const p = ST[st.at];
        if (!(p && areaId(a) === p.area && Math.hypot(a.x - p.x, a.y - p.y) <= (p.r || 2) + 5)) return toast(a, `เดินไปก่อนนะ: ${st.label}`, '📍', false);
      }
      if (st.k === 'stat') {
        const cur = a.stats?.[st.stat] || 0;
        if (s.sb == null) { s.sb = cur; save(); return out(c, st, fmt(st.lines, st.bg || c.bg)); }
        if (cur - s.sb < st.n && !isAdmin(a)) return toast(a, `${st.label} (${cur - s.sb}/${st.n})`, '📋', false);
        toast(a, `✅ ${st.label}`, '📋');
        const x = finish(c); return x.fin || x.more ? out(c, st, [], x) : null;   // nothing to say: straight on to what comes next
      }
      if (st.k === 'end') {
        const k = S3.endOf(s.f), E = S3.ENDS[k], isNew = S3.reach(s, k, today), x = finish(c);
        return out(c, st, fmt(E.lines, E.bg), { ...x, end: ending(k, isNew, c.reward) });
      }
      const L = fmt(st.lines, st.bg || c.bg);
      if (st.k === 'choice') return out(c, st, [...L, ...fmt([st.q || ''], st.bg || c.bg)], { s3opts: S3.optsOf(st, s.f).map(o => ({ id: o.id, t: o.t })), s3sec: st.sec, s3auto: st.sec && st.opts.findIndex(o => o.id === st.auto) });
      if (st.k === 'quiz') return out(c, st, L, { s3quiz: 1 });
      if (st.k === 'mg') return out(c, st, L, { s3mg: st.mg, s3who: st.mg === 'names' ? S3.seats(s) : undefined });
      return out(c, st, L, finish(c));
    },
  };
};
