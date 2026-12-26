// 📖 fish book: every species with its sprite; ones you have not caught yet are dark silhouettes
function fishBook() {
  const all = Object.entries(G.items).filter(([, it]) => it.kind === 'fish' && it.rar && it.spr).sort((a, b) => a[1].rar - b[1].rar || a[1].base - b[1].base);
  const dex = me.fishdex || {}, got = all.filter(([id]) => dex[id]).length;
  const cell = ([id, it]) => `<div class="fbook ${dex[id] ? 'got' : ''} r${it.rar}" title="${dex[id] ? esc(it.name) : ''}"><img class="fspr" src="${lbFishSrc(id)}" alt="" loading="lazy"><small>${it.set ? (fcKnown(id) ? fcWhen(it) + ' ' : '') : it.hr ? `🌙${String(it.hr[0]).padStart(2, '0')}–${String(it.hr[1]).padStart(2, '0')} ` : it.tod ? (it.tod === 'n' ? '🌙' : '☀️') : ''}${dex[id] ? esc(it.name) : '???'}</small>${dex[id] ? `<em>x${dex[id]}</em>` : ''}${me.frec?.[id] ? `<em class="kg">⚖️${me.frec[id].toFixed(2)}</em>` : ''}</div>`;
  const part = (g, head) => `<div class="fbookH">${head} <small>${g.filter(([id]) => dex[id]).length}/${g.length}</small></div><div class="fbookGrid">${g.map(cell).join('')}</div>`, day = all.filter(([, it]) => !it.set);
  const cells = Object.entries(G.fishSets).map(([k, S]) => part(all.filter(([, it]) => it.set === k), `<b>${S.icon} ${S.name}</b>`)).join('') + [...new Set(day.map(([, it]) => it.rar))].map(r => { const g = day.filter(([, it]) => it.rar === r); return `<div class="fbookH"><span class="rtag r${r}">${G.fishRarity[r] || RAR[r]}</span> <small>${g.filter(([id]) => dex[id]).length}/${g.length}</small></div><div class="fbookGrid">${g.map(cell).join('')}</div>`; }).join('');
  return `<div class="secT" style="margin-top:14px">📖 สมุดภาพปลา ${got}/${all.length}</div>
    <div class="sub">${[1, 2, 3, 4, 5, 6].map(r => `<span class="rtag r${r}">${G.fishRarity[r]}</span>`).join('')} · ยิ่งหายากยิ่งราคาดี · เบ็ดที่ดีขึ้นทำให้ปลาหายากกินเบ็ดบ่อยขึ้น</div>
    <div class="grid2" style="margin-top:8px">${B('📜 สถิติปลาของเมือง', { fn: 'fishRecs' })}${B('🏆 แข่งตกปลา', { fn: 'open', kind: 'fishcomp' })}${B('ตู้ปลาที่บ้าน', { fn: 'open', kind: 'phone', set: { tab: 'aq' } })}</div><div class="secT" style="margin-top:10px">🏆 เป้าสะสมปลา (ได้เพชร)</div><div class="list">${fishGoals(all, dex)}</div>${cells}`;
}
// 🎰 casino panels: the cashier (rules + today's tally) and four games. Results come from the server; the client only animates.
let czBetV = 100, czLast = {}, czAnim = 0;
const CZ_ICON = { cherry: 'ci_cherry', lemon: 'ci_lemon', bell: 'ci_bell', bar: 'ci_bar', seven: 'ci_seven', diamond: 'ci_diamond', star: 'ci_star' };
const DICE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'], CARD = c => ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'][c] || '?';
function czMsg(m) {
  czLast[m.g] = m; if (m.g === 'bj') { if (m.bj?.done) FX.play(m.bj.win > m.bj.bet ? 'levelup' : m.bj.win ? 'click' : 'chime'); return refreshPanel(true); }
  czAnim = performance.now() + (m.g === 'roul' ? 1600 : 1000); FX.play('click');
  const iv = setInterval(() => { refreshPanel(true); if (performance.now() > czAnim) { clearInterval(iv); FX.play(m.win > m.bet ? 'levelup' : m.win ? 'click' : 'chime'); if (m.win) toast(`🎉 ได้ ${money(m.win)}!`, '🎰'); refreshPanel(true); } }, 90);
}
function czBets() {
  const C = G.casino; return `<div class="czBets">${[10, 50, 100, 500, 1000, 5000].filter(v => v >= C.min && v <= C.max).map(v => B(money(v), { fn: 'czBet', v }, czBetV === v ? 'primary' : me.money < v ? 'czPoor' : '')).join('')}</div>${me.money < czBetV ? `<div class="sub" style="text-align:center">💵 คาสิโนใช้เงินสดเท่านั้น · มีเงินสด ${money(me.money)} · ถอนจากธนาคารก่อนนะ</div>` : ''}<div class="czOwn"><input id="czOwn" type="number" inputmode="numeric" min="${C.min}" max="${C.max}" placeholder="ใส่จำนวนเอง ${money(C.min)}–${money(C.max)}">${B('ตั้งเดิมพัน', { fn: 'czOwn' })}</div>`;   // 🐞 bug report 18 Dec: "can only pick 100" → type any amount too   // 🐞 bets above your cash were greyed out with no reason (bug report 15 Dec): tap tells why
}
function czHtml(k, st) {
  const C = G.casino, net = me.czNet || 0, spin = performance.now() < czAnim, L = czLast[k];
  const tally = `<div class="sub">เงินในมือ <b>${money(me.money)}</b> · วันนี้${net >= 0 ? 'ได้' : 'เสีย'} <b style="color:${net >= 0 ? 'var(--ok)' : 'var(--bad)'}">${money(Math.abs(net))}</b> (ขาดทุนได้ไม่เกิน ${money(C.dayLoss)}/วัน)</div>`;
  if (k === 'casino') {
    const go = (id, l) => B(l, { fn: 'czGo', st: id }, 'primary');
    return `<h2>🎰 คาสิโน Lifetown</h2>${tally}<div class="jobbox">เล่นด้วยเงินในเกมเท่านั้น (ไม่ใช้เพชร ไม่แลกเป็นเงินจริง) · แทงครั้งละ ${money(C.min)}–${money(C.max)} · ได้เกิน ${money(C.announce)} ประกาศทั้งเมือง!</div>
      <div class="grid2">${go('cz_slots', '🎰 สล็อต')}${go('cz_hilot', '🎲 ไฮโล')}${go('cz_roul', '🎡 รูเล็ต')}${go('cz_bjt', '🃏 แบล็กแจ็ก')}</div>
      <div class="sub" style="margin-top:8px">เดินไปที่โต๊ะ/ตู้แล้วกดปุ่มใช้งานก็เล่นได้เหมือนกัน · เล่นแต่พอดี เจ้ามือได้เปรียบเสมอนะ 😉</div>`;
  }
  if (k === 'slot') {
    const r = spin ? [0, 1, 2].map(() => C.sym[Math.floor(Math.random() * C.sym.length)][0]) : L?.r || ['seven', 'seven', 'seven'];
    const res = !spin && L ? (L.win ? `<div class="czWin">🎉 ${L.mul}x · ได้ ${money(L.win)}</div>` : '<div class="czLose">ไม่เข้า ลองอีกที!</div>') : '<div class="czLose">&nbsp;</div>';
    const pays = Object.entries(C.P3).reverse().map(([k3, v]) => `<span><canvas class="fspr" data-spr="${CZ_ICON[k3]}" width="18" height="18"></canvas>x3 = ${v}x · x2 = ${C.P2[k3]}x</span>`).join('');
    return `<h2>🎰 สล็อตแมชชีน</h2>${tally}<div class="czReels">${r.map(x => `<div><canvas class="fspr" data-spr="${CZ_ICON[x]}" width="64" height="64"></canvas></div>`).join('')}</div>${res}
      ${czBets()}${B(spin ? '⏳ กำลังหมุน...' : `🎰 หมุน (${money(czBetV)})`, { t: 'act', st, a: 'spin', bet: czBetV }, 'primary big', spin || me.money < czBetV)}
      <details class="sub"><summary>อัตราจ่าย (คิดจากเงินที่แทง)</summary><div class="czPays">${pays}</div><small>สองช่องแรกเหมือนกัน = x2 · สามช่องเหมือนกัน = x3</small></details>`;
  }
  if (k === 'hilo') {
    const d = spin ? [1, 2, 3].map(() => 1 + Math.floor(Math.random() * 6)) : L?.d || [6, 6, 6], sum = d.reduce((t, x) => t + x, 0);
    const res = !spin && L ? (L.win ? `<div class="czWin">🎉 ${L.sum} แต้ม · ได้ ${money(L.win)}</div>` : `<div class="czLose">${L.sum} แต้ม${L.d[0] === L.d[1] && L.d[1] === L.d[2] ? ' (ตอง!)' : ''} · ไม่เข้า</div>`) : '<div class="czLose">&nbsp;</div>';
    const P = (pick, l) => B(l, { t: 'act', st, a: 'roll', bet: czBetV, pick }, '', spin || me.money < czBetV);
    return `<h2>🎲 ไฮโล</h2>${tally}<div class="czDice">${d.map(x => `<span>${DICE[x]}</span>`).join('')}</div>${spin ? '<div class="czLose">เขย่า...</div>' : res}${czBets()}
      <div class="grid2">${P('hi', `⬆️ สูง 11–17 (x${C.hilo.hl})`)}${P('lo', `⬇️ ต่ำ 4–10 (x${C.hilo.hl})`)}${P('eleven', `🎯 11 ไฮโล (x${C.hilo.eleven})`)}${P('triple', `🔥 ตอง (x${C.hilo.triple})`)}</div>
      <div class="czNums">${[1, 2, 3, 4, 5, 6].map(n => P('n' + n, `${DICE[n]} ${n}`)).join('')}</div><div class="sub">ทายเลข: ออก 1 ลูก x2 · 2 ลูก x3 · 3 ลูก x4 · ออกตองแทงสูง/ต่ำเสีย</div>`;
  }
  if (k === 'roul') {
    const n = spin ? Math.floor(Math.random() * 37) : L?.n ?? 0, red = C.red.includes(n);
    const res = !spin && L ? (L.win ? `<div class="czWin">🎉 ออก ${L.n} · ได้ ${money(L.win)}</div>` : `<div class="czLose">ออก ${L.n} · ไม่เข้า</div>`) : '<div class="czLose">&nbsp;</div>';
    const P = (pick, l, c = '') => B(l, { t: 'act', st, a: 'spin', bet: czBetV, pick: String(pick) }, c, spin || me.money < czBetV);
    return `<h2>🎡 รูเล็ต</h2>${tally}<div class="czBall ${n === 0 ? 'g' : red ? 'r' : 'b'}">${n}</div>${spin ? '<div class="czLose">ลูกกำลังหมุน...</div>' : res}${czBets()}
      <div class="grid2">${P('red', '🔴 แดง (x2)')}${P('black', '⚫ ดำ (x2)')}${P('odd', 'คี่ (x2)')}${P('even', 'คู่ (x2)')}${P('low', '1–18 (x2)')}${P('high', '19–36 (x2)')}</div>
      <details class="prefGroup"><summary>แทงเลขเดี่ยว (x36)</summary><div class="czGrid">${Array.from({ length: 37 }, (_, i) => P(i, i, i === 0 ? 'czG' : C.red.includes(i) ? 'czR' : 'czK')).join('')}</div></details>`;
  }
  if (k === 'bj') {
    const b = L?.bj, hand = (cs, v, lab) => `<div class="czHand"><small>${lab}${v != null ? ` · ${v} แต้ม` : ''}</small><div>${cs.map((c, i) => c ? `<span class="czCard ${(c + i) % 2 ? 'r' : ''}">${CARD(c)}${'♠♥♦♣'[(c + i) % 4]}</span>` : '<span class="czCard back">🂠</span>').join('')}</div></div>`;
    const R = { bj: '🎉 แบล็กแจ็ก! (x2.5)', win: '🎉 ชนะ!', push: '🤝 เสมอ ได้เงินคืน', lose: '😢 เจ้ามือชนะ', bust: '💥 เกิน 21 แพ้' };
    let body = '';
    if (b) body = hand(b.d, b.dv, '🧑‍💼 เจ้ามือ') + hand(b.p, b.pv, '🙋 คุณ') + (b.done ? `<div class="${b.win > 0 ? 'czWin' : 'czLose'}">${R[b.res] || ''}${b.win ? ` · ได้ ${money(b.win)}` : ''}</div>` : '');
    const acts = b && !b.done ? `<div class="grid2">${B('➕ จั่ว', { t: 'act', st, a: 'hit' }, 'primary')}${B('✋ พอ', { t: 'act', st, a: 'stand' }, 'good')}${b.p.length === 2 ? B(`💰 ดับเบิล (+${money(b.bet)})`, { t: 'act', st, a: 'double' }, '', me.money < b.bet) : ''}</div>`
      : `${czBets()}${B(`🃏 แจกไพ่ (${money(czBetV)})`, { t: 'act', st, a: 'deal', bet: czBetV }, 'primary big', me.money < czBetV)}`;
    return `<h2>🃏 แบล็กแจ็ก</h2>${tally}${body || '<div class="sub">ได้แต้มใกล้ 21 ที่สุดโดยไม่เกิน ชนะเจ้ามือได้ x2 · ไพ่ 2 ใบแรกได้ 21 (แบล็กแจ็ก) x2.5 · เจ้ามือจั่วจนถึง 17</div>'}${acts}`;
  }
  return '';
}