// เสียงสังเคราะห์สั้นๆ ไม่ใช้ไฟล์
(root => {
let ac, noise; const S = { mute: 0 };
const on = () => { if (S.mute) return null; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch (e) { return null; } };
const tone = (f, d, v, type = 'sine', to = f, at = 0) => { const a = on(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0006, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d); };
const hiss = (d, v, f, at = 0) => { const a = on(); if (!a) return; if (!noise) { noise = a.createBuffer(1, a.sampleRate / 2, a.sampleRate); const b = noise.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1; } const t = a.currentTime + at, s = a.createBufferSource(), q = a.createBiquadFilter(), g = a.createGain(); s.buffer = noise; q.type = 'bandpass'; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0006, t + d); s.connect(q).connect(g).connect(a.destination); s.start(t); s.stop(t + d); };
const F = {
  tap: () => { tone(190, .07, .12, 'triangle', 110); hiss(.05, .08, 1800); }, ui: () => tone(520, .05, .05, 'triangle', 420), up: () => [392, 494, 587].forEach((f, i) => tone(f, .22, .09, 'triangle', f, i * .07)),
  no: () => tone(170, .14, .09, 'square', 120), hit: () => { hiss(.09, .13, 2400); tone(150, .08, .08, 'triangle', 70); }, big: () => { hiss(.22, .2, 900); tone(110, .3, .22, 'sine', 45); }, clang: () => { tone(1250, .35, .09, 'triangle', 1200); tone(1890, .22, .05, 'sine', 1840); hiss(.05, .1, 4000); },
  drum: () => { tone(120, .5, .4, 'sine', 48); hiss(.06, .12, 500); }, gong: () => [220, 331, 467].forEach(f => tone(f, 1.6, .1, 'sine', f * .99)), win: () => [392, 440, 523, 659, 784].forEach((f, i) => tone(f, .35, .1, 'triangle', f, i * .12)), lose: () => [330, 294, 247, 196].forEach((f, i) => tone(f, .5, .09, 'triangle', f, i * .2)), pet: () => { tone(600, .1, .08, 'sine', 900); tone(760, .12, .07, 'sine', 1100, .1); },
};
S.play = k => { if (F[k]) F[k](); }; root.SND = S;
})(window);
