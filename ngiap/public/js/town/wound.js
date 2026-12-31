// แผลแยก 6 ส่วน (GDD 6): เจ็บตรงไหนเสียแรงตรงนั้น พันทีละที่ แผลลึกต้องล้าง กระดูกหักต้องใส่เฝือก · ไม่มี DOM
// p.wnds = [หัว ตัว แขนซ้าย แขนขวา ขาซ้าย ขาขวา] ช่องละ 0 หรือ [ผิว, เวลา, เหลือกี่วินาทีหาย, กระดูก, กระดูกเหลือ, ใส่เฝือก, ความสะอาด]
//   ผิว 1 ถลอก 2 แผลลึก 3 ไหม้ · เวลา > 0 ยังไม่พันมานานเท่าไร, 0 พันแล้ว, < 0 บวมมานานเท่าไร · กระดูก 1 แพลง 2 หัก · ความสะอาด 1 ยังไม่ล้าง 2 บวม
// p.wound (แผลเปิดที่นานที่สุด) กับ p.leg (ขาเจ็บเหลือกี่วัน) ยังเป็นค่าที่ระบบอื่นใช้เหมือนเดิม run() ทำให้ตรงกันทุกก้าว เซฟเก่าจึงใช้ต่อได้
(root => {
const DAY = 2880, PART = ['หัว', 'ลำตัว', 'แขนซ้าย', 'แขนขวา', 'ขาซ้าย', 'ขาขวา'], HEAL = [0, DAY / 2, DAY * 2, DAY * 2], BONE = DAY * 5, SWELL = 600, FOUL = .3, OPEN = 480;
const at = (p, i) => p.wnds && p.wnds[i] || 0, bare = () => [0, 0, 0, 0, 0, 0];
// เลขสุ่มของแผลเอง ไม่กินเลขสุ่มของเมือง
function luck(g, s) { let v = Math.imul(Math.floor(g.ck * 997) + s * 7919 | 0, 1274126177); v ^= v >>> 15; v = Math.imul(v, 2246822519); return ((v ^ v >>> 13) >>> 0) / 4294967296; }
const have = (p, L) => L.filter(i => !(i === 2 && p.arm)), pick = (g, p, L, s = 1) => { const A = have(p, L); return A[Math.floor(luck(g, s) * A.length)]; };
const BODY = [1, 1, 1, 0, 4, 5, 4, 5], ANY = [0, 1, 2, 3, 2, 3, 4, 5], ARMS = [2, 3], LEGS = [4, 5];

// ---------- เจ็บ ----------
// แผลใหม่ทับแผลเบากว่า แผลที่พันไว้แล้วโดนซ้ำต้องพันใหม่ · คืนเลขส่วนที่เจ็บ
function hurt(g, p, i, skin, bone) {
  if (i == null || i === 2 && p.arm) i = 3; p.wnds = p.wnds || bare(); const w = p.wnds[i] = p.wnds[i] || [0, 0, 0, 0, 0, 0, 0];
  if (skin) { w[0] = Math.max(w[0], skin); w[1] = Math.max(1, w[1]); w[2] = HEAL[w[0]]; w[6] = 0; p.wound = Math.max(p.wound || 0, w[1]); }
  if (bone) { w[3] = Math.max(w[3], bone); w[5] = 0; if (i > 3) p.leg = Math.max(p.leg || 0, w[3] > 1 ? 8 : 5); else { w[3] = 2; w[4] = BONE; } } g.tidy(p); return i;
}

// ---------- รักษา ----------
const open = w => w && w[0] && w[1] > 0, foul = w => w && w[0] && w[6] > 0, loose = (p, i) => { const w = at(p, i); return w && w[3] && !w[5] && (i < 4 || p.leg > 2); };
const TODO = { aid: (p, i) => open(at(p, i)), alcohol: (p, i) => open(at(p, i)) || foul(at(p, i)), paste: (p, i) => open(at(p, i)) || foul(at(p, i)), kit: (p, i) => open(at(p, i)) || foul(at(p, i)), splint: loose }, bad = w => (w[6] > 1 ? 9e4 : 0) + w[0] * 1e4 + Math.max(0, w[1]);
// ส่วนที่ควรทำก่อน: ที่เลือก ถ้าไม่ได้เลือกหรือตรงนั้นไม่ต้องทำแล้วก็แผลที่หนักที่สุด · -1 ไม่มี
function first(p, k, i) { const f = TODO[k]; if (!f || !p.wnds) return -1; if (i >= 0 && i < 6 && f(p, i)) return i; return [0, 1, 2, 3, 4, 5].filter(j => f(p, j)).sort((a, b) => bad(at(p, b)) - bad(at(p, a)))[0] ?? -1; }
function treat(g, p, k, i) {
  sync(p); const L = k === 'kit' ? [0, 1, 2, 3, 4, 5].filter(j => TODO.kit(p, j)) : [first(p, k, i)];
  for (const j of L) { const w = at(p, j); if (!w) continue; if (k === 'splint') { w[5] = 1; if (j > 3) p.leg = Math.min(p.leg, 1.9); continue; } if (w[1] !== 0 || k !== 'aid') w[1] = 0; w[6] = k === 'aid' && w[0] > 1 ? 1 : 0; }
  sync(p, 1); g.tidy(p); return L[0] ?? -1;
}
// ยาสมุนไพรกินแล้วล้างทุกแผลที่บวม
function purge(g, p) { for (let i = 0; i < 6; i++) { const w = at(p, i); if (foul(w)) { w[6] = 0; w[1] = Math.max(0, w[1]); } } g.tidy(p); }
const lose = (p, i) => { if (p.wnds) p.wnds[i] = 0; };

// ---------- ทุกก้าว ----------
// ค่ารวมกับแผลแต่ละที่ต้องตรงกัน: เซฟเก่ามีแต่ค่ารวม และที่อื่นตั้งค่ารวมเป็นศูนย์ได้ตรงๆ · mine = แผลแต่ละที่เป็นตัวจริง
function sync(p, mine) {
  p.wnds = p.wnds || bare(); const L = p.wnds.filter(open); if (!mine) { if (p.wound > 0 && !L.length) { const w = p.wnds[1] = p.wnds[1] || [0, 0, 0, 0, 0, 0, 0]; w[0] = w[0] || 1; w[1] = p.wound; w[2] = HEAL[w[0]]; } else if (!p.wound) for (const w of L) w[1] = 0; }
  p.wound = p.wnds.reduce((n, w) => open(w) ? Math.max(n, w[1]) : n, 0); const B = LEGS.filter(i => at(p, i)[3]); if (p.leg > 0 && !B.length) { const w = p.wnds[5] = p.wnds[5] || [0, 0, 0, 0, 0, 0, 0]; w[3] = 1; w[5] = p.leg > 2 ? 0 : 1; } else if (!(p.leg > 0)) for (const i of B) { p.wnds[i][3] = p.wnds[i][5] = 0; if (!p.wnds[i][0]) p.wnds[i] = 0; }
}
function run(g, p, ct, q = 1) {
  sync(p); let ch = 0; for (let i = 0; i < 6; i++) { const w = p.wnds[i]; if (!w) continue;
    if (w[0]) {
      if (w[1] > 0) { if ((w[1] += ct) > OPEN) { w[1] = -1; w[6] = 2; p.ill = Math.max(p.ill, DAY); ch = 1; g.emit({ k: 'swell', i }); } }
      else if (w[6] > 1) { if ((w[1] = Math.min(-1, w[1] - ct)) < -DAY) { w[1] = -1; p.ill = Math.max(p.ill, DAY); } }
      else { const o = w[2]; w[2] -= ct * q; if (w[6] === 1 && o > HEAL[w[0]] - SWELL && w[2] <= HEAL[w[0]] - SWELL) { if (luck(g, i + 20) < FOUL + (p.gore > 40 ? .25 : 0)) { w[6] = 2; w[1] = -1; ch = 1; g.emit({ k: 'swell', i }); } else w[6] = 0; } if (w[2] <= 0) { w[0] = w[1] = w[2] = w[6] = 0; ch = 1; } }
    }
    if (w[3] && i < 4 && (w[4] -= ct * q * (w[5] ? 2 : 1)) <= 0) { w[3] = w[4] = w[5] = 0; ch = 1; } if (!w[0] && !w[3]) p.wnds[i] = 0;
  } sync(p, 1); if (ch) g.tidy(p);
}
// ขาหักหายช้ากว่าขาแพลงครึ่งหนึ่ง
const knit = p => LEGS.some(i => at(p, i)[3] > 1) ? .5 : 1;

// ---------- ผลต่อร่างกาย ----------
const skin = (w, a, b) => !w || w[0] < 2 ? 1 : w[1] !== 0 ? a : b;
const arms = p => Math.min(...ARMS.map(i => { const w = at(p, i); return !w ? 1 : Math.min(skin(w, .85, .95), w[3] ? w[5] ? .85 : .65 : 1); })), legs = p => Math.min(...LEGS.map(i => skin(at(p, i), .88, .96))) * (LEGS.some(i => at(p, i)[3] > 1) ? .85 : 1);
const sight = p => { const w = at(p, 0); return !w || w[0] < 2 ? 99 : w[1] !== 0 ? 13 : 20; }, wind = p => skin(at(p, 1), .8, .92), load = p => { const w = at(p, 1); return !w || w[0] < 2 ? 0 : w[1] !== 0 ? 2 : 1; };

// ---------- บอกบนจอ ----------
const SKIN = ['', 'ถลอก', 'แผลลึก', 'แผลไหม้'], FEEL = [w => w[0] > 1 && 'มองได้ไม่ไกล', w => w[0] > 1 && 'หอบง่าย แบกได้น้อยลง', w => (w[0] > 1 || w[3]) && 'ฟาดเบาลง', 0, w => (w[0] > 1 || w[3]) && 'เดินช้าลง']; FEEL[3] = FEEL[2]; FEEL[5] = FEEL[4];
function list(p) {
  const L = []; for (let i = 0; i < 6; i++) { const w = at(p, i); if (!w) continue; const f = FEEL[i](w) || '';
    if (w[0]) L.push({ i, n: PART[i], s: SKIN[w[0]], t: w[1] > 0 ? w[1] > 300 ? 'ยังไม่พัน เริ่มแดง' : 'ยังไม่พัน' : w[6] > 1 ? 'บวม ต้องล้าง' : w[6] ? 'พันแล้ว ยังไม่ได้ล้าง' : 'พันแล้ว', f, bad: w[1] > 0 || w[6] > 1 ? 1 : 0, use: w[1] > 0 ? ['aid', 'kit', 'alcohol', 'paste'] : w[6] ? ['alcohol', 'paste', 'kit'] : null, r: bad(w) });
    if (w[3]) { const fix = i > 3 ? p.leg > 0 && p.leg <= 2 : w[5]; L.push({ i, n: PART[i], s: w[3] > 1 ? 'กระดูกหัก' : 'แพลง', t: fix ? 'ใส่เฝือกแล้ว' : 'ต้องใส่เฝือก', f, bad: fix ? 0 : 1, use: fix ? null : ['splint'], bone: 1, r: 5e3 }); }
  } return L.sort((a, b) => b.bad - a.bad || b.r - a.r);
}
// ส่งให้หน้าเว็บ: หยาบพอที่จะไม่ส่งทุกก้าว
const row = p => (p.wnds || bare()).map(w => w ? [w[0], w[1] > 0 ? Math.ceil(w[1] / 60) * 60 : w[1] < 0 ? -1 : 0, w[0] ? 1 : 0, w[3], w[4] > 0 ? 1 : 0, w[5], w[6]] : 0);
const fixed = o => Array.isArray(o) && o.length === 6 ? o.map(w => Array.isArray(w) && w.length === 7 && w.every(Number.isFinite) ? w : 0) : bare();
const WOUND = { PART, BODY, ANY, ARMS, LEGS, HEAL, BONE, SWELL, OPEN, bare, fixed, luck, pick, hurt, first, treat, purge, lose, sync, run, knit, arms, legs, sight, wind, load, list, row }; if (typeof module !== 'undefined') module.exports = WOUND; else root.WOUND = WOUND;
})(typeof window !== 'undefined' ? window : globalThis);
