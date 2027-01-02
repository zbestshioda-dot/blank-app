'use strict';
/* 🎬 the story of the week (28 Dec, user-set: "ครัวดึกของป้าแดง"): the big card on top of "วันนี้", its window (the townsperson, my part, what the town brings, the vote, the night shop, who helped)
   and the cart itself in the square: a ghost among crates while it is being built, lit at night once it is open. Everything is counted by the server: rules server/townweek.js, town_week.js; stories = G.weeks (weekstories.js).
   (part of game.js: the server puts this file back at its `//#part weekview.js` line) Look = public/css/weekview.css, tests server/townweek.test.js + week_live.test.js, design docs/design/town_week.md */
let WKV = null;
const wkSt = id => G.weeks?.find(s => s.id === id), wkAll = () => WKV?.id ? [WKV, ...(WKV.old || []).filter(o => o.id !== WKV.id)] : [];   // everything the town has built or is building
const wkVst = st => wkAll().find(v => wkSt(v.id)?.st === st), wkHides = s => s.type === 'seafix' || s.type === 'seaboat' ? svHides(s) : s.type === 'seacase' ? scHides(s) : s.type === 'hoodboat' ? hbHides() : s.type === 'week' && !(wkVst(s.id)?.ph.replace('wait', ''));   // a place whose story has not begun is not there yet
const wkS = () => WKV?.id && wkSt(WKV.id), wkNow = () => Date.now() + clockOff, WK_D = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'], WK_K = { fish: ['ปลาทั่วไป', 'ตัว'], dish: ['อาหารจากครัวใหญ่', 'จาน'], wood: ['ไม้', 'ท่อน'], part: ['ชิ้นส่วนเทา/เหลือง', 'ชิ้น'], ball: ['ลูกชิ้นปิ้ง', 'ไม้'] };
const wkHours = S => { const h = hourNow(); return h >= S.shop.from || h < S.shop.to; }, wkLit = (S, V) => !!(S && V.open && (!S.shop || wkHours(S) || V.party > wkNow()));
const wkWhat = s => { const V = wkVst(s.id), S = V && wkSt(V.id); return !S ? '' : !V.open ? `ช่วยกันสร้าง ${WKV.pct || 0}%` : wkLit(S, V) ? 'เปิดอยู่ แวะกินได้' : `ร้านเปิด ${S.shop?.from || 0}:00`; };   // under its name in town (drawing.js)
const wkNear = S => { const m = P.get(myId), s = STN(S.st); return !!(m && s && areaOf(m.x, m.y)?.id === s.area && Math.hypot(m.x - s.x, m.y - s.y) < 4); };
const wkIds = k => k === 'part' ? Object.keys(G.items).filter(i => G.items[i].kind === 'part' && G.items[i].pr <= 3) : k === 'ball' ? ['meatball'] : k === 'wood' ? ['wood'] : k === 'dish' ? G.recipes.map(r => r.id) : [...G.any.any_fish.ids, ...G.any.any_sea.ids];
const wkHave = k => wkIds(k).reduce((n, id) => n + (ckKept(id) ? 0 : me.inv?.[id] || 0), 0);   // locked and starred things stay in the bag
const wkStep = S => { const w = WKV.me; return w?.r && !w.fin ? S.roles[w.r].steps[w.i] : null; };
const wkPic = { fish: 'assets/fish/s/mackerel.webp', dish: 'assets/dish/fish_congee.webp' }, WK_IT = { part: 'pt_mine_y', ball: 'meatball' }, wkIco = (k, n = 46) => wkPic[k] ? `<img src="${wkPic[k]}" alt="">` : itemIco(WK_IT[k] || k, n, n);
const wkBar = (a, b) => `<span class="fkBar"><s style="width:${Math.min(100, b ? a / b * 100 : 0)}%"></s><b>${Math.min(a, b)}/${b}</b></span>`;
const wkBt = b => b ? `<div class="fkBt">${b}</div>` : '';
const wkFace = (S, mood) => `<img class="wkF" src="assets/tachie/${S.art}_${mood}.webp" alt="">`;
const wkSay = (S, V) => V.open ? S.done[V.star] : WKV.pct >= 100 ? S.full : WKV.pct >= 60 ? S.mid : S.ask;
// how far my own step is: [done, of]
const wkGot = (s, w) => s.k === 'give' ? Object.entries(s.give).reduce((o, [k, q]) => [o[0] + Math.min(q, w.g?.[k] || 0), o[1] + q], [0, 0]) : [w.n, s.n];
// what the button of a step does
function wkGo(S, s) {
  if (s.buy && !wkHave('dish')) return B('หาซื้อ', { fn: 'wkBuy', id: s.buy }, 'primary');
  if (s.k === 'eat') return B('เปิดกระเป๋า', { fn: 'open', kind: 'bag' }, 'primary');
  if (s.k === 'who') return B('ไปทาย', { fn: 'wkTo' }, 'primary');
  if (s.open) return B('ไปหา', { fn: 'openFolks' }, 'primary');
  return s.k === 'give' && wkNear(S) ? '' : B('พาไป', { fn: 'guide', key: s.go }, 'primary');
}
// ---- the card on top of "วันนี้"
function wkCard() {
  const S = wkS(); if (!S || WKV.ph === 'done') return ''; const w = WKV.me, s = wkStep(S), party = WKV.party > wkNow(), wait = WKV.ph === 'wait', act = !wait && (WKV.acts || [])[WKV.seen || 0];
  const [t, b] = wait ? ['เรื่องใหม่ของเมือง เริ่มวันจันทร์', 'ดูก่อน'] : party ? ['งานเปิดกำลังสนุก มาเลย', 'ไปงาน'] : act ? [`ตอนใหม่: ${act}`, 'ดูเลย'] : !w?.r ? [WKV.open ? 'เปิดแล้ว ยังช่วยและรับของได้' : 'เลือกบทของคุณ แล้วช่วยกันสร้าง', 'เลือกบท'] : s ? [`${S.roles[w.r].name} ขั้น ${w.i + 1}/3 · ${s.t}`, 'ทำต่อ'] : [WKV.open ? `บทของคุณครบแล้ว ${S.thing}เปิดแล้ว` : 'บทของคุณครบแล้ว เจอกันวันเสาร์ 19:00', 'เปิดดู'];
  return `<button class="wkT ${S.id}${s || !w?.r || act ? '' : ' ok'}" data-m="${svJ({ fn: 'open', kind: 'week' })}"><span class="wkTp">${wkFace(S, S.mood || 'h')}</span><span class="wkTx"><small>เรื่องของเมืองสัปดาห์นี้</small><b>${esc(S.name)}</b><em>${esc(t)}</em>${wait || WKV.open ? '' : `<span class="fkBar"><s style="width:${WKV.pct}%"></s><b>${WKV.pct}%</b></span>`}</span><u>${b}</u></button>`;
}
// ---- the window
function weekPanel() {
  const V = panel.st && wkVst(panel.st) || WKV, S = V?.id && wkSt(V.id); if (!panel.wk) { panel.wk = 1; send({ t: 'week', op: 'view' }); if (S?.vote.cab && V.open) send({ t: 'cab', op: 'view' }); } if (!S) return '<h2>เรื่องของเมือง</h2><div class="fk wk"><p class="wkN">กำลังโหลด...</p></div>';
  const w = V.me, mood = S.mood || (V.open || V.pct >= 100 ? 'h' : 'n'), head = `<div class="wkH ${S.id}">${wkFace(S, mood)}<p>${esc(wkSay(S, V))}</p></div>`, party = V.party > wkNow(), old = V.ph === 'done', near = wkNear(S);
  const days = old ? '' : `<div class="wkW">${WK_D.map((d, i) => `<i class="${WKV.ph === 'wait' ? '' : i < WKV.day ? 'd' : i === WKV.day ? 'n' : ''}">${d}${i === 5 ? '<u></u>' : ''}</i>`).join('')}</div>`;
  let h = '';
  if (V.ph === 'wait') return `<h2>${esc(S.name)}</h2><div class="fk wk">${head}${days}<p class="wkN">เรื่องเริ่มวันจันทร์ เลือกบทและช่วยกันสร้าง งานเปิดวันเสาร์ 19:00</p></div>`;
  h += wkActs(S, V);
  if (V.open && !old && !w?.bowl && (party || w?.pts)) h += `<div class="wkB hot">${S.first.item ? itemIco(S.first.item, 46, 46) : `<img src="assets/dish/${S.vote.o[V.star][0]}.webp" alt="">`}<div><b>${esc(S.first.t)}</b><small>${near ? 'รับได้คนละ 1 ที่' : `มารับที่${esc(S.where)}`}</small></div>${wkBt(near ? B('รับเลย', { t: 'week', op: 'bowl' }, 'primary') : B('พาไป', { fn: 'guide', key: S.st }, 'primary'))}</div>`;
  if (V.open) h += S.vote.cab ? cabHtml(S, near) : wkShop(S, V, near);
  if (!old) h += w?.r ? wkRole(S, w) : `<div class="fkHd"><b>เลือกบทของคุณ</b></div><div class="wkR">${Object.entries(S.roles).map(([k, r]) => wkPick(k, r)).join('')}</div><p class="wkN">ทำครบ 3 ขั้นได้ ${fkGem(S.gems)} กับ${esc(G.shop.furniture[S.gift].name)} และชื่อบนป้าย ไม่มีใครขายของก็หาเองได้ เล่นคนเดียวก็จบ</p>`;
  if (!old && S.quiz) h += wkQuiz(S, w);
  if (!old && !V.open) h += `<div class="fkHd"><b>ทั้งเมืองช่วยกัน</b><small>${WKV.n} คนช่วยแล้ว</small></div><div class="wkG">${Object.keys(S.need).map(k => wkGood(S, k, near)).join('')}</div>` + wkHelp() + wkVote(S);
  else if (!old && wkStep(S)?.k === 'give') h += `<div class="wkG">${Object.keys(wkStep(S).give).map(k => wkGood(S, k, near)).join('')}</div>`;
  if (V.top?.length) h += `<div class="fkHd"><b>${V.open ? `สร้างโดยคนในเมือง ${V.n} คน` : 'คนที่ช่วยมากสุด'}</b></div><p class="wkP" data-raw>${V.top.slice(0, V.open ? 40 : 8).map(n => `<span>${esc(n)}</span>`).join('')}</p>`;
  return `<h2>${esc(S.name)}</h2><div class="fk wk">${head}${days}${h}</div>`;
}
// the scenes: what may be seen by now, the newest unseen one large; the rest say when they come
function wkActs(S, V) {
  const L = V.acts || [], seen = V.ph === 'done' ? L.length : V.seen || 0, go = i => ({ t: 'week', op: 'act', s: S.id, i }); if (!S.ad) return ''; const n = L[seen];
  return `<div class="fkHd"><b>เรื่องราว</b><small>${L.length}/${S.ad.length} ตอน</small></div>${n ? `<div class="wkB hot"><i class="wkAn">${seen + 1}</i><div><b>${esc(n)}</b><small>ตอนใหม่ อ่านไม่ถึงนาที</small></div>${wkBt(B('ดูเลย', go(seen), 'primary'))}</div>` : ''}<div class="wkA">${S.ad.map((d, i) => i < seen ? `<button data-m="${svJ(go(i))}"><i>${i + 1}</i>${esc(L[i])}</button>` : i === seen && n ? '' : `<span><i>${i + 1}</i>${L[i] ? 'รอดู' : d === 'open' ? 'คืนวันเสาร์' : `วัน${['จันทร์', 'อังคาร', 'พุธ', 'พฤหัส', 'ศุกร์'][d]}`}</span>`).join('')}</div>`;
}
// the guess: one face; after the end who was right and how many had seen it
function wkQuiz(S, w) {
  const Q = S.quiz, q = WKV.who; if (!q) return ''; const shut = q.a !== undefined, told = shut && WKV.seen >= S.ad.length, right = told && q.mine === q.a, sum = told ? q.n.reduce((a, b) => a + b, 0) : 0;
  return `<div class="fkHd wkQh"><b>${esc(Q.t)}</b><small>${told ? `ทายถูก ${q.n[q.a]} จาก ${sum} คน` : shut ? 'ดูตอนจบแล้วจะเฉลย' : q.mine === null ? `ทายถูกได้ ${fkGem(Q.gems)}` : 'เปลี่ยนใจได้ถึงคืนวันเสาร์'}</small></div><div class="wkQ">${Q.o.map((id, i) => { const nm = String(folkById(id)?.name || id).replace(/\s*\(.*$/, ''), b = `<img src="assets/folk/${id}_h.webp" alt=""><b>${esc(nm)}</b>`, on = `${q.mine === i ? 'on' : ''}${told ? q.a === i ? ' yes' : ' no' : ''}`;
    return shut ? `<div class="${on}">${b}</div>` : `<button class="${on}" data-m="${svJ({ t: 'week', op: 'who', v: i })}">${b}</button>`; }).join('')}</div>${right && !q.got ? wkBt(B(`คุณทายถูก รับ ${fkGem(Q.gems)}`, { t: 'week', op: 'prize' }, 'primary')) : ''}`;
}
const wkFc = f => `<img class="fc" src="assets/folk/${f}_h.webp" alt="">`;
const WK_RP = { get fix() { return itemIco('pt_mine_y', 52, 52); }, spy: wkFc('james'), get test() { return itemIco('meatball', 52, 52); },  find: '<img src="assets/fish/s/carp.webp" alt="">', cook: '<img src="assets/dish/fish_garlic.webp" alt="">', care: '<img class="fc" src="assets/folk/fah_h.webp" alt="">' };
const wkPick = (k, r) => `<button class="${WKV.me?.r === k ? 'on' : ''}" data-m="${svJ({ t: 'week', op: 'pick', r: k })}">${WK_RP[k]}<span><b>${esc(r.name)}</b><small>${esc(r.p)}</small></span></button>`;
function wkRole(S, w) {
  const R = S.roles[w.r], sw = panel.swap && !w.i && !w.fin;
  if (sw) return `<div class="fkHd"><b>เปลี่ยนบท</b></div><div class="wkR">${Object.entries(S.roles).map(([k, r]) => wkPick(k, r)).join('')}</div>`;
  return `<div class="fkHd"><b>บทของฉัน: ${esc(R.name)}</b>${!w.i && !w.fin ? `<button class="wkC" data-m="${svJ({ fn: 'qtab', set: { swap: 1 } })}">เปลี่ยนบท</button>` : ''}</div>${R.steps.map((s, i) => { const done = w.fin || i < w.i, now = !w.fin && i === w.i, [a, b] = now ? wkGot(s, w) : [0, 0];
    return `<div class="wkS${done ? ' ok' : now ? ' on' : ''}"><i>${done ? '✓' : i + 1}</i><div><b>${esc(s.t)}</b>${now ? `<small>${esc(s.h)}</small>${wkBar(a, b)}` : ''}</div>${now ? wkBt(wkGo(S, s)) : ''}</div>`; }).join('')}${w.fin ? `<p class="wkN">ครบแล้ว ขอบคุณนะ ของรางวัลอยู่ในคลังบ้านของคุณ</p>` : ''}`;
}
// 🧺 what "send" would take: the same order as the server (the cheapest first, kept things stay)
const wkSendWorth = i => G.items[i].base || G.items[i].pr || 0;
function wkSendList(k, n) {
  const out = [];
  for (const id of wkIds(k).filter(i => me.inv?.[i] > 0 && !ckKept(i)).sort((a, b) => wkSendWorth(a) - wkSendWorth(b))) { const q = Math.min(n, me.inv[id]); if (q > 0) out.push([id, q]); n -= q; if (n <= 0) break; }
  return out;
}
function wkGood(S, k, near) {
  const [nm, u] = WK_K[k], have = wkHave(k), n = Math.min(have, WKV.room?.[k] || 0), full = WKV.got[k] >= WKV.goal[k], role = !!WKV.me?.r;
  const why = full && !n ? 'ครบแล้ว' : !role ? `ในกระเป๋า ${have} ${u}` : !WKV.room?.[k] ? 'วันนี้ส่งครบแล้ว' : `ในกระเป๋า ${have} ${u}`;
  const b = !role || full && !n || !WKV.room?.[k] ? '' : !have ? B('หาของ', { fn: 'wkFind', k }, '') : near ? B(`ส่ง ${n}`, k === 'wood' || k === 'ball' ? { t: 'week', op: 'give', k, n, no: wkIds(k).filter(ckKept) } : { fn: 'wkAsk', k, n }, 'primary') : B('ไปส่ง', { fn: 'guide', key: S.st }, 'primary');
  return `<div class="wkB${full ? ' ok' : ''}">${wkIco(k)}<div><b>${nm}</b><small>${why}</small>${wkBar(WKV.got[k], WKV.goal[k])}</div>${wkBt(b)}</div>`;
}
// 🧺 from Friday evening the townsfolk bring what is still missing (W.help): who came, with what, and because of which player
const wkHelp = () => !WKV.hp?.length ? WKV.pct >= 100 ? '' : `<p class="wkN">ถ้าคืนวันศุกร์ยังขาด ชาวเมืองจะช่วยเติม คนที่สนิทกับคุณจะมาเพราะคุณ</p>`
  : `<div class="fkHd"><b>ชาวเมืองมาช่วย</b><small>${WKV.hp.length} คน</small></div><div class="wkHp">${WKV.hp.map(([n, who, L, f]) => `<div><img src="assets/folk/${f}_h.webp?v=${FK_V}" alt=""><p><b>${esc(n)}</b>${who ? `<small>มาเพราะ <span data-raw>${esc(who)}</span></small>` : ''}</p>${Object.entries(L).map(([k, q]) => `<i>${wkIco(k, 26)}${q}</i>`).join('')}</div>`).join('')}</div>`;
