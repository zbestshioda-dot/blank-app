'use strict';
/* 🎮 six games where you think about people (the stage = careergames.js; which step gets which = CG in server/misfun.js): police (catch the lie), tough guy (collect a debt without a scene), cashier (yesterday's camera), office (who fits which chair), beggar (tell a story the crowd likes), detective (red thread on the case board). (part of game.js) */
const cgWords = s => window.Intl?.Segmenter ? [...new Intl.Segmenter('th', { granularity: 'word' }).segment(s)].map(q => q.segment) : s.split(/(?= )/), cgWr = {};
// text on several lines, w wide, its middle at Y
// words in a box: lines of at most w; with a height h the letters get smaller until all lines are inside (down to 9)
const cgText = (x, s, X, Y, w, z, col = '#3b2410', edge = null, h = 0) => {
  s = tr(s); const k = s + w + z + '|' + h; let L = cgWr[k];
  if (!L) for (let f = z; ; f -= .5) {
    x.font = `700 ${f}px ${WG_F}`; L = ['']; for (const q of cgWords(s)) { if (L[L.length - 1] && x.measureText(L[L.length - 1] + q).width > w) L.push(''); L[L.length - 1] += q; }
    L = L.map(q => q.trim()).filter(Boolean); L.z = f; if (f <= 9 || L.every(q => x.measureText(q).width <= w) && (!h || L.length * f * 1.25 <= h)) { cgWr[k] = L; break; }
  }
  L.forEach((q, i) => wgTxt(x, q, X, Y + (i - (L.length - 1) / 2) * L.z * 1.3, L.z, col, edge)); return L;
};
const cgIn = (X, Y, a, b, w, h) => X > a && X < a + w && Y > b && Y < b + h;
const cgGuy = (id, g, hair, shirt, pants = 'gray') => ({ id, of: '', g, lk: { hair, shirt, pants } });
const cgCard = (x, a, b, w, h, on, col = '#fff6df') => { wgBox(x, a + 1, b + 3, w, h, 9, '#0004'); wgBox(x, a, b, w, h, 9, col, on ? '#ffb020' : '#5a3a1a', on ? 4 : 2.5); };

