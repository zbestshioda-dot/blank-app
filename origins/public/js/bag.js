// The bar along the bottom (8 places x 3 rows, short cuts into the bag) and the bag's window above it. Rules in rules.js, what a thing does in game.js.
const Bag = (() => {
  const $ = i => document.getElementById(i), [N, ROWS] = D.BAR, B = { open: 0 }; const set = (i, h) => { const e = $(i); if (e.was !== h) e.innerHTML = e.was = h; }; let row = 0, sel = null, drag = null;
  const P = () => Game.s.p, count = k => Rules.thing(k).kind === 'weapon' ? 1 : P().got[k] || 0, held = k => P().hold ? P().hold === k : D.SWORDS[P().sword].name === k;
  const label = k => Rules.base(k) + '★'.repeat(Rules.stars(k)), face = (k, n) => `${Game.icon(k)}${n > 1 || n === 0 ? `<b>${n}</b>` : ''}`;
  B.label = label;
  const cell = (k, attr, n, cls = '') => `<button ${attr} data-item="${k || ''}" class="${cls}" ${k ? `aria-label="${label(k)}"` : 'aria-label="ช่องว่าง"'}>${k ? face(k, n) : ''}</button>`;
  B.draw = () => {
    if (!Game.s.p || drag) return; const p = P(), used = Rules.slots(p.got), all = D.BAGS[p.bag].n;
    set('slots', Array.from({ length: N }, (_, i) => { const at = row * N + i, k = p.bar[at]; return cell(k, `data-slot="${at}"`, k ? count(k) : 1, `${k && held(k) && !B.open ? 'in' : ''} ${k && !count(k) ? 'none' : ''} ${B.open && k && k === sel ? 'in' : ''}`); }).join(''));
    $('bagn').textContent = `${used}/${all}`; $('bagb').className = used >= all ? 'full' : used >= all - 3 ? 'near' : ''; $('rowb').textContent = `แถบ ${row + 1}/${ROWS}`;
    if (B.open) sheet();
  };
  // every stack is a place of its own; swords you own stand after them and take no place
  function sheet() {
    const p = P(), L = []; for (const [k, n] of Object.entries(p.got)) for (let q = n; q > 0; q -= D.STACK) L.push([k, Math.min(q, D.STACK)]);
    const own = p.own.filter(k => Rules.thing(k).kind === 'weapon'), size = Math.max(D.BAGS[p.bag].n, L.length); if (sel && !count(sel)) sel = null;
    set('bagg', [...L.map(([k, n]) => cell(k, 'data-in', n, k === sel ? 'in' : '')), ...Array.from({ length: size - L.length }, () => cell('', 'data-in', 1)), ...own.map(k => cell(k, 'data-in', 1, 'own' + (k === sel ? ' in' : '')))].join(''));
    const t = sel && Rules.thing(sel), on = sel && p.bar.includes(sel), full = sel && p.bar.filter(Boolean).length >= N * ROWS;
    $('bagi').innerHTML = !t ? `<h2>${D.BAGS[p.bag].name}</h2><p>แตะของเพื่อดูว่าใช้ทำอะไร<br>ลากของลงแถบด้านล่างได้เลย</p><button data-do="close">ปิด</button>` : `<h2>${label(sel)}</h2><p>${about(sel)}</p>${Rules.usable(sel) ? `<button data-do="use" class="y">${t.kind === 'weapon' ? 'ถือ' : t.kind === 'med' ? 'ใช้เลย' : 'กินเลย'}</button>${on ? '<button data-do="off">เอาออกจากแถบ</button>' : full ? '' : '<button data-do="on">ใส่แถบ</button>'}` : ''}<button data-do="close">ปิด</button>`;
  }
  // one or two short lines: what it does, what it is for, where more comes from
  const about = B.about = k => { const t = Rules.thing(k), b = Rules.base(k), to = [...Object.entries(D.MAKE).filter(a => a[1][b]).map(a => a[0]), ...Object.entries(D.THINGS).filter(a => a[1].need?.[b]).map(a => a[0])];
    return [t.note, t.kind === 'food' && `อยู่ได้ ${D.FOOD.mins[Rules.stars(k) - 1]} นาที`, to.length && 'ใช้ทำ ' + to.join(' · '), !to.length && t.kind === 'part' && 'เอาไปขายได้', t.from && 'หาได้จาก ' + t.from, t.sell && `ขายได้ ${t.sell} เบี้ย`].filter(Boolean).join('<br>'); };
  B.flip = () => { if (Home.open || !Game.s.p || !B.open && !['play', 'yard'].includes(Game.s.state)) return; B.open = B.open ? 0 : 1; sel = null; $('bagw').hidden = !B.open; document.body.classList.toggle('bagon', !!B.open); if (!B.open) Game.keep(); B.draw(); Sound.play('part'); };
  B.tap = i => { const at = row * N + i, k = P()?.bar[at]; if (!k) return; if (B.open) { sel = k; return B.draw(); } if (['play', 'yard'].includes(Game.s.state)) { Sound.wake(); Game.hold(k); B.draw(); } };
  const turn = d => { row = (row + d + ROWS) % ROWS; B.draw(); };
  const put = (k, to, from) => { const b = P().bar; for (let i = 0; i < N * ROWS; i++) if (i !== to && b[i] === k) b[i] = from === i ? b[to] || null : null; b[to] = k; Sound.play('part'); Game.keep(); };
  B.start = () => {
    for (const [i, f] of [['bagb', () => B.flip()], ['rowb', () => turn(1)]]) { $(i).onpointerdown = e => { e.preventDefault(); Sound.wake(); f(); }; $(i).onclick = e => { if (!e.detail) f(); }; }      // at the touch: phones swallow the click right after a long hold; detail 0 = Enter on a keyboard
    $('bagi').onclick = e => { const d = e.target.dataset.do; if (!d) return; if (d === 'close') return B.flip(); const k = sel; if (d === 'use') { if (Rules.thing(k).kind === 'weapon') Game.hold(k); else { B.flip(); Game.use(k); return; } } else if (d === 'on') put(k, P().bar.findIndex((v, i) => !v) < 0 ? P().bar.length : P().bar.findIndex(v => !v)); else P().bar[P().bar.indexOf(k)] = null; Game.keep(); B.draw(); };
    addEventListener('wheel', e => { if (!Home.open) turn(e.deltaY > 0 ? 1 : -1); }, { passive: true });
    // a finger on a place: a tap takes it, up or down turns the row, a drag (held a moment, or at once while the bag is open) carries it
    let d = null; const lift = () => { if (!d?.k) return; drag = d; d.g = document.createElement('div'); d.g.id = 'ghost'; d.g.innerHTML = Game.icon(d.k); document.body.append(d.g); move(d); }, move = q => { d.g.style.transform = `translate(${q.x}px,${q.y}px)`; };
    const down = e => { const b = e.target.closest('[data-item]'); if (!b || d) return; e.preventDefault(); d = { id: e.pointerId, k: b.dataset.item, slot: b.dataset.slot === undefined ? null : +b.dataset.slot, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }; try { e.currentTarget.setPointerCapture(d.id); } catch { } if (d.k && !B.open) d.w = setTimeout(lift, 300); };
    const go = e => { if (!d || e.pointerId !== d.id) return; d.x = e.clientX; d.y = e.clientY; if (d.g) return move(d); const far = Math.hypot(d.x - d.x0, d.y - d.y0); if (far < 9) return; clearTimeout(d.w); if (B.open && d.k && Rules.usable(d.k)) lift(); };
    const up = e => { if (!d || e.pointerId !== d.id) return; clearTimeout(d.w); const q = d; d = drag = null; if (q.g) { q.g.remove(); const to = document.elementFromPoint(q.x, q.y)?.closest('[data-slot]'); if (e.type === 'pointerup') { if (to) put(q.k, +to.dataset.slot, q.slot); else if (q.slot !== null && Math.hypot(q.x - q.x0, q.y - q.y0) > 40) P().bar[q.slot] = null; } Game.keep(); return B.draw(); }
      const dy = q.y - q.y0; if (q.slot !== null && Math.abs(dy) > 18) return turn(dy < 0 ? 1 : -1); if (Math.hypot(q.x - q.x0, dy) > 14 || e.type !== 'pointerup') return; if (q.slot !== null) B.tap(q.slot % N); else { sel = q.k || null; B.draw(); } };
    for (const i of ['slots', 'bagg']) { const el = $(i); el.onpointerdown = down; el.onpointermove = go; el.onpointerup = el.onpointercancel = up; }
  };
  return B;
})();
