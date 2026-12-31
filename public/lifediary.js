'use strict';
/* 📔 the life diary: the big moments of a life as photos stuck in the Life Book (first pages of its story tab), one of them up close, the picture to share.
   Rules: server/diary.js. (part of game.js: `//#part lifediary.js`) Look = public/css/lifediary.css */
let LDV = null, ldAskT = 0;   // what the server last said: { p: pages in the order of the life, hid: how many are hidden }
const ldAsk = () => { if (performance.now() - ldAskT > 4000) { ldAskT = performance.now(); send({ t: 'diary' }); } };
function ldMsg(m) { LDV = m; if (panel?.kind === 'lbook') { lbHoldT = 0; refreshPanel(true); } }
const ldJob = c => c === 'mechanic' ? 'mech' : c, ldP = k => `assets/paper/${k}.webp`, ldN = s => esc(s || '');
// a moment → t = its title, bg = the picture behind (a file, or the number of a backdrop in scenes.js), o = what stands beside the player
function ldWhat(e, first) {
  const [k, v] = e.k.split(':'), num = +k.replace(/\D/g, ''), job = G.careers[e.v]?.name || '', jbg = `assets/shift/s/${ldJob(e.v)}.webp?v=1`, big = `assets/shift/${ldJob(e.v)}_bg.webp?v=${SFT_V}`;
  if (k === 'start') return { t: 'วันแรกในเมืองนี้', bg: ldP('square') };
  if (k.startsWith('age')) return { t: num === 365 ? 'อยู่ที่นี่ครบ 1 ปี' : `อยู่ที่นี่ครบ ${num} วัน`, bg: ldP(num === 7 ? 'lake' : num === 30 ? 'sea' : num === 100 ? 'fair' : 'temple') };
  if (k === 'job') return { t: first ? `งานแรก ${job}` : `เริ่มงาน${job}`, bg: jbg, big };
  if (k.startsWith('lv')) return { t: `${job} เลเวล ${num}`, bg: jbg, big, o: { em: '⭐' } };
  if (k.startsWith('home')) return { t: num === 2 ? 'บ้านหลังใหม่หลังแรก' : G.homeLv?.[num - 1]?.name || 'บ้านหลังใหญ่', bg: 1, o: { spr: G.homeLv?.[num - 1]?.spr } };
  if (k === 'pet') return { t: `รับ${G.pets[e.v]?.name || 'สัตว์เลี้ยง'}มาเลี้ยง`, bg: 1, o: { pet: e.v } };
  if (k === 'car') return { t: `รถคันแรก ${G.shop.vehicles[e.v]?.name || ''}`, bg: 0, o: { car: e.v } };
  if (k.startsWith('fish')) return { t: `ตกได้${G.items[e.v]?.name || 'ปลาหายาก'}`, bg: 2, o: { fish: e.v } };
  if (k === 'wed') return { t: `แต่งงานกับ${ldN(e.n)}`, bg: ldP('wed'), o: { who: e.w } };
  if (k.startsWith('kid')) return { t: `${ldN(e.n)} ลูก${num ? 'คนที่สอง' : 'คนแรก'}`, bg: 10, o: { baby: e.w?.b } };
  if (k === 'gang') return { t: `เข้าแก๊ง${ldN(e.n)}`, bg: ldP('gang') };
  if (k === 'grad') return { t: 'เรียนจบปริญญา', bg: 'assets/shift/s/teacher.webp?v=1', big: `assets/shift/teacher_bg.webp?v=${SFT_V}`, o: { em: '🎓' } };
  if (k.startsWith('rich')) return { t: `มีทรัพย์สิน ${num === 1e5 ? '1 แสน' : num === 1e6 ? '1 ล้าน' : '10 ล้าน'} LC`, bg: 11, o: { em: '💰' } };
  if (k === 'end') return { t: ldN(e.n) || 'จบเรื่องสาย 99', bg: `assets/end/s/${v}.webp`, big: `assets/end/${v}.webp`, only: 1 };
  return { t: 'วันสำคัญ', bg: ldP('square') };
}
const ldDay = e => { const en = window.LT_LANG === 'en'; return e.t ? new Date(e.t).toLocaleDateString(en ? 'en-GB' : 'th-TH', { day: 'numeric', month: 'short', year: '2-digit', timeZone: 'Asia/Bangkok' }) : 'ก่อนมีสมุดเล่มนี้'; };
const ldFirst = () => LDV?.p.find(e => e.k.startsWith('job:'))?.k, ldAt = k => LDV?.p.find(e => e.k === k), ldOf = e => ldWhat(e, e.k === ldFirst());
// what is still to come: the first two of these that are not in the book, each with the way there
const LD_NEXT = [['job', 'งานแรก', { k: 'job:office', v: 'office' }], ['pet', 'สัตว์เลี้ยงตัวแรก', { k: 'pet' }], ['home2', 'บ้านหลังใหม่หลังแรก', { k: 'home2' }], ['car', 'รถคันแรก', { k: 'car' }], ['gang', 'เพื่อนร่วมแก๊ง', { k: 'gang' }], ['fish5', 'ปลาหายากตัวแรก', { k: 'fish5' }], ['wed', 'วันแต่งงาน', { k: 'wed' }], ['home5', 'คฤหาสน์ของตัวเอง', { k: 'home5' }], ['fish6', 'ปลาในตำนาน', { k: 'fish6' }], ['home10', 'พระราชวังของตัวเอง', { k: 'home10' }]];
const ldNext = () => LD_NEXT.filter(([k]) => !LDV.p.some(e => e.k.split(':')[0] === k)).slice(0, 2);
// the pages: photos two in a row (blocks of lbBlocks in lbook.js; h = how high one photo with its words is)
function ldBlocks(g, title, note) {
  if (!LDV) { ldAsk(); return [title(lbI('story'), 'เรื่องของฉัน'), note('กำลังเปิดสมุด')]; }
  const L = g.low, x = L ? 34 : 52, room = g.ph - (L ? 32 : 46), p0 = Math.round((g.pw - 10) / 2 * .72), rows = Math.max(1, Math.floor((room + 6) / (p0 + x + 10))), ph = Math.min(Math.round(p0 * 1.24), Math.floor((room + 6) / rows) - 10 - x), ch = ph + x, can = (d, x = '') => `<canvas data-ld="${esc(d)}"${x}></canvas>`;
  const cell = e => `<div class="ldC" role="button" data-m="${lbJ({ fn: 'lbSee', k: 'd:' + e.k })}">${can(e.k)}<b>${ldOf(e).t}</b><small>${ldDay(e)}</small></div>`;
  const next = ([k, t, e]) => `<div class="ldC nx" role="button" data-m="${lbJ({ fn: 'ldGo', k })}">${can('?' + e.k)}<b>${t}</b><small>รูปต่อไป แตะดูทาง</small></div>`;
  return [title(lbI('story'), 'เรื่องของฉัน'), { cells: [...LDV.p.map(cell), ...ldNext().map(next)], cols: 2, ch, gap: 10, cls: 'ldG', st: `;--ph:${ph}px` },
    ...(LDV.hid ? [lbT(`<div class="ldBk"><button data-m="${lbJ({ t: 'diary', op: 'all' })}">เอารูปที่ซ่อนกลับมา ${LDV.hid} ใบ</button></div>`, 46)] : [])];
}
// one photo up close, with its two buttons
function ldSee(k) {
  const e = ldAt(k); if (!e) return '';
  return `<div class="lbSee" data-m="${lbJ({ fn: 'lbSee' })}"><div class="lbSeeC ldS"><canvas data-ld="${esc(k)}" data-big="1"></canvas><b>${ldOf(e).t}</b><small>${ldDay(e)}</small><div class="ldBt"><button class="primary" data-m="${lbJ({ fn: 'ldShare', k })}">แชร์รูปนี้</button>${k === 'start' ? '' : `<button data-m="${lbJ({ fn: 'ldHide', k })}">ซ่อน</button>`}</div></div></div>`;
}
// ---------- the photo itself, painted on any canvas: true once everything in it was ready
const LD_IM = new Map(), ldIm = src => { let i = LD_IM.get(src); if (!i) { i = new Image(); i.src = src; LD_IM.set(src, i); if (LD_IM.size > 60) LD_IM.delete(LD_IM.keys().next().value); } return i.complete ? i.naturalWidth ? i : i : null; };
const ldSc = i => `assets/scene/${i}.webp?v=${SC_V}`, ldSheet = p => OUTFIT_SHEET[G.outfitDefs?.[p?.of]?.base || p?.of];
function ldPaint(g, e, W, H, big) {
  const w = ldOf(e), o = w.o || {}, faces = w.only ? [] : [e.f || (e.k === 'start' ? { ...pplMe(), of: '' } : pplMe()), ...(o.who ? [o.who] : [])], src = typeof w.bg === 'string' ? big && w.big || w.bg : ''; let ok = true;
  g.fillStyle = '#efe2c4'; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
  const bg = ldIm(src || ldSc(w.bg)); if (!bg) ok = false; else if (bg.naturalWidth !== 0) { const bw = bg.naturalWidth, bh = bg.naturalHeight, k = Math.max(W / bw, H / bh); g.drawImage(bg, (W - bw * k) / 2, (H - bh * k) / 2, bw * k, bh * k); }
  if (!chImg || !CH_ATLAS) return false; for (const p of faces) { const s = ldSheet(p); if (s && !chStill(() => svChar(s, p.g))) ok = false; }
  const man = (p, x, h, y = H * .95) => { svShade(g, x, y, h * .22); g.imageSmoothingEnabled = false; chStill(() => drawCharTo(g, { g: p.g, lk: p.lk || {}, of: p.of || '' }, x, y, h / CH_REF, 'front', 0)); g.imageSmoothingEnabled = true; };
  const pic = (im, sx, sy, sw, sh, x, y, mw, mh) => { const k = Math.min(mw / sw, mh / sh); g.drawImage(im, sx, sy, sw, sh, x - sw * k / 2, y - sh * k, sw * k, sh * k); };
  const spr = (n, x, y, mw, mh) => { const s = atlas?.sprites?.[n]; if (!s || !atlasImg) { ok = false; return; } let im = atlasImg, r = s; if ((HALF_ATLAS || isHD(n)) && SHARP_OK(n, s)) { const b = bldImg(n); if (b) { im = b; r = [0, 0, b.naturalWidth, b.naturalHeight]; } else if (!BLDI.get(n)?.bad) { ok = false; return; } } pic(im, ...r, x, y, mw, mh); };
  if (o.spr) { spr(o.spr, W * .6, H * .95, W * .72, H * .88); man(faces[0], W * .2, H * .46); return ok; }
  if (o.car) { spr(`w_${o.car}_s`, W * .64, H * .94, W * .62, H * .6); man(faces[0], W * .2, H * .68); return ok; }
  if (o.pet) { const a = PET_AT?.pets[o.pet]; if (a && petGet()) { const [bx, by, bw, bh] = petBox(a.row), k = Math.min(W * .3 / bw, H * .42 / bh); petDraw(g, bx, a.row * PET_AT.cell + by, bw, bh, W * .68 - bw * k / 2, H * .95 - bh * k, bw * k, bh * k); } else ok = false; man(faces[0], W * .38, H * .7); return ok; }
  if (o.fish) { const im = ldIm(fishBig(o.fish) || lbFishSrc(o.fish)); if (!im) ok = false; else if (im.naturalWidth) pic(im, 0, 0, im.naturalWidth, im.naturalHeight, W * .67, H * .8, W * .52, H * .56); man(faces[0], W * .24, H * .7); return ok; }
  if (o.baby) { man(faces[0], W * .38, H * .7); if (fmOk(fmPic('baby'))) fmBaby(g, o.baby, 2, 3, W * .68, H * .95, H * .46); else ok = false; return ok; }
  if (o.who) { man(faces[0], W * .36, H * .66); man(o.who, W * .62, H * .66); return ok; }
  if (faces[0]) man(faces[0], W * .5, H * .7);
  if (o.em) { const i = pxAt(o.em); if (i !== undefined) { g.imageSmoothingEnabled = false; pxDraw(g, i, W * .82, H * .28, H * .26); } else ok = false; }
  return ok;
}
function ldDraw(c) {
  if (!c.isConnected) return; const R = Math.min(3, Math.max(1, devicePixelRatio || 1)), w = c.clientWidth, h = c.clientHeight, d = c.dataset.ld, nx = d[0] === '?', e = nx ? LD_NEXT.find(n => n[2].k === d.slice(1))?.[2] : ldAt(d); if (!e) return;
  const n = c._n = (c._n || 0) + 1; if (!w || !h) return void (n < 100 && setTimeout(() => ldDraw(c), 90)); const W = Math.round(w * R), H = Math.round(h * R), t = lbCv(W, H), q = t.getContext('2d'); let ok = true;
  if (nx) { const b = ldWhat(e).bg, im = ldIm(typeof b === 'string' ? b : ldSc(b)); if (!im) ok = false; else if (im.naturalWidth !== 0) { const bw = im.naturalWidth, bh = im.naturalHeight, k = Math.max(W / bw, H / bh); q.filter = 'sepia(.9)'; q.globalAlpha = .38; q.drawImage(im, (W - bw * k) / 2, (H - bh * k) / 2, bw * k, bh * k); } }
  else try { ok = ldPaint(q, e, W, H, !!c.dataset.big); } catch (x) { return console.error('ldPaint', d, x); }
  if (ok || n === 1 || n >= 100) { c.width = W; c.height = H; c.getContext('2d').drawImage(t, 0, 0); } t.width = 0;
  if (!ok && n < 100) setTimeout(() => ldDraw(c), 120);
}
const ldBind = root => root.querySelectorAll('canvas[data-ld]').forEach(ldDraw);
// ---------- the picture to share (sharecard.js draws the rest of the card)
const ldShareText = o => { const w = ldOf(o.e); return { title: w.t, sub: o.e.t ? ldDay(o.e) : 'บันทึกชีวิตของฉัน', bg: ['#6b3f1d', '#d9a15a'] }; };
async function ldShareDraw(g, o) {
  const t = lbCv(1240, 900), q = t.getContext('2d'); for (let i = 0; i < 25 && !ldPaint(q, o.e, 1240, 900, 1); i++) await new Promise(r => setTimeout(r, 120));
  g.save(); g.translate(540, 560); g.rotate(-.025); g.shadowColor = 'rgba(40,18,4,.5)'; g.shadowBlur = 26; g.shadowOffsetY = 12; g.fillStyle = '#fffdf7'; g.fillRect(-335, -250, 670, 500); g.shadowColor = 'transparent'; g.imageSmoothingQuality = 'high'; g.drawImage(t, -315, -230, 630, 457); g.restore(); t.width = 0;
}
Object.assign(FN, {
  ldShare(m) { const e = ldAt(m.k); if (!e) return; if (!window.__ref) send({ t: 'refcode' }); shareCur = { k: 'diary', e }; shareOpen(); },
  ldHide(m) { panel.see = 0; send({ t: 'diary', op: 'hide', k: m.k }); toast('ซ่อนรูปแล้ว เอากลับมาได้ที่ท้ายหน้าเรื่องของฉัน', '📖'); },
  ldGo(m) {
    const st = { pet: 'door_pet1', car: 'dealer' }[m.k]; if (m.k.startsWith('home')) { if (inMyHome()) return openPanel({ kind: 'myhome' }); closePanel(); return tbWalk('home'); }   // (a bigger house is built from the window that opens at home)
    closePanel(); if (st) return goTo('s:' + st); if (m.k === 'wed') return FN.openFolks(); tbWalk(m.k.startsWith('fish') ? 'fish' : m.k);
  },
});
