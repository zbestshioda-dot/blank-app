// กติกาย่านแรก (ขั้น C): ต่อจาก ../sim.js (เดิน สู้ เสียง ผู้ติดเชื้อ) เพิ่มเวลา ร่างกาย ของ คราฟ ติดเชื้อ ที่พัก · ไม่มี DOM
// หน้าเว็บสั่งทุกอย่างผ่าน do({ c, … }) ช่องเดียว ขั้นออนไลน์จะส่งคำสั่งเดียวกันนี้ไปเซิร์ฟเวอร์
(root => {
const N = typeof module !== 'undefined', S = N ? require('../sim.js') : root.SIM, TMAP = N ? require('./map.js') : root.TMAP, X = N ? require('./items.js') : root.ITEMS, LF = N ? require('./life.js') : root.LIFE, SK = N ? require('./skills.js') : root.SKILL, BK = N ? require('./bike.js') : root.BIKE, FM = N ? require('./farm.js') : root.FARM, EL = N ? require('./elec.js') : root.ELEC, GN = N ? require('./gun.js') : root.GUN, KN = N ? require('./know.js') : root.KNOW, MT = N ? require('./motor.js') : root.MOTOR, BT = N ? require('./boat.js') : root.BOAT, TR = N ? require('./trait.js') : root.TRAIT, HN = N ? require('./hen.js') : root.HEN, VO = N ? require('./voice.js') : root.VOICE, FL = N ? require('./flood.js') : root.FLOOD, SR = N ? require('./serit.js') : root.SERIT, WD = N ? require('./ward.js') : root.WARD, SO = N ? require('./south.js') : root.SOUTH, LO = N ? require('./upper.js') : root.LOFT, CP = N ? require('./cop.js') : root.COP, SC = N ? require('./school.js') : root.SCHOOL, ES = N ? require('./estate.js') : root.ESTATE, FU = N ? require('./fuel.js') : root.FUEL, PY = N ? require('./paddy.js') : root.PADDY, WO = N ? require('./wound.js') : root.WOUND, FM2 = N ? require('./firm.js') : root.FIRM, KD = N ? require('./kinds.js') : root.KINDS, SY = N ? require('./sky.js') : root.SKY, SH = N ? require('./stash.js') : root.STASH, SU = N ? require('./solar.js') : root.SOLAR, SW = N ? require('./swim.js') : root.SWIM, DG = N ? require('./dog.js') : root.DOG, RL = N ? require('./relief.js') : root.RELIEF, FT = N ? require('./fort.js') : root.FORT, BU = N ? require('./build.js') : root.BUILD, PL = N ? require('./place.js') : root.PLACE, { Game, NOBODY, R, WEAPON, hyp, cl } = S, { DAY, I, WPN, WX, KIND, RCP, L, STORY } = X;
Object.assign(WEAPON, WPN); Object.assign(L, SO.LOOT, LO.LOOT, CP.LOOT, SC.LOOT, ES.LOOT, FU.LOOT, PY.LOOT); Object.assign(X.STORY, LO.STORY, CP.STORY, SC.STORY, ES.STORY, FU.STORY, PY.STORY); const wx = k => WPN[k] || WX[k] || {}, isW = k => I[k] && I[k].g === 'wpn';
const wt = k => I[k].w || .1; const T = { food: 2400, water: 1500, wake: 3600, bite: 30, cut: 600, batt: 1200, torch: 360, dayS: 10, hold: 1.9, find: 1, near: 42 };
const KEEP = ['sd', 't', 'ck', 'st', 'spk', 'rain', 'rainAt', 'rainEnd', 'power', 'tap', 'horde', 'hn', 'omen', 'things', 'piles', 'base', 'step1', 'lives', 'read', 'tid', 'serum', 'co', 'crewF', 'log', 'logN', 'rad', 'eveD', 'evt', 'pins', 'pinN', 'book', 'wheels', 'watts', 'arms', 'heat', 'motors', 'boats', 'spare', 'shelf', 'rec', 'birds', 'flock', 'carts', 'vo', 'sr', 'fd', 'fdd', 'wd', 'south', 'hard', 'tide', 'skyS', 'stash', 'kinds', 'panes', 'dog', 'sup', 'rests', 'loft', 'cop', 'sch', 'est', 'gs', 'pd'];
const RESTS = 3;
const GOALS = [['หาเป้กับอะไรไว้ป้องกันตัวในบ้าน', g => g.p.bag && g.p.ws.length > 1], ['ออกประตูหลัง ไปหาของกินบ้านอื่น', g => g.st.boxes >= 9 && g.foods(g.p) >= 3], ['เลือกบ้านเป็นที่พัก แล้วปักป้าย', g => g.base >= 0], ['ตอกไม้ปิดหน้าต่างที่พัก 2 บาน', g => g.m.doors.filter(d => d.win && d.b === g.base && d.bd > 0).length >= 2], ['เตรียมน้ำไว้ ก่อนก๊อกหยุดไหล', g => g.things.some(t => t.k === 'barrel') || g.stock('water') >= 5], ['ต้มแกงหม้อแรก', g => g.st.stew > 0], ['อยู่ให้ถึงวันที่ 7', g => g.day >= 7], ['ไปดูที่ศาลาประชาคม ว่าใครพูดในเสียงตามสาย', g => g.vo.k], [g => `ซ่อมลำโพงบนเสา ${VO.nFix(g)} จาก 4 ต้น ดูที่อยู่ในแผนที่`, g => VO.nFix(g) > 3], [VO.step, g => g.vo.win], ['อยู่ให้ถึงวันที่ 14', g => g.day >= 14], [WD.both, WD.over], ['อยู่ต่อไป', () => 0]];

const m1 = (g, p) => g.m.taps.find(t => hyp(t.x - p.x, t.y - p.y) < 1.7 && (t.k === 'tap' ? g.ck < g.tap : t.left > 0));
class Town extends Game {
  constructor(seed = 1, co = 0, o) { super(seed, co, TMAP.make); if (o) this.tune(o); }
  // แบบของเมือง เลือกครั้งเดียวตอนสร้าง (GDD 16.4 15.1) · hard 0 เดินเล่น 1 ปกติ 2 โหด · tide 0 ท่วมปกติ 1 ท่วมแค่ที่ต่ำ 2 ไม่ท่วม
  tune({ hard = 1, tide = 0 }) { if (this.ck) return; this.hard = [0, 1, 2].includes(hard) ? hard : 1; this.tide = [0, 1, 2].includes(tide) ? tide : 0; if (this.hard === 0) this.z = this.z.filter((z, i) => z.bag || i % 3); if (this.hard === 2) { const Z = this.m.zones, n = Math.round(this.z.length * .3); for (let i = 0; i < n; i++) { const [, x0, y0, x1, y1] = Z[Math.floor(this.rnd() * Z.length)]; this.drop1(x0, y0, x1, y1, this.m.start, 28); } } }
  init() {
    const m = this.m; this.lim = 90; this.ck = 0; this.hard = 1; this.tide = 0; this.skyS = this.sd % 1e6; this.skyN = null; this.stash = []; this.day0 = 1; this.st = { kills: 0, bottles: 0, speaker: 0, bites: 0, seen: 0, back: 0, boxes: 0, lured: 0, made: 0, stew: 0 };
    this.things = []; this.piles = []; this.birds = []; this.dog = null; this.base = -1; this.rests = []; this.sup = RL.fresh(this); this.step1 = 0; this.lives = 1; this.read = []; this.tid = 1; this.crewF = 1; this.log = []; this.logN = 0; this.gone = []; this.map = new Uint8Array(6144); this.got = 0; this.home = 0; this.rad = []; this.radT = 0; this.pins = []; this.pinN = 0; this.book = SK.LINE.map(() => 0); this.rec = []; this.eve = this.eveT = this.eveD = 0; this.evt = 70; this.siren = null; this.vo = VO.fresh(); this.sr = SR.fresh(); this.wd = WD.fresh(); this.cop = CP.fresh(); this.sch = SC.fresh(); this.est = ES.fresh(); this.gs = FU.fresh(); this.pd = PY.fresh(); this.fd = this.fdd = 0;
    this.spk = { on: 0, cd: 0, tick: 0 }; this.alarm = 0; this.rain = 0; this.fly = []; this.power = DAY * (6 + this.rnd() * 4); this.tap = DAY * (10 + this.rnd() * 4); this.rainAt = 500 + this.rnd() * 900; this.rainEnd = this.rainAt + 150 + this.rnd() * 250; this.horde = DAY * (5 + this.rnd() * 3); this.hn = 0; this.omen = 0;
    for (const t of m.taps) if (t.k === 'tap') t.gas = 6 + Math.floor(this.rnd() * 6);
    // ล็อกอะไรบ้าง
    for (const d of m.doors) { if (!d.out || d.b === m.home || d.b >= m.upper) continue; const shop = m.builds[d.b].t !== 'vihara' && !m.builds[d.b].wood; d.lock = this.rnd() < (d.win ? .6 : d.front ? shop ? .7 : .55 : .35) ? 1 : 0; if (!d.lock && !d.win && this.rnd() < .18) d.open = 1; }
    for (const b of m.boxes) if (b.loot === 'pots' && this.rnd() < .5) b.key = b.b;
    this.notes = m.builds.filter(b => b.story).map(b => { for (let r = 0; r < 9; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const x = b.x + (b.w >> 1) + i, y = b.y + (b.h >> 1) + j; if (!m.solid[y * m.W + x] && !this.doorAt(x, y)) return { x: x + .5, y: y + .5, s: b.story }; } }).concat(VO.notes(m));
    this.serum = m.boxes.filter(b => b.b >= 0 && ['clinic', 'drug'].includes(m.builds[b.b].loot) && 'cr'.includes(b.loot)).map(b => b.id)[Math.floor(this.rnd() * 3)];
    this.ps = [this.newP(0)]; this.p = this.ps[0];
    this.z = []; const s = m.start; for (const [n, x0, y0, x1, y1] of m.zones) for (let i = 0; i < n; i++) this.drop1(x0, y0, x1, y1, s, 16);
    for (const b of m.builds) { if (b.id === m.home || b.top) continue; const n = this.rnd() < (b.loot === 'temple' ? .15 : .5) ? 1 + (this.rnd() < .35 ? 1 : 0) : 0; for (let i = 0; i < n; i++) this.drop1(b.x + 1, b.y + 1, b.x + b.w - 2, b.y + b.h - 2, s, 0); }
    // รอบบ้านเราเบาบางกว่า ไกลออกไปค่อยแน่น: คนใหม่มีที่หัดก่อน
    this.z = this.z.filter(z => { const d = hyp(z.x - s.x, z.y - s.y); return this.rnd() > Math.max(.1, .78 * cl(1 - (d - 20) / 80, 0, 1)); });
    // ของตั้งต้นในบ้านเรา: พอให้เริ่มได้ทุกคน
    const H = m.boxes.filter(b => b.b === m.home), put = (l, a) => { const b = H.find(b => b.loot === l); b.items = a.map(([k, n = 1]) => this.mk(k, n)); }; put('c', [['school'], [this.rnd() < .5 ? 'bat' : 'broom'], ['cloth', 2], ['plaid'], ['cargo'], ['sneaker']]); put('k', [['can'], ['lighter'], ['hammer']]); put('f', [['water', 2], ['banana', 2]]); put('s', [['batt'], ['aid']]); BK.spawn(this, this.sd || 1); EL.cars(m, this.sd || 1); EL.spawn(this, this.sd || 1); GN.seed(this, this.sd || 1); KN.seed(this, this.sd || 1); MT.spawn(this, this.sd || 1); BT.spawn(this, this.sd || 1); BK.carts(this, this.sd || 1); HN.spawn(this); WD.seed(this); KD.seed(this, this.sd || 1); SH.seed(this, this.sd || 1); SU.spawn(this); DG.seed(this, this.sd || 1); LO.seed(this, this.sd || 1); this.heat = 0; CP.land(this); SC.land(this); ES.land(this); FU.land(this); PY.land(this); FM2.firm(this); CP.seed(this, 0, z => KD.turn(z, KD.GEAR)); SC.seed(this, this.sd || 1); ES.seed(this, this.sd || 1); FU.seed(this, this.sd || 1); PY.seed(this, this.sd || 1); FM2.settle(this);
  }
  drop1(x0, y0, x1, y1, s, far) { for (let k = 0; k < 60; k++) { const x = x0 + this.rnd() * (x1 - x0 + 1), y = y0 + this.rnd() * (y1 - y0 + 1); if (this.free(x, y, .32) && hyp(x - s.x, y - s.y) > far && !this.z.some(z => Math.abs(z.x - x) < 1.2 && Math.abs(z.y - y) < 1.2)) return this.addZ(x, y); } return null; }
  newP(id) { return { ...super.newP(id), inv: [], bag: '', outfit: 0, belt: [null, null, null, null], food: 80, water: 75, wake: 90, batt: 70, torch: 0, wound: 0, leg: 0, wnds: WO.bare(), ill: 0, inf: -1, hold: 0, where: '', since: 0, arm: 0, guard: 0, open: null, srch: 0, slp: 0, cough: 20, born: this.ck, kills: 0, w8: 0, cap: 8, zip: 0, joy: 0, read: [], drag: 0, out: 0, by: 0, mind: 80, wet: 0, gore: 0, chill: 0, meal: [], day: 0, td: LF.today(), diary: [], rt: 0, tuned: -1e9, seen: [], job: '', sk: SK.LINE.map(() => 0), ec: 1, hc: 1, soft: 1, see: null, wx: -1, bike: '', pas: 0, vel: 0, eng: 0, dash: null, crop: '', know: [], bks: {}, tore: {}, coat: 0, vest: 0, tr: [], gut: 9, sw: 0 }; }
  knows(r) { return KN.known(this, this.p, r); }
  skills(p) { return p.sk.map(SK.shown); }
  // สมุดวิชา: 1 จดได้ 2 อ่านได้ (หน้าเว็บตอนออนไลน์ได้ค่านี้จากเซิร์ฟเวอร์)
  bookOf(p) { return KN.book(this, p) | (SK.canWrite(p.sk, this.book) ? 1 : 0) | (SK.canRead(p.sk, this.book) ? 2 : 0); }
  // คนที่ออนไลน์อยู่ · มากคนขึ้น ผู้ติดเชื้อเพิ่ม (GDD 16.4) เพิ่มครั้งเดียวต่อขั้น เกิดไกลตาทุกคน
  get crew() { return Math.max(1, this.ps.filter(p => !p.away).length); }
  crewUp() { const n = this.crew, f = n < 2 ? 1 : n < 3 ? 1.25 : n < 5 ? 1.5 : 2; if (f <= this.crewF) return; let k = Math.round(115 * (f - this.crewF) * [.67, 1, 1.3][this.hard]); this.crewF = f; const Z = this.m.zones; for (let i = 0; i < 400 && k > 0; i++) { const [, x0, y0, x1, y1] = Z[Math.floor(this.rnd() * Z.length)], x = x0 + this.rnd() * (x1 - x0 + 1), y = y0 + this.rnd() * (y1 - y0 + 1); if (this.free(x, y, .32) && this.ps.every(p => hyp(p.x - x, p.y - y) > 32) && hyp(this.m.start.x - x, this.m.start.y - y) > 32) { this.addZ(x, y); k--; } } }
  // สมุดที่พัก: เรื่องที่คนไม่อยู่ควรรู้ [ลำดับ, วันที่, ใคร, เรื่อง, รายละเอียด]
  jot(id, k, x = '') { this.log.push([++this.logN, this.day, id, k, x]); if (this.log.length > 60) this.log.shift(); }
  placeOf(p) { const b = this.inside(p.x, p.y); return b >= 0 ? this.m.builds[b].n : 'ข้างนอก'; }
  emit(e) { super.emit(e); if (!this.co) return; const p = this.p; if (e.k === 'dead') this.jot(p.id, 'dead', this.placeOf(p)); else if (e.k === 'sign') this.jot(p.id, 'sign', this.placeOf(p)); else if (e.k === 'made' && !this.log.some(l => l[3] === 'made' && l[4] === e.n)) this.jot(p.id, 'made', e.n); else if (e.k === 'power' || e.k === 'tapoff' || e.k === 'omen') this.jot(-1, e.k); }
  notesOf(p) { return this.co ? p.read : this.read; }

  // ---------- เวลา ----------
  get day() { return Math.floor(this.ck / DAY) + 1; }
  get lit() { const t = this.ck % DAY; return t < 1920 ? 1 : t < 2130 ? 1 - (t - 1920) / 210 : t < 2730 ? 0 : (t - 2730) / 150; } // 1 กลางวัน 0 กลางคืน
  get on1() { return this.ck < this.power; }
  // อาคารนี้มีไฟใช้ไหม: ไฟเมืองยังอยู่ หรือต่อเครื่องปั่นไฟไว้
  // w = กินไฟกี่หน่วย: แผงโซลาร์ให้ได้น้อยกว่าเครื่องปั่นไฟ
  // ห้องชั้นบนของห้องแถว = บ้านหลังเดียวกับชั้นล่าง (ไฟ ที่พัก)
  root(b) { return LO.root(this.m, b); }
  skiff(s) { return BT.skiff(this, s); } lv(x, y) { return FL.deep(this, x, y); }
  noise(x, y, r, src, lure, foot) { const n = super.noise(x, y, r, src, lure, foot); if (y >= this.m.town) LO.below(this, x, y, r, src, lure, (...a) => super.noise(...a)); return n; }
  hot(b, w = 1) { b = this.root(b); return this.on1 || EL.live(this, b) || SU.live(this, b, w); }
  get hall() { return this.inside(this.m.ctrl.x, this.m.ctrl.y); }
  get goalT() { const t = GOALS[this.step1][0]; return VO.goal(this) || SR.goal(this) || WD.goal(this) || (typeof t === 'function' ? t(this) : t); }
  get horn() { return VO.horn(this); }
  // แสงตรงที่ยืน: ในโรงพยาบาลมืดทั้งวันจนกว่าจะมีไฟ
  litAt(x, y) { return WD.lit(this, x, y); }
  armor(z, gun) { return KD.armor(z, gun); }
  zstep(z, dt) { KD.step(this, z, dt, () => super.zstep(z, dt)); }
  sight(p) { return SY.sight(this, p, this.sight0(p)) * PY.hide(this, p); }
  sight0(p) { const l = this.litAt(p.x, p.y), d = R.night + (T.dayS - R.night) * l; return p.light || p.torch > 0 || p.eng && l < .6 ? Math.max(14 - 2 * l, d) : this.lamp(p.x, p.y) ? Math.max(R.lamp, d) : d; }
  lamp(x, y) { if (this.litAt(x, y) > .4) return false; if (WD.lights(this).concat(FU.lights(this)).some(l => hyp(l.x - x, l.y - y) < l.r * .75)) return true; if (this.on1) for (const l of this.m.lamps) if (Math.abs(l.x - x) < 6 && hyp(l.x - x, l.y - y) < l.r * .75) return true; return this.things.some(t => t.on && (t.k === 'lamp' && hyp(t.x - x, t.y - y) < 4 || t.k === 'light' && hyp(t.x - x, t.y - y) < 5.5 && this.hot(this.inside(t.x, t.y)))); }

  // ---------- รถ ----------
  motor(p) { const q = p.bike && this.piles.find(q => q.id === p.bike); return q && q.bike > 1 ? q : null; }
  // รถเข็นที่กำลังเข็นอยู่ · ความเร็วตามของในคัน
  cart(p) { const q = p.bike && this.piles.find(q => q.id === p.bike); return q && q.bike < 1 ? q : null; }
  haste(q) { return BK.pace(q, wt); }
  drive(q, dt, i, l) { return (BT.is(q) ? BT : MT).drive(this, this.p, q, dt, i, l); }
  scar(p, q, v) { (BT.is(q) ? BT : MT).scar(this, p, q, v); }
  // นั่งอยู่ในรถ ทำอย่างอื่นไม่ได้ (ท้ายกระบะทำได้) · ในห้องคนขับกระบะ
  tied(p) { return !!p.bike && !(p.pas > 1); }
  cab(p) { const q = p.bike && p.pas < 2 && this.motor(p); return !!q && q.bike === 3; }
  // อยู่บนเรือลำไหน
  boat(p) { const q = p.bike && this.motor(p); return BT.is(q) ? q : null; }
  // กระบะที่จอดอยู่กับเล้าไก่เดินทะลุไม่ได้
  bump1(o, x, y) { return this.piles.some(q => q.bike === 3 && q.by < 0 && Math.abs(q.x - x) < 3 && Math.abs(q.y - y) < 3 && BK.gap(q, x, y) < .2 && BK.gap(q, x, y) < BK.gap(q, o.x, o.y) - 1e-6) || this.things.some(t => t.k === 'coop' && Math.abs(t.x - x) < .95 && Math.abs(t.y - y) < .85 && hyp(t.x - x, t.y - y) < hyp(t.x - o.x, t.y - o.y) - 1e-6); }
  // ปั่นเข้าในบ้านไม่ได้
  move(o, dx, dy, r) { if (!o.bike || o.inv && this.cart(o)) { if (!o.inv) return super.move(o, dx, dy, r); let ok = 0; if (dx && !this.bump1(o, o.x + dx, o.y)) ok = super.move(o, dx, 0, r); if (dy && !this.bump1(o, o.x, o.y + dy)) ok = super.move(o, 0, dy, r) || ok; return ok; } let ok = 0; if (dx && this.inside(o.x + dx, o.y) < 0) ok = super.move(o, dx, 0, r); if (dy && this.inside(o.x, o.y + dy) < 0) ok = super.move(o, 0, dy, r) || ok; return ok; }
  // ---------- ประตูกับหน้าต่าง ----------
  wall(x, y) { return this.doorAt(x, y) || FT.at(this, x, y); }
  shut(x, y) { const d = this.doorAt(x, y); return d ? d.bd > 0 || !d.open && !d.broken : !!FT.at(this, x, y); }
  opaque(x, y) { const { W, H } = this.m; if (x < 0 || y < 0 || x >= W || y >= H) return true; const s = this.m.solid[y * W + x]; if (s === 1 || s === 4) return true; const d = this.doorAt(x, y); return d ? d.win || d.cell ? d.bd > 1 || !!d.cur : d.bd > 0 || !d.open && !d.broken : !!FT.at(this, x, y); }
  broke(d) { if (FT.BAR[d.k]) return FT.fallen(this, d); d.bd = d.br = d.pl = 0; if (d.win) this.emit({ k: 'glass', x: d.x + .5, y: d.y + .5 }); }
  // รุมประตู (GDD 12.2): ตัวที่ยืนเบียดอยู่ข้างๆ ช่วยทุบด้วย · ตัวเดียวทุบ 6 วินาทีแล้วเลิก สองตัวขึ้นไปทุบจนพัง · คืนตอนจบปรับความยากไว้แล้ว ใช้แบบเดิม
  get rush() { return !(this.vo.on || this.sr.on || this.wd.on); }
  strike(z, dr, X, Y, dt, help) { if (dr.key && dr.lock && !dr.wood) return CP.rattle(this, z, dr, dt); const h = this.hit1 = (this.hit1 || []).filter(h => this.t - h.t < .6), o = h.find(h => h.d === dr) || (h.push({ d: dr, X, Y, t: this.t, at: -1, n: 0, m: 0 }), h[h.length - 1]); if (!help) { o.t = this.t; o.who = z.id; } if (o.at !== this.t) { o.at = this.t; o.m = o.n; o.n = 0; } o.n++; if (this.rush && Math.max(o.n, o.m) > 1) z.stuck = 0; super.strike(z, dr, X, Y, dt); }
  knock(x, y, id) { this.noise(x, y, R.bash, id, 0, this.rush ? 2 : 0); }
  inside(x, y) { x = Math.floor(x); y = Math.floor(y); if ((this.m.floor[y * this.m.W + x] || '')[0] !== 't') return -1; for (const b of this.m.builds) if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return b.id; return -1; }
  sealed(b) { return !this.m.doors.some(d => d.b === b && d.out && (d.open || d.broken) && !(d.bd > 0)); }
  dark(b) { return !this.m.doors.some(d => d.b === b && d.out && (d.win ? !d.cur && d.bd < 3 : (d.open || d.broken) && !(d.bd > 0))); }
  // เดินหาเสียง: ใช้แผนที่ทางเดินใบเดียวกันทั้งฝูงจนกว่าจะใกล้
  way(o, tx, ty) { if (o.st === 'inv' && o.sx != null && Math.abs(o.x - tx) + Math.abs(o.y - ty) > 7) { tx = o.sx; ty = o.sy; } const b = BT.across(this.m, o, tx, ty); return b === 0 ? null : b ? super.way(o, b[0], b[1]) : super.way(o, tx, ty); }

  // ---------- ของ ----------
  mk(k, n = 1, t) { const e = { k, n }; if (isW(k)) { e.hp = WEAPON[k].max; e.n = 1; } if (I[k].fresh) e.t = t ?? this.ck; return e; }
  rot(e) { const f = I[e.k].fresh; if (!f) return 0; const a = ((e.fr != null ? e.fr + (this.ck - e.fr) * .25 : this.ck) - e.t) / (f * DAY); return a < .5 ? 0 : a < 1 ? 1 : a < 1.6 ? 2 : 3; } // สด เริ่มไม่สด บูด เน่า
  put(L, e) { if (!isW(e.k)) for (const q of L) if (q.k === e.k && q.b === e.b && (e.t == null || Math.abs(q.t - e.t) < DAY / 3)) { q.n += e.n; return q; } L.push(e); return e; }
  has(p, k) { let n = 0; for (const e of p.inv) if (e.k === k) n += e.n; return n; }
  lose(p, k, n = 1) { for (const e of p.inv) if (e.k === k && n > 0) { const q = Math.min(n, e.n); e.n -= q; n -= q; } p.inv = p.inv.filter(e => e.n > 0); this.tidy(p); return n <= 0; }
  gain(p, e) { if (isW(e.k) && p.ws.length < 4 && !(p.arm && wx(e.k).two)) { p.ws.push({ k: e.k, hp: e.hp, cap: e.cap }); if (!GN.is(p.ws[p.w].k) && WEAPON[e.k].d > WEAPON[p.ws[p.w].k].d) p.w = p.ws.length - 1; } else if (I[e.k].cap && I[e.k].cap > (p.bag ? I[p.bag].cap : 0)) { if (p.bag) this.put(p.inv, this.mk(p.bag)); p.bag = e.k; if (e.n > 1) this.put(p.inv, { ...e, n: e.n - 1 }); } else this.put(p.inv, e); this.tidy(p); }
  tidy(p) { let w = 0; for (const e of p.inv) w += I[e.k].w * e.n; for (const e of p.ws) if (I[e.k]) w += I[e.k].w; for (let i = 0; i < X.WEAR.length; i++) {
      const k = X.worn(p, i);
      if (k) w += I[k].w;
    }
    if (p.vest) w += CP.KG;
    p.w8 = w; p.cap = 8 + (p.bag ? I[p.bag].cap : 0) - (p.food < 25 ? 2 : 0) - WO.load(p) + SK.carry(p); const r = w / p.cap; p.slow = (r > 1 ? Math.max(.45, 1 - (r - 1) * 1.3) : 1) * (p.leg > 0 ? p.leg > 2 ? .7 : .9 : 1) * WO.legs(p); p.norun = r > 1.3 || p.leg > 2 ? 1 : 0; p.bottle = this.has(p, 'bottle') + this.has(p, 'rattle'); p.aid = this.has(p, 'aid'); }
  foods(p) { return p.inv.reduce((a, e) => a + (I[e.k].g === 'food' ? e.n : 0), 0); }
  stock(k) { let n = this.has(this.p, k); for (const b of this.m.boxes) if (this.root(b.b) === this.base && b.items) for (const e of b.items) if (e.k === k) n += e.n; return n; }
  // ที่ของเรา: ที่พักหลัก หรือจุดพักย่อย (ไม่เกิน 3)
  ours(b) { b = this.root(b); return b >= 0 && (b === this.base || this.rests.includes(b)); }
  bx(id) { return typeof id === 'number' ? this.m.boxes[id] : this.piles.find(q => q.id === id); }
  pile(x, y, L) { const o = { id: 'p' + this.tid++, x, y, items: L, n: 999 }; this.piles.push(o); if (this.piles.length > 60) this.piles.splice(this.piles.findIndex(q => !q.bike && !q.keep), 1); return o; }
  drop(p, e) { const s = this.boat(p); if (s) { s.items.push(e); return; } if (HN.live(e.k)) { HN.loose(this, p.x, p.y, [e]); return; } const q = this.piles.find(q => !q.bike && hyp(q.x - p.x, q.y - p.y) < 1.3) || this.pile(p.x, p.y, []); this.put(q.items, e); }
  // เปิดตู้ครั้งแรกจึงสุ่มของ จำนวนตามคนในโลก
  roll(b) {
    const s = b.b >= 0 ? this.m.builds[b.b].loot : '', q = L[s + '.' + b.loot] || L[b.loot], mul = (this.crew > 4 ? 1.5 : this.crew > 2 ? 1 : .8) * [1.3, 1, .7][this.hard]; b.items = []; let n = q.n[0] + Math.floor(this.rnd() * (q.n[1] - q.n[0] + 1)); n = Math.floor(n * mul + this.rnd()); if (n < q.n[0] && this.rnd() < .7) n = q.n[0]; const sum = q.of.reduce((a, e) => a + e[1], 0);
    const old = b.loot === 'f' ? Math.max(0, this.ck - this.power) + Math.min(this.ck, this.power) * .25 : b.grow ? 0 : this.ck;
    for (let i = 0; i < n; i++) { let r = this.rnd() * sum; for (const [k, w, a = 1, z = a] of q.of) if ((r -= w) <= 0) { this.put(b.items, this.mk(k, a + Math.floor(this.rnd() * (z - a + 1)), this.ck - old)); break; } } if (b.key != null) b.items.unshift({ k: 'key', n: 1, b: b.key }); if (b.id === this.serum || b.b === this.m.lab && b.id === WD.vial(this)) b.items.push(this.mk('serum')); if (b.loot === 'f') b.cold = undefined; GN.stock(this, b); KN.stock(this, b); MT.stock(this, b);
    if (s === 'cloth' && ['h', 'r'].includes(b.loot)) {
      const racks = this.m.boxes.filter(o => o.b === b.b && ['h', 'r'].includes(o.loot));
      const slot = racks.findIndex(o => o.id === b.id);
      for (const k of X.WEAR[slot] || []) this.put(b.items, this.mk(k));
    }
  }

  // ---------- คำสั่ง ----------
  do(m) {
    const p = this.p; if (p.st) return 0; const e = m.i != null ? p.inv[m.i] : null; if (p.slp && m.c !== 'wake') p.slp = 0; if (p.sw > 0 && ['put', 'drop', 'dropw', 'ditch', 'use', 'quick', 'craft', 'use2', 'sign', 'cut', 'unwear'].includes(m.c)) return this.no('ว่ายน้ำอยู่ ขึ้นฝั่งก่อน');
    switch (m.c) {
      case 'close': p.open = null; return 1;
      case 'gas': case 'dent': { const q = this.bx(p.open); return q && q.bike > 1 && (q.by < 0 || BT.is(q)) && !p.act && !p.grabs.length ? (BT.is(q) ? BT : MT).start(this, p, q, m.c) || 0 : 0; }
      case 'take': { const b = this.bx(p.open), q = b && b.items && b.items[m.n]; if (!q || m.n >= b.n) return 0; this.grab1(p, b, m.n); return 1; }
      case 'all': { const b = this.bx(p.open); if (!b || !b.items) return 0; for (let i = Math.min(b.n, b.items.length) - 1; i >= 0; i--) this.grab1(p, b, i); return 1; }
      case 'put': { const b = this.bx(p.open); if (!e || !b || !b.items) return 0; if (HN.live(e.k) && !b.bike) return this.no('ไก่อยู่ในนี้ไม่ได้ ปล่อยลงพื้นหรือใส่รถแทน'); const n = Math.min(m.one ? 1 : e.n, BK.fits(b, e.k, wt)); if (!n) return this.no(BK.CLASS[b.bike].name + 'รับได้ ' + BK.CLASS[b.bike].load + ' กก.'); const q = { ...e, n }; e.n -= n; p.inv = p.inv.filter(x => x.n > 0); if (b.loot === 'f' && q.t != null && this.hot(b.b, 3)) q.fr = this.ck; b.n = Math.max(b.n, b.items.length) + 1; this.put(b.items, q); this.tidy(p); return 1; }
      case 'stash': { const b = this.bx(p.open), L = p.inv.filter(x => I[x.k].g === 'mat'); if (!b || !b.items || !L.length) return 0; if (b.bike) { let any = 0; for (const x of L) { const n = Math.min(x.n, BK.fits(b, x.k, wt)); if (n) { any = 1; x.n -= n; this.put(b.items, { ...x, n }); } } p.inv = p.inv.filter(x => x.n > 0); this.tidy(p); return any || this.no(BK.CLASS[b.bike].name + 'รับได้ ' + BK.CLASS[b.bike].load + ' กก.'); } p.inv = p.inv.filter(x => !L.includes(x)); b.n = Math.max(b.n, b.items.length) + L.length; for (const x of L) this.put(b.items, x); this.tidy(p); return 1; }
      // ขนทีเดียวทั้งตู้: ตู้ที่เปิดอยู่ กับรถเข็น กระบะ หรือเรือที่จอดข้างๆ
      case 'haul': case 'unhaul': { const b = this.bx(p.open), q = this.van(p); return b && b.items && q && !p.act ? m.c === 'haul' ? this.shift(p, b, q) : this.shift(p, q, b) : 0; }
      case 'drop': if (!e) return 0; p.inv.splice(m.i, 1); this.drop(p, e); this.tidy(p); return 1;
      case 'dropw': { const w = p.ws[m.i]; if (!w || !I[w.k]) return 0; const b = this.bx(p.open); if (b && b.bike && !BK.fits(b, w.k, wt)) return this.no(BK.CLASS[b.bike].name + 'รับได้ ' + BK.CLASS[b.bike].load + ' กก.'); p.ws.splice(m.i, 1); p.w = 0; const q = { k: w.k, n: 1, hp: w.hp, cap: w.cap }; if (b && b.items) { b.n = Math.max(b.n, b.items.length) + 1; b.items.push(q); } else this.drop(p, q); this.tidy(p); return 1; }
      case 'arm': if (p.ws[m.i]) p.w = m.i; return 1;
      case 'ditch': if (!p.inv.length && !p.bag) return 0; { const L = HN.loose(this, p.x, p.y, p.inv); if (p.bag) L.push(this.mk(p.bag)); if (L.length) this.pile(p.x, p.y, L).mine = 1; p.inv = []; p.bag = ''; this.tidy(p); this.emit({ k: 'ditch' }); } return 1;
      case 'belt': p.belt[m.s] = m.k || null; return 1;
      case 'unwear': {
        if (p.act || p.grabs.length) return 0;
        if ((m.k === 'coat' || m.k === 'vest') && p[m.k]) p[m.k] = 0;
        else {
          const d = I[m.k];
          if (d?.g !== 'wear' || X.worn(p, d.slot) !== m.k) return 0;
          p.outfit &= ~(3 << (2 * d.slot));
        }
        this.put(p.inv, this.mk(m.k));
        this.tidy(p);
        return 1;
      }
      case 'use': return e ? this.eat(p, e, Number.isInteger(m.at) ? m.at : -1) : 0;
      case 'quick': { const k = p.belt[m.s], q = k && p.inv.find(x => x.k === k); return q ? this.eat(p, q) : 0; }
      case 'craft': { const r = RCP.find(r => r.id === m.id); if (p.bike) return this.no('จอดรถก่อน'); if (!r || p.act || p.grabs.length || !this.can(r).ok) return 0; p.act = { k: 'craft', t: 0, d: r.t, r: r.id, tick: 0 }; return 1; }
      case 'use2': return this.use2();
      // แปะโน้ตตรงที่ยืน: ในที่พักลงสมุดด้วย ที่อื่นต้องเดินมาอ่าน
      case 'pin': { if (!m.s || p.grabs.length) return 0; const b = this.inside(p.x, p.y), L = this.pins.filter(q => q.by === p.id); if (L.length >= 8) this.pins.splice(this.pins.indexOf(L[0]), 1); this.pins.push({ id: ++this.pinN, x: p.x, y: p.y, by: p.id, d: this.day, s: m.s }); p.seen.push(this.pinN); if (b >= 0 && b === this.base) this.jot(p.id, 'pin', m.s); this.emit({ k: 'pinned' }); return 1; }
      case 'unpin': { const i = this.pins.findIndex(q => q.id === m.id && hyp(q.x - p.x, q.y - p.y) < 2.5); if (i < 0) return 0; this.pins.splice(i, 1); return 1; }
      case 'sign': { const b = this.root(this.inside(p.x, p.y)); if (b < 0) return 0; if (this.m.builds[b].raft) return this.no('แพโคลงและเล็กเกินไป ตั้งเป็นที่พักไม่ได้'); if (this.base === b) return 0; const o = this.base; this.rests = this.rests.filter(q => q !== b); if (o >= 0 && this.rests.length < RESTS) this.rests.push(o); this.base = b; this.emit({ k: 'sign' }); return 1; }
      // จุดพักย่อย: นอน เก็บของ ใจฟื้น ไม่มีสมุดวิชา ฝูงไม่ตามมา · กดซ้ำ = เลิกใช้
      case 'rest': { const b = this.root(this.inside(p.x, p.y)); if (b < 0 || this.base < 0 || b === this.base) return 0; if (this.rests.includes(b)) { this.rests = this.rests.filter(q => q !== b); this.emit({ k: 'rest', a: 0 }); return 1; } if (this.m.builds[b].raft) return this.no('แพโคลงและเล็กเกินไป ใช้เป็นจุดพักไม่ได้'); if (this.rests.length >= RESTS) return this.no(`มีจุดพักย่อยครบ ${RESTS} แห่งแล้ว เลิกใช้ที่เก่าก่อน`); this.rests.push(b); this.emit({ k: 'rest', a: 1 }); return 1; }
      case 'cut': if (!this.canCut(p) || p.act) return 0; p.act = { k: 'cut', t: 0, d: 6 }; return 1;
      case 'wake': p.slp = 0; return 1;
      case 'job': return SK.pick(this, p, m.id); case 'trait': return SK.trait(this, p, m.L); case 'air': return p.act || p.grabs.length ? 0 : VO.open(this, p, m.s); case 'dial': return VO.dial(this, p, m.n); case 'sail': return p.act ? 0 : SR.sail(this, p); case 'fly': return p.act ? 0 : WD.fly(this, p);
      case 'bookw': case 'bookr': if (p.act || p.grabs.length || this.base < 0 || this.root(this.inside(p.x, p.y)) !== this.base || !(this.bookOf(p) & (m.c === 'bookw' ? 1 : 2))) return 0; p.act = { k: m.c, t: 0, d: 5 }; return 1;
    } return 0;
  }
  grab1(p, b, i) { const [e] = b.items.splice(i, 1); if (typeof b.id === 'number') b.n--; EL.thaw(this, e); this.gain(p, e); this.emit({ k: 'get', i: e.k, n: I[e.k].n, pickAngle: Math.atan2(b.y + (b.h || 0) / 2 - p.y, b.x + (b.w || 0) / 2 - p.x) }); if (typeof b.id !== 'number' && !b.bike && !b.items.length) { this.piles = this.piles.filter(q => q !== b); p.open = null; } }
  van(p) { const b = this.bx(p.open); return !b || b.bike ? null : this.piles.filter(q => q.bike && q.by < 0 && BK.gap(q, p.x, p.y) < 2.6 && this.clear(p.x, p.y, ...BK.touch(q, p.x, p.y))).sort((a, b) => BK.CLASS[b.bike].load - BK.CLASS[a.bike].load)[0] || null; }
  shift(p, a, b) {
    let k = 0; for (let i = (a.bike ? a.items.length : Math.min(a.n, a.items.length)) - 1; i >= 0; i--) { const e = a.items[i], n = HN.live(e.k) && !b.bike ? 0 : Math.min(e.n, BK.fits(b, e.k, wt)); if (!n) continue; const q = { ...e, n }; k += n; if ((e.n -= n) <= 0) { a.items.splice(i, 1); if (typeof a.id === 'number') a.n--; } EL.thaw(this, q); if (b.loot === 'f' && q.t != null && this.hot(b.b, 3)) q.fr = this.ck; if (!b.bike) b.n = Math.max(b.n, b.items.length) + 1; this.put(b.items, q); } if (!b.bike) b.n = Math.min(b.n, b.items.length);
    const v = b.bike ? b : a; v.u = 1; if (!a.bike && typeof a.id !== 'number' && !a.items.length) { this.piles = this.piles.filter(q => q !== a); p.open = null; } if (!k) return this.no(b.bike && a.n ? BK.CLASS[b.bike].name + 'รับได้ ' + BK.CLASS[b.bike].load + ' กก.' : 'ไม่มีของให้ขน'); this.emit({ k: 'place' }); return 1;
  }
  canCut(p) { return p.inf >= 0 && p.where === 'arm' && !p.arm && p.since < T.cut && (p.ws.some(w => wx(w.k).cut) || p.inv.some(e => wx(e.k).cut)) && this.has(p, 'aid'); }
  // กิน ดื่ม ใช้ วาง
  eat(p, e, at = -1) {
    const d = I[e.k], one = () => this.lose(p, e.k); if (p.act || p.grabs.length) return 0;
    if (d.g === 'wear') {
      const old = X.worn(p, d.slot), shift = 2 * d.slot;
      if (old === e.k) return this.no('ใส่อยู่แล้ว');
      one();
      if (old) this.put(p.inv, this.mk(old));
      p.outfit = (p.outfit & ~(3 << shift)) | (d.style << shift);
      this.tidy(p);
      return 1;
    }
    if (isW(e.k)) { if (p.arm && wx(e.k).two) return this.no('แขนข้างเดียวใช้อาวุธสองมือไม่ได้'); p.inv.splice(p.inv.indexOf(e), 1); if (p.ws.length > 3) { const o = p.ws.splice(p.w || 1, 1)[0]; this.put(p.inv, { k: o.k, n: 1, hp: o.hp, cap: o.cap }); } p.ws.push({ k: e.k, hp: e.hp, cap: e.cap }); p.w = p.ws.length - 1; this.tidy(p); return 1; }
    if (d.raw) return this.no('ต้องปรุงก่อน'); if (d.g === 'food' || d.g === 'drink' || d.g === 'med') { if ((e.k === 'aid' || e.k === 'kit') && p.hp >= 100 && WO.first(p, e.k) < 0 && !p.wound) return this.no('ยังไม่มีแผล'); WO.sync(p); if (e.k === 'splint' && WO.first(p, 'splint') < 0) return this.no('ไม่มีกระดูกตรงไหนต้องดาม'); if (e.k === 'alcohol' && WO.first(p, 'alcohol') < 0) return this.no('ไม่มีแผลที่ต้องล้าง'); p.act = { at, k: 'eat', t: 0, d: e.k === 'aid' || e.k === 'kit' ? 2 : e.k === 'splint' ? 4 : 1.5, i: e.k }; return 1; }
    if (e.k === 'cloth') { if (p.wet < 15) return this.no('ตัวแห้งอยู่ เก็บผ้าไว้ทำของ'); p.act = { k: 'eat', t: 0, d: 2, i: 'cloth' }; return 1; }
    // วิทยุสื่อสาร: กดใช้ = เปิดฟังว่ามีใครอยู่ไหม · ถ่าน 1 ก้อนใช้ได้ 20 ครั้ง
    if (e.k === 'comm') { if (!this.juice(p)) return 1; if (this.ck - p.tuned > DAY / 3) { p.tuned = this.ck; LF.feel(p, 8); } SR.hear(this); this.emit({ k: 'tune' }); return 1; }
    if (e.k === 'whistle') return SC.blow(this, p); if (e.k === 'batt') { p.batt = Math.min(100, p.batt + 70); one(); this.emit({ k: 'heal' }); return 1; } if (e.k === 'torch') { p.torch = T.torch; one(); return 1; } if (d.g === 'book') return KN.open(this, p, e); if (e.k === 'coat' || e.k === 'vest') { if (p[e.k]) return this.no('ใส่อยู่แล้ว'); p[e.k] = 1; one(); this.tidy(p); return 1; } if (e.k === 'guard') { p.guard = 3; one(); return 1; } if (d.cap) { const o = p.bag; one(); p.bag = e.k; if (o) this.put(p.inv, this.mk(o)); this.tidy(p); return 1; }
    if (HN.live(e.k)) { if (this.inside(p.x, p.y) >= 0) return this.no('พาออกไปปล่อยข้างนอก หรือใส่เล้า'); HN.put(this, e.k, p.x + Math.cos(p.a), p.y + Math.sin(p.a)); one(); return 1; }
    if (FT.is(e.k)) return FT.put(this, p, e);
    if (PL.OLD.includes(e.k)) { const { x, y, no } = PL.spot(this, p, e.k); if (no) return this.no(no); if (e.k === 'gen') { p.inv.splice(p.inv.indexOf(e), 1); this.tidy(p); } else one(); this.things.push({ id: this.tid++, k: e.k, x: x + .5, y: y + .5, n: e.k === 'spikes' ? 6 : 0, on: 1, cd: 0, left: e.k === 'lamp' ? DAY : 0, ...(e.k === 'plot' ? FM.fresh() : e.k === 'coop' ? HN.fresh() : e.k === 'gen' ? { n: e.fu || 0, on: 0, b: -1, fl: e.fl || 0, lq: 0 } : e.k === 'sun' ? SU.fresh() : {}) }); this.emit({ k: 'place' }); return 1; }
    if (['board', 'brace', 'curtain', 'plate'].includes(e.k)) return this.use2() || this.no('ไปยืนข้างประตูหรือหน้าต่าง'); if (e.k === 'net') return this.no('ใช้ที่ท่าน้ำ'); return this.no('เก็บไว้ทำอย่างอื่น');
  }
  no(n) { this.emit({ k: 'no', n }); return 0; }
  juice(p) { if (p.rt <= 0) { if (!this.has(p, 'batt')) { this.no('วิทยุไม่มีถ่าน'); return 0; } this.lose(p, 'batt'); p.rt = p.job === 'spark' ? 40 : 20; } p.rt--; return 1; }
  bandage() { const p = this.p, e = p.inv.find(e => e.k === 'aid'); if (e) this.eat(p, e); }
  give(k) { this.gain(this.p, this.mk(k)); }
  throwTo(d) { const p = this.p, r = this.has(p, 'rattle'); if (!p.bottle || p.bike || p.grabs.length) return; super.throwTo(d); this.fly[this.fly.length - 1].rt = r ? 1 : 0; this.lose(p, r ? 'rattle' : 'bottle'); }

  // ---------- คราฟ ----------
  // ของที่หยิบใช้ได้: ในตัว ตู้ที่เปิดแล้วและกองของในรัศมี 6 ช่อง
  pool() { const p = this.p, P = [p.inv]; for (const b of this.m.boxes) if (b.items && Math.abs(b.x - p.x) < 7 && Math.abs(b.y - p.y) < 7 && hyp(b.x + b.w / 2 - p.x, b.y + b.h / 2 - p.y) < 6.5) P.push(b.items.slice(0, b.n)); for (const q of this.piles) if (!(q.by >= 0) && hyp(q.x - p.x, q.y - p.y) < 6) P.push(q.items); return P; }
  stove() { const p = this.p; return this.m.taps.find(t => t.k === 'tap' && t.gas > 0 && hyp(t.x - p.x, t.y - p.y) < 3.2) || FT.hob(this, p); }
  count(k, P = this.pool()) { return (KIND[k] ? KIND[k].of : [k]).reduce((a, i) => a + P.reduce((b, L) => b + L.reduce((c, e) => c + (e.k === i && this.rot(e) < 2 ? e.n : 0), 0), 0) + this.p.ws.filter(w => w.k === i).length, 0); }
  can(r, P = this.pool()) {
    const p = this.p, cnt = k => this.count(k, P), miss = [], nm = k => (KIND[k] || I[k]).n;
    for (const k in r.in) { const h = cnt(k); if (h < r.in[k]) miss.push(nm(k) + (r.in[k] - h > 1 ? ' ' + (r.in[k] - h) : '')); } for (const k of r.has) if (!cnt(k)) miss.push(nm(k)); if (r.fire && !this.stove() && !(cnt('lighter') && cnt('plank') > (r.in.plank || 0))) miss.push('เตา');
    if (r.k === 'fix') { const w = this.weapon, M = WEAPON[w.k].max; if (!M || GN.is(w.k) || w.hp > (w.cap || M) * .7) miss.push('อาวุธที่ใกล้พัง'); } if (p.arm && wx(r.k).two) miss.push('แขนสองข้าง'); if (!this.knows(r)) miss.push('วิธีทำ'); return { ok: !miss.length, miss, n: miss.length };
  }
  // หน้าคราฟ: ทำได้ก่อน แล้วขาด 1 แล้วที่เหลือ
  recipes() { const P = this.pool(); return RCP.map(r => ({ r, ...this.can(r, P) })).sort((a, b) => a.n - b.n); }
  spend(k, n) { const p = this.p; for (const i of KIND[k] ? KIND[k].of : [k]) { for (const w of p.ws.filter(w => w.k === i)) if (n > 0) { p.ws.splice(p.ws.indexOf(w), 1); p.w = 0; n--; } const Ls = [p.inv, ...this.m.boxes.filter(b => b.items && hyp(b.x + b.w / 2 - p.x, b.y + b.h / 2 - p.y) < 6.5).map(b => b), ...this.piles.filter(q => !(q.by >= 0) && hyp(q.x - p.x, q.y - p.y) < 6)]; for (const o of Ls) { const A = Array.isArray(o) ? o : o.items; for (let j = 0; j < A.length && n > 0; j++) { const e = A[j]; if (e.k !== i || this.rot(e) > 1 || !Array.isArray(o) && j >= o.n) continue; const q = Math.min(n, e.n); e.n -= q; n -= q; if (I[i].back) this.put(p.inv, this.mk(I[i].back, q)); if (e.n <= 0) { A.splice(j--, 1); if (!Array.isArray(o) && typeof o.id === 'number') o.n--; } } } } }
  make(id) {
    const p = this.p, r = RCP.find(r => r.id === id); if (!this.can(r).ok) return; const st = r.fire && this.stove(); if (r.fire) { if (st) st[st.k === 'tap' ? 'gas' : 'n']--; else this.spend('plank', 1); }
    if (r.k === 'fix') { const w = this.weapon; w.cap = (w.cap || WEAPON[w.k].max) * (.8 + SK.lv(p, 'craft') * .015); w.hp = w.cap; } for (const k in r.in) this.spend(k, r.in[k]); if (r.k !== 'fix') { const back = I[r.k].back && r.id !== 'boil'; void back; if (r.k === 'water') this.lose(p, 'bottle'); this.gain(p, this.mk(r.k, r.n)); for (let i = 1; i < r.n && isW(r.k); i++) this.gain(p, this.mk(r.k)); const v = SK.kind(r) === 'cook' ? SK.lv(p, 'cook') : 0; if (v && this.rnd() < v * .04) this.gain(p, this.mk(r.k)); }
    this.st.made++; if (r.k === 'stew') this.st.stew++; if (r.smell) { const b = this.inside(p.x, p.y); this.quiet(p.x, p.y, b >= 0 && this.sealed(b) ? 5 : 15, 'smell'); } this.tidy(p); this.emit({ k: 'made', n: r.name, i: r.k }); SK.made(this, p, r);
    if (r.fire && p.hp > 20 && WO.luck(this, 5) < .05 - SK.lv(p, 'cook') * .005) { p.hp -= 3; this.emit({ k: 'burn', at: WO.hurt(this, p, WO.pick(this, p, WO.ARMS), 3) }); }
  }
  // สิ่งที่ดึงดูดแบบไม่มีเสียง: กลิ่น แสง
  quiet(x, y, r, src) { const n = this.ev.length; this.noise(x, y, r / (this.rain > .5 ? R.rainN : 1), src, 2); for (const e of this.ev.slice(n)) if (e.k === 'noise') e.mute = 1; }

  // ---------- สิ่งที่อยู่ใกล้มือ ----------
  near() {
    const p = this.p, m = this.m; if (p.st || p.slp) return null; if (p.sw > 0) { const q = this.piles.find(q => q.bike > 3 && BT.need(q).a === 'board' && BK.gap(q, p.x, p.y) < 1.1); return q ? { k: 'bike', x: p.x, y: p.y, n: BT.need(q).n, d: 0, o: q } : null; } if (p.bike && this.boat(p)) { const n = BT.menu(this, p, this.boat(p))[0]; return n ? { k: 'deck', x: p.x, y: p.y, n: n.n, d: 0, o: n } : null; } if (p.bike && this.cart(p)) { let b = null, bd = 1.7; for (const d of m.doors) if (!d.win && !d.open && !d.broken && !d.lock && !d.br && !(d.bd > 0)) { const q = hyp(d.x + .5 - p.x, d.y + .5 - p.y); if (q < bd) { bd = q; b = d; } } return b ? { k: 'door', x: b.x + .5, y: b.y + .5, n: 'เปิด' + b.name, d: 0, o: b } : { k: 'off', x: p.x, y: p.y, n: 'จอดรถเข็น', d: 0, o: null }; } if (p.bike) { const q = this.motor(p), a = q && !p.pas && !p.eng && p.dash && p.dash[0] > 0 && p.dash[1] > 0; return { k: a ? 'crank' : 'off', x: p.x, y: p.y, n: a ? 'สตาร์ทใหม่' : !q ? 'จอดจักรยาน' : p.pas ? 'ลงจากรถ' : 'จอด' + BK.CLASS[q.bike].n, d: 0, o: q }; } const c = [], add = (k, x, y, n, r, o, pen = 0) => { const d = hyp(x - p.x, y - p.y); if (d < r) c.push({ k, x, y, n, d: d + pen, o }); }, C = (o, r) => { const x = cl(p.x, o.x, o.x + o.w), y = cl(p.y, o.y, o.y + o.h); return hyp(x - p.x, y - p.y) < r ? [x, y] : null; };
    for (const q of this.ps) if (q.id !== p.id && q.st === 'down' && !q.away) add('help', q.x, q.y, 'ช่วยเพื่อนลุก', 1.7, q, -3); else if (q.id !== p.id && !q.st && !q.away && (q.act ? q.act.k === 'craft' : q.busy)) add('assist', q.x, q.y, 'ช่วยเพื่อนทำ', 1.6, q, -2);
    for (const b of m.boxes) { if (Math.abs(b.x - p.x) > 6 || Math.abs(b.y - p.y) > 6) continue; const h = C(b, 1.15); if (h && !(b.items && !b.items.length && !this.ours(b.b))) add('box', h[0], h[1], (b.items ? 'เปิด' : 'ค้น') + b.name, 2, b, this.ours(b.b) && !(b.items || []).length ? .5 : 0); }
    for (const q of this.piles) if (q.bike > 3) { if (BK.gap(q, p.x, p.y) < 1.5) { const [x, y] = BK.touch(q, p.x, p.y), n = BT.need(q), d = q.by >= 0; if (!d || BT.seat(this, q) && this.ps.some(o => o.id === q.by && !o.away)) add('bike', x, y, n.n, 2, q, d ? -.5 : .2); } } else if (q.bike > 1) { const s = BK.gap(q, p.x, p.y); if (s < (q.bike > 2 ? 1 : 1.5)) { const [x, y] = BK.touch(q, p.x, p.y); if (q.by < 0) add('bike', x, y, MT.need(q).n, 2, q, .2); else if (BK.room(this, q) && this.ps.some(o => o.id === q.by && !o.away)) add('bike', x, y, BK.CLASS[q.bike].up, 2, q, -.5); } } else if (q.bike) { if (q.by < 0) add('bike', q.x, q.y, q.fl & 1 ? 'ปะยาง' : q.fl ? 'ใส่โซ่' : q.bike < 1 ? 'เข็นรถเข็น' : 'ขี่จักรยาน', 1.5, q, .2); } else add('box', q.x, q.y, q.mine ? 'หยิบเป้คืน' : q.sup ? 'เปิดกล่องยังชีพ' : 'ดูของที่พื้น', 1.4, q, .1);
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const d = this.doorAt(Math.floor(p.x) + i, Math.floor(p.y) + j); if (!d) continue; const inn = this.inside(p.x, p.y) === d.b; if (d.win) { if (!d.broken || d.bd) add('win', d.x + .5, d.y + .5, d.bd ? 'งัดไม้ออก' : d.lock && !inn ? 'ทุบกระจก' : 'ปีนหน้าต่าง', 1.35, d, .55); } else if (d.bd > 0) add('unboard', d.x + .5, d.y + .5, 'งัดไม้ออก', 1.4, d, .9); else if (!d.broken) add('door', d.x + .5, d.y + .5, d.lock && d.key ? CP.label(this, p, d) : d.lock && !inn ? ES.key(this, p, d) || p.inv.some(e => e.k === 'key' && e.b === d.b) ? 'ไขกุญแจ' : 'งัด' + d.name : (d.open ? 'ปิด' : 'เปิด') + d.name, 1.5, d, .9); }
    for (const b of m.beds) add('bed', b.x, b.y, 'นอน', 1.9, b, .7); for (const t of this.things) { if (t.k === 'bedroll') add('bed', t.x, t.y, 'นอน', 1.3, t, .3); if (t.k === 'plot') { if (hyp(t.x - p.x, t.y - p.y) < 1.4) { const q = FM.need(this, p, t); add('plot', t.x, t.y, q.n, 1.4, t, q.a ? 0 : .5); } } if (t.k === 'coop' && hyp(t.x - p.x, t.y - p.y) < 1.6) { const q = HN.need(this, p, t); add('coop', t.x, t.y, q.n, 1.6, t, q.a ? 0 : .5); } if (t.k === 'barrel') add('barrel', t.x, t.y, t.n >= 1 ? 'ดื่มและเติมน้ำ' : 'ถังยังว่าง', 1.4, t); if (t.k === 'lamp') add('lampx', t.x, t.y, t.on ? 'ดับตะเกียง' : 'จุดตะเกียง', 1.2, t, .3); if (t.k === 'light') add('lampx', t.x, t.y, t.on ? 'ปิดไฟ' : 'เปิดไฟ', 1.2, t, .3); if (t.k === 'gen') add('gen', t.x, t.y, EL.need(this, p, t).n, 1.5, t); if (t.k === 'sun' && hyp(t.x - p.x, t.y - p.y) < 1.5) add('sun', t.x, t.y, SU.need(this, t).n, 1.5, t, SU.need(this, t).a ? 0 : .4); if (FT.is(t.k) && !BU.flat(t.k) && (!FT.BAR[t.k] || t.k === 'gate')) { const q = FT.need(this, t); add('fort', t.x, t.y, q.n, t.k === 'ftrap' ? 1.9 : 1.4, t, q.a ? t.k === 'ftrap' ? -.8 : .1 : .5); } } { const d = this.dog; if (d && Math.abs(d.x - p.x) < 2 && Math.abs(d.y - p.y) < 2) add('dog', d.x, d.y, DG.need(this, p, d).n, 1.5, d, .35); }
    for (const b of this.birds) if (Math.abs(b.x - p.x) < 2 && Math.abs(b.y - p.y) < 2) add('bird', b.x, b.y, 'จับไก่', 1.45, b, -1);
    for (const t of m.taps) if (t.k === 'tap' ? this.ck < this.tap : t.left > 0) add('tap', t.x, t.y, 'ดื่มและเติมน้ำ', 1.7, t, .45); for (const f of m.fish) if (f.n > 0) add('fish', f.x, f.y, this.has(p, 'net') ? 'ช้อนปลา' : 'ตักน้ำคลอง', 2, f);
    for (const n of this.pins) add('pin', n.x, n.y, 'อ่านโน้ต', 1.3, n, p.seen.includes(n.id) ? .8 : -.2); for (const n of this.notes) if (!this.notesOf(p).includes(n.s)) add('note', n.x, n.y, 'อ่าน', 1.4, n, -.3); for (const r of LF.radios(m)) if (Math.abs(r.x - p.x) < 4 && Math.abs(r.y - p.y) < 4 && !r.o.gone) add('radio', r.x, r.y, LF.airing(this, r) ? 'ปิดวิทยุ' : this.hot(r.b) ? 'เปิดวิทยุ' : 'ใส่ถ่านเปิดวิทยุ', 1.9, r, .5); VO.near(this, p, add); SR.near(this, p, add); WD.near(this, p, add); CP.near(this, p, add); SC.near(this, p, add); ES.near(this, p, add); FU.near(this, p, add); PY.near(this, p, add); add('pole', FL.POLE.x, FL.POLE.y, 'ดูเสาวัดน้ำ', 1.5, null, .5); if (!this.vo.on || this.vo.cut) add('ctrl', m.ctrl.x, m.ctrl.y, this.vo.cut ? 'เสียบสายกลับ' : !this.hot(this.hall) ? 'ไฟดับ เปิดไม่ได้' : this.spk.on > 0 ? 'เสียงกำลังดัง' : this.spk.cd > 0 ? 'รอเครื่องเย็น ' + Math.ceil(this.spk.cd) : 'เปิดเสียงตามสาย',this.vo.cut ? 2.2 : 1.7, null, this.vo.cut ? -2 : 0);
    return c.sort((a, b) => a.d - b.d)[0] || null;
  }
  // ปุ่มรอง: ตอกไม้ ค้ำ ม่าน ซ่อม แกะของ เก็บของที่วาง
  near2() {
    const p = this.p; if (p.st || p.slp || p.act || p.grabs.length || p.sw > 0) return null; if (p.bike && this.boat(p)) { const n = BT.menu(this, p, this.boat(p))[1]; return n ? { c: 'deck', n: n.n, o: n } : null; } if (p.bike) return p.pas > 1 ? GN.can(this, p) ? { c: 'load', n: 'บรรจุกระสุน', o: null } : null : ['crank', 'door'].includes(this.near().k) ? { c: 'off', n: this.motor(p) ? 'ลงจากรถ' : 'จอดรถเข็น', o: null } : null; if (p.drag) return { c: 'drag', n: 'ปล่อยเพื่อน', o: null }; for (const q of this.ps) if (q.id !== p.id && q.st === 'down' && !q.away && !q.by && hyp(q.x - p.x, q.y - p.y) < 1.5) return { c: 'drag', n: 'ลากเพื่อน', o: q }; if (GN.can(this, p)) return { c: 'load', n: 'บรรจุกระสุน', o: null }; if (this.vo.k && !this.vo.on && VO.desk(this, p)) return { c: 'desk', n: 'แผงควบคุม', o: null }; let b = null, bd = 1.5; for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const d = this.doorAt(Math.floor(p.x) + i, Math.floor(p.y) + j); if (!d) continue; const q = hyp(d.x + .5 - p.x, d.y + .5 - p.y); if (q < bd) { bd = q; b = d; } }
    const hit = this.tool('hit'), w = p.gore > 20 && m1(this, p); if (w) return { c: 'wash', n: 'ล้างเลือด', o: w }; if (b) { if (this.has(p, 'plate') && !b.win && !b.pl && !b.open && !b.broken) return { c: 'plate', n: 'เสริมเหล็กประตู', o: b }; if (this.has(p, 'board') && b.bd < 4 && (b.win || !b.open)) return { c: 'board', n: 'ตอกไม้ปิด ' + (b.bd + 1) + '/4', o: b }; if (this.has(p, 'brace') && !b.win && !b.br && !b.open && !b.broken) return { c: 'brace', n: 'ค้ำประตู', o: b }; if (this.has(p, 'curtain') && b.win && !b.cur) return { c: 'curtain', n: 'ติดม่าน', o: b }; if (hit && b.hp < b.max * .95 && this.has(p, 'nail') && !b.broken) return { c: 'mend', n: 'ซ่อม', o: b }; }
    { let q = null, d = 1.4; for (const t of this.things) if (t.k === 'plot') { const e = hyp(t.x - p.x, t.y - p.y); if (e < d) { d = e; q = t; } } const s = q && FM.second(this, p, q); if (s) return s; const h = this.things.find(t => t.k === 'coop' && hyp(t.x - p.x, t.y - p.y) < 1.6), H = h && HN.second(this, p, h); if (H) return H; const t = this.things.find(t => t.k === 'gen' && hyp(t.x - p.x, t.y - p.y) < 1.5), G = t && EL.second(this, p, t); if (G) return G; const u = this.things.find(t => t.k === 'sun' && hyp(t.x - p.x, t.y - p.y) < 1.5); if (u) return SU.second(u); const c = EL.car(this, p); if (c) return { c: 'siphon', n: 'ดูดน้ำมันใส่ขวด', o: c }; }
    { const F = FU.second(this, p) || PY.second(this, p) || FT.second(this, p, hit); if (F) return F; }
    for (const t of this.things) if (['bedroll', 'lamp', 'line', 'spikes', 'barrel', 'light'].includes(t.k) && hyp(t.x - p.x, t.y - p.y) < 1.2) return { c: 'pick', n: 'เก็บ' + I[t.k].n, o: t };
    { const q = this.piles.find(q => BK.free(q) && BK.gap(q, p.x, p.y) < (q.bike === 3 ? 1 : 1.5)); if (q) return p.open === q.id ? null : { c: 'basket', n: BK.CLASS[q.bike].box, o: q }; }
    { const d = this.dog, D = d && hyp(d.x - p.x, d.y - p.y) < 1.5 && DG.second(this, d); if (D) return D; }
    if (SW.edge(this, p)) return { c: 'swim', n: 'ว่ายน้ำ', o: null };
    if (p.mind < 88 && (p.mind < 50 || this.ours(this.inside(p.x, p.y)))) { const s = LF.seat(this, p); if (s) return { c: 'sit', n: 'นั่งพัก', o: s }; }
    { let q = null, d = 1.2; for (const t of this.things) if (t.k === 'stool' || PL.DECO[t.k]) { const e = hyp(t.x - p.x, t.y - p.y) + (t.k === 'rug' ? .4 : 0); if (e < d) { d = e; q = t; } } if (q) return { c: 'pick', n: 'เก็บ' + I[q.k].n, o: q }; }
    if (hit) { let q = null, qd = 1.1; for (const o of this.m.props) { if (Math.abs(o.x - p.x) > 5 || Math.abs(o.y - p.y) > 5 || !TEAR[o.k] || o.gone) continue; const d = hyp(cl(p.x, o.x, o.x + o.w) - p.x, cl(p.y, o.y, o.y + o.h) - p.y); if (d < qd) { qd = d; q = o; } } if (q && !(q.box != null && !((this.m.boxes[q.box].items || [1]).length === 0))) return { c: 'tear', n: 'แกะเอาไม้', o: q }; } return BU.last(this, p, hit);
  }
  tool(k) { const p = this.p; return p.ws.some(w => KIND[k].of.includes(w.k)) || p.inv.some(e => KIND[k].of.includes(e.k)); }
  // ลากคนล้ม: เดินช้าครึ่งหนึ่ง ฟาดไม่ได้ · ช่วยคราฟ: เร็วขึ้น 60%
  undrag(p) { for (const q of this.ps) if (q.by === p.id) q.by = 0; p.drag = 0; }
  crawl(dt, i) { const p = this.p, l = hyp(i.mx, i.my); if (p.by || l < .1) return; const k = .5 * dt / Math.max(1, l); this.move(p, i.mx * k, i.my * k, .3); p.a = Math.atan2(i.my, i.mx); p.walk += .5 * dt; }
  together(dt) {
    const p = this.p, c = p.act; if (p.drag) { const q = this.ps.find(q => q.id === p.drag); if (!q || q.st !== 'down' || q.away || p.grabs.length) this.undrag(p); else { const d = hyp(p.x - q.x, p.y - q.y); if (d > .8) this.move(q, (p.x - q.x) / d * (d - .8), (p.y - q.y) / d * (d - .8), .3); if (hyp(p.x - q.x, p.y - q.y) > 1.9) this.undrag(p); } }
    if (c && c.k === 'craft' && this.ps.some(q => q.act && q.act.k === 'assist' && q.act.o === p)) c.t += dt * .6;
    if (c && c.k === 'assist') { const o = c.o, a = o.act; if (!a || a.k !== 'craft' || o.away || hyp(o.x - p.x, o.y - p.y) > 2) p.act = null; else { c.d = a.d; c.t = Math.min(a.t, a.d - dt * 3); } }
  }
  use2() { const p = this.p, n = this.near2(); if (!n || n.c === 'desk') return 0; if (n.c === 'deck') return BT.press(this, p, n.o); if (n.c === 'drag') { if (p.drag) this.undrag(p); else { p.drag = n.o.id; n.o.by = p.id; p.charge = -1; p.open = null; } return 1; } if (n.c === 'off') { BK.off(this, p); return 1; } if (n.c === 'basket') { n.o.u = 1; p.open = n.o.id; p.srch = 0; this.emit({ k: 'open' }); return 1; } if (n.c === 'load') return GN.load(this, p); if (n.c === 'fuelb') return FU.press(this, p, n.o); if (n.c === 'pd') return PY.press(this, p, n.o); if (n.c === 'swim') return SW.start(this, p); if (n.c === 'crop') { p.crop = FM.next(this, p); return 1; } p.act = { k: n.c, t: 0, d: { dogstay: .4, unpen: 1.5, siphon: 4, genfill: 2.5, muck: 2, board: 2, plate: 5, brace: 3, curtain: 2, unfort: 1.5, mend: 5, pick: .8, tear: 5, wash: 3, sit: 12 }[n.c], o: n.o, tick: 0 }; return 1; }
  use() {
    const p = this.p, n = this.near(); if (p.slp) { p.slp = 0; return; } if (!n || p.act || p.grabs.length || p.st) return; const o = n.o, inn = o && this.inside(p.x, p.y) === o.b;
    if (n.k === 'assist') { p.act = { k: 'assist', t: 0, d: 9, o }; return; }
    if (n.k === 'deck') return BT.press(this, p, o); if (n.k === 'plot') return FM.start(this, p, o); if (n.k === 'coop') return HN.start(this, p, o); if (n.k === 'bird') { p.act = { k: 'catch', t: 0, d: HN.TIME.catch, o, tick: 0 }; return; } if (n.k === 'gen') return EL.start(this, p, o); if (n.k === 'sun') return SU.start(this, p, o); if (n.k === 'fort') return FT.start(this, p, o); if (n.k === 'dog') return DG.start(this, p, o); if (n.k === 'horn') return VO.fix(this, p, o); if (n.k === 'ship') return SR.press(this, p); if (n.k === 'cop') return CP.press(this, p); if (n.k === 'sch') return SC.press(this, p, o); if (n.k === 'est') return ES.press(this, p); if (n.k === 'fuel') return FU.press(this, p, o); if (n.k === 'pd') return PY.press(this, p, o); if (n.k === 'step' || n.k === 'tx' || n.k === 'heli') return WD.press(this, p, n); if (n.k === 'pole') return this.emit({ k: 'ship1', a: 'pole' }); if (n.k === 'ctrl' && this.vo.on) return VO.plug(this, p); if (n.k === 'off') { const q = this.motor(p), d = q && this.ps.find(d => d.id === q.by); if (d && d.vel > 3) return this.no('ชะลอรถก่อน'); return BK.off(this, p); } if (n.k === 'crank') return MT.start(this, p, o, 'crank'); if (n.k === 'bike') { if (BT.is(o)) return BT.start(this, p, o); if (o.bike > 1) return o.by >= 0 ? BK.on(this, p, o) : MT.start(this, p, o); if (!o.fl) return BK.on(this, p, o); if (!BK.ready(this, p, o)) return this.no(BK.bad(o)); p.act = { k: 'fixb', t: 0, d: 8, o, tick: 0 }; return; }
    if (n.k === 'box') { if (p.open === o.id) { p.open = null; return; } p.open = o.id; p.srch = 0; if (!o.items) { this.roll(o); this.st.boxes++; p.td.b++; } this.emit({ k: 'open' }); return; }
    if (n.k === 'door') { if (o.gate) return ES.swing(this, p, o); if (!inn) ES.turn(this, p, o); if (o.lock && o.key) { if (CP.unlock(this, p, o)) return; } else if (o.lock) { const k = p.inv.findIndex(e => e.k === 'key' && e.b === o.b); if (inn || k >= 0) { o.lock = 0; ES.off(this, o.b); if (!inn) for (const d of this.m.doors) if (d.b === o.b && !d.win && !d.key) d.lock = 0; if (k >= 0 && !inn) { p.inv.splice(k, 1); this.tidy(p); } } else { const c = p.ws.some(w => wx(w.k).pry) || p.inv.some(e => wx(e.k).pry); p.act = { k: 'pry', t: 0, d: c ? 1.8 : 4.5, o, tick: 0 }; return; } } if (o.open && (hyp(o.x + .5 - p.x, o.y + .5 - p.y) < .75 || this.z.some(z => z.st !== 'dead' && hyp(o.x + .5 - z.x, o.y + .5 - z.y) < .75))) return this.emit({ k: 'no' }); if (o.br) o.br = 0, this.gain(p, this.mk('brace')), o.max = 200, o.hp = Math.min(o.hp, 200); o.open ^= 1; this.fields.clear(); this.gen++; this.noise(o.x + .5, o.y + .5, 3, 'p'); this.emit({ k: 'door', open: o.open, x: o.x, y: o.y }); return; }
    if (n.k === 'win') { if (o.bd) p.act = { k: 'unboard', t: 0, d: 3, o, tick: 0 }; else if (o.lock && !inn) p.act = { k: 'smash', t: 0, d: .6, o }; else p.act = { k: 'climb', t: 0, d: 1, o }; return; }
    const d = { unboard: 3, bed: .8, tap: 1.5, barrel: 1.5, fish: this.has(p, 'net') ? 6 : 2, note: .3, pin: .3, radio: .5, lampx: .3, help: 5, ctrl: 3 }[n.k]; if (n.k === 'radio' && !this.hot(o.b) && !LF.airing(this, o) && !this.has(p, 'batt')) return this.no('ไฟดับอยู่ ต้องมีถ่านไฟฉาย 1 ก้อน'); if (n.k === 'ctrl' && (!this.hot(this.hall) || this.spk.on > 0 || this.spk.cd > 0) || n.k === 'barrel' && o.n < 1) return this.emit({ k: 'no' }); p.act = { k: n.k, t: 0, d, o, tick: 0 };
  }
  side(d) { const p = this.p, a = d.side ? [Math.sign(d.x + .5 - p.x) || 1, 0] : [0, Math.sign(d.y + .5 - p.y) || 1]; return [d.x + .5 + a[0], d.y + .5 + a[1]]; }
  drink(p, k, left) { const need = Math.min(left, Math.ceil((100 - p.water) / 45)); if (k === 'dirty') { const n = Math.min(4, this.has(p, 'bottle')); if (n) { this.lose(p, 'bottle', n); this.gain(p, this.mk('dirty', n)); } return n; } p.water = Math.min(100, p.water + need * 45); left -= need; const n = Math.min(left, this.has(p, 'bottle'), 6); if (n > 0) { this.lose(p, 'bottle', n); this.gain(p, this.mk('water', n)); } return need + Math.max(0, n); }
  actDone() {
    const p = this.p, c = p.act, o = c.o; const dirty = () => { this.fields.clear(); this.gen++; }; p.act = null; SK.did(this, p, c);
    switch (c.k) {
      case 'eat': { const e = p.inv.find(e => e.k === c.i); if (!e) return; if (c.i === 'cloth') { p.wet = Math.max(0, p.wet - 65); this.emit({ k: 'dry' }); return; } const d = I[c.i], r = this.rot(e); LF.ate(p, c.i, d); this.lose(p, c.i); if (d.back) this.gain(p, this.mk(d.back)); p.food = cl(p.food + (d.food || 0) * (r > 2 ? .4 : 1), 0, 100); p.water = cl(p.water + (d.water || 0), 0, 100); p.wake = Math.min(100, p.wake + (d.wake || 0)); if (d.zip) { p.sta = 100; p.boost = 30; } if (d.joy) p.joy = DAY / 2; if (d.calm) LF.feel(p, d.calm); if (d.warm) p.ill = Math.max(0, p.ill - DAY / 2);
        if (r > 1 && this.rnd() < (r > 2 ? .95 : .5) || d.bad && this.rnd() < d.bad) p.ill = Math.max(p.ill, DAY); if (c.i === 'aid') { p.hp = Math.min(100, p.hp + 34 * (1 + SK.lv(p, 'med') * .04)); } if (c.i === 'kit') { p.hp = Math.min(100, p.hp + 55 * (1 + SK.lv(p, 'med') * .04)); } if (['aid', 'kit', 'alcohol', 'splint'].includes(c.i)) WO.treat(this, p, c.i, c.at); if (c.i === 'alcohol') { p.hp = Math.min(100, p.hp + 10); } if (c.i === 'herbmed') { p.ill = 0; WO.purge(this, p); p.hp = Math.min(100, p.hp + 10); if (!this.hard && p.inf >= 0 && p.inf < DAY) { p.inf = -1; p.where = ''; this.emit({ k: 'cured' }); } } if (c.i === 'fever') { if (p.inf >= DAY && p.inf < DAY * 2 && !p.hold) p.hold = DAY; p.ill = Math.max(0, p.ill - DAY / 2); } if (c.i === 'serum') { p.inf = -1; p.where = ''; } this.emit({ k: d.g === 'med' ? 'heal' : 'ate', i: c.i }); this.tidy(p); return; }
      case 'craft': return this.make(c.r);
      case 'pry': o.lock = 0; o.open = 1; dirty(); ES.trip(this, o.b); this.emit({ k: 'crash', x: o.x, y: o.y }); return;
      case 'smash': o.broken = 1; o.lock = 0; dirty(); ES.trip(this, o.b); this.noise(o.x + .5, o.y + .5, 22, 'p'); this.emit({ k: 'glass', x: o.x + .5, y: o.y + .5 }); if (this.rnd() < (p.w ? .15 : .6)) { const at = WO.hurt(this, p, WO.pick(this, p, WO.ARMS), WO.luck(this, 2) < .4 ? 2 : 1); p.hp -= 6; this.emit({ k: 'cutself', at }); } return;
      case 'climb': { const [x, y] = this.side(o); if (!this.free(x, y, .3)) return this.no('ฝั่งนั้นมีของขวาง'); p.x = x; p.y = y; this.noise(x, y, 3, 'p'); if (this.z.some(z => z.st === 'chase' && hyp(z.x - x, z.y - y) < 6) && this.rnd() < .15) { const at = WO.hurt(this, p, WO.pick(this, p, WO.LEGS), 0, 1); this.emit({ k: 'sprain', at }); } return; }
      case 'unboard': o.bd--; o.max -= 150; o.hp = Math.min(o.hp, o.max); if (!o.bd && o.win && o.broken) o.hp = o.max = 0; this.gain(p, this.mk('plank')); dirty(); return;
      case 'board': if (!this.lose(p, 'board')) return; o.max = (o.bd ? o.max : o.broken ? 0 : o.max) + 150; o.hp = (o.bd || !o.broken ? o.hp : 0) + 150; o.bd++; o.open = 0; dirty(); this.noise(p.x, p.y, 10, 'p'); this.emit({ k: 'nail' }); return;
      case 'brace': if (!this.lose(p, 'brace')) return; o.br = 1; o.max += 300; o.hp += 300; this.noise(p.x, p.y, 8, 'p'); this.emit({ k: 'nail' }); return;
      case 'plate': if (o.pl || o.broken || !this.lose(p, 'plate')) return; o.pl = 1; o.max += FT.PLATE; o.hp += FT.PLATE; dirty(); this.noise(p.x, p.y, 12, 'p'); this.emit({ k: 'nail' }); this.emit({ k: 'fort', a: 'plate' }); return;
      case 'curtain': if (this.lose(p, 'curtain')) { o.cur = 1; this.gen++; this.emit({ k: 'place' }); } return;
      // ซ่อมต่อเองจนเต็ม ตะปูหมด หรือขยับตัว: 12 ต่อวินาทีต่อคน
      case 'mend': if (o.broken || FT.BAR[o.k] && !this.things.includes(o)) return; if (this.lose(p, 'nail')) { o.hp = Math.min(o.max, o.hp + 60); this.noise(p.x, p.y, 10, 'p'); this.emit({ k: 'nail' }); if (o.hp < o.max && this.has(p, 'nail')) p.act = { k: 'mend', t: 0, d: 5, o, tick: 0 }; } return;
      case 'pick': if (!this.things.includes(o) || o.k === 'gen' && o.on) return; this.things = this.things.filter(t => t !== o); if (o.k === 'gen') this.gain(p, { ...this.mk('gen'), b: 'g' + o.id, fu: o.n, fl: o.fl }); else if (o.k === 'sun') { this.gain(p, this.mk('sun')); if (o.cl) this.gain(p, this.mk('cell')); this.gen++; } else if (o.k !== 'lamp' || o.left > 60) this.gain(p, this.mk(o.k)); this.emit({ k: 'place' }); return;
      case 'tear': { if (o.gone) return; this.rid(o); const L = TEAR[o.k]; for (const [k, a, z] of L) { const n = a + Math.floor(this.rnd() * (z - a + 1)); if (n) this.gain(p, this.mk(k, n)); } this.emit({ k: 'torn', x: o.x, y: o.y }); KN.torn(this, p, o.k); return; }
      case 'study': return KN.done(this, p, c.i);
      case 'bed': if (this.z.some(z => z.st === 'chase' && hyp(z.x - p.x, z.y - p.y) < 12)) return this.no('ยังนอนไม่ได้'); if (FL.deep(this, p.x, p.y)) return this.no('น้ำท่วมที่นอน'); p.slp = 1; p.light = 0; p.open = null; this.emit({ k: 'sleep' }); return;
      case 'tap': { const n = this.drink(p, 'water', o.k === 'tap' ? 99 : o.left); if (o.k !== 'tap') o.left -= n; this.emit({ k: 'ate', i: 'water' }); this.tidy(p); return; }
      case 'barrel': o.n -= this.drink(p, 'water', Math.floor(o.n)); this.emit({ k: 'ate', i: 'water' }); return;
      case 'fish': if (!this.has(p, 'net')) { if (!this.drink(p, 'dirty', 9)) this.no('ต้องมีขวดเปล่า'); return; } o.n--; if (this.rnd() < (o.deep ? .8 : .65) + SK.lv(p, 'fish') * .025) { this.gain(p, this.mk('fish')); this.emit({ k: 'get', i: 'fish', n: 'ปลาสด' }); } else this.no('หลุดไป'); return;
      case 'pin': if (!p.seen.includes(o.id)) { p.seen.push(o.id); if (p.seen.length > 80) p.seen.shift(); } this.emit({ k: 'pin', id: o.id }); return;
      case 'note': this.notesOf(p).push(o.s); if (o.s === 'nuan') VO.read(this, p); SH.read(this, o.s); this.emit({ k: 'note', s: o.s }); return;
      case 'radio': if (LF.airing(this, o)) this.rad = this.rad.filter(q => q[0] !== o.i); else { let left = 0; if (!this.hot(o.b)) { if (!this.lose(p, 'batt')) return; left = DAY / 2; } this.rad.push([o.i, left, 0]); this.radT = 0; this.emit({ k: 'radio' }); } return;
      case 'sit': p.td.sit = 1; if (p.mind < 98 && this.inside(p.x, p.y) >= 0) p.act = { ...c, t: 0 }; this.emit({ k: 'rested' }); return;
      case 'wash': if (o.k !== 'tap') o.left--; p.gore = 0; LF.feel(p, 10); this.emit({ k: 'washed' }); return;
      case 'bookw': KN.write(this, p); SK.write(this, p); return; case 'bookr': KN.read(this, p); SK.study(this, p); return;
      case 'fixb': if (!o.fl || !BK.ready(this, p, o)) return; if (o.fl & 1) { this.lose(p, 'tape'); o.fl &= ~1; } else o.fl = 0; this.emit({ k: 'fixed', n: BK.bad(o) }); return;
      case 'patch': case 'oar': case 'cord': return BT.done(this, p, c);
      case 'fixt': case 'fixc': case 'fixe': case 'dent': case 'gas': case 'crank': case 'hotw': return (BT.is(o) ? BT : MT).done(this, p, c);
      case 'load': return GN.loaded(this, p, c);
      case 'genfix': case 'genwire': case 'genfill': case 'genon': case 'genoff': case 'siphon': return EL.done(this, p, c); case 'sunwire': case 'suncell': case 'sunsw': return SU.done(this, p, c); case 'wind': case 'trapped': case 'stoke': case 'unfort': case 'brine': case 'unjar': return FT.done(this, p, c); case 'swim': return SW.done(this, p); case 'cop': return CP.done(this, p); case 'sch': return SC.done(this, p, c); case 'est': return ES.done(this); case 'fuel': return FU.done(this, p, c); case 'pd': case 'pdb': case 'pdk': return PY.done(this, p, c); case 'dogfeed': case 'dogpet': case 'dogstay': return DG.done(this, p, c); case 'horn': case 'plug': return VO.done(this, p, c); case 'step': if (o.k === 'sill') return BT.sill(this, p, o); case 'tx': case 'txfix': case 'send': case 'light': case 'switch': return WD.done(this, p, c); case 'ship': case 'shipfix': case 'shipon': case 'unrope': return SR.done(this, p, c);
      case 'sow': case 'water': case 'bugs': case 'reap': case 'muck': if (c.k === 'reap') LF.feel(p, 5); return FM.done(this, p, c);
      case 'eggs': case 'pen': case 'feed': case 'hwater': case 'unpen': case 'catch': if (c.k === 'eggs') LF.feel(p, 4); return HN.done(this, p, c);
      case 'lampx': o.on ^= 1; this.gen++; return;
      case 'cut': if (!this.canCut(p)) return; this.lose(p, 'aid'); p.arm = 1; p.inf = -1; p.where = ''; p.hp = Math.max(5, p.hp - 40); p.wound = 0; WO.lose(p, 2); for (const w of p.ws.filter(w => wx(w.k).two)) { p.ws.splice(p.ws.indexOf(w), 1); this.drop(p, { k: w.k, n: 1, hp: w.hp, cap: w.cap }); } p.w = 0; this.noise(p.x, p.y, 14, 'p'); this.emit({ k: 'cutoff' }); this.tidy(p); return;
    } p.act = c; super.actDone();
  }
  // ถอดของในฉากออก
  rid(o) { o.gone = 1; this.gone.push([o.k, o.sx ?? o.x, o.y]); for (let y = o.y; y < o.y + o.h; y++) for (let x = o.x; x < o.x + o.w; x++) this.m.solid[y * this.m.W + x] = 0; if (o.box != null) this.m.boxes[o.box] = { ...this.m.boxes[o.box], x: -99, y: -99 }; if (o.k === 'bed') this.m.beds = this.m.beds.filter(b => !(b.x > o.x && b.x < o.x + o.w && b.y > o.y && b.y < o.y + o.h)); this.fields.clear(); this.gen++; }

  // ---------- ร่างกาย ----------
  stage(p) { return p.inf < 0 ? 0 : p.inf < DAY ? 1 : p.inf < DAY * 2 ? 2 : 3; }
  bitten(p) { if (p.guard > 0) { p.guard--; this.emit({ k: 'guard' }); return; } p.hp -= T.bite; LF.feel(p, -25); p.td.bit = 1; p.bit++; this.st.bites++; const n = p.inf < 0; if (n) { p.inf = 0; p.hold = 0; p.where = this.rnd() < .6 && !p.arm ? 'arm' : 'body'; p.since = 0; }
    // เชื้อเข้าทางแขน = แขนซ้ายเสมอ (ข้างที่ตัดได้) · โดนซ้ำหลังจากนั้นกัดตรงไหนก็ได้
    const at = WO.hurt(this, p, n && p.where === 'arm' ? 2 : WO.pick(this, p, n ? WO.BODY : WO.ANY), 2); this.emit({ k: 'bite', where: p.where, at }); }
  push() { const p = this.p; if (this.tied(p) && !this.boat(p)) { if (this.motor(p)) return; BK.off(this, p); } const h = p.grabs.length; super.push(); if (h && !p.grabs.length) SK.learn(this, p, 'str', .5); if (h && !p.grabs.length && this.rnd() < .3) { if (p.guard > 0) { if (this.rnd() < .3) p.guard--; return; } if (p.vest && this.rnd() < CP.BLOCK) return this.emit({ k: 'vest' }); p.hp -= 5; { const at = WO.hurt(this, p, WO.pick(this, p, WO.ANY), 1); this.emit({ k: 'scratch', at }); } if (p.inf < 0 && this.rnd() < .1) { p.inf = 0; p.hold = 0; p.where = 'body'; p.since = 0; } if (p.hp <= 0) this.fallen(p); } }
  body(p, dt, ct) {
    LF.body(this, p, dt, ct); const q = p.slp ? .5 : 1; p.food = Math.max(0, p.food - 100 / T.food * ct * q * TR.val(p, 'hungry') * TR.val(p, 'small')); p.water = Math.max(0, p.water - 100 / T.water * ct * q * (BU.over(this, p.x, p.y) ? 1 : SY.thirst(this, p))); p.wake = p.slp ? Math.min(100, p.wake + 100 / 60 * dt) : Math.max(0, p.wake - 100 / T.wake * ct); if (p.joy > 0) p.joy -= ct; if (p.leg > 0) { const o = p.leg; p.leg = Math.max(0, p.leg - ct / DAY * (p.leg < 2 ? 2 : 1.5) * WO.knit(p) * TR.val(p, 'heal')); if (!p.leg || o > 2 && p.leg <= 2) this.tidy(p); }
    if (p.torch > 0) p.torch -= dt; if (p.light && (p.batt -= 100 / T.batt * dt) <= 0) { p.batt = 0; p.light = 0; this.no('ถ่านหมด'); } WO.run(this, p, ct, TR.val(p, 'heal')); if (p.ill > 0) p.ill -= ct;
    let h = 0; if (p.food <= 0) h -= 100 / 900; if (p.water <= 0) h -= 100 / 420; if (p.ill > 0 && p.hp > 45) h -= .015; if (p.inf >= DAY && p.hp > 30) h -= .015; if (!h && !p.wound && p.food > 30 && p.water > 30) h = (p.slp ? .08 : .04) * TR.val(p, 'heal'); p.hp = Math.min(100, p.hp + h * ct); p.str = (p.food < 25 ? .8 : 1) * (p.arm ? .85 : 1) * WO.arms(p) * SK.hits(p); p.regen = (p.water < 25 ? .55 : 1) * (p.ill > 0 ? .65 : 1) * (p.wake < 15 ? .7 : 1) * (p.joy > 0 ? 1.25 : 1) * (p.mind < 25 ? .85 : 1) * WO.wind(p);
    if (p.food < 45 && !p.slp && TR.has(p, 'belly') && (p.gut -= dt) <= 0) { p.gut = 25 + this.rnd() * 20; this.noise(p.x, p.y, TR.ALL.belly.v, 'p'); this.emit({ k: 'growl' }); }
    if (p.inf >= 0) { const o = this.stage(p); p.since += dt; if (p.hold > 0 && p.inf >= DAY) p.hold = Math.max(.01, p.hold - ct); if (!(p.hold > .02 && p.inf >= DAY && p.inf < DAY * 2)) p.inf += ct * (this.hard ? 1 : .5); const s = this.stage(p); if (s !== o) this.emit({ k: 'stage', s }); if (s > 1 && !p.slp && (p.cough -= dt) <= 0) { p.cough = 25 + this.rnd() * 25; this.noise(p.x, p.y, 12, 'p'); this.emit({ k: 'cough' }); } if (p.inf >= DAY * 3) p.hp = 0; } if (p.hp <= 0) this.fallen(p);
  }
  // ตาย: ร่างเดินต่อพร้อมของทั้งหมด โลกกับที่พักอยู่ต่อ
  fallen(p) { if (p.st) return; if (p.sw > 0) SW.ashore(this, p); if (this.co && p.inf < DAY * 3 && p.food > 0 && p.water > 0 && this.ps.some(q => q !== p && this.on(q))) { p.hp = 0; p.act = null; p.charge = -1; p.slp = 0; p.st = 'down'; p.dn = 45; p.open = null; this.undrag(p); const o = this.p; this.p = p; this.noise(p.x, p.y, 9, 'p'); this.p = o; for (const z of p.grabs) z.st = 'idle'; p.grabs = []; this.emit({ k: 'downed' }); return; } this.die(p); }
  die(p) { for (const q of this.ps) if (q !== p && this.on(q)) LF.feel(q, -15); this.undrag(p); p.by = 0; p.hp = 0; p.act = null; p.charge = -1; p.slp = 0; p.open = null; p.st = 'dead'; for (const z of p.grabs) z.st = 'idle'; p.grabs = []; const L = HN.loose(this, p.x, p.y, p.inv); if (p.bag) L.push(this.mk(p.bag)); for (let slot = 0; slot < X.WEAR.length; slot++) {
      const k = X.worn(p, slot);
      if (k) L.push(this.mk(k));
    }
    p.outfit = 0;
    if (p.coat) { L.push(this.mk('coat')); p.coat = 0; } if (p.vest) { L.push(this.mk('vest')); p.vest = 0; }
    for (const w of p.ws) if (I[w.k]) L.push({ k: w.k, n: 1, hp: w.hp, cap: w.cap }); p.inv = []; p.ws = [{ k: 'fist', hp: 0 }]; p.w = 0; const at = this.boat(p) && BT.bankAt(this.m, p.x, p.y) || [p.x, p.y], z = this.addZ(at[0], at[1]); z.bag = L; z.me = 1; z.pid = p.id; z.look = 5; z.down = 4; p.days = (this.ck - p.born) / DAY; VO.dead(this, p); this.emit({ k: 'dead', days: p.days }); }
  ended() { for (const p of this.ps) if (p.st === 'dead' && p.days == null) this.die(p); }
  reborn(p) { const S = this.m.starts, q = this.newP(p.id); let s = S[Math.floor(this.rnd() * S.length)]; for (let i = 0; i < 40; i++) { s = S[Math.floor(this.rnd() * S.length)]; if (this.z.every(z => z.st === 'dead' || hyp(z.x - s[0], z.y - s[1]) > 9)) break; } for (let r = 0, ok = 0; r < 8 && !ok; r++) for (let k = 0; k < 16 && !ok; k++) { const x = s[0] + Math.cos(k * .4) * r, y = s[1] + Math.sin(k * .4) * r; if (this.free(x, y, .35)) { q.x = x; q.y = y; ok = 1; } } this.ps[this.ps.indexOf(p)] = q; if (this.p === p) this.p = q; this.lives++; const o = this.p; this.p = q; for (const [k, n] of [['water', 1], ['can', 1], ['aid', 1], ['knife', 1]]) this.gain(q, this.mk(k, n)); this.p = o; return q; }
  target(a) { if (!GN.is(this.weapon.k)) return super.target(a); const L = this.weapon.hp > 0 ? GN.line(this, a) : []; return L.length ? L[0][1] : null; }
  swing(q) { if (this.tied(this.p) || this.p.sw > 0) return; if (GN.is(this.weapon.k)) return GN.fire(this, q); const n = this.ev.length, melee = this.weapon.k;
    super.swing(this.p.mind < 20 ? q * .8 : q);
    const hit = this.ev.slice(n).find(e => e.k === 'hit');
    if (hit) {
      hit.melee = melee;
      hit.a = this.p.a;
      SK.learn(this, this.p, 'hit', .15);
    }
  } // มือสั่น
  kill(z, how) { super.kill(z, how); const p = this.p; if (how !== 'trap') { LF.feel(p, (p.kills ? -1 : -8) * TR.val(p, 'blood')); if (how !== 'shot' && !this.cab(p) || hyp(z.x - p.x, z.y - p.y) < 2.5) p.gore = Math.min(100, (p.gore || 0) + 14); } p.td.k++; p.kills++; if (how !== 'trap' && how !== 'car') SK.learn(this, p, how === 'shot' ? 'gun' : 'hit', how === 'shot' ? 1.5 : .7); const L = z.bag || (KD.kind(z) === KD.GEAR && this.rnd() < .25 ? [this.mk('guard')] : null) || (this.rnd() < .12 ? [this.mk(['snack', 'batt', 'lighter', 'cloth', 'bottle'][Math.floor(this.rnd() * 5)])] : null); if (L && L.length) { this.pile(z.x, z.y, L).mine = z.me ? 1 : 0; z.bag = null; } }

  // ---------- ทุกก้าว ----------
  world(dt) {
    const S = this.ps.filter(p => this.on(p)), f = S.length && S.every(p => p.slp) ? 8 : 1, ct = this.ct = dt * f, od = this.day; this.ck += ct;
    // ฝนเป็นพักๆ ตลอดเกม ใช้เวลาในเกม
    const t = this.t; if (this.ck > this.rainEnd) { this.rainAt = this.ck + (900 + this.rnd() * 3200) * (FL.rainy(this) ? .16 : 1); this.rainEnd = this.rainAt + 160 + this.rnd() * 420; } const a = this.rainAt, b = this.rainEnd; this.rainAt = this.ck > a ? t - 1 : t + 1; this.rainEnd = t + 1; super.world(dt); this.rainAt = a; this.rainEnd = b;
    for (const q of this.fly) if (q.rt && q.t >= q.d - dt) { this.things.push({ id: this.tid++, k: 'rattle', x: q.x, y: q.y, left: 7, cd: 0 }); q.rt = 0; }
    BU.sync(this); BT.follow(this); BK.follow(this); MT.run(this, dt); BT.run(this, dt); HN.run(this, dt, ct); DG.run(this, dt, ct); SU.run(this, dt, ct); SW.shock(this, dt); RL.run(this, dt, ct); LF.world(this, dt, ct); VO.run(this, dt); SR.run(this, dt); WD.run(this, dt); LO.run(this, dt); CP.run(this, dt); SC.run(this, dt); ES.run(this, dt); FU.run(this, dt); PY.run(this, dt, ct); SY.run(this); SH.run(this); FL.run(this, dt, ct, () => SR.miss(this).map(([k, n]) => [k, k === 'fuel' ? Math.min(n, 3) : 1]).filter((_, i, L) => (i + this.day) % Math.max(1, L.length) < 2)); if (FL.day(this) > 28 && (this.ebbT = (this.ebbT || 0) - dt) <= 0) { this.ebbT = 5; FL.ebb(this, BT.AT.map(a => [a[1]])); } if (!this.hot(this.hall) && this.spk.on > 0) this.spk.on = .001; if (od !== this.day) { this.emit({ k: 'day', n: this.day }); HN.dawn(this); for (const f of this.m.fish) f.n = f.deep ? 6 : 4; for (const b of this.m.boxes) if (b.grow && b.items && this.rnd() < .5) { b.items = null; b.n = 0; } } const pw = this.ck - ct < this.power && this.ck >= this.power, tp = this.ck - ct < this.tap && this.ck >= this.tap; if (pw) { this.gen++; this.emit({ k: 'power' }); } if (tp) this.emit({ k: 'tapoff' });
    for (const o of this.things) {
      if (o.cd > 0) o.cd -= dt; if (o.k === 'plot') FM.grow(this, o, ct); if (o.k === 'coop') HN.grow(this, o, dt, ct); if (o.k === 'gen') EL.run(this, o, dt, ct); FT.run(this, o, dt, ct); if (o.k === 'barrel' && this.rain > .5 && !BU.over(this, o.x, o.y)) o.n = Math.min(12, o.n + ct / 25); if (o.k === 'rattle') { o.left -= dt; if (o.cd <= 0) { o.cd = 1.2; this.noise(o.x, o.y, 22, 'bottle'); this.emit({ k: 'rattle', x: o.x, y: o.y }); } }
      if (o.k === 'lamp' && o.on || o.k === 'light' && o.on && this.lit < .3 && this.hot(this.inside(o.x, o.y))) { if (o.k === 'lamp') o.left -= ct; if (this.lit < .3 && o.cd <= 0) { o.cd = 20; const b = this.inside(o.x, o.y); this.quiet(o.x, o.y, b >= 0 && this.dark(b) ? 2 : 20, 'light'); } }
      if (o.k === 'line' || o.k === 'spikes') for (const z of this.z) if (z.st !== 'dead' && o.cd <= 0 && Math.abs(z.x - o.x) < .6 && Math.abs(z.y - o.y) < .6) { if (o.k === 'line') { o.cd = 5; this.noise(o.x, o.y, 9, z.id); this.emit({ k: 'rattle', x: o.x, y: o.y, trap: 1 }); } else if (z.down <= 0) { o.cd = .9; o.n--; z.hp -= 40; z.stag = 1.2; z.hit = .18; this.emit({ k: 'hit', x: z.x, y: z.y, q: .5 }); if (z.hp <= 0) this.kill(z, 'trap'); } }
    } const n0 = this.things.length; this.things = this.things.filter(o => !(o.left < 0) && !(o.k === 'spikes' && o.n <= 0)); if (n0 !== this.things.length) this.gen++;
    // ฝูงย้ายเมือง มีลางก่อนครึ่งวัน
    if (!this.omen && this.ck > this.horde - DAY / 2) { this.omen = 1; this.emit({ k: 'omen' }); } if (this.ck > this.horde) { this.omen = 0; this.horde = this.ck + DAY * (5 + this.rnd() * 3) * (this.vo.win ? 1.6 : 1); const c = this.crew, n = Math.round(Math.min(60, 15 + this.hn++ * 5 + Math.floor(this.heat || 0)) * (c < 2 ? 1 : c < 3 ? 1.2 : c < 5 ? 1.5 : 2) * (this.vo.win ? .5 : 1) * [.7, 1, 1.3][this.hard]); this.heat = 0; const b = this.base >= 0 ? this.m.builds[this.base] : null, w = WD.horde(this, b), [tx, ty] = WD.front(this, b); for (let i = 0; i < n; i++) { const z = this.drop1(...w, NOBODY, 0); if (z) { z.st = 'inv'; z.sx = z.tx = tx + (i % 5); z.sy = z.ty = ty + (i % 3); z.lure = 2; z.t = 0; if (this.hn > 1 && i % 8 === 3) KD.turn(z, KD.FRESH); } } }
    if ((this.tickS = (this.tickS || 0) - dt) <= 0) { this.tickS = .4; EL.chill(this); for (const p of S) { const X = Math.floor(p.x / 4), Y = Math.floor(p.y / 4); for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (X + i >= 0 && Y + j >= 0 && X + i < 64 && Y + j < 96) this.map[(Y + j) * 64 + X + i] = 1; SK.pulse(this, p, .4, DAY); } const o = this.p; for (const p of S) { this.p = p; if (GOALS[this.step1][1](this)) { this.step1++; this.emit({ k: 'goal' }); break; } } this.p = o; }
  }
  mob(dt) {
    const A = [], S = this.ps.filter(p => this.on(p)); let dead = 0; for (const z of this.z) { this.p = this.pick(z); const p = this.p, d = p === NOBODY ? 99 : hyp(p.x - z.x, p.y - z.y); if (z.st === 'dead') { z.dt += dt; dead++; continue; } if (d < T.near || z.st === 'chase' || z.st === 'grab') { z.lag = 0; this.zstep(z, dt); A.push(z); } else if (z.st === 'inv') { z.lag = (z.lag || 0) + dt; if (z.lag > .4) { this.zstep(z, z.lag); z.lag = 0; } } }
    if (dead > 40) { let k = dead - 40; this.z = this.z.filter(z => !(z.st === 'dead' && k > 0 && S.every(p => hyp(p.x - z.x, p.y - z.y) > 20) && k--)); } this.apart(A);
    for (const p of S) if (p.slp && A.some(z => z.st === 'chase' && hyp(z.x - p.x, z.y - p.y) < (TR.has(p, 'deep') ? TR.ALL.deep.v : 9) || p.grabs.length)) { p.slp = 0; this.p = p; this.emit({ k: 'woke' }); }
  }
  addZ(x, y) { const z = super.addZ(x, y); z.id = this.zid = (this.zid || 0) + 1; return z; }
  // ระยะ 3 ผู้ติดเชื้อไม่สนใจเราแล้ว
  pick(z) { if (z.st === 'grab' && z.by && this.on(z.by)) return z.by; let b = NOBODY, d = 1e9; for (const p of this.ps) { if (!this.on(p) || p.inf >= DAY * 2) continue; const q = hyp(p.x - z.x, p.y - z.y) - (z.by === p ? 1 : 0); if (q < d) { d = q; b = p; } } return b; }
  pstep(dt, i) {
    const p = this.p; this.body(p, dt, this.ct); if (p.st) return; if (p.slp) { if (Math.abs(i.mx) + Math.abs(i.my) > .3 || p.wake >= 100 && this.lit > .5 && this.ck % DAY < 1900) { p.slp = 0; this.emit({ k: 'up1' }); } else { p.mv = 'still'; p.sta = 100; return; } }
    if (p.act && p.act.k === 'craft') { const r = RCP.find(r => r.id === p.act.r); if (r.loud && (p.act.tick -= dt) <= 0) { p.act.tick = 1.2; this.noise(p.x, p.y, r.loud, 'p'); this.emit({ k: 'nail' }); } } if (p.act && (p.act.k === 'tear' || p.act.k === 'unboard') && (p.act.tick -= dt) <= 0) { p.act.tick = 1.2; this.noise(p.x, p.y, 10, 'p'); this.emit({ k: 'nail' }); }
    if (p.open != null) { const b = this.bx(p.open), q = b && (b.w ? hyp(cl(p.x, b.x, b.x + b.w) - p.x, cl(p.y, b.y, b.y + b.h) - p.y) : b.bike > 2 ? BK.gap(b, p.x, p.y) : hyp(b.x - p.x, b.y - p.y)); if (!b || q > T.hold || p.grabs.length) p.open = null; else if (b.items && b.n < b.items.length) { p.srch += dt * TR.val(p, 'hands'); if (p.srch >= T.find) { p.srch = 0; b.n++; this.emit({ k: 'found' }); } } }
    const c = p.act; if (c && !c.pc && c.k !== 'assist') { c.pc = 1; c.d *= SK.pace(p, c, c.k === 'craft' ? RCP.find(r => r.id === c.r) : null); }
    SW.tell(this, p, SW.step(this, p, dt, i, i => super.pstep(dt, i))); if (this.co) this.together(dt);
  }
  // ผู้ติดเชื้อลุยน้ำช้ากว่าเรานิดหนึ่ง
  go(z, tx, ty, v, dt) { if (this.hit1 && this.hit1.length && this.rush) for (const h of this.hit1) if (h.who !== z.id && this.t - h.t < .6 && FT.gap(z, h.X, h.Y) < .85 && this.shut(h.X, h.Y) && !(h.at === this.t && h.n > 2)) { z.a = Math.atan2(h.Y + .5 - z.y, h.X + .5 - z.x); return this.strike(z, h.d, h.X, h.Y, dt, 1); } v = KD.speed(z, v); const d = FL.deep(this, z.x, z.y); super.go(z, tx, ty, d ? v * (d < FL.WAIST ? .55 : .38) : v, dt); }

  // ---------- เซฟ ----------
  pack() {
    const o = { v: 2 }; for (const k of KEEP) o[k] = this[k]; const m = this.m; o.things = this.things.map(({ poly, r, warm, ...t }) => t); o.map = Array.from({ length: this.map.length >> 3 }, (_, i) => { let b = 0; for (let j = 0; j < 8; j++) b |= this.map[i * 8 + j] << j; return b.toString(16).padStart(2, '0'); }).join(''); o.gone = this.gone;
    o.doors = m.doors.map(d => [d.x, d.y, d.open, d.broken, d.lock, Math.round(d.hp), d.max, d.bd, d.br || 0, d.cur || 0, d.pl || 0]); o.boxes = m.boxes.filter(b => b.items || b.key != null).map(b => [b.x < 0 ? b.x : b.sx ?? b.x, b.y, b.n, b.items, b.key]).filter(b => b[0] >= 0); o.taps = m.taps.map(t => [t.x, t.y, t.left, t.gas || 0]); o.cars = m.cars.map(c => [c.x, c.y, c.left]);
    o.z = this.z.filter(z => z.st !== 'dead').map(z => { const s = z.st === 'grab' || z.st === 'chase' ? 'inv' : z.st; return { x: +z.x.toFixed(2), y: +z.y.toFixed(2), hp: z.hp, st: s, look: z.look, spd: z.spd, tx: z.tx, ty: z.ty, sx: z.sx, sy: z.sy, bag: z.bag, me: z.me, pid: z.pid, kd: z.kd }; }); o.ps = this.ps.map(p => ({ ...p, grabs: [], act: null, charge: -1, open: null, slp: 0, bike: this.boat(p) ? p.bike : '', pas: this.boat(p) ? p.pas : 0, vel: 0, eng: 0, dash: null })); o.piles = this.piles.map(q => q.bike ? { ...q, by: -1, ...(q.bike > 1 ? { on: 0, hits: 0 } : {}) } : q); return o;
  }
  static unpack(o) {
    if (!o || o.v !== 2 || !Array.isArray(o.z) || !Array.isArray(o.ps)) throw new Error('เซฟอ่านไม่ได้'); o = JSON.parse(JSON.stringify(o)); const g = new Town(1, o.co || 0), m = g.m; for (const k of KEEP) if (o[k] != null) g[k] = k === 'st' || k === 'spk' || k === 'vo' || k === 'sr' || k === 'wd' ? { ...g[k], ...o[k] } : o[k]; if (!o.vo && g.step1 > 7) g.step1 = 7; if (o.fd == null && g.day > 14) g.fd = g.day - 14; g.m.lv = FL.level(g); // เซฟก่อนมีเรื่องหลัก · เซฟก่อนมีน้ำหลาก เริ่มนับให้มีเวลาเตรียมตัวเสมอ
    if (o.map) for (let i = 0; i < o.map.length >> 1; i++) { const b = parseInt(o.map.substr(i * 2, 2), 16) || 0; for (let j = 0; j < 8; j++) g.map[i * 8 + j] = b >> j & 1; } for (const b of m.boxes) { b.items = null; b.key = undefined; } const at = new Map(m.boxes.map(b => [(b.sx ?? b.x) + ',' + b.y, b]));
    for (const [x, y, n, items, key] of o.boxes || []) { const b = at.get(x + ',' + y); if (b) Object.assign(b, { n, items: items && items.filter(e => I[e.k]), key: key ?? undefined }); } for (const [x, y, open, broken, lock, hp, max, bd, br, cur, pl] of o.doors || []) { const d = g.doorAt(x, y); if (d) Object.assign(d, { open, broken, lock, hp, max, bd, br, cur, pl: pl || 0 }); } for (const [x, y, left, gas] of o.taps || []) { const t = m.taps.find(t => t.x === x && t.y === y); if (t) { t.left = left; if (t.k === 'tap') t.gas = gas; } }
    g.gone = []; for (const [k, x, y] of o.gone || []) { const p = m.props.find(p => p.k === k && (p.sx ?? p.x) === x && p.y === y); if (p) g.rid(p); } g.z = []; g.zid = 0; for (const z of o.z) Object.assign(g.addZ(z.x, z.y), z, { t: 0 });
    g.ps = o.ps.map(p => { const q = { ...g.newP(p.id), ...p }; q.inv = q.inv.filter(e => I[e.k]); if (!Object.hasOwn(SK.JOB, q.job)) q.job = ''; if (q.tr.length && !TR.ok(q.tr)) q.tr = []; q.wnds = WO.fixed(p.wnds); SK.pad(q); SK.able(g, q); if (g.co) q.away = 1; q.drag = q.by = 0; { const b = q.bike && (o.piles || []).find(b => b.id === q.bike && b.bike > 3); q.pas = b ? q.pas || BT.seat(g, b) || 2 : 0; if (b) [q.x, q.y] = BK.seated(b, q.pas); else q.bike = ''; } q.vel = q.eng = 0; q.dash = null; return q; }); if (!o.wheels) BK.spawn(g, o.sd || 1); EL.cars(m, o.sd || 1); for (const [x, y, n] of o.cars || []) { const c = m.cars.find(c => c.x === x && c.y === y); if (c) c.left = n; } if (!o.watts) EL.spawn(g, o.sd || 1); if (!o.arms) GN.seed(g, o.sd || 1); if (!o.shelf) KN.seed(g, o.sd || 1); if (!o.motors) MT.spawn(g, o.sd || 1); if (!o.boats) BT.spawn(g, o.sd || 1); if (!o.carts) BK.carts(g, o.sd || 1); if (!o.flock) { g.birds = []; HN.spawn(g); } if (!o.south) { g.sd = o.sd; WD.seed(g, 1); } if (!o.kinds) KD.seed(g, o.sd || 1); if (o.skyS == null) g.skyS = (o.sd >>> 0) % 1e6; if (!o.stash) SH.seed(g, o.sd || 1); else SH.notes(g); if (!o.panes) SU.spawn(g); if (!o.dog) DG.seed(g, o.sd || 1); if (!o.loft) LO.seed(g, o.sd || 1); if (!o.cop) CP.seed(g, 1, z => KD.turn(z, KD.GEAR)); if (!o.sch) SC.seed(g, o.sd || 1, 1); if (!o.est) ES.seed(g, o.sd || 1, 1); if (!o.gs) FU.seed(g, o.sd || 1, 1); if (!o.pd) PY.seed(g, o.sd || 1, 1); if (!o.sup) g.sup = RL.fresh(g); g.p = g.ps[0] || g.newP(0); g.sd = o.sd; FM2.settle(g); g.fields.clear(); g.gen++; return g;
  }
}
const TEAR = { sofa: [['cloth', 2, 3], ['plank', 0, 1], ['nail', 2, 4]], table: [['plank', 1, 2], ['nail', 2, 4]], cab: [['plank', 2, 3], ['nail', 3, 6]], crate: [['plank', 2, 3], ['nail', 2, 5]], bed: [['cloth', 2, 4], ['plank', 1, 2]], pew: [['plank', 1, 2], ['nail', 2, 3]], stall: [['plank', 1, 2], ['cloth', 1, 2]], shelf: [['plank', 1, 2], ['nail', 3, 6]], counter: [['plank', 2, 2], ['nail', 3, 5]], bench: [['plank', 2, 3], ['nail', 4, 8]], fridge: [['wire', 1, 2], ['tube', 0, 1], ['sheet', 1, 1]] };
const TSIM = { RESTS, Town, T, TEAR, GOALS, isW, wx }; if (N) module.exports = TSIM; else root.TSIM = TSIM;
})(typeof window !== 'undefined' ? window : globalThis);
