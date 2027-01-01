'use strict';
// 📊 play.js hook for tools/ui_score.js: opens every window at every size in US_SIZES, measures it and gives 0–100 (see score() below)
const fs = require('fs'), path = require('path');
const OUT = process.env.US_OUT, SIZES = process.env.US_SIZES.split(','), ONLY = process.env.US_ONLY ? process.env.US_ONLY.split(',') : null, SHOT = process.env.US_SHOT === '1';
const KINDS = 'phone quests career bag profile homedeco mail player gems topup settings rewards rank paper news gang fishcomp pets market ledger keys garage folks folkgift album achv tpass tguide storylog stalls spon shabu proj projsign persona nightmkt n3 ms memlock mayor lotto lbook journal invite ideas homes hbox ghostw furnshop fishrecs ev7 eggbook dreams couple cal bus99 tour breed bug bank auras auc arcade casino slot hilo roul bj bar craft noti lkev lk lksky hospital icu office ranch gymdesk sdesk chair fortune pshop tshop cstore warehouse rider bakery restaurant kitchen haunt condo celev detcase library school toolshop dealer pier merit fishclub balloon farmbuy estate plantshop dg wed barber fashion jailwork police square seat obhelp bboard ledger screen help friends transit shadow utbook more wedask chat bstage xmasshow arcm claw fairgame fbpost shamanjoin wpray bed hstair yzone yfield myhome cbed hbed cem petshop sweets staff door capsule lifework plot nyphoto pcard neigh hens guests seaboat seabond seahome seacase seaphoto seafix week shelf fambaby ride gate ach gemx vip gacha revans fbprof gidea grev mentor camera'.split(' ');
const TABS = 'home contacts call taxi bills chat mkt food rider fish aq wx wall music support'.split(' ');   // the pages public/phone.js draws
const list = [{ kind: '@map' }, ...KINDS.map(kind => ({ kind })), ...TABS.map(tab => ({ kind: 'phone', tab })), ...['shop', 'job', 'svc', 'npc'].map(c => ({ kind: '@map', c }))];
// what the game's own buttons ask the server before they open a window (without it only the waiting picture shows)
const ASK = { auc: [{ t: 'auc' }], cal: [{ t: 'cal' }], homes: [{ t: 'homes' }], invite: [{ t: 'refcode' }], ledger: [{ t: 'ledger' }], lotto: [{ t: 'lotto', op: 'view' }], mayor: [{ t: 'mayor', op: 'view' }], stalls: [{ t: 'stall', op: 'list' }], tpass: [{ t: 'tpass', op: 'view' }], spon: [{ t: 'spon' }], eggbook: [{ t: 'eggbook' }], ms: [{ t: 'ms', a: 'view' }], paper: [{ t: 'xtra' }], folks: [{ t: 'folks' }], journal: [{ t: 'folks' }], couple: [{ t: 'wedinfo' }], shabu: [{ t: 'shabu', op: 'look' }], camera: [{ t: 'photo', op: 'look' }], nyphoto: [{ t: 'refcode' }], gang: [{ t: 'gang', op: 'list' }], fishrecs: [{ t: 'frecs' }], ideas: [{ t: 'idea', op: 'list', sort: 'new' }], nightmkt: [{ t: 'nm', op: 'view' }], n3: [{ t: 'n3', op: 'view' }], haunt: [], gidea: [{ t: 'idea', op: 'list', sort: 'gidea' }] }, SOC = ['ideas', 'gidea', 'grev', 'noti', 'fbprof'];
const key = o => o.kind + (o.tab ? ':' + o.tab : '') + (o.c ? ':' + o.c : '');
const MEASURE = isMap => {
  document.getElementById('hcBox')?.remove(); for (const a of document.getAnimations()) if (a.effect?.target?.closest?.('#panel,#mapView') && a.effect.getComputedTiming().iterations < 9) try { a.finish(); } catch { }   // the slide-in is over before measuring
  const W = innerWidth, H = innerHeight, root = document.querySelector(isMap ? '#mapView' : '#panel'), sh = root?.querySelector(isMap ? '.mapBox' : '.sheet'), body = isMap ? sh : document.querySelector('#panelBody');
  if (!root || root.classList.contains('hidden') || !sh || !body.textContent.trim()) return { open: 0 };
  const r = sh.getBoundingClientRect(), nm = e => (e.id ? '#' + e.id : e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : ''));
  const stuck = e => { for (; e && e !== sh; e = e.parentElement) if (/sticky|fixed/.test(getComputedStyle(e).position)) return true; return false; };   // a bar that stays while the list scrolls under it
  const vis = e => { if (!e.checkVisibility()) return null; const q = e.getBoundingClientRect(); if (q.width < 2 || q.height < 2) return null; const s = getComputedStyle(e); return s.visibility === 'hidden' || s.display === 'none' || +s.opacity < .05 ? null : q; };
  const o = { open: 1, off: [], side: 0, cover: [], tiny: 0, clip: 0, small: [], over: 0, bad: /โหลดหน้านี้ไม่สำเร็จ/.test(body.textContent) };
  if (r.left < -1) o.off.push('left'); if (r.right > W + 1) o.off.push('right'); if (r.top < -1) o.off.push('top'); if (r.bottom > H + 1) o.off.push('bottom');
  // how far you must scroll: the tallest vertical scroller in the window
  let screens = 1; for (const e of [sh, ...sh.querySelectorAll('*')]) if (e.scrollHeight > e.clientHeight + 8 && e.clientHeight > 60 && /auto|scroll/.test(getComputedStyle(e).overflowY)) screens = Math.max(screens, e.scrollHeight / e.clientHeight);
  o.screens = +screens.toFixed(2);
  o.nav = !!sh.querySelector('.tabs,.pFind,#mapQ,#mSearch,#bagSrch,[role=tablist],.storyTabs,.mCats,.phSearch,input[type=search]');
  const x = (root.classList.contains('phMode') && root.querySelector('.phX,.phBar')) || [...root.querySelectorAll('.x,.lbX')].find(e => e.getClientRects().length), xr = x && vis(x); o.x = false;
  if (xr) { const t = document.elementFromPoint(xr.left + xr.width / 2, xr.top + xr.height / 2); o.x = !!t && (t === x || x.contains(t)); if (!o.x) o.xBy = t ? nm(t) : 'off'; o.xs = Math.round(Math.min(xr.width, xr.height)); }
  // things of the HUD / pop-ups lying on top of the window
  const cov = new Set(); for (let i = 1; i < 12; i++) for (let j = 1; j < 16; j++) { const t = document.elementFromPoint(r.left + r.width * i / 12, r.top + r.height * j / 16); if (t && !root.contains(t) && t.id !== 'cv') cov.add(nm(t.closest('body > *') || t)); } o.cover = [...cov];
  const btn = [...sh.querySelectorAll('button,a[href],input,select,textarea,[data-m]')].map(e => [e, vis(e)]).filter(a => a[1]);
  o.n = btn.length; const sm = new Set();
  for (const [e, q] of btn) if (Math.min(q.width, q.height) < 34 && !/checkbox|radio|range|file/.test(e.type || '')) sm.add(nm(e) + ' ' + Math.round(q.width) + 'x' + Math.round(q.height)); o.small = [...sm].slice(0, 6);
  for (let i = 0; i < btn.length; i++) for (let j = i + 1; j < Math.min(btn.length, i + 12); j++) { const [a, q] = btn[i], [b, s] = btn[j]; if (a.contains(b) || b.contains(a)) continue; const ox = Math.min(q.right, s.right) - Math.max(q.left, s.left), oy = Math.min(q.bottom, s.bottom) - Math.max(q.top, s.top); if (ox > 5 && oy > 5 && stuck(a) === stuck(b)) { o.over++; o.overN = nm(a) + '×' + nm(b); } }
  for (const e of body.querySelectorAll('*')) {
    if (![...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())) continue; const q = vis(e); if (!q) continue; const s = getComputedStyle(e);
    if (parseFloat(s.fontSize) * (parseFloat(getComputedStyle(sh).zoom) || 1) < 10.5) { o.tiny++; o.tinyN = nm(e) + ' ' + s.fontSize; const k = nm(e); (o.tinyM = o.tinyM || {})[k] = (o.tinyM[k] || 0) + 1; }
    if (e.scrollWidth > e.clientWidth + 3 && s.overflowX === 'hidden' && s.textOverflow !== 'ellipsis' && !/\d/.test(s.webkitLineClamp || '')) { o.clip++; o.clipN = e.textContent.trim().slice(0, 20); }
    if (q.right > r.right + 3 || q.left < r.left - 3) { let sc = false; for (let a = e.parentElement; a && a !== sh.parentElement; a = a.parentElement) if (/auto|scroll|hidden|clip/.test(getComputedStyle(a).overflowX)) { sc = a !== sh; break; } if (!sc) { o.side++; o.sideN = nm(e); } }
  }
  o.area = +((r.width * r.height) / (W * H)).toFixed(2);
  return o;
};
// 0–100: fits the screen 30 · nothing on top, ✕ works 25 · little scrolling 25 · buttons big enough + not touching 12 · text readable 8
const score = o => {
  if (!o.open) return null; if (o.bad) return 0; const m = (v, hi) => Math.min(hi, v), sc = o.screens - 1;
  const scroll = m(sc <= .6 ? 0 : (sc - .6) * 5.5, 25) * (o.nav ? .65 : 1);
  return Math.round(100 - m(o.off.length * 15 + m(o.side, 3) * 5 + m(o.clip, 4) * 2, 30) - m((o.x ? 0 : 15) + o.cover.length * 6, 25) - scroll - m(o.small.length * 2 + m(o.over, 4) * 2 + (o.xs && o.xs < 36 ? 3 : 0), 12) - m(o.tiny * .7, 8));
};
module.exports = async p => {
  const rows = [];
  await p.evaluate(() => { const f = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = c => setTimeout(() => f(c), 160); });   // the town behind draws ~6 times a second: the scan is about the windows (4 browsers share one CPU)
  for (const s of SIZES) {
    const [w, h] = s.split('x').map(Number); await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(700);
    if (SHOT) fs.mkdirSync(path.join(OUT, s), { recursive: true });
    for (const o of list) {
      const k = key(o); if (ONLY && !ONLY.includes(k)) continue;
      await p.evaluate(o => { const L = window.__lt; try { for (const a of o.ask || []) L.send(a); if (o.kind === '@map') { L.closePanel(); L.openMap(); } else { document.querySelector('#mapView').classList.add('hidden'); L.closePanel(); if (o.kind === 'player') { const m = L.P.get(L.myId); L.P.set(90001, { ...m, id: 90001, x: m.x + 1, rx: m.rx + 1, name: 'น้องฟ้าใส', c: 'photographer', npc: 0 }); o = { ...o, pid: 90001 }; } const st = L.gmap().stations.find(s => s.type === o.kind || s.id === o.kind); L.openPanel({ ...o, st: st ? st.id : o.kind, ph: 1 }); } } catch (e) { window.__usErr = e.message; } }, { ...o, ask: ASK[o.kind], ...(SOC.includes(o.kind) ? { soc: 1 } : {}) });
      if (o.c) await p.click(`#mapCats [data-mc="${o.c}"]`, { timeout: 2000 }).catch(() => { });
      await p.waitForTimeout(+process.env.US_WAIT || (SHOT ? 300 : 170));   // US_WAIT=900: windows that first ask the server are filled too
      const v = await p.evaluate(MEASURE, o.kind === '@map').catch(e => ({ open: 0, err: e.message.slice(0, 80) }));
      if (SHOT && v.open) await p.screenshot({ path: path.join(OUT, s, k.replace(/[@:]/g, '_') + '.jpg'), type: 'jpeg', quality: 70, scale: 'css' });
      rows.push({ k, s, score: score(v), ...v });
    }
  }
  fs.writeFileSync(path.join(OUT, `rows_${process.env.US_N}.json`), JSON.stringify(rows));
};
