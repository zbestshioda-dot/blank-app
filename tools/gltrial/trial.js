// The same list of pictures is made for every frame (build); only who paints it differs: old() = canvas 2D as the game does it, gpu() = WebGL.
{
const $ = s => document.querySelector(s), c2 = $('#c2'), cg = $('#cg'), ctx = c2.getContext('2d');
const VEIL = [24, 30, 66, .3];   // the evening
let SC, pages = [], mode = 0, count = 80, W = 0, H = 0, TS = 0, folk = [], test = null, glr = null, t0 = performance.now();

// ---- the scene
const ROUTE = [[28, 33], [56, 33], [56, 61], [56, 33], [28, 33]], SPEED = 7.5;   // tiles a second
const LEGS = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1])), LEN = LEGS.reduce((a, b) => a + b);
function camAt(ms) {
  let d = ms / 1000 * SPEED % LEN;
  for (let i = 0; i < LEGS.length; i++) { if (d <= LEGS[i]) { const a = ROUTE[i], b = ROUTE[i + 1], k = d / LEGS[i]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[0] < a[0] ? 'l' : b[0] > a[0] ? 'r' : b[1] > a[1] ? 'd' : 'u']; } d -= LEGS[i]; }
  return [...ROUTE[0], 'r'];
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function crowd() {   // most of them round the fountain, the rest along the way
  seed = 7; folk = [];
  for (let i = 0; i < count; i++) {
    const sq = i % 3 < 2, x = sq ? 45 + rnd() * 17 : 24 + rnd() * 36, y = sq ? 27 + rnd() * 14 : rnd() < .5 ? 30 + rnd() * 6 : 42 + rnd() * 24;
    folk.push({ x, y, r: 1.5 + rnd() * 4, v: .8 + rnd() * .8, side: rnd() < .6, ph: rnd() * 20, k: i % SC.people.length });
  }
}
const WALK = { d: [0, 1, 0, 2], u: [3, 4, 3, 4], s: [5, 6, 5, 7] };
function person(k, x, y, dir, step, L) {
  const fr = SC.people[k][WALK[dir === 'l' || dir === 'r' ? 's' : dir][step & 3]], h = 1.95, w = h * fr[3] / fr[4];
  L.push({ r: fr, x: x - w / 2, y: y - h * .96, w, h, a: 1, f: dir === 'r', b: y, p: k * 8 + WALK[dir === 'l' || dir === 'r' ? 's' : dir][step & 3] });
}
function build(ms) {
  const [cx, cy, face] = camAt(ms), vw = W / TS, vh = H / TS, x0 = cx - vw / 2, y0 = cy - vh * .5, x1 = x0 + vw, y1 = y0 + vh, L = [], s = ms / 1000;
  const on = (x, y, w, h) => x < x1 && y < y1 && x + w > x0 && y + h > y0;
  const G = SC.ground.filter(g => on(g[0], g[1], 8, 8)), low = [], mid = [], top = [], glow = [];
  for (const i of SC.items) if (on(i[5], i[6], i[7], i[8])) (i[9] < 0 ? low : i[9] === 0 ? mid : i[9] === 1 ? top : glow).push({ r: i, x: i[5], y: i[6], w: i[7], h: i[8], a: i[10], b: i[6] + i[8] });
  for (const p of folk) {
    const q = (s * p.v + p.ph) % (p.r * 4), o = q < p.r * 2 ? q - p.r : p.r * 3 - q, back = q >= p.r * 2, x = p.x + (p.side ? o : 0), y = p.y + (p.side ? 0 : o);
    if (on(x - 1, y - 2, 2, 2.2)) person(p.k, x, y, p.side ? back ? 'l' : 'r' : back ? 'u' : 'd', Math.floor(s * 6 + p.ph), mid);
  }
  person(1, cx, cy, face, Math.floor(s * 9), mid); mid.sort((a, b) => a.b - b.b);
  return { x0, y0, G, L: [...low, ...mid, ...top], glow, s };
}
const SNOW = Array.from({ length: 80 }, () => [Math.random(), Math.random(), .6 + Math.random()]);
const flake = (f, s) => [((f[0] + Math.sin(s * .5 + f[2] * 9) * .02) % 1) * W, (f[1] + s * .05 * f[2]) % 1 * H, f[2] * 2.2];

