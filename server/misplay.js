'use strict';
// 🎭 what the walking and talking of every job's mission is made of (user-set 25 Dec): people have a mood you read before they answer, a lost thing is found warm-and-cold between two false ones,
// whoever you walk along has something happen on the way, what you carry is fragile, hot or secret. Plain rules: index.js passes in who stands where; `ok(x, y)` = may one stand there. Page: public/misplay.js
const CAP = [-.1, .24];   // all of it together moves a mission's pay by no more than this
const add = (m, n) => { const was = m.play || 0; m.play = Math.max(CAP[0], Math.min(CAP[1], was + n)); m.bonus = (m.bonus || 0) + m.play - was; return m.play - was; };
const pick = (r, L) => L[Math.floor(r() * L.length)];

// ---- 💬 the mood of a talk: what is seen of a person tells what helps; two rounds, then the question itself
const ACT = ['ปลอบใจ', 'พูดจริงจัง', 'ล้อเล่น', 'ฟังเงียบๆ'];   // the order of the four buttons
const EMO = {
  sad: { by: [28, -24, -12, 14], cue: ['ก้มหน้า เสียงสั่นนิดๆ', 'ขยี้ตาแดงๆ แล้วถอนหายใจ', 'พูดเบาจนแทบไม่ได้ยิน'] },
  mad: { by: [10, -22, -18, 28], cue: ['กอดอก หน้าแดงขึ้นเรื่อยๆ', 'พูดรัวจนแทรกไม่ทัน', 'กระทืบเท้า เสียงดังขึ้นทุกคำ'] },
  shy: { by: [28, -25, 10, 12], cue: ['มือสั่น มองซ้ายมองขวา', 'ถอยไปก้าวหนึ่ง ไม่กล้าเข้าใกล้', 'กำชายเสื้อแน่น เหงื่อซึม'] },
  fun: { by: [4, -20, 28, 12], cue: ['ยิ้มมุมปาก ตาเป็นประกาย', 'ฮัมเพลงเบาๆ โยกตัวไปมา', 'กลั้นหัวเราะจนไหล่สั่น'] },
  sly: { by: [-8, 28, -16, 12], cue: ['หลบตา ยิ้มแห้งๆ', 'เปลี่ยนเรื่องคุยไปเรื่อย', 'พูดวกไปวนมา เกาหัวแก้เก้อ'] },
};
const SAY = { up: ['สีหน้าดีขึ้นทันที', 'พยักหน้า ขยับเข้ามาใกล้', 'ยอมเปิดใจขึ้นเยอะ'], mid: ['ฟังอยู่ แต่ยังกั๊กๆ', 'พยักหน้าเบาๆ'], down: ['หน้าบึ้งกว่าเดิม', 'ขมวดคิ้ว ถอยห่างออกไป', 'เงียบไป ไม่ค่อยพอใจ'] };
const SECRET = ['กระซิบทางลัดให้ด้วย', 'แอบบอกเรื่องที่ไม่เคยบอกใคร', 'ฝากของขวัญเล็กๆ ไว้ให้', 'บอกว่าคราวหน้าขอเป็นคุณอีกนะ'];
const first = (q, kid, r) => /ฮือ|หายไป|ขอโทษ|ตกงาน|ไปไหนแล้ว|ร้องไห้/.test(q) ? 'sad' : /[!]|แย่ง|พัง/.test(q) ? 'mad' : pick(r, kid ? ['sad', 'shy', 'fun'] : ['sad', 'mad', 'shy', 'fun', 'sly']);
function talk(c, n, r = Math.random) { const e = first(c.q || '', c.who?.kid, r); c.md = { v: 45, e, cue: pick(r, EMO[e].cue), n, say: '' }; return c; }   // n = rounds before the question
// button i was pressed → '' (go on) · 'leave' (walks off in a huff)
function feel(c, i, r = Math.random) {
  const md = c.md, d = EMO[md?.e]?.by[i]; if (d === undefined || md.n < 1) return null;
  md.v = Math.max(0, Math.min(100, md.v + d)); md.say = pick(r, SAY[d >= 20 ? 'up' : d > 0 ? 'mid' : 'down']); md.d = d;
  if (md.v <= 10) { md.v = 40; md.say = ''; return 'leave'; }
  md.n--; const e = pick(r, Object.keys(EMO).filter(k => k !== md.e && !(c.who?.kid && k === 'sly'))); md.e = e; md.cue = pick(r, EMO[e].cue); return '';
}
const talkEnd = (m, c, r = Math.random) => { const v = c.md?.v ?? 0; return v >= 88 ? { up: add(m, .08), say: pick(r, SECRET) } : v >= 60 ? { up: add(m, .04), say: '' } : null; };