// ---- police
const CG_LIE = [
  [['กล้อง: ยืนหน้าร้านทองตอน 4 ทุ่ม', 'รองเท้ามีโคลนจากสวน', 'ใบเสร็จซื้อถุงมือเมื่อวาน'], [['เมื่อคืนผมหลับอยู่บ้านตั้งแต่สองทุ่ม', 0], ['ผมไม่ได้เข้าใกล้สวนเลย มันเลอะ', 1], ['ถุงมือเหรอ ผมไม่เคยมีสักคู่', 2], ['ตอนเช้าผมกินก๋วยเตี๋ยวทุกวัน', -1]]],
  [['ยาม: เห็นขี่จักรยานสีแดง', 'ฝนตกหนักตั้งแต่ 6 โมงเย็น', 'ลายเซ็นคนถนัดซ้าย'], [['ผมขี่จักรยานไม่เป็นหรอกครับ', 0], ['หนึ่งทุ่มผมนั่งดูดาว ฟ้าใสมาก', 1], ['ผมเขียนมือขวามาตั้งแต่เด็ก', 2], ['ผมอยู่เมืองนี้มาสองปีแล้ว', -1]]],
  [['ตั๋วหนังรอบสองทุ่ม', 'ร้านกาแฟปิดทุกวันจันทร์', 'ขนแมวติดในกระเป๋า'], [['สองทุ่มผมวิ่งออกกำลังอยู่', 0], ['วันจันทร์ผมนั่งร้านกาแฟทั้งบ่าย', 1], ['ผมแพ้แมว ไม่เคยเข้าใกล้เลย', 2], ['ผมชอบใส่เสื้อตัวนี้ที่สุด', -1]]],
];
CGM.lie = (g, S) => {   // 💬 which card breaks the story? or is it true
  const Q = CG_LIE[cgI(CG_LIE.length)], L = cgMix(Q[1].slice()), who = cgGuy('lie' + cgI(9), 'm', 'black', 'red', 'black'); let k = 0, n = 0, miss = 0, hot = 0, wait = 0, pick = -1; const at = i => i < 0 ? [138, 158, 124, 34] : [10 + i * 129, 96, 122, 56];
  return { sh: ['thug'], say: 'แตะหลักฐานที่ขัดกับคำพูด', secs: 45, sayY: 26, score: () => (n - miss * .25) / 4, bot: () => { if (wait || k > 3) return null; const [a, b, w, h] = at(L[k][1]); return ['tap', a + w / 2, b + h / 2]; },
    down: (X, Y, T) => { if (wait || k > 3) return; const i = [0, 1, 2, -1].find(j => cgIn(X, Y, ...at(j))); if (i === undefined) return; pick = i; if (i === L[k][1]) { n++; S.ok(i < 0 ? 'เรื่องนี้พูดจริง' : 'จับโกหกได้!', 200, 84, i < 0 ? 'ding' : 'stamp'); hot = i < 0 ? 0 : T + 1100; wait = T + 1100; } else { miss++; S.bad(L[k][1] < 0 ? 'เรื่องนี้เขาพูดจริง' : 'ยังไม่ขัดกัน', 200, 84); } },
    draw(x, T) {
      if (wait && T > wait) { wait = 0; pick = -1; if (++k > 3) S.fin((n - miss * .25) / 4, miss ? 'ปิดปากคำแล้ว' : 'ไม่มีอะไรรอดสายตา!'); }
      const sh = T < hot ? Math.sin(T / 25) * 3 : 0; cgMan(x, who, 52 + sh, 94, 62); if (T < hot) stFit(x, 'sweat', 78, 52, 18, 18); wgBox(x, 96, 30, 292, 54, 12, '#fffdf4', '#3b2410', 2.5); x.fillStyle = '#fffdf4'; x.beginPath(); x.moveTo(98, 50); x.lineTo(84, 60); x.lineTo(98, 64); x.fill(); if (k < 4) cgText(x, L[k][0], 242, 57, 272, 15, undefined, null, 46);
      [0, 1, 2].forEach(i => { const [a, b, w, h] = at(i); cgCard(x, a, b, w, h, pick === i); cgText(x, Q[0][i], a + w / 2, b + h / 2, w - 8, 13, undefined, null, h - 6); }); const [a, b, w, h] = at(-1); cgCard(x, a, b, w, h, pick < 0 && wait, '#cfe6b4'); cgText(x, 'เขาพูดจริง', a + w / 2, b + h / 2, w - 8, 14, undefined, null, h - 6); for (let i = 0; i < 4; i++) cgDot(x, 170 + i * 20, 206, 5, i < k ? '#7fd04a' : '#fff6df', '#3a2412', 2);
    } };
};
// ---- tough guy
const CG_OWE = ['ขอผัดอีกวันนะพี่...', 'ลูกผมป่วยอยู่พี่', 'เดือนหน้าแน่นอน!', 'ผมก็อยากจ่ายนะ...'];
CGM.dare = (g, S) => {   // 💸 keep the needle in the green: too hard and they call the police, too soft and they laugh
  const who = cgGuy('owe' + cgI(9), 'm', 'brown', 'white'), MAX = 420; let v = .25, z = .5, zt = .5, money = 0, call = 0, cop = 0, copAt = 6 + Math.random() * 4, ev = 2.5, line = 0, last = 0, tick = 0, pr = -1; const B = [['ใจดี', -.17, '#cfe6b4'], ['จ้องเงียบๆ', .09, '#ffe9bd'], ['ขู่เสียงดัง', .22, '#ffc9b4']], at = i => [10 + i * 129, 166, 122, 44], half = .13;
  return { say: 'แตะปุ่มคุมเข็มให้อยู่ในแถบเขียว', secs: 24, sayY: 60, score: () => money / MAX, down: (X, Y, T) => { const i = [0, 1, 2].find(j => cgIn(X, Y, ...at(j))); if (i === undefined || S.over) return; pr = i; last = T; v = clamp(v + B[i][1], 0, 1); FX.play(i === 2 ? 'notice' : 'click'); },
    bot: () => performance.now() - last < 220 || Math.abs(v - z) < .06 ? null : ['tap', at(v > z ? 0 : z - v > .15 ? 2 : 1)[0] + 60, 188],
    draw(x, T, dt, t) {
      if (t > 0 && !S.over) {
        v = clamp(v - dt * .085, 0, 1); z += (zt - z) * dt * 1.6; if (t > ev) { ev = t + 3.2; line = cgI(4); if (!cop) zt = .35 + Math.random() * .4; }
        if (t > copAt && !cop) { cop = t + 5; zt = .2; S.pop('ตำรวจเดินผ่าน! ทำใจดีไว้', 200, 60, '#9fd0ff'); FX.play('notice'); } if (cop && t > cop && zt < .25) zt = .55;
        if (Math.abs(v - z) < half) { money = Math.min(MAX, money + dt * 24); if ((tick += dt) > .45) { tick = 0; FX.play('coin'); S.pop('+', 300 + cgR(-16, 16), 118, '#ffd23f'); } if (money >= MAX) S.fin(1, 'จ่ายครบ ไม่มีใครเจ็บ!'); } if (v > .95) { call += dt; if (call > .9) { call = 0; v = .3; money = Math.max(0, money - 70); S.bad('เขาจะโทรแจ้งตำรวจ!', 200, 80); } } else call = 0;
      }
      cgMan(x, pplMe(), 60, 150, 70, 'side'); cgMan(x, who, 330 + (v > z + half ? Math.sin(T / 22) * 2.5 : 0), 150, 70, 'side', true); if (cop && t < cop) cgMan(x, cgGuy('cop', 'm', 'black', 'blue', 'blue'), 200 + (cop - t - 2.5) * 80, 112, 46, 'side', true, Math.floor(T / 140) % 4);
      if (t > 0) { wgBox(x, 168, 88, 128, 28, 10, '#fffdf4', '#3b2410', 2); cgText(x, v < z - half ? 'ฮ่าๆ ไม่จ่ายหรอก' : v > z + half ? 'อย่าทำผมนะ!' : CG_OWE[line], 232, 102, 124, 12); }
      wgBox(x, 60, 28, 280, 18, 9, '#3a2412', '#241b14', 3); wgBox(x, 62 + (z - half) * 276, 30, half * 2 * 276, 14, 6, '#7fc04a'); const X = 62 + v * 276; x.fillStyle = '#fff6df'; x.strokeStyle = '#241b14'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(X, 34); x.lineTo(X - 8, 53); x.lineTo(X + 8, 53); x.closePath(); x.fill(); x.stroke();
      B.forEach(([s, , col], i) => { const [a, b, w, h] = at(i); cgCard(x, a, b, w, h, pr === i && T - last < 160, col); cgText(x, s, a + w / 2, b + h / 2, w - 8, 15, undefined, null, 36); }); wgTxt(x, `${Math.round(money)} / ${MAX} LC`, 200, 74, 15, '#ffd23f');
    } };
};
// ---- cashier: everyone's evening in 20 seconds of film: in at `t`, at the shelf, some take a loaf, some pay, out
function cgFilm(r = Math.random) {
  const kind = [[1, 0], [1, 1], [0, 0], [0, 1]].sort(() => r() - .5), t0 = [0, 1, 2, 3].map(i => .6 + i * 3.1 + r() * 1.2);   // [takes, pays]: only one takes and doesn't pay
  return kind.map(([take, pay], i) => ({ take, pay, t: t0[i], bad: take && !pay ? 1 : 0 }));
}
const cgFilmAt = (p, T) => { const u = T - p.t, W = [[0, 372], [1.6, 118], [3, 118], [4.2, 238], [5.2, 238], [6.8, 385]], P = p.pay ? W : [[0, 372], [1.6, 118], [3, 118], [5.2, 385]]; if (u < 0 || u > P[P.length - 1][0]) return null; for (let i = 1; i < P.length; i++) if (u <= P[i][0]) { const [a, X] = P[i - 1], [b, Y] = P[i], k = (u - a) / (b - a); return { X: X + (Y - X) * k, l: Y < X, mv: X !== Y, hold: p.take && u > 2.4 && !(p.pay && u > 5.2), pay: p.pay && u > 4.2 && u < 5.2 }; } };
CGM.cctv = (g, S) => {   // 📹 drag the film back and forth, find who took a loaf and never paid
  const LOOK = [['m', 'black', 'red'], ['f', 'brown', 'blue'], ['m', 'ginger', 'green'], ['f', 'blonde', 'white']], LEN = 18; let F, W, q = 0, rd = 0, miss = 0, play = 1, wait = 0; const deal = () => { F = cgFilm(); W = cgMix(LOOK.slice()).map((l, i) => cgGuy('cc' + i, ...l)); q = 0; play = 1; }; deal();
  const face = i => [14 + i * 95, 164, 88, 50], bad = () => F.findIndex(p => p.bad);
  return { sh: ['sthings', 'cashier'], say: 'ลากแถบย้อนดู ใครหยิบแล้วไม่จ่าย?', secs: 50, sayY: 90, score: () => rd / 2 - miss * .15, bot: () => wait ? null : ['tap', face(bad())[0] + 44, 190],
    down: (X, Y, T) => { if (wait) return; if (Y > 134 && Y < 162) { play = 0; q = clamp((X - 24) / 352, 0, 1) * LEN; return; } const i = [0, 1, 2, 3].find(j => cgIn(X, Y, ...face(j))); if (i === undefined) return; if (i === bad()) { rd++; S.ok('คนนี้แหละ!', face(i)[0] + 44, 150, 'stamp'); wait = T + 900; } else { miss++; S.bad(F[i].take ? 'คนนี้จ่ายแล้ว' : 'คนนี้ไม่ได้หยิบ', face(i)[0] + 44, 150); } },
    move: (X, Y) => { if (Y > 120 && Y < 166 && !wait) { play = 0; q = clamp((X - 24) / 352, 0, 1) * LEN; } }, up: () => { play = 1; },
    draw(x, T, dt, t) {
      if (wait && T > wait) { wait = 0; if (rd > 1) S.fin(1 - miss * .15, 'กล้องไม่เคยโกหก!'); else deal(); } if (play && t > 0 && !wait) q = (q + dt * 1.6) % LEN;
      const left = 5 - F.filter(p => p.take && q - p.t > 2.4).length; wgBox(x, 78, 74, 78, 52, 6, '#8a5a34', '#3b2410', 3); for (let i = 0; i < left; i++) stFit(x, 'xbread', 92 + i % 3 * 25, i < 3 ? 100 : 122, 24, 22); wgBox(x, 212, 96, 56, 30, 5, '#a8703c', '#3b2410', 3); stFit(x, 'scanner', 240, 98, 26, 24);
      F.forEach((p, i) => { const a = cgFilmAt(p, q); if (!a) return; cgMan(x, W[i], a.X, 132, 62, 'side', a.l, a.mv ? Math.floor(q * 6) % 4 : 0); if (a.hold) stFit(x, 'xbread', a.X + (a.l ? -13 : 13), 116, 20, 18); if (a.pay) wgTxt(x, tr('จ่ายแล้ว'), a.X, 62, 12, '#b8f09a'); });
      x.fillStyle = 'rgba(60,110,90,.16)'; x.fillRect(0, 0, 400, 134); x.fillStyle = 'rgba(0,0,0,.10)'; for (let i = 0; i < 134; i += 4) x.fillRect(0, i, 400, 1.4); if (Math.floor(T / 500) % 2) cgDot(x, 22, 36, 5, '#e0402f'); wgTxt(x, `REC 21:${String(Math.floor(q * 3) + 4).padStart(2, '0')}`, 66, 37, 12, '#fff');
      wgBox(x, 14, 141, 372, 16, 8, '#2a1a10', '#fff6df', 2); wgBox(x, 16, 143, Math.max(8, q / LEN * 368), 12, 6, '#8cc25a'); cgDot(x, 24 + q / LEN * 352, 149, 11, '#ffe28a', '#3b2410', 3); [0, 1, 2, 3].forEach(i => { const [a, b, w, h] = face(i); cgCard(x, a, b, w, h, 0); x.save(); x.beginPath(); x.roundRect(a, b, w, h, 8); x.clip(); cgMan(x, W[i], a + w / 2, b + 84, 92); x.restore(); });
    } };
};
// ---- office: [what they wrote, what the talk showed], the chair
const CG_JOB = ['ช่างคอม', 'ต้อนรับ', 'บัญชี', 'ไม่รับ'], CG_CV = [
  [['ชอบคุยกับคน จำชื่อเก่ง', 1], ['แกะพัดลมซ่อมเองตั้งแต่ 9 ขวบ', 0], ['จดรายจ่ายทุกบาทมา 5 ปี', 2], ['มาสาย 2 ชั่วโมง แถมหลับตอนคุย', 3], ['เคยเป็นพิธีกรงานโรงเรียน', 1], ['ต่อสายไฟให้ทั้งหอพัก', 0], ['คิดเลขไวกว่าเครื่อง', 2], ['บอกว่าลาออกมาแล้ว 9 ที่ในปีเดียว', 3], ['ยิ้มเก่ง พูดได้สามภาษา', 1], ['เขียนโปรแกรมเปิดไฟในห้องเอง', 0], ['เจอเลขผิดในใบสมัครของเราด้วย', 2], ['แอบหยิบปากกาบริษัทกลับ 6 ด้าม', 3]]];
