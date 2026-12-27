// กติกาของเกม = ฟังก์ชันล้วน ไม่แตะหน้าจอ: ช่วงที่ 3 เซิร์ฟเวอร์ใช้ไฟล์นี้ตัดสินได้เลย (เทสต์ = ../tools/rules.test.js)
(root => {
  const D = typeof require === 'function' && typeof module === 'object' ? require('./data_office') : root.D;
  const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = (r, a) => a[r() * a.length | 0];
  const shuffle = (r, a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const isQuick = id => String(id).startsWith('q-');
  // งานด่วน: id = q-ชนิดผี-เป็นใคร-ค้างใจ-ลูกค้า แล้วประกอบเป็นคดีหน้าตาเดียวกับคดีเขียนมือ
  const memo = {};
  function quickCase(id) {
    if (memo[id]) return memo[id];
    const [, kind, a, b, n] = id.split('-'), k = D.QK[kind], w = D.WHO[+a], y = D.WHY[+b], u = D.QCLIENT[+n]; if (!k || !w || !y || !u) return undefined;
    const lie = (+a + +b + +n) % 3, call = [k.sym, D.QLINE[(+a * 3 + +n) % D.QLINE.length]]; call.splice(lie, 0, w.lie);
    return memo[id] = { id, quick: true, kind, title: 'งานด่วน: ' + w.who, client: u[0], clientName: u[1], ghost: w.name, who: w.who, why: y.why, call, lie, truth: w.truth, mood: 'fun',
      clues: [...k.clues.map(t => ['k', ALL, t]), ...w.clues.map(t => ['w', ALL, t]), ...y.clues.map(t => ['y', ALL, t])], talk: [{ g: w.g, a: w.a }, { g: y.g, a: y.a }], end: { ...D.QEND, send: y.end }, review: D.QREV, gift: '' };
  }
  const ALL = D.ROOMS.flatMap(r => Object.keys(r.spots));
  const caseOf = id => isQuick(id) ? quickCase(id) : D.CASES.find(c => c.id === id);
  const quickId = r => ['q', pick(r, Object.keys(D.QK)), r() * D.WHO.length | 0, r() * D.WHY.length | 0, r() * D.QCLIENT.length | 0].join('-');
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
    if (c.quick) { const L = (key === 'who' ? D.WHO : D.WHY).map(x => x[key]); return shuffle(r, [c[key], ...shuffle(r, L.filter(x => x !== c[key])).slice(0, 3)]); }
    const same = D.CASES.filter(x => x.kind === c.kind && x.id !== c.id).slice(0, 1), rest = shuffle(r, D.CASES.filter(x => x.kind !== c.kind)).slice(0, 2);
    return shuffle(r, [c, ...same, ...rest]).map(x => x[key]);
  }
  // ผลรวมของลูกทีม ผีที่พาไป และห้องในออฟฟิศ
  const TEAM0 = ['khem', 'noi', 'boss'];
  function effects(rule, { team = TEAM0, duty = '', rooms = {} } = {}) {
    const has = t => team.includes(t), lv = k => rooms[k] || 0;
    let empty = 7 - lv('rest') * .8 - (duty === 'rice' ? 3 : 0); if (rule === 'quiet') empty = empty * 2 + (has('boss') ? 2 : 0); if (has('jaem')) empty /= 2;
    return {
      empty: Math.max(1, Math.round(empty)), tick: Math.max(3, 5 + (has('boss') ? 2 : 0) - (has('jaem') ? 1 : 0)), start: (rule === 'dark' && has('khem') ? 8 : 0) + (has('chai') ? 6 : 0),
      easy: lv('yant') * 1.5 + (duty === 'last' ? 5 : 0), trace: has('khem') ? 6 : 0, mash: has('yak') ? 6 : 0, scare: has('yak') ? 5 : 0, lives: has('chai') ? 1 : 0, calm: duty === 'light' ? 14 : 0, kind: has('muay'),
      open: duty === 'ceil', hints: duty === 'seek' ? 2 : 0, lamp: duty === 'body', pay: (has('noi') ? .1 : 0) + (duty === 'vow' ? .2 : 0) + Math.max(0, lv('lobby') - 1) * .08, noi: has('noi'), muay: has('muay'),
    };
  }
  function makeJob(seed, caseId, rule = 'none', gear = [], ctx = {}) {
    const c = caseOf(caseId), r = rng(seed), team = ctx.team || TEAM0, fx = effects(rule, ctx), at = place(r, c.quick ? CATS.flatMap(k => shuffle(r, c.clues.filter(x => x[0] === k)).slice(0, 2)) : c.clues);
    if (rule === 'liar') {   // เบาะแสปลอมมาจากอีกคดีของผีชนิดเดียวกัน
      const o = c.quick ? { clues: pick(r, D.WHO.filter(w => w.who !== c.who)).clues.map(t => ['w', 0, t]) } : D.CASES.find(x => x.kind === c.kind && x.id !== c.id), f = pick(r, o.clues.filter(x => x[0] !== 'k')), free = Object.keys(D.EMPTY).filter(s => !at[s] && !D.LOCKED[s]);
      at[pick(r, free)] = { cat: f[0], text: f[2], fake: true };
    }
    const hint = shuffle(r, Object.keys(at).filter(s => !at[s].fake)).slice(0, fx.hints);
    const opt = { k: shuffle(r, [c.kind, ...shuffle(r, Object.keys(D.KINDS).filter(k => k !== c.kind)).slice(0, 3)]), w: options(r, c, 'who'), y: options(r, c, 'why') }, cut = {};
    if (gear.includes('camera')) for (const k of CATS) cut[k] = pick(r, opt[k].filter(x => x !== answer(caseId)[k]));
    return { seed, caseId, rule, gear, team, duty: ctx.duty || '', fx, hint, at, opt, cut, searched: [], found: [], haunt: fx.start, stage: 0, incense: gear.includes('incense'), lieFound: false };
  }
  const answer = id => { const c = caseOf(id); return { k: c.kind, w: c.who, y: c.why }; };
  const addHaunt = (j, n) => { j.haunt = Math.max(0, Math.min(MAXH, j.haunt + n)); return j.haunt; };

  // ค้น 1 จุด → { clue } หรือ { empty }  ·  scare = ความเฮี้ยนข้ามขั้น 30 / 60 / 85
  function search(j, spot) {
    if (j.searched.includes(spot)) return { again: true };
    j.searched.push(spot);
    const clue = j.at[spot]; if (clue) j.found.push(spot);
    addHaunt(j, clue ? 5 : j.fx.empty);
    const st = [30, 60, 85].filter(x => j.haunt >= x).length, scare = st > j.stage; j.stage = Math.max(j.stage, st);
    return { clue, scare, full: j.haunt >= MAXH };
  }
  const burn = j => { if (!j.incense) return false; j.incense = false; addHaunt(j, -35); return true; };
  const judge = (j, g) => { const a = answer(j.caseId); return Object.fromEntries(CATS.map(k => [k, g[k] === a[k]])); };
  // เริ่มเผชิญหน้า: ใจผี (ต้องเต็ม 100) กับจำนวนครั้งที่พลาดได้
  function face(j, right) {
    const n = CATS.filter(k => right[k]).length;
    return { right, calm: 10 + n * 12 + j.fx.calm, lives: Math.max(1, 1 + j.fx.lives + (n > 1 ? 1 : 0) + (n > 2 ? 1 : 0) + (j.gear.includes('thread') ? 1 : 0) - (j.haunt >= MAXH ? 1 : 0)), won: false, lost: false };
  }
  function hit(f, ok, n = 18) {
    if (ok) f.calm = Math.min(100, f.calm + n); else { f.lives--; f.calm = Math.max(0, f.calm - 4); }
    f.won = f.calm >= 60 && f.lives > 0; f.lost = f.lives <= 0; return f;
  }
  const choices = f => ({ catch: true, send: CATS.every(k => f.right[k]), hire: f.right.w });
  function pay(j, how, r = rng(j.seed + 7)) {
    const base = how === 'run' ? 120 : isQuick(j.caseId) ? 420 : 500, share = { catch: 1, send: .7, hire: .5, run: 1 }[how], rows = [['ค่าจ้าง', Math.round(base * share)]];
    if (how !== 'run') {
      if (D.RULES[j.rule].pay) rows.push(['ค่าเสี่ยงภัย: ' + D.RULES[j.rule].name, Math.round(base * (D.RULES[j.rule].pay - 1))]);
      if (j.lieFound) rows.push(['จับโกหกลูกค้าได้', 60]);
      if (j.fx.pay) rows.push(['ทีมกับออฟฟิศช่วยดันค่าจ้าง', Math.round(base * share * j.fx.pay)]);
      if (j.fx.muay) rows.push(['ค่าแต่งหน้าหมวย', -50]);
    }
    for (const [t, n] of shuffle(r, D.COSTS).slice(0, how === 'run' ? 1 : j.fx.noi ? 2 : 1)) rows.push([t, -n]);
    return { rows, total: rows.reduce((a, x) => a + x[1], 0), merit: how === 'send' ? 10 : how === 'hire' ? 4 : 0 };
  }
  // สายเข้า: เรื่องที่ยังไม่เคยเจอ 1 งาน + งานด่วนที่ประกอบใหม่ (เจอครบแล้ว = ตอนจบที่ยังเหลือ แล้วงานด่วนล้วน)
  function offers(save, r) {
    if (!save.jobs) return [{ caseId: 'soda', rule: 'none' }];
    const n = id => Object.keys(save.ends[id] || {}).length, rules = shuffle(r, ['dark', 'liar', 'quiet']), L = shuffle(r, D.CASES).filter(c => c.id !== save.last && n(c.id) < 3).sort((x, y) => n(x.id) - n(y.id));
    const many = 2 + (save.rooms.lobby >= 3 ? 1 : 0) + (save.hired.includes('soda') ? 1 : 0), out = []; if (L[0]) out.push(L[0].id);
    while (out.length < many) { const q = quickId(r); const c = caseOf(q); if (q !== save.last && !out.some(o => caseOf(o).client === c.client || caseOf(o).who === c.who)) out.push(q); }
    return out.map((caseId, i) => ({ caseId, rule: save.jobs < 2 ? 'none' : i === 1 ? 'none' : rules[i % 3] }));
  }
  const newSave = () => ({ v: 1, jobs: 0, money: 0, merit: 0, ends: {}, ran: {}, hired: [], gear: ['incense', 'thread'], last: '', mute: false, soft: false,
    rooms: { lobby: 1 }, staff: [...TEAM0], team: [...TEAM0], duty: '', with: {}, told: {}, mood: {}, bond: {}, care: {}, mem: {}, at: 0, quick: 0, drama: 0, dramaAt: 2 });
  function loadSave(o) {   // เซฟเก่าหรือพังบางช่องก็ยังเล่นต่อได้
    const s = newSave(); if (!o || typeof o !== 'object') return s;
    for (const k in s) if (typeof o[k] === typeof s[k] && o[k] !== null && Array.isArray(o[k]) === Array.isArray(s[k])) s[k] = o[k];
    s.gear = s.gear.filter(g => D.GEAR[g]); s.hired = s.hired.filter(x => D.STAFF[x]); s.staff = [...new Set([...TEAM0, ...s.staff.filter(t => D.TEAM[t])])]; s.team = [...new Set(s.team.filter(t => s.staff.includes(t)))].slice(0, 3); if (s.team.length < 3) s.team = [...TEAM0]; if (!s.hired.includes(s.duty)) s.duty = '';
    s.rooms = { ...s.rooms, lobby: Math.max(1, s.rooms.lobby | 0) }; return s;
  }
  function finish(save, j, how) {
    const p = pay(j, how), q = isQuick(j.caseId); save.jobs++; save.money += p.total; save.merit += p.merit; save.last = j.caseId; if (q) save.quick++;
    for (const t of j.team) save.with[t] = (save.with[t] || 0) + 1;
    if (j.duty && how !== 'run') addBond(save, j.duty, 1);
    if (q) { if (how === 'hire') for (const id of save.hired) addMood(save, id, 15); return p; }
    if (how === 'run') save.ran[j.caseId] = 1;
    else { (save.ends[j.caseId] = save.ends[j.caseId] || {})[how] = 1; delete save.ran[j.caseId]; if (how === 'hire' && !save.hired.includes(j.caseId)) { save.hired.push(j.caseId); save.mood[j.caseId] = 70; } }
    return p;
  }
  // ---------- ออฟฟิศ ----------
  const moodOf = (s, id) => s.mood[id] ?? 60, addMood = (s, id, n) => { s.mood[id] = Math.max(20, Math.min(100, moodOf(s, id) + n)); }, bondOf = (s, id) => s.bond[id] || 0, addBond = (s, id, n) => { s.bond[id] = bondOf(s, id) + n; };
  const roomPrice = (s, k) => { const o = D.OFFICE[k], n = s.rooms[k] || 0; return n >= o.max ? 0 : Math.round(o.base * 1.7 ** (k === 'lobby' ? n - 1 : n) / 10) * 10; };
  function build(s, k, now) { if (!D.OFFICE[k]) return false; const p = roomPrice(s, k); if (!p || s.money < p) return false; if (k === 'ghost') settle(s, now); s.money -= p; s.rooms[k] = (s.rooms[k] || 0) + 1; return true; }
  const working = s => [...s.hired].sort((a, b) => moodOf(s, b) - moodOf(s, a)).slice(0, (s.rooms.ghost || 0) * 2);
  const perHour = s => Math.round(working(s).reduce((a, id) => a + D.RATE * (.5 + moodOf(s, id) / 200) * (1 + Math.min(10, bondOf(s, id)) * .05), 0));
  const waiting = (s, now) => !s.at || now < s.at ? 0 : Math.floor(Math.min(D.CAP, (now - s.at) / 36e5) * perHour(s));
  function settle(s, now) { const n = waiting(s, now), h = s.at && now > s.at ? (now - s.at) / 36e5 : 0; s.money += n; if (h > 1) for (const id of s.hired) s.mood[id] = Math.max(Math.min(40, moodOf(s, id)), Math.round(moodOf(s, id) - h * 1.5)); if (n || !s.at || now < s.at || !working(s).length) s.at = now; return n; }
  // ดูแลผี: วันละ 1 ครั้งต่ออย่าง (คุย · ของโปรด) สนิทครบ 3 / 8 = เล่าความทรงจำ
  const cared = (s, id, day) => s.care[id] && s.care[id].d === day ? s.care[id] : { d: day };
  function care(s, id, what, day, good) {
    if (!s.hired.includes(id)) return false; const c = { ...cared(s, id, day) }; if (c[what] || (what === 'food' && s.money < 40)) return false;
    c[what] = 1; s.care[id] = c; if (what === 'food') { s.money -= 40; addMood(s, id, 25); addBond(s, id, 1); } else { addMood(s, id, good ? 15 : 4); if (good) addBond(s, id, 1); } return true;
  }
  const nextMem = (s, id) => { const n = s.mem[id] || 0; return n < 2 && bondOf(s, id) >= [3, 8][n] ? n : -1; };
  const applicant = s => { const a = D.APPLY.find(x => !s.staff.includes(x[0])); return a && s.jobs >= a[1] ? { id: a[0], price: a[2] } : null; };
  function recruit(s) { const a = applicant(s); if (!a || s.money < a.price) return false; s.money -= a.price; s.staff.push(a.id); return true; }
  const secret = s => s.staff.find(t => !s.told[t] && (s.with[t] || 0) >= D.WITH) || '';
  const dramaNow = s => s.jobs >= s.dramaAt ? D.DRAMA[s.drama % D.DRAMA.length] : null;
  function drama(s, i) { const e = dramaNow(s), a = e && e.a[i]; if (!a) return null; s.money = Math.max(0, s.money + (a[1].money || 0)); s.merit += a[1].merit || 0; if (a[1].mood) for (const id of s.hired) addMood(s, id, a[1].mood); s.drama++; s.dramaAt = s.jobs + 2; return a; }
  const buy = (save, g) => { const p = D.GEAR[g] && D.GEAR[g].price; if (!p || save.gear.includes(g) || save.money < p) return false; save.money -= p; save.gear.push(g); return true; };
  const R = { rng, pick, shuffle, caseOf, makeJob, answer, addHaunt, search, burn, judge, face, hit, choices, pay, offers, newSave, loadSave, finish, buy, CATS, MAXH, TEAM0, isQuick, quickId, effects, moodOf, bondOf, roomPrice, build, working, perHour, waiting, settle, cared, care, nextMem, applicant, recruit, secret, dramaNow, drama };
  if (typeof module === 'object') module.exports = R; else root.R = R;
})(typeof self === 'object' ? self : this);
