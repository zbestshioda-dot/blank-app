// ภาพออฟฟิศผ่าครึ่ง: หนึ่งชั้น = หนึ่งห้อง (390 × 100) อัปเกรดหนึ่งขั้น = ของในห้องเพิ่มหนึ่งชิ้น
(() => {
  const { p, r, c, el } = ART.svg, N = 'stroke="none"', T = 'stroke-width="2.5"';
  const put = (svg, x, y, w, h, cls = '') => `<g class="${cls}">${svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${w}" height="${h}" `)}</g>`;
  const ROOM = {
    ghost: ['#6b3f9c', '#7d4fb0', [
      p('M20 60l24-22 24 22z', '#e8313f') + r(26, 58, 36, 20, '#ffd23c', 2) + r(38, 64, 12, 14, '#5b1030', 2) + r(40, 78, 8, 10, '#a14f2a', 0),
      [100, 200, 300].map((x, i) => p(`M${x} 6v10`) + el(x, 24, 12, 10, ['#ff5a5a', '#6ff0a8', '#ffd23c'][i])).join(''),
      r(140, 58, 104, 24, '#c2467f', 10) + r(134, 66, 18, 22, '#a83569', 6) + r(232, 66, 18, 22, '#a83569', 6),
      r(326, 50, 46, 32, '#2a2338', 6) + r(332, 56, 27, 20, '#9fe8e0', 4) + c(366, 61, 2.5, '#ffd23c', N) + p('M344 50l-9-12M352 50l9-12', 'none', T),
      p('M150 6v8') + c(150, 25, 12, '#dfe9ff') + p('M139 25h22M150 13v24M142 17q8 8 0 16M158 17q-8 8 0 16', 'none', 'stroke-width="1.500"') + p('M138 34l-22 50M162 34l22 50', 'none', 'stroke="#fff6c4" stroke-opacity=".5"'),
    ]],
    rest: ['#12848c', '#1b98a0', [
      r(24, 62, 58, 7, '#a14f2a', 2) + p('M30 69v19M76 69v19') + p('M34 62q0-18 13-18t13 18z', '#e8313f') + p('M60 54l9-6M41 44h12') + r(68, 53, 9, 9, '#fff6df', 2),
      r(150, 56, 110, 26, '#ff7a3d', 10) + r(142, 66, 18, 22, '#f0602a', 6) + r(250, 66, 18, 22, '#f0602a', 6),
      r(338, 48, 28, 40, '#fff6df', 4) + r(341, 24, 22, 24, '#8fd8ff', 6) + r(347, 58, 10, 7, '#59b9e8', 1, T),
      r(96, 20, 40, 34, '#ffe27a', 2) + `<text x="116" y="34" text-anchor="middle" class="tiny">ห้ามวิ่ง</text><text x="116" y="47" text-anchor="middle" class="tiny">ถ้าผีตาม</text>`,
      r(278, 26, 50, 26, '#2a2338', 4) + r(283, 31, 40, 16, '#ff7ab0', 2, T) + p('M304 88V60') + c(304, 57, 6, '#dfe9ff'),
    ]],
    yant: ['#a8551b', '#bb6424', [
      r(24, 62, 74, 8, '#6b3a24', 2) + p('M31 70v18M91 70v18') + r(36, 56, 26, 6, '#ffd23c', 1) + p('M74 62l8-20', 'none', 'stroke-width="5"'),
      [140, 168, 196].map((x, i) => r(x, 16 + i % 2 * 5, 23, 32, '#ffd23c', 1) + p(`M${x + 5} ${40 + i % 2 * 5}l7-18 7 18-15-11h16z`, 'none', 'stroke="#c8202f" stroke-width="2"')).join(''),
      r(290, 42, 82, 6, '#6b3a24', 1) + ['#6ff0a8', '#ff7ab0', '#59b9e8', '#ffd23c'].map((f, i) => r(295 + i * 19, 24, 14, 18, f, 4) + r(298 + i * 19, 19, 8, 6, '#b5683a', 1, T)).join(''),
      p('M230 88V40h48v48') + c(254, 60, 17, '#ffc21a') + c(254, 60, 6, '#e8313f'),
      c(332, 70, 17, '#fff6c4') + p('M332 56l12 20h-24zM332 84l-12-20h24z', 'none', 'stroke="#c8202f" stroke-width="2.5"'),
    ]],
    lobby: ['#2f5fb0', '#3b6fc4', [
      r(30, 58, 92, 30, '#a14f2a', 3) + r(24, 52, 104, 9, '#c06635', 2) + p('M88 52q0-10 14-10t14 10z', '#e8313f') + c(102, 48, 3, '#fff6df', N),
      r(178, 14, 66, 24, '#20122e', 3) + `<text x="211" y="30" text-anchor="middle" class="tiny" style="fill:#6ff0a8">รับทุกผี</text>`,
      p('M34 52q0-10 14-10t14 10z', '#ffd23c') + c(48, 48, 3, '#fff6df', N),
      [196, 226].map(x => r(x, 50, 24, 18, '#ff7a3d', 4) + r(x, 66, 24, 7, '#f0602a', 2) + p(`M${x + 4} 73v15M${x + 20} 73v15`)).join(''),
      p('M66 10l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z', '#ffd23c'),
    ]],
  };
  function floor(k, n, o = {}) {
    const [wall, line, L] = ROOM[k], g = o.ghosts || [];
    let who = '';
    if (n) {
      if (k === 'ghost') who = g.map((x, i) => put(ART.ghost(x.kind, x.id), 72 + i * Math.min(48, 290 / g.length), x.work ? 14 : 24, 50, 72, x.work ? 'fbob' : 'nap')).join('');
      if (k === 'rest') who = (o.team || []).map((t, i) => put(ART.person(t, ['happy', 'calm', 'sly'][i % 3]), 90 + i * Math.min(46, 240 / o.team.length), 16, 50, 71)).join('');
      if (k === 'yant') who = put(ART.person('khem', 'sly'), 84, 16, 50, 71);
      if (k === 'lobby') who = put(ART.person('noi', 'calm'), 120, 16, 50, 71) + put(ART.van, 262, 30, 104, 62);
    }
    return `<svg class="o flo" viewBox="0 0 390 100">${r(2, 0, 386, 98, n ? wall : '#1b2a55', 0)}${n ? [0, 1, 2, 3, 4, 5, 6, 7].map(i => r(22 + i * 48, 2, 14, 86, line, 0, N)).join('') + L.slice(0, n).join('') : p('M40 16l300 66M350 16L60 84', 'none', 'stroke="#8a5a34" stroke-width="13"') + p('M40 16l300 66M350 16L60 84', 'none', 'stroke="#c08a4e" stroke-width="7"') + p('M24 88h50v-14h-50zM34 74h32v-12h-32z', '#c06635')}${r(2, 88, 386, 11, '#f3d9a4', 0)}${who}</svg>`;
  }
  ART.floor = floor;
  ART.top = `<svg class="o flo" viewBox="0 0 390 62">${p('M330 62V22h26v40', '#8a4a33')}${p('M4 62l22-18h338l22 18z', '#d6433c')}${r(50, 8, 268, 38, '#ffd23c', 6)}<text x="184" y="35" text-anchor="middle" class="sign">บริษัทปราบผี จำกัด</text></svg>`;
})();