// ---- the way the game does it: a canvas for every figure and every piece of ground, made when it first comes into view
const figs = new Map(), soil = new Map();
function fig(e) {
  let c = figs.get(e.p); if (c) return c; const [pg, sx, sy, w, h] = e.r;
  const t = document.createElement('canvas'); t.width = w; t.height = h; const g = t.getContext('2d', { willReadFrequently: true });
  g.drawImage(pages[pg], sx, sy, w, h, 0, 0, w, h); const d = g.getImageData(0, 0, w, h); g.putImageData(d, 0, 0);
  c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(t, 0, 0); figs.set(e.p, c); return c;
}
function piece(g) {
  const k = g[0] + ',' + g[1]; let c = soil.get(k); if (c) { soil.delete(k); soil.set(k, c); return c; }
  c = document.createElement('canvas'); c.width = c.height = Math.ceil(8 * TS); c.getContext('2d').drawImage(pages[SC.pages + g[2]], g[3], g[4], 512, 512, 0, 0, c.width, c.height);
  soil.set(k, c); if (soil.size > 28) { const o = soil.keys().next().value; soil.get(o).width = 0; soil.delete(o); } return c;
}
function old(f) {
  const X = Math.round(-f.x0 * TS), Y = Math.round(-f.y0 * TS);
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'medium';
  ctx.fillStyle = '#07090c'; ctx.fillRect(0, 0, W, H);
  for (const g of f.G) ctx.drawImage(piece(g), g[0] * TS + X, g[1] * TS + Y, 8 * TS, 8 * TS);
  for (const e of f.L) {
    const x = e.x * TS + X, y = e.y * TS + Y, w = e.w * TS, h = e.h * TS; ctx.globalAlpha = e.a;
    if (e.p !== undefined) { ctx.save(); ctx.translate(x + w / 2, y); if (e.f) ctx.scale(-1, 1); ctx.drawImage(fig(e), -w / 2, 0, w, h); ctx.restore(); }
    else { const r = e.r; ctx.drawImage(pages[r[0]], r[1], r[2], r[3], r[4], x, y, w, h); }
  }
  ctx.globalAlpha = 1; ctx.fillStyle = `rgba(${VEIL})`; ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter'; for (const e of f.glow) { const r = e.r; ctx.globalAlpha = e.a; ctx.drawImage(pages[r[0]], r[1], r[2], r[3], r[4], e.x * TS + X, e.y * TS + Y, e.w * TS, e.h * TS); }
  ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.fillStyle = '#fff';
  for (const n of SNOW) { const [x, y, r] = flake(n, f.s); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
}

// ---- the graphics chip: all pictures are on it from the start, a frame is one list of squares
function gpuStart() {
  const gl = cg.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const n = pages.length, sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p,q;attribute vec3 k;uniform vec2 v;varying vec2 u;varying vec3 m;void main(){u=q;m=k;gl_Position=vec4(p.x*v.x-1.,1.-p.y*v.y,0.,1.);}'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision mediump float;varying highp vec2 u;varying vec3 m;uniform sampler2D s[${n}];void main(){vec4 c;
${Array.from({ length: n }, (_, i) => `${i ? 'else ' : ''}if(m.x<${i}.5)c=texture2D(s[${i}],u);`).join('\n')}
else if(m.x<${n}.5)c=vec4(${VEIL.slice(0, 3).map(v => (v / 255).toFixed(3))},1.);else{float d=length(u);c=vec4(1.)*(1.-smoothstep(.75,1.,d));}
gl_FragColor=vec4(c.rgb*m.y,c.a*m.y*m.z);}`));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr)); gl.useProgram(pr);
  pages.forEach((b, i) => {
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  });
  gl.uniform1iv(gl.getUniformLocation(pr, 's'), pages.map((_, i) => i)); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const MAX = 4000, V = new Float32Array(MAX * 28), I = new Uint16Array(MAX * 6); for (let i = 0; i < MAX; i++) I.set([0, 1, 2, 2, 1, 3].map(v => v + i * 4), i * 6);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, I, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, V.byteLength, gl.DYNAMIC_DRAW);
  [['p', 2, 0], ['q', 2, 8], ['k', 3, 16]].forEach(([a, s, o]) => { const l = gl.getAttribLocation(pr, a); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 28, o); });
  const uv = gl.getUniformLocation(pr, 'v'); let j = 0, m = 0;
  const quad = (t, u0, v0, u1, v1, x, y, w, h, a, solid) => { if (m >= MAX) return; m++; for (let i = 0; i < 4; i++) { V[j++] = x + (i & 1 ? w : 0); V[j++] = y + (i & 2 ? h : 0); V[j++] = i & 1 ? u1 : u0; V[j++] = i & 2 ? v1 : v0; V[j++] = t; V[j++] = a; V[j++] = solid; } };
  const pic = (r, x, y, w, h, a, solid, flip) => { const b = pages[r[0]], l = r[1] / b.width, q = (r[1] + r[3]) / b.width; quad(r[0], flip ? q : l, r[2] / b.height, flip ? l : q, (r[2] + r[4]) / b.height, x, y, w, h, a, solid); };
  return f => {
    const X = Math.round(-f.x0 * TS), Y = Math.round(-f.y0 * TS); j = m = 0; gl.viewport(0, 0, W, H); gl.uniform2f(uv, 2 / W, 2 / H);
    for (const g of f.G) pic([SC.pages + g[2], g[3] + .5, g[4] + .5, 511, 511], g[0] * TS + X, g[1] * TS + Y, 8 * TS, 8 * TS, 1, 1);
    for (const e of f.L) pic(e.r, e.x * TS + X, e.y * TS + Y, e.w * TS, e.h * TS, e.a, 1, e.f);
    quad(n, 0, 0, 0, 0, 0, 0, W, H, VEIL[3], 1);
    for (const e of f.glow) pic(e.r, e.x * TS + X, e.y * TS + Y, e.w * TS, e.h * TS, e.a, 0);
    for (const q of SNOW) { const [x, y, r] = flake(q, f.s); quad(n + 1, -1, -1, 1, 1, x - r, y - r, r * 2, r * 2, 1, 1); }
    gl.clearColor(.03, .035, .05, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.bufferSubData(gl.ARRAY_BUFFER, 0, V.subarray(0, j)); gl.drawElements(gl.TRIANGLES, m * 6, gl.UNSIGNED_SHORT, 0);
  };
}

// ---- running and measuring
const NAME = ['แบบเดิม', 'การ์ดจอวาด'];
function size() { const d = Math.min(2, devicePixelRatio || 1), b = $('main').getBoundingClientRect(); W = Math.round(b.width * d); H = Math.round(b.height * d); for (const c of [c2, cg]) { c.width = W; c.height = H; } TS = Math.max(40, Math.min(54, b.width / 9.6)) * d; soil.clear(); }
function setMode(m) { mode = m; c2.classList.toggle('on', !m); cg.classList.toggle('on', !!m); $('#now').classList.toggle('gl', !!m); document.querySelectorAll('#modes button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === m)); gaps = []; }
let gaps = [], last = 0, next = 0, shown = 0;
const sum = a => a.reduce((x, y) => x + y, 0);
function stats(a) { const miss = sum(a.map(g => Math.max(0, Math.round(g * .06) - 1))), q = [...a].sort((x, y) => x - y); return { fps: 1000 * a.length / (sum(a) || 1), late: miss, worst: q[q.length - 1] || 0, sec: sum(a) / 1000 }; }
function frame(t) {
  requestAnimationFrame(frame); if (t + .5 < next) return; next = (t - next >= 1000 / 60 ? t : next) + 1000 / 60;   // 60 a second at most, as the game
  const g = t - last; last = t; const s0 = performance.now(), f = build(t - t0); (mode && glr ? glr : old)(f); const js = performance.now() - s0;
  if (g < 2000 && !document.hidden) { gaps.push(g); if (gaps.length > 90 && !test) gaps.shift(); if (test) { test.g[mode].push(g); test.js[mode].push(js); } }
  if (t - shown > 300) { shown = t; const r = stats(gaps.slice(-60)); $('#nowT').textContent = `${NAME[mode]} ${Math.round(r.fps)} ภาพ/วิ` + (test ? ` · อีก ${Math.max(0, Math.ceil((test.end - t) / 1000))} วิ` : ''); }
  if (test && t >= test.cut) { test.i++; if (test.i >= 4) return done(); test.cut = t + 8000; setMode(test.i % 2); t0 = last = performance.now(); next = 0; }
}
function begin() {
  figs.clear(); soil.clear(); const t = performance.now(); test = { i: 0, cut: t + 8000, end: t + 32000, g: [[], []], js: [[], []] }; setMode(0); t0 = t;
  document.querySelectorAll('button').forEach(b => { b.disabled = true; }); $('#go').textContent = 'กำลังวัด ดูภาพด้านบน'; $('#res').className = '';
  document.body.classList.add('run'); size();   // the whole screen, as in the game
}
function done() {
  const T = test, test0 = W + 'x' + H, [a, b] = T.g.map(stats), ja = sum(T.js[0]) / T.js[0].length, jb = sum(T.js[1]) / T.js[1].length; test = null;
  document.querySelectorAll('button').forEach(x => { x.disabled = false; }); $('#go').textContent = 'วัดอีกรอบ';
  const gain = a.late - b.late, head = a.late < 15 && b.late < 15 ? 'ลื่นทั้งสองแบบ' : gain > Math.max(6, a.late * .3) ? 'การ์ดจอวาดลื่นกว่า' : gain < -Math.max(6, b.late * .3) ? 'แบบเดิมลื่นกว่า' : 'ไม่ต่างกันชัด';
  const rows = (h, va, vb, fmt) => { const m = Math.max(va, vb, .001); return `<h2>${h}</h2>` + [[NAME[0], va, ''], [NAME[1], vb, 'n']].map(([n, v, c]) => `<div class="b ${c}"><span>${n}</span><u><s style="width:${(v / m * 100).toFixed(1)}%"></s></u><b>${fmt(v)}</b></div>`).join(''); };
  $('#res').innerHTML = `<h1>${head}</h1>` + rows('ภาพต่อวินาที (มากดีกว่า)', a.fps, b.fps, v => v.toFixed(0)) + rows('ภาพที่หายไป (น้อยดีกว่า)', a.late, b.late, v => v + ' ภาพ') + rows('ค้างนานสุด (น้อยดีกว่า)', a.worst, b.worst, v => (v / 1000).toFixed(2) + ' วิ') + `<small>${count} คน · จอ ${test0} · เตรียมภาพ ${ja.toFixed(1)} / ${jb.toFixed(1)} ms · แคปหน้านี้ส่งมาได้เลย</small>`;
  $('#res').className = 'on'; $('#intro').style.display = 'none'; document.body.classList.remove('run'); size(); $('section').scrollTop = 0;
}
addEventListener('resize', () => SC && size());
async function load() {
  SC = await (await fetch('scene.json')).json(); const names = [...Array(SC.pages)].map((_, i) => `page${i}.webp`).concat([...Array(SC.grounds)].map((_, i) => `ground${i}.webp`)); let n = 0;
  pages = await Promise.all(names.map(async u => { const r = await createImageBitmap(await (await fetch(u)).blob()); $('#nowT').textContent = `กำลังโหลดภาพ ${Math.round(++n / names.length * 100)}%`; return r; }));
  size(); crowd(); try { glr = gpuStart(); } catch (e) { console.error(e); }
  if (glr) { glr(build(0)); $('#go').disabled = false; } else { $('#modes').lastElementChild.disabled = true; $('#intro p').textContent = 'เครื่องนี้เปิดให้การ์ดจอวาดไม่ได้ เลยเทียบให้ดูไม่ได้'; }
  $('#go').onclick = begin; $('#modes').onclick = e => { const b = e.target.closest('button'); if (b) setMode(+b.dataset.v); };
  $('#ppl').onclick = e => { const b = e.target.closest('button'); if (!b) return; count = +b.dataset.v; crowd(); document.querySelectorAll('#ppl button').forEach(x => x.setAttribute('aria-pressed', x === b)); };
  t0 = performance.now(); requestAnimationFrame(frame);
}
load().catch(e => { console.error(e); $('#nowT').textContent = 'โหลดภาพไม่สำเร็จ เปิดหน้านี้ใหม่อีกครั้ง'; });
}
