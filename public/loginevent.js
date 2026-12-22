'use strict';
// 🎁 7-day login event (part of game.js, split out 12 Dec: the server puts it back in place, see server/static.js)
// ------------------------------------------------------------------ 🎁 the 7-day login event: a gift tile under the phone and its panel
let EV7 = null;
const ev7Ready = () => !!EV7 && EV7.n > EV7.got && (Date.now() + clockOff) <= EV7.end;
function ev7Ui() {
  const b = $('#ev7Btn'); if (!b || !EV7) return;
  b.classList.toggle('hidden', !(EV7.on && EV7.got < 7 || ev7Ready()));
  b.classList.toggle('has', ev7Ready());
  $('#ev7N').textContent = ev7Ready() ? 'รับเลย!' : `${EV7.n}/7`;
  b.onclick = () => { openPanel({ kind: 'ev7' }); send({ t: 'ev7' }); };
  if (ev7Ready()) { const k = 'lt_ev7t_' + new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10); let seen = false; try { seen = !!localStorage.getItem(k); localStorage.setItem(k, '1'); } catch { }
    if (!seen && !nbQuiet()) setTimeout(() => toast('🎁 กิจกรรมล็อกอิน 7 วัน: มีรางวัลรอรับ! กด ☰ เมนู แล้วเลือก 🎁 7 วัน', '🎁', true), 6000); }
}
setInterval(() => { if (G && EV7?.on) send({ t: 'ev7' }); }, 10 * 60e3);   // still online after midnight: the new day counts too
function ev7Html() {
  const e = EV7; if (!e) { send({ t: 'ev7' }); return '<h2>🎁 กิจกรรม</h2><div class="sub">กำลังโหลด…</div>'; }
  const end = new Date(e.end + 7 * 3600e3), ends = `${end.getUTCDate()} ${['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][end.getUTCMonth()]}`;
  const leftD = Math.max(0, Math.ceil((e.end - (Date.now() + clockOff)) / 86400e3));
  const cell = (r, i) => {
    const s = i < e.got ? 'got' : i < e.n ? 'ready' : 'lock';
    const what = r.money ? ['💰', `${r.money.toLocaleString()} LC`] : r.gems ? ['💎', `${r.gems} เพชร`] : r.egg ? ['🥚', 'ไข่สัตว์เลี้ยง'] : ['🎽', 'ชุดกันหนาว'];
    if (r.outfit) return `<div class="ev7Cell big ${s}"><small>วันที่ 7 · รางวัลใหญ่</small><canvas data-of="${r.outfit}" data-og="m" width="72" height="96"></canvas><canvas data-of="${r.outfit}" data-og="f" width="72" height="96"></canvas><br><b>ชุดไหมพรมกันหนาว</b></div>`;
    return `<div class="ev7Cell ${s}"><small>วันที่ ${i + 1}</small><i>${what[0]}</i>${what[1]}</div>`;
  };
  const can = ev7Ready(), done = e.got >= 7, over = (Date.now() + clockOff) > e.end;
  return `<h2>🎁 ${esc(e.title)}</h2>
    <div class="ev7Ban"><div class="ev7Txt"><small>❄️ กิจกรรมฤดูหนาว · ถึง ${ends}</small><b>ล็อกอิน 7 วัน</b><span>รับชุดไหมพรมกันหนาวฟรี!</span></div><canvas data-of="winter" data-og="m" width="72" height="96"></canvas><canvas data-of="winter" data-og="f" width="72" height="96"></canvas></div>
    <div class="sub">เข้าเกมวันไหนก็ได้ ไม่ต้องติดกัน ครบ 7 วันรับชุดเลย · ล็อกอินแล้ว <b>${e.n}/7</b> วัน${e.today ? ' (วันนี้นับแล้ว ✔)' : ''} · ${over ? '⌛ หมดเวลาแล้ว' : `เหลือเวลาอีก ${leftD} วัน`}</div>
    <div class="ev7Grid">${e.days.map(cell).join('')}</div>
    ${done ? '<div class="sub">🎉 รับรางวัลครบแล้ว ใส่/ถอดชุดได้ที่ ⚙️ ตั้งค่า</div>' : B(can ? '🎁 รับรางวัล' : over ? 'หมดเวลากิจกรรม' : 'พรุ่งนี้เข้ามารับรางวัลถัดไปนะ', { t: 'ev7', op: 'claim' }, can ? 'primary big' : 'big', !can)}`;
}
const B = (label, m, cls = '', dis = false) => `<button class="${cls}" data-m="${esc(JSON.stringify(m))}" ${dis ? 'disabled' : ''}>${label}</button>`;
// ⭐ favourite pets / outfits: starred ones sit first in their list (kept on this phone)
const FAV = (() => { const o = {}; for (const k of ['pet', 'of']) { try { o[k] = new Set(JSON.parse(localStorage.getItem('lt_fav_' + k) || '[]')); } catch { o[k] = new Set(); } } return o; })();
const favBtn = (k, id) => B(FAV[k].has(id) ? '★' : '☆', { fn: 'favT', k, id }, FAV[k].has(id) ? 'favB on' : 'favB');
const favSort = (k, ids) => [...ids].sort((a, b) => FAV[k].has(b) - FAV[k].has(a));
const FN = {
  favT(m) { const S = FAV[m.k]; if (!S) return; S.has(m.id) ? S.delete(m.id) : S.add(m.id); try { localStorage.setItem('lt_fav_' + m.k, JSON.stringify([...S])); } catch { } refreshPanel(true); },
  aucBid(m) { const v = +($('#aucAmt')?.value || 0); send({ t: 'act', st: m.st, a: 'bid', amt: v }); },
  openPets() { openPanel({ kind: 'pets' }); },
  tgSkip() { popup('ปิดคู่มือเมือง? (จะไม่ได้รางวัลบทที่เหลือ)', [['ปิดเลย', 'warn', () => { send({ t: 'tg', op: 'skip' }); closePanel(); }], ['เล่นต่อ', 'good', () => { }]], 10000); },
  tsel(m) { panel.tsel = m.id; FX.play('click'); refreshPanel(true); },
  titles: () => { panel.titles = !panel.titles; panel.frames = false; refreshPanel(true); const b = document.querySelector('#panelBody'); if (b) b.scrollTop = 0; },
  frames: () => { panel.frames = !panel.frames; panel.titles = false; refreshPanel(true); const b = document.querySelector('#panelBody'); if (b) b.scrollTop = 0; },
  showEd: () => { panel.showEd = !panel.showEd; panel.titles = panel.frames = false; refreshPanel(true); const b = document.querySelector('#panelBody'); if (b) b.scrollTop = 0; },
  showAch(m) { const cur = me.show?.ach || [], has = cur.includes(m.id); if (!has && cur.length >= 3) return toast('เลือกโชว์ได้สูงสุด 3 อัน กดเอาอันเดิมออกก่อน', '🏅'); send({ t: 'show', ach: has ? cur.filter(x => x !== m.id) : [...cur, m.id] }); },
  boxPut(m) {   // 📦 put an item into the home box (1 or all)
    const it = G.items[m.item], q = me.inv[m.item] || 0; if (!it || !q) return;
    if (q === 1) return send({ t: 'box', a: 'put', item: m.item, n: 1 });
    popup(`📦 ใส่ <b>${esc(it.name)}</b> ลงกล่อง? (มี ${q} ชิ้น)`, [['ใส่ 1 ชิ้น', '', () => send({ t: 'box', a: 'put', item: m.item, n: 1 })], [`ใส่ทั้งหมด ${q}`, 'good', () => send({ t: 'box', a: 'put', item: m.item, n: q })], ['ยกเลิก', '', () => { }]]);
  },
  toss(m) {   // 🗑️ throw an item away (asks first: 1 piece or all of them)
    const it = G.items[m.item], q = me.inv?.[m.item] || 0; if (!it || !q || LOCKS.has(m.item)) return;
    const dialog = popup(`🗑️ ทิ้ง <b>${esc(it.name)}</b>? (มี ${q} ชิ้น) · ทิ้งแล้วเอาคืนไม่ได้`, [['ทิ้ง 1 ชิ้น', 'warn', () => send({ t: 'toss', item: m.item, n: 1 })], ...(q > 1 ? [[`ทิ้งทั้งหมด ${q}`, 'warn', () => send({ t: 'toss', item: m.item, n: q })]] : []), ['ไม่ทิ้ง', '', () => { }]]);
    dialog.dataset.tossItem = m.item;
  },
  photo: () => pickPhoto(),
  spicPick() {   // 🖼️ a picture for the showcase backdrop: cut to its shape (cover) and shrunk to a small JPEG
    let inp = document.getElementById('spicIn');
    if (!inp) { inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.id = 'spicIn'; inp.style.display = 'none'; document.body.appendChild(inp); }
    inp.value = ''; inp.onchange = () => {
      const f = inp.files?.[0]; if (!f) return; const url = URL.createObjectURL(f), im = new Image();
      im.onerror = () => toast('เปิดรูปนี้ไม่ได้', '🖼️', false);
      im.onload = () => { URL.revokeObjectURL(url); spicCrop(im); };
      im.src = url; };
    inp.click();
  },
  lkFloat: m => { send({ t: 'act', st: m.st, a: 'float', kind: m.kind, wish: ($('#lkWish')?.value || '').trim() }); closePanel(); },
  lkGo: () => { closePanel(); setGuide('lk_float'); },
  place: m => startPlace(m.k),
  decoPick: () => startPick(),
  tryWings: () => { TRYWG = performance.now() + 12000; closePanel(); toast('👀 ลองใส่ 12 วินาที (เห็นคนเดียว) · เดินดูได้เลย', '🕊️'); },
  tryAura: m => { TRYAU = { id: m.id, t: performance.now() + 10000 }; closePanel(); toast('👀 ลองใส่ 10 วินาที (เห็นคนเดียว) · เดินดูได้เลย', '✨'); },
  photoDel: () => send({ t: 'pic', data: '' }),
  chatTab: m => { chatTab = m.tab; panel.sig = 'x' + m.tab; refreshPanel(true); if (!TOUCH_UI) setTimeout(() => $('#chatIn')?.focus(), 30); },
  mailSend: () => { const to = $('#mailTo').value.trim(), text = $('#mailText').value.trim(); if (!to || !text) return toast('ใส่ชื่อผู้รับและข้อความ', '✉️', false); send({ t: 'mail', to, text }); },   // the text stays until the server confirms (mailsent)
  mailReply: m => { panel.to = m.to; refreshPanel(true); $('#mailText')?.focus(); },
  mtab(m) { Object.assign(panel, m.set); refreshPanel(true); },
  fbd(m) { panel.bd = m.d; try { localStorage.lt_bd = m.d; } catch {} refreshPanel(true); },
  lock(m) {
    const id = m.item;
    if (LOCKS.has(id)) LOCKS.delete(id);
    else {
      LOCKS.add(id);
      // Cancel pending confirmations even if the item is unlocked again later.
      for (const d of document.querySelectorAll('.req[data-toss-item]')) {
        if (d.dataset.tossItem === id) d.remove();
      }
    }
    try { localStorage.setItem('lt_lock', JSON.stringify([...LOCKS])); } catch { } FX.play('click'); refreshPanel(true); },
  star(m) { const id = m.item; STARS.has(id) ? STARS.delete(id) : STARS.add(id); try { localStorage.setItem('lt_star', JSON.stringify([...STARS])); } catch { } FX.play('click'); refreshPanel(true); },
  favCar(m) { try { localStorage.getItem('lt_car') === m.v ? localStorage.removeItem('lt_car') : localStorage.setItem('lt_car', m.v); } catch { } refreshPanel(true); },
  qtab(m) {
    const changed = (panel.kind === 'quests' && m.set.tab !== panel.tab) || ['ptab', 'ftab', 'vtab', 'kt', 'care', 'workshop'].some(key => key in m.set && panel[key] !== m.set[key]);
    if (changed) {
      panel._page = 0;
      panel._filter = panel._q = '';
      $('#panelBody').parentElement.scrollTop = 0;
    }
    Object.assign(panel, m.set); $('#panel').classList.toggle('bagMode', panel.kind === 'bag' && panel.gtab !== 'wear'); refreshPanel(true);
    if (m.set.fpick) $("#panelBody .finfo-box")?.scrollIntoView({block:"center"});
  },
  fbWho(m) { if (me?.name && (window.__ideas?.list || []).find(x => x.id === m.id)?.n === me.name) return openPanel({ kind: 'profile' }); send({ t: 'fbinfo', id: m.id }); openPanel({ kind: 'fbprof', iid: m.id, soc: 1 }); },
  social(m) {
    const k = m.k || 'ideas';
    if (k === 'ideas') send({ t: 'idea', op: 'list', sort: panel?.sort || 'new' });
    if (k === 'gidea') send({ t: 'idea', op: 'list', sort: 'gidea' });
    if (k === 'grev') send({ t: 'grev', op: 'list' });
    if (k === 'noti') setTimeout(() => send({ t: 'lbnseen' }), 1500);   // the new ones stay highlighted for a moment
    const next = { kind: k, soc: 1, ...(k === 'ideas' ? { sort: panel?.soc && panel.sort !== 'gidea' ? panel.sort || 'new' : 'new' } : k === 'gidea' ? { sort: 'gidea' } : {}) };
    if (panel?.soc) { for (const x of Object.keys(panel)) delete panel[x]; Object.assign(panel, next); panelSig = ''; refreshPanel(true); } else openPanel(next);
  },
  fcBait() { send({ t: 'fcbait' }); },
  openFolks() { send({ t: 'folks' }); openPanel({ kind: 'folks' }); },
  openCouple() { send({ t: 'wedinfo' }); openPanel({ kind: 'couple' }); },
  wedAns: m => { send({ t: 'wedans', yes: m.yes }); closePanel(); },
  spGo: () => { send({ t: 'spgo' }); closePanel(); }, spHome: () => { send({ t: 'sphome' }); closePanel(); },
  spDivAsk: () => { WEDDIV = true; refreshPanel(true); }, spDiv: () => { WEDDIV = false; send({ t: 'spdiv' }); },
  openCal() { send({ t: 'cal' }); openPanel({ kind: 'cal' }); },
  tbTile(m) { $('#' + m.id)?.click(); },
  openAuc() { send({ t: 'auc' }); openPanel({ kind: 'auc' }); },
  aucWBid(m, root) { send({ t: 'aucbid', amt: +(root.querySelector('#aucWAmt')?.value || 0) }); },
  paper() { send({ t: 'xtra' }); openPanel({ kind: 'paper' }); },
  openHomes() { HOMES = null; send({ t: 'homes' }); openPanel({ kind: 'homes' }); },
  homeVisit: m => { send({ t: 'homevisit', id: m.id }); closePanel(); },
  openJournal() { send({ t: 'folks' }); openPanel({ kind: 'journal' }); },
  tomeRead(m) { const T = me.tome?.find(o => o.n === m.n); if (T) popup(`${tomeImg('c', T.n, .45)} <b>${esc(T.name)}</b> (เล่มที่ ${T.n + 1})${tomePage(T)}`, [['📖 ปิด', 'good', () => { }]], 30000); },
  jTab(m) { if (panel) { panel.tab = m.tab; panel.open = ''; panel._page = 0; panel._q = ''; refreshPanel(); } },
  jOpen(m) { if (panel) { panel.open = m.id; refreshPanel(true); } },
  hgJoinCode(m, root) { const c = (root.querySelector('#hgCodeIn')?.value || '').replace(/\D/g, '').slice(0, 4); if (c.length < 4) return toast('ใส่รหัสห้อง 4 หลักก่อน', '🏚️', false); send({ t: 'haunt', op: 'pjoin', code: c }); },
  hgInvFriend(m, root) { const ph = root.querySelector('#hgInvSel')?.value; if (!ph) return toast('เลือกเพื่อนออนไลน์ก่อน', '🏚️', false); send({ t: 'haunt', op: 'pinvite', phone: ph }); },
  openEggBook() { send({ t: 'eggbook' }); openPanel({ kind: 'eggbook' }); },
  openLBook() { send({ t: 'eggbook' }); send({ t: 'ms', a: 'view' }); lbHoldT = 0; openPanel({ kind: 'lbook', pg: 0, cov: 1 }); lbHoldT = performance.now() + 1600; FX.play('book'); },
  lbTurn(m) { lbTurn(+m.pg || 0); },
  lbClose() { closePanel(); },
  openMemLock() { mlPick = []; MEMLOCK = null; openPanel({ kind: 'memlock' }); send({ t: 'memlock', op: 'start' }); },
  mlTap(m) { if (mlPick.length < 4) { mlPick.push(+m.i); refreshPanel(true); } },
  mlBack() { mlPick.pop(); refreshPanel(true); },
  mlReset() { mlPick = []; send({ t: 'memlock', op: 'start' }); },
  mlSubmit() { if (mlPick.length === 4) { send({ t: 'memlock', op: 'guess', g: mlPick.slice() }); mlPick = []; } },
  hgNoScare() { try { localStorage.setItem('lt_noscare', hgNoScare() ? '0' : '1'); } catch { } refreshPanel(true); },
  storyRead(m) { STORYLOG = null; send({ t: 'storylog', o: m.o }); openPanel({ kind: 'storylog', o: m.o }); },
  openStories() { send({ t: 'folks' }); openPanel({ kind: 'folks', tab: 'story' }); },
  storyGuide(m) { closePanel(); setGuide(m.at); },
  storyGo(m) { send({ t: 'story', o: m.o }); },
  folkGive(m) { send({ t: 'folkgift', id: m.npc, fid: panel?.fid, item: m.item }); closePanel(); },
  fishRecs() { openRecs(); },
  wallSet(m) { PWALL = m.c >= 0 ? { c: m.c } : null; wallSave(); refreshPanel(true); },
  morder(m, root) { const tip = Math.floor(+root.querySelector('#tipIn')?.value || 0); panel.tip = tip; send({ t: 'morder', item: m.item, qty: m.qty, tip }); },
  async copyCampaign(m, root) {
    const url = campaignUrl(m.key, m.paid, root?.querySelector('.campaignClip')?.value);
    if (!me?.admin || !url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast(window.LT_LANG === 'en' ? 'Link copied' : 'คัดลอกลิงก์แล้ว', '📋');
    } catch { window.prompt(window.LT_LANG === 'en' ? 'Copy link' : 'คัดลอกลิงก์', url); }
  },
  openInvite() { send({ t: 'refcode' }); openPanel({ kind: 'invite' }); },
  refShare() { const R = window.__ref; if (!R) return; const url = inviteLink(R.code), text = `มาเล่น Lifetown ชีวิตนี้เลือกได้ด้วยกัน! ใช้โค้ด ${R.code} รับไข่สัตว์เลี้ยงฟรี 🥚`;
    if (navigator.share) navigator.share({ title: 'Lifetown ชีวิตนี้เลือกได้', text, url }).catch(() => { }); else { try { navigator.clipboard.writeText(text + ' ' + url); toast('คัดลอกลิงก์แล้ว ส่งให้เพื่อนได้เลย', '📋'); } catch { prompt('คัดลอกลิงก์นี้', url); } } },
  fbCopy(m) {
    const t = fbText(m.n), done = () => { try { localStorage.setItem('lt_fbpost', NEWS[0].v); } catch { } toast('คัดลอกแล้ว ไปวางในกลุ่มเฟสได้เลย', '📣'); };
    navigator.clipboard?.writeText(t).then(done, () => { const a = $('#fbTxt'); if (a) { a.select(); document.execCommand('copy'); } done(); }) || (() => { const a = $('#fbTxt'); a?.select(); document.execCommand('copy'); done(); })();
  },
  refCopy() { const R = window.__ref; if (!R) return; try { navigator.clipboard.writeText(R.code); toast('คัดลอกโค้ดแล้ว', '📋'); } catch { prompt('โค้ดของคุณ', R.code); } },
  refUse(m, root) { const c = root.querySelector('#refIn')?.value || ''; if (c.trim().length < 4) return toast('กรอกโค้ดเพื่อน', '🎟️', false); send({ t: 'refuse', code: c }); },
  openLotto() { send({ t: 'lotto', op: 'view' }); openPanel({ kind: 'lotto' }); },
  lotto: d => { if (d.pick) { const n = ($('#lottoIn')?.value || '').replace(/\D/g, ''); if (n.length !== 6) return toast('ใส่เลข 6 หลัก', '🎫', false); return send({ t: 'lotto', op: 'buy', num: n }); } send({ t: 'lotto', op: 'buy', qty: d.qty }); },
  openIdeas() { send({ t: 'idea', op: 'list', sort: 'new' }); openPanel({ kind: 'ideas', sort: 'new' }); },
  idea(m, root) {
    if (m.op === 'del' && !confirm('ลบโพสต์นี้?')) return;
    if (m.op === 'sort') { panel.sort = m.sort; return send({ t: 'idea', op: 'list', sort: m.sort }); }
    if (m.op === 'open') { panel.open = panel.open === m.id ? 0 : m.id; return refreshPanel(true); }
    if (m.op === 'cat') { panel.cat = m.cat; return refreshPanel(true); }
    const gi = panel.kind === 'gidea';
    const text = m.op === 'post' ? root.querySelector('#ideaIn')?.value : m.op === 'cm' ? root.querySelector('#ideaCm' + m.id)?.value : '';
    send({ t: 'idea', op: m.op, id: m.id, st: m.st, text, sort: panel.sort, ...(m.op === 'post' && fbImg && !gi ? { img: fbImg } : {}), ...(m.op === 'post' && gi ? { k: 'idea', cat: panel.cat || 'other' } : {}) });
    if (m.op === 'post') { const e = root.querySelector('#ideaIn'); if (e) e.value = ''; fbImg = ''; refreshPanel(true); }
  },
  fbSnap: () => fbSnap(), fbAlbum: () => fbAlbum(), fbClr() { fbImg = ''; refreshPanel(true); },
  petPreview(m) {   // 👁️ try a pet before buying: it walks back and forth with its aura and effects
    const id = m.id, pt = G.pets[id], meta = PET_AT?.pets[id]; if (!pt || !meta || !petGet()) return;
    const W = 360, H = 220, C = PET_AT.cell, size = 110 * meta.sz;
    const box = document.createElement('div'); box.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.75);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:16px';
    const gem = pt.gem || pt.adm, col = ['#bdb5a4', '#bdb5a4', '#6cc35a', '#4ea2ee', '#a56ee8', '#f5b82e'][pt.rar] || '#bdb5a4';
    box.innerHTML = `<div class="ppv ${gem ? 'gem' : ''}" style="--pc:${col}"><div class="ppvT"><span>${pt.icon} ${esc(pt.name)}</span><i class="rtag r${pt.rar}">${gem ? '💎 ' : ''}${G.fishRarity[pt.rar]}</i></div>
      <canvas width="${W}" height="${H}" style="aspect-ratio:${W}/${H}"></canvas><p>${esc(pt.desc)}</p><b class="ppvP">${pt.gem ? '💎 ' + pt.gem : pt.price ? money(pt.price) : ''}</b><button type="button">ปิด</button></div>`;
    document.body.appendChild(box); box.querySelector('button').onclick = () => box.remove(); box.onclick = e => { if (e.target === box) box.remove(); };
    const g = box.querySelector('canvas').getContext('2d'), parts = []; let fxAt = 0;
    const loop = t => {
      if (!box.isConnected) return;
      const cyc = (t / 4500) % 1, walk = cyc < .8, u = walk ? cyc / .8 : 0, back = u > .5, x = walk ? (back ? 1 - (u - .5) * 2 : u * 2) * (W - 160) + 80 : 80;
      const fl = PET_FLOAT.has(id), h = fl ? 18 + Math.sin(t / 380) * 5 : PET_HOP.has(id) && walk ? Math.abs(Math.sin(t / 160)) * 16 : walk ? Math.abs(Math.sin(t / 160)) * 3 : 0;
      const py = H - 40, grp = walk ? 2 : 0, nf = meta.n[grp], fr = walk ? Math.floor(t / 140) % Math.max(1, nf) : 0;
      const sky = g.createLinearGradient(0, 0, 0, H); if (gem) { sky.addColorStop(0, '#2a1d5c'); sky.addColorStop(.7, '#5b3d9e'); } else { sky.addColorStop(0, '#bfe6ff'); sky.addColorStop(.7, '#eaf7ff'); }
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      if (gem) for (let i = 0; i < 26; i++) { const sx = (i * 137) % W, sy = (i * 61) % (H - 70), a = .4 + .6 * Math.abs(Math.sin(t / 600 + i)); g.fillStyle = `rgba(255,255,255,${a})`; g.fillRect(sx, sy, 2, 2); }
      else { g.fillStyle = '#fff'; for (const [cx, cy] of [[60, 40], [250, 28]]) { const ox = ((cx + t / 60) % (W + 80)) - 40; g.beginPath(); g.arc(ox, cy, 14, 0, 7); g.arc(ox + 16, cy - 6, 16, 0, 7); g.arc(ox + 34, cy, 13, 0, 7); g.fill(); } }
      g.fillStyle = gem ? '#3e2a78' : '#7cc45e'; g.fillRect(0, H - 58, W, 58); g.fillStyle = gem ? '#4d3590' : '#8fd36d'; for (let i = 0; i < W; i += 24) g.fillRect(i, H - 58, 12, 4);
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, py, size * .32, size * .1, 0, 0, 7); g.fill();
      const old = ctx; ctx = g; try { if (pt.aura) petAura(x, py, h, size, size, t, pt.aura); else if (pt.rar >= 5) petGlow(x, py - h - size * .45, size, t); } finally { ctx = old; }
      g.save(); g.imageSmoothingEnabled = false; g.translate(x, py - h); if (walk && back) g.scale(-1, 1);
      petDraw(g, (grp * 4 + fr) * C, meta.row * C, C, C, -size / 2, -size + size * .03, size, size); g.restore();
      if (pt.fx && t > fxAt) { fxAt = t + (walk ? 420 : 1300); parts.push({ x: x + (Math.random() - .5) * 60, y: py - h - size * .4, t0: t }); }
      g.textAlign = 'center';
      for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i], k = (t - q.t0) / 1400; if (k >= 1) { parts.splice(i, 1); continue; } g.globalAlpha = 1 - k; g.font = `${Math.round(22 + 6 * k)}px sans-serif`; g.fillText(pt.fx, q.x, q.y - k * 70); }
      g.globalAlpha = 1; requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  },
  petName(m) { const cur = me.pnames?.[m.id] || ''; const n = prompt(`ตั้งชื่อ${G.pets[m.id]?.name || 'สัตว์เลี้ยง'} (ไม่เกิน 12 ตัวอักษร · เว้นว่าง = ลบชื่อ)`, cur); if (n === null) return; send({ t: 'pet.name', id: m.id, name: n.trim() }); },
  openMayor() { send({ t: 'mayor', op: 'view' }); openPanel({ kind: 'mayor' }); },
  mayor(m, root) {
    if (m.op === 'run' && !confirm('ลงสมัครนายกเมือง ค่าสมัคร ' + (window.__mayor?.K?.fee || 50000).toLocaleString() + ' LC (ไม่คืนเงิน) ยืนยัน?')) return;
    if (m.op === 'vote' && !confirm('โหวตให้ ' + m.n + '? โหวตได้ครั้งเดียวต่อรอบ เปลี่ยนไม่ได้')) return;
    if (m.op === 'ann') return send({ t: 'mayor', op: 'ann', text: root.querySelector('#mAnn')?.value || '' });
    send({ t: 'mayor', op: m.op, l: m.l, k: m.k });
  },
  openGang() { send({ t: 'gang', op: 'list' }); openPanel({ kind: 'gang' }); },
  openDist() { send({ t: 'gang', op: 'list' }); openPanel({ kind: 'gang', gtab: me.gang ? 'dist' : 'list' }); },
  gangTab(m) { panel.gtab = m.tab; if (m.tab === 'rank' || m.tab === 'list') send({ t: 'gang', op: 'list' }); refreshPanel(true); },
  gset(m, root) { panel.gnm = root.querySelector('#gName')?.value ?? panel.gnm; Object.assign(panel, m.set); refreshPanel(true); },
  gang(m, root) {
    const SURE = { gdparty: 'จัดปาร์ตี้หมูกระทะ ใช้เงินคลัง 5,000 LC? (วันละครั้ง)', gdsell: 'ขายของชิ้นนี้คืน? ได้เงินเข้าคลังครึ่งราคา', hqdrop: 'รื้อฐานแก๊ง? ไม่คืนเงิน', leave: 'ออกจากแก๊งนี้?', disband: 'ยุบแก๊ง? จะยุบจริงใน 24 ชม. (ยกเลิกได้ระหว่างนั้น) · สมาชิกทุกคนจะออก เงินคลังครึ่งหนึ่งคืนให้สมาชิกตามที่แต่ละคนลงไว้', kick: 'ไล่คนนี้ออกจากแก๊ง?', boss: 'ส่งต่อตำแหน่งหัวหน้าให้คนนี้? คุณจะเป็นรองหัวหน้า' };
    if (SURE[m.op] && !confirm(SURE[m.op])) return;
    if (m.op === 'create') return send({ t: 'gang', op: 'create', name: root.querySelector('#gName')?.value ?? panel.gnm ?? '', icon: panel.gic, color: panel.gco });
    if (m.op === 'donate') return send({ t: 'gang', op: 'donate', amt: +root.querySelector('#gAmt')?.value || 0 });
    if (m.op === 'rename') { const nm = (root.querySelector('#gRename')?.value || '').trim(); if (nm.length < 2) return toast('พิมพ์ชื่อแก๊งใหม่อย่างน้อย 2 ตัวอักษร', '🏴', false); if (!confirm(`เปลี่ยนชื่อแก๊งเป็น "${nm}" ใช้ 💎300?`)) return; return send({ t: 'gang', op: 'rename', name: nm }); }
    if (m.op === 'hqpick') { HQP = { s: m.s }; closePanel(); return toast('เดินไปยืนหน้าพื้นสีเขียว แล้วกด ✅ ตั้งฐานตรงนี้', '🏠'); }
    send({ t: 'gang', op: m.op, l: m.l, id: m.id, k: m.k, w: m.w });   // w: floor / wallpaper (gdstyle)
    if (m.op === 'req' || m.op === 'create') setTimeout(() => send({ t: 'gang', op: 'list' }), 400);
  },
  delContact(m) { popup(`ลบ <b>${esc(m.n)}</b> ออกจากรายชื่อ?`, [['🗑️ ลบ', 'warn', () => send({ t: 'contact_del', phone: m.phone })], ['ยกเลิก', '', () => { }]], 10000); },
  eerOrder() { eerLakeOrder(); }, eerGhost() { FX.play('click'); closePanel(); },   // 🌙 eerie.js
  transitGo(m) { if (m.kind === 'bus' && eer317()) return toast('ที่นั่งเต็มแล้ว', '🪑', false); FX.play(m.kind === 'win' ? 'moto' : 'busbell'); send({ t: 'transit', from: m.from, to: m.to }); closePanel(); },
  hotPick(m) { openPanel({ kind: 'market', st: 'market', ph: 1, tab: 'buy', q: m.q || '' }); },
  fishSellAll(m) { popup(`💰 ยืนยันขายปลาทั้งหมดที่ไม่ได้ล็อก <b>${m.cnt} ตัว</b> (~${money(m.val)})?`, [['💰 ขายทั้งหมด', 'warn', () => send({ t: 'act', st: m.st, a: 'sellall', skip: [...LOCKS] })], ['ยกเลิก', '', () => { }]], 10000); },
  grevStar(m) { if (panel?.kind === 'grev') { const el = $('#grevTxt'); if (el) panel.draft = el.value; panel.stars = m.s; refreshPanel(true); } },
  grevPost(m, root) { const txt = (root.querySelector('#grevTxt')?.value || '').trim(); if (txt.length < 2) return toast('พิมพ์ข้อความรีวิวอย่างน้อย 2 ตัวอักษรนะ', '⭐', false); if (panel) delete panel.draft; send({ t: 'grev', op: 'post', stars: panel?.stars || window.GREV?.mine?.stars || 5, text: txt }); },
  phMap() { closePanel(); mapZoom = 1; openMap(); },
  phClose() { phQ = ''; closePanel(); },
  bugReply(m) { const t = prompt('ข้อความที่จะส่งถึงกล่องจดหมายผู้เล่น (เว้นว่าง = ข้อความมาตรฐาน "แก้ไขเรียบร้อยแล้ว")', ''); if (t === null) return; send({ t: 'god', op: 'bugreply', bt: m.bt, login: m.login, text: t.trim() }); },
  fbGroup() { if (!FB_GROUP) return toast('กลุ่มเฟสบุ๊คกำลังจะมาเร็วๆ นี้', '👥', false); try { window.open(FB_GROUP, '_blank', 'noopener'); } catch { location.href = FB_GROUP; } },
  soilStore() { const h = wd?.houses?.[me.house]; if (!h) return; for (const k of me.furniture || []) if (G.shop.furniture[fbase(k)]?.tile && furnPos(h, k)) send({ t: 'hplace', k, store: 1 }); },
  stock(m, root) { const q = m.qty || Math.floor(+root.querySelector('#skQty')?.value || 0); if (!(q > 0)) return toast('ใส่จำนวนการ์ดบริษัท', '📈', false); send(m.st ? { t: 'act', st: m.st, a: 'stock', op: m.op, id: m.id, qty: q } : { t: 'stock', op: m.op, id: m.id, qty: q }); },   // from the phone: no bank needed
  callMin() { closePanel(); toast('ย่อสายไว้แล้ว แตะแถบ 📞 ด้านบนเพื่อเปิด', '📞'); },
  lpAdj(m, root) { const i = root.querySelector('#lp_' + m.id); if (i) i.value = Math.max(1, Math.round(m.set || (+i.value || 0) * m.k)); },
  lqAdj(m, root) { const i = root.querySelector('#lq_' + m.id); if (i) i.value = Math.max(1, Math.min(m.max, m.set || (+i.value || 0) + m.d)); },
  bidGo(m, root) { const v = k => Math.floor(+root.querySelector(`#${k}_${m.item}`)?.value || 0); send({ t: 'act', st: m.st, a: 'bid', item: m.item, qty: v('bq'), price: v('bp') }); },
  npcSell(m, root) { const q = Math.max(1, Math.min(m.max, Math.floor(+root.querySelector('#lq_' + m.item)?.value || 0))); send({ t: 'act', st: m.st, a: 'sell', item: m.item, qty: q }); },
  list(m, root) {
    const v = Math.floor(+root.querySelector('#lp_' + m.item).value || 0), qi = root.querySelector('#lq_' + m.item);
    const qty = m.qty || Math.max(1, Math.min(m.max || 1, Math.floor(+qi?.value || 0)));   // qty 0 = the amount typed in the box
    send({ t: 'act', st: m.st, a: 'list', item: m.item, qty, price: v });
  },
  bank(m, root) { const v = m.all ? m.all : +root.querySelector('#bankAmt')?.value || 0; send(m.st ? { t: 'act', st: m.st, a: m.op, amt: v } : { t: 'bankop', op: m.op, amt: v }); },   // from the phone: no bank needed
  price(m, root) { send({ t: 'act', st: m.st, a: m.op, price: m.zero ? 0 : +root.querySelector('#' + m.inp).value || 0 }); },
  guide(m) { closePanel(); setGuide(m.key, false, true); },
  resignAsk() { resignAsk(); },
  guidePt(m) { closePanel(); guide = { x: m.x, y: m.y, area: m.area, label: m.label }; toast(`นำทางไป ${m.label}`, '📍'); paintNav(); placeLog(); },
  tut() { closePanel(); showTut(0, true); },
  map() { closePanel(); openMap(); },
  logout() { localStorage.removeItem('lt_creds'); wantLogin = false; location.reload(); },
  fs(m) { closePanel(); screenMode(m.mode); },
  toggle(m) { FX.setOpt(m.k, !FX.opts[m.k]); if (!FX.opts.voice || !FX.opts.sfx) ttsAu?.pause(); paintMute(); refreshPanel(true); },
  names() { const L = ['all', 'name', 'none']; NAME_MODE = L[(L.indexOf(NAME_MODE) + 1) % 3]; try { localStorage.setItem('lt_names', NAME_MODE); } catch { } refreshPanel(true); toast(NAME_TXT[NAME_MODE], '🏷️'); },
  hudvis(m) { hvSet(m.k); refreshPanel(true); },   // 🧩 HUD settings: show/hide one HUD group
  hudvisReset() { hvReset(); refreshPanel(true); toast('แสดง HUD ครบทุกส่วนแล้ว', '🧩'); },
  hudlock() { const v = !hudLocked(); try { localStorage.setItem('lt_hudlock', v ? '1' : '0'); } catch { } refreshPanel(true); toast(v ? 'ล็อกปุ่มแล้ว ลากไม่ได้' : 'ปลดล็อกแล้ว ลากปุ่มลอยไปวางที่ไหนก็ได้', v ? '🔒' : '🔓'); },
  txs() { const i = TS_STEPS.indexOf(txScale()), v = TS_STEPS[(i + 1) % TS_STEPS.length]; txScale(v); refreshPanel(true); toast(`🔠 ขนาดตัวหนังสือ ${Math.round(v * 100)}%`); },
  uis() { const L = ['s', 'm', 'l'], v = L[(L.indexOf(window.uiSize?.() || 'm') + 1) % 3]; window.uiSize?.(v); refreshPanel(true); toast('ขนาดปุ่มและหน้าต่าง: ' + { s: 'เล็ก', m: 'อัตโนมัติ', l: 'ใหญ่' }[v], '📐'); },
  joys() { const L = ['s', 'm', 'l'], v = L[(L.indexOf(window.uiJoy?.() || 'm') + 1) % 3]; window.uiJoy?.(v); joyFixShow(); refreshPanel(true); toast('ขนาดปุ่มเดิน: ' + { s: 'เล็ก', m: 'กลาง', l: 'ใหญ่' }[v], '🕹️'); },
  lefty() { const v = !window.uiLefty?.(); window.uiLefty?.(v); joyFixShow(); refreshPanel(true); toast(v ? 'ถนัดซ้าย: ปุ่มเดินอยู่ขวา' : 'ถนัดขวา: ปุ่มเดินอยู่ซ้าย', '✋'); },
  uireset() { window.uiReset?.(); txScale(1); joyFixShow(); refreshPanel(true); toast('คืนค่าหน้าจอเป็นค่าเริ่มต้นแล้ว', '↺'); },
  fps() { const L = [0, 30, 60]; FPS_CAP = L[(L.indexOf(FPS_CAP) + 1) % 3]; try { localStorage.setItem('lt_fps', FPS_CAP); } catch { } refreshPanel(true); toast(FPS_CAP ? `ล็อก ${FPS_CAP} FPS` : 'เฟรมเรทอัตโนมัติ', '🎞️'); },
  perf() {   // 📊 วัดความลื่น (user 12 Dec: "still lags"): 8 s of real frame gaps while the player walks, then 4 s of per-part draw costs; the result can go to the bug list
    closePanel(); toast('📊 เดินไปมาเร็วๆ 12 วินาที แล้วรอผล', '📊');
    const t0 = performance.now(), gaps = []; let last = 0, ph = 0;
    const tick = t => {
      const el = performance.now() - t0;
      if (ph === 0) { if (frameT !== last) { if (last) gaps.push(frameT - last); last = frameT; }   // frames really drawn (a 30 fps lock skips every other one)
        if (el > 8000) { ph = 1; PF.on = true; PF.flush = false; PF.t = {}; PF.n = 0; } }
      if (el < 12000) return requestAnimationFrame(tick);
      PF.on = false; const n = PF.n || 1, parts = Object.entries(PF.t).map(([k, v]) => [k, v / n]).sort((a, b) => b[1] - a[1]);
      gaps.sort((a, b) => a - b); const N = gaps.length || 1, fps = 1000 * N / (gaps.reduce((a, b) => a + b, 0) || 1);
      const slow = gaps.filter(g => g > 40).length, worst = gaps[N - 1] || 0, p95 = gaps[Math.floor(N * .95)] || 0;
      const info = `${TOUCH_UI ? '📱' : '💻'} fps ${fps.toFixed(0)} · p95 ${p95.toFixed(0)}ms · max ${worst.toFixed(0)}ms · >40ms ${slow}/${N}\n` +
        `js ms ${parts.slice(0, 6).map(([k, v]) => k + ' ' + v.toFixed(1)).join(' · ')}\n` +
        `dpr ${+DPR.toFixed(2)} · ${mainCtx.canvas.width}x${mainCtx.canvas.height} · eco ${+ECO} auto30 ${+AUTO30} fxlow ${+FX_LOW} dprlow ${+DPR_LOW} cap ${FPS_CAP} · mem ${navigator.deviceMemory || '?'} cpu ${navigator.hardwareConcurrency || '?'} · ${drawArea?.id || '?'}`;
      popup(`<b>📊 ผลวัดความลื่น</b><pre style="white-space:pre-wrap;font-size:11px;margin:6px 0 0;text-align:left">${esc(info)}</pre>`,
        [['📨 ส่งให้ทีม', 'good', () => send({ t: 'bug', text: '📊 วัดความลื่น\n' + info, ua: navigator.userAgent.slice(0, 160) })]], 120000);
    };
    requestAnimationFrame(tick);
  },
  lang() { window.setLang?.(window.LT_LANG === 'en' ? 'th' : 'en'); },
  joyfix() { JOYFIX = !JOYFIX; try { localStorage.setItem('lt_joyfix', JOYFIX ? '1' : '0'); } catch { } joy = null; joyFixShow(); refreshPanel(true); toast(JOYFIX ? 'จอยสติ๊กอยู่กับที่มุมซ้ายล่าง: แตะที่จอยแล้วลากเพื่อเดิน' : 'จอยสติ๊กแบบลอย: แตะค้างตรงไหนก็ได้แล้วลากนิ้ว', '🕹️'); },
  lite() { try { localStorage.setItem('lt_lite', LITE ? '0' : '1'); } catch { } location.reload(); },
  eco() { ECO = !ECO; DPR_LOW = false; FX_LOW = false; AUTO30 = false; try { localStorage.setItem('lt_eco', ECO ? '1' : '0'); localStorage.removeItem('lt_dprlow2'); localStorage.removeItem('lt_fxlow'); localStorage.removeItem('lt_auto30'); } catch { } resize(); refreshPanel(true); toast(ECO ? 'เปิดโหมดประหยัดแบต: เล่นยังลื่น ยืนเฉยๆ จะพักเครื่องให้เย็น' : 'ปิดโหมดประหยัดแบต: ภาพเต็ม 60 เฟรม', '🔋'); },
  tradeReq(m) { send({ t: 'req', kind: 'trade', to: m.to }); closePanel(); },
  report(m) { const why = prompt(`🚩 รายงาน ${m.n} ให้แอดมิน\nเกิดอะไรขึ้น? (เช่น พูดหยาบ ก่อกวน ล้วงกระเป๋าซ้ำๆ โกง)`); if (why && why.trim()) send({ t: 'report', id: m.to, why: why.trim() }); },
  block(m) { if ((me.blk || []).includes(m.n) || confirm(`🔇 บล็อก ${m.n}?\nจะไม่เห็นแชท ไม่ได้รับจดหมาย สาย หรือคำขอจากเขา และเขาล้วงกระเป๋า/ทำร้ายคุณไม่ได้`)) send({ t: 'block', id: m.to }); },
  docfee(m, root) { send({ t: 'req', kind: 'docfee', to: m.to, fee: +root.querySelector('#dfIn').value || 0 }); },
  heal(m, root) { send({ t: 'req', kind: 'heal', to: m.to, fee: +root.querySelector('#feeIn').value || 0 }); closePanel(); },
  addContact(m, root) { const ph = String(m.phone || root.querySelector('#phIn').value).replace(/\D/g, ''); if (G.taxi && ph === G.taxi.phone) { panel.tab = 'taxi'; return refreshPanel(true); } send({ t: 'contact_add', phone: ph }); },
  dialNum(m, root) { const ph = String(m.phone || root.querySelector('#phIn')?.value || '').replace(/\D/g, ''); if (ph.length < 6) return toast('ใส่เบอร์ 6 หลักก่อน', '📞', false); if (G.taxi && ph === G.taxi.phone) { panel.tab = 'taxi'; return refreshPanel(true); } send({ t: 'call', phone: ph }); },
  taxiGo(m) { send({ t: 'taxi', dest: m.dest }); closePanel(); },
  donate(m, root) { send({ t: 'donate', to: m.to, amt: +root.querySelector('#donIn').value || 0 }); },
  order(m, root) { send({ t: 'order', item: m.item, tip: panel?.tip ?? +(root.querySelector('#tipIn')?.value || 0) }); },
  open(m) { openPanel({ kind: m.kind, ...(m.set || {}) }); },
  qtalk(m) { talkQuest(m.type); },
  icuGo() { closePanel(); icuOpen(); },
  share() { shareGame(); },
  look(m) { send({ t: 'look', ...m.set }); },
  reel() { strike(); },
  bugPic: () => fbAlbum(d => { bugImg = d; setBugPrev(); }),
  bugClr() { bugImg = ''; setBugPrev(); },
  bug(m, root) { const v = root.querySelector('#bugIn').value.trim(); if (v.length < 5) return toast('เขียนรายละเอียดอีกนิด', '🐞', false); send({ t: 'bug', text: v, ...(bugImg ? { img: bugImg } : {}), ua: navigator.userAgent.slice(0, 160) + ` ${innerWidth}x${innerHeight}`, st: JSON.stringify({ cast: me.cast?.state || 0, FG: !!FG, joy: !!joy, hat: holdAfterTp, pose: me.pose || 0, down: me.down?.kind || 0, panel: panel?.kind || 0, dlg: !!dlgQ, run: !!RUN, rb: !!RB, mis: me.mis?.title || 0, cook: !!me.cook }).slice(0, 300) }); root.querySelector('#bugIn').value = ''; bugImg = ''; setBugPrev(); },
  reset(m, root) {
    const pin = root.querySelector('#resetPin').value, ok = root.querySelector('#resetOk').value.trim();
    if (ok !== 'รีเซ็ต') return toast('พิมพ์คำว่า "รีเซ็ต" ในช่องยืนยันก่อน', '⚠️', false);
    if (!confirm('ยืนยันรีเซ็ตตัวละคร? เงิน ของ บ้าน สวน งาน และความสำเร็จทั้งหมดจะหายไป (ID/PIN/ชื่อ/เบอร์โทรยังอยู่)')) return;
    send({ t: 'reset', pin }); closePanel();
  },
  god(m) { send({ t: 'god', op: m.op, ...(m.id ? { id: m.id } : {}) }); },
  godTab: m => { godTab = m.tab; if (m.tab === 'bug' && !bugList) send({ t: 'god', op: 'bugs' }); if (m.tab === 'review') send({ t: 'review', op: 'list' });
    panel.sig = 'g' + m.tab; refreshPanel(true); },
  revNew(m, root) { const q = root.querySelector('#revQ')?.value || ''; send({ t: 'review', op: 'new', q }); },
  revOp(m) { send({ t: 'review', op: m.op, id: m.id }); },
  xmasGo(m) { closePanel(); setGuide(m.key, false, true); },
  story() { storyOpen(); },
  czBet(m) { if (me.money < m.v) return toast(`💵 เงินสดไม่พอแทง ${money(m.v)} · คาสิโนใช้เงินสดเท่านั้น ถอนจากธนาคารก่อนนะ`, '🎰', false); czBetV = m.v; FX.play('click'); refreshPanel(true); },
  obHelp() { openPanel({ kind: 'obhelp' }); },
  czOwn(m, root) { const C = G.casino, v = Math.floor(+(root.querySelector('#czOwn')?.value || 0)); if (!(v >= C.min && v <= C.max)) return toast(`แทงได้ครั้งละ ${money(C.min)}–${money(C.max)}`, '🎰', false); FN.czBet({ v }); },
  czGo(m) { const s = STN(m.st); if (s) { panel = null; openPanel({ kind: s.type, st: s.id }); } },
  pushOn() { pushOn(true); },
  shareGo() { shareOpen(); },
  godMoney(m, root) { const v = Math.floor(+(root.querySelector('#godMoney')?.value || 0)); if (!(v > 0) && m.op !== 'setmoney') return toast('ใส่จำนวนเงิน', '💰', false); send({ t: 'god', op: m.op || 'addmoney', v }); root.querySelector('#godMoney').value = ''; },
  openTopup() { payRes = null; send({ t: 'pay', op: 'view' }); openPanel({ kind: 'topup' }); },
  openPass() { passShop = false; send({ t: 'tpass', op: 'view' }); openPanel({ kind: 'tpass' }); },
  passBuy() { paySel.pack = 'tpass'; paySel.to = ''; FN.openTopup(); },
  passGift() { paySel.pack = 'tpass'; FN.openTopup(); },
  passTab(m) { passShop = !!m.v; FX.play('click'); refreshPanel(true); },
  payPack(m) { paySel.pack = m.id; refreshPanel(true); },
  payMethod(m) { paySel.m = m.id; refreshPanel(true); },
  payBuy(m, root) {
    if (!root.querySelector('#payOk')?.checked) return toast('ติ๊กยืนยันก่อนชำระเงิน', '☑️');
    send({ t: 'pay', op: 'buy', pack: paySel.pack, m: paySel.m, ...(paySel.to ? { to: paySel.to } : {}) });
  },
  payShow(m) { payOpenRef = m.ref; refreshPanel(true); },
  payHide() { payOpenRef = ''; refreshPanel(true); },
  payCheck(m) { send({ t: 'pay', op: 'check', ref: m.ref }); },
  payGo(m) { if (String(m.url || '').startsWith('https:')) location.href = m.url; },
  openPayAdmin() { payAdm = null; send({ t: 'god', op: 'payorders' }); openPanel({ kind: 'payadmin' }); },
  payVoid(m) { if (confirm(m.paid ? `ดึงของจากรายการ ${m.ref} คืน?\nใช้กับรายการทดสอบ/ที่คืนเงินแล้วเท่านั้น ผู้เล่นจะได้จดหมายแจ้ง` : `ยกเลิกรายการ ${m.ref}?`)) send({ t: 'god', op: 'payvoid', ref: m.ref }); },
  payOk(m) { if (confirm(`เติมเพชรให้รายการ ${m.ref} ด้วยมือ?\nทำเฉพาะเมื่อเช็กในแอปธนาคารแล้วว่าเงินเข้าจริง`)) send({ t: 'god', op: 'payok', ref: m.ref }); },
  payRecheck(m) { send({ t: 'god', op: 'paycheck', ref: m.ref }); },
  openLedger() { ledgerRes = null; send({ t: 'ledger' }); openPanel({ kind: 'ledger' }); },
  godLedger(m) { ledgerRes = null; send({ t: 'god', op: 'ledger', login: m.login }); openPanel({ kind: 'ledger', admin: 1 }); },
  rename() {
    if (freeRn && me.name !== freeRn) freeRn = '';   // the free rename was used
    const card = !freeRn && me.rnCard > 0;
    if (!freeRn && !card && !confirm(`เปลี่ยนชื่อใช้ 💎100 (มี 💎${me.gemInf ? '∞' : me.gems || 0})\nยืนยันไหม?`)) return;
    const nm = prompt(freeRn ? 'ตั้งชื่อใหม่ฟรี 1 ครั้ง (2–16 ตัวอักษร)' : card ? `ชื่อใหม่ (2–16 ตัวอักษร)\nใช้บัตรเปลี่ยนชื่อ 1 ใบ (มี ${me.rnCard} ใบ)` : 'ชื่อใหม่ (2–16 ตัวอักษร)\nเปลี่ยนชื่อใช้ 💎100', freeRn ? '' : me.name || ''); if (nm == null) return;
    if (nm.trim() === me.name) return;
    send({ t: 'rename', name: nm });
  },
  godSus() { send({ t: 'god', op: 'suslist' }); },
  godFind(m, root) { send({ t: 'god', op: 'find', q: root.querySelector('#godFind')?.value || '' }); },
  godCash(m, root) { const n = Math.round(+(root.querySelector('#godCash_' + m.login)?.value || 0)), why = root.querySelector('#godGemW_' + m.login)?.value || '';
    if (!n) return toast('ใส่จำนวนเงินก่อน', '💰'); if (!confirm(`${n > 0 ? 'โอน' : 'หัก'} ${money(Math.abs(n))} ${n > 0 ? 'ให้' : 'จาก'} ${m.login}?`)) return; send({ t: 'god', op: 'givemoney', login: m.login, n, why }); },
  godBank(m, root) { const n = Math.round(+(root.querySelector('#godBank_' + m.login)?.value || 0)), why = root.querySelector('#godGemW_' + m.login)?.value || '';
    if (!n) return toast('ใส่จำนวนเงินธนาคารก่อน', '🏦'); if (!confirm(`${n > 0 ? 'เพิ่ม' : 'หัก'}เงินธนาคาร ${money(Math.abs(n))} ${n > 0 ? 'ให้' : 'จาก'} ${m.login}?`)) return; send({ t: 'god', op: 'givebank', login: m.login, n, why }); setTimeout(() => FN.godFind(m, root), 300); },
  godResetXp(m, root) { if (!confirm(`รีเซ็ตเลเวลพนักงานบริษัทของ ${m.login} เป็น Lv.1?`)) return; send({ t: 'god', op: 'resetxp', login: m.login, car: 'office' }); setTimeout(() => FN.godFind(m, root), 300); },
  godGem(m, root) { const n = Math.round(+(root.querySelector('#godGem_' + m.login)?.value || 0)), why = root.querySelector('#godGemW_' + m.login)?.value || '';
    if (!n) return toast('ใส่จำนวนเพชรก่อน', '💎'); if (!confirm(`${n > 0 ? 'ส่ง' : 'หัก'} 💎${Math.abs(n).toLocaleString()} ${n > 0 ? 'ให้' : 'จาก'} ${m.login}?`)) return; send({ t: 'god', op: 'givegems', login: m.login, n, why }); },
  godRefund(m, root) { const sel = root.querySelector('#godRf_' + m.login), id = sel?.value; if (!id) return; if (!confirm(`คืน "${sel.selectedOptions[0].textContent}" ให้ ${m.login}?\nของจะถูกเอาออก และคืนเงิน/เพชร`)) return; send({ t: 'god', op: 'refundoutfit', login: m.login, id }); setTimeout(() => FN.godFind?.(m, root), 600); },
  godCard(m, root) { if (!confirm(`ส่งบัตรรายเดือน 30 วัน${m.gems ? ' + เพชรทันที' : ''} ให้ ${m.login}?`)) return; send({ t: 'god', op: 'givecard', login: m.login, gems: m.gems ? 1 : 0 }); setTimeout(() => FN.godFind(m, root), 600); },
  godBan(m, root) { const days = +(root.querySelector('#godBanD_' + m.login)?.value || 0), why = root.querySelector('#godBanW_' + m.login)?.value || ''; if (!confirm(`แบน ${m.login} ${days ? days + ' วัน' : 'ถาวร'}?${why ? '\nเหตุผล: ' + why : ''}`)) return; send({ t: 'god', op: 'ban', login: m.login, days, why }); },
  godMod(m) { if (confirm(m.on ? `ถอด ${m.login} จากผู้ช่วยดูแล?` : `ตั้ง ${m.login} เป็น 🛡️ ผู้ช่วยดูแล?\nทำได้: ดูรายงานผู้เล่น ปิดเสียง เตะออก 10 นาที (แตะเงิน/God mode ไม่ได้)`)) { send({ t: 'god', op: 'mod', login: m.login }); send({ t: 'god', op: 'find', q: m.login }); } },
  modMute(m) { const v = prompt(`🔇 ปิดแชท+จดหมาย ${m.n} กี่นาที? (0 = เปิดคืน, สูงสุด 1440)`, '30'); if (v != null && v !== '') send({ t: 'mod', op: 'mute', ...(m.login ? { login: m.login } : { id: m.to }), min: +v || 0 }); },
  modKick(m) { const why = prompt(`👢 เตะ ${m.n} ออกจากเกม 10 นาที\nเหตุผล (ผู้เล่นจะเห็น):`); if (why != null) send({ t: 'mod', op: 'kick', ...(m.login ? { login: m.login } : { id: m.to }), why }); },
  modProf(m) { if (P.has(m.pid)) openPanel({ kind: 'player', pid: m.pid, from: 'friends' }); else toast('ผู้เล่นออฟไลน์ไปแล้ว', '⚪'); },
  folkGo(m) { const o = m.id != null && P.get(m.id); const f = m.fid ? folkById(m.fid) : null; const x = o ? o.x : (f?.x ?? m.x), y = o ? o.y : (f?.y ?? m.y), ar = o ? areaOf(o.x, o.y)?.id : (f?.area ?? m.area), nm = o ? o.name : (f?.name || m.name || 'NPC'); if (x == null || y == null || !ar) return toast('ยังไม่พบพิกัดของ NPC นี้ตอนนี้', '📍', false); closePanel(); setGuide(o ? { player: o.id, label: nm } : { x, y, area: ar, label: nm }, false, true); },
  modReload() { modReps = null; send({ t: 'mod', op: 'reps' }); },
  modDone(m) { send({ t: 'mod', op: 'done', bt: m.bt, login: m.login }); },
  godUnban(m) { if (confirm(`ปลดแบน ${m.login}?`)) send({ t: 'god', op: 'unban', login: m.login }); },
  godPin(m, root) { const pin = root.querySelector('#godPin_' + m.login)?.value || ''; if (!confirm(`ตั้ง PIN ใหม่ให้ ${m.login} เป็น ${pin}?`)) return; send({ t: 'god', op: 'setpin', login: m.login, pin }); },
  godName(m, root) { send({ t: 'god', op: 'rename', name: root.querySelector('#godName')?.value || '' }); },
};
let bugList = null, bugErrs = [], modReps = null, revList = null;
// 📝 admin reviews: a question pops up, players tap 1–4, then see how everyone voted
const REV_L = ['😞 ไม่ชอบ', '😐 เฉยๆ', '🙂 ดี', '😍 ดีมาก'];
const revBars = p => `<div class="revBars">${REV_L.map((l, i) => { const n = p.c[i], w = p.total ? Math.round(n * 100 / p.total) : 0;
  return `<div class="rv${p.mine === i + 1 ? ' mine' : ''}"><span class="rl">${i + 1} ${l}</span><span class="rt"><span class="rf" style="width:${w}%"></span></span><span class="rn">${n}</span></div>`; }).join('')}<small>โหวตแล้ว ${p.total} คน · เฉลี่ย ${p.avg || '-'} / 4</small></div>`;
