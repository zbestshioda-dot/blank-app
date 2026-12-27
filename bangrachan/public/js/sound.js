// เสียงสังเคราะห์ ไม่ใช้ไฟล์: เสียงกด/ศึก + เพลงวนสั้นๆ (ระนาด ฆ้อง กลอง)
(root => {
let ac, noise; const S = { mute: 0, music: 1 };
const on = () => { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } };
const tone = (f, d, v, type = 'sine', to = f, at = 0, abs) => { const a = on(); if (!a) return; const t = abs || a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0006, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d); };
const hiss = (d, v, f, at = 0, abs) => { const a = on(); if (!a) return; if (!noise) { noise = a.createBuffer(1, a.sampleRate / 2, a.sampleRate); const b = noise.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } const t = abs || a.currentTime + at, s = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(); s.buffer = noise; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(q).connect(g).connect(a.destination); s.start(t); s.stop(t + d); };
const F = {
  tap: () => { tone(190, .07, .12, 'triangle', 110); hiss(.05, .08, 1800); }, ui: () => tone(520, .05, .05, 'triangle', 420), up: () => [392, 494, 587].forEach((f, i) => tone(f, .22, .09, 'triangle', f, i * .07)),
  no: () => tone(170, .14, .09, 'square', 120), hit: () => { hiss(.09, .13, 2400); tone(150, .08, .08, 'triangle', 70); }, big: () => { hiss(.22, .2, 900); tone(110, .3, .22, 'sine', 45); }, clang: () => { tone(1250, .35, .09, 'triangle', 1200); tone(1890, .22, .05, 'sine', 1840); hiss(.05, .1, 4000); },
  drum: () => { tone(120, .5, .4, 'sine', 48); hiss(.06, .12, 500); }, gong: () => [220, 331, 467].forEach(f => tone(f, 1.6, .1, 'sine', f * .99)), win: () => [392, 440, 523, 659, 784].forEach((f, i) => tone(f, .35, .1, 'triangle', f, i * .12)), lose: () => [330, 294, 247, 196].forEach((f, i) => tone(f, .5, .09, 'triangle', f, i * .2)), pet: () => { tone(600, .1, .08, 'sine', 900); tone(760, .12, .07, 'sine', 1100, .1); },
  warn: () => { tone(740, .1, .09, 'square', 740); tone(740, .1, .09, 'square', 740, .14); }, perfect: () => { tone(988, .5, .12, 'triangle', 980); hiss(.08, .16, 5000); }, hui: () => { tone(230, .18, .16, 'sawtooth', 330); tone(300, .18, .1, 'triangle', 420); }, shot: () => { hiss(.18, .35, 700); tone(90, .2, .25, 'sine', 40); },
};
S.play = k => { if (!S.mute && F[k]) F[k](); };
// เพลง: ตัวเลข = ขั้นในบันไดเสียงห้าเสียง · จังหวะละ b วินาที · d = กลอง
const P = [0, 2, 4, 7, 9], hz = (n, r) => r * Math.pow(2, (P[(n % 5 + 5) % 5] + 12 * Math.floor(n / 5)) / 12);
const SONG = {
  camp: { b: .34, r: 294, v: .028, n: '0 . 2 3 . 2 4 . 5 . 4 3 2 . 3 . 0 . 2 3 . 4 5 . 7 5 4 . 3 2 0 . 5 . 7 . 5 4 3 . 4 . 3 2 . 0 2 . 3 . 4 3 2 . 0 . -1 . 0 2 0 . . .', g: 16 },
  talk: { b: .62, r: 220, v: .026, n: '0 . . 2 . . 3 . 2 . . 0 . . . . 4 . . 3 . . 2 . 0 . . -1 . . . .', g: 16 },
  fight: { b: .2, r: 294, v: .026, n: '0 0 . 2 3 . 2 0 4 4 . 3 2 . 0 . 0 0 . 2 3 . 4 5 7 5 4 3 2 3 0 .', d: 'x..xx.x.x..xx.xx', g: 32 },
};
let song = '', step = 0, next = 0; S.song = k => { if (song !== k) { song = k; step = 0; next = 0; } };
setInterval(() => { if (!ac || ac.state !== 'running' || S.mute || !S.music || document.hidden || !SONG[song]) { next = 0; return; } const q = SONG[song], l = q.n.split(' '); if (next < ac.currentTime) next = ac.currentTime + .08; while (next < ac.currentTime + .35) { const c = l[step % l.length]; if (c !== '.') { tone(hz(+c, q.r), .5, q.v, 'triangle', 0 || hz(+c, q.r), 0, next); tone(hz(+c, q.r) * 2, .22, q.v * .4, 'sine', hz(+c, q.r) * 2, 0, next); } if (step % q.g === 0) tone(q.r / 2, 1.8, .035, 'sine', q.r / 2, 0, next); if (q.d && q.d[step % q.d.length] === 'x') tone(110, .16, .07, 'sine', 55, 0, next); step++; next += q.b; } }, 120);
S.wake = on; root.SND = S;
})(window);
