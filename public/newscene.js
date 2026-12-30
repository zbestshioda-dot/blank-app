'use strict';
// 🎬 a brand-new player's opening + the one-page "how to play" (user 22 Dec) (part of game.js: the server puts it back in place, see server/static.js)
//   introPlay()  before the name: hospital → พี่ฟ้า → the bus → the mirror → the character maker (that same mirror: style.css "🪞")
//   nsLife()     after it: the town hall → the bag → the old gate → how to play → the town square
//   nsHow(true)  ⚙️ → 🎬 สอนเล่น, or ask พี่ฟ้า: the same page, with the opening to watch again
// All of it lives in #tut, so "#tut visible" still means "the tutorial is open" for every pop-up that waits for it (z-index: under the loading screen).
// Its controls are <div role=button>: the HUD themes dress up every <button>. Pictures: assets/intro/ (tools/cut_intro.py).
const NS_V = 1;
// the same pictures 20 px small: a soft blur behind the scene, and what you see until the real one is there
const NS_TINY = [
  'UklGRqYAAABXRUJQVlA4IJoAAAAQBQCdASoUABQAPrVMnksnJCKhqA1Q4BaJYwCxH1XBpr+MaXtP5veY0RYbSNNqa+yWAP7XtW9BHXzWw/19av3ICAAhlIlkHBOZGm1mCnwW8jCNt/T9yM+LD2PZqVgBsW8XuuJiP6Nk5WIIfurs2jG77P41kFf4j19OrCFcZ5KVneKUgZWevPcWRNYbPKEWKHl/KFSTFWkK4AAA',
  'UklGRsQAAABXRUJQVlA4ILgAAACwBACdASoUABQAPrVUo00nJKMiKAgA4BaJYwAD5ejxlA9F+Y1ijyqHnDJTrkAAAPyzeEe4/zVFuka72wUo53kJaqrn1dn2a89AmN/Xak6Udb/75Ci194/VLwzar7Job5RiDvMlO7rsdOn/970tcgF+rSaRXhoUX4crePwtl7YGYwC4ARyjuX/9pqkGyfFx7Jn7twMbzGzZQeifmFUzv8swOknKSfBS0bVlr/9bP0lg1EZpwMNEAAAA',
  'UklGRrIAAABXRUJQVlA4IKYAAABQBQCdASoUABQAPrVUpE0nJKOiKAgA4BaJQBdl9AAU/HZq6+YiqJc6xE47HucJZoDDkwAA/kxs9/ItHgkyFQFxZ7DOtl9F+gf5PJbGllvcLuULFSNq6NsULPiyULdOLYcK8rW6V2y7MxiohXSfpekErJ71X01tgXV13+UyO2WliZEuvEwRLFmMVT568P/cNO751uthT+1jjGbzBFLhPXhuIECvLYAA',
  'UklGRrgAAABXRUJQVlA4IKwAAADwBACdASoUABQAPrVUo00nJKMiKAgA4BaJYwCsL9SA6Nrj4TmQV12wE3dKhCZIQAAA/eL58keFaiVC7rzJlaez+Rn2BexbBP8upBGH82BkI4nm05iop3Fzjdke7yCWl2ztvQEG+VbB0c5KzQOQ6E+K4B5rdJrPly/qrlTB6/z6zfdHdWOC+BHIIoLHUAiIL4kacyzKocoswWqWyciMVSWcWFSrEXlp3uyfAAAA',
  'UklGRrwAAABXRUJQVlA4ILAAAACQBQCdASoUABQAPrVQoUwnJKMiKAqo4BaJYgCdMzLkon/APD7nuqy3dlJxHyMDk50y8HzAAAD+9SBPYGWEz344NeuiDeB6F5Zy6Ibld3DHf0cj8lEc6iYsIBtjz5yI7xUN6uvPel2NNwu56UJmPWPlp5P24J2IVpihH67BoXOgygTiXRms+W9VSCduKyYv1BY4edEzggD2zebU8JCCUy9jVqvXrFmJ8E+ABHLZtafAAA==',
  'UklGRrwAAABXRUJQVlA4ILAAAADQBACdASoUABQAPrVUo00nJKMiKAgA4BaJQBYd5YASS9Invq0my3oZ2BMSIoDvQAD+uB1PwR9YR5qlLqBUPx0jZnOlLMfl9zAx4RkBRkMUR0rveCSraBIT/zmj7q/erDgg79PSOjfKHwslaGdVU9fjdKvWiesq3RRwv+7PSIxdPta1dOmMlXTTKsMru1BCeTJyt/UDmPflVpy6tJRpGmG0Nmpe7j2+Z3GgcSzsEAAAAA==',
  'UklGRpgAAABXRUJQVlA4IIwAAADQBACdASoUABQAPrVQn0ynJKKiKAqo4BaJZQC4MBDc8QtFtKcTIWDLf7piOhJqgAD+8tvdDl/zcsI8YN2mvWJO6hFOvB7ICWRCv3WzXRU1m+lXN6H0dGdWIOIcnY6yB/v1xHYkz6lJTZTHRR3JcMGjx58pu5thuJmJeMXMWIjwXze4iLWeyaIh9oPAAA=='];
