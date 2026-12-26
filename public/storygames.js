'use strict';
/* 🎫 season 3's seven questions and thirteen small games, played on the stage of storyscene.js: the last picture stays behind them, darker (23 Dec; before: a flat dark box).
   (part of game.js: the server puts this file back at its `//#part storygames.js` line, inside game.js's wrapper)
   The rules did not change: 0–3 stars only open extra lines and never stop the story; the answers stay in this browser (localStorage lt_s3q), the server only hears "done".
   Pictures are drawn here as SVG. Look = public/css/storyscene.css. Try one: __lt.s3Mg('heart' | 'dough' | 'star' | 'match' | 'pull' | 'breath' | 'wet' | 'awake' | 'smoke' | 'candle' | 'fog' | 'names' | 'wake') */
const S3Q_FB = { 1: 'ใครสักคน', 2: 'ใครสักคน', 3: '(ซองเปล่า... ไม่มีคำไหนเขียนไว้)', 5: 'ใครสักคน', 7: 'พรุ่งนี้' };
function s3ans() { try { return JSON.parse(localStorage.getItem('lt_s3q') || '{}') || {}; } catch { return {}; } }
function s3q(i) { return String(s3ans()[i] || '').trim() || S3Q_FB[i] || ''; }
// 🚌 ตาเฉย asks, on the bus: his ticket, your answer under it
function s3Quiz() {
  const Q = G.s3.q, ans = s3ans(), sc = msQ, ln = ssE('.ssLn'), op = ssE('.ssOp'), g = sc.game = { skip() { }, tap: null, key: null }; let i = 0;
  $('#msCut').classList.add('quiz');
  const keep = () => { try { localStorage.setItem('lt_s3q', JSON.stringify(ans)); } catch { } };
  const none = v => /^(ไม่มี|ไม่มีใคร|ไม่มีเลย|ไม่มีสักคน|ไม่มีอะไร|nobody|noone|none|no)$/i.test(v.replace(/\s|\.|!/g, ''));
  const done = () => { $('#msCut').classList.remove('quiz'); sc.game = null; ssGo({ t: 's3', op: 'quiz' }); };
  const say = (l, then) => { ln.innerHTML = ssCard(l); op.innerHTML = ''; g.key = null; $('#msCut').classList.remove('ask'); ssView(l); g.tap = () => sc.typed ? !then && next() : sc.done(); ssType(ln.querySelector('p'), ssWord(l), then); };
  let next = () => ask();
  // answered "nobody": ป้าสมใจ knocks on the window, and the helpline stands there until you go on
  const care = () => {
    const c = G.s3.care; next = () => { }; say({ s: 'somjai', x: c.slice(1, 3).map(l => tr(l)).join(' ') }, () => {
      $('#msCut').classList.add('ask'); op.innerHTML = `<p class="sgNote">${esc(tr(c[0]))}</p><a class="sgTel" href="tel:1323">${esc(tr(c[3]))}</a><button type="button" class="ssO" data-n>ขอบคุณนะ</button>`; op.querySelector('[data-n]').onclick = () => { FX.play('click'); next = ask; ask(); };
    });
  };
  function ask() {
    if (i >= Q.length) return done();
    const q = Q[i]; next = ask; ssWay(Q.length, i / Q.length); ssE('.ssHd b').textContent = `คำถามที่ ${i + 1} จาก ${Q.length}`;
    const go = (v, reply, after) => { ans[i + 1] = v; keep(); i++; document.activeElement?.blur?.(); next = after ? care : ask; FX.play('page'); say({ s: 'choei', x: reply }); };
    say({ s: 'choei', x: q.q }, () => {
      $('#msCut').classList.add('ask');
      op.innerHTML = (q.opts ? q.opts.map((o, k) => `<button type="button" class="ssO" style="--d:${k}" data-o="${k}">${esc(tr(o))}</button>`).join('')
        : `<div class="sgIn">${q.long ? `<textarea maxlength="300" rows="3" placeholder="${esc(tr(q.ph || ''))}">${esc(ans[i + 1] || '')}</textarea>` : `<input type="text" maxlength="300" enterkeyhint="done" placeholder="${esc(tr(q.ph || ''))}" value="${esc(ans[i + 1] || '')}">`}<button type="button" class="ssO" data-ok>ตอบ</button></div><p class="sgNote">คำตอบอยู่ในเครื่องของคุณเท่านั้น ไม่มีใครเห็น</p>`)
        + `<div class="sgSk"><button type="button" class="ssNo" data-sk>ข้ามข้อนี้</button>${i ? '' : '<button type="button" class="ssNo" data-sm>ใช้คำตอบตัวอย่างทั้งหมด</button>'}</div>`;
      const f = op.querySelector('input,textarea'), ok = () => { const v = f.value.trim(); if (!v) return f.focus(); if (none(v)) go('', q.none || '(ตาเฉยเงียบไป แล้วหันมามองคุณนานกว่าทุกครั้ง)', q.care); else go(v, q.r); };
      op.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { FX.play('snap'); go(q.opts[+b.dataset.o], q.rs[+b.dataset.o]); });
      if (f) { op.querySelector('[data-ok]').onclick = ok; f.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter' && !q.long && !e.isComposing) { e.preventDefault(); ok(); } }; }
      op.querySelector('[data-sk]').onclick = g.skip = () => go('', q.none || (q.opts ? '...' : q.r));
      op.querySelector('[data-sm]')?.addEventListener('click', () => { G.s3.sample.forEach((v, k) => ans[k + 1] = v); keep(); done(); });
    });
    g.skip = () => sc.done();
  }
  ask();
}
// ---- the small games
const sgSvg = (b, v = '0 0 100 100') => `<svg viewBox="${v}" aria-hidden="true">${b}</svg>`;
const SG_STAR = 'M50 6 62.6 35.4 94.5 38.3 70.4 59.4 77.5 90.6 50 74.2 22.5 90.6 29.6 59.4 5.5 38.3 37.4 35.4Z';
const SG_ART = {
  heart: sgSvg('<path d="M50 90C22 68 7 52 7 33 7 18 18 8 31 8c8 0 15 4 19 11 4-7 11-11 19-11 13 0 24 10 24 25 0 19-15 35-43 57Z" fill="#e0476b" stroke="#7d1734" stroke-width="4"/><path d="M20 33c0-8 5-13 12-13" fill="none" stroke="#ffd3dc" stroke-width="6" stroke-linecap="round"/>'),
  dough: sgSvg('<path d="M12 56c0-22 17-36 39-36 21 0 37 14 37 34 0 18-16 28-38 28S12 74 12 56Z" fill="#f7e6c4" stroke="#9b7440" stroke-width="4"/><path d="M27 46c5-9 14-13 23-13" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M38 62c7 6 19 6 27 0" fill="none" stroke="#d9bd8a" stroke-width="4" stroke-linecap="round"/><g fill="#d9bd8a"><circle cx="66" cy="42" r="2.4"/><circle cx="73" cy="52" r="1.8"/><circle cx="32" cy="58" r="2"/></g>'),
  star: sgSvg(`<path d="${SG_STAR}" fill="#ffd45e" stroke="#a86a12" stroke-width="4" stroke-linejoin="round"/><path d="M50 6V52M50 52 94.5 38.3M50 52 77.5 90.6M50 52 22.5 90.6M50 52 5.5 38.3" stroke="#e0a52e" stroke-width="2.5"/>`),
  // the keepsakes to pair up: ลูกชุบ, a fishing rod, a paper star, ticket 99
  sweet: sgSvg('<path d="M50 22c3-9 10-13 18-13-2 8-8 13-18 13Z" fill="#4f9a45" stroke="#27642b" stroke-width="3"/><path d="M50 22c22-4 34 10 34 28 0 22-16 40-34 40S16 72 16 50c0-18 12-32 34-28Z" fill="#ef7d4d" stroke="#8c3416" stroke-width="4"/><path d="M28 46c1-9 6-14 13-15" fill="none" stroke="#ffd9bf" stroke-width="6" stroke-linecap="round"/>'),
  rod: sgSvg('<path d="M16 90 72 14" stroke="#8a5a2c" stroke-width="7" stroke-linecap="round"/><path d="M72 14c10 10 13 30 10 50" fill="none" stroke="#5b6f86" stroke-width="3"/><circle cx="82" cy="70" r="9" fill="#e2483d" stroke="#7c1c16" stroke-width="3"/><path d="M73.500 69.500h17a8.600 8.600 0 0 1-17 0Z" fill="#fff"/><circle cx="33" cy="74" r="8" fill="#d8b04a" stroke="#6e4a12" stroke-width="3"/>'),
  ticket: sgSvg('<path d="M8 28h84v14a8 8 0 0 0 0 16v14H8V58a8 8 0 0 0 0-16Z" fill="#f3dfae" stroke="#7a5a2a" stroke-width="4"/><path d="M66 30v42" stroke="#a37d42" stroke-width="3" stroke-dasharray="5 5"/><text x="36" y="60" font-size="27" font-weight="800" text-anchor="middle" fill="#8a2f3e" font-family="inherit">99</text>'),
  back: sgSvg('<path d="M50 24 75 50 50 76 25 50Z" fill="none" stroke="#e8c987" stroke-width="3"/><circle cx="50" cy="50" r="8" fill="#e8c987"/>'),
  arrow: sgSvg('<path d="M58 16 24 50l34 34V64h22V36H58Z" fill="currentColor" stroke-linejoin="round"/>'),
};
const SG = {
  heart: { t: 'แตะตอนวงแสงทับหัวใจพอดี', f: g => sgBeat(g, 1100, () => 'ตึก') },
  dough: { t: 'แตะตอนวงแสงทับแป้งพอดี ตามที่ป้านับ', f: g => sgBeat(g, 1300, i => ['หนึ่ง', 'สอง', 'สาม'][i % 3]) },
  star: { t: 'แตะจุดตามเลข พับดาวให้ทัน 12 วินาที', f: sgStar },
  match: { t: 'จับคู่ของที่ระลึกให้ครบใน 40 วินาที', f: sgMatch },
  pull: { t: 'กดลูกศรตามที่ขึ้นให้ทัน', f: sgPull, quick: 1 },          // in the middle of the storm: no card with stars afterwards, the scene runs on
  breath: { t: 'กดค้างไว้ = หายใจเข้า ปล่อย = หายใจออก', f: sgBreath, quiet: 1 },   // quiet: nothing to win, no stars
  wet: { t: 'แตะคำตามลำดับ ต่อจดหมายให้อ่านได้ใน 30 วินาที', f: sgWet },
  awake: { t: 'แตะเรื่อย ๆ อย่าให้ตาปิด', f: sgAwake, quiet: 1 },
  smoke: { t: 'เสียงมาจากทางไหน ไปทางนั้น', f: sgSmoke, quick: 1 },
  candle: { t: 'แตะเทียนที่ดับ จุดใหม่ให้ทันลม', f: sgCandle },
  fog: { t: 'ลากนิ้วตามแสงตะเกียง อย่าให้หลุด', f: sgFog },
  names: { t: 'แตะชื่อคนที่จะให้ขึ้นรถ สามคน', f: sgNames, quiet: 1 },
  wake: { t: 'แตะเรื่อย ๆ อย่าให้ตาปิด', f: g => sgAwake(g, 1), quiet: 1 },
};
const sgStars = n => `<div class="sgStars">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}" style="--d:${i}">${SG_ART.star}</i>`).join('')}</div>`;
// each ends with 0–3 stars sent to the server
function s3Mg(id) {
  const M = SG[id]; if (!M) return; if (!msQ) return msShow({ ss: 3, bg: 's3_dough', lines: [], s3mg: id });
  const sc = msQ, ov = $('#msCut'); let raf = 0, tm = 0, over = 0; const off = () => over || msQ !== sc || sc.game !== g;   // the scene moved on: a game never outlives it
  ssE('.ssLn').innerHTML = ssE('.ssOp').innerHTML = ''; ov.classList.remove('ask'); ov.classList.add('tick', 'play');
  const T = ssE('.ssTk'); T.className = 'ssTk play g-' + id; T.innerHTML = `<b class="sgT">${M.t}</b><div class="sgB"></div><div class="sgF"><div class="sgDots"></div><p></p></div>`;
  const send3 = n => { ov.classList.remove('play'); sc.game = null; ssGo({ t: 's3', op: 'mg', n, who: g.who }); };
  const stop = () => { over = 1; cancelAnimationFrame(raf); clearInterval(tm); g.key = g.tap = null; T.onpointerdown = T.onpointerup = T.onpointerleave = null; };
  const g = sc.game = {
    el: T.querySelector('.sgB'), pad: T, tap: null, key: null, get over() { return off(); }, quit: () => stop(), skip() { if (!over) { stop(); send3(0); } },
    dots(n) { T.querySelector('.sgDots').innerHTML = '<i></i>'.repeat(n); }, dot(i, ok) { T.querySelectorAll('.sgDots i')[i]?.classList.add(ok ? 'on' : 'no'); }, say(x) { const p = T.querySelector('.sgF p'); if (p) p.textContent = x; },
    loop(f) { const go = t => { if (off()) return; f(t); if (!off()) raf = requestAnimationFrame(go); }; raf = requestAnimationFrame(go); },
    clock(sec, out) { const D = T.querySelector('.sgDots'), t0 = performance.now(); D.innerHTML = '<s><u></u></s>'; D.querySelector('u').style.animation = `sgRun ${sec}s linear forwards`; tm = setInterval(() => { if (off()) clearInterval(tm); else if (performance.now() - t0 >= sec * 1000) out(); }, 200); },
    end(n) {
      if (off()) return; stop(); FX.play(M.quiet ? 'sleep' : n >= 3 ? 'levelup' : n ? 'chime' : 'click');
      if (M.quiet) return send3(n);
      if (M.quick) { g.say(''); T.querySelector('.sgB').innerHTML = sgStars(n); g.skip = () => send3(n); return setTimeout(() => { if (msQ === sc && sc.game === g) send3(n); }, 1100); }
      T.innerHTML = `${sgStars(n)}<p class="ssNe">${n >= 3 ? 'ปลดบทพูดลับแล้ว' : 'ได้ 3 ดาว จะได้ฟังบทพูดลับ'}</p>`; g.skip = () => send3(n);
      ssBtn(n >= 3 ? [['ไปต่อ', 'pri']] : [['ไปต่อ', 'pri'], ['ลองอีกครั้ง']], [() => send3(n), () => s3Mg(id)]);
    },
  };
  g.say(''); M.f(g);
}
// a ring closes on the heart (the dough): tap when it lands (±220 ms). 8 beats; 7 / 5 / 3 hits = 3 / 2 / 1 stars
function sgBeat(g, P, word) {
  const N = 8; g.el.innerHTML = `<i class="sgRing to"></i><i class="sgRing"></i><b class="sgHit">${SG_ART[P > 1200 ? 'dough' : 'heart']}</b>`; g.dots(N);
  const R = g.el.children[1], H = g.el.lastElementChild; let beat = 0, hits = 0, hit = 0, t0 = performance.now() + 600;
  const next = () => { g.dot(beat, hit); beat++; if (beat >= N) return g.end(hits >= 7 ? 3 : hits >= 5 ? 2 : hits >= 3 ? 1 : 0); t0 = performance.now() + 250; hit = 0; };
  const tap = () => { const d = performance.now() - (t0 + P); if (hit || d < -220 || d > 220) return; hit = 1; hits++; FX.play('ding'); navigator.vibrate?.(14); H.classList.remove('hit'); void H.offsetWidth; H.classList.add('hit'); g.say(tr(word(beat))); };
  g.pad.onpointerdown = tap; g.key = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(); } };
  g.loop(() => { const k = (performance.now() - t0) / P; R.style.transform = `scale(${Math.max(1, 3 - 2 * Math.max(0, k)).toFixed(3)})`; R.style.opacity = k < 0 || hit ? 0 : 1; if (k > 1.25) { if (!hit) g.say('...'); next(); } });
}
// fold the paper star: tap the six dots in order, a crease follows your finger. No miss / up to 2 / more = 3 / 2 / 1 stars
function sgStar(g) {
  const N = 6, cell = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - .5), at = cell.map(c => [11 + (c % 3) * 32 + Math.random() * 12, 14 + Math.floor(c / 3) * 48 + Math.random() * 20]); let n = 1, miss = 0;   // 3 × 2 cells, a little jitter, never overlapping
  g.el.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="" vector-effect="non-scaling-stroke"/></svg>` + at.map(([x, y], k) => `<button type="button" class="sgDot" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%">${k + 1}</button>`).join('');
  const L = g.el.querySelector('polyline'), D = [...g.el.querySelectorAll('.sgDot')]; D[0].classList.add('nx');
  const tap = k => { if (g.over || k < n - 1) return; if (k !== n - 1) { miss++; FX.play('click'); D[k].classList.remove('no'); void D[k].offsetWidth; D[k].classList.add('no'); return; } FX.play('ding'); D[k].classList.remove('nx'); D[k].classList.add('on'); L.setAttribute('points', at.slice(0, n).map(p => p.join()).join(' ')); D[n]?.classList.add('nx'); if (++n > N) g.end(!miss ? 3 : miss <= 2 ? 2 : 1); };
  D.forEach((b, k) => b.onpointerdown = () => tap(k)); g.key = e => { if (/^[1-6]$/.test(e.key)) tap(e.key - 1); }; g.clock(12, () => g.end(0));
}
// pair up the keepsakes before the town forgets them. 4 / 8 / more misses = 3 / 2 / 1 stars; out of time with 2 pairs = 1
function sgMatch(g) {
  const K = ['sweet', 'rod', 'star', 'ticket'], deck = [...K, ...K].sort(() => Math.random() - .5); let open = [], got = 0, miss = 0, busy = 0;
  g.el.innerHTML = deck.map((k, i) => `<button type="button" class="sgCard" style="--d:${i}" aria-label="การ์ดใบที่ ${i + 1}"><i>${SG_ART.back}</i><i>${SG_ART[k]}</i></button>`).join('');
  g.el.querySelectorAll('.sgCard').forEach((b, i) => b.onclick = () => {
    if (busy || g.over || b.classList.contains('up')) return; b.classList.add('up'); open.push([b, deck[i]]); FX.play('page'); if (open.length < 2) return;
    const [[x, a], [y, c]] = open; open = [];
    if (a === c) { got++; setTimeout(() => { FX.play('ding'); x.classList.add('ok'); y.classList.add('ok'); if (got === K.length) setTimeout(() => g.end(miss <= 4 ? 3 : miss <= 8 ? 2 : 1), 420); }, 240); }
    else { miss++; busy = 1; setTimeout(() => { x.classList.remove('up'); y.classList.remove('up'); busy = 0; }, 720); }
  });
  g.clock(40, () => g.end(got >= 2 ? 1 : 0));
}
// hold on to the bridge: the arrow shown, faster and faster (12 times). 11 / 8 / 5 right = 3 / 2 / 1 stars
function sgPull(g) {
  const N = 12; g.el.innerHTML = `<b class="sgArr">${SG_ART.arrow}<u></u></b><div class="sgLR"><button type="button" aria-label="ซ้าย">${SG_ART.arrow}</button><button type="button" class="r" aria-label="ขวา">${SG_ART.arrow}</button></div>`; g.dots(N);
  const A = g.el.firstElementChild, U = A.querySelector('u'), B = [...g.el.querySelectorAll('.sgLR button')]; let k = 0, hits = 0, want = 0, t0 = 0, shut = 1;
  const show = () => { if (g.over) return; if (k >= N) return g.end(hits >= 11 ? 3 : hits >= 8 ? 2 : hits >= 5 ? 1 : 0); want = Math.random() < .5 ? 0 : 1; A.className = 'sgArr' + (want ? ' r' : ''); U.style.animation = 'none'; void U.offsetWidth; U.style.animation = `sgRun ${1100 - k * 40}ms linear forwards`; t0 = performance.now(); shut = 0; };
  const res = ok => { shut = 1; g.dot(k, ok); k++; if (ok) { hits++; FX.play('ding'); } else { FX.play('click'); navigator.vibrate?.(30); } A.classList.add(ok ? 'ok' : 'no'); setTimeout(show, 140); };
  const press = d => { if (!shut && !g.over) res(d === want); };
  B.forEach((b, d) => b.onpointerdown = () => press(d)); g.key = e => { if (e.key === 'ArrowLeft') press(0); if (e.key === 'ArrowRight') press(1); };
  setTimeout(show, 500); g.loop(() => { if (!shut && performance.now() - t0 > 1100 - k * 40) res(false); });
}
// after the storm: breathe. In while you hold (4 s), out when you let go (6 s), three times; nothing to win
function sgBreath(g) {
  const IN = 'กดค้างไว้ แล้วหายใจเข้า', OUT = 'ปล่อย แล้วหายใจออกช้า ๆ'; g.el.innerHTML = '<i class="sgAir"></i><i class="sgAir b"></i>'; g.dots(3); g.say(IN);
  const [C, D] = g.el.children; let hold = 0, ph = 0, p = 0, round = 0, last = performance.now();
  const up = () => { hold = 0; }; g.pad.onpointerdown = () => { hold = 1; }; g.pad.onpointerup = g.pad.onpointerleave = up; g.key = e => { if (e.key === ' ') { e.preventDefault(); hold = 1; addEventListener('keyup', up, { once: true }); } };
  g.loop(t => {
    const dt = Math.min(.1, Math.max(0, (t - last) / 1000)); last = t;
    if (!ph && hold) { p += dt / 4; if (p >= 1) { ph = 1; p = 1; g.say(OUT); } }
    if (ph && !hold) { p -= dt / 6; if (p <= 0) { p = 0; ph = 0; g.dot(round, 1); round++; if (round >= 3) return g.end(3); g.say(IN); } }
    const s = .5 - Math.cos(p * Math.PI) / 2; C.style.transform = `scale(${(1 + s * 1.7).toFixed(3)})`; D.style.transform = `scale(${(1 + s * 2.3).toFixed(3)})`;
  });
}
// the wet letter: tap its words in order, each one dries as you find it. No miss / up to 2 / more = 3 / 2 / 1 stars; out of time = 0
const SG_WET = ['วันพุธนี้', 'ฉัน', 'จะไม่', 'ซ่อนชื่อ', 'อีกแล้ว', 'จากพี่ดำ'];
function sgWet(g) {
  const N = SG_WET.length, mix = SG_WET.map((_, i) => i); do mix.sort(() => Math.random() - .5); while (mix.every((v, i) => v === i)); let n = 0, miss = 0;
  g.el.innerHTML = `<p class="sgPap">${SG_WET.map(() => '<span></span>').join('')}</p><div class="sgWds">${mix.map(k => `<button type="button" class="sgWd" style="--r:${((k * 37) % 7) - 3}deg">${esc(tr(SG_WET[k]))}</button>`).join('')}</div>`;
  const P = g.el.querySelectorAll('.sgPap span'), B = [...g.el.querySelectorAll('.sgWd')];
  const tap = i => {
    const b = B[i]; if (g.over || !b || b.classList.contains('on')) return;
    if (mix[i] !== n) { miss++; FX.play('click'); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); return; }
    FX.play('page'); b.classList.add('on'); P[n].textContent = tr(SG_WET[n]); P[n].className = 'on'; if (++n === N) setTimeout(() => g.end(!miss ? 3 : miss <= 2 ? 2 : 1), 700);
  };
  B.forEach((b, i) => b.onclick = () => tap(i)); g.key = e => { if (/^[1-6]$/.test(e.key)) tap(e.key - 1); }; g.clock(30, () => { if (n < N) g.end(0); });
}
// 🚌 ตาเฉย's two seconds: the road at night, his eyelids. Every tap lifts them, they come down faster and faster; after 20 s nobody can hold them (nothing to win: that is the story)
function sgAwake(g, win) {   // win: the last ride, 14 s, this time the eyes never close for good
  const T = win ? 14 : 20, SAY = win ? [[0, 'ฝนหยุดแล้ว'], [4, 'โค้งนั้นอยู่ข้างหน้า'], [9, 'อีกนิดเดียว...']] : [[0, 'ฝนตกมาทั้งคืน'], [5, 'อีกนิดเดียวก็ถึงแล้ว'], [10, 'ทุกคนข้างหลังหลับกันหมด'], [15, 'อย่าหลับ...']];
  g.el.innerHTML = `<div class="sgRd">${sgSvg('<path d="M0 0h100v52H0Z" fill="#141a33"/><path d="M0 52h100v48H0Z" fill="#10131f"/><path d="M47 52h6l37 48H10Z" fill="#2a2d3c"/><path d="M47 52 10 100M53 52l37 48" stroke="#8d92a8" stroke-width=".8"/><g class="sgLn" fill="#ffe9a8"></g><path d="M50 54 88 100H12Z" fill="#ffe9a8" opacity=".1"/>', '0 0 100 100').replace('<svg', '<svg preserveAspectRatio="none"')}<i class="sgRn"></i><i class="sgLid"></i><i class="sgLid b"></i></div>`;
  const R = g.el.firstElementChild, L = R.querySelector('.sgLn'), [A, B] = R.querySelectorAll('.sgLid'); let shut = 0, t0 = performance.now(), last = t0, dark = 0, say = -1, thump = 0;
  const tap = () => { if (dark) return; shut = Math.max(0, shut - .2); navigator.vibrate?.(8); }; g.pad.onpointerdown = tap; g.key = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) tap(); } };
  g.loop(() => {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000), s = (now - t0) / 1000; last = now;
    if (dark) { const d = (now - dark) / 1000; g.say(d < .6 ? '' : d < 1.7 ? 'หนึ่ง...' : 'สอง...'); if (d > 3) g.end(3); return; }
    if (win && s >= T) return g.end(3);
    shut += dt * (s < T ? .16 + s * .045 : 3); const k = SAY.findLastIndex(x => s >= x[0]); if (k !== say) g.say(tr(SAY[say = k][1]));
    if (s > thump) { thump = s + Math.max(.8, 1.6 - s * .04); FX.play('heart'); }
    if (shut >= 1) { shut = 1; if (win || s < 6) shut = .8; else { dark = now; g.key = null; } }   // the first seconds forgive: you learn what to do
    const y = `scaleY(${shut.toFixed(3)})`; A.style.transform = B.style.transform = y; R.style.filter = shut > .3 ? `blur(${((shut - .3) * 5).toFixed(1)}px)` : '';
    L.innerHTML = [0, 1, 2, 3, 4].map(i => { const z = ((i / 5 + s * .5) % 1) ** 2.4, y0 = 52 + z * 48, w = .5 + z * 3; return `<path d="M${50 - w / 2} ${y0.toFixed(1)}h${w.toFixed(2)}v${(.8 + z * 9).toFixed(1)}h-${w.toFixed(2)}Z"/>`; }).join('');
  });
}
// 🔥 through the smoke: a voice from the left, straight ahead or the right; go that way, faster each time (9 times). 8 / 6 / 3 right = 3 / 2 / 1 stars
function sgSmoke(g) {
  const N = 9, CRY = ['ทางนี้!', 'พี่!', 'ลูก!', 'อยู่ตรงนี้!']; g.el.innerHTML = `<div class="sgSm"><i></i><i></i><i></i><b></b></div><div class="sgLR sg3">${['ซ้าย', 'ตรงไป', 'ขวา'].map((t, i) => `<button type="button" class="${['', 'u', 'r'][i]}" aria-label="${t}">${SG_ART.arrow}</button>`).join('')}</div>`; g.dots(N);
  const R = g.el.firstElementChild, V = R.lastElementChild, B = [...g.el.querySelectorAll('.sgLR button')]; let k = 0, hits = 0, want = 0, t0 = 0, shut = 1; const ms = () => 1900 - k * 90;
  const show = () => { if (g.over) return; if (k >= N) return g.end(hits >= 8 ? 3 : hits >= 6 ? 2 : hits >= 3 ? 1 : 0); want = Math.floor(Math.random() * 3); V.textContent = tr(CRY[Math.floor(Math.random() * CRY.length)]); V.className = ''; void V.offsetWidth; V.className = 'v' + want; FX.play('click'); t0 = performance.now(); shut = 0; };
  const res = ok => { shut = 1; g.dot(k, ok); k++; V.className = ''; if (ok) { hits++; FX.play('ding'); } else navigator.vibrate?.(30); R.classList.remove('ok', 'no'); void R.offsetWidth; R.classList.add(ok ? 'ok' : 'no'); setTimeout(show, 330); };
  const press = d => { if (!shut && !g.over) res(d === want); };
  B.forEach((b, d) => b.onpointerdown = () => press(d)); g.key = e => { const d = ['ArrowLeft', 'ArrowUp', 'ArrowRight'].indexOf(e.key); if (d >= 0) { e.preventDefault(); press(d); } };
  setTimeout(show, 600); g.loop(() => { if (!shut && performance.now() - t0 > ms()) res(false); });
}
// 🕯️ candles in the wind for 18 s: tap the ones that went out. More of them when the town came to listen. Lit 85 / 65 / 40% of the time = 3 / 2 / 1 stars
function sgCandle(g) {
  const N = me.s3?.f?.eulogy ? 12 : 6, T = 18, lit = Array(N).fill(false);
  g.el.innerHTML = Array.from({ length: N }, (_, i) => `<button type="button" class="sgCn" aria-label="เทียนเล่มที่ ${i + 1}">${sgSvg('<ellipse cx="30" cy="92" rx="20" ry="6" fill="#7a5a2a"/><path d="M20 44h20v46H20Z" fill="#fff3d6" stroke="#c9a96a" stroke-width="2"/><path d="M30 44v-8" stroke="#4a3520" stroke-width="3"/><path class="fl" d="M30 6c9 12 11 18 11 23a11 11 0 0 1-22 0c0-5 2-11 11-23Z" fill="#ffb52e"/><path class="fl" d="M30 18c4 6 5 9 5 12a5 5 0 0 1-10 0c0-3 1-6 5-12Z" fill="#fff6c9"/>', '0 0 60 100')}</button>`).join('');
  const B = [...g.el.querySelectorAll('.sgCn')], t0 = performance.now(); let last = t0, sum = 0, all = 0, gust = 2200;
  const tap = i => { if (g.over || !B[i] || lit[i]) return; lit[i] = true; B[i].classList.add('on'); FX.play('ding'); };
  B.forEach((b, i) => b.onpointerdown = () => tap(i));
  g.loop(() => {
    const now = performance.now(), t = now - t0, dt = Math.min(200, now - last); last = now; if (t > 3500) { sum += dt * lit.filter(Boolean).length / N; all += dt; }   // the first seconds are for lighting them all
    if (t > gust && t < T * 1000 - 2500) { gust = t + 1500 - t / 40; const on = lit.map((v, i) => v ? i : -1).filter(i => i >= 0).sort(() => Math.random() - .5).slice(0, N > 6 ? 2 : 1); on.forEach(i => { lit[i] = false; B[i].classList.remove('on'); }); if (on.length) { FX.play('whoosh'); g.el.classList.remove('wd'); void g.el.offsetWidth; g.el.classList.add('wd'); } }
  });
  g.clock(T, () => { const p = sum / (all || 1); g.end(p >= .85 ? 3 : p >= .65 ? 2 : p >= .4 ? 1 : 0); });
}
// 🌫️ a lantern swings in the fog for 16 s: keep your finger (mouse, ← →) on it. 75 / 55 / 30% of the time near it = 3 / 2 / 1 stars
function sgFog(g) {
  const T = 16; g.el.innerHTML = `<div class="sgFg"><b class="lt"></b><b class="me"></b><i></i><i></i></div>`;
  const R = g.el.firstElementChild, [L, M] = R.querySelectorAll('b'), t0 = performance.now(), ph = Math.random() * 6; let x = .5, last = t0, near = 0, all = 0, key = 0;
  const to = e => { const b = R.getBoundingClientRect(); x = clamp((e.clientX - b.left) / b.width, .04, .96); }; R.onpointerdown = e => { R.setPointerCapture?.(e.pointerId); to(e); }; R.onpointermove = e => { if (e.buttons || e.pointerType === 'mouse') to(e); };
  g.key = e => { const d = ['ArrowLeft', 'ArrowRight'].indexOf(e.key); if (d >= 0) { e.preventDefault(); key = (d ? 1 : -1); clearTimeout(g.kt); g.kt = setTimeout(() => key = 0, 550); } };
  g.loop(() => {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000), s = (now - t0) / 1000; last = now; x = clamp(x + key * dt * .8, .04, .96);
    const l = .5 + .3 * Math.sin(s * (.8 + s * .02) + ph) + .13 * Math.sin(s * 2.1 + ph * 2), ok = Math.abs(l - x) < .12; if (s > 1.2) { all += dt; if (ok) near += dt; }
    L.style.left = l * 100 + '%'; M.style.left = x * 100 + '%'; R.classList.toggle('ok', ok); R.style.setProperty('--f', Math.min(1, .45 + s / T * .5).toFixed(2));
  });
  g.clock(T, () => { const p = near / (all || 1); g.end(p >= .75 ? 3 : p >= .55 ? 2 : p >= .3 ? 1 : 0); });
}
// ✍️ three names for three tickets; tap again = take the name back
function sgNames(g) {
  const A = msQ.s3who || ['joe', 'may', 'tonkla', 'nuan', 'james', 'd_doctor'], W = [];
  g.el.innerHTML = `<div class="sgNm">${A.map(id => { const f = folkById(id); return `<button type="button"><span>${f ? fkPic(f) : ''}</span><b>${esc(msNm(id))}</b></button>`; }).join('')}</div><button type="button" class="pri sgOk" disabled>เขียนลงตั๋ว</button>`;
  const B = [...g.el.querySelectorAll('.sgNm button')], K = g.el.lastElementChild, say = () => { g.say(`${W.length}/3`); K.disabled = W.length < 3; B.forEach((b, i) => b.classList.toggle('on', W.includes(A[i]))); };
  B.forEach((b, i) => b.onclick = () => { const k = W.indexOf(A[i]); if (k >= 0) W.splice(k, 1); else if (W.length < 3) W.push(A[i]); else return; FX.play('snap'); say(); });
  K.onclick = () => { g.who = W; g.end(3); }; g.key = e => { const b = /^[1-9]$/.test(e.key) && B[e.key - 1]; if (b) b.onclick(); else if (e.key === 'Enter' && !K.disabled) { e.preventDefault(); K.onclick(); } }; say();
}