function revAsk(p) {
  const d = popup(`📝 <b>แอดมินขอรีวิว</b><br>${esc(p.q)}<br><small>แตะเลือก 1–4</small>`, [...REV_L.map((l, i) => [`${i + 1} ${l}`, i > 1 ? 'good' : '', () => send({ t: 'review', op: 'vote', id: p.id, n: i + 1 })]), ['ไว้ทีหลัง', 'warn', () => { }]], 120000, 'soft');
  d.classList.add('revAsk'); FX.play('ding');
}
function revShow(p) { popup(`📝 ขอบคุณที่รีวิว!<br><b>${esc(p.q)}</b>${revBars(p)}`, [['ปิด', '', () => { }]], 12000).classList.add('revAsk'); }
function revAdmin() {
  const L = revList || [];
  return `<div class="secT">📝 ถามผู้เล่น (โหวต 1–4)</div><div class="sub">คำถามจะเด้งขึ้นให้ทุกคนที่ออนไลน์ และคนที่เข้าเกมทีหลังที่ยังไม่โหวต</div>
    <div class="rowf"><input id="revQ" maxlength="120" placeholder="เช่น ระบบจัดบ้านใหม่เป็นยังไงบ้าง?">${B('ส่ง', { fn: 'revNew' }, 'primary')}</div>
    ${revList ? L.map(p => `<div class="bugItem"><b>${p.open ? '🟢' : '⚪'} ${esc(p.q)}</b>${revBars(p)}<div class="rowf">${B(p.open ? '⏸️ ปิดโหวต' : '▶️ เปิดอีกครั้ง', { fn: 'revOp', op: 'close', id: p.id })}${B('🗑️ ลบ', { fn: 'revOp', op: 'del', id: p.id }, 'warn')}</div></div>`).join('') || '<div class="sub">ยังไม่มีคำถาม</div>' : '<div class="sub">กำลังโหลด...</div>'}`;
}
// quest givers: every quest comes from a townsperson with a painted portrait (public/assets/portraits.*)
const QUEST_GIVER = {
  job_rancher: { f: 'rancher_m', name: 'ลุงทุ่ง (ฟาร์มปศุสัตว์)', ask: 'ไก่ หมู วัว หิวกันหมดแล้ว มาช่วยลุงเลี้ยงหน่อยหลาน', thx: 'ขยันจริงหลาน ลุงภูมิใจ!' },
  ranchfood: { f: 'rancher_m', name: 'ลุงทุ่ง (ฟาร์มปศุสัตว์)', ask: 'ลองชิมของจากฟาร์มลุงสิ สดใหม่ทุกวันเลย', thx: 'อร่อยใช่ไหมล่ะ ของสดจากฟาร์มลุงเอง' },
  work:     { f: 'office_f',  name: 'คุณนภา (ฝ่ายบุคคล)', ask: 'ช่วยเคลียร์งานเอกสารที่บริษัทหน่อยนะคะ', thx: 'งานเสร็จทันเวลา ขอบคุณมากค่ะ!' },
  harvest:  { f: 'farmer_f',  name: 'พี่ข้าวหอม (ประธานสหกรณ์)', ask: 'ผักสุกเต็มแปลงเลย มาช่วยเก็บหน่อยสิ', thx: 'ได้ผลผลิตเต็มตะกร้า ขอบใจจ้า!' },
  fish:     { f: 'fisher_m',  name: 'น้าเล็ก (สมาคมประมง)', ask: 'ตลาดอยากได้ปลาสด ช่วยตกมาหน่อยนะ', thx: 'ปลาสดๆ แบบนี้แหละ เก่งมาก!' },
  buy:      { f: 'grocer_m',  name: 'เฮียชัย (คลังสินค้า)', ask: 'ของในคลังล้น ช่วยรับไปขายหน่อย', thx: 'ขายคล่องแบบนี้ เดี๋ยวเฮียลดให้อีก!' },
  cook:     { f: 'chef_m',    name: 'เชฟหมี (ครัวใหญ่)', ask: 'ออเดอร์เข้ารัวๆ มาช่วยครัวหน่อย', thx: 'ฝีมือใช้ได้นี่ มาช่วยอีกนะ!' },
  treat:    { f: 'doctor_f',  name: 'หมอแพร (ผอ.โรงพยาบาล)', ask: 'คนไข้รอคิวเยอะ ช่วยดูแลด้วยนะคะ', thx: 'คนไข้หายดีแล้ว ขอบคุณค่ะคุณหมอ' },
  deliver:  { f: 'rider_m',   name: 'พี่ต่อ (หัวหน้าไรเดอร์)', ask: 'ออเดอร์ค้างเพียบ ช่วยวิ่งส่งหน่อย!', thx: 'ส่งไวทันใจ ลูกค้าชมใหญ่เลย!' },
  trade:    { f: 'mprang_shy', thxF: 'mprang_wave', name: 'น้องมะปราง', ask: 'อยากลองแลกของกับคนอื่นจัง ช่วยหน่อยได้ไหม', thx: 'เย้! แลกของสนุกจังเลย' },
  chat:     { f: 'student_m', name: 'น้องภูมิ (นักศึกษา · ร้านเบเกอรี่)', ask: 'มาเมืองนี้ใหม่ ยังไม่รู้จักใครเลย ช่วยทักคนแถวนี้ให้หน่อย', thx: 'ได้เพื่อนใหม่แล้ว ขอบคุณครับ!' },
  eat:      { f: 'grandma',   name: 'ยายบุญ (ร้านสะดวกซื้อสาขาหมู่บ้าน)', ask: 'ผอมลงนะหลาน กินข้าวกินปลาบ้างสิ', thx: 'อิ่มท้องแล้ว ยายก็สบายใจจ้ะ' },
  sit:      { f: 'teacher_f', name: 'คุณจิ๋ม (นายหน้าอสังหาฯ)', ask: 'ทำงานหนักแล้ว ไปนั่งพักที่จัตุรัสบ้างนะคะ', thx: 'พักผ่อนบ้าง ชีวิตจะได้สมดุลค่ะ' },
  sell:     { f: 'market_f',  name: 'เจ๊ศรี (ตลาดกลาง)', ask: 'ตลาดขาดของ เอาของมาขายหน่อยสิ', thx: 'ของดีขายหมดเกลี้ยง ขอบใจนะ!' },
  earn:     { f: 'banker_f',  name: 'คุณนิด (ธนาคาร)', ask: 'ลองตั้งเป้าเก็บเงินวันนี้ดูไหมคะ', thx: 'ยอดเงินสวยมาก เก็บออมต่อนะคะ' },
  dailyall: { f: 'elder_m',   name: 'ผอ.ประเสริฐ (ผู้อำนวยการ)', ask: 'ช่วยเหลือชาวเมืองให้ครบทุกวัน เมืองเราจะน่าอยู่ขึ้น', thx: 'เมืองนี้โชคดีที่มีเธอ!' },
};
let FACES = null;
// 🎎 anime dialogue portraits (tools/build_anime.py): 4 moods each — n normal, h happy, s surprised, a angry/pouting
let ANI = null;
const ANI_OF = { staff_office: 'office', staff_merchant: 'merchant', staff_doctor: 'doctor', staff_police: 'police', staff_undertaker: 'undertaker', staff_mechanic: 'mechanic',
  staff_thug: 'thug', staff_photographer: 'photographer', staff_courier: 'courier', staff_rider: 'rider', staff_farmer: 'farmer', staff_fishing: 'fishing',
  staff_beggar: 'beggar', staff_monk: 'monk', staff_cashier: 'cashier', staff_templeboy: 'templeboy' };
