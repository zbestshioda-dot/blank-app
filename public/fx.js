'use strict';
// Sound (MP3 clips with Web Audio fallback) + visual effects.
window.FX = (() => {
  // ------------------------------------------------------------------ settings
  const st = { sfx: true, liteAudio: navigator.deviceMemory > 0 && navigator.deviceMemory <= 2, ambience: true, music: true, vol: 0.9, voice: true, sky: true, shake: true };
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
    g.gain.value = 0.0001;   // Keep scheduled mallet transients quiet before their attack.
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
  // A rounded bell strike with faster decay on the metal partials.
  function bell(f, at, vol, dur) {
    tone(f, dur, { at, vol, attack: .007, dest: uiBus });
    tone(f * 2.012, dur * .58, { at, vol: vol * .27, dest: uiBus });
    if (!st.liteAudio) tone(f * 3.77, dur * .23, { at, vol: vol * .115, attack: .003, dest: uiBus });
  }
  function kal(f, at = 0, v = 1, d = 0.5) {
    if (!ac) return;
    tone(f, d, { vol: 0.13 * v, at, attack: 0.006, dest: uiBus });
    tone(f * 2, d * 0.35, { vol: 0.035 * v, at, attack: 0.004, dest: uiBus });
    tone(f * 5.95, d * 0.12, { vol: 0.012 * v, at, attack: 0.002, dest: uiBus });   // the tine's bright, slightly-off overtone
    noise(0.025, { filter: 'lowpass', freq: 900, vol: 0.05 * v, at, dest: uiBus });   // felt thumb on the tine
  }
  // กรอ: fast octave roll like a ranat player ending a phrase
  function roll(f, at, n = 7, v = 1) { for (let i = 0; i < n; i++) ranat(i % 2 ? f / 2 : f, at + i * 0.045, v * (1 - i / (n + 2))); }
  let tapIndex = 0, progressNote = 0, lastProgress = -Infinity, questRun = 0, lastQuest = -Infinity;
  const SFX = {
    coin(big) {
      kal(K(3), 0, .57, .28); kal(K(5), .072, .63, .36);
      if (big) kal(K(7), .144, .68, .42);
    },
    spend() { kal(K(8), 0, .6, .25); kal(K(5), 0.07, .6, .35); },   // 🫧 a soft step down: money went out
    lose() { [N.G5, N.E5, N.C5].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.1, at: i * 0.16 })); },   // lost a match / auction (clip: falling pizzicato)
    fail() { kal(K(1), 0, .45, .24); kal(K(0), .11, .5, .34); },
    pop() { tone(520, 0.09, { vol: 0.09, slide: 900, attack: 0.004, dest: uiBus }); kal(K(9), 0.035, .5, .25); },   // 🫧 a bubble + a tiny bell
    warm(h) { kal(K(Math.round(h * 9)), 0, .3 + h * .35, .14); },   // 🔍 warmer = higher
    click() { kal(K([3, 2, 3, 4][tapIndex++ % 4]), 0, .42, .16); },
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
    levelup() {
      [0, 2, 3, 2, 5].forEach((n, i) => {
        const at = [0, .14, .28, .47, .64][i];
        kal(K(n), at, .78, .68);
        if (!st.liteAudio) ranat(K(n) / 2, at, .32);
      });
      [7, 8, 10].forEach((n, i) => kal(K(n), .85 + i * .105, .36, .9));
    },
    chime() { [0, 2, 3].forEach((n, i) => kal(K(n), i * .075, .56, .38)); },
    bell(k = 1) {   // big temple bell: low gong with slow-beating partials and a long tail (k: loudness, <1 = far away)
      [[98, .3], [196.5, .16], [262, .1], [331, .07], [494, .04]].forEach(([f, v]) => { tone(f, 4.2, { vol: v * k, attack: 0.004 }); tone(f * 1.006, 3.6, { vol: v * .5 * k, attack: 0.004 }); });
      noise(0.08, { filter: 'lowpass', freq: 900, vol: 0.18 * k });
    },
    pray() { [N.C5, N.G5].forEach((f, i) => tone(f, 1.6, { vol: 0.1, at: i * 0.25, attack: 0.05 })); },
    tick99() {
      noise(.025, { freq: 2900, q: 3, vol: .34 });
      tone(1240, .075, { type: 'triangle', vol: .28, slide: 790 });
    },
    ding() { kal(K(5), 0, .52, .2); kal(K(7), .065, .4, .23); },
    beep() { tone(988, 0.13, { type: 'sine', vol: 0.055, attack: 0.004 }); },   // 🏥 a heart monitor, far away (public/newscene.js)
    bite() { for (let i = 0; i < 3; i++) tone(N.A5, 0.07, { type: 'square', vol: 0.12, at: i * 0.1 }); noise(0.3, { filter: 'lowpass', freq: 1500, sweep: 300, vol: 0.25, at: 0.05 }); },
    eventBell() {
      ranat(K(0), 0, .32);
      bell(K(3), .096, .056, .56);
      bell(K(5), .27, .064, .85);
    },
    cooldown() {
      tone(490, .084, { slide: 315, vol: .055, attack: .002, dest: uiBus });
      noise(.026, { freq: 1300, vol: .045, attack: .002 });
    },
    invite() {
      tone(360, .12, { slide: 730, vol: .066, dest: uiBus });
      kal(K(5), .092, .48, .32);
    },
    affection() {
      for (const at of [0, .16]) tone(155, .22, { at, slide: 86, vol: .085, attack: .015 });
      // A low open fifth supports the answer in the upper register.
      for (const [n, at] of [[-5,.1], [-2,.21], [2,.34], [4,.5], [3,.73]]) {
        tone(K(n), 1.15, { at, vol: .058, attack: .013, dest: uiBus });
        if (!st.liteAudio) tone(K(n)*2.004, .48, { at, vol: .015, dest: uiBus });
      }
      bell(K(7), .76, .024, .73);
    },
    radio() {
      // Push-to-talk switch, filtered squelch, two-tone acknowledgment and release.
      for (const at of [0, .42]) {
        tone(335, .052, { at, slide: 180, vol: .065, type: 'triangle' });
        noise(.065, { at, freq: 1850, q: .9, vol: .11, attack: .003 });
      }
      noise(.37, { at: .015, freq: 1550, sweep: 920, q: .55, vol: .055, attack: .05 });
      tone(740, .14, { at: .073, type: 'triangle', vol: .068 });
      tone(988, .18, { at: .204, type: 'triangle', vol: .062 });
    },
    tome() {
      tone(156, .16, { slide: 89, vol: .072, type: 'triangle' });
      for (const at of [.045, .11, .2]) noise(.215, { at, freq: 760, sweep: 4100, q: .55, vol: .099, attack: .029 });
      bell(K(2), .28, .044, .7);
      bell(K(6), .39, .047, .63);
      bell(K(8), .56, .041, .82);
    },
    medal() {
      ranat(K(-2), 0, .42); ranat(K(0), .075, .38);
      kal(K(2), .15, .58, .37);
      bell(K(5), .295, .068, .94);
      bell(K(7), .31, .032, .8);
    },
    arrive(area) {
      if (area === 'temple') {
        bell(294, 0, .079, 2.1);
        if (!st.liteAudio) tone(296, 1.83, { vol: .028, attack: .04, dest: uiBus });
        bell(1176, .46, .018, .95);
      } else if (area === 'park') {
        noise(.92, { freq: 1350, sweep: 470, attack: .12, vol: .052 });
        for (const [at, f, end] of [[.1,1350,2150],[.215,1870,1480],[.44,1220,1910]]) {
          tone(f, .148, { slide: end, at, vol: .032, attack: .021, dest: uiBus });
        }
      } else if (area === 'town' || area === 'housing') {
        ranat(K(0), 0, .35); ranat(K(2), .115, .32);
        kal(K(3), .22, .54, .33); kal(K(0), .41, .59, .66);
      } else SFX.whoosh();
    },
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
    sleep() { [3, 2, 0].forEach((n, i) => kal(K(n - 5), i * .19, .45, .74)); },
    heal() { [N.E5, N.A5, N.C6].forEach((f, i) => tone(f, 0.4, { vol: 0.1, at: i * 0.1, attack: 0.02 })); },
    notice() { kal(K(3), 0, .48, .22); kal(K(6), .09, .48, .32); },
    greet(mood) {
      const n = mood === 'happy' ? 4 : mood === 'sad' ? -1 : mood === 'ask' ? 3 : 2;
      kal(K(0), 0, .38, .23); kal(K(n), .085, .4, .29);
    },
    friend() { kal(K(2), 0, .39, .32); kal(K(5), .13, .38, .46); },
    bond() { for (const at of [0, .16]) tone(155, .19, { slide: 88, at, vol: .075 }); kal(K(3), .28, .38, .42); },
    dawn() { [0, 3, 5].forEach((n,i) => kal(K(n), i*.22, .34, .75)); },
    dusk() { [3, 2, 0].forEach((n,i) => kal(K(n), i*.22, .32, .85)); },
    secret() { [1, 4, 6, 8].forEach((n,i) => kal(K(n), i*.105, .53, .57)); },
    prize(rank) {
      const count = Math.max(2, Math.min(6, 1 + (Number(rank) || 1)));
      [0, 2, 3, 5, 7, 8].slice(0,count).forEach((n,i) => kal(K(n), i*.09, .58, .48));
    },
    progress() {
      if (ac.currentTime - lastProgress > 5) progressNote = 0;
      lastProgress = ac.currentTime;
      kal(K(1 + progressNote++ % 5), 0, .36, .24);
    },
    quest() {
      questRun = ac.currentTime - lastQuest < 30 ? Math.min(4, questRun + 1) : 1;
      lastQuest = ac.currentTime; SFX.prize(questRun + 1);
    },
    work(kind) {
      const n = { spot: 2, shoot: 0, cash: 5, slice: 1, type: 3, stock: 2, vend: 4, mix: 6 }[kind] ?? 2;
      kal(K(n), 0, .48, .23); kal(K(n + 2), .095, .52, .34);
    },
    rollBy(kind) {
      const f = kind === 'moto' ? 128 : 84;
      tone(f, .55, { slide: f * 1.24, vol: .043, attack: .09 });
      noise(.46, { filter: 'lowpass', freq: 530, vol: .058, attack: .07 });
    },
    // pet voices: arg = [kind, volume scale]; each kind is a few short synthesised notes with a little random pitch so it never sounds the same twice
    pet(arg) {
      const [k, gain = 1] = Array.isArray(arg) ? arg : [arg], v = gain * .72, r = 1 + (Math.random() - .5) * .14;
      if (k === 'dog') { tone(520 * r, 0.09, { type: 'triangle', vol: .09 * v, slide: 330 }); noise(0.08, { freq: 900, q: 1.2, vol: .07 * v }); tone(560 * r, 0.1, { type: 'triangle', vol: .08 * v, slide: 340, at: 0.14 }); }
      else if (k === 'bigdog') { tone(260 * r, 0.14, { type: 'triangle', vol: .1 * v, slide: 170 }); noise(0.1, { freq: 500, q: 1, vol: .07 * v }); }
      else if (k === 'cat') { tone(560 * r, 0.14, { vol: .1 * v, slide: 900, attack: .03 }); tone(900 * r, 0.3, { vol: .1 * v, slide: 520, at: 0.13, attack: .02 }); }
      else if (k === 'bird') { for (let i = 0; i < 2; i++) tone(1450 * r, 0.06, { type: 'triangle', vol: .08 * v, slide: 2050, at: i * 0.09 }); }
      else if (k === 'duck') { for (let i = 0; i < 2; i++) { tone(430 * r, 0.1, { type: 'triangle', vol: .05 * v, slide: 330, at: i * 0.14 }); noise(0.09, { freq: 1200, q: 2, vol: .05 * v, at: i * 0.14 }); } }
      else if (k === 'squeak') { tone(1500 * r, 0.07, { vol: .08 * v, slide: 2300 }); tone(1800 * r, 0.06, { vol: .07 * v, slide: 2400, at: 0.09 }); }
      else if (k === 'low') { tone(160 * r, 0.25, { type: 'triangle', vol: .12 * v, slide: 210, attack: .04 }); }
      else if (k === 'magic') { [N.E6, N.G6, N.C6 * 2].forEach((f, i) => tone(f * r, 0.3, { vol: .07 * v, at: i * 0.07 })); }
      else if (k === 'roar') { tone(200 * r, 0.3, { type: 'triangle', vol: .08 * v, slide: 120 }); tone(900 * r, 0.12, { vol: .05 * v, slide: 1500, at: 0.05 }); }
      else tone(900 * r, 0.1, { vol: .08 * v, slide: 1300 });
    },
    stamp() { noise(.1, { filter: 'lowpass', freq: 520, vol: .3 }); tone(120, .17, { slide: 60, vol: .26 }); kal(K(5), .2, .46, .34); kal(K(7), .31, .5, .36); },   // 🏅 a hand stamp on wax, then two soft notes
    honk() { for (const at of [0, .16]) { tone(392, .12, { type: 'square', vol: .035, at }); tone(494, .12, { type: 'square', vol: .03, at }); } },
    siren() { for (let i = 0; i < 4; i++) tone(i % 2 ? 660 : 880, .2, { type: 'triangle', vol: .06, at: i * .21 }); },
    scratch() { noise(.12, { freq: 1500, sweep: 2600, q: .9, vol: .07 }); },
    shutter() { noise(.05, { filter: 'highpass', freq: 2600, vol: .16 }); noise(.05, { filter: 'highpass', freq: 1800, vol: .12, at: .08 }); },
    chop() { noise(.045, { freq: 1250, q: 1.4, vol: .08 }); tone(294, .09, { type: 'triangle', vol: .055, slide: 185 }); },
    reel(ten = .3) { noise(0.025, { freq: 3200 + ten * 1500, q: 4, vol: 0.05 }); },
    creak(ten = .8) { tone(180 + ten * 120, 0.18, { type: 'sawtooth', vol: 0.025, slide: 150 + ten * 60, attack: .03 }); },
    rev(offset = 0) {
      const dest = !st.liteAudio && ac.createStereoPanner ? ac.createStereoPanner() : sfxBus;
      if (dest !== sfxBus) { dest.pan.value = Math.max(-1, Math.min(1, offset)); dest.connect(sfxBus); }
      const v = .063 * (1 - .75 * Math.min(1, Math.abs(offset)));
      tone(105, .46, { type: 'triangle', vol: v, slide: 230, attack: .04, dest });
      noise(.38, { freq: 320, sweep: 850, vol: v, attack: .025, dest });
    },
    cast() { noise(0.3, { freq: 900, sweep: 3800, q: 1.2, vol: 0.1 }); tone(1900, 0.22, { type: 'triangle', vol: 0.035, slide: 900, at: 0.04 }); },
    plop() { tone(620, 0.09, { vol: 0.16, slide: 180 }); noise(0.22, { filter: 'lowpass', freq: 1800, sweep: 300, vol: 0.18, at: 0.03 }); },
    zing() { noise(0.35, { freq: 4200, q: 6, vol: 0.06, sweep: 2200 }); tone(1300, 0.3, { type: 'sawtooth', vol: 0.02, slide: 700 }); },
    snap() { noise(0.06, { filter: 'highpass', freq: 3000, vol: 0.3 }); tone(900, 0.12, { type: 'square', vol: 0.06, slide: 120, at: 0.02 }); },
    landfish() {
      noise(.26, { filter: 'lowpass', freq: 2100, sweep: 300, vol: .15 });
      [0, 2, 3, 6, 5].forEach((n, i) => kal(K(n), [.04, .13, .23, .38, .53][i], .72, .65));
    },
    open() { if (!busy()) kal(K(3), 0, .42, .16); kal(K(5), .06, .52, .28); },
    close() { if (!busy()) kal(K(4), 0, .35, .15); kal(K(2), .06, .45, .23); },
    page() { noise(0.2, { freq: 1800, sweep: 4200, q: 0.6, vol: 0.06 }); noise(0.07, { filter: 'highpass', freq: 5000, vol: 0.03, at: 0.16 }); },   // 📖 paper page turning
    book() { noise(0.35, { freq: 700, sweep: 2600, q: 0.5, vol: 0.06, at: 0.3 }); tone(95, 0.16, { type: 'triangle', vol: 0.14, at: 0.95 }); noise(0.06, { freq: 300, vol: 0.08, at: 0.95 }); },   // 📖 leather cover swings open and lands
    // 🎆 fireworks: the whistle going up, the thump with its crackle, the last ten seconds of the year (ranat, one step up each second)
    // 🎸 one beat of a street tune: arg = [which instrument, which note]
    strum([k, n] = ['gtr', 0]) {
      const f = [262, 330, 392, 440, 392, 330, 294, 349][n % 8];
      if (k === 'gtr') [1, 1.25, 1.5].forEach((m, i) => tone(f * m, .5, { type: 'triangle', vol: .1, at: i * .022, attack: .003 }));
      else if (k === 'khaen') [.5, 1, 1.5].forEach(m => tone(f * m, .42, { type: 'sawtooth', vol: .026, attack: .05 }));
      else if (k === 'drums') { tone(n % 2 ? 190 : 120, .2, { vol: .3, slide: n % 2 ? 120 : 62, attack: .002 }); noise(.05, { freq: n % 2 ? 1500 : 700, vol: .12 }); }
      else tone(f * 2, .55, { vol: .1, attack: .06, slide: f * 2.02 });
    },
    // 🙏 the evening chanting: arg = [bowl or ching, which note, how loud]; hum = a long note held (seconds)
    toll([k, n, v] = ['bowl', 0, 1]) {
      const f = [196, 220, 262, 294, 262, 220, 247, 196][n % 8];
      if (k === 'ching') [2637, 3951, 5400].forEach((q, i) => tone(q, [.9, .6, .3][i], { type: 'sine', vol: [.06, .03, .014][i] * v, attack: .002 }));
      else [1, 2.01, 2.98].forEach((m, i) => tone(f * m, [1.7, 1.1, .6][i], { type: 'sine', vol: [.2, .07, .03][i] * v, attack: .004 }));
    },
    hum([n, d] = [0, 1.2]) { const f = [196, 220, 262, 294, 262, 220, 247, 196][n % 8] / 2; [1, 1.5, 2].forEach((m, i) => tone(f * m, d + .3, { type: 'triangle', vol: [.09, .04, .035][i], attack: .12 })); },
    puff() { noise(.18, { filter: 'lowpass', freq: 900, sweep: 300, vol: .05 }); },
    sweep() { noise(.2, { freq: 2600, sweep: 1500, q: .7, vol: .045, attack: .05 }); },   // 🧹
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
    munch: .125, drink: .16, heal: .14, heart: .18, door: .24, bag: .12,
    book: .18, cast: .17, plop: .18, fishbite: .24, reel: .085, snap: .18, splash: .56,
    pop: .18, cartoon: .2, spend: .14,
    treasure: .22, page: .16, lose: .11 };
  const floorSound = { '.': 'grass', f: 'grass', '=': 'road', ',': 'road', c: 'road', i: 'indoor', D: 'indoor', p: 'indoor' };
  const nextStep = { grass: 0, road: 0, indoor: 0 };
  for (const surface in nextStep) for (let i = 0; i < 3; i++) CLIP[surface + i] = { grass: .068, road: .085, indoor: .055 }[surface];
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
    for (const k of ['pop', 'cast', 'plop', 'splash']) requestClip(k);
  }
  function clip(name, arg) {
    let key = name;
    if (name === 'step') {
      const surface = floorSound[arg];
      if (!surface) return false;
      key = surface + nextStep[surface];
      nextStep[surface] = (nextStep[surface] + 1) % 3;
    }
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
    if (name === 'step') src.playbackRate.value = .96 + Math.random() * .08;
    if (key === 'reel') src.playbackRate.value = 1 + .18 * (arg || 0);
    g.gain.value = CLIP[key];
    src.onended = () => { activeClips--; src.disconnect(); g.disconnect(); };
    src.connect(g); g.connect(sfxBus); src.start(); activeClips++;
    lastClip.set(key, ac.currentTime);
    return true;
  }
  // One melody per reward burst, including while clips are still loading.
  const gaps = {
    eventBell: .8, cooldown: .55, invite: 1, radio: .48, arrive: .5,
    friend: 15, bond: 1.5, progress: .32, dawn: 30, dusk: 30, step: .14, rollBy: .65, rev: .48, door: .45, whoosh: .28, greet: .5, pet: .52,
    munch: .45, drink: .55, sleep: 1.1, chop: .075, sizzle: .45, ding: .085, work: .36, notice: .55,
    click: .055, open: .1, close: .1, fail: .38, splash: .32, reel: .13 };
  const melodies = { affection: 1.28, tome: .91, medal: .81, quest: .7, prize: .65, secret: .65, coin: .26, chime: .38, levelup: 1.32, landfish: .85, legend: 1.2 };
  const nextCue = new Map();
  let pendingReward = null;
  function play(name, arg, ready = false) {
    if (!st.sfx || !ensure()) return;
    const now = ac.currentTime, melody = Object.hasOwn(melodies, name);
    if (activeClips >= (st.liteAudio ? 4 : 8) && !melody) return;
    if ((name === 'step' || name === 'rollBy') && activeClips >= (st.liteAudio ? 2 : 5)) return;
    // Money and quest messages often arrive just before a level-up.
    if (melody && !ready) {
      if (name === 'coin' || name === 'chime') {
        if (pendingReward && name === 'coin') return;
        clearTimeout(pendingReward);
        pendingReward = setTimeout(() => {
          pendingReward = null;
          if (!document.hidden) play(name, arg, true);
        }, 45);
        return;
      }
      clearTimeout(pendingReward);
      pendingReward = null;
    }
    if (melody || Object.hasOwn(gaps, name)) {
      const group = melody ? 'reward' : name;
      if (now < (nextCue.get(group) || 0)) return;
      nextCue.set(group, now + (melody ? melodies[name] : gaps[name]));
    }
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
    if (k === 'sfx' && !v) { clearTimeout(pendingReward); pendingReward = null; nextCue.clear(); }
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
  // One filtered weather bed and sparse location accents, independent of the SFX switch.
  let sceneBus, weatherBed, nextAccent = 0, nextStorm = 0, lastPlace = '';
  function scene(place, wet, indoor, quiet, pan, strength) {
    if (!ac || !sceneBus && !place && !wet) return;
    const t = ac.currentTime;
    if (!sceneBus) { sceneBus = ac.createGain(); sceneBus.connect(master); }
    sceneBus.gain.setTargetAtTime(st.ambience ? (quiet ? .32 : .72) : 0, t, .15);
    if (wet && !weatherBed) {
      const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      src.buffer = noiseBuf; src.loop = true; f.type = 'lowpass'; g.gain.value = 0;
      src.connect(f); f.connect(g); g.connect(sceneBus); src.start();
      weatherBed = { src, f, g }; nextStorm = t + 16;
    }
    if (weatherBed) {
      const { src, f, g } = weatherBed;
      f.frequency.setTargetAtTime(indoor ? 740 : 3200, t, .35);
      g.gain.setTargetAtTime(wet ? (indoor ? .037 : .054) : 0, t, .35);
      if (!wet) { src.stop(t + 1.8); weatherBed = null; }
      else if (!st.liteAudio && t > nextStorm) {
        nextStorm = t + 38 + Math.random() * 32;
        noise(2.6, { filter: 'lowpass', freq: 230, sweep: 75, attack: .36, vol: indoor ? .068 : .13, dest: sceneBus });
      }
    }
    if (place !== lastPlace) { lastPlace = place; nextAccent = t + 1; }
    if (!place || quiet || t < nextAccent) return;
    nextAccent = t + (st.liteAudio ? 15 : 7) + Math.random() * 6;
    const dest = !st.liteAudio && pan && ac.createStereoPanner ? ac.createStereoPanner() : sceneBus;
    if (dest !== sceneBus) { dest.pan.value = pan; dest.connect(sceneBus); }
    const ping = (freq, at, dur, vol, slide) => tone(freq, dur, { at, dest, vol: vol * strength, slide, attack: .012 });
    const rustle = (freq, dur, vol) => noise(dur, { dest, freq, attack: dur * .22, vol: vol * strength, q: .65 });
    switch (place) {
      case 'market':
        rustle(450, 1.8, .032);
        ping(224, 0, .34, .014, 280); ping(275, .19, .4, .013, 202); ping(800, .8, .21, .014); break;
      case 'kitchen': case 'restaurant': case 'bakery':
        rustle(3400, .72, .026); ping(1175, .5, .18, .02); ping(1568, .61, .22, .014); break;
      case 'hospital': ping(784, 0, .17, .017); ping(784, .86, .17, .014); break;
      case 'temple': ping(294, 0, 3, .043); ping(590, 0, 1.8, .018); ping(1175, .62, 1.2, .011); break;
      case 'house': case 'condounit': ping(430, 0, .065, .02); ping(350, 1, .07, .017); break;
      case 'sea': rustle(850, 3, .052); ping(1200, .5, .54, .014, 780); break;
      case 'fountain': rustle(1800, 1.3, .033); ping(780, .2, .1, .018, 450); break;
      case 'roof': rustle(1250, .12, .052); rustle(860, .25, .033); break;
    }
  }
  return { scene, rain, play, float, burst, ring, dust, sparkle, column, draw, opts: st, setOpt, ensure, ctx: () => ac };
})();
