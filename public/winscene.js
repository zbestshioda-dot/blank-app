'use strict';
/* 🎭 every plain window gets a place of its own (2 Jan, user: the whole game, pretty and easy): a strip of the real place with who works there and what they say, or the thing itself.
   owDress (panels.js) asks owHero by window kind; windows that had only rows of text are card pages here: casino, bar, karaoke, arcade, claw, auras, benches. (part of game.js: `//#part winscene.js`; looks = css/winscene.css) */
// kind: [backdrop, portrait, who, what they say, the thing (assets/…) instead of a portrait]. Backdrop: s: a shift scene, c: a pixel scene, else a file in assets/
const OWS = {
  bed: ['s:doctor'], hbed: ['s:shaman', , , , 'indoor/cs_bed_thai'], cbed: ['s:shaman', , , , 'indoor/cs_bed_thai'], hbox: ['s:merchant', , , , 'indoor/x_storage'], hstair: ['s:teacher'], shabu: ['social/pot_bg'],
  celev: ['s:office', , , , 'indoor/cl_elev'], chair: ['s:office'], ranch: ['hen_bg', 'thung', 'ลุงทุ่ง', 'ให้อาหารแล้วรอแป๊บเดียว เดี๋ยวก็ได้เก็บของแล้ว'], rider: ['s:rider'], merit: ['ms/ch5_temple'], wpray: ['s:monk', 'yen', 'หลวงพ่อเย็น', 'เข้ามากราบพระก่อนเถิดโยม'],
  lk: ['ms/ch5_temple'], lksky: ['c:5'], nightmkt: ['social/pot_bg'], eggbook: ['s:detective', 'det', 'ผู้กองเดช', 'เมืองนี้มีความลับซ่อนอยู่ ลองสังเกตดีๆ'], detcase: ['s:detective', 'det', 'ผู้กองเดช', 'มีคดีใหม่เมื่อไร มารับได้ที่หอสมุด'], shadow: ['s:detective', 'det', 'ผู้กองเดช', 'จดหมายพวกนี้มีอะไรแปลกๆ อยู่นะ'],
  shamanjoin: ['s:shaman', 'shaman', 'หมอผีสายดำ', 'ฮึ... ความดีเจ้าติดลบถึงก้นบึ้งแล้ว ข้าเห็นแววเจ้า มาเป็นศิษย์ข้าไหม'], caseend: ['s:detective', 'det', 'ผู้กองเดช', 'นี่คือเฉลยทั้งหมดของคดีนี้'], utbook: ['s:undertaker'], cem: ['s:undertaker'], jailwork: ['s:thug'], ride: ['c:0'], fairgame: ['social/pot_bg'], n3: ['c:11'], tguide: ['c:0'], estate: ['c:0'], condo: ['s:teacher'], fishclub: ['c:2'], pier: ['c:2'], ghostw: ['s:brahmin'], fortune: ['s:shaman'], xmasshow: ['c:3'], help: ['c:0', 'fah', 'พี่ฟ้า', 'อยากรู้เรื่องไหน เลื่อนดูได้เลยจ้ะ'], obhelp: ['c:0', 'fah', 'พี่ฟ้า', 'แตะค้างที่ปุ่มบนจอ ก็ดูคำอธิบายได้เหมือนกันนะ'],
  myhome: ['c:0'], door: ['c:0'], gate: ['c:0'], yfield: ['hen_bg'], yzone: ['hen_bg'], seat: ['c:0'],
};
const OW_CASE = { detcase: 'เก็บเบาะแสให้ครบ แล้วฟังว่าใครพูดไม่ตรงกับหลักฐาน', shadow: 'เงาลงมือเร็ว ถอดรหัสให้ทันนะ' };   // while a case is open
const owBg = b => b.startsWith('s:') ? sftUrl(b.slice(2) + '_bg') : b.startsWith('c:') ? `assets/scene/${b.slice(2)}.webp` : `assets/${b}.webp?v=1`;
const owStrip = (bg, in_, c = '') => `<div class="poS owS${/^c:/.test(bg) ? ' px' : ''} ${c}" style="--bg:url(${owBg(bg)})">${in_}</div>`;
// stf = who stands at this place (STAFF_AT): their portrait and their words, a tap talks to them; ic = the picture of the title for a place without anybody
function owHero(kind, stf, ic) {
  const o = OWS[kind]; if (!o) return ''; const [bg, pk0, nm0, say1, pic] = o, say0 = (kind === 'detcase' ? me.case : kind === 'shadow' && me.sh) ? OW_CASE[kind] : say1, pk = stf && picOf(stf.name) || pk0, t = stf ? ` data-m="${svJ({ fn: 'svTalk', st: panel.st })}"` : '';
  if (pk && TACHIE.has(pk)) return owStrip(bg, `<img src="${tcSrc(pk, 'h')}" alt="" draggable="false"><p${t}><b>${esc(stf ? stf.name.replace(/\s*\(.*$/, '') : nm0)}</b>${esc((stf ? stf.line(me) : say0).trim())}</p>${stf && TTS_ON && FX.opts.voice ? `<button class="ttsBtn" data-tts="${esc(stf.line(me))}" data-who="${stf.id}" aria-label="ฟังเสียง">🔊</button>` : ''}`);
  return pic ? owStrip(bg, `<img class="th" src="assets/${pic}.webp" alt="" draggable="false">`, 'sm') : ic ? owStrip(bg, `<i class="owI">${ic}</i>`, 'sm') : '';
}
// one waiting picture (the words in OW_WAIT = 'กำลัง' + 'โหลด', 'เปิด', 'เดินไป' or 'จุดคบ', written as codes so lang_missing does not take the rule for a text) for every window that first asks the server (they showed one grey line on an empty page)
const OW_WAIT = /<(p|div) class="(?:fkNo|sub|gstN|psN|lwNo|wkN|tcN|ckN|psNo)">\u0e01\u0e33\u0e25\u0e31\u0e07(?:\u0e42\u0e2b\u0e25\u0e14|\u0e40\u0e1b\u0e34\u0e14|\u0e40\u0e14\u0e34\u0e19\u0e44\u0e1b|\u0e08\u0e38\u0e14\u0e04\u0e1a)[^<]{0,16}<\/\1>/g, OW_LOAD = `<div class="owW"><img src="${tcSrc('fah', 'h')}" alt="" draggable="false"><i></i><i></i><i></i><small>รอแป๊บนะ กำลังหยิบมาให้</small></div>`;
// a page with little on it is as high as what is on it (pages with tabs keep their height: the tabs must not move under the finger)
function owFit(body) {
  const f = body.querySelector('.fk:not(.auto)'), sh = body.closest('.sheet'), l = f?.lastElementChild; if (!l || f.querySelector('.fkTabs,.owW') || f.matches('.ow')) return;
  if (l.getBoundingClientRect().bottom - f.getBoundingClientRect().top < innerHeight * .74) { f.classList.add('auto', 'fit'); sh?.classList.add('shFkA', 'shOw'); }
}
// a card of the card pages: picture, name, a line, its button
const wsCard = (pic, n, s, btn, c = '') => `<div class="wsC ${c}"><span>${pic}</span><b>${n}</b><small>${s}</small>${btn}</div>`;
const wsPic = f => `<img src="assets/${f}.webp" alt="" draggable="false">`;
// ---- 🎰 the casino: one felt table, the four games a tap apart, the chips always in reach
const CZ_TAB = [['slot', 'cz_slots', 'สล็อต'], ['hilo', 'cz_hilot', 'ไฮโล'], ['roul', 'cz_roul', 'รูเล็ต'], ['bj', 'cz_bjt', 'แบล็กแจ็ก']];
const czStay = st => { const m = P.get(myId), s = CZ_TAB.some(t => t[1] === st) && STN(st); return s && m && Math.hypot(m.x - s.x, m.y - s.y) < 14; };   // the tables stay open anywhere in the casino (a window of a place closes when you leave the place, so the tabs closed at once)
const czPage = (k, top, low) => `<h2>คาสิโน</h2><div class="fk auto cz">${fkTabBar(CZ_TAB.map(([t, s, l]) => [t, '', l, { fn: 'czGo', st: s }]), k)}<div class="cnF">${top}</div><div class="cnL">${low}</div></div>`;
const czTally = () => { const n = me.czNet || 0; return `<div class="cnT"><span>${fkCoin(Math.floor(me.money))}</span><span class="${n >= 0 ? 'up' : 'dn'}">วันนี้${n >= 0 ? 'ได้' : 'เสีย'} ${Math.abs(n).toLocaleString('en-US')}</span></div>`; };
function czChips() {
  const C = G.casino, L = [10, 50, 100, 500, 1000, 5000].filter(v => v >= C.min && v <= C.max), own = !L.includes(czBetV);
  return `<div class="cnC">${L.map((v, i) => `<button class="c${i}${czBetV === v ? ' on' : ''}${me.money < v ? ' czPoor' : ''}" data-m="${svJ({ fn: 'czBet', v })}" aria-label="เดิมพัน ${v}"><b>${v >= 1000 ? v / 1000 + 'K' : v}</b></button>`).join('')}</div>
    <div class="czOwn"><input id="czOwn" type="number" inputmode="numeric" min="${C.min}" max="${C.max}" placeholder="${own ? `เดิมพัน ${money(czBetV)}` : `ใส่เอง ${money(C.min)}–${money(C.max)}`}">${B('ใช้จำนวนนี้', { fn: 'czOwn' })}</div>${me.money < czBetV ? '<p class="cnNo">เงินสดไม่พอ ถอนจากธนาคารก่อนนะ</p>' : ''}`;
}
const czRes = (spin, L, lose) => `<p class="cnR${!spin && L?.win ? ' win' : ''}">${spin || !L ? '' : L.win ? `ได้ ${money(L.win)}` : lose}</p>`;
function czHtml(k, st) {
  const C = G.casino, spin = performance.now() < czAnim, L = czLast[k], off = spin || me.money < czBetV, foot = `<p class="fkTip">เงินในเกมเท่านั้น เสียได้ไม่เกินวันละ ${money(C.dayLoss)} เล่นแต่พอดีนะ</p>`;
  const P = a => (pick, l, s = '', c = '') => `<button class="cnP ${c}" data-m="${svJ({ t: 'act', st, a, bet: czBetV, pick: String(pick) })}" ${off ? 'disabled' : ''}><b>${l}</b>${s ? `<small>${s}</small>` : ''}</button>`;
  if (k === 'casino') return `<h2>คาสิโน Lifetown</h2><div class="fk auto cz">${fkName('คาสิโน Lifetown')}<div class="cnF hub">${czTally()}<div class="cnH">${[['cz_slots', 'cz_slot3', 'สล็อต', `สูงสุด ${C.P3.star} เท่า`], ['cz_hilot', 'cz_hilo', 'ไฮโล', 'ทายแต้มลูกเต๋า'], ['cz_roul', 'cz_roulette', 'รูเล็ต', 'เลขเดียวได้ 36 เท่า'], ['cz_bjt', 'cz_bj', 'แบล็กแจ็ก', 'ใกล้ 21 กว่าเจ้ามือ']].map(([s, p, n, d]) => `<button data-m="${svJ({ fn: 'czGo', st: s })}">${wsPic('bld/' + p)}<b>${n}</b><small>${d}</small></button>`).join('')}</div></div><div class="cnL">${foot}</div></div>`;
  if (k === 'slot') {
    const r = spin ? [0, 1, 2].map(() => C.sym[Math.floor(Math.random() * C.sym.length)][0]) : L?.r || ['seven', 'seven', 'seven'], ic = (x, w) => `<canvas class="fspr" data-spr="${CZ_ICON[x]}" width="${w}" height="${w}"></canvas>`;
    return czPage(k, `${czTally()}<div class="cnRl${spin ? ' go' : ''}">${r.map(x => `<div>${ic(x, 64)}</div>`).join('')}</div>${czRes(spin, L, 'ไม่เข้า ลองอีกที')}`,
      `${czChips()}<div class="fkBt">${B(spin ? 'กำลังหมุน...' : `หมุน ${money(czBetV)}`, { t: 'act', st, a: 'spin', bet: czBetV }, 'primary', off)}</div><details class="cnD"><summary>เข้าแบบไหนได้กี่เท่า</summary><div class="cnY">${Object.entries(C.P3).reverse().map(([x, v]) => `<span>${ic(x, 26)}<b>3 ช่อง ${v} เท่า</b><small>2 ช่องแรก ${C.P2[x]} เท่า</small></span>`).join('')}</div></details>${foot}`);
  }
  if (k === 'hilo') {
    const d = spin ? [1, 2, 3].map(() => 1 + Math.floor(Math.random() * 6)) : L?.d || [6, 5, 4], die = (n, c = '') => `<i class="cnDi d${n} ${c}">${'<s></s>'.repeat(n)}</i>`, p = P('roll'), tri = L && L.d[0] === L.d[1] && L.d[1] === L.d[2];
    return czPage(k, `${czTally()}<div class="cnDs${spin ? ' go' : ''}">${d.map(x => die(x)).join('')}</div>${spin ? '<p class="cnR">เขย่า...</p>' : L ? `<p class="cnR${L.win ? ' win' : ''}">${L.sum} แต้ม${tri ? ' ตอง' : ''} · ${L.win ? `ได้ ${money(L.win)}` : 'ไม่เข้า'}</p>` : '<p class="cnR">เลือกเดิมพัน แล้วแตะช่องที่ทาย</p>'}`,
      `${czChips()}<div class="cnG2">${p('lo', 'ต่ำ', `4–10 · ${C.hilo.hl} เท่า`, 'b')}${p('hi', 'สูง', `11–17 · ${C.hilo.hl} เท่า`, 'r')}${p('eleven', '11 ไฮโล', `${C.hilo.eleven} เท่า`)}${p('triple', 'ตอง', `${C.hilo.triple} เท่า`)}</div><div class="cnG6">${[1, 2, 3, 4, 5, 6].map(n => p('n' + n, die(n, 'sm'))).join('')}</div><p class="fkTip">ทายเลข ออก 1 ลูกได้ 2 เท่า 2 ลูก 3 เท่า 3 ลูก 4 เท่า ถ้าออกตอง สูงกับต่ำเสีย</p>${foot}`);
  }
  if (k === 'roul') {
    const n = spin ? Math.floor(Math.random() * 37) : L?.n ?? 0, red = C.red.includes(n), p = P('spin');
    return czPage(k, `${czTally()}<div class="cnWh${spin ? ' go' : ''}"><i class="${n === 0 ? 'g' : red ? 'r' : 'b'}">${n}</i></div>${spin ? '<p class="cnR">ลูกกำลังหมุน...</p>' : L ? `<p class="cnR${L.win ? ' win' : ''}">ออก ${L.n} · ${L.win ? `ได้ ${money(L.win)}` : 'ไม่เข้า'}</p>` : '<p class="cnR">เลือกเดิมพัน แล้วแตะช่องที่ทาย</p>'}`,
      `${czChips()}<div class="cnG2">${p('red', 'แดง', '2 เท่า', 'r')}${p('black', 'ดำ', '2 เท่า', 'b')}${p('odd', 'คี่', '2 เท่า')}${p('even', 'คู่', '2 เท่า')}${p('low', '1–18', '2 เท่า')}${p('high', '19–36', '2 เท่า')}</div><details class="cnD"><summary>แทงเลขเดียว ได้ 36 เท่า</summary><div class="cnN">${Array.from({ length: 37 }, (_, i) => p(i, i, '', i === 0 ? 'g' : C.red.includes(i) ? 'r' : 'b')).join('')}</div></details>${foot}`);
  }
  if (k === 'bj') {
    const b = L?.bj, hand = (cs, v, lab) => `<div class="cnHa"><small>${lab}${v != null ? ` ${v} แต้ม` : ''}</small><div>${cs.map((c, i) => c ? `<i class="cnK${(c + i) % 2 ? ' r' : ''}"><b>${CARD(c)}</b>${'♠♥♦♣'[(c + i) % 4]}</i>` : '<i class="cnK back"></i>').join('')}</div></div>`;
    const R = { bj: 'แบล็กแจ็ก 2.5 เท่า', win: 'ชนะแล้ว', push: 'เสมอ ได้เงินคืน', lose: 'เจ้ามือชนะ', bust: 'เกิน 21 แพ้' };
    return czPage(k, `${czTally()}${b ? hand(b.d, b.dv, 'เจ้ามือ') + hand(b.p, b.pv, 'คุณ') + (b.done ? `<p class="cnR${b.win > 0 ? ' win' : ''}">${R[b.res] || ''}${b.win ? ` · ได้ ${money(b.win)}` : ''}</p>` : '<p class="cnR"></p>') : `<div class="cnHa"><div><i class="cnK back"></i><i class="cnK r"><b>A</b>♥</i></div></div><p class="cnR">ได้แต้มใกล้ 21 ที่สุด แต่ห้ามเกิน</p>`}`,
      b && !b.done ? `<div class="fkBt">${B('จั่วเพิ่ม', { t: 'act', st, a: 'hit' }, 'primary')}${B('พอแล้ว', { t: 'act', st, a: 'stand' })}</div>${b.p.length === 2 ? `<div class="fkBt">${B(`เพิ่มเดิมพันเท่าตัว จั่วอีกใบเดียว ${money(b.bet)}`, { t: 'act', st, a: 'double' }, '', me.money < b.bet)}</div>` : ''}`
        : `${czChips()}<div class="fkBt">${B(`แจกไพ่ ${money(czBetV)}`, { t: 'act', st, a: 'deal', bet: czBetV }, 'primary', me.money < czBetV)}</div><p class="fkTip">ชนะได้ 2 เท่า ไพ่สองใบแรกได้ 21 พอดีได้ 2.5 เท่า เจ้ามือจั่วจนถึง 17</p>${foot}`);
  }
  return '';
}
// ---- 🍸 the bar: เจ๊แอน behind the counter, every glass a card; the karaoke stage
function barHtml(k, st) {
  const B0 = G.bar, v = me.bar || {}, n0 = Date.now() + clockOff, dk = me.dk || 0, lv = dk >= B0.brawl ? 'เมาหนักมาก' : dk >= B0.drunk ? 'เดินเซแล้ว' : dk >= B0.tipsy ? 'กรึ่มๆ' : 'ยังไม่เมา';
  const ann = say => owStrip('s:bartender', `<img src="${tcSrc('ann', 'h')}" alt="" draggable="false"><p><b>เจ๊แอน</b>${say}</p>`);
  if (k === 'bstage') {
    const sg = v.sg && v.sg.until > n0 ? v.sg : null, left = sg ? Math.ceil((sg.until - n0) / 1000) : 0, top = `<h2>เวทีคาราโอเกะ</h2><div class="fk auto ws">${fkName('เวทีคาราโอเกะ')}`;
    if (sg) return `${top}${ann(sg.id === myId ? 'ร้องให้สุดเสียงเลยจ้ะ คนในร้านให้ทิปได้นะ' : 'ชอบเสียงเขาไหม ให้ทิปได้เลยนะ')}<div class="wsSg"><b data-raw>${esc(sg.n)}</b><span>${esc(sg.song)}</span><small>เหลือ ${left} วินาที · ทิปแล้ว ${money(sg.tips)}</small></div>${sg.id === myId ? '' : `<div class="fkBt wsB">${B0.tips.map(a => B(`ทิป ${money(a)}`, { t: 'act', st, a: 'tip', amt: a }, 'primary', me.money < a)).join('')}</div>`}</div>`;
    return `${top}${ann(`ขึ้นไปร้องได้ครั้งละ ${B0.sing} วินาที คนในร้านให้ทิปได้ด้วย`)}<div class="fkHd"><b>เลือกเพลง</b></div><div class="wsG song">${B0.songs.map((x, i) => `<button class="wsC" data-m="${svJ({ t: 'act', st, a: 'sing', i })}"><span>${wsPic('indoor/br_mic')}</span><b>${esc(x)}</b><em>ร้องเพลงนี้</em></button>`).join('')}</div></div>`;
  }
  const br = v.br && v.br.until > n0 ? v.br : null;
  const fight = br ? `<div class="wsAl"><b><span data-raw>${esc(br.n)}</span> เมาอาละวาดอยู่ในบาร์</b>${job('police') ? `<div class="fkBt">${B('ระงับเหตุ', { t: 'act', st, a: 'calm' }, 'primary')}</div>` : '<small>แจ้งตำรวจแล้ว รอเจ้าหน้าที่มาระงับเหตุ</small>'}</div>` : '';
  return `<h2>บาร์ชิลล์ราตรี</h2><div class="fk auto ws bar">${fkName('บาร์ชิลล์ราตรี')}${ann(br ? 'ระวังตัวด้วยนะจ๊ะ วันนี้มีคนเมาหนัก' : dk >= B0.drunk ? 'พอก่อนไหม ดื่มน้ำเปล่าให้สร่างก่อนนะ' : 'วันนี้รับอะไรดีจ๊ะ')}<div class="wsM"><span>${fkCoin(Math.floor(me.money))}</span><div><small>ความเมา · ${lv}</small><i><s style="width:${Math.min(100, dk)}%" class="${dk >= B0.drunk ? 'hi' : dk >= B0.tipsy ? 'mid' : ''}"></s></i></div></div>${fight}${job('bartender') ? `<div class="wsJ">${jgBox('mix', 'ดูออเดอร์ แล้วหยิบส่วนผสมตามสูตรให้ถูกลำดับ')}</div>` : ''}
    <div class="fkHd"><b>เมนู</b><small>${hoursTxt('bar')}</small></div><div class="wsG">${Object.entries(B0.drinks).map(([id, d]) => wsCard(d.icon, esc(d.name), `${d.drunk > 0 ? `เมา +${d.drunk}` : 'ช่วยสร่างเมา'}${d.health ? ` · ❤️${d.health > 0 ? '+' : ''}${d.health}` : ''}`, B(money(d.price), { t: 'act', st, a: 'drink', id }, 'primary', me.money < d.price), d.drunk > 0 ? '' : 'soft')).join('')}</div><p class="fkTip">ดื่มมากจะเดินเซ และอาจหาเรื่องคนอื่นจนตำรวจมา น้ำเปล่ากับกาแฟดำช่วยสร่างเมา</p></div>`;
}
// ---- 🕹️ the game centre: the machine itself, how to play in one line, one big button
const ARC_HOW = { hoop: 'กดตอนเข็มอยู่ในช่องเขียว ลูกจะลงห่วง มี 6 ลูก', mole: 'แตะตัวตุ่นให้ทันก่อนมุดหนี มีเวลา 15 วินาที', dance: 'แตะช่องลูกศรตอนถึงเส้นเรืองแสง มีเวลา 20 วินาที', race: 'แตะซ้ายหรือขวาเพื่อเปลี่ยนเลน ยิ่งหลบได้มากยิ่งได้ตั๋วเยอะ', hockey: 'ลากไม้ตีรับลูกไม่ให้ผ่านไปได้ พลาด 3 ครั้งจบเกม' };
function arcHtml(k, st) {
  mgLoad(); const A = G.arcade, got = me.pyd || [], tix = `<span class="cnTk">🎟️ ${(me.tix || 0).toLocaleString('en-US')}</span>`;
  const page = (nm, pic, how, price, more = '') => `<h2>${nm}</h2><div class="fk auto ws arc">${fkName(nm)}<div class="arS">${wsPic('bld/' + pic)}<div>${fkCoin(Math.floor(me.money))}${tix}</div></div><p class="arH">${how}</p>${more}<div class="fkBt wsB">${B(`เล่นเลย ${money(price)}`, { t: 'act', st, a: 'start' }, 'primary', me.money < price)}</div><p class="fkTip">${k === 'claw' ? `สะสมตุ๊กตาแล้ว ${got.length}/${Object.keys(A.prizes).length} ตัว` : 'ตั๋วเอาไปแลกตุ๊กตาที่เคาน์เตอร์ได้'}</p></div>`;
  if (k === 'claw') return page('ตู้คีบตุ๊กตา', 'ad_claw', 'กดปล่อยตอนก้ามคีบอยู่เหนือตุ๊กตา ถ้าจับแน่นได้ไปเลย', A.claw.price, `<div class="arP">${Object.keys(A.prizes).map(id => `<span class="${got.includes(id) ? 'on' : ''}">${itemIco(id, 40, 36)}</span>`).join('')}</div>`);
  const key = STN(st)?.k, g = A.games[key]; return g ? page(esc(g.name), 'ad_' + key, ARC_HOW[key], g.price) : '';
}
// ---- ✨ auras: you in front, every aura a card to try or buy · 🪑 your name on a bench: one button, then who sits where
function panAuras(p) {
  const own = me.auras || [], cur = me.aura || '', L = me.auraDefs || [], on = L.find(a => a.id === cur);
  return `${pcFrom(p)}<h2>ออร่าเดิน</h2><div class="fk ws aur">${fkName('ออร่าเดิน')}${pplPic({ bg: 6, h: .8, L: [{ f: pplMe() }], c: 'auZ' })}<div class="auT"><b>${on ? esc(on.name) : 'ยังไม่ได้ใส่ออร่า'}</b>${on ? B('ถอดออก', { t: 'aura', id: 'off' }) : '<small>ลอยตามตัวเวลาเดิน ทุกคนในเมืองเห็น</small>'}</div>${fxBox()}${wingRow(1)}
    <div class="fkHd"><b>เลือกออร่า</b><small>มีแล้ว ${own.length}/${L.length}</small></div><div class="wsG two">${L.map(a => { const has = own.includes(a.id), now = a.id === cur, gem = a.cur === 'gem';
    return wsCard(a.icon, esc(a.name), now ? 'ใส่อยู่' : has ? 'มีแล้ว' : gem ? fkGem(a.cost) : fkCoin(a.cost), `<div class="wsT">${now ? '' : B('ลองใส่', { fn: 'tryAura', id: a.id })}${now ? B('ถอดออก', { t: 'aura', id: 'off' }) : has ? B('ใส่', { t: 'aura', id: a.id }, 'primary') : B('ซื้อ', { t: 'aura', id: a.id }, 'primary', gem ? (me.gems || 0) < a.cost : me.money < a.cost)}</div>`, now ? 'on' : ''); }).join('')}</div></div>`;
}
function sponPanel() {
  const v = SPONV, h = `<h2>ชื่อคุณบนม้านั่ง</h2><div class="fk auto ws spn">${fkName('ชื่อคุณบนม้านั่ง')}`; if (!v) return `${h}<p class="fkNo">กำลังโหลด...</p></div>`;
  const free = v.list.filter(s => !s.n), mine = v.list.find(s => s.i === v.mine && v.mine >= 0), day = t => new Date(t).toLocaleDateString(window.LT_LANG === 'en' ? 'en-GB' : 'th-TH', { day: 'numeric', month: 'short' });
  const go = (i, l) => B(l, { t: 'spon', op: 'buy', i }, 'primary', me.money < v.price);
  return `${h}${owStrip('c:0', `<img class="th" src="assets/bld/bench.webp" alt="" draggable="false"><b class="spT" data-raw>${esc(me.name)}</b>`, 'sm')}<p class="arH">${mine ? `ม้านั่งของคุณอยู่ถึง ${day(mine.until)}` : `จองม้านั่งในเมือง ชื่อคุณลอยให้ทุกคนเห็น ${v.days} วัน`}</p>
    <div class="fkBt wsB">${mine ? go(mine.i, `ต่ออายุ ${v.days} วัน ${money(v.price)}`) : free.length ? go(free[0].i, `จองม้านั่ง ${money(v.price)}`) : B('ม้านั่งเต็มทุกตัวแล้ว', {}, '', true)}</div><p class="fkTip">ว่างอยู่ ${free.length} จาก ${v.list.length} ตัว คนละ 1 ตัว</p>
    ${free.length < v.list.length ? `<div class="fkHd"><b>ใครจองไว้บ้าง</b></div><div class="spL">${v.list.filter(s => s.n).map(s => `<div><b data-raw>${esc(s.n)}</b><small>ถึง ${day(s.until)}</small></div>`).join('')}</div>` : ''}</div>`;
}
