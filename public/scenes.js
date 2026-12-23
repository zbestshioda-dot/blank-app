'use strict';
// 🏞️ the backdrops of the profile showcase: small pixel pictures painted in code (320×138, shown enlarged), one per SHOW_BG entry in daily.js
// (part of game.js: the server puts this file back at its `//#part scenes.js` line, inside game.js's wrapper)
const SC_W = 320, SC_H = 138, SC_G = 96, SCENE = [];   // SC_G = where the ground starts; people and cars stand near the bottom edge
function sceneArt(i) {
  i = SHOW_BG[i] ? i : 0; if (SCENE[i]) return SCENE[i];
  const c = document.createElement('canvas'), W = SC_W, H = SC_H, G0 = SC_G; c.width = W; c.height = H;
  const g = c.getContext('2d'); let sd = i * 131 + 17;
  const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  const R = (x, y, w, h, k) => { g.fillStyle = k; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
  const mix = (a, b, t) => '#' + [1, 3, 5].map(q => Math.round(parseInt(a.substr(q, 2), 16) * (1 - t) + parseInt(b.substr(q, 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const sky = (...k) => { const n = 16; for (let q = 0; q < n; q++) { const t = q / (n - 1) * (k.length - 1), a = Math.min(k.length - 2, t | 0); R(0, G0 * q / n, W, G0 / n + 1, mix(k[a], k[a + 1], t - a)); } };
  const disc = (x, y, r, k, sq = 1) => { for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j) + .3); if (w > 0) R(x - w, y + j * sq, w * 2, 1, k); } };
  const ridge = (y0, amp, f, ph, k) => { for (let x = 0; x < W; x++) { const y = y0 - amp * (.5 + .4 * Math.sin(x * f + ph) + .2 * Math.sin(x * f * 2.7 + ph)); R(x, y, 1, H - y, k); } };
  const cloud = (x, y, s, k = '#ffffff', sh = '#d8ebf7') => { disc(x, y, 6 * s | 0, k); disc(x + 9 * s, y - 4 * s, 9 * s | 0, k); disc(x + 20 * s, y - 1, 7 * s | 0, k); R(x - 6 * s, y, 33 * s, 6 * s, k); R(x - 4 * s, y + 5 * s, 29 * s, 2, sh); };
  const sun = (x, y, r, k, halo) => { g.globalAlpha = .35; disc(x, y, r + 6, halo); g.globalAlpha = .5; disc(x, y, r + 3, halo); g.globalAlpha = 1; disc(x, y, r, k); };
  const land = (k, edge, tuft, n = 46) => { R(0, G0, W, H - G0, k); R(0, G0, W, 2, edge); for (let q = 0; q < n; q++) { const x = rnd() * W, y = G0 + 4 + rnd() * 34; R(x, y, 1, 3, tuft); R(x + 2, y + 1, 1, 2, tuft); } };
  const path = (k, edge, dot) => { R(0, G0 + 20, W, H - G0 - 20, k); R(0, G0 + 20, W, 2, edge); for (let q = 0; q < 26; q++) R(rnd() * W, G0 + 24 + rnd() * 16, 3, 1, dot); };
  const bloom = (x, y, k, mid = '#ffd94a') => { R(x, y + 2, 1, 5, '#4f9a48'); R(x - 2, y, 5, 1, k); R(x, y - 2, 1, 5, k); R(x - 1, y - 1, 3, 3, k); R(x, y, 1, 1, mid); };
  const pine = (x, y, h, k, snow) => { R(x - 1, y - 3, 3, 3, '#6b4a30'); for (let q = 0; q < h; q++) { const w = (q % 9 + 3) * (.45 + q / h * .75); R(x - w / 2, y - h - 2 + q, w, 1, snow && q % 9 < 3 ? '#ffffff' : k); } };
  const stars = (n, y1, ks = ['#ffffff', '#ffe9b0', '#bcd0ff']) => { for (let q = 0; q < n; q++) { const x = rnd() * W, y = rnd() * y1, k = ks[q % ks.length]; R(x, y, 1, 1, k); if (q % 7 === 0) { R(x - 1, y, 3, 1, k); R(x, y - 1, 1, 3, k); } } };
  const peak = (x, y, w, h, k, cap) => { for (let q = 0; q < h; q++) { const z = w * q / h / 2; R(x - z, y - h + q, z * 2, 1, cap && q < h * .34 + (q % 3) ? cap : k); R(x + z * .2, y - h + q, z * .8, 1, cap && q < h * .34 ? '#dfeaf6' : mix(k, '#1b2440', .12)); } };
  const blob = (x, y, r, ks, n, z = .32) => { for (let q = 0; q < n; q++) { const a = rnd() * 6.3, d = Math.sqrt(rnd()) * r; disc(x + Math.cos(a) * d * 1.35, y + Math.sin(a) * d * .7, 3 + rnd() * r * z | 0, ks[q % ks.length]); } };
  [
    () => {   // ☁️ a park on a clear day
      sky('#6fc0f0', '#dcf3ff'); sun(268, 24, 11, '#fff6c4', '#ffe98f'); cloud(34, 30, 1); cloud(128, 18, .8); cloud(206, 38, .9);
      ridge(92, 15, .021, .6, '#a9dcae'); ridge(97, 10, .034, 2.4, '#84c987'); for (const x of [14, 60, 238, 300]) { R(x, 82, 3, 14, '#7a5334'); disc(x + 1, 78, 9, '#5fae5c'); disc(x - 2, 75, 5, '#86cc78'); }
      land('#93d274', '#b9e795', '#74b95a'); path('#ead6ab', '#cfb27c', '#d6bd8a'); for (let q = 0; q < 12; q++) bloom(8 + q * 27 + rnd() * 9, 103 + rnd() * 7, ['#ffffff', '#ffd1e1', '#ffe27a'][q % 3]);
    },
    () => {   // 🌷 a flower garden behind a white fence
      sky('#ffc4dc', '#fff4f9'); cloud(48, 24, .9, '#ffffff', '#ffdce9'); cloud(214, 32, 1, '#ffffff', '#ffdce9');
      for (let x = -4; x < W; x += 17) { disc(x, 88, 13, '#69ad63'); disc(x + 8, 84, 10, '#7fc276'); } for (let q = 0; q < 46; q++) { const x = rnd() * W, y = 74 + rnd() * 16; R(x, y, 3, 3, ['#ff8fb6', '#ffffff', '#ffc54d'][q % 3]); }
      land('#8bcb72', '#b0e08f', '#6cb058'); for (let x = 3; x < W; x += 12) { R(x, 82, 6, 21, '#ffffff'); R(x + 1, 80, 4, 2, '#ffffff'); R(x + 5, 83, 1, 20, '#e5cfd9'); } R(0, 87, W, 3, '#ffffff'); R(0, 97, W, 3, '#ffffff'); R(0, 100, W, 1, '#e5cfd9');
      path('#f6e1cd', '#dfbf9f', '#e8cbae'); for (let q = 0; q < 30; q++) bloom(5 + q * 10.7 + rnd() * 5, 106 + rnd() * 6, ['#ff7fae', '#ffffff', '#c08cf0', '#ffb84d'][q % 4]);
    },
    () => {   // 🌊 the beach
      sky('#4fb9ee', '#d8f5ff'); sun(56, 22, 10, '#fff6c4', '#ffe98f'); cloud(112, 26, 1); cloud(204, 16, .7);
      R(0, 66, W, 34, '#2f9fd4'); R(0, 80, W, 20, '#45b5e0'); R(0, 90, W, 10, '#74d0ea'); for (let q = 0; q < 60; q++) R(rnd() * W, 68 + rnd() * 26, 4 + rnd() * 9, 1, q % 3 ? '#8fdcf2' : '#e2f9ff');
      R(222, 63, 26, 5, '#8a4f2c'); R(225, 68, 20, 2, '#6b3b20'); R(234, 36, 2, 27, '#6b3b20'); for (let q = 0; q < 24; q++) { R(237, 38 + q, q * .7, 1, '#ffffff'); R(233 - q * .5, 40 + q * .9, q * .5, 1, '#ffd9d0'); }
      for (let x = 0; x < W; x++) { const y = 97 + Math.round(1.6 * Math.sin(x * .09)); R(x, y, 1, 3, '#ffffff'); R(x, y + 3, 1, H - y, '#f7e3ad'); R(x, y + 3, 1, 3, '#e3c98d'); } for (let q = 0; q < 70; q++) R(rnd() * W, 106 + rnd() * 32, 2, 1, q % 2 ? '#e9cf93' : '#fff2cc');
      for (const [x, y, k] of [[26, 112, '#ff8f6b'], [176, 110, '#ffd3e0'], [250, 116, '#ff8f6b']]) { R(x - 3, y, 7, 2, k); R(x - 1, y - 2, 3, 6, k); }
      for (let q = 0; q < 58; q++) R(296 - 6 * Math.sin(q / 26), 106 - q, 5, 1, q % 6 ? '#a8774a' : '#855a34'); for (const [a, b] of [[-1, .1], [-1, .55], [1, .1], [1, .5], [-.5, -.3], [.6, -.35]]) for (let q = 0; q < 26; q++) R(292 + a * q, 47 + b * q + q * q * .018, 4, 4 - (q > 18), q % 4 ? '#4ea357' : '#7cc873');
    },
    () => {   // ❄️ snow
      sky('#8fbbe8', '#edf6ff'); peak(70, 98, 150, 62, '#8ba9cf', '#ffffff'); peak(196, 98, 180, 74, '#7f9fc9', '#ffffff'); peak(296, 98, 110, 48, '#95b2d6', '#ffffff');
      for (const [x, h] of [[12, 34], [36, 26], [262, 28], [284, 40], [308, 30]]) pine(x, 100, h, '#4d8577', 1);
      R(0, G0, W, 42, '#f7fbff'); ridge(100, 6, .03, 1, '#f7fbff'); for (let q = 0; q < 34; q++) R(rnd() * W, 104 + rnd() * 32, 8 + rnd() * 16, 1, '#d7e6f5'); R(0, 116, W, 2, '#dfeaf6');
      disc(232, 108, 10, '#ffffff'); disc(232, 94, 7, '#ffffff'); R(223, 117, 19, 1, '#cddff0'); R(226, 85, 13, 2, '#3a3f55'); R(228, 79, 9, 6, '#3a3f55'); R(229, 92, 1, 2, '#2b2b3a'); R(234, 92, 1, 2, '#2b2b3a'); R(232, 95, 6, 1, '#ff8a3c'); R(225, 99, 15, 3, '#e0483e'); R(236, 101, 3, 7, '#e0483e');
      for (let q = 0; q < 70; q++) { const s = q % 4 ? 1 : 2; R(rnd() * W, rnd() * 124, s, s, '#ffffff'); }
    },
    () => {   // 🌇 sunset
      sky('#6d3b83', '#e65f57', '#ffb163', '#ffe39a'); g.globalAlpha = .3; disc(176, 92, 40, '#fff0b8'); g.globalAlpha = 1; disc(176, 92, 27, '#fff3bf'); for (const y of [74, 81, 87]) R(146, y, 62, 2, '#ffc777');
      for (const [x, y, w] of [[20, 26, 70], [96, 40, 54], [226, 30, 80], [262, 46, 50]]) { R(x, y, w, 3, '#ff9a7a'); R(x + 9, y - 2, w * .6, 2, '#ffb48c'); }
      ridge(94, 16, .02, 1.2, '#9a4a68'); ridge(98, 9, .036, 3, '#74385a'); for (const [x, y] of [[92, 22], [106, 28], [80, 31]]) { R(x, y, 3, 1, '#4a2348'); R(x + 3, y + 1, 2, 1, '#4a2348'); R(x + 5, y, 3, 1, '#4a2348'); }
      land('#8b5a4a', '#c98a5c', '#6d4038'); path('#c08a62', '#8f5a42', '#a87452'); for (let x = 0; x < W; x += 3) R(x, 114 - rnd() * 6, 1, 7, '#5c3140');
    },
    () => {   // 🌃 the city at night
      sky('#0c1034', '#22265e', '#4a4a8c'); stars(60, 62); for (let j = -13; j <= 13; j++) for (let q = -13; q <= 13; q++) if (q * q + j * j <= 172 && (q - 6) ** 2 + (j + 4) ** 2 > 130) R(262 + q, 26 + j, 1, 1, '#fff3c4');
      for (const [y0, k, lit] of [[62, '#262b63', .16], [74, '#171b45', .34]]) for (let x = -4; x < W;) { const w = 14 + rnd() * 16 | 0, y = y0 - rnd() * 26 | 0; R(x, y, w, G0 - y, k); if (rnd() > .7) R(x + w / 2, y - 7, 1, 7, k); for (let a = x + 3; a < x + w - 3; a += 5) for (let b = y + 4; b < G0 - 4; b += 6) if (rnd() < lit) R(a, b, 2, 3, rnd() > .3 ? '#ffd76a' : '#ff9e5a'); x += w + (rnd() > .6 ? 2 : 0); }
      R(0, G0, W, 42, '#34364f'); R(0, G0, W, 3, '#5a5d80'); R(0, G0 + 16, W, 2, '#23243a'); for (let x = 6; x < W; x += 34) R(x, 122, 18, 2, '#e8c75a');
      for (const x of [98, 292]) { g.globalAlpha = .16; disc(x, 62, 22, '#ffe9a0'); g.globalAlpha = .3; disc(x, 62, 11, '#ffe9a0'); g.globalAlpha = 1; R(x - 1, 66, 3, 42, '#12142c'); R(x - 4, 107, 9, 3, '#12142c'); R(x - 4, 57, 9, 9, '#fff3c0'); R(x - 5, 55, 11, 2, '#12142c'); }
    },
    () => {   // 🪐 space
      sky('#05030f', '#170b38', '#3b1c70'); g.globalAlpha = .06; blob(104, 50, 50, ['#ff5cc8', '#7a4dff', '#4d8dff'], 90, .2); blob(214, 70, 44, ['#4dd0ff', '#7a4dff', '#ff5cc8'], 80, .2); g.globalAlpha = 1; R(0, G0, W, 14, '#3b1c70'); stars(110, 94, ['#ffffff', '#ffd9f3', '#a9c8ff', '#fff0b0']);
      const ring = q => { for (let a = 0; a < 80; a++) { const t = a / 80 * Math.PI + (q ? 0 : Math.PI), x = 248 + Math.cos(t) * 34, y = 36 + Math.sin(t) * 8 - Math.cos(t) * 7; R(x, y, 3, 2, a % 5 ? '#ffd9a0' : '#e0a86a'); } };
      ring(0); disc(248, 36, 18, '#f08a5a'); for (const [y, k] of [[26, '#ffb27a'], [33, '#d96c48'], [42, '#ffb27a'], [48, '#c25a40']]) R(248 - Math.sqrt(324 - (y - 36) ** 2) + 1, y, Math.sqrt(324 - (y - 36) ** 2) * 2 - 2, 3, k); ring(1); disc(58, 26, 9, '#6fd6e8'); disc(55, 23, 4, '#b5f2fa'); disc(150, 20, 4, '#e8e2ff');
      ridge(100, 8, .04, .8, '#5d4a92'); ridge(106, 7, .025, 2.2, '#4a3a7c'); R(0, 108, W, 30, '#4a3a7c'); for (const [x, y, r] of [[40, 116, 11], [104, 126, 15], [196, 114, 9], [268, 124, 16], [310, 112, 8]]) { disc(x, y, r, '#382b62', .34); disc(x + 1, y + 1, r - 2 | 0, '#2c2150', .32); R(x - r + 2, y + r * .34, r * 2 - 4, 1, '#7a66b4'); }
    },
    () => {   // 🌲 deep forest
      sky('#aee0a6', '#f0fbd6'); for (const [k, n, y, h] of [['#a4d6a0', 17, 94, 62], ['#76b678', 14, 97, 52], ['#4d9058', 10, 100, 44]]) for (let q = 0; q < n; q++) pine(q * W / n + rnd() * 14, y, h + rnd() * 16 | 0, k);
      g.globalAlpha = .17; for (const x of [70, 128, 214]) for (let q = 0; q < 100; q++) R(x + q * .55, q, 15, 1, '#ffffe0'); g.globalAlpha = 1;
      land('#6da24c', '#97c768', '#548a3a', 80); path('#c2a26c', '#94774a', '#ae8e5a');
      for (const [x, y] of [[22, 108], [120, 106], [206, 109], [296, 107]]) { R(x - 1, y, 3, 6, '#fff3dc'); disc(x, y - 1, 5, '#e2483c', .7); R(x - 3, y - 2, 2, 1, '#ffffff'); R(x + 1, y - 3, 2, 1, '#ffffff'); } for (const x of [50, 160, 252]) for (let q = -5; q <= 5; q++) R(x + q * 1.6, 108 - (5 - Math.abs(q)) * 1.2, 1, 8 - Math.abs(q), '#3f7a38');
    },
    () => {   // 🌵 desert
      sky('#ffa94f', '#ffd98a', '#fff2c8'); sun(232, 26, 13, '#fffbe0', '#fff0a8'); for (const [x, w, h] of [[22, 58, 26], [104, 38, 18], [280, 66, 24]]) { R(x - w / 2, 92 - h, w, h + 8, '#d48a55'); R(x - w / 2, 92 - h, w, 3, '#eaa56c'); R(x + w * .2, 92 - h, w * .3, h + 8, '#bd7646'); }
      peak(176, 98, 78, 40, '#e2a95c'); ridge(97, 12, .017, 0, '#f2cb82'); ridge(103, 9, .024, 2.6, '#eabb6b'); R(0, 104, W, 34, '#f0cb86'); for (let q = 0; q < 34; q++) R(rnd() * W, 107 + rnd() * 30, 12 + rnd() * 18, 1, q % 2 ? '#dcae63' : '#fbe0a8');
      for (const [x, y, h] of [[66, 108, 34], [294, 112, 42], [140, 103, 18]]) { R(x - 3, y - h, 7, h, '#4f9a5c'); R(x - 2, y - h - 1, 5, 1, '#4f9a5c'); R(x - 2, y - h + 1, 1, h - 2, '#86c98a'); R(x - 10, y - h * .62, 7, 4, '#4f9a5c'); R(x - 10, y - h * .84, 4, h * .24, '#4f9a5c'); R(x + 4, y - h * .5, 7, 4, '#4f9a5c'); R(x + 8, y - h * .76, 4, h * .28, '#4f9a5c'); }
    },
    () => {   // 🌋 lava
      sky('#170405', '#4a0d0c', '#b3301a'); g.globalAlpha = .5; for (const [x, y, r] of [[168, 18, 13], [186, 8, 16], [150, 6, 12], [210, 2, 14]]) disc(x, y, r, '#3a1a1c'); g.globalAlpha = 1; for (let q = 0; q < 66; q++) R(170 - 14 - q * 1.25, 32 + q, 28 + q * 2.5, 1, q < 3 ? '#ff7a1c' : '#2b1013'); for (let q = 0; q < 66; q++) { R(168 + Math.sin(q * .22) * 4, 34 + q, 6, 1, '#ff6a1a'); R(170 + Math.sin(q * .22) * 4, 34 + q, 2, 1, '#ffd24a'); R(154 - q * .5 + Math.sin(q * .3) * 2, 34 + q, 3, 1, '#ff8a2a'); R(186 + q * .62, 36 + q, 3, 1, '#f2551a'); }
      ridge(99, 14, .05, 1, '#240d10'); R(0, 97, W, 7, '#ff6a1a'); for (let q = 0; q < 30; q++) R(rnd() * W, 98 + rnd() * 5, 8, 1, '#ffd24a'); R(0, 103, W, 35, '#2a1316'); R(0, 103, W, 2, '#4a2226');
      for (let q = 0; q < 9; q++) { let x = q * 38 + rnd() * 16, y = 106; while (y < H) { R(x, y, 3, 2, '#ff6a1a'); R(x + 1, y, 1, 2, '#ffd24a'); x += (rnd() - .5) * 9; y += 2; } } for (let q = 0; q < 46; q++) R(rnd() * W, rnd() * 100, q % 5 ? 1 : 2, q % 5 ? 1 : 2, q % 2 ? '#ffb04a' : '#ff7a2a');
    },
    () => {   // 🌸 cherry blossoms
      sky('#ffbdd6', '#fff3f8'); peak(166, 98, 190, 70, '#a99bcf', '#ffffff'); ridge(98, 9, .03, 1.4, '#c9d9a6'); land('#bfdc93', '#d9eeb4', '#9cc274'); path('#f8e6dc', '#e0bfae', '#ecd0c2');
      for (const [x, f] of [[34, 1], [288, -1]]) { for (let q = 0; q < 54; q++) R(x - 4 + f * Math.sin(q / 22) * 6, 108 - q, 8 - q * .06, 1, q % 7 ? '#7d5147' : '#623c36'); const X = x + f * 5; for (const [a, b, r, k] of [[-26, 52, 12, '#f58fb6'], [25, 54, 12, '#f58fb6'], [0, 55, 14, '#f58fb6'], [-20, 44, 14, '#ffa6c8'], [21, 45, 14, '#ffa6c8'], [0, 42, 18, '#ffa6c8'], [-12, 32, 13, '#ffc3d9'], [13, 31, 13, '#ffc3d9'], [-24, 40, 8, '#ffc3d9'], [2, 26, 11, '#ffdbe8'], [-15, 28, 6, '#ffeaf2'], [16, 27, 6, '#ffeaf2']]) disc(X + a, b, r, k); for (let q = 0; q < 26; q++) R(X - 32 + rnd() * 64, 22 + rnd() * 42, 2, 2, q % 2 ? '#ffffff' : '#ef7fab'); }
      for (let q = 0; q < 60; q++) R(rnd() * W, 10 + rnd() * 124, 2, q % 3 ? 1 : 2, ['#ff9fc3', '#ffd0e0', '#ffffff'][q % 3]);
    },
    () => {   // 🏆 a golden stage
      R(0, 0, W, H, '#ffcf4a'); for (let q = 0; q < 30; q += 2) { g.fillStyle = '#ffe48a'; g.beginPath(); g.moveTo(160, 104); g.lineTo(160 + Math.cos(Math.PI + q * Math.PI / 29) * 330, 104 + Math.sin(Math.PI + q * Math.PI / 29) * 330); g.lineTo(160 + Math.cos(Math.PI + (q + 1) * Math.PI / 29) * 330, 104 + Math.sin(Math.PI + (q + 1) * Math.PI / 29) * 330); g.fill(); }
      g.globalAlpha = .4; disc(160, 78, 46, '#fff6cf'); g.globalAlpha = 1; for (let q = 0; q < 26; q++) { const x = rnd() * W, y = rnd() * 80, s = q % 3 ? 1 : 2; R(x - s * 2, y, s * 4 + 1, 1, '#ffffff'); R(x, y - s * 2, 1, s * 4 + 1, '#ffffff'); }
      R(0, G0, W, 42, '#a8691c'); R(0, G0, W, 4, '#fff0a8'); R(0, G0 + 4, W, 2, '#d99a2c'); for (let q = 0; q < 24; q++) { const w = 86 + q * 3.4; R(160 - w, G0 + 4 + q * 1.6, w * 2, 2, '#c22f38'); R(160 - w, G0 + 4 + q * 1.6, 4, 2, '#ffd75e'); R(160 + w - 4, G0 + 4 + q * 1.6, 4, 2, '#ffd75e'); }
      for (const x0 of [6, 262]) for (let r = 0; r < 6; r++) for (let a = 0; a < 7 - r; a++) { const x = x0 + r * 4 + a * 8, y = 112 - r * 5; R(x, y, 7, 4, '#ffd23f'); R(x, y, 7, 1, '#fff3b0'); R(x, y + 4, 7, 1, '#b97a14'); }
    },
  ][i]();
  return SCENE[i] = c;
}