const ANI_FACE = { monk_m: 'monk', beggar_m: 'beggar', office_f: 'office', farmer_f: 'farmer', fisher_m: 'fishing', doctor_f: 'doctor', rider_m: 'rider', police_m: 'police' };   // painted face id -> anime head
const aniCell = (k, m) => { const w = ANI?.who?.[k]; return w ? w[m] ?? w.n : undefined; };
// background style showing one anime cell: whole bust (zoom 1) or the head, zoomed in for round faces
function aniBg(k, m, px, zoom = 1, dy = 0) {
  const i = aniCell(k, m); if (i === undefined) return '';
  const c = px * zoom, col = i % ANI.cols, row = Math.floor(i / ANI.cols);
  return `background:url(assets/anime.webp?v=${ANI.v || 1}) no-repeat;background-size:${ANI.cols * c}px ${ANI.rows * c}px;background-position:-${Math.round(col * c + (c - px) / 2)}px -${Math.round(row * c + c * dy)}px`;
}
// a round painted face (quest givers, login cast): the anime head when that person has one
function faceStyle(f, px) {
  if (ANI && ANI_FACE[f]) return `width:${px}px;height:${px}px;${aniBg(ANI_FACE[f], 'h', px, 1.9, .06)};background-color:#fff3dc`;
  const i = FACES?.faces?.[f]; if (i === undefined) return null; const n = Object.keys(FACES.faces).length;
  return `width:${px}px;height:${px}px;background-size:${n * px}px ${px}px;background-position:-${i * px}px 0`;
}
// 🍃 hand-drawn leaves drifting on a soft breeze over a full-screen canvas, until alive() says stop (login + loading screens)
function leafLoop(cv, alive) {
  const g = cv.getContext('2d'), lf = leafLoop.img || (leafLoop.img = new Image()); let W = 0, H = 0, dpr = 1, ps = [], wind = 0, windTo = 0, gustT = 0;
  if (!lf.src) lf.src = 'assets/login/leaves.webp?v=1';
  const fit = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ps = Array.from({ length: Math.max(3, Math.min(8, Math.round(W / 120))) }, () => mk(true)); };
  const mk = init => { const z = .55 + Math.random() * .45; return { x: init ? Math.random() * W : -30 - Math.random() * W * .3, y: init ? Math.random() * H : -30 - Math.random() * H * .5, z, sz: 28 + z * 22, vy: 10 + z * 18, vx: 8 + Math.random() * 10, ph: Math.random() * 7, row: Math.random() < .55 ? 0 : 1, f: Math.random() * 8, fps: 3 + Math.random() * 2.5, fl: Math.random() < .5 ? -1 : 1 }; };
  let last = performance.now();
  function tick(t) {
    if (!alive()) { removeEventListener('resize', fit); cv.width = cv.height = 0; return; }
    requestAnimationFrame(tick);
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    if (!lf.complete || !lf.naturalWidth) return;
    if (t > gustT) { windTo = Math.random() < .35 ? 26 + Math.random() * 22 : Math.random() * 8; gustT = t + 5000 + Math.random() * 6000; }
    wind += (windTo - wind) * Math.min(1, dt * .8);
    for (const p of ps) {
      const sway = Math.sin(t / 1300 + p.ph);
      p.y += p.vy * dt * (1 - wind / 120); p.x += (p.vx + wind * p.z + sway * 14) * dt; p.f += p.fps * dt * (1 + wind / 40);
      if (p.y > H + 40 || p.x > W + 40) Object.assign(p, mk(false));
      const i = Math.floor(p.f) % 8, j = (i + 1) % 8, k = p.f % 1, s = p.sz;
      g.save(); g.translate(p.x, p.y); g.rotate(sway * .25); g.scale(p.fl, 1); g.globalAlpha = .7 + p.z * .3; g.shadowColor = 'rgba(25,12,0,.4)'; g.shadowBlur = 4; g.shadowOffsetY = 2 + p.z * 4;
      g.drawImage(lf, i * 64, p.row * 64, 64, 64, -s / 2, -s / 2, s, s);
      if (k > .5) { g.globalAlpha *= (k - .5) * 2; g.drawImage(lf, j * 64, p.row * 64, 64, 64, -s / 2, -s / 2, s, s); }
      g.restore();
    }
  }
  fit(); addEventListener('resize', fit); requestAnimationFrame(tick);
}
window.leafLoop = leafLoop;   // loadscr.js uses it too
