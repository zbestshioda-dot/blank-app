// 🏛️ city mayor (elected) rules. Every 4 weeks the town votes; candidates pay to run and campaign (reputation); one vote per player per cycle.
// The winner serves the next cycle: a title, a daily salary, one city policy and a daily announcement. Two terms in a row at most.
const MAYOR = { minLv: 8, voteLv: 5, fee: 50000, camp: 10000, campDay: 4, salary: 3000, care: 400, tax: .03, maxTerms: 2, weeks: 4,
  pol: { tax: { n: '💹 กระตุ้นเศรษฐกิจ', d: 'รายได้ของทุกคนในเมือง +3%' }, care: { n: '🎁 เบี้ยเมือง', d: 'ทุกคนรับเบี้ยเมือง 400 LC ทุกวัน' } } };
// candidates also earn reputation by doing good for the town (free, capped per day); paid campaigning stays on top
const REP_SRC = { donated: [1, 'ให้ทานผู้อื่น'], treated: [.5, 'รักษาคนไข้'], revived: [1, 'ช่วยชีวิตคน'], missions: [.5, 'ทำภารกิจช่วยเมือง'],
  delivered: [.5, 'ส่งของให้ชาวเมือง'], trash: [.05, 'เก็บขยะให้เมือง'], pray: [.25, 'ทำบุญที่วัด'], zsurvive: [3, 'รอดจากคืนปล่อยผี'], quizOk: [.2, 'ตั้งใจเรียน'] };
const REP_DAY = 6;
// adds good-deed reputation to candidate c (day d); returns whole points gained (0 = none)
function repGain(c, key, n, d) {
  const src = REP_SRC[key]; if (!src || !c) return 0;
  if (!c.ad || c.ad.d !== d) c.ad = { d, n: 0 };
  if (c.ad.n >= REP_DAY) return 0;
  c.fr = (c.fr || 0) + src[0] * n;
  const g = Math.min(Math.floor(c.fr), REP_DAY - c.ad.n); if (g <= 0) return 0;
  c.fr -= Math.floor(c.fr); c.rep += g; c.ad.n += g; return g;
}
// the election winner: score = votes×10 + reputation, earliest sign-up breaks ties; a mayor at the term limit can't win; null = nobody
function pickWinner(cands, vc, old) {
  return Object.entries(cands).map(([l, c]) => ({ l, n: c.n, t: c.t, vt: vc[l], s: vc[l] * 10 + c.rep }))
    .filter(c => c.vt > 0 && !(old && c.l === old.l && (old.terms || 1) >= MAYOR.maxTerms)).sort((x, y) => y.s - x.s || x.t - y.t)[0] || null;
}
// why player `me` (level lv, money) can't run; '' = can
function runBlock(me, lv, money, cands, mayor) {
  if (lv < MAYOR.minLv) return `ต้องเลเวล ${MAYOR.minLv} ขึ้นไปจึงลงสมัครได้`;
  if (cands[me]) return 'คุณลงสมัครแล้ว';
  if (mayor && mayor.l === me && (mayor.terms || 1) >= MAYOR.maxTerms) return `เป็นนายกครบ ${MAYOR.maxTerms} วาระติดแล้ว ต้องพักหนึ่งสมัย`;
  if (money < MAYOR.fee) return `ค่าสมัคร ${MAYOR.fee.toLocaleString()} LC`;
  return '';
}
// what the posters show: number = who signed up first, best score first
const posters = (cands, vc, face) => Object.entries(cands).map(([l, c], i) => ({ l, n: c.n, no: i + 1, v: vc[l], rep: c.rep, s: vc[l] * 10 + c.rep, f: face(l) })).sort((x, y) => y.s - x.s);
module.exports = { MAYOR, REP_SRC, REP_DAY, repGain, pickWinner, runBlock, posters };
