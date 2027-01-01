'use strict';
// 👕 how you look and your profile. What the page asks → who does it (how it works: server/cmd.js).
const AURA = require('./aura'), AVPICK = require('./avpick'), D = require('./data'), FLY = require('./fly'), FXP = require('./fxplace'),
  PLIKE = require('./plike'), SEAL = require('./seal'), SF = require('./safety'), SHOW = require('./show');
const BIO = 100;   // letters
module.exports = town => {
  const {
    accounts, cd, clean, dayKey, delUpload, eggMayor, feed, godInf, impersonates, infoOf, isAdmin, isShut, joy, kingsOf, markMe, money, muted, pay,
    playerById, saveUpload, send, sendRoster, titleDef, toast, vipOn, wear,
  } = town;
  return {
    rename: (a, m) => {                        // the name-change card: 💎10
      if (!cd(a, 'rename', 5000)) return;
      const nm = String(m.name || '').replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim();
      if (nm.length < 2 || nm.length > 16) return toast(a, 'ชื่อต้องยาว 2–16 ตัวอักษร', '✏️', false);
      if (nm === a.name) return toast(a, 'ชื่อนี้คือชื่อเดิมของคุณ', '✏️', false);
      if (impersonates(nm)) return toast(a, SF.badName(nm) ? 'ชื่อนี้มีคำไม่สุภาพ ลองชื่ออื่นนะ' : 'ห้ามตั้งชื่อเลียนแบบแอดมินหรือทีมงาน', '✏️', false);
      if ([...accounts.values()].some(o => o !== a && String(o.name).toLowerCase() === nm.toLowerCase()) || town.ghosts?.some?.(g => String(g.name).toLowerCase() === nm.toLowerCase())) return toast(a, 'ชื่อนี้มีคนใช้แล้ว', '✏️', false);
      const card = !a.freeRn && (a.rnCard || 0) > 0, cost = a.freeRn || card ? 0 : 100; if (!godInf(a) && (a.gems || 0) < cost) return toast(a, `เพชรไม่พอ เปลี่ยนชื่อใช้ 💎${cost} (มี 💎${a.gems || 0})`, '💎', false);
      if (!godInf(a)) a.gems -= cost; if (card) a.rnCard--; a.freeRn = 0;
      const old = a.name; a.name = nm; a.sd = true; town.dirty = true; markMe(a); sendRoster();
      feed(`✏️ ${old} เปลี่ยนชื่อเป็น ${nm}`);
      return toast(a, card ? `เปลี่ยนชื่อเป็น "${nm}" แล้ว · ใช้บัตรเปลี่ยนชื่อ 1 ใบ` : `เปลี่ยนชื่อเป็น "${nm}" แล้ว · ใช้ 💎${cost}`, '✏️');
    },
    rod: (a, m) => {                                          // hold another rod from the bag
      if (!(a.rods || []).includes(m.id) || a.cast) return;
      a.rodEq = m.id; markMe(a); return toast(a, `ถือ${D.RODS[m.id].icon}${D.RODS[m.id].name}แล้ว`, '🎣');
    },
    look: (a, m) => {                          // hide your job clothes / wear a reward outfit
      if ('hideJob' in m) a.hideJob = !!m.hideJob;
      if ('hideSp' in m) a.hideSp = !!m.hideSp;   // 💞 hide the long couple part of the title
      if ('outfit' in m) a.outfit = (a.outfits || []).includes(m.outfit) ? m.outfit : '';
      markMe(a); return sendRoster();
    },
    show: (a, m) => {                          // profile showcase: outfit + pet + car to show off, and 3 pinned achievements
      a.show = SHOW.pick(a, m, id => !titleDef(id)?.nt); markMe(a); return;
    },
    wings: (a, m) => { if (!(a.wgs || []).includes(m.id) || !cd(a, 'aura', 400, true)) return; toast(a, FLY.putOn(a, m.id) ? 'กางปีกแล้ว สวยมาก!' : 'เก็บปีกแล้ว', '🕊️'); markMe(a); return sendRoster(); },
    fxp: (a, m) => { if (cd(a, 'fxp', 150, true) && FXP.pick(a, m.p, m.k)) { markMe(a); sendRoster(); } return; },   // ✨ which effect has this place
    aura: (a, m) => {
      if (!cd(a, 'aura', 400, true)) return;
      const id = String(m.id || '');
      if (!id || id === 'off') { a.aura = ''; a.sd = true; markMe(a); sendRoster(); return toast(a, 'ปิดออร่าเดินแล้ว', '✨'); }
      const n0 = (a.auras || []).length, r = AURA.wear(a, id, { godGems: godInf(a), pay: c => pay(a, c) }); if (!r) return;
      if ('err' in r) return r.err ? toast(a, r.err, '💎', false) : undefined;   // '' = pay() already said LC is short
      const def = r.def; if (a.auras.length > n0) FXP.fresh(a);
      a.aura = id; a.sd = true; markMe(a); sendRoster();
      return toast(a, `${def.icon} สวมออร่าเดิน "${def.name}" แล้ว!`, '✨');
    },
    frame: (a, m) => {                         // profile frames: buy one, wear it (or take it off with -1)
      const f = D.FRAMES[+m.id];
      if (m.op === 'wear') { if (+m.id === -1) { a.frame = -1; markMe(a); return; } if (!f || !(a.frames || []).includes(f.id) && !(f.locked && isAdmin(a))) return; a.frame = f.id; markMe(a); return toast(a, `ใส่${f.name}แล้ว`, '🖼️'); }
      if (m.op === 'buy') {
        if (!f) return; if (f.locked) return toast(a, 'กรอบพิเศษยังล็อกอยู่ เร็วๆ นี้!', '🔒', false);
        a.frames = a.frames || []; if (a.frames.includes(f.id)) return;
        if (f.gem) { if (!godInf(a) && (a.gems || 0) < f.gem) return toast(a, `เพชรไม่พอ ต้องใช้ 💎${f.gem} (มี 💎${a.gems || 0})`, '💎', false); if (!godInf(a)) a.gems -= f.gem; }
        else if (!pay(a, f.price)) return;
        a.frames.push(f.id); a.frame = f.id; joy(a, 4); markMe(a); return toast(a, `ได้${f.name}แล้ว! ใส่ให้แล้ว`, '🖼️');
      }
      return;
    },
    wear: (a, m) => wear(a, m),
    ktitle: (a, m) => { if (m.k === 'none' || kingsOf(a).some(([k]) => k === m.k)) { a.kpick = m.k; a.sd = true; markMe(a); sendRoster(); } return; },
    title: (a, m) => { if (!m.id || (a.ach || []).includes(m.id) && !titleDef(m.id)?.nt || (a.luxT || []).includes(m.id) || m.id === 'vip' && vipOn(a) || m.id === 'mod' && SF.isMod(a, town.mods) || m.id === 'tid' && a.tid) { a.title = m.id || ''; if (kingsOf(a).length) a.kpick = 'none'; markMe(a); sendRoster(); }   /* picking a title by hand shows it over a contest title */ return; },
    luxbuy: (a, m) => {
      const T = D.LUX_TITLES.find(x => x.id === m.id); if (!T || (a.luxT || []).includes(T.id) || !cd(a, 'luxbuy', 1500, true)) return;
      if (!pay(a, T.price)) return;
      a.luxT = [...(a.luxT || []), T.id]; a.title = T.id; a.sd = true; markMe(a); sendRoster();
      feed(`👑 ${a.name} ทุ่ม ${money(T.price)} ซื้อฉายา «${T.title}»!`);
      return toast(a, `ได้ฉายา «${T.title}» แล้ว ตั้งให้ลอยบนหัวเรียบร้อย`, '👑');
    },
    pic: (a, m) => {                           // profile photo from the phone's album (already shrunk to a small JPEG by the client)
      const d = String(m.data || '');
      if (d && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d) || d.length > 80000)) return toast(a, 'รูปใหญ่เกินไปหรือไม่ใช่ไฟล์รูป', '🖼️', false);
      if (!cd(a, 'pic', 8000)) return;
      if (a.pic && a.pic.startsWith('/u/')) delUpload(a.pic);
      a.pic = d ? saveUpload('av', d) : ''; a.sd = true; markMe(a); sendRoster(); send(a, { t: 'mypic', pic: a.pic, avp: a.avp || '' });
      return toast(a, d ? 'เปลี่ยนรูปโปรไฟล์แล้ว' : 'ลบรูปโปรไฟล์แล้ว', '🖼️');
    },
    avpick: (a, m) => {                        // 🙂 pick one of the 16 townsfolk pictures + a background colour (drops an uploaded photo)
      const v = AVPICK.parse(m); if (v == null || !cd(a, 'avpick', 800)) return;
      if (a.pic && a.pic.startsWith('/u/')) delUpload(a.pic);
      a.pic = ''; a.avp = v; a.sd = true; markMe(a); sendRoster(); send(a, { t: 'mypic', pic: '', avp: v });   // save-ok: the player chose a picture instead of the photo
      return;
    },
    bio: (a, m) => {                           // ✍️ a few words about yourself on your player page; everybody who opens it reads them
      if (!cd(a, 'bio', 1500) || m.v && muted(a)) return;
      a.bio = clean(String(m.v ?? '').replace(/\s+/g, ' '), BIO); a.sd = true; town.dirty = true; markMe(a); return toast(a, a.bio ? 'บันทึกคำแนะนำตัวแล้ว' : 'ลบคำแนะนำตัวแล้ว', '✏️');
    },
    spic: (a, m) => {                          // 🖼️ the profile showcase backdrop: a picture from the phone's album (shrunk to a small JPEG by the client)
      const d = String(m.data || '');
      if (d && (!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d) || d.length > 120000)) return toast(a, 'รูปใหญ่เกินไปหรือไม่ใช่ไฟล์รูป', '🖼️', false);
      if (!cd(a, 'spic', 8000)) return;
      if (a.spic && a.spic.startsWith('/u/')) delUpload(a.spic);
      a.spic = d ? saveUpload('sp', d) : ''; a.sd = true; send(a, { t: 'myspic', pic: a.spic });
      return toast(a, d ? 'เปลี่ยนพื้นหลังหน้าโชว์แล้ว' : 'ลบรูปพื้นหลังแล้ว', '🖼️');
    },
    sealsee: (a, m) => { const v = m.told ? 1 : 2; if (SEAL.view(a, isAdmin(a)) && (a.seal?.v || 0) < v) { a.seal = { ...a.seal, v }; markMe(a); } return; },   // 🏅 1 = read the line, 2 = watched the hand stamp come down
    plike: (a, m) => {                         // ❤️ a heart on someone's profile
      if (!cd(a, 'plike', 1500, true)) return;
      const o = playerById(m.id); if (!o || o.npc || isShut(o, a)) return;
      const r = PLIKE.like(a, o, dayKey()); if (r.err) return toast(a, r.err, '❤️', false);
      markMe(a); markMe(o); if (o.ws) { toast(o, `❤️ ${a.name} กดหัวใจให้คุณ (รวม ${r.n} ไลค์)`, '❤️'); }
      toast(a, `❤️ ส่งหัวใจให้ ${o.name} แล้ว`, '❤️');
      return send(a, infoOf(a, o));
    },
    info: (a, m) => {                          // someone's profile: tap a player
      const o = playerById(m.id); if (!o || o.npc || isShut(o, a)) return;
      return send(a, infoOf(a, o));
    },
  };
};