function wkVote(S) {
  const V = WKV.vote, cab = S.vote.cab, sum = V.n[0] + V.n[1], shut = wkNow() >= WKV.T.shut, cell = ([id, p], i) => { const body = `${cab ? cabPic(id) : `<img src="assets/dish/${id}.webp" alt="">`}<b>${esc(cab ? CAB_G[id] : G.items[id].name)}</b><small>${esc(p)}</small>${V.mine !== null || shut ? `<em>${sum ? Math.round(V.n[i] / sum * 100) : 0}%</em>` : ''}`, on = shut ? WKV.star === i : V.mine === i;
    return V.on && V.mine === null ? `<button data-m="${svJ({ t: 'week', op: 'vote', v: i })}">${body}</button>` : `<div class="${on ? 'on' : ''}">${body}</div>`; };
  return `<div class="fkHd"><b>${esc(S.vote.t)}</b><small>${shut ? 'ผลโหวต' : V.on ? V.mine === null ? 'แตะเพื่อโหวต' : 'โหวตแล้ว' : 'โหวตวันพุธถึงศุกร์'}</small></div><div class="wkV">${S.vote.o.map(cell).join('')}</div>`;
}
function wkShop(S, V, near) {
  const o = S.vote.o.map(x => x[0]), L = [o[V.star], ...S.shop.also, o[1 - V.star]], lit = wkLit(S, V), left = S.shop.max - (WKV.buy || 0);
  return `<div class="fkHd"><b>รถเข็นมื้อดึก</b><small>${lit ? near ? `คืนนี้ซื้อได้อีก ${Math.max(0, left)} อย่าง` : 'เปิดอยู่ตอนนี้' : `เปิด ${S.shop.from}:00–0${S.shop.to}:00`}</small></div><div class="wkM">${L.map((id, i) => { const it = G.items[id], p = Math.round(it.base * (i ? S.shop.x : S.shop.star)), body = `${/^fish_/.test(id) ? `<img src="assets/dish/${id}.webp" alt="">` : itemIco(id, 46, 46)}<b>${esc(it.name)}</b>${i ? '' : '<em>จานเด่น</em>'}${fkCoin(p)}`;
    return near && lit && left > 0 && me.money >= p ? `<button data-m="${svJ({ t: 'week', op: 'buy', id })}">${body}</button>` : `<div>${body}</div>`; }).join('')}</div>${near ? '' : `<div class="fkBt">${B('พาไปที่รถเข็น', { fn: 'guide', key: S.st }, 'flat')}</div>`}`;
}
Object.assign(FN, {
  wkBuy(m) { openPanel({ kind: 'market', st: 'market', ph: 1 }); if (mkN(m.id)) FN.fkPop({ k: 'mkBuy', id: m.id, n: 1 }); else FN.fkPop({ k: 'mkBid', id: m.id, n: 2 }); },
  wkTo() { $('#panel .wkQh')?.scrollIntoView({ block: 'center', behavior: 'smooth' }); },
  wkAsk(m) {   // several kinds of dish / fish / part can go: say which before they leave the bag
    const L = wkSendList(m.k, m.n), n = L.reduce((t, x) => t + x[1], 0); if (!n) return;
    popup(`<b>จะส่งของเหล่านี้</b><div class="wkPk">${L.map(([id, q]) => `<span>${itemIco(id, 32, 26)}<b>${esc(G.items[id].name)}</b><i>x${q}</i></span>`).join('')}</div><small>อยากเก็บชิ้นไหน ให้ล็อกหรือติดดาวในกระเป๋าก่อน</small>`,
      [['ส่งเลย', 'primary', () => send({ t: 'week', op: 'give', k: m.k, n, no: wkIds(m.k).filter(ckKept) })], ['ยกเลิก', '', () => { }]], 20000);
  },
  wkFind(m) { m.k === 'fish' ? FN.guide({ key: 'pier_l1' }) : m.k === 'ball' ? FN.guide({ key: 'pshop' }) : m.k === 'part' ? FN.wkBuy({ id: wkIds('part').sort((a, b) => mkN(b) - mkN(a))[0] }) : FN.wkBuy({ id: m.k === 'wood' ? 'wood' : 'fish_congee' }); },
});
function wkNew(m) { const was = JSON.stringify(WKV); WKV = m; if (was !== JSON.stringify(m) && (panel?.kind === 'week' || panel?.kind === 'quests')) refreshPanel(true); }
// ---- the cart in the square
let WK_CK = null;
function wkEnts(ents, vis) {
  for (const V of wkAll()) wkEnt(wkSt(V.id), V, ents, vis);
}
function wkEnt(S, V, ents, vis) {
  const s = S && STN(S.st); if (!s || !vis(s.x, s.y, 5) || V.ph === 'wait') return; if (S.vote.cab) return void ents.push([s.y - .3, 41, { draw(X, Y) { cabDraw(s, s.y - .3, V, X, Y, performance.now()); } }]);
  const y = s.y - .55; ents.push([y, 41, { draw(X, Y) {
    if (V.open) return void spr('cartstall', s.x, y, X, Y, 1.3);
    const a = ctx.globalAlpha; ctx.globalAlpha = a * (.28 + .6 * V.pct / 100); spr('cartstall', s.x, y, X, Y, 1.3); ctx.globalAlpha = a; if (V.pct < 70) spr('firewood', s.x + 1.2, y + .12, X, Y);
  } }]);
  const n = wkLit(S, V) && STAFF_AT.restaurant; if (!n) return;   // ป้าแดง herself: her restaurant is shut at these hours
  if (!WK_CK || WK_CK.src !== n) WK_CK = { ...n, src: n, id: 'latecook', keeper: 0, x: s.x + 1.55, y: y + .2, rx: s.x + 1.55, ry: y + .2, line: () => ' ' + S.done[V.star] };
  ents.push([WK_CK.ry + .3, 4, WK_CK]);
}
function wkGlow(X, Y, t) {   // its lantern after dark
  for (const V of wkAll()) { const S = wkSt(V.id), s = S && STN(S.st); if (s && wkLit(S, V)) S.vote.cab ? cabGlow(s, X, Y, t) : wkGlow1(s, X, Y, t); }
}
function wkGlow1(s, X, Y, t) {
  const px = s.x * TS + X, py = (s.y - 1.5) * TS + Y; if (px < -200 || py < -200 || px > VW + 200 || py > VH + 200) return;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; glowAt(glowImg('255,196,110', TS * 3.2), px, py, .5 + Math.sin(t / 700) * .04); ctx.restore();
}
