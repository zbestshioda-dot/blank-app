// ศึก: ตัวละครตีเอง ผู้เล่นกดจังหวะสำคัญ (GDD 6.1) · ไม่แตะหน้าจอ ส่งเหตุการณ์ผ่าน ev[]
(root => {
const N = typeof module !== 'undefined', D = N ? require('./data.js') : root.D, C = N ? require('./core.js') : root.C, pick = C.pick;
const T = C.TUNE = { foe: 1.25, lin: .1, hp: 1.9, atk: 1.35, beat: .7, ok: .17, boss1: .85, ease: { 6: .92, 7: .85, 8: .85 }, coin1: 1.5 }; // เพลเทส 27 ธ.ค.: boss1 = แม่ทัพบทที่ 1, ease = ทุกตัวในด่าน 7–9 อ่อนลง, coin1 = เบี้ยจากศึกด่าน 1–8
C.foePow = n => Math.pow(T.foe, n) * (1 + n * T.lin);
C.NEED = [340,690,700,1010,1580,1560,1760,2600,3570,6810]; // พลังที่ 'สู้เอง' ชนะราว 8/10 วัดจาก test/power.js
C.need = n => C.NEED[n];
C.stageInfo = n => ({ ch: Math.floor(n / 5), no: n % 5, boss: n % 5 === 4, name: `บทที่ ${Math.floor(n / 5) + 1} ด่าน ${n % 5 + 1}` });
C.foe = (id, ch) => id === 'BOSS' ? { hp: 1050, atk: 42, iv: 2, boss: 1, ...D.CH[ch].boss } : D.FOE[id];
C.fightCost = (s, n) => ({ rice: Math.round(12 + C.rate(s, 'field') * 90) });
C.winsLeft = s => Math.max(0, D.WINS - (s.did.spoil || 0));
// ของที่ได้ผูกกับกำลังผลิตของค่าย: ด่านใหม่ = 30 นาที ชนะซ้ำ = 4 นาที
C.reward = (s, n, first) => { const m = first ? 30 : 4, g = C.scale(s, { rice: m, wood: m, iron: m, herb: m, coin: m * (n < 8 ? T.coin1 : 1) }); g.scrap = Math.round((3 + n * .9) * (first ? 2 : 1)); g.cloth = Math.round((2 + n * .8) * (first ? 2 : 1)); if (first) g.honor = C.stageInfo(n).boss ? 40 : 12; return { g, xp: Math.round((12 + n * 6) * (first ? 2 : 1)) }; };
C.canSweep = (s, n) => (s.star[n] || 0) === 7;
C.sweep = (s, n) => { if (!C.canSweep(s, n)) return C.no('ได้ 3 ดาวก่อน จึงข้ามศึกได้'); if (!C.winsLeft(s)) return C.no('วันนี้เก็บของจากศึกครบแล้ว'); const c = C.fightCost(s, n); if (!C.can(s, c)) return C.no('ข้าวไม่พอออกศึก'); C.pay(s, c); const r = C.reward(s, n, false); C.gain(s, r.g); C.addXp(s, r.xp); C.count(s, 'win'); C.count(s, 'spoil'); return C.yes('', { r }); };
// ก่อนเข้าศึก: เจออะไร และควรพาใครไป
C.scout = n => { const ch = Math.floor(n / 5), ids = [...new Set(D.STAGE[n].w.flat())], l = ids.map(id => ({ id, n: C.foe(id, ch).n, tip: C.foe(id, ch).tip })), adv = ids.includes('shield') ? 'shoot' : ids.includes('horse') ? 'guard' : ids.includes('drum') || ids.includes('med') ? 'strike' : 'heal'; return { l, adv }; };

C.Battle = class {
  constructor(s, n) {
    Object.assign(this, { s, n, info: C.stageInfo(n), waves: D.STAGE[n].w, w: -1, t: 0, ev: [], over: null, buff: 0, buffV: 0, guard: 0, guardCd: 0, cheerCd: 6, petCd: 8, useCd: 0, focus: null, uid: 1, beat: null, chainT: 0, roarCd: 0 });
    this.st = { perf: 0, roar: 0, combo: 0, items: 0, down: 0, drum: 0, hitOpen: 0, block: 0, act: 0 };
    let ba = 1, bh = 1; for (const b of C.bonds(s.team)) { ba += D.BOND[b].atk; bh += D.BOND[b].hp; }
    const line = { guard: 0, strike: 1, shoot: 2, heal: 3 };
    this.A = [...s.team].sort((a, b) => line[D.H[a].role] - line[D.H[b].role]).map(id => { const x = C.stat(s, id), d = D.H[id], gf = C.gifts(s, id), hp = Math.round(x.hp * bh); return { u: this.uid++, side: 0, id, n: d.n, role: d.role, look: d.look, sk: d.sk, gf, hp, max: hp, atk: x.atk * ba, def: x.def, iv: x.iv, cd: C.rnd() * x.iv, en: 25 + (gf.includes('first') ? 45 : 0), sh: 0, stun: 0, taunt: 0, back: d.role === 'shoot' || d.role === 'heal' }; });
    this.next();
  }
  spawn(id) { const f = C.foe(id, this.info.ch), k = C.foePow(this.n) * (f.boss && this.n === 4 ? T.boss1 : T.ease[this.n] || 1), hp = Math.round(f.hp * k * T.hp); return { u: this.uid++, side: 1, id, n: f.n, look: f.look, f, boss: !!f.boss, hp, max: hp, atk: f.atk * k * T.atk, def: 10 + this.n * 1.4, iv: f.iv, cd: .8 + C.rnd() * f.iv, sh: 0, stun: 0, back: f.back, wind: 0, big: f.boss ? 7 : 0, aimT: 0, aim: null }; }
  next() { this.w++; this.E = this.waves[this.w].map(id => this.spawn(id)); this.focus = null; this.fell = 0; this.ev.push({ t: 'wave', w: this.w }); }
  live(a) { return a.filter(u => u.hp > 0); }
  hit(f, to, mul, o = {}) { if (!to || to.hp <= 0) return 0; const crit = !o.flat && C.rnd() < .1; let d = f.atk * mul * (100 / (100 + to.def)) * (.9 + C.rnd() * .2) * (crit ? 1.7 : 1) * (this.t > 90 ? 1 + (this.t - 90) / 45 : 1), sh = 0;
    if (f.side === 0) { if (this.buff > 0) d *= 1 + this.buffV; if (f.gf && f.gf.includes('hunt') && to.hp < to.max * .4) d *= 1.35; if (to.f && to.f.shield && !o.flat && f.role !== 'shoot' && !f.pet && !(to.stun > 0)) { d *= .35; sh = 1; this.st.block++; } }
    else { if (this.guard > 0) d *= .3; if (to.gf.includes('heart') && to.hp < to.max * .4) d *= .5; }
    d = Math.max(1, Math.round(d)); const ab = Math.min(to.sh, d); to.sh -= ab; to.hp -= d - ab; if (to.side === 0) to.en = Math.min(100, to.en + 2.5); this.ev.push({ t: 'hit', f, to, d, crit, sk: o.sk, sh, bl: to.side === 0 && this.guard > 0 });
    if (to.hp <= 0) { to.hp = 0; this.ev.push({ t: 'die', u: to }); if (this.focus === to) this.focus = null; if (to.side) { if (!this.fell && to.id === 'drum') this.st.drum = 1; this.fell++; } else this.st.down++; } return d; }
  aim() { const e = this.live(this.E); return this.focus && this.focus.hp > 0 ? this.focus : e.find(u => !u.back) || e[0]; }
  mend(u, v) { const g = Math.min(u.max - u.hp, Math.round(v)); if (g > 0 && u.hp > 0) { u.hp += g; this.ev.push({ t: 'heal', to: u, d: g }); } }
  stun(x, t) { if (!x || x.hp <= 0) return; x.stun = Math.max(x.stun, x.boss ? t / 2 : t); if (x.aimT > 0) { x.aimT = 0; x.cd = x.iv; } }
  fire(f, k, m) { const e = this.live(this.E), a = this.live(this.A), o = { sk: 1 };
    if (k === 'cleave') e.forEach(x => this.hit(f, x, m, o)); else if (k === 'charge') { const x = this.aim(); e.forEach(y => this.hit(f, y, 1.3, o)); this.stun(x, 2.5); }
    else if (k === 'strike') this.hit(f, this.aim(), m, o); else if (k === 'drain') { const d = this.hit(f, this.aim(), m, o); this.mend(f, d / 2); }
    else if (k === 'volley') for (let i = 0; i < 5; i++) { const x = this.live(this.E); if (x.length) this.hit(f, this.focus && i < 2 ? this.focus : pick(x), m, o); }
    else if (k === 'stun') { const x = this.aim(); this.hit(f, x, m, o); this.stun(x, 3); }
    else if (k === 'taunt') { f.sh += Math.round(f.max * m); f.taunt = 6; } else if (k === 'shield') a.forEach(x => { x.sh += Math.round(f.max * m); });
    else if (k === 'heal') a.forEach(x => this.mend(x, f.atk * m)); else if (k === 'rally') { this.buff = 8; this.buffV = Math.max(m, this.buffV); a.forEach(x => { if (x !== f) x.en = Math.min(100, x.en + 20); }); } }
  // ท่าไม้ตาย: ใช้ต่อกันภายใน 3 วินาที แรงขึ้น 25%
  skill(i) { const u = this.A[i]; if (this.over || this.gap > 0 || !u || u.hp <= 0 || u.en < 100 || u.stun > 0 || !this.live(this.E).length) return false; u.en = 0; const c = this.chainT > 0; if (c) this.st.combo++; const m = c ? 1.25 + (u.gf.includes('chain') ? .25 : 0) : 1; this.chainT = 3; this.st.act++; this.ev.push({ t: 'skill', u, n: u.sk.n, c }); this.fire(u, u.sk.k, u.sk.m * m); return true; }
  petGo() { const s = this.s, p = s.pets[s.pet]; if (this.over || !C.petReady(s) || this.petCd > 0 || !this.live(this.E).length) return false; const d = D.PET[s.pet], a = this.A.reduce((x, u) => x + u.atk, 0) / this.A.length; this.petCd = 20 / (1 + p.spd * .03); this.ev.push({ t: 'pet', k: s.pet, n: d.sk }); this.fire({ side: 0, pet: 1, atk: a * (.7 + p.pow * .04), def: 0 }, d.k, d.m); return true; }
  // โห่ร้องตามกลอง 4 จังหวะ: กดครั้งแรก = เริ่ม
  cheer() { if (this.over) return ''; const b = this.beat; if (!b) { if (this.cheerCd > 0) return ''; this.beat = { t: 0, hit: [0, 0, 0, 0], bad: 0 }; this.st.act++; this.ev.push({ t: 'beat0' }); return 'go'; }
    const i = Math.round(b.t / T.beat) - 1; if (i >= 0 && i < 4 && !b.hit[i] && Math.abs(b.t - (i + 1) * T.beat) <= T.ok) { b.hit[i] = 1; this.ev.push({ t: 'beat', ok: 1 }); return 'ok'; } b.bad++; this.ev.push({ t: 'beat', ok: 0 }); return 'bad'; }
  roar() { const b = this.beat, k = Math.max(0, b.hit.filter(Boolean).length - Math.floor(b.bad / 2)); this.beat = null; this.cheerCd = 18; if (k < 2) { this.ev.push({ t: 'roar', k }); return; } this.buff = 7; this.buffV = Math.max(this.buffV, [0, 0, .12, .2, .32][k]); for (const u of this.live(this.A)) { u.en = Math.min(100, u.en + [0, 0, 12, 22, 35][k]); if (k === 4 && u.gf.includes('roar')) this.mend(u, u.max * .25); } if (k === 4) this.st.roar++; this.ev.push({ t: 'roar', k }); }
  // ตั้งรับ: กันแรง 70% · กดช่วงท้ายของการเงื้อ = ตรงจังหวะ ศัตรูมึน
  brace() { if (this.over || this.guardCd > 0) return ''; this.guard = 1.2; this.guardCd = 4; this.st.act++; const w = this.E.filter(e => e.hp > 0 && (e.wind > 0 && e.wind <= .55 || e.aimT > 0 && e.aimT <= .55)); if (w.length) { this.st.perf++; w.forEach(e => { e.perf = 1; }); this.ev.push({ t: 'perfect' }); return 'perfect'; } this.ev.push({ t: 'brace' }); return 'ok'; }
  item(k) { const s = this.s; if (this.over || this.useCd > 0 || !s.use[k] || this.gap > 0) return false; if (k === 'potion') this.live(this.A).forEach(u => this.mend(u, u.max * .3)); else this.live(this.E).forEach(u => this.hit({ side: 0, atk: 95 * T.hp * C.foePow(this.n) }, u, 1, { sk: 1, flat: 1 })); s.use[k]--; this.useCd = 5; this.st.items++; this.st.act++; this.ev.push({ t: 'use', k }); return true; }
  after(e) { if (!e.perf) return; e.perf = 0; this.stun(e, e.boss ? 4 : 3); for (const u of this.live(this.A)) { u.en = Math.min(100, u.en + 10); if (u.gf.includes('counter')) this.hit(u, e, 1.8, { sk: 1 }); } }
  step(dt) { if (this.over) return; this.t += dt; for (const k of ['buff', 'guard', 'guardCd', 'petCd', 'useCd', 'cheerCd', 'chainT']) this[k] = Math.max(0, this[k] - dt); if (!this.buff) this.buffV = 0;
    if (this.beat) { this.beat.t += dt; if (this.beat.t > T.beat * 4 + .25) this.roar(); }
    if (this.gap > 0) { this.gap -= dt; if (this.gap <= 0) this.next(); return; }
    for (const u of this.A) { if (u.hp <= 0) continue; u.taunt = Math.max(0, u.taunt - dt); u.en = Math.min(100, u.en + 1.8 * dt); if (u.stun > 0) { u.stun -= dt; continue; } u.cd -= dt; if (u.cd > 0) continue; u.cd += u.iv; u.en = Math.min(100, u.en + 4.5);
      const hurt = u.role === 'heal' && this.live(this.A).filter(x => x.hp < x.max * .8).sort((a, b) => a.hp / a.max - b.hp / b.max)[0]; if (hurt) { this.ev.push({ t: 'act', u }); this.mend(hurt, u.atk * .9); } else this.hit(u, this.aim(), 1); }
    const drum = this.E.some(e => e.hp > 0 && e.f.drum && !(e.stun > 0)), guards = this.live(this.A).filter(u => u.role === 'guard'), dog = this.s.pet === 'dog' && C.petReady(this.s);
    for (const e of this.E) { if (e.hp <= 0) continue; if (e.stun > 0) { e.stun -= dt; continue; } const a = this.live(this.A); if (!a.length) break; const sp = drum && !e.f.drum ? dt * 1.5 : dt;
      if (e.boss) { if (e.p !== 2 && e.hp < e.max / 2) { e.p = 2; this.ev.push({ t: 'phase', u: e, k: e.f.p2 }); if (e.f.p2 === 'call') { this.E = this.E.filter(x => x.hp > 0); this.E.push(this.spawn('sword'), this.spawn('sword')); return; } }
        if (e.wind > 0) { e.wind -= dt; if (e.wind <= 0) { if (!this.guard) this.st.hitOpen++; this.ev.push({ t: 'smash', u: e }); a.forEach(x => this.hit(e, x, 1.9, { sk: 1 })); this.after(e); } continue; }
        e.big -= sp; if (e.big <= 0) { e.big = e.p === 2 && e.f.p2 === 'rage' ? 4.5 : 8; e.wind = 1.2; this.ev.push({ t: 'wind', u: e }); continue; } }
      if (e.aimT > 0) { e.aimT -= dt; if (e.aimT <= 0) { if (!this.guard) this.st.hitOpen++; const x = e.aim.hp > 0 ? e.aim : pick(a); this.ev.push({ t: 'shot', u: e, to: x }); this.hit(e, x, 3.2, { sk: 1 }); e.aim = null; e.cd = e.iv; this.after(e); } continue; }
      e.cd -= sp; if (e.cd > 0) continue; e.cd += e.iv;
      if (e.f.med) { const x = this.live(this.E).filter(y => y.hp < y.max).sort((p, q) => p.hp / p.max - q.hp / q.max)[0]; if (x) { this.ev.push({ t: 'act', u: e }); this.mend(x, x.max * (x.boss ? .025 : .08)); continue; } }
      if (e.f.gun) { e.aim = [...a].sort((p, q) => p.hp - q.hp)[0]; e.aimT = 2; this.ev.push({ t: 'wind', u: e, gun: 1 }); continue; }
      const tau = a.filter(x => x.taunt > 0), front = a.filter(x => !x.back), back = a.filter(x => x.back), jump = e.f.jump && guards.length < 2 && !dog;
      this.hit(e, tau.length ? pick(tau) : jump && back.length ? pick(back) : e.f.back ? pick(a) : guards.length && C.rnd() < .6 ? pick(guards) : front.length && C.rnd() < .75 ? pick(front) : pick(a), 1); }
    if (!this.live(this.A).length) return this.end(false); if (!this.live(this.E).length) { if (this.w + 1 >= this.waves.length) this.end(true); else this.gap = .9; } }
  // สู้เอง: เก่งราวผู้เล่นทั่วไป ไม่ตั้งรับตรงจังหวะ โห่ได้แค่ 2–3 จังหวะ
  auto() { if (!this.focus) this.focus = this.live(this.E).find(x => x.f.drum) || this.live(this.E).find(x => x.f.med) || null; const w = this.E.find(x => x.hp > 0 && (x.wind > .6 || x.aimT > .6 && x.aimT < 1.1)); if (w && !w.seenW) { w.seenW = 1; if (C.rnd() < .7) this.brace(); } this.E.forEach(x => { if (!(x.wind > 0) && !(x.aimT > 0)) x.seenW = 0; });
    this.A.forEach((u, i) => { if (u.en >= 100 && (u.sk.k !== 'heal' || this.live(this.A).some(x => x.hp < x.max * .75))) this.skill(i); }); this.petGo(); if (!this.beat && !this.cheerCd) this.cheer(); else if (this.beat) { const i = Math.round(this.beat.t / T.beat) - 1; if (i >= 0 && i < 3 && !this.beat.hit[i] && this.beat.t > (i + 1) * T.beat) this.beat.hit[i] = i < 2 || C.rnd() < .5 ? 1 : 0; } }
  cond() { const c = D.STAGE[this.n].c, x = this.st; return c.k === 'time' ? this.t <= c.v : c.k === 'noitem' ? !x.items : c.k === 'folk' ? this.A.filter(u => D.H[u.id].r === 1).length >= c.v : c.k === 'drum' ? !!x.drum : x[c.k] >= c.v; }
  end(win) { if (this.over) return; this.over = win ? 'win' : 'lose'; const s = this.s, first = win && this.n === s.stage; for (const id of s.team) if (s.heroes[id]) s.heroes[id].bond++; C.count(s, 'fight');
    if (win) { const star = 1 | (this.st.down ? 0 : 2) | (this.cond() ? 4 : 0), old = s.star[this.n] || 0; s.star[this.n] = old | star; const left = C.winsLeft(s), r = first || left ? C.reward(s, this.n, first) : { g: {}, xp: 0 }; C.gain(s, r.g); if (first) s.stage++; else if (left) C.count(s, 'spoil'); C.addXp(s, r.xp); C.count(s, 'win'); this.res = { ...r, first, star, nw: star & ~old, pets: C.openPets(s) }; }
    else { C.count(s, 'lose'); s.miss = s.miss && s.miss.n === this.n ? { n: this.n, k: s.miss.k + 1 } : { n: this.n, k: 1 }; const c = C.fightCost(s, this.n); C.gain(s, { rice: Math.floor(c.rice / 2) }); this.why = this.reason(); } this.ev.push({ t: 'over', win }); }
  // แพ้เพราะอะไร 1 ข้อ + ปุ่มพาไปแก้
  reason() { const s = this.s, t = s.team, r = x => t.filter(i => D.H[i].role === x).length, has = f => this.waves.flat().includes(f), low = C.power(s) < C.need(this.n) * .95, up = t.filter(i => s.heroes[i].lv < C.heroCap(s)).sort((x, y) => s.heroes[x].lv - s.heroes[y].lv)[0], pay = up && C.can(s, C.heroCost(s.heroes[up].lv));
    if (s.free10 && s.stage >= 2) return { t: 'คนยังน้อย ตีกลองเรียกคนฟรีได้อีก 10 ครั้ง', b: 'ไปตีกลอง', a: 'call' };
    if (t.length < 5 && Object.keys(s.heroes).length > t.length) return { t: `ทีมมีแค่ ${t.length} คน ยังลงได้อีก`, b: 'จัดทีม', a: 'team' };
    if (!r('heal') && Object.keys(s.heroes).some(i => D.H[i].role === 'heal')) return { t: 'ไม่มีหมอไปด้วย เลือดเลยหมดก่อน', b: 'พาหมอไป', a: 'team' };
    if (low && pay) return { t: `พลังยังน้อย ${D.H[up].n} อัปเลเวลได้เลย`, b: 'ไปอัปเลเวล', a: 'hero:' + up };
    const gap = low && C.gearGap(s); if (gap) return { t: `พลังยังน้อย ตี${D.I[gap.item].n}ให้${D.H[gap.id].n}ได้เลย ของครบแล้ว`, b: 'ไปตีของ', a: `forge:${gap.item}:${gap.id}` };
    if (low && up) { const x = C.lack(s, C.heroCost(s.heroes[up].lv)), sell = /เบี้ย/.test(x) && C.sellLeft(s); return { t: `พลังยังน้อย อัปนักรบต้องมี${x}เพิ่ม${sell ? ' ขายของเหลือให้พ่อค้าเร่ได้' : ''}`, b: sell ? 'ไปหาพ่อค้าเร่' : 'ไปดูของในค่าย', a: sell ? 'gate' : 'field' }; } if (low) return { t: 'เลเวลเต็มเพดานแล้ว ต้องขยายศาลาหรือตีของเพิ่ม', b: 'ไปขยายศาลา', a: 'hall' };
    if (!low && !s.opt.auto && s.miss.k >= 2) return { t: 'กดไม่ทันไม่เป็นไร เปิดสู้เองให้ทีมตั้งรับและใช้ท่าแทน ท่านยังกดเองแทรกได้', b: 'เปิดสู้เอง แล้วลองอีกครั้ง', a: 'auto' };
    if (this.st.hitOpen >= 2) return { t: `โดนท่าใหญ่เต็มๆ ${this.st.hitOpen} ครั้ง กดตั้งรับตอนมีคำว่า "ตั้งรับ!"`, b: 'ลองอีกครั้ง', a: 'war' };
    if (has('shield') && !r('shoot')) return { t: 'พลโล่กันดาบเราได้เกือบหมด ต้องมีสายยิง', b: 'พาสายยิงไป', a: 'team' };
    if (has('drum') && this.E.some(e => e.id === 'drum' && e.hp > 0)) return { t: 'มือกลองเร่งศัตรูทั้งกอง แตะชื่อมือกลองเพื่อรุมก่อน', b: 'ลองอีกครั้ง', a: 'war' };
    return { t: 'สูสีมาก ลองใช้ท่าไม้ตายต่อกันภายใน 3 วินาที', b: 'ลองอีกครั้ง', a: 'war' }; }
};
})(typeof window !== 'undefined' ? window : globalThis);
