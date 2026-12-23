'use strict';
// 👆 play.js hook for tools/ui_press.js: opens each window and really taps every different button in it (a tap = trusted mouse click), then notes what happened
const fs = require('fs'), path = require('path');
const OUT = process.env.PR_OUT, N = process.env.PR_N, list = JSON.parse(process.env.PR_LIST), MAX = +process.env.PR_MAX || 26;
const SKIP = /ออกจากระบบ|รีเซ็ต|เริ่มใหม่|ลบบัญชี|เปลี่ยนรหัส|เต็มจอ|แนวนอน|Google|Facebook|เฟสบุ๊ค|LINE|English|ภาษา|โหลดใหม่|อัปเดตเลย|เปิดแจ้งเตือน/;   // leaves the page / wipes the test
const STATE = () => {   // what a tap may change
  const vis = e => e && e.getClientRects().length > 0, q = s => [...document.querySelectorAll(s)].filter(vis);
  return { pn: vis(document.querySelector('#panel .sheet')), kind: JSON.stringify(window.__lt.panel() || 0).slice(0, 160), html: document.querySelector('#panelBody').innerHTML.length + '|' + ['#mapCats', '#mapLegend'].map(k => document.querySelector(k)?.innerHTML || '').join('').replace(/\s+/g, '').slice(0, 1500), req: q('#reqs>.req,#reqTop>.req').length, note: q('#notices>.notice').length, oth: q('#dlg,#mg,#mapView,#dailyWrap,#tut,#tradeWin,.hatchPop,.questPop,.catchPop,.kBan,.starPop').length, sent: window.__sent || 0, snd: window.__snd || 0, act: document.activeElement?.tagName, bad: /โหลดหน้านี้ไม่สำเร็จ|undefined|\bNaN\b|\[object/.exec(document.querySelector('#panelBody').textContent)?.[0] || '' };
};
const reset = p => p.evaluate(() => { const L = window.__lt; L.closePanel(); try { L.dialogClose(); } catch { } if (document.querySelector('#msCut:not(.hidden)')) L.msEnd?.(); L.popReset(); document.querySelector('#mapView').classList.add('hidden'); for (const s of ['#mg', '#dailyWrap', '#tut', '#tradeWin', '#hamMenu', '#emoPick']) document.querySelector(s)?.classList.add('hidden'); document.querySelectorAll('.hatchPop,.notice,#hcBox,.shareBox').forEach(e => e.remove()); });
const open = (p, o) => p.evaluate(o => { const L = window.__lt; if (o.kind === '@map') return L.openMap(); if (o.kind === 'player') { const m = L.P.get(L.myId); L.P.set(90001, { ...m, id: 90001, x: m.x + 1, rx: m.rx + 1, name: 'น้องฟ้าใส', c: 'photographer', npc: 0 }); o = { ...o, pid: 90001 }; } const st = L.gmap().stations.find(s => s.type === o.kind || s.id === o.kind); L.openPanel({ ...o, st: st ? st.id : o.kind, ph: 1 }); }, o);
const settle = p => p.evaluate(() => { document.querySelectorAll('#panelBody details:not([open])').forEach(d => { d.open = true; }); for (const a of document.getAnimations()) if (a.effect?.target?.closest?.('#panel,#mapView') && a.effect.getComputedTiming().iterations < 9) try { a.finish(); } catch { } });   // folded parts open, slide-in finished
// every different button (same class + same label shape = one kind: 60 "buy" buttons are tapped once or twice)
const BTN = isMap => { const root = document.querySelector(isMap ? '.mapBox' : '#panel .sheet'), seen = {}, out = []; if (!root) return out;
  [...root.querySelectorAll('button,summary,select,[data-m]')].forEach((e, i) => { const r = e.getBoundingClientRect(); if (r.width < 4 || e.disabled || !e.checkVisibility() || getComputedStyle(e).visibility === 'hidden') return; const t = (e.textContent || '').trim(), k = e.className + '|' + t.replace(/[\d,.]+/g, '#').slice(0, 24), g = (e.dataset.m || '').replace(/:"?[^",}]+"?/g, '').slice(0, 60) + e.className; seen[g] = (seen[g] || 0) + 1; if (seen[g] > 3 || seen[k]) return; seen[k] = 1; out.push({ i, t: t.slice(0, 40), c: e.className, m: (e.dataset.m || '').slice(0, 90) }); }); return out; };
module.exports = async p => {
  const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
  await p.evaluate(() => { const f = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = c => setTimeout(() => f(c), 120); const s = WebSocket.prototype.send; WebSocket.prototype.send = function (d) { if (!/"t":"(ping|p|move|pos)"/.test(String(d))) window.__sent = (window.__sent || 0) + 1; return s.call(this, d); }; window.open = () => null; document.addEventListener('click', e => { if (e.target.closest?.('a[href]')) e.preventDefault(); }, true); });
  const rows = [], t0 = Date.now();
  for (const o of list) {
    const key = o.kind + (o.tab ? ':' + o.tab : ''), isMap = o.kind === '@map'; await reset(p); await open(p, o).catch(() => { }); await p.waitForTimeout(160); await settle(p).catch(() => { });
    let btn = await p.evaluate(BTN, isMap).catch(() => []); const n = btn.length; btn = btn.filter(b => !SKIP.test(b.t)).slice(0, MAX);
    const row = { k: key, n, tapped: 0, dead: [], err: [], bad: [], stack: [] };
    for (const b of btn) {
      await reset(p); await open(p, o).catch(() => { }); await p.waitForTimeout(b.again ? 420 : 70); await settle(p).catch(() => { }); errs.length = 0;
      const at = await p.evaluate(([b, isMap]) => { const root = document.querySelector(isMap ? '.mapBox' : '#panel .sheet'), L = root ? [...root.querySelectorAll('button,summary,select,[data-m]')] : [], e = (L[b.i] && (L[b.i].textContent || '').trim().slice(0, 40) === b.t ? L[b.i] : L.find(x => (x.textContent || '').trim().slice(0, 40) === b.t && x.className === b.c)); if (!e) return null; e.scrollIntoView({ block: 'center', inline: 'center' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); window.__tg = e; return { x, y, ok: !!t && (e.contains(t) || t.contains(e)), by: t ? t.id || t.className : 'off' }; }, [b, isMap]).catch(() => null);
      if (!at) continue; row.tapped++;
      if (!at.ok) { row.dead.push(`${b.t || b.c} ← covered by ${String(at.by).slice(0, 30)}`); continue; }
      const a = await p.evaluate(STATE); await p.mouse.click(at.x, at.y); await p.waitForTimeout(130); const z = await p.evaluate(STATE).catch(() => null); if (!z) { row.err.push(b.t + ': page gone'); break; }
      const ch = ['pn', 'kind', 'html', 'req', 'note', 'oth', 'sent', 'act'].some(k => a[k] !== z[k]);
      if (!ch && !/primary|\bon\b|\bsel\b/.test(b.c)) { const cls = await p.evaluate(() => window.__tg?.className); if (cls === b.c) { if (b.again) row.dead.push((b.t || b.c) + ' ' + b.m); else btn.push({ ...b, again: 1 }); } }   // the tab that is already open does nothing: fine. A silent button gets a second, slower tap: windows ignore taps for their first 300 ms
      if (errs.length) row.err.push(`${b.t || b.c}: ${errs[0]}`); if (z.bad && z.bad !== a.bad) row.bad.push(`${b.t}: "${z.bad}"`); if (z.req > 1 || z.oth > 2) row.stack.push(`${b.t}: ${z.req} asks, ${z.oth} layers`);
    }
    rows.push(row); fs.writeFileSync(path.join(OUT, `press_${N}.json`), JSON.stringify(rows));
  }
  console.log('press', N, Math.round((Date.now() - t0) / 1000) + 's');
};