const nsSrc = n => `assets/intro/s${n}.webp?v=${NS_V}`;
// p picture · x, y what has to stay in view, z how close (0–1 of the picture) · m พี่ฟ้า's faces in turn · big: she also stands in front on an upright phone
// fx the scene's own movement (nsFx) · by 0 = nobody speaks, it is told · t the words (*bold*) · go the last button
const NS_A = () => [
  { p: 1, x: .45, y: .62, by: 0, fx: 'wake', t: 'ติ๊ด... ติ๊ด... กลิ่นยาฉุนจมูก ลืมตาขึ้นมา ที่นี่คือ*โรงพยาบาล*' },
  { p: 2, x: .52, y: .5, m: 'sh', big: 1, t: 'อ๊ะ! ฟื้นแล้ว! ดีใจจังเลย~ พี่ชื่อ*ฟ้า* คอยดูแลคนมาใหม่ของเมืองนี้จ้า' },
  { p: 3, x: .43, y: .55, m: 's', fx: 'bus', t: 'รถเมล์ที่น้องนั่งมาเสียหลักข้างทางหน้าเมือง โชคดีมากที่ปลอดภัย หมอบอกแค่ฟกช้ำนิดหน่อย' },
  { p: 4, x: .5, y: .42, m: 'h', fx: 'fog', t: 'ว่าแต่... น้องชื่ออะไรเหรอจ๊ะ? ส่องกระจกดูหน้าตาตัวเองหน่อยไหม?', go: 'ส่องกระจก ▶' }];
const NS_B = () => [
  { p: 5, x: .5, y: .45, m: 'n', big: 1, fx: 'town', t: `*${me?.name || ''}* ชื่อเพราะจัง! ยินดีต้อนรับสู่ Lifetown ชีวิตนี้ปั้นได้ ใครหลงมาที่นี่ได้เริ่มชีวิตใหม่ทุกคน` },
  { p: 6, x: .47, y: .6, z: 1.18, m: 'n', fx: 'bag', t: `น้องกระแทกหัว เลยจำอะไรไม่ค่อยได้ ไม่ต้องห่วงนะ ในกระเป๋ามีเงิน *${money(me?.money || 0)}* กับขนมปัง พอตั้งตัวได้` },
  { p: 7, x: .5, y: .52, m: 'a', fx: 'gate', t: 'เขาลือกันว่าใครเจอ*ที่ลับ 5 แห่ง*ในเมือง จะรู้ความจริงว่าตัวเองมาที่นี่ได้ยังไง...' }];
