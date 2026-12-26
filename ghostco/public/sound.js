// เสียงทั้งหมดสร้างสดด้วย Web Audio (ไม่มีไฟล์เสียง)
(() => {
  let ac, out, mute = false, drone;
  const on = () => { if (mute) return false; try { if (!ac) { ac = new (window.AudioContext || webkitAudioContext)(); out = ac.createGain(); out.gain.value = .5; out.connect(ac.destination); } if (ac.state === 'suspended') ac.resume().catch(() => { }); return true; } catch { return false; } };
  const tone = (f, d, o = {}) => { const t = ac.currentTime + (o.at || 0), a = ac.createOscillator(), g = ac.createGain(); a.type = o.type || 'sine'; a.frequency.setValueAtTime(f, t); if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.v || .2, t + (o.a || .008)); g.gain.exponentialRampToValueAtTime(.0001, t + d); a.connect(g).connect(out); a.start(t); a.stop(t + d + .05); };
  const noise = (d, f, v = .2, at = 0) => { const n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; g.gain.value = v; s.connect(q).connect(g).connect(out); s.start(ac.currentTime + at); };
  const FX = {
    tap: () => tone(520, .07, { type: 'triangle', v: .12 }), step: () => { noise(.06, 300, .3); noise(.06, 260, .25, .16); }, clue: () => [660, 880, 1320].forEach((f, i) => tone(f, .3, { at: i * .08, type: 'triangle', v: .16 })), empty: () => { tone(300, .12, { type: 'square', v: .05 }); tone(220, .2, { at: .12, type: 'square', v: .05 }); },
    creak: () => tone(140, .5, { type: 'sawtooth', to: 260, v: .06 }), scare: () => { tone(90, 1.1, { to: 45, v: .5 }); tone(740, .8, { type: 'sawtooth', to: 700, v: .07 }); tone(785, .8, { type: 'sawtooth', to: 820, v: .07 }); noise(.5, 1200, .3); },
    ring: () => [0, .1, .2, .3].forEach(i => { tone(880, .09, { at: i, type: 'square', v: .05 }); tone(1100, .09, { at: i + .05, type: 'square', v: .05 }); }), hit: () => { noise(.09, 240, .6); tone(120, .12, { to: 70, v: .3 }); }, gong: () => [130, 197, 262, 331].forEach((f, i) => tone(f, 1.4, { v: .2 / (i + 1) })), drum: () => { tone(170, .18, { to: 80, v: .45 }); noise(.04, 900, .2); },
    ok: () => [523, 659, 784].forEach((f, i) => tone(f, .35, { at: i * .07, type: 'triangle', v: .16 })), bad: () => { tone(180, .4, { type: 'sawtooth', to: 90, v: .12 }); }, coin: () => { tone(988, .08, { type: 'square', v: .07 }); tone(1319, .3, { at: .08, type: 'square', v: .07 }); }, pour: () => noise(.12, 1800, .06), soul: () => [392, 494, 587, 784, 988].forEach((f, i) => tone(f, 1.6, { at: i * .22, v: .12, a: .1 })),
  };
  window.SND = {
    play: k => { if (on()) try { FX[k](); } catch { } }, mute: m => { mute = m; if (out) out.gain.value = m ? 0 : .5; if (m) SND.drone(false); },
    drone: s => { if (drone) { const d = drone; drone = null; try { d.g.gain.linearRampToValueAtTime(.0001, ac.currentTime + .8); d.o.forEach(x => x.stop(ac.currentTime + .9)); } catch { } } if (!s || !on()) return; const g = ac.createGain(); g.gain.value = .0001; g.gain.linearRampToValueAtTime(.05, ac.currentTime + 2); g.connect(out); drone = { g, o: [55, 55.7, 82.6].map(f => { const a = ac.createOscillator(); a.type = 'triangle'; a.frequency.value = f; a.connect(g); a.start(); return a; }) }; },
  };
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
})();
