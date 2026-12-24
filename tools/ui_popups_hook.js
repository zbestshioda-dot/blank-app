'use strict';
// 💬 play.js hook for tools/ui_popups.js: raises many notices + pop-ups at once in every situation and lists what lies on top of what
const fs = require('fs'), path = require('path');
const OUT = process.env.UP_OUT, SIZES = process.env.UP_SIZES.split(',');
const OPEN = {   // where the player is when the notices arrive
  town: () => { }, closing: () => { window.__lt.openPanel({ kind: 'quests' }); setTimeout(() => window.__lt.closePanel(), 300); },
  // (closing: they waited behind a window, the view slides back to you as it closes)
  guide: () => window.__lt.guide('bank'),   // the yellow arrow shows the way
  // 📣 bars that stay on for a while: the rift (Wed / Sat 21:00, 10 minutes) · in the queue of the haunted house · wanted · "a new version is out" · zombies in two minutes
  rift: () => window.__lt.pop.handle({ t: 'rift', on: 1, hp: 420, maxHp: 500, endAt: Date.now() + 6e5, n: 3 }),
  queue: () => { window.__lt.pop.handle({ t: 'hglob', inQ: 1, q: [1], left: 0 }); },
  wanted: () => { window.__w = setInterval(() => { const m = window.__lt.me; if (m) { m.wanted = 2; m.wantedAt = Date.now() + 9e4; } }, 30); },
  update: () => document.querySelector('#updBar').classList.remove('hidden'),
  // the news line runs along the top edge: the buttons on the right stand lower meanwhile
  ticker: () => { const t = document.querySelector('#ticker'); t.firstElementChild.textContent = '🔥 อัปเดตใหญ่! ภารกิจแก๊งประจำสัปดาห์… แตะอ่าน'; t.classList.remove('hidden'); },
  zombies: () => { window.__lt.pop.handle({ t: 'zn', ph: 'warn', end: Date.now() + 12e4, joined: 1 }); document.querySelectorAll('.req').forEach(e => e.remove()); },
  contest: () => window.__lt.pop.handle({ t: 'fc', on: 1, end: Date.now() + 9e5, me: { rank: 3, kg: 12.5 } }),   // 🏆 the nightly fishing contest: its chip stays on for 15 minutes
  window: () => window.__lt.openPanel({ kind: 'quests' }), sheet: () => window.__lt.openPanel({ kind: 'gems' }), map: () => window.__lt.openMap(), talk: () => window.__lt.dialog({ name: 'ลุงจุก', lines: ['สวัสดี วันนี้เป็นยังไงบ้าง'], choices: [{ label: 'สบายดี', fn() { } }, { label: 'ไปก่อนนะ', fn() { } }] }),
};
const FIRE = {   // what arrives together
  notices: () => { const L = window.__lt; L.toast('ได้รับเงินเดือน 1,250 LC จากงานตำรวจวันนี้', '💰'); L.toast('พลังงานไม่พอ พักก่อนนะ', '⚡', false); },
  done: () => { const L = window.__lt; L.kBanner('เลเวลอัป!', 'ตำรวจ Lv.5', 'gold'); L.starPop({ n: 3, pay: 500 }); L.pop.questPop('fish', 'ตกปลา 3 ตัว', 'ขอบใจมากนะลูก ปลาสดน่ากินเลย', 250); L.toast('ได้ EXP อาชีพ +25', '⭐'); L.toast('เควสต์รายวันครบแล้ว', '📜'); },
  fish: () => { const L = window.__lt; L.pop.handle({ t: 'catch', item: 'salmon', first: 1, kg: 4.2, clubPrice: 320, pb: 1, daily: { p: 1, n: 3 } }); L.toast('ได้ปลาแซลมอน 1 ตัว', '🐟'); L.placeSign('ริมน้ำ', { pre: 'ย่าน', e: 'lake' }); L.pop.shareOffer({ k: 'fish', item: 'salmon' }); },
  gains: () => { const L = window.__lt; L.gain('xp', '⭐', 'EXP', 350); L.gain('i_pt', '🔩', 'ได้รับ ชิ้นส่วนอุปกรณ์หมอ (เทา)', 1, 'x', 1); L.gain('i_b', '🐟', 'ได้รับ ปลาแซลมอน', 2, 'x', 3); L.toast('ส่งเอกสารที่ โรงพยาบาล เรียบร้อย ได้ 350 LC · กลับไปรับงานต่อที่บริษัท', '📄'); L.toast('พลังงานไม่พอ พักก่อนนะ', '⚡', false); },
  news: () => { const L = window.__lt; L.pop.handle({ t: 'gacha', on: 1 }); L.pop.handle({ t: 'gwin', id: 'x1', n: 'น้องสมหญิง', k: 'w:angel' }); L.toast('ของขวัญ: รับอุปกรณ์เริ่มต้น +1 ครบทุกอาชีพ (21 ชิ้น) อยู่ในกระเป๋า เปลี่ยนอาชีพได้ทันที!', '🎁'); },
  signs: () => {   // 🪧 a newcomer's three signs, with money and a notice arriving (the town keeps sending "no signs" to this account: put them back)
    const L = window.__lt, nx = { g: '', p: 0, k: 3, o: [['eat', 'หาอะไรอร่อยๆ กิน', '🍜'], ['job', 'สมัครงานแรก', 'hud/work'], ['story', 'เรื่องลับของรถสาย 99', 'hud/story']].map(([id, t, ic], i) => ({ id, i, t, ic, h: t, n: 1, m: 2, r: 50, at: [] })) };
    const T = setInterval(() => { L.me.nx = nx; }, 30); setTimeout(() => { clearInterval(T); L.me.nx = null; }, 1150);
    L.me.nx = nx; L.pop.ngShow(0); L.gain('lc', '💰', 'ได้เงิน', 200, ' LC'); L.toast('ไหว้พระขอพร ได้รับพร 20 นาที: รายได้ทุกอย่าง +5%', '🙏'); },
  box: () => {   // 🎁 a newcomer's gift box
    const L = window.__lt, nx = { g: '', p: 0, k: 5, b: -1, bn: 5, bx: [500, 'xblanket', 2], o: [{ id: 'eat', i: 0, t: 'หาอะไรอร่อยๆ กิน', ic: '🍜', h: '', n: 1, m: 2, r: 50, at: [] }] };
    const T = setInterval(() => { L.me.nx = nx; }, 30); setTimeout(() => { clearInterval(T); L.me.nx = null; }, 1150);
    L.me.nx = nx; L.pop.ngBox(0); L.gain('lc', '💰', 'ได้เงิน', 200, ' LC'); L.toast('ไหว้พระขอพร ได้รับพร 20 นาที: รายได้ทุกอย่าง +5%', '🙏'); },
  job: () => {   // 🗂️ on a case (its chip with the clock stays on), the monthly card's chip waits too, and things happen
    const L = window.__lt, k = { title: 'ใครขโมยสร้อยทองของคุณหญิง', sus: [], clues: [{ found: 1, x: 0, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 0 }], until: Date.now() + 200e3 };
    const T = setInterval(() => { L.me.case = k; }, 30); setTimeout(() => { clearInterval(T); L.me.case = null; }, 1150); L.me.case = k;
    L.pop.shareOffer({ k: 'fish', item: 'salmon' }); L.pop.questPop('fish', 'ตกปลา 3 ตัว', 'ขอบใจมากนะลูก ปลาสดน่ากินเลย', 250); L.toast('พบเบาะแสใหม่ในคดีแล้ว กลับไปดูกระดานคดีได้เลย', '🔎'); L.toast('พลังงานไม่พอ พักก่อนนะ', '⚡', false); L.gain('i_b', '🐟', 'ได้รับ ปลาแซลมอน', 2, 'x', 3); },
  stars: () => { const L = window.__lt; L.starPop({ n: 2, icon: '🏥', title: 'ตรวจคนไข้เตียง 3 ให้เสร็จ', pay: 1250, tip: 80, early: 1, fans: 2, ded: 'ค่าของแตก', net: 1180, why: 'มาถึงช้าไปนิด' }); L.toast('ร้านกาแฟเปิดแล้ววันนี้ แวะมาได้ตลอดทั้งวัน มีขนมใหม่ด้วยนะ', '☕'); L.gain('xp', '⭐', 'EXP', 350); L.pop.setCall({ with: 'ป้าสมศรี', unread: 2 }); },
  step: () => { const L = window.__lt; L.pop.nbStepCard(1); L.toast('สมชายใจดี เข้าเมืองแล้ว', '🟢'); L.gain('lc', '💰', 'ได้เงิน', 200, ' LC'); },
  cook: () => {   // 🍳 cooking: the order ticket stays on
    const L = window.__lt, k = { rid: 'tomyum', until: Date.now() + 90e3, comps: [{ ing: 'chili', at: '', ops: ['chop', 'fry'], k: 0 }, { ing: 'mackerel', at: '', ops: ['chop', 'boil'], k: 0 }, { ing: 'rice', at: 'plate', ops: [], k: 0 }] };
    const T = setInterval(() => { L.me.cook = k; }, 30); setTimeout(() => { clearInterval(T); L.me.cook = null; }, 1150); L.me.cook = k; L.toast('สับหมูแล้ว เอาไปผัดต่อได้เลย', '🔪'); L.gain('xp', '⭐', 'EXP', 12); L.pop.shareOffer({ k: 'fish', item: 'salmon' }); },
  invite: () => { const L = window.__lt; L.pop.handle({ t: 'zn', ph: 'off', end: 0 }); L.pop.handle({ t: 'zn', ph: 'warn', end: Date.now() + 12e4 }); },   // every night: join the zombie round?
  asks: () => { const L = window.__lt; L.pop.handle({ t: 'gacha', on: 1 }); L.pop.handle({ t: 'gwin', id: 'x1', n: 'น้องสมหญิง', k: 'w:angel' });   // (town news waits while somebody asks)
    L.pop.showReq({ id: 1, kind: 'trade', from: { name: 'สมชายใจดี', c: 'police' } }); L.pop.showReq({ id: 2, kind: 'hop', from: { name: 'น้องฟ้า', c: 'doctor' } }); L.pop.showRing({ id: 3, name: 'ป้าสมศรี', phone: '081-234', known: 1 }); L.toast('สมชายใจดี เข้าเมืองแล้ว', '🟢'); L.pop.setCall({ with: 'ป้าสมศรี', unread: 2 }); },
};
const MEASURE = () => {
  document.getElementById('hcBox')?.remove();
  for (const e of document.querySelectorAll('.gf')) for (const a of e.getAnimations()) if (a.animationName === 'gfIn') a.finish();   // (a line that is still sliding in from the edge)
  const nm = e => e.id ? '#' + e.id : '.' + String(e.className).trim().split(/\s+/)[0], W = innerWidth, H = innerHeight;
  const cover = !document.querySelector('#panel').classList.contains('hidden') || !document.querySelector('#mapView').classList.contains('hidden');   // the HUD (and its chips) lies behind an open window / map
  const vis = e => { if (cover && e.closest('#hud')) return null; const q = e.getBoundingClientRect(), s = getComputedStyle(e); if (q.width < 4 || q.height < 4 || s.visibility === 'hidden' || s.display === 'none') return null; for (let a = e; a && a !== document.body; a = a.parentElement) if (+getComputedStyle(a).opacity < .05) return null; return q; };
  const hit = (a, b, m = 6) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > m && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > m;
  const pops = [...document.querySelectorAll('#gainFeed>.gf,#notices>.notice,#reqs>.req,#reqTop>.req,.kBan,.starPop,.questPop,.nbStepCard,.catchPop,.gcNews,.shareChip,#callChip,#dogChip,#misChip,#fcChip,#fishCue,#znBar,#jailBar,#updBar,#riftHud,#hgWait,#hgCallB,#homeSocBar,#obTrack,#ngPost,.hatchPop>div')].map(e => [e, vis(e)]).filter(a => a[1]);
  const pn = !document.querySelector('#panel').classList.contains('hidden'), mp = !document.querySelector('#mapView').classList.contains('hidden'), dl = document.querySelector('#dlg:not(.hidden)');
  const ctl = (pn ? ['#panelX'] : mp ? ['#mapX', '#mapQ', '#mapIn'] : dl && vis(dl) ? ['#dlg .dlgX', '#dlg .dlgOpts button', '#dlg button'] : ['#actBtn', '#bagBtn', '#restBtn', '#runBtn', '#stick', '#cbOpen', '#mailFab', '#miniWrap', '#phoneBtn', '#meMoney', '#rideBtn', '#eyeBtn', '#topupBtn', '#emoBtn', '#moreBtn', '#navX']).flatMap(s => [...document.querySelectorAll(s)]).map(e => [e, vis(e)]).filter(a => a[1]);
  const win = pn || mp ? [...document.querySelectorAll(pn ? '#panel button,#panel input,#panel select' : '#mapView button,#mapView input')].map(e => [e, vis(e)]).filter(a => a[1] && a[1].top < H) : [];   // a notice keeps off every button of an open window
  const over = [], block = [], off = [];
  for (let i = 0; i < pops.length; i++) { const [a, r] = pops[i];
    if (r.left < -2 || r.right > W + 2 || r.top < -2 || r.bottom > H + 2) off.push(nm(a));
    for (let j = i + 1; j < pops.length; j++) { const [b, q] = pops[j]; if (!a.contains(b) && !b.contains(a) && hit(r, q)) over.push(nm(a) + '×' + nm(b)); }
    for (const [c, q] of ctl) if (!a.contains(c) && !c.contains(a) && hit(r, q, 8)) block.push(nm(a) + '→' + nm(c));
    if (a.classList.contains('notice')) for (const [c, q] of win) if (hit(r, q, 8)) block.push('.notice→' + nm(c)); }
  const me = window.__lt.meXY?.(); let face = [];   // on the player's own head/body in town
  if (me && !pn && !mp && !(dl && vis(dl))) { const k = (me[2] || 48) / 48, f = { left: me[0] - 18 * k, right: me[0] + 18 * k, top: me[1] - 50 * k, bottom: me[1] + 14 * k }; face = pops.filter(([, r]) => hit(f, r, 4)).map(([e]) => nm(e)); }
  return { n: pops.length, over: [...new Set(over)], block: [...new Set(block)], off, face };
};
const PICK = (process.env.UP_ONLY || '').split(',').filter(Boolean), pick = o => { const e = Object.entries(o), k = e.filter(([n]) => PICK.includes(n)); return k.length ? k : e; };   // --only closing,news
module.exports = async p => {
  await p.evaluate(() => { const f = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = c => setTimeout(() => f(c), 120); });
  const rows = [];
  for (const s of SIZES) {
    const [w, h] = s.split('x').map(Number); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700);
    for (const [st, open] of pick(OPEN)) for (const [ev, fire] of pick(FIRE)) {
      await p.evaluate(() => { const L = window.__lt; L.closePanel(); document.querySelector('#mapView').classList.add('hidden'); try { L.dialogClose(); } catch { } document.querySelectorAll('.req,.kBan,.starPop,.questPop,.catchPop,.shareChip,.notice,.gcNews').forEach(e => e.remove()); L.pop.setCall(null); L.popReset?.(); document.querySelector('#navX')?.onclick?.(); L.pop.handle({ t: 'fc', on: 0 }); L.pop.handle({ t: 'rift', on: 0 }); L.pop.handle({ t: 'hglob', q: [] }); L.pop.handle({ t: 'zn', ph: 'off', end: 0 }); document.querySelector('#updBar').classList.add('hidden'); document.querySelector('#ticker').classList.add('hidden'); clearInterval(window.__w); if (window.__w) { window.__w = 0; L.me.wanted = 0; } document.querySelector('#hgWait')?.remove(); document.querySelector('#jailBar')?.remove(); L.popReset?.(); });
      await p.waitForTimeout(120); await p.evaluate(open).catch(e => rows.push({ s, st, ev, err: e.message.slice(0, 90) })); await p.waitForTimeout(220);
      await p.evaluate(fire).catch(e => rows.push({ s, st, ev, err: e.message.slice(0, 90) }));
      const all = { n: 0, over: new Set(), block: new Set(), off: new Set(), face: new Set() };
      for (const t of [350, 500]) { await p.evaluate(() => { for (let i = 0; i < 40; i++) window.__lt.meXY?.(); });   // (every look moves the view on: let it arrive first, frames are slow here; then the pop-ups get their turn)
        await p.waitForTimeout(t); const v = await p.evaluate(MEASURE);
        if (v.face.length || v.block.some(x => x.endsWith('#navX'))) { await p.waitForTimeout(360); const w = await p.evaluate(MEASURE); v.face = v.face.filter(x => w.face.includes(x)); v.block = v.block.filter(x => !x.endsWith('#navX') || w.block.includes(x)); }   // you walk, a pop-up steps aside within 0.3 s: only what stays on you counts
        all.n = Math.max(all.n, v.n); for (const k of ['over', 'block', 'off', 'face']) v[k].forEach(x => all[k].add(x)); }
      if (process.env.UP_SHOT === '1') await p.screenshot({ path: path.join(OUT, `${s}_${st}_${ev}.jpg`), type: 'jpeg', quality: 70, scale: 'css' });
      const r = { s, st, ev, n: all.n, over: [...all.over], block: [...all.block], off: [...all.off], face: [...all.face] };
      r.score = Math.max(0, 100 - r.over.length * 15 - r.block.length * 12 - r.off.length * 15 - r.face.length * 8); rows.push(r);
    }
  }
  fs.writeFileSync(path.join(OUT, `pop_${process.env.UP_N}.json`), JSON.stringify(rows));
};
module.exports.MEASURE = MEASURE;
