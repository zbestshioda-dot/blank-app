(() => {
  const { sky, star, mod } = ASTRO, { stars: almanac, lagna } = SURIYA, $ = id => document.getElementById(id), R = Math.PI / 180, NS = 'http://www.w3.org/2000/svg';
  const el = (p, t, a = {}, s) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (s != null) e.textContent = s; p.appendChild(e); return e; };
  const still = matchMedia('(prefers-reduced-motion: reduce)'), sign = l => Math.floor(l / 30) % 12, deg = l => Math.floor(l % 30), dm = l => { const m = Math.floor(l * 60 + 1e-6); return `${Math.floor(m / 60) % 30}°${String(m % 60).padStart(2, '0')}′`; };
  const place = i => ({ name: PROV[i][0], lat: +PROV[i][1], lon: +PROV[i][2] });
  let birth = null, S, shown, topic = 0, spot = TOPIC[0][1], turning = false, raf = 0;   // birth = null: the sky right now over Bangkok

  // ---- ลายรดน้ำ: gold shapes with the lacquer showing through as lines. One petal and one flame, drawn once a page, used in rings
  const TONE = ['#d3a548', '#dfb35a', '#c69a3f', '#d9ad50', '#cda044'], LAI = {
    bua: ['M-.5 0C-.56-.42-.3-.72 0-1.05C.3-.72 .56-.42 .5 0Z', 'M-.25 0C-.3-.3-.16-.5 0-.74C.16-.5 .3-.3 .25 0M0-.06V-.36'],
    plew: ['M-.47 0C-.64-.5-.36-.8-.22-1.04C-.1-1.26-.12-1.5-.3-1.78C.16-1.54 .46-1.16 .35-.8C.28-.54 .58-.36 .47 0Z', 'M-.2 0C-.36-.38-.08-.64 .04-.88C.12-1.04 .11-1.18 .03-1.34M.21 0C.05-.2 .1-.38 .2-.54'],
  };
  function defs(svg, id) {
    const d = el(svg, 'defs');
    for (const k in LAI) { const g = el(d, 'g', { id: id + k }); el(g, 'path', { d: LAI[k][0] }); el(g, 'path', { d: LAI[k][1], fill: 'none', stroke: '#2a0704', 'stroke-width': .07, 'stroke-linecap': 'round' }); }
    const p = el(d, 'pattern', { id: id + 'leaf', width: 800, height: 400, patternUnits: 'userSpaceOnUse' }); el(p, 'image', { href: 'leaf.webp', width: 800, height: 400, preserveAspectRatio: 'none' });
  }
  // n shapes round a circle from angle a to b; they lean towards the top, left and right alike
  function ring(p, id, kind, cx, cy, r, n, w, h, a, b, inward) {
    const g = el(p, 'g'), full = b - a >= 360;
    for (let i = 0; i < n; i++) { const t = a + (i + (full ? 0 : .5)) * (b - a) / n, u = mod(t), c = Math.cos(t * R), s = Math.sin(t * R); el(g, 'use', { href: `#${id}${kind}`, fill: TONE[(i * 7 + (i >> 2)) % 5], transform: `translate(${cx + r * c} ${cy - r * s}) rotate(${90 - t + (inward ? 180 : 0)}) scale(${(u < 90 || u > 270 ? -1 : 1) * w} ${h})` }); }
    return g;
  }

  // ---- the dome: east on the left, signs rise there and turn over the top
  const dome = $('dome'), stars = CONST.map(c => ({ p: c.s.map(([h, d, r]) => [...star(h, d), r || 1.2]), l: c.l.split(' ').map(x => [...x].map(n => parseInt(n, 16))) }));
  let G, N;
  function build() {
    const w = Math.max(320, $('sky').clientWidth), h = Math.max(300, $('sky').clientHeight), small = w < 680;
    const r = small ? Math.min(w - 44, h - 212) : Math.min(w / 2 - 60, h - 92);
    G = { w, h, small, r, cx: small ? 22 + r : w / 2, cy: h, ring: small ? 28 : 40, ec: r * (small ? 0.77 : 0.8) };
    dome.setAttribute('viewBox', `0 0 ${w} ${h}`); dome.textContent = ''; N = {}; defs(dome, 'd');
    const { cx, cy, ring: band } = G, f = small ? 17 : 24;
    el(dome, 'circle', { cx, cy, r: r + 3, fill: '#0f0805' });
    N.wedge = el(dome, 'path', { fill: '#d3a548', 'fill-opacity': .15 });
    const n = Math.round(Math.PI * r / f / 2) * 2; ring(dome, 'd', 'plew', cx, cy, r + 5, n, f * .98, f * 1.02, 0, 180); ring(dome, 'd', 'bua', cx, cy, r + 5, n + 1, f * .6, f * .5, -90 / n, 180 + 90 / n);
    el(dome, 'circle', { cx, cy, r: r - band / 2, fill: 'none', stroke: 'url(#dleaf)', 'stroke-width': band });
    N.here = el(dome, 'path', { fill: '#0f0805' });
    el(dome, 'circle', { cx, cy, r: r + 2.5, fill: 'none', stroke: '#0f0805', 'stroke-width': 3 });
    el(dome, 'circle', { cx, cy, r: r - band - 5, fill: 'none', stroke: '#ecc877', 'stroke-width': 2.4, 'stroke-dasharray': '0 7', 'stroke-linecap': 'round' });
    el(dome, 'circle', { cx, cy, r: G.ec, fill: 'none', stroke: '#d3a548', 'stroke-opacity': .28 });
    let ticks = '', cuts = '';
    for (let a = 0; a < 360; a++) { const q = r - band - 10 - (a % 10 ? 4 : 9), c = Math.cos(a * R), s = Math.sin(a * R); if (a % 30) ticks += `M${(r - band - 10) * c} ${(r - band - 10) * s}L${q * c} ${q * s}`; else cuts += `M${(r - band - 10) * c} ${(r - band - 10) * s}L${r * .56 * c} ${r * .56 * s}`; }
    N.turn = el(dome, 'g');
    el(N.turn, 'path', { d: ticks, stroke: '#d3a548', 'stroke-opacity': .45 }); el(N.turn, 'path', { d: cuts, stroke: '#d3a548', 'stroke-opacity': .22 });
    // the stars keep their places among themselves: drawn once, turned as one
    const k = G.ec * R, at = ([l, b]) => { const q = G.ec + b * k * (b > 0 ? .5 : .75), a = -l * R; return [q * Math.cos(a), q * Math.sin(a)]; };
    for (const c of stars) {
      const p = c.p.map(at);
      el(N.turn, 'path', { d: c.l.map(([a, b]) => `M${p[a]}L${p[b]}`).join(''), stroke: '#ecc877', 'stroke-opacity': .42, fill: 'none' });
      p.forEach(([x, y], i) => el(N.turn, 'circle', { cx: x, cy: y, r: c.p[i][2] * (small ? .85 : 1.15), fill: '#fbe9bf' }));
    }
    N.names = RASI.map(t => el(dome, 'text', { class: 'sg', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': small ? 19 : 26 }, t));
    N.lg = el(dome, 'g', { class: 'lg' });
    const sun = small ? 19 : 26; ring(N.lg, 'd', 'bua', cx - G.ec, cy, sun + 3, small ? 8 : 10, sun * .46, sun * .5, 0, 180);
    el(N.lg, 'circle', { cx: cx - G.ec, cy, r: sun, fill: '#f0cf85' });
    el(N.lg, 'text', { x: cx - G.ec, y: cy - (small ? 8 : 11), 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': small ? 13 : 16 }, 'ล');
    N.pl = DAO.map((t, i) => {
      const g = el(dome, 'g'), q = small ? 10 : 13;
      el(g, 'circle', { r: q + 5, fill: '#0f0805' }); el(g, 'circle', { r: q, fill: i < 2 ? '#f0cf85' : '#d9ad50' });
      el(g, 'circle', { r: q + 3, fill: 'none', stroke: '#ecc877', 'stroke-width': 1.8, 'stroke-dasharray': `0 ${2 * Math.PI * (q + 3) / 18}`, 'stroke-linecap': 'round' });
      el(g, 'text', { class: 'n', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': small ? 13 : 16 }, DNUM[i]);
      el(g, 'text', { x: q + 9, 'dominant-baseline': 'central', 'font-size': small ? 12 : 14, stroke: '#0f0805', 'stroke-width': 3, 'stroke-opacity': .6, 'paint-order': 'stroke' }, t);
      return g;
    });
  }
  const pt = (q, a) => [G.cx + q * Math.cos(a * R), G.cy - q * Math.sin(a * R)];
  function draw(v) {
    const ph = l => 180 + l - v.asc, up = sign(v.asc), known = v.known;
    N.turn.setAttribute('transform', `translate(${G.cx} ${G.cy}) rotate(${-(180 - v.asc)})`);
    N.names.forEach((t, i) => { const a = ph(i * 30 + 15), [x, y] = pt(G.r - G.ring / 2, a); t.setAttribute('transform', `translate(${x} ${y}) rotate(${90 - a})`); t.classList.toggle('on', known && i === up); });
    const a0 = ph(up * 30), a1 = ph(up * 30 + 30), q = G.r * .56, [x0, y0] = pt(G.r, a0), [x1, y1] = pt(G.r, a1), [x2, y2] = pt(q, a1), [x3, y3] = pt(q, a0);
    const e = G.r - G.ring, [u0, v0] = pt(e, a0), [u1, v1] = pt(e, a1);
    N.here.setAttribute('d', known ? `M${x0} ${y0}A${G.r} ${G.r} 0 0 0 ${x1} ${y1}L${u1} ${v1}A${e} ${e} 0 0 1 ${u0} ${v0}Z` : '');
    N.wedge.setAttribute('d', known ? `M${x0} ${y0}A${G.r} ${G.r} 0 0 0 ${x1} ${y1}L${x2} ${y2}A${q} ${q} 0 0 1 ${x3} ${y3}Z` : ''); N.lg.style.display = known ? '' : 'none';
    // planets that stand close together step inwards, one behind the other
    const put = v.known ? [pt(G.ec, 180)] : [], gap = G.small ? 27 : 36;
    v.pl.map((l, i) => [l, i]).sort((a, b) => a[0] - b[0]).forEach(([l, i]) => {
      let k = 0, p; do p = pt(G.ec - k++ * gap, ph(l)); while (k < 5 && put.some(o => Math.abs(o[1] - p[1]) < gap * .8 && Math.abs(o[0] - p[0]) < gap * 2.3));
      put.push(p); N.pl[i].setAttribute('transform', `translate(${p[0]} ${p[1]})`);
      const t = N.pl[i].lastChild, left = G.small ? p[0] > G.w - 76 : p[0] > G.cx + G.r * .55; t.setAttribute('text-anchor', left ? 'end' : 'start'); t.setAttribute('x', (left ? -1 : 1) * (G.small ? 19 : 22)); t.style.display = p[1] > G.cy - 9 ? 'none' : '';
    });
    shown = v;
  }
  const near = (a, b) => ((b - a + 540) % 360) - 180;
  function turnTo(v) {
    cancelAnimationFrame(raf); turning = false; if (!shown || still.matches) return draw(v); turning = true;
    const f = shown, t0 = performance.now(), d = mod(v.asc - f.asc) - 360, D = d > -120 ? d - 360 : d, pl = f.pl.map((l, i) => near(l, v.pl[i]));   // back through the night, at least a third of a turn
    const step = t => { const k = Math.min(1, Math.max(0, t - t0) / 2200), e = 1 - (1 - k) ** 4; if (k === 1) { turning = false; return draw(v); } draw({ asc: mod(f.asc + D * e), pl: f.pl.map((l, i) => mod(l + pl[i] * e)), known: v.known }); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }

  // ---- the chart: เมษ on top, signs go anticlockwise, the way Thai charts are drawn
  const wheel = $('wheel');
  function chart() {
    wheel.textContent = ''; defs(wheel, 'w');
    const c = 300, p = (q, a) => [c + q * Math.cos(a * R), c - q * Math.sin(a * R)], up = sign(S.asc), hot = S.known ? (up + spot) % 12 : -1;
    ring(wheel, 'w', 'plew', c, c, 301, 72, 25, 25, 0, 360); ring(wheel, 'w', 'bua', c, c, 301, 72, 15, 13, 2.5, 362.5);
    el(wheel, 'circle', { cx: c, cy: c, r: 299, fill: '#0f0805' });
    el(wheel, 'circle', { cx: c, cy: c, r: 272, fill: 'none', stroke: 'url(#wleaf)', 'stroke-width': 48 });
    el(wheel, 'circle', { cx: c, cy: c, r: 242, fill: 'none', stroke: '#ecc877', 'stroke-width': 2.4, 'stroke-dasharray': '0 7.04', 'stroke-linecap': 'round' });
    for (let i = 0; i < 12; i++) {
      const a = 90 + i * 30, g = el(wheel, 'g', { class: (i === hot ? 'on' : '') + (S.known && i === up ? ' up' : ''), ...(S.known ? { role: 'button', tabindex: 0, 'aria-pressed': i === hot, 'aria-label': `ภพ${PHOP[(i - up + 12) % 12][0]} ราศี${RASI[i]}` } : {}) }), A = p(237, a - 15), B = p(237, a + 15), C = p(124, a + 15), D = p(124, a - 15), e0 = p(296, a - 15), e1 = p(296, a + 15), f0 = p(248, a - 15), f1 = p(248, a + 15);
      el(g, 'path', { class: 'bd', d: `M${e0}A296 296 0 0 0 ${e1}L${f1}A248 248 0 0 1 ${f0}Z` });
      el(g, 'path', { class: 'sec', d: `M${A}A237 237 0 0 0 ${B}L${C}A124 124 0 0 1 ${D}Z` });
      if (S.known) { const go = () => { spot = (i - up + 12) % 12; const k = TOPIC.findIndex(t => t[1] === spot); if (k >= 0) topic = k; chart(); words(); }; g.onclick = go; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); wheel.querySelectorAll('[role=button]')[i].focus({ preventScroll: true }); } }; }
      const [x, y] = p(272, a), flip = i > 3 && i < 9; el(g, 'text', { class: 'sn', transform: `translate(${x} ${y}) rotate(${90 - a + (flip ? 180 : 0)})` }, RASI[i]);
      if (S.known) { const [hx, hy] = p(142 + 17 * Math.abs(Math.cos(a * R)), a); el(g, 'text', { class: 'hn', x: hx, y: hy }, PHOP[(i - up + 12) % 12][0]); }
      const has = S.pl.map((l, n) => [l, n]).filter(([l]) => sign(l) === i).sort((m, n) => m[0] - n[0]).map(([, n]) => DNUM[n]); if (S.known && i === up) has.unshift('ล');
      // up to three stand along the arc; a crowd stands upright in rows, smaller the more there are
      const m = has.length, side = Math.abs(Math.cos(a * R)), per = m < 4 ? 3 : m === 4 || side > .7 ? 2 : 3, rows = Math.ceil(m / per), gap = m > 6 ? 25 : m > 4 ? 28 : 31, [gx, gy] = p(202 + 10 * side, a);
      has.forEach((t, n) => { const row = Math.floor(n / per), len = Math.min(per, m - row * per), k = n % per - (len - 1) / 2, [px, py] = m < 4 ? p(202 + 10 * side, a + k * 9.3) : [gx + k * gap, gy + (row - (rows - 1) / 2) * gap * 1.1]; el(g, 'text', { class: 'pn' + (m > 6 ? ' p3' : m > 3 ? ' p2' : ''), x: px, y: py }, t); });
    }
    ring(wheel, 'w', 'bua', c, c, 118, 36, 19, 15, 0, 360, true); el(wheel, 'circle', { cx: c, cy: c, r: 119, fill: 'none', stroke: '#d3a548', 'stroke-width': 1.5 });
    el(wheel, 'text', { class: 'mid2', x: c, y: c - 44 }, S.known ? 'ลัคนา' : 'ไม่มีเวลาเกิด'); el(wheel, 'text', { class: 'mid', x: c, y: c + 3 }, S.known ? RASI[up] : 'ดูดาว');
    if (S.known) el(wheel, 'text', { class: 'mid2', x: c, y: c + 58 }, dm(S.asc));
    wheel.setAttribute('role', S.known ? 'group' : 'img'); wheel.setAttribute('aria-label', S.known ? `ผังดวง ลัคนาราศี${RASI[up]}` : 'ผังตำแหน่งดาว ไม่มีลัคนา');
  }
  const and = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(' ')} และ${a[a.length - 1]}`;
  const node = (p, t, s, c) => { const e = document.createElement(t); if (s != null) e.textContent = s; if (c) e.className = c; p.appendChild(e); return e; };
  const clock = t => { const d = new Date(t + 252e5); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; }, day = t => { const d = new Date(t + 252e5); return `${d.getUTCDate()} ${MONTH[d.getUTCMonth()]} ${d.getUTCFullYear() + 543}`; };
  // the three ways to place ลัคนา; the first is the one we use unless the visitor picks another
  const WAY = [['อาทิตย์ขึ้นจริง', (t, p) => lagna(t, p.lat, p.lon)], ['อาทิตย์ขึ้น 06.00 น.', (t, p) => lagna(t, p.lat, p.lon, true)], ['ท้องฟ้าจริง ลาหิรี', (t, p) => sky(t, p.lat, p.lon).asc]];
  let way = 0;
  function sure() {   // how far the birth time is from the next sign, and what the other ways say
    const box = $('sure'); box.textContent = ''; box.hidden = !birth || !S.known; if (box.hidden) return;
    const at = m => sign(WAY[way][1](birth.t + m * 6e4, birth)), up = at(0); let a = 0, b = 0; while (a > -300 && at(a - 1) === up) a--; while (b < 300 && at(b + 1) === up) b++; b++;
    const gap = Math.min(-a + 1, b), next = RASI[(up + (b <= -a + 1 ? 1 : 11)) % 12];
    node(box, 'h3', gap <= 10 ? 'เวลาเกิดใกล้รอยต่อราศี' : 'ลัคนาเชื่อได้แค่ไหน');
    node(box, 'p', `วันนั้นลัคนาอยู่ราศี${RASI[up]}ตั้งแต่ ${clock(birth.t + a * 6e4)} ถึง ${clock(birth.t + (b - 1) * 6e4)} น. ${gap <= 10 ? `เวลาเกิดคลาดแค่ ${gap} นาทีก็เป็นราศี${next}ได้ ควรเทียบกับสูติบัตร` : `เวลาเกิดคลาดได้อีก ${gap} นาทีโดยราศีไม่เปลี่ยน`}`);
    const all = WAY.map(([, f]) => sign(f(birth.t, birth)));
    if (all.every(s => s === all[0])) return void node(box, 'p', `ลองวางลัคนาครบ 3 วิธีแล้ว ได้ราศี${RASI[all[0]]}เหมือนกันหมด`);
    node(box, 'p', 'แต่ละตำราวางลัคนาไม่เหมือนกัน ถ้าเคยดูมาแล้วได้อีกราศี เลือกวิธีนั้นได้'); const g = node(box, 'div', null, 'ways'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', 'วิธีวางลัคนา');
    WAY.forEach(([n], i) => { const k = node(g, 'button'); k.type = 'button'; node(k, 'b', RASI[all[i]]); node(k, 'span', n); k.setAttribute('aria-pressed', i === way); k.onclick = () => { way = i; show(true); [...$('sure').querySelectorAll('button')][i]?.focus({ preventScroll: true }); dispatchEvent(new Event('duang')); }; });
  }
  // พฤหัส เสาร์ ราหู over the next two years: which sign on which day
  let slow = null; const SPAN = 730;
  function ahead() {
    const d0 = Math.floor((Date.now() + 252e5) / 864e5); if (slow?.d0 === d0) return slow;
    slow = { d0, rows: [4, 6, 7].map(p => ({ p, seg: [] })) };
    for (let n = 0; n < SPAN; n++) { const pl = almanac((d0 + n) * 864e5 - 252e5 + 432e5); for (const { p, seg } of slow.rows) { const s = sign(pl[p]), l = seg[seg.length - 1]; l && l.s === s ? l.to = n + 1 : seg.push({ s, from: n, to: n + 1 }); } }
    return slow;
  }
  function road() {
    const { d0, rows } = ahead(), box = $('road'), mine = birth && S.known, up = sign(S.asc), h = s => (s - up + 12) % 12, nm = s => mine ? PHOP[h(s)][0] : RASI[s], at = n => (d0 + n) * 864e5; box.textContent = '';
    const seat = (up + TOPIC[topic][1]) % 12, lord = LORD[seat], hit = s => mine && (s === seat || s === sign(S.pl[lord])), any = rows.some(o => o.seg.some(g => hit(g.s)));
    $('rl').textContent = mine ? `ดาวใหญ่ที่เดินช้าสามดวงกำลังผ่านภพไหนของคุณ ${any ? `ช่องสีทองคือช่วงที่มีผลกับเรื่อง${TOPIC[topic][0]}` : `สองปีนี้ไม่มีช่วงที่กระทบเรื่อง${TOPIC[topic][0]}โดยตรง`}` : 'ดาวใหญ่ที่เดินช้าสามดวงกำลังอยู่ราศีไหน ผูกดวงแล้วจะเห็นว่าผ่านภพไหนของคุณ';
    for (const { p, seg } of rows) {
      const row = node(box, 'div', null, 'rd'), head = node(row, 'div', null, 'rh'), [a, b] = seg; md(head, p); const t = node(head, 'p'); node(t, 'b', DAO[p]);
      t.append(` ${mine ? 'ผ่านภพ' : 'อยู่ราศี'}${nm(a.s)}${mine ? ` เรื่อง${PHOP[h(a.s)][1]}` : ''} ${b ? `ถึง ${day(at(b.from - 1))} แล้วเข้า${mine ? 'ภพ' : 'ราศี'}${nm(b.s)}` : 'ตลอดสองปีนี้'}`);
      const bar = node(row, 'div', null, 'bar'); bar.setAttribute('aria-hidden', 'true');
      for (const g of seg) { const w = (g.to - g.from) / SPAN * 100, e = node(bar, 'span', w > 9 ? nm(g.s) : '', hit(g.s) ? 'hit' : ''); e.style.flexGrow = g.to - g.from; e.title = `${nm(g.s)} ${day(at(g.from))} ถึง ${day(at(g.to - 1))}`; if (w <= 14) e.classList.add('thin'); }
    }
    const ax = node(box, 'div', null, 'ax'); ax.setAttribute('aria-hidden', 'true');
    for (let n = 0, m = -1; n < SPAN - 20; n++) { const d = new Date(at(n)), k = d.getUTCMonth(); if (d.getUTCDate() === 1 && k % 6 === 0 && k !== m) { m = k; const e = node(ax, 'span', `${k ? 'ก.ค.' : 'ม.ค.'} ${d.getUTCFullYear() + 543}`); e.style.left = `${n / SPAN * 100}%`; } }
  }
  // the full reading of the chosen matter
  const MON = 'ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.'.split(' ');
  function full() {
    const box = $('full'); box.textContent = '';
    $('rw').textContent = !birth ? 'นี่คือตัวอย่าง อ่านจากผังของนาทีนี้ที่กรุงเทพฯ' : S.known ? `ดวงลัคนาราศี${RASI[sign(S.asc)]} ${birth.label}` : `ดวงของ ${birth.label}`;
    if (!S.known) { const leaf = node(box, 'section', null, 'fold'); node(leaf, 'h3', 'ต้องรู้เวลาเกิดก่อน'); node(leaf, 'p', 'คำทำนายอ่านจากภพทั้ง 12 ซึ่งเริ่มนับจากลัคนา ถ้าไม่มีเวลาเกิดจะยังบอกไม่ได้ว่าเรื่องไหนอยู่ช่องไหน เวลาเกิดมักเขียนไว้ในสูติบัตร', 'big'); const a = node(leaf, 'a', 'ใส่เวลาเกิด', 'go gold'); a.href = '#form'; return; }
    const { d0, rows } = ahead(), r = READING.read({ up: sign(S.asc), at: S.pl.map(sign), day: birthDay(birth ? birth.t : Date.now()) }, rows, topic), on = n => { const d = new Date((d0 + n) * 864e5); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear() + 543}`; };
    let leaf = node(box, 'section', null, 'fold');
    node(leaf, 'h3', r.name); const ref = node(leaf, 'p', 'อ่านจาก ', 'ref'); node(ref, 'b', `ภพ${PHOP[r.h][0]}`); ref.append(` ราศี${RASI[r.sign]} เจ้าเรือนคือ `); node(ref, 'b', DAO[r.own]); ref.append(` อยู่ภพ${PHOP[r.oh][0]}`);
    node(leaf, 'p', r.main, 'big'); if (r.force) node(leaf, 'p', r.force);
    const part = (title, list) => { leaf = node(box, 'section', null, 'fold'); node(leaf, 'h4', title); const ul = node(leaf, 'ul'); for (const x of list) { const li = node(ul, 'li'); md(li, x.p); const d = node(li, 'div'); if (x.spans) x.spans.forEach(([a, b]) => node(d, 'b', b >= SPAN ? (a ? `ตั้งแต่ ${on(a)} เป็นต้นไป` : 'ตลอดสองปีข้างหน้า') : a ? `${on(a)} ถึง ${on(b - 1)}` : `ตอนนี้ถึง ${on(b - 1)}`)); node(d, 'p', x.text); const s = node(d, 'p', null, 'ref'); node(s, 'b', DAO[x.p]); s.append(` ${x.why}`); } };
    part('จุดแข็ง', r.plus); part('ข้อควรระวัง', r.minus); shop([...r.plus, ...r.minus].map(x => x.p));
    if (r.when.length) part('ช่วงเวลาข้างหน้า', r.when); else { leaf = node(box, 'section', null, 'fold'); node(leaf, 'h4', 'ช่วงเวลาข้างหน้า'); node(leaf, 'p', `สองปีนี้พฤหัส เสาร์ และราหูไม่ผ่านภพ${PHOP[r.h][0]}และไม่ทับเจ้าเรือน เรื่องนี้จึงเดินตามพื้นดวงเป็นหลัก`); }
    if (topic === 5) node(leaf, 'p', 'ดวงบอกโรคไม่ได้ ถ้ามีอาการผิดปกติให้พบแพทย์', 'note');
    const end = node(leaf, 'div', null, 'next'); if (!birth) { const a = node(end, 'a', 'ผูกดวงของคุณ', 'go gold'); a.href = '#form'; }
    const to = (topic + 1) % TOPIC.length, b = node(end, 'button', `อ่านต่อเรื่อง${TOPIC[to][0]}`, 'more'); b.type = 'button'; b.onclick = () => { pick(to); $('read').scrollIntoView(); $('six').children[to].focus({ preventScroll: true }); };
  }
  function shop(planets) {
    const list = /[?&]game=1/.test(location.search) ? [] : shopFor(topic, planets); if (!list.length) return;
    const leaf = node($('full'), 'section', null, 'fold shop'); node(leaf, 'h4', `ของเสริมดวง${TOPIC[topic][0]}`); const ul = node(leaf, 'ul');
    for (const x of list) { const d = node(node(ul, 'li'), 'div'); node(d, 'b', x.name); if (x.text) node(d, 'p', x.text); if (planets.includes(x.p)) node(d, 'p', `เข้ากับดาว${DAO[x.p]}ในดวงนี้`, 'ref'); const a = node(d, 'a', 'ดูใน Shopee', 'more'); a.href = x.url; a.target = '_blank'; a.rel = 'sponsored noopener'; a.setAttribute('aria-label', `ดู${x.name}ใน Shopee เปิดหน้าใหม่`); }
    node(leaf, 'p', 'เป็นลิงก์แนะนำสินค้า ถ้าซื้อผ่านลิงก์นี้ ฤกษ์ดีจะได้ค่าคอมมิชชันจาก Shopee ของเสริมดวงเป็นความเชื่อ ไม่ซื้อก็ไม่มีผลกับคำทำนาย', 'note');
  }
  const md = (p, i) => { const e = node(p, 'span', DNUM[i], 'md'); e.setAttribute('aria-hidden', 'true'); return e; };
  const POWER = { เกษตร: 'ยืนอยู่ในบ้านตัวเอง กำลังจึงเต็ม', อุจ: 'อยู่ในจุดที่เด่นที่สุด', ประ: 'อยู่ตรงข้ามบ้านตัวเอง แรงจึงลดลง', นิจ: 'อยู่ในจุดที่อ่อนกำลัง ต้องลงแรงเองมากกว่าปกติ' };
  function words() {
    const up = sign(S.asc), signs = S.pl.map(sign), house = p => (signs[p] - up + 12) % 12, wd = birth && S.known ? birthDay(birth.t) : null, force = p => { const k = rank(p, signs[p]); return k.length ? ` ${DAO[p]}${POWER[k[k.length - 1]]}` : ''; };
    $('ch').textContent = birth ? 'ผังดวงของคุณ' : 'ผังดวงของนาทีนี้';
    $('wcap').textContent = birth ? birth.label : 'กรุงเทพฯ ตอนนี้ ผูกดวงแล้วผังนี้จะเป็นของคุณ';
    const L = LORD[up];
    $('cl').textContent = S.known ? `ลัคนาอยู่ราศี${RASI[up]} มี${DAO[L]}เป็นดาวเจ้าเรือน ซึ่งให้เรื่อง${DAOK[L]} ดาวดวงนี้อยู่ภพ${PHOP[house(L)][0]} เรื่อง${PHOP[house(L)][1]}จึงเป็นแกนของดวงนี้${force(L)}` : 'ถ้าไม่มีเวลาเกิด จะเห็นแค่ว่าดาวแต่ละดวงอยู่ราศีไหน ตำแหน่งจันทร์อาจคลาดได้ราว 7 องศา เพราะคิดจากตอนเที่ยงวัน';
    [...$('six').children].forEach((b, i) => { b.setAttribute('aria-pressed', S.known && i === topic); b.disabled = !S.known; });
    const box = $('ans'); box.textContent = ''; $('tap').hidden = !S.known;
    if (S.known) {
      const h = spot, r = (up + h) % 12, k = TOPIC.findIndex(t => t[1] === h), own = LORD[r], oh = house(own), inn = signs.map((s, n) => n).filter(n => signs[n] === r);
      node(box, 'strong', `ภพ${PHOP[h][0]} ราศี${RASI[r]}`);
      node(box, 'p', oh === h ? `ช่องนี้ดูเรื่อง${PHOP[h][1]} เจ้าเรือนคือ${DAO[own]} และยืนอยู่ในบ้านตัวเอง เรื่องนี้จึงพึ่งกำลังของตัวเองได้มาก` : `ช่องนี้ดูเรื่อง${PHOP[h][1]} เจ้าเรือนคือ${DAO[own]} ซึ่งไปอยู่ภพ${PHOP[oh][0]} จึงต้องอ่านคู่กับเรื่อง${PHOP[oh][1]}${force(own)}`);
      node(box, 'p', inn.length ? `ในช่องนี้มี${and(inn.map(n => DAO[n]))} เข้ามาเติมเรื่อง${and(inn.map(n => DAOK[n]))}` : 'ในช่องนี้ไม่มีดาว จึงอ่านจากเจ้าเรือนเป็นหลัก');
      if (k >= 0) { const a = node(box, 'a', `อ่านเรื่อง${TOPIC[k][0]}เต็มๆ`, 'more'); a.href = '#read'; }
    } else node(box, 'p', 'ต้องรู้เวลาเกิดก่อน จึงจะรู้ว่าแต่ละเรื่องดูจากช่องไหน');
    full();
    // the ten planets
    const tn = S.known ? tanuset(up, signs) : -1, list = $('dao'); list.textContent = '';
    $('dl').textContent = wd == null ? 'ตำแหน่งตามคัมภีร์สุริยยาตร์ ละเอียดถึงลิปดา' : `เกิดวัน${WDAY[wd]} ตำแหน่งตามคัมภีร์สุริยยาตร์ ละเอียดถึงลิปดา ดาวที่เป็นศรีคือดาวหนุน กาลกิณีคือดาวที่ควรระวัง`;
    S.pl.forEach((l, i) => {
      const li = node(list, 'li'); md(li, i); const t = node(li, 'div'), k = rank(i, signs[i]), tk = taksa(wd, i), tags = [...k.map(x => [x, RANK[x]]), ...(tk ? [[tk, 'ทักษา']] : []), ...(i === tn ? [['ตนุเศษ', 'ดาวที่แทนความคิดและจิตใจ']] : [])];
      const nm = node(t, 'p', null, 'tg'); node(nm, 'b', DAO[i]); node(t, 'span', DAOK[i], 'k'); const w = node(li, 'div', null, 'w'); node(w, 'b', `${RASI[signs[i]]} ${dm(l)}`); if (S.known) node(w, 'span', `ภพ${PHOP[house(i)][0]}`);
      { tags.forEach(([n, why]) => { node(nm, 'span', n, /ศรี|เกษตร|อุจ|มนตรี/.test(n) ? 'good' : /กาลกิณี|นิจ|ประ/.test(n) ? 'low' : '').title = why; }); }
    });
    const b = s => `<b>${s}</b>`;
    $('now').innerHTML = !birth ? `ตอนนี้ที่กรุงเทพฯ ลัคนาอยู่ ${b(`ราศี${RASI[up]}`)}` : S.known ? `<span>ลัคนาของคุณอยู่ ${b(`ราศี${RASI[up]} ${dm(S.asc)}`)}</span><a class="go" href="#read">อ่านคำทำนาย</a><a class="see" href="#chart">ดูผังดวง</a>` : `<span>ไม่มีเวลาเกิด จึงยังบอกลัคนาไม่ได้</span><a class="go" href="#stars">ดูดาวของคุณ</a>`; $('now').classList.toggle('got', !!birth);
    // once there is a chart, the form steps back and the last call is for somebody else
    const sub = document.querySelector('form .go'); sub.textContent = birth ? 'ผูกใหม่' : 'ผูกดวง'; sub.classList.toggle('line', !!birth);
    $('endh').textContent = birth ? 'ลองผูกดวงให้คนใกล้ตัวอีกคน' : 'รู้เวลาเกิด ก็รู้ว่าลัคนาของคุณอยู่ที่ไหน'; $('enda').textContent = birth ? 'ผูกดวงอีกคน' : 'ผูกดวงของคุณ';
    road();
  }
  function show(turn) {
    const p = birth || { t: Date.now(), ...place(0), known: true };
    S = { asc: WAY[birth ? way : 0][1](p.t, p), pl: almanac(p.t), known: p.known }; turn ? turnTo(S) : draw(S); chart(); words(); sure();
  }

  // ---- the form
  const guest = parent !== self && /[?&]game=1/.test(location.search);
  const fill = (id, first, list) => { $(id).innerHTML = (first ? `<option value="">${first}</option>` : '') + list.map(([v, t]) => `<option value="${v}">${t}</option>`).join(''); };
  const seq = (n, from = 0) => Array.from({ length: n }, (_, i) => i + from), two = n => String(n).padStart(2, '0'), thisY = new Date().getFullYear() + 543;
  fill('d', 'วัน', seq(31, 1).map(n => [n, n])); fill('m', 'เดือน', MONTH.map((t, i) => [i + 1, t])); fill('y', 'ปี พ.ศ.', seq(thisY - 2483, 2484).reverse().map(n => [n, n]));
  fill('hh', 'ชม.', seq(24).map(n => [n, two(n)])); fill('mm', 'นาที', seq(60).map(n => [n, two(n)])); fill('pv', '', PROV.map((p, i) => [i, p[0]]));
  $('nt').onchange = e => { $('hh').disabled = $('mm').disabled = e.target.checked; };
  const bad = (ids, msg) => { ['d', 'm', 'y', 'hh', 'mm'].forEach(i => $(i).setAttribute('aria-invalid', ids.includes(i))); $('err').textContent = msg; if (ids.length) $(ids[0]).focus(); return !!ids.length; };
  $('form').addEventListener('change', () => { if ($('err').textContent) bad([], ''); });
  $('form').onsubmit = e => {
    e.preventDefault();
    const v = id => $(id).value, no = ids => ids.filter(i => v(i) === ''), known = !$('nt').checked;
    if (no(['d', 'm', 'y']).length) return bad(no(['d', 'm', 'y']), 'เลือกวัน เดือน และปีเกิดให้ครบ');
    if (+v('d') > new Date(Date.UTC(v('y') - 543, v('m'), 0)).getUTCDate()) return bad(['d'], `${MONTH[v('m') - 1]} ${v('y')} ไม่มีวันที่ ${v('d')}`);
    if (known && no(['hh', 'mm']).length) return bad(no(['hh', 'mm']), 'เลือกเวลาเกิด หรือติ๊กว่าไม่รู้เวลาเกิด');
    const h = known ? +v('hh') : 12, mi = known ? +v('mm') : 0, t = Date.UTC(v('y') - 543, v('m') - 1, v('d'), h - 7, mi), p = place(+v('pv'));
    if (t > Date.now() + (known ? 0 : 432e5)) return bad(known ? ['d', 'm', 'y', 'hh', 'mm'] : ['d', 'm', 'y'], 'วันเวลานี้ยังมาไม่ถึง ลองตรวจอีกครั้ง');
    bad([], ''); way = 0; birth = { ...p, t, known, label: `${v('d')} ${MONTH[v('m') - 1]} ${v('y')}${known ? ` เวลา ${two(h)}:${two(mi)} น.` : ''} ${p.name}` }; scrollTo({ top: 0 }); show(true); dispatchEvent(new Event('duang')); if (guest) parent.postMessage({ duang: { wd: [0, 1, 2, 3, 4, 5, 6, 3][birthDay(t)] } }, location.origin);   // short screens: back up to see the sky turn
  };
  const pick = i => { topic = i; spot = TOPIC[i][1]; chart(); words(); };
  TOPIC.forEach(([t], i) => { const b = node($('six'), 'button', t); b.type = 'button'; b.onclick = () => pick(i); });

  window.DUANG = () => birth && { asc: S.known ? Math.floor(S.asc) : null, pl: S.pl.map(Math.floor), day: S.known ? birthDay(birth.t) : null, label: birth.label, rasi: S.known ? RASI[sign(S.asc)] : '' };   // what the chat may take
  // opened inside the town's fortune tent (?game=1): the game draws the bar with the way back, and hears the birth weekday only
  if (guest) { document.documentElement.classList.add('guest'); addEventListener('keydown', e => { if (e.key === 'Escape') parent.postMessage({ duang: 'close' }, location.origin); }); }
  build(); show(); $('home').hidden = !location.pathname.startsWith('/rerkdee/');   // served inside the town's site: a way back
  new ResizeObserver(() => { build(); draw(turning ? shown : S); }).observe($('sky'));
  setInterval(() => { if (!birth && !document.hidden) show(); }, 60000);
})();