const NS = { on: false, L: null, i: 0, typed: true, end: null, skip: null, tm: [], t0: 0, from: 0 };
const nsLater = (fn, ms) => NS.tm.push(setTimeout(fn, ms));
const nsQuiet = () => { NS.tm.forEach(clearTimeout); NS.tm = []; ttsAu?.pause(); };
const nsPre = n => { new Image().src = nsSrc(n); };
const nsBack = n => `<div class="nsBack" style="background-image:url(data:image/webp;base64,${NS_TINY[n - 1]})"></div>`;
const nsBtn = (id, cls, txt) => `<div id="${id}" class="${cls}" role="button" tabindex="0">${txt}</div>`;
// open #tut for a scene: keys belong to it until it closes
function nsOpen(cls, html, end, skip) { warmFilter(); nsQuiet(); const o = $('#tut'); o.className = cls; o.innerHTML = html; o.onclick = null; Object.assign(NS, { on: true, end, skip, t0: performance.now() }); return o; }
function nsClose(then) {   // the next thing is already there behind it: fade out, then it is gone
  nsQuiet(); NS.on = false; const o = $('#tut'); o.classList.add('bye'); then?.();
  setTimeout(() => { if (NS.on) return; o.className = 'hidden'; o.innerHTML = ''; }, 340);
}
function nsPlay(L, end) {
  NS.L = L; NS.from = performance.now();
  const o = nsOpen('ns', `${nsBack(L[0].p)}<div class="nsStage"></div><img class="nsWho" alt="" draggable="false"><div class="nsBox"><b class="nsName">พี่ฟ้า</b><p class="nsText"></p>${nsBtn('tutNext', 'nsGo', '')}</div><div class="nsBar">${L.map(() => '<i></i>').join('')}</div>${nsBtn('tutSkip', 'nsSkip', esc(tr('ข้าม')))}`, end, end);
  o.onclick = e => { if (e.target.closest('.nsSkip')) { FX.play('click'); return nsEnd(); } nsTap(); };
  nsShow(0);
}
const nsEnd = () => { const f = NS.end; NS.end = null; f?.(); };
function nsShow(i) {
  nsQuiet(); NS.i = i; NS.t0 = performance.now();
  const o = $('#tut'), s = NS.L[i], st = o.querySelector('.nsStage'), box = o.querySelector('.nsBox'), who = o.querySelector('.nsWho'), pic = document.createElement('div');
  // the picture: over the one before, with its own little movements inside it (placed in % of the picture)
  pic.className = 'nsPic fx-' + (s.fx || 'none'); pic.style.cssText = `--x:${s.x};--y:${s.y};--z:${s.z || 1}`;
  pic.innerHTML = `<div class="nsMv"><i class="nsTiny" style="background-image:url(data:image/webp;base64,${NS_TINY[s.p - 1]})"></i><img alt="" draggable="false">${nsFx(s.fx)}</div>`;
  const im = pic.querySelector('img'), go = () => { if (pic.classList.contains('on')) return; pic.classList.add('on'); nsStart(s, st); }; im.onload = go; im.src = nsSrc(s.p); if (im.complete && im.naturalWidth) go(); nsLater(go, 2500);
  const old = [...st.children]; st.append(pic); setTimeout(() => old.forEach(e => e.remove()), 700);
  if (NS.L[i + 1]) nsPre(NS.L[i + 1].p);
  o.querySelector('.nsBack').style.backgroundImage = `url(data:image/webp;base64,${NS_TINY[s.p - 1]})`;
  o.querySelectorAll('.nsBar i').forEach((e, k) => e.className = k <= i ? 'on' : '');
  // พี่ฟ้า
  who.className = 'nsWho' + (s.m ? s.big ? ' up' : '' : ' hidden'); const face = m => { who.src = tcSrc('fah', m); who.dataset.m = m; who.style.animation = 'none'; void who.offsetWidth; who.style.animation = ''; };
  if (s.m) { face(s.m[0]); if (s.m[1]) { new Image().src = tcSrc('fah', s.m[1]); nsLater(() => face(s.m[1]), 1300); } }
  // the words, one letter after the other (each letter has its place from the start: nothing jumps)
  const t = tr(s.t), p = box.querySelector('.nsText'), g = box.querySelector('.nsGo'), plain = t.replace(/\*/g, ''); let k = 0;
  box.classList.toggle('told', s.by === 0); p.className = 'nsText'; p.setAttribute('aria-label', plain);
  p.innerHTML = t.replace(/\u0E42\u0E0A\u0E04(?=\u0E14\u0E35)|\u0E15\u0E31\u0E49\u0E07(?=\u0E15\u0E31\u0E27)|\u0E04\u0E27\u0E32\u0E21(?=\u0E08\u0E23\u0E34\u0E07)/g, '$&\u2060').split('*').map((x, j) => (j % 2 ? '<span>' : '') + (x.match(/[^\u0E31\u0E33-\u0E3A\u0E47-\u0E4E][\u0E31\u0E33-\u0E3A\u0E47-\u0E4E]*/gu) || []).map(c => `<i${j % 2 ? ' class="b"' : ''} style="--d:${k++}">${esc(c)}</i>`).join('') + (j % 2 ? '</span>' : '')).join('');   // (a bold name or place, chok-dee, tang-tua and kwam-jing stay in one piece)
  g.textContent = tr(s.go || 'ต่อ ▼'); g.classList.toggle('last', !!s.go); g.classList.remove('on'); NS.typed = false; nsLater(nsTyped, k * 26 + 350);
  if (s.by !== 0 && TTS_ON) ttsSay(plain.replace(me?.name || '\n', '').trim(), ttsVoice({ id: 'guide' }), true);   // 🔊 her own voice (the name is left out: one saved clip for everybody)
}
function nsTyped() { NS.typed = true; $('#tut .nsText')?.classList.add('all'); $('#tut .nsGo')?.classList.add('on'); }
function nsTap() {
  if (!NS.on || performance.now() - NS.t0 < 260) return;
  if (!NS.typed) return nsTyped();
  FX.play('click'); NS.i < NS.L.length - 1 ? nsShow(NS.i + 1) : nsEnd();
}
addEventListener('keydown', e => {   // the keyboard is the scene's while it is open (nobody walks around behind it)
  if (!NS.on || $('#tut').classList.contains('hidden') || e.ctrlKey || e.metaKey || e.altKey || /^F\d/.test(e.key)) return;
  e.stopPropagation(); if (e.key === 'Tab') return; e.preventDefault(); if (e.repeat) return;
  const b = document.activeElement, own = $('#tut').contains(b) && b.getAttribute('role') === 'button' ? b : null;
  if (e.key === 'Escape') { FX.play('click'); (NS.skip || nsEnd)(); }
  else if (['Enter', ' ', 'ArrowRight', 'e', 'E'].includes(e.key)) own ? own.click() : $('#tutNext')?.click();
}, true);
// ---- each scene's own movement: small things placed on the picture, moved by CSS (style.css "🎬")
const nsN = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
function nsFx(k) {
  if (k === 'wake') return '<i class="mon"></i><b class="bip">ติ๊ด</b>';
  if (k === 'bus') return nsN(7, i => `<i class="puf" style="--i:${i}"></i>`);
  if (k === 'fog') return '<canvas class="fogMe" width="170" height="252"></canvas><i class="fog"></i>';
  if (k === 'bag') return [[41.5, 75], [45, 75.7], [47.8, 76.8], [42.3, 79.4], [46.8, 81.1], [52.9, 79.8], [36, 66]].map(([x, y], i) => `<i class="gl" style="left:${x}%;top:${y}%;--i:${i}"></i>`).join('') + `<b class="pl">+${money(me?.money || 0)}</b>`;
  if (k === 'gate') return '<i class="lan" style="left:26.5%;top:71%"></i><i class="lan" style="left:73.5%;top:71%;--i:1"></i>' + nsN(12, i => `<i class="fly" style="left:${22 + (i * 37) % 58}%;top:${34 + (i * 23) % 44}%;--i:${i}"></i>`);
  return '';
}
// you: as you are in the town, or as the character maker has you now
const nsMe = () => { const q = me && P.get(myId); return q ? { id: -1, g: q.g || 'm', lk: q.lk || {}, of: q.of || '' } : { g: gender, lk: { hair: 'brown', shirt: SHIRT_IDS[avatar], pants: 'gray', face: 'f' + faceSel, skin: skinSel, ...(hsSel ? { hs: hsSel } : {}) } }; };
function nsStart(s, st) {   // the picture is there: things that belong to the screen, not to the picture, and the sounds
  const add = html => st.insertAdjacentHTML('beforeend', html);
  if (s.fx === 'wake') { add('<i class="lid t"></i><i class="lid d"></i>'); [350, 1550, 2750, 3950].forEach(ms => nsLater(() => FX.play('beep'), ms)); }
  if (s.fx === 'bus') { add('<i class="flash"></i>'); FX.play('bang'); }
  if (s.fx === 'town') { add(`<img class="lg" src="assets/login/logo.webp?v=9" alt="Lifetown">` + nsN(12, i => `<i class="pet" style="left:${(i * 41) % 100}%;--i:${i}"></i>`)); if (G) nsLater(() => FX.play('chime'), 900); }
  if (s.fx === 'bag') nsLater(() => FX.play('coin', true), 500);
  if (s.fx === 'fog') [0, 200, 600, 1500].forEach(ms => nsLater(() => { const g = st.querySelector('.fogMe')?.getContext('2d'); if (g && chImg) { g.clearRect(0, 0, 170, 252); drawCharTo(g, nsMe(), 85, 264, 2.5, 'front', 0); } }, ms));   // you, behind the steam: the maker's mirror shows the same, sharp
  if (s.fx === 'gate') nsLater(() => FX.play('pray'), 400);
}
// ---- in and out
let introSeen = false;
$('#guestBtn')?.addEventListener('pointerdown', () => nsPre(1), { once: true });
const folkOff = () => { const f = $('#lgFolk'); if (f) f.style.display = 'none'; };   // the townsfolk strip along the bottom (phone held sideways) lay on top of "เริ่มชีวิตใหม่!": nobody could press it
function introDone() { nsClose(); folkOff(); $('#createBox').classList.remove('hidden'); $('#login').scrollTop = 0; paintSw(); if (!TOUCH_UI) setTimeout(() => $('#inCname').focus(), 50); }
function introPlay() {
  if (introSeen) { folkOff(); $('#createBox').classList.remove('hidden'); paintSw(); return; } introSeen = true;
  nsPlay(NS_A(), introDone);
}
const nsLife = () => nsPlay(NS_B(), () => nsHow());
// ---- how to play: one page, four little windows into the town that play by themselves
const NH = { im: {}, raf: 0 };
const nhIm = (k, src) => NH.im[k] ||= Object.assign(new Image(), { src });
const NH_C = full => [
  ['เดิน', TOUCH_UI ? 'แตะจอแล้วลากนิ้ว หรือแตะพื้นที่อยากไป' : 'กด WASD หรือคลิกพื้นที่อยากไป'],
  [TOUCH_UI ? 'ปุ่มใหญ่ ทำทุกอย่าง' : 'ปุ่ม E ทำทุกอย่าง', TOUCH_UI ? 'เดินเข้าใกล้แล้วกด: คุย เข้าร้าน ตกปลา' : 'เดินเข้าใกล้แล้วกด E: คุย เข้าร้าน ตกปลา'],
  ['หาเงินก้อนแรก', 'ตกปลา เอาไปขาย แล้วค่อยเลือกอาชีพ'],
  full ? ['หลงทาง', 'แตะแผนที่ เลือกร้าน ลูกศรพาไปเอง'] : ['ไม่รู้จะไปไหน', 'แตะป้ายบนจอ เดินไปให้เอง']];
