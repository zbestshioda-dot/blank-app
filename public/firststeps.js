'use strict';
// 🗣️ the first steps are told by one townsperson, not by ten little signs (part of game.js: the server puts it back at its `//#part firststeps.js` line)
// Who: the person of the life you picked (FS_SAY). When: a new goal, lost (stuck.js), and once after the end. One card at a time, in the queue of popstage.js; a goal done meanwhile takes its card away.
// While they lead you, the small news (mail, stamps, "you got") stays quiet: fsMute. Lines: short spoken Thai, each person their own way of talking; story facts as in server/mainstory_season1.js
const FS_SAY = {
  fish: { f: 'lek', n: 'น้าเล็ก',
    pier: 'ว่าไง มาใหม่ล่ะสิ ตามลูกศรมาที่ท่าน้ำ เดี๋ยวน้าสอนตกปลาเอง',
    fish: 'น้ำนิ่งแบบนี้ปลาตัวใหญ่ชอบนัก กดปุ่มใหญ่ เหวี่ยงเบ็ดเลย',
    sell: 'มือใหม่ได้ปลาหายากเลยเรอะ! หิ้วมาให้น้าดูใกล้ๆ หน่อย',
    away: 'เฮ้ย ทางนั้นไม่ใช่ เดี๋ยวน้าพาไป', tap: 'ตรงนี้กดไปก็ไม่มีอะไรหรอก มาทางนี้ดีกว่า น้าพาไป', long: 'ไม่ต้องรีบ ปลาไม่หนีไปไหน พร้อมแล้วเดี๋ยวน้าพาไป',
    here: 'ยืนตรงนี้แหละถูกแล้ว กดปุ่มใหญ่มุมขวาล่าง', end: 'มือแบบนี้น้าชอบ เอ้อ ขวดที่ติดเบ็ดมามีจดหมายอยู่ข้างในนะ เปิดแชทในมือถือดูสิ' },
  veg: { f: 'khaohom', n: 'พี่ข้าวหอม',
    veg: 'แปลงนี้ของเธอแล้วนะจ๊ะ เดินไปข้างแปลง กดปุ่มใหญ่หว่านเมล็ดเลย',
    away: 'หลงทางเหรอจ๊ะ เดี๋ยวพี่พาเดินกลับไปที่แปลง', tap: 'ต้องยืนชิดแปลงดินก่อนจ้ะ เดี๋ยวพี่พาไป', long: 'เมล็ดอยู่ในมือเธอแล้วนะ เดี๋ยวพี่พาไปที่แปลง',
    here: 'ชิดแปลงแล้วจ้ะ กดปุ่มใหญ่มุมขวาล่างได้เลย', end: 'ลงดินต้นแรกแล้ว เป็นคนเมืองนี้เต็มตัวแล้วจ้ะ แวะมาดูมันโตด้วยนะ' },
  job: { f: 'fah', n: 'พี่ฟ้า',
    work1: 'ได้งานแล้ว! เลือกงานที่ชอบจากหัวหน้าได้เลย งานแรกสั้นนิดเดียวจ้า',
    mis: 'เดี๋ยวพี่เดินนำไปเอง ถึงแต่ละที่แล้ว กดปุ่มใหญ่ได้เลยจ้า',
    away: 'แวะเที่ยวอยู่เหรอจ๊ะ ถ้าหลงทาง เดี๋ยวพี่พาไป', tap: 'ตรงนี้ยังไม่ใช่ที่ทำงานจ้า เดี๋ยวพี่พาไป', long: 'ยังเลือกไม่ถูกใช่ไหม เดี๋ยวพี่พาไปต่อ',
    here: 'มาถูกที่แล้วจ้า กดปุ่มใหญ่ได้เลย', end: 'ค่าจ้างก้อนแรกของชีวิตใหม่! เก็บไว้ดีๆ นะ หัวหน้ามีงานใหม่ให้เรื่อยๆ จ้า' },
  home: { f: 'fah', n: 'พี่ฟ้า',
    furn: 'หลังนี้ของน้องเลยจ้า พี่ฝากของแต่งไว้ให้ชิ้นนึง เข้าไปวางกัน',
    away: 'บ้านอยู่อีกทางจ้า เดี๋ยวพี่พากลับ', tap: 'เข้าบ้านก่อนนะ แล้วค่อยวางของ เดี๋ยวพี่พาไป', long: 'เดี๋ยวพี่พาเข้าบ้านไปวางของชิ้นแรก',
    here: 'ถึงแล้วจ้า กดปุ่มใหญ่ได้เลย', end: 'มีของชิ้นแรกแล้ว เริ่มเหมือนบ้านแล้วเนอะ คนเก่าๆ ในเมืองก็เริ่มจากชิ้นเดียวนี่แหละ' },
  pet: { f: 'mali', n: 'น้องมะลิ',
    egg: 'อย่าลืมตั้งชื่อให้เขานะคะ เดี๋ยวน้อยใจไม่ยอมฟักเลย',
    chat: 'ฝากกกไข่ไว้ก่อนนะคะ ระหว่างรอ ลองไปทักใครสักคนดูสิคะ',
    away: 'หลงเหรอคะ เหมียว~ เดี๋ยวมะลิพาไปค่ะ', tap: 'ต้องเดินไปใกล้ๆ เขาก่อนค่ะ เดี๋ยวมะลิพาไป', long: 'คนเมืองนี้ใจดีค่ะ ไม่ต้องเขิน เดี๋ยวมะลิพาไปทัก',
    here: 'เขาอยู่ตรงนี้แล้วค่ะ กดปุ่มใหญ่ทักได้เลย', end: 'เมื่อกี้ไข่ขยับด้วยค่ะ! มะลิไม่ได้ตาฝาดนะ มาลุ้นด้วยกันว่าจะเป็นตัวอะไร' },
  folk: { f: 'juk', n: 'ลุงจุก',
    chat: 'เมืองนี้ใครๆ ก็มีเรื่องเล่า ลองทักสักคนสิ ไม่เสียตังค์หรอก',
    story: 'จะบอกอะไรให้... รถสาย 99 น่ะ ไม่มีใครเคยเห็นมันถึงปลายทาง',
    away: 'เดินเก่งแฮะ แต่ผิดทาง เดี๋ยวลุงพาไป', tap: 'กดไปลมก็ไม่ตอบหรอก ฮ่าๆ เดี๋ยวลุงพาไปหาคน', long: 'นั่งพักก่อนก็ได้ ลุงก็นั่งทั้งวัน อยากไปต่อเมื่อไหร่ ลุงพาไป',
    here: 'คนอยู่ตรงหน้าแล้ว กดปุ่มใหญ่ทักไปเลย', end: 'ไว้มาฟังต่อนะ ลุงยังไม่ได้เล่าเรื่องที่นั่งเบอร์ 13 เลย' },
};
const FS = { s: stkNew(), k: '', tap: 0, shut: 0, way: '', end: 0, at: 0, said: new Set() };
const fsOn = () => obOn() || !!me?.nx?.w;                                     // somebody's first steps are on
const fsWay = () => me?.ob?.w || 'fish', fsGoal = () => obOn() ? me.ob.id : me?.nx?.w ? me.nx.g : '';
const fsV = () => FS_SAY[fsWay()] || FS_SAY.fish;
const fsGo = () => { if (obOn()) obPoint(); else { const c = ngCur(); if (c) ngDo(c); } };
// quiet while somebody leads you: the badges on the buttons show these anyway
const FS_MUTE = /สมุดเที่ยวเมือง|จดหมายใหม่|เรื่องของฉัน|อยู่ในคลังบ้านแล้ว|^ได้วัตถุดิบ|สมุดสะสม/;
const FS_BIG = /กดปุ่มใหญ่(?:มุมขวาล่าง)?|big button/;
const fsMute = msg => (fsOn() || FS.end) && FS_MUTE.test(String(msg));
function fsSay(text, { go = 0, ok, sub = '', ms } = {}) {
  const V = fsV(), d = document.createElement('div'), t = tr(text); d.id = 'fsTalk'; d.className = 'fsT' + (go ? ' go' : ''); d.setAttribute('role', 'status');
  d.innerHTML = `${dlgFace('pic:' + V.f, null, 52)}<span><b>${esc(tr(V.n))}</b><p>${esc(t).replace(FS_BIG, '<em>$&</em>')}</p>${sub ? `<small>${sub}</small>` : ''}${go ? `<u>${esc(tr('พาไปเลย'))}</u>` : ''}</span>${go ? `<button type="button" class="fsX" aria-label="${esc(tr('ไม่ต้องช่วย'))}"><img src="assets/hud/x.webp?v=d3" alt=""></button>` : ''}`;
  d.onclick = e => { e.stopPropagation(); FX.play('click'); if (go && !e.target.closest('.fsX')) fsGo(); else if (go) FS.s.hush = 1; if (STG.cur?.el === d) stgEnd(); };   // ✕ on the help = leave me alone for this goal
  stage(d, ms || clamp(2400 + t.length * 62, 3800, 7000) + (sub ? 1600 : 0), { low: true, first: true, mine: true, shapes: ['', 's'], ok: () => !(d.seen && stgBlocked()) && (!ok || ok()), show: () => { d.seen = 1; FX.play('pop'); } });   // (seen, then a window opened: it has done its work)
}
function fsTick() {
  if (!me || !G) return; const on = fsOn(), t = performance.now(), g = on ? fsGoal() : '', m = P.get(myId); if (!m) return;
  if (on) FS.way = fsWay();
  const V = fsV(), mis = g === 'work1' && !!me.mis, k = g && FS.way + ':' + (mis ? 'mis' : g);
  if (k !== FS.k) { FS.k = k; const line = k && V[mis ? 'mis' : g]; if (line && !FS.said.has(k)) { FS.said.add(k); fsSay(line, { ok: () => FS.k === k && !me.cast && !placing }); } }
  if (FS.end && t > FS.end && !fsOn()) {   // after the banner and the gift: one last word, and what waits for you
    if (pendingDaily || OBX.rewardAt || OBX.egg || ngBusy()) FS.end = t + 900; else { FS.end = 0; fsSay(V.end, { sub: fsNext() }); } }
  // lost? (stuck.js)
  const dt = Math.min(1, (t - (FS.at || t)) / 1000); FS.at = t; if (!on) { stkStep(FS.s, { g: '' }); FS.tap = 0; return; }
  const c = !obOn() && ngCur(), tg = obOn() ? targetOf(obGo()) : c && ngTgt(c), self = tg?.player && P.get(tg.player), to = self ? { x: self.x, y: self.y, area: areaOf(self.x, self.y)?.id } : tg, left = to?.x != null ? ngFar(to) : null;
  const here = obOn() ? near?.id === obGo() || g === 'fish' && near?.id === 'water' : !!near && (g === 'job' ? ngHire() : left != null && left < 2.2);
  const why = stkStep(FS.s, { g, dt, x: m.x, y: m.y, left, here, tap: FS.tap, shut: FS.shut, calm: !document.hidden && !obBusy() && !obWalking() && !STG.cur && !STG.q.length && !placing && !me.ride && !me.down && !(me.mis && !misTarget()) }); FS.tap = FS.shut = 0;
  if (why) { send({ t: 'nbev', k: 'stuck', g, w: why }); fsSay(g === 'egg' && V.egg || (why === 'long' && here ? V.here : V[why]), { go: !(why === 'long' && here), ok: () => FS.k === k && !me.cast }); }
}
// what is waiting: the egg if it hatches soon, else tomorrow's gift. Only what is really there
function fsNext() {
  const e = me.nb?.egg, mins = e?.at && !e.h ? Math.ceil((e.at - Date.now() - clockOff) / 60e3) : 0, r = N3V?.got?.includes(N3V.day) && N3V.rw?.[N3V.day + 1];
  return mins > 0 ? `<img src="assets/nb/egg.webp?v=${NB_ART_V}" alt="">${esc(tr(`ไข่ของเราฟักในอีก ${mins} นาที`))}` : r ? `<img src="assets/hud/gift.webp?v=d3" alt="">${esc(tr(`พรุ่งนี้มีของขวัญอีกกล่อง ${money(r.money)}`))}` : '';
}
const fsPaid = m => m.money ? tr(`ได้ ${money(m.money)} กับเพชร ${m.gems} เม็ด`) : '';   // under the banner
const fsEnd = () => { FS.end = performance.now() + 4200; };                     // told by obMsg / ngMsg
setInterval(fsTick, 250);
