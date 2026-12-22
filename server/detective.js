'use strict';
// 🕵️ detective "who did it?" case rules (glue in index.js detAct): build a case, what suspects say, judge the accusation.
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const DET = {
  shirt: [['แดง', '#e0645a'], ['น้ำเงิน', '#3f6fd0'], ['เขียว', '#6cbf5a'], ['เหลือง', '#f0cf4a'], ['ม่วง', '#9a6ad0'], ['ขาว', '#f2f2f2']],
  hair: [['ดำ', '#2a2420'], ['น้ำตาล', '#6e4528'], ['ทอง', '#e3c06a'], ['แดง', '#b2452c']],
  pants: [['เทา', '#9a9a9a'], ['ดำ', '#2e2e33'], ['น้ำเงิน', '#3a4f8a'], ['น้ำตาล', '#7a5534']],
  names: { m: ['นายเก่ง', 'นายต้น', 'ลุงชาญ', 'นายบอย', 'นายโอ๊ต', 'พี่หนุ่ม', 'นายเบียร์', 'นายเอก', 'พี่ปอนด์', 'นายภูมิ'], f: ['นางสาวเมย์', 'ป้าแดง', 'คุณจิ๋ว', 'นางสาวฝน', 'คุณแพรว', 'ป้าศรี', 'นางสาวมิ้นท์', 'คุณนก', 'พี่แอน', 'นางสาวปลา'] },
  places: ['ร้านอาหาร', 'ธนาคาร', 'ตลาดกลาง', 'โรงเรียน', 'ร้านสะดวกซื้อ', 'สมาคมประมง', 'วัด', 'สวนสนุก', 'ร้านตัดผม', 'โรงพยาบาล'],
  crimes: [['สร้อยเพชรหายจากธนาคาร', '💎', 'door_bank'], ['กระเป๋าเงินแม่ค้าถูกขโมยที่ตลาด', '👛', 'market'], ['ขโมยเค้กวันเกิดจากร้านอาหาร', '🎂', 'door_restaurant'],
    ['รถจักรยานหายหน้าโรงเรียน', '🚲', 'door_school'], ['ตู้ปลาร้านสัตว์เลี้ยงถูกงัด', '🐠', 'door_pet1'], ['ขโมยดอกไม้ประกวดจากร้านต้นไม้', '🌷', 'door_flower'],
    ['เงินบริจาคหายจากจัตุรัส', '🪙', 'square'], ['ใครแอบกินไอติมทั้งตู้ที่ร้านสะดวกซื้อ', '🍦', 'door_cstore']],
  herrings: [['🧤', '🧤 ถุงมือปักชื่อ "{n}" ตกอยู่ใกล้ที่เกิดเหตุ', 'อ้อ ถุงมือ{me}หายไปตั้งแต่เมื่อวานแล้ว'],
    ['🔑', '🔑 พวงกุญแจห้อยป้ายชื่อ "{n}" ตกอยู่ใกล้ที่เกิดเหตุ', 'พวงกุญแจ{me}หล่นหายแถวนั้นตั้งแต่เมื่อเช้าแล้วนะ'],
    ['🧢', '🧢 หมวกเขียนชื่อ "{n}" ตกอยู่ใกล้ที่เกิดเหตุ', 'หมวก{me}ปลิวหายตั้งแต่สองวันก่อนแล้ว']],
  limit: 7 * 60e3, cd: 20e3,
};
const trait = (k, v, g) => k === 'g' ? (v === 'f' ? '👣 รอยรองเท้าส้นสูงขนาดเล็ก (คนร้ายเป็นผู้หญิง)' : '👣 รอยรองเท้าผ้าใบขนาดใหญ่ (คนร้ายเป็นผู้ชาย)')
  : k === 'shirt' ? `🧵 เศษผ้าเสื้อสี${DET.shirt[v][0]}เกี่ยวติดรั้ว` : k === 'hair' ? `💇 เส้นผมสี${DET.hair[v][0]}ตกอยู่ที่พื้น` : `👖 ขุยผ้ากางเกงสี${DET.pants[v][0]}ติดอยู่ที่ม้านั่ง`;