const NH_X = () => [['ไปทำงาน กลับบ้าน', 'แตะที่ตัวเราเอง หรือปุ่มบนแผนที่'], ['เลือกรถที่จะขี่', 'เปิดกระเป๋า แตะแท็บรถ'], ['วิ่ง', TOUCH_UI ? 'กดปุ่มใหญ่ค้างไว้' : 'กด Shift ค้างไว้']];   // three that hide well (knowhow.js tells them once in the game too)
function nsHow(full) {
  NS.L = null;
  const o = nsOpen('ns how', `${nsBack(5)}<div class="nhBox"><b class="nsName">วิธีเล่น</b><div class="nhTop">${dlgFace('pic:fah', null, 58)}<p>${esc(tr(full ? '4 อย่างหลัก กับทางลัดอีก 3 อย่าง' : 'จำแค่ 4 อย่าง ก็เล่นได้แล้วจ้า'))}</p></div>
    <div class="nhGrid">${NH_C(full).map(([h, t], i) => `<div class="nhC"><canvas data-k="${i}"></canvas><b>${esc(tr(h))}</b><span>${tr(t).split(' ').map(w => `<i>${esc(w)}</i>`).join(' ')}</span></div>`).join('')}${full ? `<div class="nhX">${NH_X().map(([h, t], i) => `<div class="nhC"><canvas data-k="${i + 4}"></canvas><p><b>${esc(tr(h))}</b><span>${esc(tr(t))}</span></p></div>`).join('')}</div>` : ''}</div>
    <div class="nhBtn">${full ? nsBtn('nhAgain', 'nhB', esc(tr('ดูฉากเปิดเรื่อง'))) : ''}${nsBtn('tutNext', 'nhB go', esc(tr('เข้าใจแล้ว')))}</div></div>`, () => full ? nsClose(() => nsWorld(full)) : nsWays(), null);
  o.querySelector('#tutNext').onclick = () => { FX.play('click'); nsEnd(); };
  const again = o.querySelector('#nhAgain'); if (again) again.onclick = () => { FX.play('click'); nsPlay([...NS_A().map(s => ({ ...s, go: '' })), ...NS_B()], () => nsHow(true)); };
  nhPlay(o, full);
}
// 🌱 the last page: what is there to do in this town? Six lives, tap one and you are on your way (rules: WAYS in server/onboard.js). later = opened again from พี่ฟ้า
const NW = [['fish', 'คนริมน้ำ', 'ตกปลาแปลกๆ เอาไปขาย'], ['veg', 'ชาวสวน', 'ปลูกผักหน้าบ้าน เก็บไปขาย'], ['job', 'คนทำงาน', 'ตำรวจ เชฟ หมอ และอีกเพียบ'],
  ['home', 'นักแต่งบ้าน', 'มีบ้านฟรี จัดเองทุกมุม'], ['pet', 'คนรักสัตว์', 'รับไข่ฟรี ลุ้นว่าเป็นตัวอะไร'], ['folk', 'เพื่อนบ้าน', 'รู้จักผู้คน กับความลับรถสาย 99']];
