// runs inside the page (tools/ui_sweep.js): opens every menu kind and measures it from the DOM
(async () => {
  const K = 'ach achv arcade auc auras bag bakery balloon bank bar barber bug bus99 tour breed cal career casino slot hilo roul bj celev chair chat condo couple craft cstore dealer detcase dg eggbook estate ev7 fashion fbpost fbprof fishclub fishcomp fishrecs folkgift folks fortune friends furnshop gang garage gems ghostw gidea grev gymdesk haunt hbox help homedeco homes hospital icu ideas invite jailwork journal keys kitchen lbook ledger library lk lkev lksky lotto mail market mayor memlock more ms n3 news nightmkt noti office paper persona pets phone pier plantshop police profile proj projsign pshop quests ranch rank restaurant rewards rider school screen sdesk seat settings shadow spon square stalls storylog tguide toolshop topup tpass transit tshop warehouse wed wedask wpray yfield'.split(' ');
  const W = innerWidth, H = innerHeight, out = [], sleep = ms => new Promise(r => setTimeout(r, ms));
  const vis = e => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' ? r : null; };
  const SKIP = '.bslot,.tTile,.avT,.avC,.pfPen,.phApp,.bcat,.mkChip';
  for (const k of K) {
    try { window.__lt.openPanel({ kind: k, st: k, ph: 1 }); } catch (e) { out.push({ k, err: String(e.message).slice(0, 80) }); continue; }
    await sleep(300);
    const pn = document.getElementById('panel'); if (!pn || pn.classList.contains('hidden') || !pn.textContent.trim()) { out.push({ k, empty: 1 }); continue; }
    const pr = pn.getBoundingClientRect(), o = { k, bad: [] };
    if (pr.left < -1 || pr.right > W + 1 || pr.top < -1 || pr.bottom > H + 1) o.bad.push('panel off screen');
    if (document.documentElement.scrollWidth > W + 1) o.bad.push('page scrolls sideways');
    for (const b of pn.querySelectorAll('button')) { const r = vis(b); if (!r || b.closest(SKIP) || b.matches(SKIP)) continue;
      if (r.height < 34 && r.width >= 30) { o.bad.push('small button ' + Math.round(r.height) + 'px: ' + (b.textContent || b.className).trim().slice(0, 18)); break; } }
    for (const e of pn.querySelectorAll('b,small,span,button,h2,h3,label,em')) { const r = vis(e); if (!r || e.children.length) continue; const s = getComputedStyle(e);
      if (e.scrollWidth > e.clientWidth + 2 && s.overflowX === 'hidden' && s.textOverflow !== 'ellipsis' && !/\d/.test(s.webkitLineClamp || '')) { o.bad.push('clipped text: ' + e.textContent.trim().slice(0, 18)); break; } }
    if (pn.textContent.includes('โหลดหน้านี้ไม่สำเร็จ')) o.bad.push('render error');
    out.push(o);
  }
  window.__sweep = { W, H, out };
})()