function build({ L, stOf, reachFrom, blocked, now }) {
  const [title, icon, at] = pick(DET.crimes), st = stOf(at);
  const N = L >= 5 ? 6 : L >= 3 ? 5 : 4, r = n => Math.floor(Math.random() * n), herring = L >= 2;
  const culprit = { g: pick(['m', 'f']), shirt: r(DET.shirt.length), hair: r(DET.hair.length), pants: r(DET.pants.length) }, sus = [culprit];
  const same = (p, q) => p.g === q.g && p.shirt === q.shirt && p.hair === q.hair && p.pants === q.pants;
  while (sus.length < N) {   // look-alikes: each trait copies the culprit's half the time, but nobody matches them on everything
    const q = { g: Math.random() < .5 ? culprit.g : pick(['m', 'f']), shirt: Math.random() < .5 ? culprit.shirt : r(DET.shirt.length), hair: Math.random() < .5 ? culprit.hair : r(DET.hair.length), pants: Math.random() < .5 ? culprit.pants : r(DET.pants.length) };
    if (!sus.some(p => same(p, q))) sus.push(q);
  }
  sus.sort(() => Math.random() - .5);
  const ci = sus.indexOf(culprit), places = [...DET.places].sort(() => Math.random() - .5), used = new Set();
  // clues: traits of the culprit that rule others out, until two or fewer remain (the alibi settles it)
  let left = sus.map((_, i) => i); const traits = [];
  for (const k of ['g', 'shirt', 'hair', 'pants'].sort(() => Math.random() - .5)) {
    if (left.length <= (Math.random() < .5 ? 1 : 2)) break;
    const keep = left.filter(i => sus[i][k] === culprit[k]); if (keep.length < left.length) { traits.push(k); left = keep; }
  }
  // where the suspects stand: spread over town, away from each other
  const open = (x, y) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => !blocked(x + dx + .5, y + dy + .5, .45));   // open ground only (not inside a fenced bed or a hedge gap)
  const pool = reachFrom(st.x, st.y, 8, 70, 6).filter(([x, y]) => open(x, y)).sort(() => Math.random() - .5), spots = [];
  for (const p of pool) { if (spots.length >= N + traits.length + 1 + herring) break; if (spots.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 7)) spots.push(p); }
  while (spots.length < N + traits.length + 1 + herring) spots.push(pool[spots.length] || [Math.floor(st.x), Math.floor(st.y) + 2]);
  const names = { m: [...DET.names.m].sort(() => Math.random() - .5), f: [...DET.names.f].sort(() => Math.random() - .5) };
  const S = sus.map((q, i) => {
    const name = names[q.g].pop(), place = places[i];
    return { ...q, name, place, liar: i === ci, oops: '', x: spots[i][0] + .5, y: spots[i][1] + .5,
      lk: { shirt: DET.shirt[q.shirt][1], hair: DET.hair[q.hair][1], pants: DET.pants[q.pants][1] },
      desc: `${q.g === 'f' ? 'ผู้หญิง' : 'ผู้ชาย'} · เสื้อ${DET.shirt[q.shirt][0]} · ผม${DET.hair[q.hair][0]} · กางเกง${DET.pants[q.pants][0]}` };
  });
  const clues = traits.map((k, j) => ({ k, icon: { g: '👣', shirt: '🧵', hair: '💇', pants: '👖' }[k], text: trait(k, culprit[k]), x: spots[N + j][0] + .5, y: spots[N + j][1] + .5 }));
  const cam = spots[N + traits.length];
  clues.push({ k: 'cctv', icon: '📹', text: `📹 กล้องวงจรปิดแถว${S[ci].place}: ช่วงเกิดเหตุไม่มีใครอยู่ที่นั่นเลย`, x: cam[0] + .5, y: cam[1] + .5 });
  if (herring) {   // 🧤 Lv.2+: a dropped glove with an innocent's name on it; they say they lost it earlier (it proves nothing)
    const hi = pick(S.map((_, i) => i).filter(i => i !== ci)), h = spots[N + traits.length + 1];
    S[hi].oops = pick(DET.herrings); clues.push({ k: 'herring', icon: S[hi].oops[0], text: S[hi].oops[1].replace('{n}', S[hi].name), x: h[0] + .5, y: h[1] + .5 });
  }
  clues.sort(() => Math.random() - .5);
  return { title, icon, scene: st.label, t0: now(), until: now() + DET.limit, ci, sus: S, clues, lv: L, hr: herring ? 1 : 0 };
}
// what a suspect says when questioned (the culprit lies about the place; the CCTV clue shows it was empty)
const statement = q => `ตอนเกิดเหตุ${q.g === 'f' ? 'ฉัน' : 'ผม'}อยู่ที่${q.place}${pick([' มีคนเห็นด้วยนะ', ' ไปทำธุระอยู่', ' ถามคนที่นั่นได้เลย'])}`
  + (q.oops ? ` · ${q.oops[2].replace('{me}', q.g === 'f' ? 'ฉัน' : 'ผม')}` : '');
// the answer card once somebody was named: the culprit, the lie that gave them away, and the clue that pins them
function solution(c, i, e) {
  const cul = c.sus[c.ci], q = c.clues[e], real = c.clues.filter(x => x.k !== 'herring' && x.k !== 'cctv');
  return [
    { q: '👤 คนร้าย', you: c.sus[i]?.name || '-', ans: `${cul.name} (${cul.desc})`, ok: i === c.ci, why: `บอกว่าอยู่ที่${cul.place} แต่กล้องแถวนั้นไม่เห็นใครเลย` },
    { q: '🔎 หลักฐาน', you: q?.text || '-', ans: (q && q.k !== 'herring' ? q : real[0] || c.clues.find(x => x.k === 'cctv')).text, ok: !!q && q.k !== 'herring', why: q?.k === 'herring' ? 'ของชิ้นนั้นหายไปก่อนเกิดเหตุ เป็นเบาะแสหลอก' : `ตรงกับ${cul.name}คนเดียวเมื่อดูครบทุกชิ้น` },
  ];
}
// may the case be closed yet? at least one clue found and one suspect questioned
const ready = c => c.clues.some(q => q.found) && c.sus.some(q => q.said);
// accuse suspect i with clue e as evidence: right person + a found clue that really points at them
function judge(c, i, e) {
  const q = c.clues[e];
  if (!c.sus[i] || !q || !q.found) return { ok: false, bad: 1 };
  if (i !== c.ci) return { ok: false, why: `${c.sus[i].name}ไม่ใช่คนร้าย` };
  if (q.k === 'herring') return { ok: false, why: `${q.icon} ของชิ้นนั้นหายไปก่อนเกิดเหตุ ใช้มัดตัวไม่ได้` };
  return { ok: true };
}
const PAY_HR = 1.25, CONSOLE = .2;   // Lv.2+ (red herring) pays +25% · a wrong accusation still gets 20% for the work
const pay = (c, t, jobMul) => Math.round((120 + 30 * c.sus.length) * (1 + .4 * Math.max(0, (c.until - t) / DET.limit)) * jobMul * (c.hr ? PAY_HR : 1));
module.exports = { DET, trait, build, statement, ready, judge, pay, PAY_HR, CONSOLE, solution };