// ---- 🗺️ the way on foot between two tiles (4 directions): [[x, y]…] of tile middles, [] = none within `max`
function path(x0, y0, x1, y1, ok, max = 160) {
  const s = [Math.floor(x0), Math.floor(y0)], e = [Math.floor(x1), Math.floor(y1)], K = (x, y) => y * 4096 + x, from = new Map([[K(...s), null]]), q = [[...s, 0]]; let end = null;
  for (let i = 0; i < q.length; i++) {
    const [x, y, d] = q[i]; if (Math.abs(x - e[0]) + Math.abs(y - e[1]) <= 1) { end = [x, y]; break; } if (d >= max) continue;
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, k = K(X, Y); if (from.has(k) || !ok(X + .5, Y + .5)) continue; from.set(k, [x, y]); q.push([X, Y, d + 1]); }
  }
  const L = []; for (let p = end; p; p = from.get(K(...p))) L.push([p[0] + .5, p[1] + .5]); return L.reverse();
}
const clear = (x0, y0, x1, y1, ok) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .3); for (let i = 1; i <= n; i++) if (!ok(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false; return true; };

// ---- 🔍 warm and cold: footprints that lead near it, two false finds; near = open tiles round it ([x, y]…)
const FALSE = { it: ['แค่ฝาขวดเก่าๆ', 'ถุงขนมเปล่า...', 'ใบไม้แห้งหนึ่งใบ', 'ก้อนหินหน้าตาตลก'], who: ['ไม่ใช่! แค่แมวหลับอยู่', 'เงาต้นไม้นี่เอง', 'เสียงวิทยุใครก็ไม่รู้'] };
function hide(c, a, near, ok, r = Math.random) {
  c.fk = []; for (let i = 0; i < 60 && c.fk.length < 2 && near.length; i++) { const t = pick(r, near), x = t[0] + .5, y = t[1] + .5; if (Math.hypot(x - c.x, y - c.y) >= 4 && Math.hypot(x - a.x, y - a.y) > 2 && c.fk.every(f => Math.hypot(x - f[0], y - f[1]) >= 4)) c.fk.push([x, y, 0]); }
  c.ft = path(a.x, a.y, c.x, c.y, ok).slice(-15, -4); return c;   // the last steps are missing: from there on it is warm and cold
}
function seek(c, a, r = Math.random) { const f = c.fk?.find(f => !f[2] && Math.hypot(a.x - f[0], a.y - f[1]) < 1); if (!f) return ''; f[2] = 1; return pick(r, FALSE[/🧒|👵|👴|🙋|🐈|👻|🫣/u.test(c.icon || '') ? 'who' : 'it']); }

// ---- 👫 something happens on the way: fetch (they run off, take their hand), still (stand by them), taps (hold them up)
const EV = {
  balloon: { m: 'fetch', icon: '🎈', say: 'โอ๊ะ ลูกโป่ง!', btn: 'จูงมือกลับมา', ok: 'จับมือไว้แน่นแล้ว' },
  flee: { m: 'fetch', icon: '💨', say: 'เผ่นล่ะ!', btn: 'คว้าตัวไว้', ok: 'จับได้แล้ว ไปต่อ!', v: 3.3 },
  rest: { m: 'still', icon: '🪑', say: 'ขอพักขาแป๊บนะ', btn: 'ยืนอยู่ข้างๆ', ok: 'หายเหนื่อยแล้ว ขอบใจจ้ะ' },
  photo: { m: 'still', icon: '📷', say: 'ตรงนี้สวยจัง ขอถ่ายรูป', btn: 'ยืนรอนิ่งๆ', ok: 'ได้รูปสวยเลย!' },
  sway: { m: 'taps', icon: '💫', say: 'โลกมันหมุน...', btn: 'แตะรัวๆ พยุงไว้', ok: 'ยืนตรงแล้ว ไปต่อ' },
  dizzy: { m: 'taps', icon: '💧', say: 'หน้ามืด จะล้มแล้ว', btn: 'แตะรัวๆ พยุงไว้', ok: 'ค่อยยังชั่ว ไปต่อไหว' },
};
const kindOf = (c, r) => { const s = `${c.who?.name} ${c.label}`; return /ผู้ต้องสงสัย|โดดเรียน/.test(s) ? 'flee' : /เมา|พี่หนุ่ม/.test(s) ? 'sway' : /โรงพยาบาล|ห้องคลอด/.test(s) ? 'dizzy' : c.who?.kid ? 'balloon' : c.who?.old ? 'rest' : pick(r, ['photo', 'rest']); };
const NEED = { still: 2.4, taps: 6 }, GOOD = 9000, GIVE = 24000, BY = 2.4;
// spot(x, y) = an open place in clear view 3–6 tiles off, or null. → '' nothing · 'busy' · 'start' · 'good' · 'late'
function walk(c, a, dt, t, spot, r = Math.random) {
  const left = Math.hypot(c.fx - c.to.x, c.fy - c.to.y);
  if (c.n0 === undefined) { c.n0 = left; c.at = left < 12 ? [] : left < 26 ? [.55] : [.74, .4]; }
  if (!c.ev) {
    if (!c.at.length || left / c.n0 > c.at[0] || Math.hypot(a.x - c.fx, a.y - c.fy) > 4) return '';
    c.at.shift(); let k = kindOf(c, r); const to = EV[k].m === 'fetch' ? spot(c.fx, c.fy) : null; if (EV[k].m === 'fetch' && !to) k = 'rest';
    c.ev = { k, m: EV[k].m, t0: t, p: 0, ...(to ? { x: to[0], y: to[1] } : {}) }; return 'start';
  }
  const e = c.ev, d = Math.hypot(a.x - c.fx, a.y - c.fy); let ok = false;
  if (e.m === 'fetch') { const dx = e.x - c.fx, dy = e.y - c.fy, l = Math.hypot(dx, dy), st = Math.min(l, (EV[e.k].v || 2.8) * dt); if (l > .05) { c.fx += dx / l * st; c.fy += dy / l * st; } ok = e.k === 'flee' && l < .1 && d < 1.2; }
  else if (e.m === 'still') { const mv = e.ax === undefined || Math.hypot(a.x - e.ax, a.y - e.ay) > .05; e.ax = a.x; e.ay = a.y; if (d < BY && !mv) e.p += dt / NEED.still; ok = e.p >= 1; }
  else { e.p = Math.max(0, e.p - dt * .12); ok = e.p >= 1; }
  if (e.done) ok = true;
  if (!ok && t - e.t0 < GIVE) return 'busy';
  c.last = e.k; c.ev = null; return ok && t - e.t0 < GOOD ? 'good' : 'late';
}
function care(c, a) { const e = c?.ev; if (!e || Math.hypot(a.x - c.fx, a.y - c.fy) > BY) return false; if (e.m === 'fetch') e.done = 1; else if (e.m === 'taps') { e.p = Math.min(1, e.p + 1 / NEED.taps); if (e.p > .999) e.done = 1; } else return false; return true; }

// ---- 📦 what is carried: frag (it shakes while you walk: stop before the bar is full), hot (it cools), sly (stay out of the watchers' sight)
const CARGO = { frag: ['🥚', 'ของแตกง่าย หยุดพักเมื่อสั่น'], hot: ['🔥', 'ของร้อน รีบไปก่อนเย็น'], sly: ['🤫', 'ของลับ อย่าให้ใครเห็น'] };
const cargoOf = (car, label, title) => { const s = `${label} ${title}`; return /เค้ก|ไข่|นมสด|แตก|เฟอร์นิเจอร์|พวงหรีด|ดอกไม้|ของขวัญ|เบียร์|รูปให้/.test(s) ? 'frag' : /ซุป|อาหาร|ข้าว|ปิ่นโต|ออเดอร์|ออเด|ยาให้|ส่งยา|หมอ/.test(s) ? 'hot' : /หมายเรียก|จดหมาย|เซ็นรับ|ความจริง|พัสดุที่ไม่ได้สั่ง|กระเป๋า|เอกสาร|ค่าดูแล|แหวน/.test(s) ? 'sly' : ''; };
const SHAKE = { tile: 9, ride: 1.7, calm: 55 }, EYE = { r: 4, half: .42, sw: 1.15, ms: 1500, cool: 3500, hold: .5 };
const eyeAng = (e, t) => e.b + Math.sin(t / EYE.ms + e.h) * EYE.sw;
function load(c, a, kind, ok, r = Math.random) {
  const L = path(a.x, a.y, c.x, c.y, ok), n = L.length; if (n < 14) { c.cg = null; return c; }
  c.cg = { k: kind, v: 100, w: 0 };
  if (kind === 'hot') c.cg.dv = 100 / (n / 3 * 2.4);   // seconds to stone cold: well over twice the straight walk
  if (kind === 'sly') {
    c.cg.eyes = []; for (const u of n < 30 ? [.55] : n < 55 ? [.4, .72] : [.3, .55, .8]) {
      const [x, y] = L[Math.floor(n * u)], side = [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]].filter(([p, q]) => ok(x + p, y + q) && clear(x + p, y + q, x, y, ok));
      if (side.length) { const [p, q] = pick(r, side); c.cg.eyes.push({ x: x + p, y: y + q, b: +Math.atan2(-q, -p).toFixed(2), h: +(r() * 6).toFixed(2), r: EYE.r, a: EYE.half, s: EYE.sw }); }
    }
    if (!c.cg.eyes.length) c.cg = null;
  }
  return c;
}
// → '' · 'bump' · 'seen'
function carry(c, a, dt, t, ok) {
  const g = c.cg; if (!g) return ''; const mv = g.x === undefined ? 0 : Math.min(1, Math.hypot(a.x - g.x, a.y - g.y)); g.x = a.x; g.y = a.y;
  if (g.k === 'hot') { g.v = Math.max(0, g.v - g.dv * dt); return ''; }
  if (g.k === 'frag') { if (mv > .01) g.w += mv * SHAKE.tile * (a.veh ? SHAKE.ride : 1); else g.w = Math.max(0, g.w - SHAKE.calm * dt); if (g.w < 100) return ''; g.w = 0; g.v = Math.max(0, g.v - 26); return 'bump'; }
  let see = 0; if (t > (g.cool || 0)) for (const e of g.eyes) { const dx = a.x - e.x, dy = a.y - e.y, d = Math.hypot(dx, dy); if (d < EYE.r && Math.cos(Math.atan2(dy, dx) - eyeAng(e, t)) > Math.cos(EYE.half) && clear(e.x, e.y, a.x, a.y, ok)) see = 1; }
  g.w = see ? g.w + dt : 0; if (g.w < EYE.hold) return ''; g.w = 0; g.cool = t + EYE.cool; g.v = Math.max(0, g.v - 35); return 'seen';
}
const handOver = (m, c) => { const v = c.cg?.v; return v === undefined ? null : v >= (c.cg.k === 'hot' ? 45 : 70) ? { up: add(m, .06), s: 2 } : v >= 30 ? { up: 0, s: 1 } : { up: add(m, -.04), s: 0 }; };
// 👔 the people you hired at the office show what they are worth later: told at the start of a mission, at least 6 minutes after
const HIRED = [[.9, .1, 'คนที่คุณรับเข้ามาทำยอดทะลุเป้า! งานนี้ได้เพิ่ม 10%'], [.6, .05, 'คนที่คุณรับเข้ามาเริ่มเก่งแล้ว งานนี้ได้เพิ่ม 5%'], [0, 0, 'คนที่คุณรับเข้ามาหลับคาโต๊ะอีกแล้ว... คราวหน้าอ่านใบสมัครดีๆ นะ']];
const hired = (h, t, m) => { if (!h || t - h.t < 360000) return ''; const [, n, text] = HIRED.find(q => (h.s || 0) >= q[0]); if (n) add(m, n); return text; };
module.exports = { hired, CAP, add, ACT, EMO, talk, feel, talkEnd, path, clear, hide, seek, EV, walk, care, CARGO, cargoOf, load, carry, handOver, eyeAng, EYE, SHAKE, GOOD, GIVE, BY };