CGM.hire = (g, S) => {   // 👔 read them, give them the right chair (some should not come at all)
  const L = [0, 1, 2, 3].map(j => cgMix(CG_CV[0].filter(q => q[1] === j))), Q = cgMix([...L.map(q => q[0]), L[cgI(3)][1], L[cgI(3)][2]]), W = Q.map((_, i) => cgGuy('cv' + i, i % 2 ? 'f' : 'm', ['black', 'brown', 'ginger', 'blonde', 'black', 'brown'][i], ['white', 'blue', 'green', 'red'][i % 4])); let k = 0, n = 0, out = 0, dir = 0; const at = i => [8 + i * 97, 164, 92, 46];
  return { say: 'อ่านแล้วเลือกตำแหน่งให้ตรงคน', secs: 32, sayY: 60, score: () => n / 6, bot: () => out || k > 5 ? null : ['tap', at(Q[k][1])[0] + 46, 187],
    down: (X, Y, T) => { if (out || k > 5) return; const i = [0, 1, 2, 3].find(j => cgIn(X, Y, ...at(j))); if (i === undefined) return; dir = i; out = T + 520; if (i === Q[k][1]) { n++; S.ok(['ใช่เลย!', 'เหมาะมาก!', 'ตรงคน!', 'รอดแล้ว!'][i], at(i)[0] + 46, 150, 'stamp'); } else S.bad('ไม่ตรงงานนะ', at(i)[0] + 46, 150); },
    draw(x, T, dt, t) {
      if (out && T > out) { out = 0; if (++k > 5) S.fin(n / 6, n > 5 ? 'ทีมในฝัน!' : 'ได้ทีมแล้ว'); } const u = out ? 1 - (out - T) / 520 : 0;
      if (k < 6) { x.save(); x.translate((at(dir)[0] + 46 - 200) * u, 130 * u); x.globalAlpha = 1 - u; cgCard(x, 62, 28, 276, 122, 0); x.save(); x.beginPath(); x.roundRect(72, 38, 74, 102, 7); x.fillStyle = '#cfe0ea'; x.fill(); x.clip(); cgMan(x, W[k], 109, 176, 138); x.restore(); wgTxt(x, tr(`ผู้สมัครคนที่ ${k + 1}`), 242, 48, 13, '#8a5a34', null); cgText(x, Q[k][0], 242, 96, 178, 16, undefined, null, 76); x.restore(); }
      CG_JOB.forEach((s, i) => { const [a, b, w, h] = at(i); cgCard(x, a, b, w, h, out && dir === i, i > 2 ? '#ffc9b4' : ['#cfe0ff', '#ffe0ec', '#dff0c4'][i]); cgText(x, s, a + w / 2, b + h / 2, w - 8, 15, undefined, null, 36); });
    } };
};
// ---- beggar: every line comes funny, scary or warm
const CG_TALE = [['แมวดำตัวหนึ่งหลงเข้ามาในเมือง', 'แล้วตกถังปลาร้าดังตู้ม!', 'ตามันแดงวาบกลางความมืด', 'มันเดินหาบ้านที่เคยรักมัน'], ['คืนนั้นมันเจอประตูเก่าบานหนึ่ง', 'เคาะแล้วประตูดันตอบว่าไม่อยู่', 'มีเสียงลากโซ่ดังจากข้างใน', 'ข้างในมีหมอนที่มันเคยนอน'], ['ข้างหลังประตูมีคุณยาย', 'ใส่วิกกลับหน้ากลับหลัง', 'แต่คุณยายไม่มีเงา...', 'คุณยายน้ำตาไหลเมื่อเห็นมัน'], ['จู่ๆ ลมก็พัดแรง', 'กางเกงในปลิวมาครอบหัวแมว', 'เทียนดับพรึ่บทั้งบ้าน', 'คุณยายกอดแมวไว้แน่น'], ['พอเช้า ทุกคนก็รู้ว่า...', 'แมวคือเจ้าของบ้านตัวจริง!', 'บ้านนั้นไม่มีใครอยู่มาสิบปี', 'ความรักรอเราอยู่เสมอ']];
CGM.tale = (g, S) => {   // 📖 look at who listens, choose how the story goes on
  const T3 = [0, 1, 2], W = [0, 1, 2, 3, 4, 5].map(i => ({ who: cgWho(i + 6), likes: i < 3 ? i : cgI(3), mood: 2, x: 36 + i * 65.6 })); let k = 0, sum = 0, max = 0, wait = 0, ord = cgMix(T3.slice()), got = -1; const at = i => [8 + i * 130, 158, 124, 54], cnt = f => W.filter(w => w.likes === f).length, best = () => Math.max(...T3.map(cnt)), sig = (x, f, X, Y) => { cgDot(x, X, Y, 11, ['#ffd23f', '#8a78c8', '#ff9ab0'][f], '#3b2410', 2); wgTxt(x, ['ฮา', 'หลอน', 'ซึ้ง'].map(tr)[f], X, Y, 9, '#fff'); };
  const mix = () => { W.forEach(w => { if (Math.random() < .55) w.likes = cgI(3); }); while (T3.filter(f => cnt(f) === best()).length > 1) W[cgI(6)].likes = cgI(3); }; mix();
  return { say: 'ดูว่าคนฟังอยากได้แบบไหน', secs: 40, sayY: 60, score: () => sum / Math.max(1, max) * Math.min(1, k / 5), bot: () => { if (wait || k > 4) return null; const i = ord.findIndex(f => cnt(f) === best()); return ['tap', at(i)[0] + 60, 185]; },
    down: (X, Y, T) => { if (wait || k > 4) return; const i = T3.find(j => cgIn(X, Y, ...at(j))); if (i === undefined) return; got = i; const f = ord[i]; sum += cnt(f); max += best(); W.forEach(w => { w.mood = clamp(w.mood + (w.likes === f ? 1 : -1), 0, 4); if (w.likes === f) { w.hop = T; S.pop('+', w.x, 86, '#ffd23f'); } }); if (cnt(f) === best()) S.ok('คนฟังติดใจ!', 200, 84, 'coin'); else S.bad('บางคนเริ่มหาว...', 200, 84); wait = T + 950; },
    draw(x, T) {
      if (wait && T > wait) { wait = 0; got = -1; ord = cgMix(ord); mix(); if (++k > 4) S.fin(sum / max, sum >= max ? 'ตบมือกันทั้งวง!' : 'จบแล้ว คนยังยิ้มอยู่'); } const N = CG_TALE[Math.min(4, k)];
      wgBox(x, 30, 26, 340, 28, 10, '#fffdf4', '#3b2410', 2.5); cgText(x, N[0], 200, 40, 330, 15); W.forEach((w, i) => { const u = w.hop ? Math.max(0, 1 - (T - w.hop) / 500) : 0, Y = 150 - Math.abs(Math.sin(u * 9)) * 10 * u; cgMan(x, w.who, w.x, Y, 50, 'front', false, w.mood < 1 ? 1 : 0); if (w.mood > 0) sig(x, w.likes, w.x, 90 + Math.sin(T / 300 + i) * 2); else wgTxt(x, 'zZ', w.x, 92, 12, '#cfe0ff'); });
      T3.forEach(i => { const [a, b, w, h] = at(i); cgCard(x, a, b, w, h, got === i); if (k < 5) { cgText(x, N[ord[i] + 1], a + w / 2, b + h / 2 + 5, w - 10, 13, undefined, null, h - 15); sig(x, ord[i], a + w / 2, b - 1); } });
    } };
};
// ---- detective: four finds, each fits one of three people; two of them point at the same one
const CG_HAIR = [['black', 'ดำ'], ['blonde', 'ทอง'], ['ginger', 'ส้ม']], CG_SHIRT = [['red', 'แดง'], ['blue', 'ฟ้า'], ['green', 'เขียว']];
function cgCase(r = Math.random) {
  const sh = L => L.map(v => [r(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]), h = sh([0, 1, 2]), s = sh([0, 1, 2]), z = sh([38, 41, 44]), left = Math.floor(r() * 3), bad = Math.floor(r() * 3), o = [0, 1, 2].filter(i => i !== bad);
  const P = [0, 1, 2].map(i => ({ h: h[i], s: s[i], z: z[i], l: i === left ? 1 : 0 })), C = [['h', 'เส้นผมสี'], ['s', 'ด้ายจากเสื้อสี'], ['z', 'รอยเท้าเบอร์ '], ['l', 'ลายมือคนถนัดซ้าย']];
  const own = left === bad ? [...sh([bad, ...o]), bad] : [...sh([bad, bad, o.find(i => i !== left)]), left];   // the left-hander's note always belongs to the left-hander
  return { P, bad, C: sh([0, 1, 2, 3].map(i => ({ k: C[i][0], own: own[i], s: C[i][1] + (i < 1 ? CG_HAIR[P[own[0]].h][1] : i < 2 ? CG_SHIRT[P[own[1]].s][1] : i < 3 ? P[own[2]].z : '') }))) };
}
CGM.board = (g, S) => {   // 📌 pull a red thread from each find to the person it fits, then name who has the most
  const Q = cgCase(), W = Q.P.map((p, i) => cgGuy('bd' + i, i === 1 ? 'f' : 'm', CG_HAIR[p.h][0], CG_SHIRT[p.s][0])), px = i => 72 + i * 128, cx = i => 52 + i * 98.6, tied = [-1, -1, -1, -1]; let hold = -1, miss = 0, over = 0; const all = () => tied.every(v => v >= 0);
  return { bare: 1, say: 'โยงด้ายจากหลักฐานไปหาคนที่ตรง', secs: 50, sayY: 128, score: () => (tied.filter(v => v >= 0).length * .2) - miss * .1, bot: () => { if (over) return null; const i = tied.findIndex(v => v < 0); return i < 0 ? ['tap', px(Q.bad), 70] : ['drag', cx(i), 186, px(Q.C[i].own), 70]; },
    down: (X, Y) => { if (over) return; if (all()) { const j = [0, 1, 2].find(i => Math.abs(X - px(i)) < 58 && Y < 122); if (j === undefined) return; if (j === Q.bad) { over = 1; S.ok('คนร้ายคือคนนี้!', px(j), 60, 'stamp'); return S.fin(1 - miss * .12, 'ปิดคดี!'); } miss++; return S.bad('ด้ายโยงมาน้อยกว่า', px(j), 60); } hold = [0, 1, 2, 3].find(i => tied[i] < 0 && Math.abs(X - cx(i)) < 48 && Y > 150) ?? -1; if (hold >= 0) FX.play('click'); },
    up: (X, Y) => { if (hold < 0) return; const i = hold, j = [0, 1, 2].find(k => Math.abs(X - px(k)) < 60 && Y < 134); hold = -1; if (j === undefined) return; if (Q.C[i].own !== j) { miss++; return S.bad('ไม่ตรงกับคนนี้', px(j), 60); } tied[i] = j; S.ok('ตรงเป๊ะ', px(j), 60, 'zing'); if (all()) S.pop('ใครมีด้ายมากสุด? แตะเลย', 200, 142); },
    draw(x, T) {
      x.fillStyle = '#b98550'; x.fillRect(0, 0, 400, 220); for (let i = 0; i < 90; i++) { x.fillStyle = i % 2 ? '#a87442' : '#c79560'; x.fillRect(i * 71 % 400, i * 37 % 220, 3, 2); } wgBox(x, 3, 3, 394, 214, 8, null, '#5a3618', 7);
      Q.P.forEach((p, i) => { const X = px(i), on = all() && !over; x.save(); x.translate(X, 72); x.rotate([-.03, .02, -.015][i]); wgBox(x, -52, -44, 104, 94, 4, '#0003'); wgBox(x, -54, -48, 108, 94, 4, '#fffaf0', on ? '#ffd23f' : '#5a3a1a', on ? 3 + Math.sin(T / 140) : 2); x.save(); x.beginPath(); x.rect(-47, -41, 46, 80); x.fillStyle = '#b9cbd6'; x.fill(); x.clip(); cgMan(x, W[i], -24, 62, 104); x.restore(); cgText(x, `เบอร์ ${p.z}`, 26, -20, 50, 13, undefined, null, 30); cgText(x, p.l ? 'ถนัดซ้าย' : 'ถนัดขวา', 26, 12, 50, 13, p.l ? '#b0402a' : '#3b2410', null, 30); x.restore(); });
      Q.C.forEach((c, i) => { const X = cx(i); cgCard(x, X - 45, 160, 90, 46, hold === i, tied[i] >= 0 ? '#dff0c4' : '#fff3c4'); cgText(x, c.s, X, 184, 82, 13, undefined, null, 38); }); const th = (a, b, X, Y) => { x.strokeStyle = '#d02f2f'; x.lineWidth = 3; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo((a + X) / 2, Math.max(b, Y) - 4, X, Y); x.stroke(); }; tied.forEach((j, i) => { if (j >= 0) th(cx(i), 160, px(j) + (i - 1.5) * 12, 116); }); if (hold >= 0 && S.on) th(cx(hold), 160, S.p[0], S.p[1]); Q.C.forEach((c, i) => cgDot(x, cx(i), 160, 5, '#e0402f', '#6a1410', 2)); [0, 1, 2].forEach(i => cgDot(x, px(i), 26, 5, '#3f7fc0', '#1a3a5a', 2));
    } };
};