function nsWays(later) {
  NS.L = null; const shut = () => nsClose(() => { if (!later) nsWorld(); });
  const o = nsOpen('ns how ways', `${nsBack(5)}<div class="nhBox"><b class="nsName">ชีวิตนี้ปั้นได้</b><div class="nhTop">${dlgFace('pic:fah', null, 58)}<p>${esc(tr('อยากลองใช้ชีวิตแบบไหนก่อนดี?'))}</p></div>
    <div class="nhGrid">${NW.map(([k, h, t], i) => `<div class="nhC nwC" role="button" tabindex="0" data-w="${k}"><canvas data-k="${i}"></canvas><b>${esc(tr(h))}</b><span>${tr(t).split(' ').map(w => `<i>${esc(w)}</i>`).join(' ')}</span></div>`).join('')}</div>
    <p class="nwTip">${esc(tr('แตะเลือก 1 อย่าง ที่เหลือลองทีหลังได้'))}</p>${later ? `<div class="nhBtn">${nsBtn('tutNext', 'nhB', esc(tr('ไว้ก่อน')))}</div>` : ''}</div>`, shut, null);
  if (later) o.querySelector('#tutNext').onclick = () => { FX.play('click'); nsEnd(); };
  for (const c of o.querySelectorAll('.nwC')) c.onclick = () => {
    if (o.querySelector('.nwC.on') || performance.now() - NS.t0 < 350) return; const k = c.dataset.w; c.classList.add('on'); FX.play('chime');   // (a finger still coming down from the page before picks nothing)
    const mine = me?.ob && !me.ob.done && me.ob.v === 2 && !me.ob.s && (!me.ob.w || me.ob.w === 'fish'); NS.end = null;
    setTimeout(() => { shut(); if (mine) send({ t: 'way', k }); else setTimeout(() => wayGo(k), 400); }, 260);
  };
  nhPlay(o, 0, nwDraw);
}
// one card, 156 × 104: you in that life
function nwDraw(k, g, t, q) {
  const im = nhIm('tour', `assets/tour.webp?v=${TB_V}`), T = (i, x, y, s) => { if (im.naturalWidth) { const c = im.naturalWidth / 6; g.drawImage(im, i % 6 * c, Math.floor(i / 6) * c, c, c, x - s / 2, y - s, s, s); } }, B = NH.im['h' + [3, 2, 1, 2, 2, 1][k]];
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.fillStyle = '#b9a58a'; g.fillRect(0, 0, 156, 104); if (B?.naturalWidth) g.drawImage(B, 0, 0, 156, 104);
  const man = (x, y, who = q, view = 'front', left = false, walk = 0, h = 58) => { if (!chImg || !who) return; g.fillStyle = 'rgba(30,18,8,.28)'; g.beginPath(); g.ellipse(x, y - 1, 11, 3.6, 0, 0, 7); g.fill(); drawCharTo(g, who, x, y, h / CH_REF, view, walk ? Math.floor(t / 130) % 4 : 0, left); };
  const hop = (p, a) => Math.abs(Math.sin(t / 420 + p)) * a, at = c => STAFF.find(n => n.career === c && !n.keeper);
  if (k === 0) { man(38, 92, q, 'side'); T(0, 108, 84 - hop(0, 12), 66); }
  else if (k === 1) { T(5, 84, 92, 38); T(5, 116, 92, 38); T(5, 146, 92, 38); man(38, 92, q, 'side'); }
  else if (k === 2) { man(30, 92 - hop(0, 3), at('police')); man(78, 95 - hop(1, 3), at('chef')); man(126, 92 - hop(2, 3), at('doctor')); }
  else if (k === 3) { T(4, 104, 96, 88); man(34, 96); }
  else if (k === 4) { T(7, 106, 94 - hop(0, 5), 70); man(38, 92, q, 'side'); }
  else { man(118, 92, STAFF.find(n => n.guide), 'side', true); man(80, 88, at('beggar')); man(34, 92, q, 'side'); }
}
function nsWorld(full) {   // the town at last: where the thumb goes, and พี่ฟ้า beside you
  endTut(full); if (full) return;
  if (TOUCH_UI) nbStickHint();
  if (INV?.k === 'pot') setTimeout(() => toast('ในกระเป๋ามีแครอท 1 หัว ใส่ลงหม้อข้างๆ นี้ได้เลย', '🥕'), 1500);   // came with a friend's shabu link (inviteview.js)
  const n = STAFF.find(x => x.guide); if (n) { n.greetT = performance.now(); n.bubble = GUIDE_NEW; n.bt = n.greetT + 8000; }
}
function nhPlay(o, full, draw = nhDraw) {
  cancelAnimationFrame(NH.raf); const cs = [...o.querySelectorAll('canvas[data-k]')], K = Math.min(3, Math.max(1, devicePixelRatio || 1)), q = nsMe(); let at = 0, fit = 0;
  for (let i = 1; i < 5; i++) nhIm('h' + i, `assets/intro/h${i}.webp?v=${NS_V}`);
  for (const [k, s] of Object.entries({ tap: 'nlt/act/tap', talk: 'nlt/act/talk', map: 'nlt/act/map', walk: 'nlt/act/walk', btn: 'ui/hk_big', tile: 'ui/hk_tile', job: 'hud/work', home: 'hud/home', bag: 'hud/bag', run: 'hud/run', coin: 'hud/coin', fish: 'fish/tilapia' })) nhIm(k, `assets/${s}.webp?v=2`);
  const loop = t => {
    if (!o.isConnected || !o.classList.contains('how')) return; NH.raf = requestAnimationFrame(loop); if (t - at < 30) return; at = t;
    if (t > fit) { fit = t + 700; for (const c of cs) { const w = Math.round(c.clientWidth * K); if (w && c.width !== w) { c.width = w; c.height = Math.round(w * 2 / 3); } } }   // (sharp at its real size, also after the phone is turned)
    for (const c of cs) { const g = c.getContext('2d'); g.setTransform(c.width / 156, 0, 0, c.width / 156, 0, 0); draw(+c.dataset.k, g, t, q, full); }
  };
  NH.raf = requestAnimationFrame(loop);
}
// one little window, 156 × 104: the town (a photo of the real one), you in it, and the finger that shows what to touch
function nhDraw(k, g, t, q, full) {
  const I = NH.im, pic = (n, x, y, w, h = w) => { const im = I[n]; if (im?.naturalWidth) g.drawImage(im, x - w / 2, y - h / 2, w, h); }, sm = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.fillStyle = '#b9a58a'; g.fillRect(0, 0, 156, 104); pic('h' + (k < 4 ? k + 1 : k === 5 ? 4 : 1), 78, 52, 156, 104);
  const man = (x, y, view, left, walk, who = q) => { if (!chImg) return; g.fillStyle = 'rgba(30,18,8,.28)'; g.beginPath(); g.ellipse(x, y - 1, 11, 3.6, 0, 0, 7); g.fill(); drawCharTo(g, who, x, y, 56 / CH_REF, view, walk ? Math.floor(t / 130) % 4 : 0, left); };
  const cap = (x, y, s, ch, on) => { g.fillStyle = '#3a2614'; g.beginPath(); g.roundRect?.(x - s / 2, y - s / 2, s, s + 2.5, 3.5); g.fill(); g.fillStyle = on ? '#f0b948' : '#fff4dc'; g.beginPath(); g.roundRect?.(x - s / 2 + 1.4, y - s / 2 + (on ? 2.6 : 1.2), s - 2.8, s - 2.8, 2.6); g.fill(); g.fillStyle = '#3a2614'; g.font = `700 ${s * .56}px Kodchasan,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, x, y + (on ? 1.6 : .3)); };
  const pill = (x, y, txt, s = 11, bg = '#fff4dc', fg = '#3a2614') => { g.font = `700 ${s}px Kodchasan,'Noto Sans Thai',sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = g.measureText(txt).width + 12; g.fillStyle = '#3a2614'; g.beginPath(); g.roundRect?.(x - w / 2 - 1.5, y - s * .8 - 1.5, w + 3, s * 1.6 + 3, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.roundRect?.(x - w / 2, y - s * .8, w, s * 1.6, 6); g.fill(); g.fillStyle = fg; g.fillText(txt, x, y + .5); };
  const press = (x, y, p) => pic('tap', x + 7, y + 12 - p * 3, 34 - p * 3);
  if (k === 0) {   // the stick (or the keys) and you, together
    const p = t % 4400 / 1000, r = p < 1.7, l = p >= 2.2 && p < 3.9, x = 76 + 58 * (p < 2.2 ? sm(p / 1.7) : 1 - sm((p - 2.2) / 1.7)), d = r ? 1 : l ? -1 : 0;
    man(x, 62, d ? 'side' : 'front', l, d);
    if (TOUCH_UI) { g.fillStyle = 'rgba(60,36,16,.4)'; g.strokeStyle = 'rgba(246,230,194,.75)'; g.lineWidth = 2; g.beginPath(); g.arc(31, 74, 23, 0, 7); g.fill(); g.stroke(); const kx = 31 + d * 9, gr = g.createRadialGradient(kx - 3, 70, 1, kx, 74, 12); gr.addColorStop(0, '#8a6238'); gr.addColorStop(1, '#3f2814'); g.fillStyle = gr; g.strokeStyle = '#e6c07a'; g.beginPath(); g.arc(kx, 74, 11, 0, 7); g.fill(); g.stroke(); pic('tap', kx + 8, 86, 32); }
    else { cap(32, 66, 17, 'W', 0); cap(13, 85, 17, 'A', l); cap(32, 85, 17, 'S', 0); cap(51, 85, 17, 'D', r); }
  } else if (k === 1) {   // up to ลุงจุก, press, he pays
    const p = t % 3800 / 1000, w = p < 1, x = 26 + 30 * sm(p), dn = p > 1.45 && p < 1.75 ? 1 : 0;
    const j = STAFF.find(n => n.id === 'staff_beggar'); if (j) man(88, 77 - (p > 1.75 && p < 2.05 ? 3 : 0), p > .7 ? 'side' : 'front', true, false, j);
    man(x, 78, 'side', false, w);
    if (p > 1.75) pill(72, 14, '+100 LC', 11 * Math.min(1, .6 + (p - 1.75) * 3), '#ffe9a8');
    if (TOUCH_UI) { const s = 42 - dn * 5; g.globalAlpha = p > .9 ? 1 : .6; pic('btn', 128, 76, s); pic('talk', 128, 75, s * .62); g.globalAlpha = 1; if (p > 1.1 && p < 2.3) press(130, 80, dn); } else cap(128, 76, 26, 'E', dn);
  } else if (k === 2) {   // fish → money → a job
    const p = Math.floor(t % 3900 / 1300); g.fillStyle = 'rgba(28,18,10,.18)'; g.fillRect(0, 0, 156, 104);
    [28, 78, 128].forEach((x, i) => { const on = p === i, s = on ? 45 : 38; if (i) { g.fillStyle = '#fff4dc'; g.strokeStyle = '#3a2614'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 29, 46); g.lineTo(x - 22, 52); g.lineTo(x - 29, 58); g.closePath(); g.stroke(); g.fill(); } pic('tile', x, 52, s); const f = NH.im.fish; if (!i && f?.naturalWidth) { const r = Math.min(s * .74 / f.naturalWidth, s * .6 / f.naturalHeight); g.drawImage(f, x - f.naturalWidth * r / 2, 52 - f.naturalHeight * r / 2, f.naturalWidth * r, f.naturalHeight * r); } else if (i === 1) pic('coin', x, 52, s * .64); else if (i) pic('job', x, 52, s * .7); });
  } else if (k === 4) {   // touch yourself: the two trips
    const p = t % 3600 / 1000, dn = p > .7 && p < 1 ? 1 : 0, up = p > 1.1; man(78, 90, 'front', false, false);
    if (up) for (const [n, x] of [['job', 40], ['home', 116]]) { const s = 40 * Math.min(1, .5 + (p - 1.1) * 4), hot = p > 2 && n === 'job'; g.fillStyle = '#3a2614'; g.beginPath(); g.roundRect?.(x - s / 2 - 2, 36 - s / 2 - 2, s + 4, s + 4, 9); g.fill(); g.fillStyle = hot ? '#ffd45c' : '#fff4dc'; g.beginPath(); g.roundRect?.(x - s / 2, 36 - s / 2, s, s, 7); g.fill(); pic(n, x, 36, s * .74); }
    if (p < 1.4) press(82, 66, dn); else if (p > 1.7 && p < 2.6) press(44, 42, p < 2);
  } else if (k === 5) {   // the bag → the car tab → off you go
    const p = t % 4000 / 1000, go = p > 1.7, x = 78 + (go ? sm((p - 2.1) / 1.5) * 110 : 0); if (!go) { man(50, 86, 'front', false, false); pic('bag', 116, 58, 46 - (p > .8 && p < 1.1 ? 4 : 0)); press(120, 64, p > .8 && p < 1.1); }
    else { const q = svSpr('w_vespa_s'); if (q) { const c = svCut(q, 1), w = 66, h = w * c.height / c.width; g.drawImage(c, x - w / 2, 90 - h, w, h); } else pic('bag', x, 58, 44); }
  } else if (k === 6) {   // hold the big button: you run
    const x = (t / 9) % 200 - 22; g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; for (const [dy, l] of [[-34, 15], [-22, 21], [-10, 13]]) { g.beginPath(); g.moveTo(x - 17, 74 + dy); g.lineTo(x - 17 - l, 74 + dy); g.stroke(); } man(x, 76, 'side', false, true);
    if (TOUCH_UI) { pic('btn', 126, 76, 38); pic('run', 126, 75, 24); press(128, 80, 1); } else cap(120, 84, 26, 'Shift'.slice(0, 1), 1);
  } else {   // touch the line on top (or the map): the arrow leads
    const p = t % 4200 / 1000, dn = p > .8 && p < 1.1 ? 1 : 0, go = p > 1.3, x = 48 + 66 * sm((p - 1.5) / 2);
    man(x, 80, go && p < 3.6 && p > 1.5 ? 'side' : 'front', false, p > 1.5 && p < 3.5);
    if (full) pic('map', 128, 24, 34 - dn * 3); else pill(78, 18, tr('ไปท่าตกปลา'), 10, dn ? '#ffe9a8' : '#fff4dc');
    if (go && p < 3.7) { const b = Math.sin(t / 130) * 2; g.fillStyle = '#ffd23f'; g.strokeStyle = '#3a2614'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 22 + b, 45); g.lineTo(x + 36 + b, 53); g.lineTo(x + 22 + b, 61); g.lineTo(x + 26 + b, 53); g.closePath(); g.stroke(); g.fill(); }
    if (p < 1.3) press(full ? 126 : 92, full ? 28 : 24, dn);
  }
}
