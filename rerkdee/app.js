(() => {
  const { sky, star, mod } = ASTRO, $ = id => document.getElementById(id), R = Math.PI / 180, NS = 'http://www.w3.org/2000/svg';
  const el = (p, t, a = {}, s) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (s != null) e.textContent = s; p.appendChild(e); return e; };
  const still = matchMedia('(prefers-reduced-motion: reduce)'), sign = l => Math.floor(l / 30) % 12, deg = l => Math.floor(l % 30);
  const place = i => ({ name: PROV[i][0], lat: +PROV[i][1], lon: +PROV[i][2] });
  let birth = null, S, shown, topic = 0, raf = 0;   // birth = null: the sky right now over Bangkok

  // ---- the dome: east on the left, signs rise there and turn over the top
  const dome = $('dome'), stars = CONST.map(c => ({ p: c.s.map(([h, d, r]) => [...star(h, d), r || 1.2]), l: c.l.split(' ').map(x => [...x].map(n => parseInt(n, 16))) }));
  let G, N;
  function build() {
    const w = Math.max(320, $('sky').clientWidth), h = Math.max(300, $('sky').clientHeight), small = w < 680;
    const r = small ? Math.min(w - 44, h - 166) : Math.min(w / 2 - 28, h - 74);
    G = { w, h, small, r, cx: small ? 22 + r : w / 2, cy: h, ring: small ? 28 : 40, ec: r * (small ? 0.77 : 0.8) };
    dome.setAttribute('viewBox', `0 0 ${w} ${h}`); dome.textContent = ''; N = {};
    const { cx, cy, ring } = G;
    N.wedge = el(dome, 'path', { fill: '#d3a548', 'fill-opacity': .17 });
    for (const [q, o] of [[r, .9], [r - ring, .5], [G.ec, .28]]) el(dome, 'circle', { cx, cy, r: q, fill: 'none', stroke: '#d3a548', 'stroke-opacity': o });
    let ticks = '', cuts = '';
    for (let a = 0; a < 360; a++) { const q = r - ring - (a % 10 ? 4 : 9), c = Math.cos(a * R), s = Math.sin(a * R); if (a % 30) ticks += `M${(r - ring) * c} ${(r - ring) * s}L${q * c} ${q * s}`; else cuts += `M${r * c} ${r * s}L${r * .56 * c} ${r * .56 * s}`; }
    N.turn = el(dome, 'g');
    el(N.turn, 'path', { d: ticks, stroke: '#d3a548', 'stroke-opacity': .45 }); el(N.turn, 'path', { d: cuts, stroke: '#d3a548', 'stroke-opacity': .22 });
    // the stars keep their places among themselves: drawn once, turned as one
    const k = G.ec * R, at = ([l, b]) => { const q = G.ec + b * k * (b > 0 ? .5 : .75), a = -l * R; return [q * Math.cos(a), q * Math.sin(a)]; };
    for (const c of stars) {
      const p = c.p.map(at);
      el(N.turn, 'path', { d: c.l.map(([a, b]) => `M${p[a]}L${p[b]}`).join(''), stroke: '#ecc877', 'stroke-opacity': .42, fill: 'none' });
      p.forEach(([x, y], i) => el(N.turn, 'circle', { cx: x, cy: y, r: c.p[i][2] * (small ? .85 : 1.15), fill: '#fbe9bf' }));
    }
    N.names = RASI.map(t => el(dome, 'text', { class: 'sg', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': small ? 15 : 20 }, t));
    N.lg = el(dome, 'g', { class: 'lg' });
    el(N.lg, 'circle', { cx: cx - G.ec, cy, r: small ? 21 : 28, fill: '#ecc877' });
    el(N.lg, 'text', { x: cx - G.ec, y: cy - (small ? 8 : 11), 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': small ? 13 : 16 }, 'ล');
    N.pl = DAO.map((t, i) => {
      const g = el(dome, 'g'), q = small ? 10 : 13;
      el(g, 'circle', { r: q, fill: i < 2 ? '#ecc877' : '#d3a548', stroke: '#0b0a0d', 'stroke-width': 3 });
      el(g, 'text', { class: 'n', 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': small ? 13 : 16 }, DNUM[i]);
      el(g, 'text', { x: q + 5, 'dominant-baseline': 'central', 'font-size': small ? 12 : 14, stroke: '#0b0a0d', 'stroke-width': 3, 'stroke-opacity': .6, 'paint-order': 'stroke' }, t);
      return g;
    });
  }
  const pt = (q, a) => [G.cx + q * Math.cos(a * R), G.cy - q * Math.sin(a * R)];
  function draw(v) {
    const ph = l => 180 + l - v.asc, up = sign(v.asc), known = v.known;
    N.turn.setAttribute('transform', `translate(${G.cx} ${G.cy}) rotate(${-(180 - v.asc)})`);
    N.names.forEach((t, i) => { const a = ph(i * 30 + 15), [x, y] = pt(G.r - G.ring / 2, a); t.setAttribute('transform', `translate(${x} ${y}) rotate(${90 - a})`); t.classList.toggle('on', known && i === up); });
    const a0 = ph(up * 30), a1 = ph(up * 30 + 30), q = G.r * .56, [x0, y0] = pt(G.r, a0), [x1, y1] = pt(G.r, a1), [x2, y2] = pt(q, a1), [x3, y3] = pt(q, a0);
    N.wedge.setAttribute('d', known ? `M${x0} ${y0}A${G.r} ${G.r} 0 0 0 ${x1} ${y1}L${x2} ${y2}A${q} ${q} 0 0 1 ${x3} ${y3}Z` : ''); N.lg.style.display = known ? '' : 'none';
    // planets that stand close together step inwards, one behind the other
    const put = v.known ? [pt(G.ec, 180)] : [], gap = G.small ? 27 : 36;
    v.pl.map((l, i) => [l, i]).sort((a, b) => a[0] - b[0]).forEach(([l, i]) => {
      let k = 0, p; do p = pt(G.ec - k++ * gap, ph(l)); while (k < 5 && put.some(o => Math.abs(o[1] - p[1]) < gap * .8 && Math.abs(o[0] - p[0]) < gap * 2.3));
      put.push(p); N.pl[i].setAttribute('transform', `translate(${p[0]} ${p[1]})`);
      const t = N.pl[i].lastChild, left = p[0] > G.w - 70; t.setAttribute('text-anchor', left ? 'end' : 'start'); t.setAttribute('x', (left ? -1 : 1) * (G.small ? 15 : 18)); t.style.display = p[1] > G.cy - 9 ? 'none' : '';
    });
    shown = v;
  }
  const near = (a, b) => ((b - a + 540) % 360) - 180;
  function turnTo(v) {
    cancelAnimationFrame(raf); if (!shown || still.matches) return draw(v);
    const f = shown, t0 = performance.now(), d = mod(v.asc - f.asc) - 360, D = d > -120 ? d - 360 : d, pl = f.pl.map((l, i) => near(l, v.pl[i]));   // back through the night, at least a third of a turn
    const step = t => { const k = Math.min(1, Math.max(0, t - t0) / 2200), e = 1 - (1 - k) ** 4; if (k === 1) return draw(v); draw({ asc: mod(f.asc + D * e), pl: f.pl.map((l, i) => mod(l + pl[i] * e)), known: v.known }); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
  }

  // ---- the chart: เมษ on top, signs go anticlockwise, the way Thai charts are drawn
  const wheel = $('wheel');
  function chart() {
    wheel.textContent = '';
    const c = 300, p = (q, a) => [c + q * Math.cos(a * R), c - q * Math.sin(a * R)], up = sign(S.asc), hot = S.known ? (up + TOPIC[topic][1]) % 12 : -1;
    for (let i = 0; i < 12; i++) {
      const a = 90 + i * 30, g = el(wheel, 'g', i === hot ? { class: 'on' } : {}), A = p(296, a - 15), B = p(296, a + 15), C = p(112, a + 15), D = p(112, a - 15);
      el(g, 'path', { class: 'sec', d: `M${A}A296 296 0 0 0 ${B}L${C}A112 112 0 0 1 ${D}Z`, stroke: '#8d6e30' });
      const [x, y] = p(272, a), flip = i > 3 && i < 9; el(g, 'text', { class: 'sn', transform: `translate(${x} ${y}) rotate(${90 - a + (flip ? 180 : 0)})` }, RASI[i]);
      if (S.known) { const [hx, hy] = p(134, a); el(g, 'text', { class: 'hn', x: hx, y: hy }, PHOP[(i - up + 12) % 12][0]); }
      const has = S.pl.map((l, n) => [l, n]).filter(([l]) => sign(l) === i).sort((m, n) => m[0] - n[0]).map(([, n]) => DNUM[n]); if (S.known && i === up) has.unshift('ล');
      has.forEach((t, n) => { const row = Math.floor(n / 3), len = Math.min(3, has.length - row * 3), [px, py] = p(228 - row * 34 - (has.length < 4 ? 20 : 0), a + (n % 3 - (len - 1) / 2) * (9.5 + row * 1.6)); el(g, 'text', { class: 'pn', x: px, y: py }, t); });
    }
    el(wheel, 'circle', { cx: c, cy: c, r: 247, fill: 'none', stroke: '#8d6e30' });
    el(wheel, 'text', { class: 'mid2', x: c, y: c - 34 }, S.known ? 'ลัคนา' : 'ไม่มีเวลาเกิด'); el(wheel, 'text', { class: 'mid', x: c, y: c + 8 }, S.known ? RASI[up] : 'ดูดาว');
    if (S.known) el(wheel, 'text', { class: 'mid2', x: c, y: c + 48 }, `${deg(S.asc)}°`);
    wheel.setAttribute('aria-label', S.known ? `ผังดวง ลัคนาราศี${RASI[up]}` : 'ผังตำแหน่งดาว ไม่มีลัคนา');
  }
  const and = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(' ')} และ${a[a.length - 1]}`;
  function words() {
    const up = sign(S.asc), house = l => (sign(l) - up + 12) % 12;
    $('ch').textContent = birth ? 'ผังดวงของคุณ' : 'ผังดวงของนาทีนี้';
    $('wcap').textContent = birth ? birth.label : 'ท้องฟ้ากรุงเทพฯ ตอนนี้ ผูกดวงแล้วผังนี้จะเป็นของคุณ';
    const L = LORD[up];
    $('cl').textContent = S.known ? `ลัคนาอยู่ราศี${RASI[up]} มี${DAO[L]}เป็นดาวเจ้าเรือน ซึ่งให้เรื่อง${DAOK[L]} ตอนนั้นดาวดวงนี้อยู่ภพ${PHOP[house(S.pl[L])][0]} เรื่อง${PHOP[house(S.pl[L])][1]}จึงเป็นแกนของดวงนี้` : 'ถ้าไม่มีเวลาเกิด จะเห็นแค่ว่าดาวแต่ละดวงอยู่ราศีไหน ตำแหน่งจันทร์อาจคลาดได้ราว 7 องศา เพราะคิดจากตอนเที่ยงวัน';
    [...$('topics').children].forEach((b, i) => { b.setAttribute('aria-pressed', S.known && i === topic); b.disabled = !S.known; });
    const box = $('ans'); box.textContent = ''; const add = (t, s) => { const e = document.createElement(t); e.textContent = s; box.appendChild(e); };
    if (S.known) {
      const [name, h] = TOPIC[topic], r = (up + h) % 12, own = LORD[r], oh = house(S.pl[own]), inn = S.pl.map((l, n) => n).filter(n => sign(S.pl[n]) === r);
      add('strong', `ภพ${PHOP[h][0]} ราศี${RASI[r]}`);
      add('p', oh === h ? `${name}ดูจากช่องนี้ เจ้าเรือนคือ${DAO[own]} และยืนอยู่ในบ้านตัวเอง เรื่องนี้จึงพึ่งกำลังของตัวเองได้มาก` : `${name}ดูจากช่องนี้ เจ้าเรือนคือ${DAO[own]} ซึ่งไปอยู่ภพ${PHOP[oh][0]} จึงต้องอ่านคู่กับเรื่อง${PHOP[oh][1]}`);
      add('p', inn.length ? `ในช่องนี้มี${and(inn.map(n => DAO[n]))} เข้ามาเติมเรื่อง${and(inn.map(n => DAOK[n]))}` : 'ในช่องนี้ไม่มีดาว จึงอ่านจากเจ้าเรือนเป็นหลัก');
    } else add('p', 'ต้องรู้เวลาเกิดก่อน จึงจะรู้ว่าแต่ละเรื่องดูจากช่องไหน');
    if (birth && S.known) { const a = document.createElement('button'); a.type = 'button'; a.className = 'more'; a.textContent = `ถาม AI เรื่อง${TOPIC[topic][0]}`; a.onclick = () => dispatchEvent(new CustomEvent('thaam', { detail: TOPIC[topic][0] })); box.appendChild(a); }
    $('tbl').innerHTML = `<thead><tr><th scope="col">ดาว</th><th scope="col">ราศี</th><th scope="col">องศา</th>${S.known ? '<th scope="col">ภพ</th>' : ''}</tr></thead><tbody>${S.pl.map((l, i) => `<tr><th scope="row">${DNUM[i]} ${DAO[i]}</th><td>${RASI[sign(l)]}</td><td>${deg(l)}°</td>${S.known ? `<td>${PHOP[house(l)][0]}</td>` : ''}</tr>`).join('')}</tbody>`;
    const b = s => `<b>${s}</b>`;
    $('now').innerHTML = !birth ? `ตอนนี้ที่กรุงเทพฯ ${b(`ราศี${RASI[up]}`)} กำลังขึ้นขอบฟ้า` : S.known ? `ตอนคุณเกิด ${b(`ราศี${RASI[up]}`)} กำลังขึ้นขอบฟ้า ลัคนาของคุณอยู่ที่ ${deg(S.asc)}° <a href="#chart">อ่านผังดวง</a>` : `ไม่มีเวลาเกิด จึงยังบอกลัคนาไม่ได้ <a href="#chart">ดูตำแหน่งดาวของคุณ</a>`;
  }
  function show(turn) {
    const p = birth || { t: Date.now(), ...place(0), known: true };
    S = { ...sky(p.t, p.lat, p.lon), known: p.known }; turn ? turnTo(S) : draw(S); chart(); words();
  }

  // ---- the form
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
    bad([], ''); birth = { ...p, t, known, label: `${v('d')} ${MONTH[v('m') - 1]} ${v('y')}${known ? ` เวลา ${two(h)}:${two(mi)} น.` : ''} ${p.name}` }; scrollTo({ top: 0 }); show(true); dispatchEvent(new Event('duang'));   // short screens: back up to see the sky turn
  };
  TOPIC.forEach(([t], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = () => { topic = i; chart(); words(); }; $('topics').appendChild(b); });

  window.DUANG = () => birth && { asc: S.known ? Math.floor(S.asc) : null, pl: S.pl.map(Math.floor), label: birth.label, rasi: S.known ? RASI[sign(S.asc)] : '' };   // what the chat may take
  build(); show();
  new ResizeObserver(() => { build(); draw(S); }).observe($('sky'));
  setInterval(() => { if (!birth && !document.hidden) show(); }, 60000);
})();
