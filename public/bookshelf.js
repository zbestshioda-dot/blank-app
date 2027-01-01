'use strict';
/* 📚 one shelf for every collection (2 Jan, docs/design/bookshelf.md): "สมุดชีวิต" on the phone opens a wooden shelf with four books on it: Life Book, town book, fish book, medals. Under it one note: the set that is nearest to full.
   Reads only what each book counts itself (lbCats, tbKeys, fbAll, mdSt): no reward, nothing saved. A ribbon = something waits to be claimed. A book taken from here goes back here (BSF.on); every old button still opens its book directly.
   (part of game.js: the server puts this file back at its `//#part bookshelf.js` line) Look = public/css/bookshelf.css, test tools/bookshelf.test.js */
const BSF = { on: 0 }, bsPhone = (fs = '') => ({ tab: 'fish', fs });
// → [{ k, nm, pic, n have, of all, due rewards waiting }]
function bsBooks() {
  const C = lbCats(), sum = i => C.reduce((s, c) => s + c[i], 0), fish = fbAll(), dex = me.fishdex || {}, L = [{ k: 'life', nm: 'สมุดชีวิต', pic: lbI('story'), n: sum(3), of: sum(4), due: C.filter(lbDue).length }];
  if (me.tour && G.tour) L.push({ k: 'tour', nm: 'สมุดเที่ยวเมือง', pic: lbI('stamp'), n: tbKeys().filter(tbHas).length, of: tbKeys().length, due: tbOwed().length });
  L.push({ k: 'fish', nm: 'สมุดปลา', pic: lbI('fish'), n: fish.filter(([id]) => dex[id]).length, of: fish.length, due: (G.fishCol || []).filter(g => !(me.fcol || []).includes(g.id) && fbDone(g, fish, dex)).length });
  L.push({ k: 'medal', nm: 'สมุดเหรียญ', pic: '<img class="lbI" src="assets/nlt/act/trophy.webp?v=3" alt="">', n: G.ach.filter(a => mdSt(a) !== 'lock').length, of: G.ach.length, due: achTodo().length });
  return L;
}
// every set that has begun and is not full yet, the nearest first: { p 0…1, left, nm, pic, m the tap }
function bsNear() {
  const L = [], dex = me.fishdex || {}, add = (n, of, nm, pic, m) => { if (n > 0 && n < of) L.push({ p: n / of, left: of - n, nm, pic, m }); };
  for (const [k, ic, nm, n, of] of lbCats()) if (k !== 'fish') add(n, of, nm, ic, { fn: 'bsOpen', k: 'life', set: { go: k } });   // (fish: kind by kind below)
  for (const K of fbKinds(fbAll())) add(K.L.filter(([id]) => dex[id]).length, K.L.length, K.n, `<img src="${lbFishSrc((K.L.find(([id]) => dex[id]) || K.L[0])[0])}" alt="">`, { fn: 'bsOpen', k: 'fish', set: bsPhone(K.k) });
  if (me.tour && G.tour) for (const [t, ks] of G.tour.rows) add(ks.filter(tbHas).length, ks.length, t, lbI('stamp'), { fn: 'bsOpen', k: 'tour' });
  for (const a of G.ach) if (mdSt(a) === 'lock' && !a.secret && a.n > 1 && (!a.c || a.c === me.career)) add(mdVal(a), a.n, mdName(a), mdDisc(a), { fn: 'bsOpen', k: 'medal', set: { pop: { k: 'medal', id: a.id } } });
  return L.sort((a, b) => b.p - a.p || a.left - b.left);
}
function shelfPanel(p) {
  if (!p.asked) { p.asked = 1; send({ t: 'eggbook' }); send({ t: 'ms', a: 'view' }); }   // secrets found and endings seen: counted in the Life Book
  BSF.on = 0; const near = bsNear()[0], pct = near ? Math.floor(near.p * 100) : 0;
  return `<h2>ชั้นหนังสือ</h2><div class="fk bsf">${fkName('ชั้นหนังสือของฉัน')}<div class="bsS">${bsBooks().map(b => `<button class="bsB ${b.k}${b.n >= b.of ? ' full' : ''}" data-m="${svJ({ fn: 'bsOpen', k: b.k })}"><span class="bsC"><i></i><b>${b.nm}</b><u>${b.pic}</u>${b.due ? '<img class="bsR" src="assets/ui/book/ribbon.webp" alt="">' : ''}</span>
    <span class="bsP"><b>${b.n.toLocaleString()}<small>/${b.of.toLocaleString()}</small></b>${b.due ? `<em>มีรางวัลรอรับ</em>` : `<s><i style="width:${Math.floor(b.n / b.of * 100)}%"></i></s>`}</span></button>`).join('')}</div>
    ${near ? `<button class="bsN" data-m="${svJ(near.m)}"><span class="bsNp">${near.pic}</span><span><small>${pct >= 60 ? 'อีกนิดเดียว' : 'สะสมต่อไหม'}</small><b>${esc(near.nm)}</b><span class="fkBar"><s style="width:${pct}%"></s></span><em>ขาดอีก ${near.left.toLocaleString()}</em></span><i></i></button>` : ''}</div>`;
}
// the way back, in a book that was taken from the shelf
const bsBack = t => BSF.on ? fkTop('ชั้นหนังสือ', { fn: 'openShelf' }, t) : '';
Object.assign(FN, {
  openShelf() { openPanel({ kind: 'shelf' }); },
  bsOpen(m) {
    const set = m.set || {};
    if (m.k === 'life') FN.openLBook(set); else openPanel(m.k === 'fish' ? { kind: 'phone', ...bsPhone(), ...set } : { kind: m.k === 'tour' ? 'tour' : 'achv', ...set });
    BSF.on = 1; refreshPanel(true);
  },
});
