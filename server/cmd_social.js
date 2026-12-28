'use strict';
// 👥 people with people: chat, phone, letters, trades, gangs, couples. What the page asks → who does it (how it works: server/cmd.js).
const D = require('./data'), EG = require('./eggs'), MR = require('./marry'), TM = require('./tomes'), VIP = require('./vip');
module.exports = town => {
  const {
    FOLK_DEF, ST, WED, accounts, addVirtue, admCol, adminBackupCmd, adminGangRestore, answerReq, areaId, blockOp, blocks, botHear, bots, broadcast,
    byPhone, cd, chatLog, clean, cleanText, dayKey, dist, eggOf, ev, feed, folkAdd, folkBday, friendOf, funEgg, gangOf, gangOp, gdirty, goHome, hidden,
    hourNow, inJail, infoOf, isAdmin, isShut, joy, lk, mailTrim, markMe, mtMate, mtMsg, muted, nbWelcomeChat, now, npcs, online, phoneAct, photoAct, pick, quest,
    recentChat, reportPlayer, request, ritualLog, rnd, sameDim, sees, send, sendRoster, sig0337, standUp, stat, sysMail, teleport, toast, tradeClose,
    tradeConfirm, tradeOffer, wedView, wwIn, znIn,
  } = town;
  // 📍 next to a friend (friendgo) or to the other one of a pair book (mentor): the same rules for both
  function warpTo(a, o, ok) {
    if (a.down || inJail(a) || a.hgI != null || a.dg || wwIn(a) || znIn(a)) return toast(a, 'ตอนนี้วาร์ปหาเพื่อนไม่ได้', '🚫', false);
    if (!o || !o.ws || hidden(o) || isAdmin(o)) return toast(a, 'เพื่อนไม่ได้ออนไลน์อยู่ตอนนี้', '📍', false);
    if (!ok) return toast(a, 'ต้องบันทึกเบอร์กันทั้งสองฝ่ายก่อนถึงจะวาร์ปหาได้', '📍', false);
    if (blocks(o, a) || blocks(a, o)) return toast(a, 'ไม่สามารถวาร์ปไปหาผู้เล่นนี้ได้', '🚫', false);
    if (inJail(o) || o.down || o.hgI != null || o.dg || wwIn(o) || znIn(o)) return toast(a, 'เพื่อนอยู่ในกิจกรรม/พื้นที่พิเศษ วาร์ปไปไม่ได้ตอนนี้', '📍', false);
    const ar = D.areaAt(o.x, o.y); if (!ar) return toast(a, 'วาร์ปไปหาเพื่อนไม่ได้ตอนนี้', '📍', false);
    // 📍 friend inside: a shop / public building -> right next to them; their home, yard or another private room -> at its front door
    const pub = ar.kind === 'room' && ar.house === undefined && ['town', 'housing', 'park', 'temple', 'field'].includes(ar.area) && !/^(condounit|jail)$/.test(ar.rk || '') && !ar.haunt;
    let to = { x: o.x, y: o.y };
    if (ar.yard || ar.kind === 'room' && !pub) { const h = ar.yard ? ar.house : ar.house, d = h !== undefined ? ST['door_house' + h] : null; to = d ? { x: d.x, y: d.y + .9 } : ar.outside || null; }
    if (!to || !D.areaAt(to.x, to.y)) return toast(a, 'เพื่อนอยู่ในที่ส่วนตัว วาร์ปไปไม่ได้ตอนนี้', '📍', false);
    if (!cd(a, 'friendgo', 60000)) return toast(a, 'รอคูลดาวน์วาร์ปหาเพื่อน 1 นาทีนะ', '⏳', false);
    standUp(a); if (a.ride) a.ride = '';
    teleport(a, to.x, to.y); markMe(a); sendRoster();
    if (to.x !== o.x || to.y !== o.y) { toast(o, `📍 ${a.name} มารอหน้าบ้าน/หน้าห้องของคุณแล้ว`, '📍'); return toast(a, `📍 ${o.name} อยู่ข้างใน · วาร์ปมาหน้าประตูให้แล้ว`, '📍'); }
    toast(o, `📍 ${a.name} วาร์ปมาหาคุณแล้ว!`, '📍');
    return toast(a, `📍 วาร์ปมาหา ${o.name} แล้ว!`, '📍');
  }
  return {
    chat: (a, m) => {                          // local chat: only people near you see it (bubble over your head)
      if (m.cid) { const c = String(m.cid).slice(0, 24), L = a.chIds || (a.chIds = []); send(a, { t: 'cgot', cid: c }); if (L.includes(c)) return; L.push(c); if (L.length > 20) L.shift(); }   // 📮 said once, however often it is sent
      const raw = cleanText(m.text, 120), text = clean(m.text, 120); if (!text) return;
      if (isAdmin(a) && /^\/restoregang\b/.test(raw)) return adminGangRestore(a, raw);
      if (isAdmin(a) && /^\/(backup|restore)\b/.test(raw)) return adminBackupCmd(a, raw);
      if (isAdmin(a) && /^all(\s|$)/i.test(text)) {   // admin: "all <text>" replaces the ticker notice for everyone, "all" alone restores the CBT notice
        town.announceText = text.slice(3).trim();
        broadcast({ t: 'announce', text: town.announceText }); town.bugsDirty = true; town.dirty = true;   // kept across restarts
        return toast(a, town.announceText ? 'ตั้งประกาศแถบด้านบนให้ทุกคนแล้ว' : 'กลับไปใช้ประกาศ CBT เดิมแล้ว', '📢');
      }
      if (!isAdmin(a) && muted(a)) return;
      { const c = TM.cheat(a, raw, dayKey()); if (c) { if (!c.again) joy(a, 3); return send(a, { t: 'egg', k: 'cheat', n: c.n, again: c.again ? 1 : 0 }); } }   // 📕 a cheat code from a tome page: only you see it
      { const r = recentChat.get(lk(a)) || []; r.push(raw); if (r.length > 8) r.shift(); recentChat.set(lk(a), r); }
      const runChatEgg = (a0, raw0) => {
        const h0 = areaId(a0);
        const bdayN = npcs.find(n => n.fid && sees(a0, n.fid) && areaId(n) === h0 && dist(a0, n) <= 5 && FOLK_DEF[n.fid] && folkBday(FOLK_DEF[n.fid]));
        const bdayDef = bdayN ? FOLK_DEF[bdayN.fid] : Object.values(FOLK_DEF).find(d => d.desk && folkBday(d) && d.sts.some(id => ST[id] && (ST[id].area || 'town') === h0 && dist(a0, ST[id]) <= 6)) || null;   // 🎂 shop staff stay at their counter (not in npcs)
        const eg = EG.checkChat(raw0, {
          hour: hourNow(),
          rain: ev('rain'),
          nearSquare: h0 === 'town' && ST.square && dist(a0, ST.square) <= 8,
          nearFountain: h0 === 'town' && ST.wish && dist(a0, ST.wish) <= 7,
          inTemple: h0 === 'temple',
          inHaunt: h0 === 'haunt' || String(h0 || '').startsWith('r_haunt'),
          inToxic: h0 === 'toxic',
          bdayNpc: bdayDef ? bdayDef.name.replace(/\s*\(.*$/, '') : null,
        });
        if (!eg) return;
        if (eg.id === 'ritual_3') {
          const tNow = now();
          for (const [uid, ts] of ritualLog) if (tNow - ts > 20000) ritualLog.delete(uid);
          ritualLog.set(a0.id, tNow);
          if (ritualLog.size >= 3) {
            const ids = [...ritualLog.keys()]; ritualLog.clear();
            const nms = [];
            for (const uid of ids) { const u = online.get(uid); if (u) { nms.push(u.name); funEgg(u, 'ritual_3', {}, true); } }
            feed(`🕯️ น้ำพุกลางเมืองสั่นสะเทือน... ${nms.slice(0, 3).join(', ')} เพิ่งปลุกบางอย่างขึ้นมา!`);
          } else toast(a0, `🕯️ น้ำพุสั่นเบาๆ... เหมือนต้องมีคนช่วยเรียกพร้อมกันอีก ${3 - ritualLog.size} คน`, '🕯️');
        } else if (eg.id === 'hood_5') {
          const clue = EG.HOOD_LINES[Math.floor(Math.random() * EG.HOOD_LINES.length)];
          funEgg(a0, 'hood_5', { clue }, true);
        } else if (eg.id === 'chat_sathu') {
          const e0 = eggOf(a0), dk = dayKey();
          if (e0.sathuD !== dk) { e0.sathuD = dk; if (!funEgg(a0, 'chat_sathu')) { joy(a0, 10); addVirtue(a0, 5); markMe(a0); sendRoster(); toast(a0, '🙏 สาธุ! จิตใจผ่องใส ความสุข +10 · ความดี +5', '🙏'); } }
        } else if (eg.id === 'chat_hbd' && bdayDef) {
          const e0 = eggOf(a0), hk = bdayDef.id + '@' + JSON.stringify(D.dateAt(now()));   // 🎂 every birthday folk, once per their birthday (the egg itself pays once)
          if (e0.hbd !== hk) { e0.hbd = hk; if (!funEgg(a0, 'chat_hbd', { npc: eg.npc })) toast(a0, `${eg.npc}ยิ้มกว้าง "ขอบคุณที่จำวันเกิดได้นะ!" · ความสนิท +3`, '🎂'); folkAdd(a0, bdayDef, 3, '🎂 อวยพรวันเกิด'); }
        } else funEgg(a0, eg.id, { name: a0.name }, true);
      };
      if (m.ch === 'gang') {                  // gang chat: only members read it (orange), kept per gang
        const g = gangOf(a); if (!g) return toast(a, 'คุณยังไม่มีแก๊ง เข้าร่วมหรือตั้งแก๊งได้ในแอป 🏴', '🏴', false);
        if (!cd(a, 'gchat', 1200)) return;
        const gm = { t: 'chat', g: 1, gn: g.name, id: a.id, name: a.name, c: a.career, text, ts: now(), vl: VIP.lvOf(a.paidThb) || 0, vg: VIP.glowOn(a, now()) ? 1 : 0, ...(isAdmin(a) ? { adm: 1 } : {}) };
        g.chat = [...(g.chat || []), gm].slice(-30); gdirty();
        for (const o of online.values()) if (o.gang === g.id && g.mem[lk(o)] && !blocks(o, a)) send(o, gm);
        return quest(a, 'chat');
      }
      if (m.ch === 'world') {                 // town-wide chat: everyone reads it in the chat box, no bubble over the head
        if (!cd(a, 'wchat', 3000)) return;
        const wm = { t: 'chat', w: 1, id: a.id, name: a.name, c: a.career, text, ts: now(), vl: VIP.lvOf(a.paidThb) || 0, vg: VIP.glowOn(a, now()) ? 1 : 0, ...(isAdmin(a) ? { adm: 1, ac: admCol(a) } : {}) };
        chatLog.push(wm); if (chatLog.length > 40) chatLog.shift();
        for (const o of online.values()) if (!blocks(o, a)) send(o, wm); botHear(a, text, true); nbWelcomeChat(a);
        if (sig0337.until > now() && raw.includes('ฉันอยู่ตรงนี้')) { sig0337.until = 0; funEgg(a, 'signal_0337', { name: a.name }, true); feed(`📡✨ ${a.name} ตอบรับสัญญาณแทรก 03:37 เป็นคนแรกของเมือง!`); }
        runChatEgg(a, raw);
        return quest(a, 'chat');            // the chat box has no 'near' tab now, so town chat counts for the chat quests
      }
      if (!cd(a, 'chat', 800)) return;
      const msg = { t: 'chat', id: a.id, name: a.name, av: a.avatar, c: a.career, text, ts: now(), ...(isAdmin(a) ? { adm: 1 } : {}) };
      const here = areaId(a);
      runChatEgg(a, raw);
      let heard = 0;
      for (const o of online.values()) if (areaId(o) === here && dist(o, a) <= 14 && sameDim(a, o) && !blocks(o, a)) { send(o, msg); if (o !== a) heard++; }
      const nb = bots().filter(n => n.area === here && dist(n, a) <= 14).length; heard += nb; botHear(a, text, false);
      if (!heard) toast(a, 'ไม่มีใครอยู่ใกล้พอจะได้ยิน (โทรหาเพื่อนได้ใน 📱)', '💬', false);
      else if (cd(a, 'chatjoy', 20000, true)) joy(a, 2);
      return quest(a, 'chat');
    },
    gang: (a, m) => { if (a.down) return; if (!cd(a, 'gang', 300, true)) return; gangOp(a, m); if (['create', 'accept', 'leave', 'kick', 'disband', 'rename'].includes(m.op)) sendRoster(); return; },
    visit: (a, m) => { if (a.down) return; const o = byPhone.get(String(m.p || '')); if (!o || !o.ws || !o.hown || hidden(o)) return toast(a, 'เพื่อนคนนี้ไม่ได้ออนไลน์อยู่ หรือยังไม่มีบ้าน', '🏡', false); return goHome(a, o); },
    block: (a, m) => blockOp(a, m),
    report: (a, m) => reportPlayer(a, m),
    wedinfo: (a, m) => send(a, wedView(a)),
    familyPage: (a, m) => {
      const partner = a.spouse && accounts.get(a.spouse.login);
      if (MR.choosePage(a, partner, m)) {
        a.sd = true;
        town.dirty = true;
        if (partner.ws) send(partner, wedView(partner));
      }
      return send(a, wedView(a));
    },
    wedans: (a, m) => {                         // 💍 the answer to a proposal
      const q = a.wedAsk; a.wedAsk = null; if (!q || now() - q.at > WED.ask) return toast(a, 'คำขอนี้หมดเวลาแล้ว', '💍', false);
      const A = accounts.get(q.from); if (!A) return;
      if (!m.yes) { if (A.ws) toast(A, `💔 ${a.name} ยังไม่ตอบตกลง แหวนยังอยู่กับคุณนะ`, '💔'); return toast(a, 'ตอบปฏิเสธแล้ว', '💍'); }
      const err = MR.canPropose(A, a, now()); if (err) return toast(a, err, '💍', false);
      if (town.wed) return toast(a, 'ตอนนี้มีงานแต่งอีกคู่อยู่ ลองใหม่หลังจบนะ', '💒', false);
      town.wed = { a: lk(A), b: lk(a), an: A.name, bn: a.name, ring: A.ring, until: now() + WED.come, began: 0 }; A.ring = null; A.sd = true; town.dirty = true; if (A.ws) markMe(A);
      feed(`💒 ${A.name} กับ ${a.name} จะแต่งงานกัน! พิธีที่ซุ้มแต่งงานในวัด ภายใน 15 นาที`);
      for (const o of [A, a]) { if (!(o.outfits || []).includes('wedding')) o.outfits = [...(o.outfits || []), 'wedding']; o.outfit = 'wedding'; o.sd = true; if (o.ws) markMe(o); }   // 👰 both get the wedding outfit, worn now
      sendRoster();
      for (const o of [A, a]) if (o.ws) toast(o, '💒 ตกลงแล้ว! ไปที่ซุ้มแต่งงานในวัดทั้งคู่ภายใน 15 นาที พิธีเริ่มเองเมื่อมาครบ', '💒');
      return;
    },
    spgo: (a, m) => {                           // 💞 go to your spouse
      const o = a.spouse && accounts.get(a.spouse.login); if (!o?.ws) return toast(a, 'คู่ของคุณไม่ได้ออนไลน์', '💞', false);
      if (o.fun || o.down || a.fun || a.down || inJail(a) || inJail(o) || a.hgI != null || o.hgI != null || hidden(o)) return toast(a, 'ตอนนี้ไปหาไม่ได้ ลองใหม่อีกทีนะ', '💞', false);
      if (!cd(a, 'spgo', 300000)) return;
      teleport(a, o.x, o.y); return toast(o, `💞 ${a.name} มาหาคุณแล้ว`, '💞');
    },
    sphome: (a, m) => { const o = a.spouse && accounts.get(a.spouse.login); if (!o?.ws) return toast(a, 'ไปบ้านคู่ได้ตอนที่คู่ออนไลน์อยู่', '🏡', false); return goHome(a, o); },
    spdiv: (a, m) => {                          // 💔 one side is enough
      const s = a.spouse; if (!s) return; const o = accounts.get(s.login);
      MR.divorce(a, o, now()); a.sd = true; town.dirty = true; markMe(a);
      if (o) { o.sd = true; sysMail(o, `💔 ${a.name} ขอหย่ากับคุณแล้ว ทั้งคู่แต่งงานใหม่ได้หลังครบ 7 วัน`); if (o.ws) markMe(o); }
      sendRoster(); send(a, wedView(a)); return toast(a, '💔 หย่าแล้ว แต่งงานใหม่ได้หลังครบ 7 วัน', '💔');
    },
    friendgo: (a, m) => { const o = byPhone.get(String(m.phone || '')); return warpTo(a, o, !!o && friendOf(o, a) && friendOf(a, o)); },
    mentor: (a, m) => m.op === 'go' ? warpTo(a, mtMate(a), true) : mtMsg(a, m),   // 🤝 the two of a pair book need no phone numbers to find each other
    ctc: (a, m) => phoneAct(a, m),
    contact_add: (a, m) => phoneAct(a, m),
    contact_del: (a, m) => phoneAct(a, m),
    contact_pin: (a, m) => phoneAct(a, m),
    call: (a, m) => phoneAct(a, m),
    call_msg: (a, m) => phoneAct(a, m),
    call_end: (a, m) => phoneAct(a, m),
    req: (a, m) => request(a, m),
    req_ans: (a, m) => answerReq(a, m),
    trade_offer: (a, m) => tradeOffer(a, m),
    trade_chat: (a, m) => {                    // chatting inside the trade window
      const tr = a.trade, text = clean(m.text, 120); if (!tr || !text || !cd(a, 'tchat', 600, true)) return;
      for (const p of [tr.a, tr.b]) send(p, { t: 'tchat', name: a.name, mine: p === a, text });
      return;
    },
    photo: (a, m) => photoAct(a, m),
    fbinfo: (a, m) => {                        // 📘 lifebook: the profile of whoever wrote a post (online or not)
      const i = town.ideas.find(x => x.id === +m.id), o = i && accounts.get(i.l); if (!o) return toast(a, 'ไม่พบผู้เล่นคนนี้แล้ว', '📘', false);
      if (isShut(o, a)) { send(a, { t: 'fbinfo', iid: i.id, shut: 1 }); return toast(a, 'แอดมินคนนี้ปิดหน้าข้อมูลไว้', '🙈', false); }
      return send(a, { ...infoOf(a, o), t: 'fbinfo', iid: i.id, on: !!(o.ws && !hidden(o)), me: o === a ? 1 : 0, known: (a.contacts || []).some(c => c.p === o.phone) ? 1 : 0 });
    },
    fbadd: (a, m) => {                         // 📘 ask a post's writer for their number from the feed (they must be online to answer)
      const i = town.ideas.find(x => x.id === +m.id), o = i && accounts.get(i.l); if (!o || o === a) return;
      if (!o.ws || hidden(o)) return toast(a, `${o.name} ออฟไลน์อยู่ ลองใหม่ตอนเขาออนไลน์ หรือส่ง ✉️ จดหมายไปก่อน`, '📵', false);
      return request(a, { kind: 'phone', to: o.id }, true);
    },
    mail: (a, m) => {                          // letters: reach anyone, online or not
      const text = clean(m.text, 500), to = cleanText(m.to, 16);
      if (!isAdmin(a) && muted(a)) return;
      if (!text || !to) return toast(a, 'ใส่ชื่อผู้รับและข้อความ', '✉️', false);
      const bm = bots().find(x => x.name === to);
      if (bm) { if (!cd(a, 'mail', 5000)) return; stat(a, 'mails'); if (Math.random() < .6) setTimeout(() => { if (!a.ws) return; a.mail = [{ id: now() + '' + (town.mailSeq = (town.mailSeq + 1) % 1000), from: bm.name, text: pick(['ได้รับจดหมายแล้วนะ ขอบคุณที่ทักมา 😊', 'สวัสดีครับ ไว้เจอกันในเมืองนะ', 'ขอบคุณจ้า ว่างๆ ไปตกปลาด้วยกัน']), t: now(), read: 0 }, ...(a.mail || [])].slice(0, 50); markMe(a); send(a, { t: 'mail', list: a.mail }); toast(a, `📬 จดหมายใหม่จาก ${bm.name}`, '📬'); }, rnd(20, 60) * 1000); send(a, { t: 'mailsent', to: bm.name }); return toast(a, `ส่งข้อความถึง ${bm.name} แล้ว`, '✅'); }
      const o = [...accounts.values()].find(x => x.name === to);
      if (!o) return toast(a, `ไม่พบผู้เล่นชื่อ "${to}"`, '✉️', false);
      if (o === a) return toast(a, 'ส่งจดหมายถึงตัวเองไม่ได้', '✉️', false);
      if (!cd(a, 'mail', 5000)) return;
      if (blocks(o, a)) return toast(a, `ส่งข้อความถึง ${o.name} แล้ว`, '✅');   // blocked: looks sent, never arrives
      mailTrim(o.mail = [{ id: now() + '' + (town.mailSeq = (town.mailSeq + 1) % 1000), from: a.name, text, t: now(), read: 0 }, ...(o.mail || [])]);
      markMe(o); stat(a, 'mails'); town.dirty = true; send(o, { t: 'mail', list: o.mail });
      if (o.ws) toast(o, `📬 จดหมายใหม่จาก ${a.name}`, '📬');
      send(a, { t: 'mailsent', to: o.name });
      return toast(a, `ส่งข้อความถึง ${o.name} แล้ว`, '✅');
    },
    mailget: (a, m) => send(a, { t: 'mail', list: a.mail || [] }),
    mailread: (a, m) => { let ch = false; for (const x of a.mail || []) if (!x.read) { x.read = 1; ch = true; } if (ch) markMe(a); return; },
    maildel: (a, m) => { a.mail = (a.mail || []).filter(x => x.id !== m.id); markMe(a); return send(a, { t: 'mail', list: a.mail }); },
    trade_confirm: (a, m) => tradeConfirm(a),
    trade_cancel: (a, m) => { if (a.trade) tradeClose(a.trade, `${a.name} ยกเลิกการแลกเปลี่ยน`); return; },
  };
};
