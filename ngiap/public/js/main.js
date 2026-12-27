// หน้าเล่นขั้น A: ปุ่ม หน้าจอ วงจรเกม และสมุดผลลองเล่นในเครื่องนี้
(() => {
const $ = i => document.getElementById(i), { Game, WEAPON, ITEM } = SIM, touch = matchMedia('(pointer:coarse)').matches, KEY = 'ngiap_a1', STEP = 1 / 60;
let g, mode = 'title', book = { runs: [], mute: 0, blood: 1, calm: matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 0 }, acc = 0, last = 0, slow = 0, beat = 0, moan = 3, voiceT = 0, told = {}, sayT = 0, mapDone = 0, guide = null, net = null, room = (/^#r-([a-z0-9]{4,12})$/.exec(location.hash) || [])[1] || '';
try { Object.assign(book, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* เล่นได้แม้เก็บไม่ได้ */ } const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(book)); } catch { /* เล่นได้แม้เก็บไม่ได้ */ } };
const v = new View($('cv')), K = {}, inp = { mx: 0, my: 0, run: 0, sneak: 0, aim: null, hold: false, assist: touch ? .4 : .16 }, mouse = { x: innerWidth / 2 + 80, y: innerHeight / 2, down: 0 }, st = { L: null, R: null }; let sneakOn = 0, aimThrow = 0;
document.body.classList.toggle('touch', touch);

const say = (t, s = 3.2) => { $('say').textContent = t; $('say').classList.add('on'); sayT = s; };
const tip = (k, t, s) => { if (!told[k]) { told[k] = 1; say(t, s || 5); } };
const show = id => { for (const x of ['title', 'pause', 'end', 'lobby']) $(x).hidden = x !== id; $('hud').hidden = !!id; };
const fresh = () => { if (net) { net.close(); net = null; } g = new Game((Math.random() * 4e9) >>> 0); if (!mapDone) { v.bake(g.m); mapDone = 1; } v.marks = []; v.rings = []; v.cam = null; };
// เข้าโลกของเพื่อน
function joinRoom() {
  SND.start(); SND.mute(!!book.mute); $('lobN').textContent = 'กำลังเข้าเมือง'; const n = new NET.Net(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws?r=${room}`, c => { if (c) { if (c === 4001 && book.rooms) { delete book.rooms[room]; keep(); } net = null; n.close(); fresh(); mode = 'title'; show('title'); $('note').textContent = c === 4002 ? 'เมืองนี้เต็มแล้ว 8 คน' : c === 4001 ? 'ไม่มีเมืองนี้แล้ว ให้เพื่อนส่งลิงก์ใหม่' : c === 4004 ? 'เปิดเมืองนี้ในอีกหน้าต่างแล้ว' : c === 4003 ? 'ตอนนี้เปิดเมืองนี้ไม่ได้ ลองใหม่อีกสักพัก' : 'ต่อเซิร์ฟเวอร์ไม่ได้'; room = ''; back(); $('go').textContent = 'ออกจากบ้าน'; return; } const L = Object.entries({ ...book.rooms, [room]: { k: n.token, t: Date.now() } }).sort((a, b) => b[1].t - a[1].t).slice(0, 3); book.rooms = Object.fromEntries(L); keep(); if (net !== n) { if (net) net.close(); net = n; g = n; v.marks = []; v.rings = []; v.cam = null; ready(); } }, undefined, (book.rooms && book.rooms[room] || {}).k);
  n.onAgain = () => { v.marks = []; v.rings = []; v.cam = null; ready(); };
}
const again = () => { if (net) { if (net.over) net.send({ again: 1 }); else ready(); } else begin(); };
function begin() { book.go = (book.go || 0) + 1; keep(); tell(); SND.start(); SND.mute(!!book.mute); fresh(); ready(); }
function ready() { mode = 'play'; show(''); told = {}; sneakOn = 0; aimThrow = 0; st.L = st.R = null; inp.hold = false; inp.aim = null; mouse.down = 0; last = 0; tip('go', 'ค้นบ้านก่อน แล้วออกประตูหลัง', 5); }
function pause(on) { if (mode !== 'play' && mode !== 'pause') return; mode = on ? 'pause' : 'play'; show(on ? 'pause' : ''); $('pauseN').hidden = !net; if (!net) SND.pause(on); last = 0; for (const k in K) K[k] = 0; st.L = st.R = null; mouse.down = 0; stick(); }
const mmss = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
function finish() {
  const s = g.st, win = g.over === 'win', bit = net ? g.p.bit : s.bites > 0; mode = 'end'; book.runs.push({ c: net ? 1 : 0, o: g.over, t: Math.round(g.t), b: s.bottles, s: s.speaker, n: s.bites, k: s.kills, r: g.rung ? 1 : 0 }); if (book.runs.length > 200) book.runs.shift(); keep(); tell();
  $('endT').textContent = win ? bit ? 'กลับถึงบ้าน แต่ไม่ปลอดภัย' : 'รอดแล้ว' : 'คืนนี้ไม่รอด'; $('end').className = 'sheet ' + (win ? bit ? 'bit' : 'win' : 'dead');
  $('endS').textContent = win ? bit ? 'ได้วิทยุกลับมา แต่แผลที่ถูกกัดจะไม่หายเอง เหลือเวลาอีก 3 วัน' : 'วิทยุดังซ่าอยู่ข้างเตียง มีคนอื่นอยู่ในคลื่นนี้ไหมนะ' : g.rung ? 'วิทยุยังดังอยู่ข้างตัว ไม่มีใครตอบกลับ' : 'วิทยุยังอยู่ในร้านชำ';
  $('endR').innerHTML = [['เวลา', mmss(g.t)], ['ถูกเห็น', s.seen + ' ครั้ง'], ['ถูกกัด', s.bites + ' ครั้ง'], ['ล้มได้', s.kills + ' ตัว']].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  $('why').hidden = win || !!net; $('again').textContent = net ? 'เล่นกับเพื่อนอีกรอบ' : 'ลองอีกรอบ'; for (const b of $('why').querySelectorAll('button')) b.classList.remove('on'); $('copied').textContent = ''; count(); setTimeout(() => { show('end'); $('again').focus({ preventScroll: true }); }, win ? 500 : 1300);
}
// บนเว็บจริง (/ngiap/) ส่งผลลองเล่นเป็นตัวเลขล้วน ไม่มีชื่อ · เปิดจากที่อื่นไม่ส่งอะไรเลย
const LIVE = /^https?:$/.test(location.protocol) && location.pathname.startsWith('/ngiap/');
function tell() { if (!LIVE) return; if (!/^[a-f0-9]{16}$/.test(book.id)) { book.id = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join(''); keep(); } const R = book.runs.filter(r => !r.c), f = k => R.filter(k).length;
  fetch('stat', { method: 'POST', keepalive: true, body: JSON.stringify({ id: book.id, go: book.go || 0, n: R.length, sec: R.reduce((a, r) => a + r.t, 0), win: f(r => r.o === 'win'), clean: f(r => r.o === 'win' && !r.n), radio: f(r => r.r), lure: f(r => r.b || r.s), mob: f(r => r.w === 'mob'), see: f(r => r.w === 'see'), ctl: f(r => r.w === 'ctl'), lost: f(r => r.w === 'lost'), touch: touch ? 1 : 0 }) }).catch(() => { }); }
const count = () => { const n = book.runs.length, w = book.runs.filter(r => r.o === 'win').length; $('count').textContent = n ? `เล่นแล้ว ${n} รอบ รอด ${w} รอบ` : ''; $('best').textContent = $('count').textContent; };
const report = () => { const R = book.runs.filter(r => !r.c), f = k => R.filter(k).length; return `เมืองเงียบ ห้องเดียว | เล่น ${R.length} รอบ รอด ${f(r => r.o === 'win')} (ไม่ถูกกัด ${f(r => r.o === 'win' && !r.n)}) | ถึงวิทยุ ${f(r => r.r)} | รอบที่ใช้ขวด ${f(r => r.b)} ใช้เสียงตามสาย ${f(r => r.s)} | ตายเพราะ: โดนรุม ${f(r => r.w === 'mob')} มองไม่ทัน ${f(r => r.w === 'see')} คุมไม่ถนัด ${f(r => r.w === 'ctl')} ไม่รู้ต้องทำอะไร ${f(r => r.w === 'lost')} | ${touch ? 'มือถือ' : 'คอม'} | รอบละ ${mmss(R.reduce((a, r) => a + r.t, 0) / (R.length || 1))}`; };

// ---------- คำสั่งครั้งเดียว ----------
const act = { push: () => g.push(), use: () => g.use(), light: () => { if (net) g.torch(); else g.p.light ^= 1; SND.play('no', .25); tip('light', 'เปิดไฟแล้วเห็นไกล และถูกเห็นไกลเหมือนกัน'); }, sneak: () => { sneakOn ^= 1; }, swap: () => g.nextWeapon(), aid: () => g.bandage(), bottle: () => { if (g.p.bottle) aimThrow = aimThrow ? 0 : 6; }, pause: () => pause(mode === 'play') };
const doThrow = () => { if (aimThrow) { g.throwTo(aimThrow); aimThrow = 0; } };
for (const b of document.querySelectorAll('[data-a]')) { const f = e => { e.preventDefault(); e.stopPropagation(); if (mode === 'play' || b.dataset.a === 'pause') act[b.dataset.a](); }; b.addEventListener('pointerdown', f); b.addEventListener('keydown', e => { if (e.key === 'Enter') f(e); }); }

// ---------- คอม ----------
const MAPK = { Space: 'push', KeyE: 'use', KeyF: 'light', KeyR: 'swap', KeyH: 'aid', Escape: 'pause' };
addEventListener('keydown', e => { if (mode === 'title' && e.code === 'Enter' && document.activeElement === document.body) return begin(); if (e.repeat || mode === 'title' || mode === 'end') return; K[e.code] = 1; if (mode === 'pause' && e.code !== 'Escape') return; if (MAPK[e.code]) { e.preventDefault(); act[MAPK[e.code]](); } if (e.code === 'KeyQ' && g.p.bottle) aimThrow = 6; if (e.code === 'KeyC') sneakOn ^= 1; });
addEventListener('keyup', e => { K[e.code] = 0; if (e.code === 'KeyQ' && mode === 'play') doThrow(); });
addEventListener('blur', () => { if (mode === 'play' && !net) pause(true); else if (net) { for (const k in K) K[k] = 0; mouse.down = 0; } }); document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !net) pause(true); });
const cv = $('cv'); cv.addEventListener('contextmenu', e => e.preventDefault());
// ---------- เมาส์และนิ้ว ----------
const stick = () => { for (const s of ['L', 'R']) { const q = st[s], el = $('st' + s); el.classList.toggle('on', !!q); if (q) { el.style.transform = `translate(${q.x0}px,${q.y0}px)`; const d = Math.hypot(q.x - q.x0, q.y - q.y0), k = Math.min(1, 46 / (d || 1)); el.firstElementChild.style.transform = `translate(${(q.x - q.x0) * k}px,${(q.y - q.y0) * k}px)`; el.classList.toggle('far', s === 'L' && d > 62); } } };
cv.addEventListener('pointerdown', e => { if (mode !== 'play') return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch { /* บางเครื่องไม่มี */ }
  if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; if (e.button === 0) { if (g.p.grabs.length) act.push(); else if (aimThrow) doThrow(); else mouse.down = 1; } if (e.button === 2) act.push(); return; }
  const s = e.clientX < innerWidth * .45 ? 'L' : 'R'; if (!st[s]) { st[s] = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, t: performance.now() }; stick(); } });
cv.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; return; } for (const s of ['L', 'R']) if (st[s] && st[s].id === e.pointerId) { st[s].x = e.clientX; st[s].y = e.clientY; stick(); } });
const up = e => { if (e.pointerType === 'mouse') { if (e.button === 0) mouse.down = 0; return; } for (const s of ['L', 'R']) if (st[s] && st[s].id === e.pointerId) { const q = st[s]; st[s] = null; stick(); if (s === 'R' && mode === 'play' && e.type === 'pointerup') { if (aimThrow) { if (Math.hypot(q.x - q.x0, q.y - q.y0) > 14) doThrow(); } else if (performance.now() - q.t < 200 && g.p.charge < .01) tapHit(); } } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
// แตะเร็ว = ฟาดเบาๆ ใส่ตัวที่ใกล้ที่สุด
function tapHit() { const p = g.p; if (p.grabs.length) return act.push(); // ตกใจแตะตรงไหนก็หลุดได้
  let b = null, bd = WEAPON[g.weapon.k].reach + .9; for (const z of g.z) { if (z.st === 'dead') continue; const d = Math.hypot(z.x - p.x, z.y - p.y) + (z.down > 0 ? .5 : 0); if (d < bd && g.los(p.x, p.y, z.x, z.y)) { bd = d; b = z; } } if (b) p.a = Math.atan2(b.y - p.y, b.x - p.x); if (net) g.tap(p.a); else g.swing(.25); }
function read() {
  const p = g.p; inp.mx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0); inp.my = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0); inp.run = K.ShiftLeft || K.ShiftRight ? 1 : 0; inp.sneak = sneakOn || K.ControlLeft ? 1 : 0; inp.aim = null; inp.hold = false;
  if (st.L) { const dx = st.L.x - st.L.x0, dy = st.L.y - st.L.y0, d = Math.hypot(dx, dy); if (d > 8) { const q = Math.min(1, d / 46); inp.mx = dx / d * q; inp.my = dy / d * q; if (d > 62) { inp.run = 1; if (!sneakOn) inp.sneak = 0; } } }
  if (st.R) { const dx = st.R.x - st.R.x0, dy = st.R.y - st.R.y0, d = Math.hypot(dx, dy); if (d > 14) { inp.aim = Math.atan2(dy, dx); if (aimThrow) aimThrow = 2 + Math.min(9, (d - 14) / 9); } if (!aimThrow) inp.hold = d > 14 && performance.now() - st.R.t > 90; }
  if (!touch && v.cam) { const [x, y] = v.toWorld(mouse.x, mouse.y); inp.aim = Math.atan2(y - p.y, x - p.x); if (aimThrow) aimThrow = Math.hypot(x - p.x, y - p.y); inp.hold = !!mouse.down && !aimThrow; }
}

// ---------- เหตุการณ์ → เสียงและข้อความ ----------
const at = (k, x, y, vol, far) => { const dx = x - g.p.x, dy = y - g.p.y, d = Math.hypot(dx, dy); SND.play(k, vol * Math.max(0, 1 - d / far) ** 1.4, dx / 12); };
function event(e) {
  v.event(e, g); const P = SND.play;
  if (e.far && e.px != null) { const T = { step: ['step', .25, 12], swing: ['swing', .4, 14], push: ['push', .5, 16], grab: ['grab', .7, 22], bite: ['bite', .7, 22], break: ['break', .6, 14], door: ['door', .5, 14], pry: ['pry', .7, 20], throw: ['swing', .4, 14] }[e.k]; if (T) at(T[0], e.px, e.py, T[1], T[2]); if (e.k === 'grab') say('เพื่อนถูกจับ', 1.6); }
  if (e.k === 'downed') say(e.far ? 'เพื่อนล้มแล้ว ไปช่วยภายใน 45 วิ' : 'ล้มแล้ว รอเพื่อนมาช่วย', 4); if (e.k === 'helped') say(e.to === g.p.id ? 'เพื่อนช่วยให้ลุกแล้ว' : 'ช่วยเพื่อนลุกแล้ว', 2.5); if (e.k === 'up' && net) say(e.far ? 'เพื่อนถึงบ้านแล้ว' : 'ถึงบ้านแล้ว รอเพื่อน', 3); if (e.k === 'radio' && e.far) return say('เพื่อนได้วิทยุแล้ว สัญญาณดังทั้งตลาด', 5);
  if (e.far && !['hit', 'kill', 'cry', 'bang', 'crash', 'glass', 'alarm', 'speaker', 'win', 'dead'].includes(e.k)) return;
  switch (e.k) {
    case 'step': P(e.m === 'run' ? 'run' : 'step', e.m === 'sneak' ? .12 : e.m === 'walk' ? .4 : .7); break;
    case 'swing': P('swing', .6); break; case 'hit': P('hit', .5 + e.q * .5); break; case 'kill': P(e.how === 'stomp' ? 'stomp' : 'hit', 1); if (e.how === 'back') say('ล้มเงียบ', 1.4); break; case 'push': P('push', .8); break;
    case 'bang': at('bang', e.x, e.y, .8, 22); break; case 'crash': at('crash', e.x, e.y, 1, 30); break; case 'pry': P('pry', .8); break; case 'cry': at('cry', e.x, e.y, .8, 26); tip('cry', 'มันเห็นแล้ว และกำลังเรียกตัวอื่น', 3.5); break; case 'glass': at('glass', e.x, e.y, 1, 24); break;
    case 'grab': P('grab', 1); if (navigator.vibrate) try { navigator.vibrate(120); } catch { /* ไม่มีสั่น */ } break; case 'bite': P('bite', 1); say('ถูกกัด', 2); break;
    case 'get': P('get', .8); say('ได้' + e.n, 2); break; case 'door': P('door', .7); break; case 'no': P('no', .6); break; case 'tired': P('tired', .6); tip('tired', 'หมดแรง ถอยไปพักก่อน', 3); break; case 'break': P('break', 1); say(e.n + 'หักแล้ว', 2.5); break; case 'heal': P('heal', .7); break;
    case 'fall': tip('fall', 'มันล้มแล้ว ฟาดซ้ำทีเดียวจบ', 3.5); break; case 'radio': P('radio', 1); say('สัญญาณกันขโมยดัง รีบออกไป', 5); break; case 'alarm': P('alarm', .5); break;
    case 'speaker': at('chime', g.m.speaker.x, g.m.speaker.y, 1, 90); voiceT = 2.4; say('เสียงตามสายดังจากฝั่งตลาด', 4); break; case 'win': P('win', 1); break; case 'dead': P('dead', 1); break;
  }
}
// ---------- หน้าจอ ----------
const txt = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; }, vis = (id, on) => { const e = $(id); if (e.hidden === !!on) e.hidden = !on; };
// จุดบนทางเดินจริงที่อยู่ข้างหน้า 9 ช่อง จะได้ไม่ชี้ทะลุกำแพง
function route(t) { const p = g.p; if (g.los(p.x, p.y, t.x, t.y, 'opaque')) return null; let gx = Math.floor(t.x), gy = Math.floor(t.y); if (g.m.solid[gy * 60 + gx]) for (const [i, j] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) if (!g.m.solid[(gy + j) * 60 + gx + i]) { gx += i; gy += j; break; } const f = g.field(gx, gy, 2); let x = Math.floor(p.x), y = Math.floor(p.y); const m = f[y * 60 + x]; if (m >= 1e9) return null; for (let n = 0; n < 9 && f[y * 60 + x] > 0; n++) { let b = f[y * 60 + x], q = null; for (const [i, j] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) { const w = f[(y + j) * 60 + x + i]; if (w < b) { b = w; q = [x + i, y + j]; } } if (!q) break; [x, y] = q; } return { x: x + .5, y: y + .5, m }; }
function hud() {
  const p = g.p, w = g.weapon, W = WEAPON[w.k], n = p.act || p.grabs.length ? null : g.near(); txt('goalT', ['ออกจากบ้านทางประตูหลัง', 'หาวิทยุในห้องเก็บของร้านชำ', 'เอาวิทยุกลับขึ้นชั้นบน'][g.goal]);
  txt('wn', W.n); $('wb').style.width = W.max ? w.hp / W.max * 100 + '%' : '0'; $('wp').classList.toggle('low', !!W.max && w.hp / W.max < .25); $('wp').classList.toggle('one', p.ws.length < 2); $('wb').parentNode.hidden = !W.max;
  vis('bBot', p.bottle); txt('nBot', String(p.bottle)); $('bBot').classList.toggle('on', !!aimThrow); vis('bAid', p.aid); txt('nAid', String(p.aid)); $('bAid').classList.toggle('need', p.hp < 70);
  vis('bUse', n || p.act); if (n) txt('useT', n.n); else if (p.act) txt('useT', { box: 'กำลังค้น', aid: 'กำลังพันแผล', radio: 'กำลังหยิบ', ctrl: 'กำลังเปิดเครื่อง', pry: 'กำลังงัด', stairs: 'กำลังขึ้น' }[p.act.k]);
  $('bLight').classList.toggle('on', !!p.light); $('bSneak').classList.toggle('on', !!inp.sneak); $('bPush').classList.toggle('now', p.grabs.length > 0); vis('grab', p.grabs.length);
  vis('sta', p.sta < 99); $('staB').style.width = p.sta + '%'; $('sta').classList.toggle('low', p.sta < 25); vis('hp', p.hp < 99); txt('hpT', p.hp > 60 ? 'บาดเจ็บ' : p.hp > 33 ? 'เจ็บหนัก' : 'ใกล้ตาย');
  vis('mate', net); if (net) { txt('mateT', g.state === 'lost' ? 'สัญญาณหลุด กำลังต่อใหม่' : p.st === 'down' ? 'ล้มอยู่ อีก ' + Math.ceil(p.dn) + ' วิ' : p.st === 'dead' ? 'ไม่รอด ดูเพื่อนเล่นต่อ' : p.st === 'safe' ? 'ถึงบ้านแล้ว รอเพื่อน' : 'อยู่ด้วยกัน ' + (g.crew || 1) + ' คน'); $('mate').classList.toggle('bad', g.state === 'lost' || !!p.st && p.st !== 'safe'); if (p.st) { guide = null; vis('way', 0); txt('dist', ''); return; } }
  // บอกทาง: ลูกศรหมุนรอบตัว (view.js) ระยะต่อท้ายภารกิจ และป้ายเหนือเป้าเมื่อมองเห็น
  const t = g.goal === 0 ? { x: 23.5, y: 52.5, n: 'ประตูหลัง' } : g.goal === 1 ? { ...g.m.radio, n: 'วิทยุ' } : { ...g.m.stairs, n: 'บ้าน' }, r = route(t); guide = r ? Math.atan2(r.y - p.y, r.x - p.x) : null; txt('dist', r ? Math.round(r.m) + ' ม.' : ''); vis('way', !r);
  if (!r) { const lim = (v, a, b) => Math.max(a, Math.min(b, v)), X = lim((t.x - v.cam.x) * v.Z + v.w / 2, 60, v.w - 60), Y = lim((t.y - v.cam.y) * v.Z + v.h / 2 - v.Z * .9, 60, v.h - 40); $('way').style.transform = `translate(${X}px,${Y}px) translate(-50%,-50%)`; txt('wayT', t.n); }
}

function frame(ts) {
  requestAnimationFrame(frame); const dt = Math.min(.05, last ? (ts - last) / 1000 : 0), raw = last ? ts - last : 16; last = ts; if (!g) return;
  if (mode === 'title') { g.t += dt; for (const z of g.z) if (z.st !== 'dead') g.zstep(z, dt); g.ev.length = 0; const a = ts / 26000; v.draw(g, dt, { show: [35 + Math.cos(a) * 1.5, 33 + Math.sin(a * .7) * .6], calm: 1 }); return; }
  if (mode === 'pause' && !net || mode === 'lobby') return;
  if (mode === 'play' || mode === 'pause') {
    // เครื่องช้า: ลดความละเอียดภาพเอง
    slow += raw > 26 ? 1 : -.4; if (slow < 0) slow = 0; if (slow > 70 && v.q > .55) { v.q *= .8; slow = 0; v.resize(); }
    if (mode === 'pause') Object.assign(inp, { mx: 0, my: 0, run: 0, aim: null, hold: false }); else read(); acc += dt; while (acc >= STEP) { acc -= STEP; g.step(STEP, { ...inp }); for (const e of g.ev) event(e); g.ev.length = 0; if (g.over) break; }
    if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
    const near = g.z.filter(z => z.st !== 'dead').reduce((b, z) => { const d = Math.hypot(z.x - g.p.x, z.y - g.p.y); return d < b[0] ? [d, z] : b; }, [99]), hot = g.p.grabs.length || near[1] && near[1].st === 'chase' && near[0] < 6; if (hot || g.p.hp < 40) { beat -= dt; if (beat <= 0) { beat = g.p.grabs.length ? .42 : hot ? .7 : 1; SND.play('beat', .5); } }
    moan -= dt; if (moan <= 0) { moan = 2 + Math.random() * 5; if (near[1] && near[0] < 14) at('moan', near[1].x, near[1].y, .5, 15); } if (g.spk.on > 0) { voiceT -= dt; if (voiceT <= 0) { voiceT = 1.5; at('voice', g.m.speaker.x, g.m.speaker.y, .8, 80); } } SND.rain(g.rain);
    if (near[1] && near[0] < 7 && v.cam && near[1].va > .6 && g.t > 8 && g.p.y > 52) tip('sneak', touch ? 'กดปุ่มย่องเพื่อเดินเงียบ มันมองเห็นข้างหน้าเท่านั้น' : 'กด C เพื่อย่อง มันมองเห็นข้างหน้าเท่านั้น'); if (g.rain > .6) tip('rain', 'ฝนตก เสียงเดินเบาลง และมันมองไม่ไกล');
    if (g.over) finish();
  } else SND.rain(0);
  v.draw(g, dt, { guide, aimThrow: aimThrow || 0, mouse: !touch, calm: book.calm }); if (mode === 'play') hud();
}
// ---------- ปุ่มในหน้าต่าง ----------
$('go').onclick = () => room ? joinRoom() : begin(); $('again').onclick = again;
const link = () => location.origin + location.pathname + '#r-' + room;
$('co').onclick = async () => { $('co').disabled = true; try { const r = await fetch('api/new', { method: 'POST' }), j = await r.json(); if (!j.id) throw 0; room = j.id; history.replaceState(null, '', '#r-' + room); $('lobL').textContent = link(); $('lobN').textContent = ''; mode = 'lobby'; show('lobby'); } catch { $('note').textContent = 'ตอนนี้เปิดเมืองใหม่ไม่ได้ ลองอีกครั้ง'; } $('co').disabled = false; };
$('lobC').onclick = async () => { try { await navigator.clipboard.writeText(link()); $('lobN').textContent = 'คัดลอกแล้ว ส่งให้เพื่อนได้เลย'; } catch { $('lobN').textContent = 'กดค้างที่ลิงก์เพื่อคัดลอก'; } }; $('lobGo').onclick = joinRoom;
if (!LIVE) $('town').hidden = false; if (LIVE) { room = ''; $('anon').hidden = false; tell(); }
// เมืองล่าสุดที่เคยเล่นบนเครื่องนี้
let online = 0; const lastRoom = () => Object.entries(book.rooms || {}).sort((a, b) => b[1].t - a[1].t).map(x => x[0])[0], back = () => { $('old').hidden = !online || !!room || !lastRoom(); }; $('old').onclick = () => { room = lastRoom(); history.replaceState(null, '', '#r-' + room); joinRoom(); };
if (room) $('go').textContent = 'เข้าไปหาเพื่อน'; else if (!LIVE && /^https?:$/.test(location.protocol) && !/claude/.test(location.hostname)) fetch('api/ok').then(r => r.ok && r.json()).then(j => { if (j && j.ok) $('co').hidden = false; online = 1; back(); }).catch(() => { }); $('resume').onclick = () => pause(false); $('restart').onclick = () => { SND.pause(false); room = ''; begin(); };
const sw = () => { for (const [id, k, inv] of [['sMute', 'mute', 1], ['sBlood', 'blood', 0], ['sCalm', 'calm', 0]]) $(id).setAttribute('aria-pressed', String(inv ? !book[k] : !!book[k])); v.blood = !!book.blood; }; for (const [id, k] of [['sMute', 'mute'], ['sBlood', 'blood'], ['sCalm', 'calm']]) $(id).onclick = () => { book[k] = book[k] ? 0 : 1; SND.mute(!!book.mute); sw(); keep(); }; sw();
for (const b of $('why').querySelectorAll('button')) b.onclick = () => { for (const x of $('why').querySelectorAll('button')) x.classList.toggle('on', x === b); book.runs[book.runs.length - 1].w = b.dataset.w; keep(); tell(); };
$('copy').onclick = async () => { const s = report(); try { await navigator.clipboard.writeText(s); $('copied').textContent = 'คัดลอกแล้ว วางส่งให้คนทำเกมได้เลย'; } catch { $('copied').textContent = s; } };
$('anyway').onclick = () => document.body.classList.add('anyway');
addEventListener('resize', () => { v.resize(); }); count();
(document.fonts && document.fonts.load ? Promise.race([Promise.all([document.fonts.load('700 30px "Chakra Petch"', 'ก'), document.fonts.load('700 30px "Chakra Petch"', 'a')]), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).catch(() => { }).then(() => { fresh(); g.rain = .8; document.body.classList.add('ready'); requestAnimationFrame(frame); });
window.__ng = { get g() { return g; }, v, begin, report, get mode() { return mode; } };
})();
