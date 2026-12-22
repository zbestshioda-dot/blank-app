'use strict';
// Sound (MP3 clips with Web Audio fallback) + visual effects.
window.FX = (() => {
  // ------------------------------------------------------------------ settings
  const st = { sfx: true, liteAudio: navigator.deviceMemory > 0 && navigator.deviceMemory <= 2, ambience: true, music: true, vol: 0.9, voice: true };
  try { Object.assign(st, JSON.parse(localStorage.getItem('lt_audio') || '{}')); } catch { }
  const save = () => { try { localStorage.setItem('lt_audio', JSON.stringify(st)); } catch { } };

  // ------------------------------------------------------------------ audio graph
  let ac = null, master, sfxBus, musicBus, noiseBuf, uiBus;
  function ensure() {
    if (ac) { if (ac.state !== 'running') ac.resume().catch(() => { }); return ac; }   // iOS can leave it 'interrupted' after a call / lock
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ac = new AC();
    master = ac.createGain(); master.gain.value = Number.isFinite(+st.vol) ? Math.max(0, Math.min(1, +st.vol)) : 0.9; master.connect(ac.destination);
    sfxBus = ac.createGain(); sfxBus.gain.value = st.sfx ? 0.55 : 0; sfxBus.connect(master);
    uiBus = ac.createGain(); uiBus.connect(sfxBus);   // 🫧 cozy UI voice: dry + a soft, dark little room echo
    { const d = ac.createDelay(0.5), fb = ac.createGain(), lp = ac.createBiquadFilter(), wet = ac.createGain();
      d.delayTime.value = 0.13; fb.gain.value = 0.28; lp.type = 'lowpass'; lp.frequency.value = 2200; wet.gain.value = 0.22;
      uiBus.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(sfxBus); }
    musicBus = ac.createGain(); musicBus.gain.value = st.music ? 0.16 : 0; musicBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (st.sfx) clips();
    startMusic();
    return ac;
  }
  // browsers only allow audio after a user gesture
  ['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, ensure, { passive: true }));
  // game audio mixes with other apps (YouTube, Spotify) instead of taking over, and stops while the game is in the background
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { }
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => { }); else ac.resume().catch(() => { }); });

  function tone(freq, dur, o = {}) {
    if (!ac) return;
    const t = ac.currentTime + (o.at || 0);
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.slide) osc.frequency.exponentialRampToValueAtTime(o.slide, t + dur);
    const v = Math.max(0.0002, o.vol ?? 0.3), a = Math.min(o.attack ?? 0.005, dur * 0.6);   // a 0 volume or an attack longer than the sound broke the ramps
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(v, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(o.dest || sfxBus);
    osc.start(t); osc.stop(t + dur + 0.05);
  }
  function noise(dur, o = {}) {
    if (!ac) return;
    const t = ac.currentTime + (o.at || 0);
    const src = ac.createBufferSource(); src.buffer = noiseBuf; src.loop = true;   // long noises (thunder, scream, sizzle) were cut off at the 1 s buffer's end
    const f = ac.createBiquadFilter(); f.type = o.filter || 'bandpass';
    f.frequency.setValueAtTime(o.freq || 1000, t);
    if (o.sweep) f.frequency.exponentialRampToValueAtTime(o.sweep, t + dur);
    f.Q.value = o.q ?? 1;
    const g = ac.createGain(), v = Math.max(0.0002, o.vol ?? 0.2), a = o.attack || 0;
    if (a) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + Math.min(a, dur * 0.5)); } else g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(o.dest || sfxBus);
    src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.05);
  }

  // ------------------------------------------------------------------ sound effects
  const N = { C5: 523, D5: 587, E5: 659, G5: 784, A5: 880, B5: 988, C6: 1047, E6: 1319, G6: 1568 };
  // signature voice: ระนาดเอก (wooden bar: short body + inharmonic bar partials + mallet click), tuned to the Thai 7-equal scale
  const T = k => 523 * 2 ** (k / 7);   // Thai step k above C5 (each step ~171 cents, not western)
  function ranat(f, at = 0, v = 1) {
    tone(f, 0.26, { type: 'triangle', vol: 0.16 * v, at, attack: 0.002 });
    tone(f * 2.76, 0.07, { vol: 0.05 * v, at, attack: 0.001 });
    tone(f * 5.4, 0.03, { vol: 0.025 * v, at, attack: 0.001 });
    noise(0.018, { filter: 'highpass', freq: 3500, vol: 0.09 * v, at });
  }
  // 🫧 cozy UI voice (kalimba / music box): round sine body, a faint tine shimmer, a felt-soft thump; all in G major pentatonic
  // so every button, menu and chime shares the same notes (the town's 'sound logo' = K(0) K(2) K(4): G-B-D rising)
  const KP = [0, 2, 4, 7, 9], K = i => 392 * 2 ** ((KP[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5)) / 12);   // K(0)=G4 · K(5)=G5 · K(10)=G6
  function kal(f, at = 0, v = 1, d = 0.5) {
    if (!ac) return;
    tone(f, d, { vol: 0.13 * v, at, attack: 0.006, dest: uiBus });
    tone(f * 2, d * 0.35, { vol: 0.035 * v, at, attack: 0.004, dest: uiBus });
    tone(f * 5.95, d * 0.12, { vol: 0.012 * v, at, attack: 0.002, dest: uiBus });   // the tine's bright, slightly-off overtone
    noise(0.025, { filter: 'lowpass', freq: 900, vol: 0.05 * v, at, dest: uiBus });   // felt thumb on the tine
  }
  // กรอ: fast octave roll like a ranat player ending a phrase
  function roll(f, at, n = 7, v = 1) { for (let i = 0; i < n; i++) ranat(i % 2 ? f / 2 : f, at + i * 0.045, v * (1 - i / (n + 2))); }
  const SFX = {
    coin(big) {
      ranat(T(4), 0, .8); ranat(T(9), 0.07);
      if (big) roll(T(11), 0.16, 6, .8);
    },
    spend() { kal(K(8), 0, .6, .25); kal(K(5), 0.07, .6, .35); },   // 🫧 a soft step down: money went out
    lose() { [N.G5, N.E5, N.C5].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.1, at: i * 0.16 })); },   // lost a match / auction (clip: falling pizzicato)
    fail() { kal(K(2), 0, .8, .3); kal(K(1) * 0.94, 0.1, .7, .45); },   // 🫧 a gentle 'uh-oh' (two low notes, the second a little flat), never a buzzer
    pop() { tone(520, 0.09, { vol: 0.09, slide: 900, attack: 0.004, dest: uiBus }); kal(K(9), 0.035, .5, .25); },   // 🫧 a bubble + a tiny bell
    click() { kal(K(7), 0, .45, .16); },   // 🫧 the softest tap (it plays on almost every button)
    step(kind) {
      if (kind === 'p') { tone(170 + Math.random() * 30, 0.06, { type: 'triangle', vol: 0.07 }); return; }
      noise(0.05, { freq: kind === '=' || kind === ',' ? 2600 : 900, q: 1.5, vol: kind === 's' ? 0.05 : 0.035 });
    },
    // the game's signature motif "ติง ติง ตะ-ติ๊ง แล้วกรอ": same 4 notes every level-up / quest / achievement so players learn it
    // 🎵 Lifetown signature: 5 ranat notes sung like "ชี-วิต-นี้-เลือก-ได้" (rises, dips, lands high), then a กรอ roll. Same hook on entering town and every level-up.
    jingle(k = 1) {
      [[4, 0], [7, .13], [9, .26], [7, .46], [11, .6]].forEach(([n, at], i) => { ranat(T(n), at, k * (i === 4 ? 1.15 : .9)); ranat(T(n) / 2, at, k * .35); });
      roll(T(14), 0.74, 8, k * .8); tone(T(11), 1.1, { vol: 0.07 * k, at: 0.6, attack: 0.04 }); tone(T(4) / 2, 1.2, { vol: 0.06 * k, at: 0.6, attack: 0.05 });
    },
    levelup() { SFX.jingle(); },
    chime() { [K(5), K(6), K(7), K(10)].forEach((f, i) => kal(f, i * 0.075, .75, i === 3 ? .8 : .4)); },   // 🫧 the sound logo + the octave: 'done!'
    bell(k = 1) {   // big temple bell: low gong with slow-beating partials and a long tail (k: loudness, <1 = far away)
      [[98, .3], [196.5, .16], [262, .1], [331, .07], [494, .04]].forEach(([f, v]) => { tone(f, 4.2, { vol: v * k, attack: 0.004 }); tone(f * 1.006, 3.6, { vol: v * .5 * k, attack: 0.004 }); });
      noise(0.08, { filter: 'lowpass', freq: 900, vol: 0.18 * k });
    },
    pray() { [N.C5, N.G5].forEach((f, i) => tone(f, 1.6, { vol: 0.1, at: i * 0.25, attack: 0.05 })); },
    tick99() {
      noise(.025, { freq: 2900, q: 3, vol: .34 });
      tone(1240, .075, { type: 'triangle', vol: .28, slide: 790 });
    },
    ding() { kal(K(9), 0, .8); kal(K(12), 0.1, .8, .6); },
    beep() { tone(988, 0.13, { type: 'sine', vol: 0.055, attack: 0.004 }); },   // 🏥 a heart monitor, far away (public/newscene.js)
    bite() { for (let i = 0; i < 3; i++) tone(N.A5, 0.07, { type: 'square', vol: 0.12, at: i * 0.1 }); noise(0.3, { filter: 'lowpass', freq: 1500, sweep: 300, vol: 0.25, at: 0.05 }); },
    alarm() { for (let i = 0; i < 4; i++) { tone(620, 0.32, { type: 'sawtooth', vol: 0.07, at: i * 0.6, slide: 880 }); tone(880, 0.26, { type: 'sawtooth', vol: 0.07, at: i * 0.6 + 0.32, slide: 620 }); } },
    groan() { tone(140 + Math.random() * 40, 0.9, { type: 'sawtooth', vol: 0.05, slide: 85, attack: 0.15 }); noise(0.7, { filter: 'lowpass', freq: 500, sweep: 200, vol: 0.06, at: 0.1 }); },
    // 🏚️ haunted house: the jump-scare shriek, a heartbeat when a ghost is close, a door slamming, a child's giggle
    scream() { noise(0.6, { filter: 'bandpass', freq: 2600, sweep: 900, vol: 0.32 }); tone(880, 0.5, { type: 'sawtooth', vol: 0.12, slide: 1400 }); tone(620, 0.55, { type: 'square', vol: 0.06, slide: 1100, at: 0.03 }); },
    heart() { tone(58, 0.12, { type: 'sine', vol: 0.32, slide: 42 }); tone(52, 0.12, { type: 'sine', vol: 0.24, slide: 38, at: 0.2 }); },
    bang() { noise(0.3, { filter: 'lowpass', freq: 700, sweep: 120, vol: 0.4 }); tone(70, 0.25, { type: 'square', vol: 0.12, slide: 40 }); },
    thunder() { noise(2.4, { filter: 'lowpass', freq: 380, sweep: 90, vol: 0.5, attack: 0.05 }); tone(42, 1.8, { type: 'sine', vol: 0.18, slide: 30, at: 0.1 }); },
    chant() { [110, 138.6, 165].forEach((f, i) => tone(f, 3.4, { type: 'sine', vol: 0.045, attack: 1.1, at: i * 0.05 })); tone(55, 3.6, { type: 'triangle', vol: 0.05, attack: 1.2 }); },
    static(d = .5) { noise(d, { filter: 'highpass', freq: 1800, vol: 0.09 }); noise(d, { filter: 'bandpass', freq: 600, vol: 0.05 }); },
    giggle() { for (let i = 0; i < 4; i++) tone(900 + i * 60 + Math.random() * 80, 0.08, { type: 'triangle', vol: 0.05, slide: 1100, at: i * 0.11 }); },
    zbite() { noise(0.18, { filter: 'lowpass', freq: 1800, sweep: 400, vol: 0.3 }); tone(160, 0.35, { type: 'square', vol: 0.08, slide: 60, at: 0.05 }); },
    splash() { noise(0.45, { filter: 'lowpass', freq: 2500, sweep: 250, vol: 0.3 }); tone(300, 0.15, { vol: 0.08, slide: 120 }); },
    sizzle() { noise(0.6, { filter: 'highpass', freq: 3500, vol: 0.12 }); noise(0.4, { filter: 'highpass', freq: 5000, vol: 0.08, at: 0.2 }); },
    drink() { SFX.plop(); },
    bag() { SFX.open(); },
    door() { SFX.whoosh(); },
    fishbite() { SFX.bite(); },
    munch() { for (let i = 0; i < 3; i++) noise(0.06, { freq: 700, q: 2, vol: 0.18, at: i * 0.13 }); },
    sleep() { tone(392, 0.6, { vol: 0.08, attack: 0.1 }); tone(330, 0.8, { vol: 0.08, at: 0.3, attack: 0.1 }); },
    heal() { [N.E5, N.A5, N.C6].forEach((f, i) => tone(f, 0.4, { vol: 0.1, at: i * 0.1, attack: 0.02 })); },
    notice() { kal(K(7), 0, .6, .35); kal(K(10), 0.09, .6, .5); },   // 🫧 'psst' (a soft rising 4th)
    // pet voices: arg = [kind, volume scale]; each kind is a few short synthesised notes with a little random pitch so it never sounds the same twice
    pet(arg) {
      const [k, v = 1] = Array.isArray(arg) ? arg : [arg], r = 1 + (Math.random() - .5) * .14;
      if (k === 'dog') { tone(520 * r, 0.09, { type: 'sawtooth', vol: .09 * v, slide: 330 }); noise(0.08, { freq: 900, q: 1.2, vol: .07 * v }); tone(560 * r, 0.1, { type: 'sawtooth', vol: .08 * v, slide: 340, at: 0.14 }); }
      else if (k === 'bigdog') { tone(260 * r, 0.14, { type: 'sawtooth', vol: .1 * v, slide: 170 }); noise(0.1, { freq: 500, q: 1, vol: .07 * v }); }
      else if (k === 'cat') { tone(560 * r, 0.14, { vol: .1 * v, slide: 900, attack: .03 }); tone(900 * r, 0.3, { vol: .1 * v, slide: 520, at: 0.13, attack: .02 }); }
      else if (k === 'bird') { for (let i = 0; i < 2; i++) tone(2100 * r, 0.06, { type: 'triangle', vol: .08 * v, slide: 2900, at: i * 0.09 }); }
      else if (k === 'duck') { for (let i = 0; i < 2; i++) { tone(430 * r, 0.1, { type: 'square', vol: .05 * v, slide: 330, at: i * 0.14 }); noise(0.09, { freq: 1200, q: 2, vol: .05 * v, at: i * 0.14 }); } }
      else if (k === 'squeak') { tone(1500 * r, 0.07, { vol: .08 * v, slide: 2300 }); tone(1800 * r, 0.06, { vol: .07 * v, slide: 2400, at: 0.09 }); }
      else if (k === 'low') { tone(160 * r, 0.25, { type: 'triangle', vol: .12 * v, slide: 210, attack: .04 }); }
      else if (k === 'magic') { [N.E6, N.G6, N.C6 * 2].forEach((f, i) => tone(f * r, 0.3, { vol: .07 * v, at: i * 0.07 })); }
      else if (k === 'roar') { tone(200 * r, 0.3, { type: 'sawtooth', vol: .08 * v, slide: 120 }); tone(900 * r, 0.12, { vol: .05 * v, slide: 1500, at: 0.05 }); }
      else tone(900 * r, 0.1, { vol: .08 * v, slide: 1300 });
    },
    chop() { noise(0.04, { freq: 1800, q: 3, vol: 0.12 }); tone(240, 0.05, { type: 'triangle', vol: 0.06 }); },
    reel(ten = .3) { noise(0.025, { freq: 3200 + ten * 1500, q: 4, vol: 0.05 }); },
    creak(ten = .8) { tone(180 + ten * 120, 0.18, { type: 'sawtooth', vol: 0.025, slide: 150 + ten * 60, attack: .03 }); },
    rev() { tone(110, 0.5, { type: 'sawtooth', vol: 0.05, slide: 260, attack: .02 }); tone(55, 0.6, { type: 'square', vol: 0.03, slide: 120 }); noise(0.4, { freq: 300, q: 1, vol: 0.05, sweep: 900 }); },
    cast() { noise(0.3, { freq: 900, sweep: 3800, q: 1.2, vol: 0.1 }); tone(1900, 0.22, { type: 'triangle', vol: 0.035, slide: 900, at: 0.04 }); },
    plop() { tone(620, 0.09, { vol: 0.16, slide: 180 }); noise(0.22, { filter: 'lowpass', freq: 1800, sweep: 300, vol: 0.18, at: 0.03 }); },
    zing() { noise(0.35, { freq: 4200, q: 6, vol: 0.06, sweep: 2200 }); tone(1300, 0.3, { type: 'sawtooth', vol: 0.02, slide: 700 }); },
    snap() { noise(0.06, { filter: 'highpass', freq: 3000, vol: 0.3 }); tone(900, 0.12, { type: 'square', vol: 0.06, slide: 120, at: 0.02 }); },
    landfish() { noise(0.5, { filter: 'lowpass', freq: 2600, sweep: 300, vol: 0.28 }); [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(f, 0.22, { type: 'triangle', vol: 0.12, at: 0.18 + i * 0.07 })); },
    open() { if (busy()) return; kal(K(5), 0, .4, .25); kal(K(7), 0.05, .45, .35); noise(0.1, { freq: 900, sweep: 2200, q: 0.6, vol: 0.025, dest: uiBus }); },   // 🫧 menu opens: two notes up + a soft paper swish
    close() { if (busy()) return; kal(K(7), 0, .35, .2); kal(K(5), 0.05, .35, .3); },   // 🫧 the same two notes, back down
    page() { noise(0.2, { freq: 1800, sweep: 4200, q: 0.6, vol: 0.06 }); noise(0.07, { filter: 'highpass', freq: 5000, vol: 0.03, at: 0.16 }); },   // 📖 paper page turning
    book() { noise(0.35, { freq: 700, sweep: 2600, q: 0.5, vol: 0.06, at: 0.3 }); tone(95, 0.16, { type: 'triangle', vol: 0.14, at: 0.95 }); noise(0.06, { freq: 300, vol: 0.08, at: 0.95 }); },   // 📖 leather cover swings open and lands
    // 🎆 fireworks: the whistle going up, the thump with its crackle, the last ten seconds of the year (ranat, one step up each second)
    fwup() { tone(620, 0.42, { type: 'sine', vol: 0.03, slide: 1650, attack: 0.08 }); noise(0.4, { freq: 2200, sweep: 5200, q: 2.5, vol: 0.03, attack: 0.08 }); },
    fwboom(big = 1) { noise(0.5, { filter: 'lowpass', freq: 850, sweep: 110, vol: 0.17 * big }); tone(92, 0.36, { type: 'sine', vol: 0.16 * big, slide: 40 }); for (let i = 0; i < 5; i++) noise(0.03, { freq: 4800 + Math.random() * 2600, q: 3, vol: 0.03 * big, at: 0.24 + i * 0.05 + Math.random() * 0.04 }); },
    fwtick(left = 1) { ranat(T(12 - left), 0, left > 3 ? .7 : 1); },
    whoosh() { noise(0.25, { freq: 400, sweep: 2500, q: 0.7, vol: 0.12 }); },
    moto() { tone(85, 0.16, { type: 'sawtooth', vol: 0.11, slide: 175 }); tone(175, 0.24, { type: 'sawtooth', at: 0.15, vol: 0.09, slide: 110 }); noise(0.22, { freq: 700, sweep: 1400, q: 1.2, vol: 0.06 }); },
    busbell() { tone(1318, 0.26, { type: 'sine', vol: 0.13 }); tone(1976, 0.30, { type: 'triangle', at: 0.04, vol: 0.09 }); },
    legend() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.34, { type: 'triangle', at: i * 0.07, vol: 0.12 })); },
  };
  let lastT = -1, prevT = -1; const busy = () => ac && ac.currentTime - prevT < 0.12;   // menu sounds stay quiet when a button sound just played
  // Short user-supplied UI cues and three isolated steps per surface. Keep synth fallback.
  const CLIP = {
    munch: .16, drink: .19, sleep: .13, heal: .19, heart: .26, door: .17, bag: .16,
    book: .18, cast: .18, plop: .21, fishbite: .21, reel: .105, snap: .22, splash: .2,
    click: .13, open: .18, close: .16, pop: .18, cartoon: .2, coin: .19, spend: .14,
    chime: .18, fail: .15, notice: .17, victory: .22, treasure: .22, page: .16, lose: .4 };
  const floorSound = { '.': 'grass', f: 'grass', '=': 'road', ',': 'road', c: 'road', i: 'indoor', D: 'indoor', p: 'indoor' };
  const nextStep = { grass: 0, road: 0, indoor: 0 };
  for (const surface in nextStep) for (let i = 0; i < 3; i++) CLIP[surface + i] = .09;
  const clipBuf = new Map(), lastClip = new Map();
  const queued = new Set(), pending = new Set(), retryAt = new Map();
  let activeClips = 0;
  function pumpClips() {
    if (!st.sfx || !ac || !queued.size || pending.size >= (st.liteAudio ? 1 : 2)) return;
    const k = queued.values().next().value;
    queued.delete(k); pending.add(k);
    fetch('assets/sfx/' + k + '.mp3?v=town2')
      .then(r => r.ok ? r.arrayBuffer() : Promise.reject())
      .then(x => new Promise((ok, no) => ac.decodeAudioData(x, ok, no)))
      .then(b => {
        clipBuf.set(k, b);
        while (clipBuf.size > (st.liteAudio ? 12 : 37)) clipBuf.delete(clipBuf.keys().next().value);
      }).catch(() => retryAt.set(k, performance.now() + 15000))
      .finally(() => { pending.delete(k); setTimeout(pumpClips, 40); });
  }
  function requestClip(k) {
    if (!Object.prototype.hasOwnProperty.call(CLIP, k) || clipBuf.has(k) || pending.has(k) || performance.now() < retryAt.get(k)) return;
    queued.add(k); pumpClips();
  }
  function clips() {
    if (clips.on || !ac) return;
    clips.on = true;
    for (const k of ['click', 'open', 'close', 'pop']) requestClip(k);
  }
  function clip(name, arg) {
    let key = name;
    if (name === 'step') {
      const surface = floorSound[arg];
      if (!surface) return false;
      key = surface + nextStep[surface];
      nextStep[surface] = (nextStep[surface] + 1) % 3;
    } else if (name === 'levelup') key = 'victory';
    else if (name === 'legend') key = 'treasure';
    else if (name === 'pop' && arg === 'cartoon') key = 'cartoon';
    const b = clipBuf.get(key);
    if (!b) { requestClip(key); return false; }
    if (st.liteAudio) { clipBuf.delete(key); clipBuf.set(key, b); }
    // Block duplicate reward events, but let a menu still sound after a button tap.
    const gap = key === 'heart' ? .38 : Math.min(b.duration * .8, .9);
    if (ac.currentTime - (lastClip.get(key) ?? -1) < gap) return true;
    const src = ac.createBufferSource(), g = ac.createGain();
    src.buffer = b;
    if (key === 'reel') src.playbackRate.value = 1 + .18 * (arg || 0);
    g.gain.value = CLIP[key] * ((name === 'open' || name === 'close') && busy() ? .6 : 1);
    src.onended = () => { activeClips--; src.disconnect(); g.disconnect(); };
    src.connect(g); g.connect(sfxBus); src.start(); activeClips++;
    lastClip.set(key, ac.currentTime);
    return true;
  }
  function play(name, arg) {
    if (!st.sfx || !ensure()) return;
    if (activeClips >= (st.liteAudio ? 4 : 8)) return;
    clips(); prevT = lastT; lastT = ac.currentTime;
    try { if (!clip(name, arg)) SFX[name]?.(arg); } catch { }
  }

  // ------------------------------------------------------------------ background music
  // gentle generative tune: a 4-chord pad loop with random pentatonic plucks
  let musicTimer = null, beat = 0, nextAt = 0;
  const CHORDS = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]];
  const PENTA = [523.3, 587.3, 659.3, 784, 880, 1046.5];
  function startMusic() {
    if (musicTimer || !ac || window.BGM_EXT) return;   // the game plays its own day / night tracks instead
    nextAt = ac.currentTime + 0.1;
    musicTimer = setInterval(() => {
      if (!st.music || ac.state !== 'running') { nextAt = ac.currentTime + 0.1; return; }
      while (nextAt < ac.currentTime + 0.6) {
        const at = nextAt - ac.currentTime, chord = CHORDS[Math.floor(beat / 8) % CHORDS.length];
        if (beat % 8 === 0) chord.forEach(f => tone(f / 2, 4.2, { type: 'sine', vol: 0.35, at, attack: 0.6, dest: musicBus }));
        if (beat % 2 === 0) tone(chord[0] / 4, 0.5, { type: 'triangle', vol: 0.25, at, dest: musicBus });
        if (Math.random() < 0.45) tone(PENTA[Math.floor(Math.random() * PENTA.length)], 0.6, { type: 'triangle', vol: 0.18, at, attack: 0.01, dest: musicBus });
        nextAt += 0.5; beat++;
      }
    }, 200);
  }
  function setOpt(k, v) {
    st[k] = v; save(); ensure();
    if (!ac) return;
    const t = ac.currentTime;
    if (k === 'liteAudio' && v) while (clipBuf.size > 12) clipBuf.delete(clipBuf.keys().next().value);
    if (k === 'sfx' && v) { clips(); pumpClips(); }
    if (k === 'sfx') sfxBus.gain.setTargetAtTime(v ? 0.55 : 0, t, 0.05);
    if (k === 'music') musicBus.gain.setTargetAtTime(v ? 0.16 : 0, t, 0.3);
    if (k === 'vol') master.gain.setTargetAtTime(Math.max(0, Math.min(1, +v || 0)), t, 0.04);
  }

  // ------------------------------------------------------------------ visual effects (world coordinates in tiles)
  const list = [];
  const now = () => performance.now();
  function float(x, y, text, color = '#ffe28a', size = 0.42) { list.push({ k: 'text', x, y, text, color, size, t0: now(), dur: 1400 }); }
  function burst(x, y, color = '#ffd34d', n = 10) {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 2.5; list.push({ k: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 2, color, t0: now(), dur: 650 + Math.random() * 300 }); }
  }
  function ring(x, y, color = '#ffffff', dur = 700, max = 1.2) { list.push({ k: 'ring', x, y, color, t0: now(), dur, max }); }
  // twinkling four-point stars that float up (coins, level-ups, rewards)
  function sparkle(x, y, color = '#fff6c2', n = 8, spread = .8) {
    for (let i = 0; i < n; i++) list.push({ k: 'star', x: x + (Math.random() - .5) * spread, y: y - Math.random() * .8, vy: .5 + Math.random() * .9, color, sz: .1 + Math.random() * .14, ph: Math.random() * 6, t0: now() + Math.random() * 220, dur: 800 + Math.random() * 500 });
  }
  // a column of light rising from the player (level up)
  function column(x, y, color = '#ffe28a') { list.push({ k: 'col', x, y, color, t0: now(), dur: 1100 }); }
  function dust(x, y) { list.push({ k: 'dust', x: x + (Math.random() - .5) * .2, y: y + .25, t0: now(), dur: 450 }); }
  function draw(g, X, Y, TS) {
    const t = now();
    for (let i = list.length - 1; i >= 0; i--) {
      const e = list[i], p = (t - e.t0) / e.dur;
      if (p >= 1) { list.splice(i, 1); continue; }
      if (p < 0) continue;
      const sx = e.x * TS + X, sy = e.y * TS + Y;
      g.save();
      if (e.k === 'text') {
        g.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        g.font = `800 ${Math.round(TS * e.size)}px 'Noto Sans Thai',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        const yy = sy - TS * (0.9 + p * 1.1);
        g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,.65)'; g.strokeText(e.text, sx, yy); g.fillStyle = e.color; g.fillText(e.text, sx, yy);
      } else if (e.k === 'p') {
        const s = (t - e.t0) / 1000;
        g.globalAlpha = 1 - p; g.fillStyle = e.color;
        g.beginPath(); g.arc(sx + e.vx * s * TS * .5, sy + (e.vy * s + 4 * s * s) * TS * .5, TS * .07, 0, 7); g.fill();
      } else if (e.k === 'ring') {
        g.globalAlpha = 1 - p; g.strokeStyle = e.color; g.lineWidth = 3;
        g.beginPath(); g.ellipse(sx, sy, TS * e.max * p, TS * e.max * p * .55, 0, 0, 7); g.stroke();
      } else if (e.k === 'star') {
        const yy = sy - e.vy * TS * p * 1.4, r = TS * e.sz * (.6 + .4 * Math.sin(p * 12 + e.ph)) * (1 - p * .5);
        g.globalAlpha = Math.sin(p * Math.PI); g.globalCompositeOperation = 'lighter'; g.fillStyle = e.color;
        g.beginPath(); g.moveTo(sx, yy - r * 1.5); g.quadraticCurveTo(sx, yy, sx + r * 1.5, yy); g.quadraticCurveTo(sx, yy, sx, yy + r * 1.5); g.quadraticCurveTo(sx, yy, sx - r * 1.5, yy); g.quadraticCurveTo(sx, yy, sx, yy - r * 1.5); g.fill();
      } else if (e.k === 'col') {
        const w = TS * (.55 + p * .25), hh = TS * (3.2 + p * 1.5), gr = g.createLinearGradient(0, sy - hh, 0, sy);
        gr.addColorStop(0, 'rgba(255,230,140,0)'); gr.addColorStop(1, e.color); g.globalAlpha = (1 - p) * .55; g.globalCompositeOperation = 'lighter'; g.fillStyle = gr; g.fillRect(sx - w / 2, sy - hh, w, hh);
      } else if (e.k === 'dust') {
        g.globalAlpha = (1 - p) * .35; g.fillStyle = '#e9e2cc';
        g.beginPath(); g.arc(sx, sy, TS * (.06 + p * .12), 0, 7); g.fill();
      }
      g.restore();
    }
  }

  // 🌧️ a rain bed that fades in and out (the haunted house)
  let rainN = null;
  function rain(on) {
    if (!ac || on === !!rainN) return;
    if (on) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; s.playbackRate.value = .9; f.type = 'lowpass'; f.frequency.value = 1500; g.gain.value = 0;
      s.connect(f); f.connect(g); g.connect(sfxBus); s.start(); g.gain.setTargetAtTime(.16, ac.currentTime, .8); rainN = { s, g }; }
    else { const { s, g } = rainN; rainN = null; g.gain.setTargetAtTime(0, ac.currentTime, .4); setTimeout(() => { try { s.stop(); } catch { } }, 2500); }
  }
  return { rain, play, float, burst, ring, dust, sparkle, column, draw, opts: st, setOpt, ensure, ctx: () => ac };
})();
