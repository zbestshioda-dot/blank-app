// กติกาของเกม = ฟังก์ชันล้วน ไม่แตะหน้าจอ: ช่วงที่ 3 เซิร์ฟเวอร์ใช้ไฟล์นี้ตัดสินได้เลย (เทสต์ = ../tools/rules.test.js)
(root => {
  const D = typeof require === 'function' && typeof module === 'object' ? require('./data') : root.D;
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = (r, a) => a[r() * a.length | 0];
  const shuffle = (r, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const caseOf = id => D.CASES.find(c => c.id === id);
  const CATS = ['k', 'w', 'y'], MAXH = 100;

  // วางเบาะแสให้ครบ 6 ชิ้น จุดละชิ้น (ลองย้อนกลับถ้าจุดชนกัน)
  function place(r, clues) {
    const L = clues.map(([cat, spots, text]) => ({ cat, text, spots: shuffle(r, spots) })), used = {};
    const go = i => i === L.length || L[i].spots.some(s => { if (used[s]) return false; used[s] = L[i]; if (go(i + 1)) return true; delete used[s]; return false; });
    if (!go(0)) throw Error('clues do not fit');
    return Object.fromEntries(Object.entries(used).map(([s, c]) => [s, { cat: c.cat, text: c.text }]));
  }
  // คำตอบให้เลือก: คดีที่เป็นผีชนิดเดียวกันต้องอยู่ด้วยเสมอ รู้ชนิดผีอย่างเดียวจึงยังเดาไม่ถูก
  function options(r, c, key) {
    const same = D.CASES.filter(x => x.kind === c.kind && x.id !== c.id).slice(0, 1), rest = shuffle(r, D.CASES.filter(x => x.kind !== c.kind)).slice(0, 2);
    return shuffle(r, [c, ...same, ...rest]).map(x => x[key]);
  }
  function makeJob(seed, caseId, rule = 'none', gear = []) {
    const c = caseOf(caseId), r = rng(seed), at = place(r, c.clues);
    if (rule === 'liar') {   // เบาะแสปลอมมาจากอีกคดีของผีชนิดเดียวกัน
      const o = D.CASES.find(x => x.kind === c.kind && x.id !== c.id), f = pick(r, o.clues.filter(x => x[0] !== 'k')), free = Object.keys(D.EMPTY).filter(s => !at[s] && !D.LOCKED[s]);
      at[pick(r, free)] = { cat: f[0], text: f[2], fake: true };
    }
    const opt = { k: shuffle(r, Object.keys(D.KINDS)), w: options(r, c, 'who'), y: options(r, c, 'why') }, cut = {};
    if (gear.includes('camera')) for (const k of CATS) cut[k] = pick(r, opt[k].filter(x => x !== answer(caseId)[k]));
    return { seed, caseId, rule, gear, at, opt, cut, searched: [], found: [], haunt: 0, stage: 0, incense: gear.includes('incense'), lieFound: false };
  }
  const answer = id => { const c = caseOf(id); return { k: c.kind, w: c.who, y: c.why }; };
  const addHaunt = (j, n) => { j.haunt = Math.max(0, Math.min(MAXH, j.haunt + n)); return j.haunt; };

  // ค้น 1 จุด → { clue } หรือ { empty }  ·  scare = ความเฮี้ยนข้ามขั้น 30 / 60 / 85
  function search(j, spot) {
    if (j.searched.includes(spot)) return { again: true };
    j.searched.push(spot);
    const clue = j.at[spot]; if (clue) j.found.push(spot);
    addHaunt(j, clue ? 5 : j.rule === 'quiet' ? 14 : 7);
    const st = [30, 60, 85].filter(x => j.haunt >= x).length, scare = st > j.stage; j.stage = Math.max(j.stage, st);
    return { clue, scare, full: j.haunt >= MAXH };
  }
  const burn = j => { if (!j.incense) return false; j.incense = false; addHaunt(j, -35); return true; };
  const judge = (j, g) => { const a = answer(j.caseId); return Object.fromEntries(CATS.map(k => [k, g[k] === a[k]])); };
  // เริ่มเผชิญหน้า: ใจผี (ต้องเต็ม 100) กับจำนวนครั้งที่พลาดได้
  function face(j, right) {
    const n = CATS.filter(k => right[k]).length;
    return { right, calm: 10 + n * 12, lives: Math.max(1, 1 + (n > 1 ? 1 : 0) + (n > 2 ? 1 : 0) + (j.gear.includes('thread') ? 1 : 0) - (j.haunt >= MAXH ? 1 : 0)), won: false, lost: false };
  }
  function hit(f, ok, n = 18) {
    if (ok) f.calm = Math.min(100, f.calm + n); else { f.lives--; f.calm = Math.max(0, f.calm - 4); }
    f.won = f.calm >= 60 && f.lives > 0; f.lost = f.lives <= 0; return f;
  }
  const choices = f => ({ catch: true, send: CATS.every(k => f.right[k]), hire: f.right.w });
  function pay(j, how, r = rng(j.seed + 7)) {
    const base = how === 'run' ? 120 : 500, share = { catch: 1, send: .7, hire: .5, run: 1 }[how], rows = [['ค่าจ้าง', Math.round(base * share)]];
    if (how !== 'run') {
      if (D.RULES[j.rule].pay) rows.push(['ค่าเสี่ยงภัย: ' + D.RULES[j.rule].name, Math.round(base * (D.RULES[j.rule].pay - 1))]);
      if (j.lieFound) rows.push(['จับโกหกลูกค้าได้', 60]);
      rows.push(['เจ๊หน่อยต่อรองเพิ่ม', Math.round(base * share * .1)]);
    }
    for (const [t, n] of shuffle(r, D.COSTS).slice(0, how === 'run' ? 1 : 2)) rows.push([t, -n]);
    return { rows, total: rows.reduce((a, x) => a + x[1], 0), merit: how === 'send' ? 10 : how === 'hire' ? 4 : 0 };
  }
  // สายเข้า 2 งาน: คดีที่ยังไม่เคยทำมาก่อน แล้วค่อยคดีที่ยังมีตอนจบเหลือ
  function offers(save, r) {
    const n = id => Object.keys(save.ends[id] || {}).length, L = shuffle(r, D.CASES).filter(c => c.id !== save.last).sort((a, b) => n(a.id) - n(b.id)), rules = shuffle(r, ['dark', 'liar', 'quiet']);
    if (!save.jobs) return [{ caseId: 'soda', rule: 'none' }];
    const a = L[0], b = L.find(c => c.kind !== a.kind && n(c.id) <= n(a.id) + 1) || L[1];
    return [{ caseId: a.id, rule: save.jobs < 2 ? 'none' : rules[0] }, { caseId: b.id, rule: rules[1] }];
  }
  const newSave = () => ({ v: 1, jobs: 0, money: 0, merit: 0, ends: {}, ran: {}, hired: [], gear: ['incense', 'thread'], last: '', mute: false, soft: false });
  function loadSave(o) {   // เซฟเก่าหรือพังบางช่องก็ยังเล่นต่อได้
    const s = newSave(); if (!o || typeof o !== 'object') return s;
    for (const k in s) if (typeof o[k] === typeof s[k] && o[k] !== null && Array.isArray(o[k]) === Array.isArray(s[k])) s[k] = o[k];
    s.gear = s.gear.filter(g => D.GEAR[g]); s.hired = s.hired.filter(caseOf); return s;
  }
  function finish(save, j, how) {
    const p = pay(j, how); save.jobs++; save.money += p.total; save.merit += p.merit; save.last = j.caseId;
    if (how === 'run') save.ran[j.caseId] = 1;
    else { (save.ends[j.caseId] = save.ends[j.caseId] || {})[how] = 1; delete save.ran[j.caseId]; if (how === 'hire' && !save.hired.includes(j.caseId)) save.hired.push(j.caseId); }
    return p;
  }
  const buy = (save, g) => { const p = D.GEAR[g] && D.GEAR[g].price; if (!p || save.gear.includes(g) || save.money < p) return false; save.money -= p; save.gear.push(g); return true; };
  const R = { rng, pick, shuffle, caseOf, makeJob, answer, addHaunt, search, burn, judge, face, hit, choices, pay, offers, newSave, loadSave, finish, buy, CATS, MAXH };
  if (typeof module === 'object') module.exports = R; else root.R = R;
})(typeof self === 'object' ? self : this);
