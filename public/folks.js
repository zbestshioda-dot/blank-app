'use strict';
// 💞 the townsfolk window (part of game.js; split from daily.js and redone 23 Dec, user ask): three tabs that all work the same way:
// on top the one thing worth doing now (a picture, one button), under it the collection — people = an album, their stories = books on a shelf, the main story = the bus of line 99 (route99.js).
// A tap on a person or on a book = that person's page. Strangers look at you calmly, friends smile (assets/folk/<key>_n / _h, cut by tools/cut_folks.py).
// Look = the "💞 Townsfolk" block at the end of style.css; test tools/folks.test.js
const FOLK_LVN = ['คนแปลกหน้า', 'คนรู้จัก', 'เพื่อน', 'เพื่อนสนิท', 'เหมือนครอบครัว', 'คนพิเศษ', 'คนสำคัญที่สุด'];
const FK_V = 1, fkTr = f => { const n = String(f?.name || ''); return window.LT_LANG === 'en' ? tr(n) : n; }, fkNm = f => fkTr(f).replace(/\s*\(.*$/, ''), fkRole = f => (fkTr(f).match(/\(([^)]*)/) || [])[1] || '';
const fkJob = f => fkRole(f) || (window.LT_LANG === 'en' ? '' : String(f.about || '').split(' ')[0]);   // what they do in town, in two words
const fkPic = (f, smile = f.lv > 1) => picOf(f.name) ? `<img class="fkI" src="assets/folk/${picOf(f.name)}_${smile ? 'h' : 'n'}.webp?v=${FK_V}" alt="" draggable="false">` : `<span class="fkI">${folkFace(f, 88) || '🙂'}</span>`;
const fkMs = (k, small) => `assets/ms/${small ? 's/' : ''}${k}.webp`;
const fkHas = id => me.inv?.[id] || 0, fkIt = id => `${G.items[id]?.icon || ''}${esc(G.items[id]?.name || id)}`;
// how far the next level is, and what it pays
const fkNext = f => { const a = G.folkLv?.[f.lv] || 0, z = f.next; return z == null ? { top: 1, left: 0, pct: 100 } : { left: Math.max(1, z - f.p), pct: Math.max(0, Math.min(100, Math.round(100 * (f.p - a) / (z - a)))), nm: FOLK_LVN[f.lv + 1], pay: G.folkPay?.[f.lv + 1] || 0 }; };
// am I standing next to them / at the place of a step? (the same reach as the server's folkNear and storyAdv)
function fkNear(f) {
  const m = P.get(myId), o = f.npc != null && P.get(f.npc), x = o ? o.x : f.x, y = o ? o.y : f.y; if (!m || x == null || y == null) return false;
  return (o ? areaOf(x, y)?.id : f.area) === areaOf(m.x, m.y)?.id && Math.hypot(m.x - x, m.y - y) <= (o ? 3.3 : 4.8);
}
function fkAt(st) {
  const m = P.get(myId), s = STN(st.at); if (!m || !s) return false;
  const b = st.h && s.room && (G.map?.buildings || []).find(b => b.st === st.at), [x, y, r, a] = b ? [b.x + b.w / 2, b.y + b.h + .45, 1.9, b.area || 'town'] : [s.x, s.y, s.r || 1, s.area];   // "in front of the shop at 4 am": the street before its door
  return areaOf(m.x, m.y)?.id === a && Math.hypot(m.x - x, m.y - y) <= r + 2.3;
}
const fkGoM = f => ({ fn: 'folkGo', id: f.npc, fid: f.id, x: f.x, y: f.y, area: f.area, name: f.name });
// how full the ten hearts are, with the number next to them: 10 points = 1 heart
const fkHt = f => `<div class="fkHr"><span class="fkHt" style="--p:${Math.min(100, f.p)}%"></span><small>${Math.min(100, f.p)}/100</small></div>`;
// the button of "go and see them": green = what to press now
const fkMeet = (f, cls = 'primary') => f.gone ? '<p class="fkGone">🕯️ จากไปแล้ว เหลือแค่ความทรงจำ</p>' : fkNear(f) ? B(`คุยกับ${esc(fkNm(f))}`, { fn: 'fkTalk', id: f.id }, cls) : f.npc != null || f.x != null ? B(`ไปหา${esc(fkNm(f))}`, fkGoM(f), cls) : B('ตอนนี้ไม่อยู่ในเมือง', { fn: 'x' }, '', true);
// the buttons of a step that happens at a place: walk there while you are away, look around once you are there
const fkPlace = (st, m) => { const here = fkAt(st); return B('นำทาง', { fn: 'storyGuide', at: st.at }, here ? '' : 'primary') + B('สำรวจตรงนี้', m, here ? 'primary' : ''); };
const fkClock = st => st?.h ? `<span class="fkCk">⏳ ${waitTxt(st.h)}</span>` : '';
const fkPips = (n, all, cur = true) => `<span class="fkPip" role="img" aria-label="${n}/${all}">${Array.from({ length: all }, (_, i) => `<i class="${i < n ? 'ok' : cur && i === n ? 'on' : ''}"></i>`).join('')}</span>`;
// the big card on top of every tab: { bg: scene picture | who: a person, k: small line, t: title, pips, p: what to do, ck: clock, b: buttons, x: more, c: class }
const fkHero = h => `<div class="fkHero ${h.c || ''}${h.bg ? ' pic' : ''}"><div class="fkSt"${h.bg ? ` style="background-image:url(${h.bg})"` : ''}${h.m ? ` data-m="${svJ(h.m)}"` : ''}>${h.who ? fkPic(h.who) : ''}<div class="fkTi"><small>${h.k || ''}</small><b>${h.t}</b>${h.pips || ''}</div></div>
  <div class="fkDo">${h.p ? `<p>${h.p}</p>` : ''}${h.ck || ''}${h.b ? `<div class="fkBt">${h.b}</div>` : ''}${h.x || ''}</div></div>`;
function fkTabs() {
  const on = panel.kind === 'ms' ? 2 : panel.tab === 'story' ? 1 : 0, dot = [0, STORIES.some(s => s.state === 'on' && (s.n || s.si) && s.step?.k !== 'do'), ['scene', 'choice'].includes(MSV?.step?.k) && !MSV.end];   // a dot = there is something to read right now
  return `<div class="fkTabs" role="tablist">${[['ชาวเมือง', 'openFolks', '💞'], ['เนื้อเรื่อง', 'openStories', '📖'], ['เรื่องหลัก', 'openMain', '🚌']].map(([t, fn, ic], i) => `<button role="tab" aria-selected="${i === on}" class="${i === on ? 'on' : ''}" data-m="${svJ({ fn })}"><i>${ic}</i><span>${t}</span>${dot[i] ? '<u></u>' : ''}</button>`).join('')}</div>`;
}
// the bar on top of a page inside the album: back, and where you are
const fkTop = (back, m, t) => `<div class="fkTop"><button class="fkBk" data-m="${svJ(m)}">${back}</button><b>${t}</b></div>`;
// ------------------------------------------------------------------ tab 1: the album
// who is worth a visit today: a birthday, someone about to like you more, someone whose wish is already in your bag, someone who waits with a story
function fkToday() {
  const any = Object.keys(me.inv || {}).length > 0;
  return (FOLKS || []).filter(f => f.npc != null || f.x != null).map(f => {
    const N = fkNext(f), rq = f.req && !f.req.done && fkHas(f.req.item) >= f.req.n ? f.req : null, s = STORIES.find(s => s.state === 'on' && s.step?.npc === f.id && (s.n || s.si));
    const gift = f.gave ? 0 : (f.love && fkHas(f.love) ? 6 : (f.likes || []).some(fkHas) ? 3 : any ? 1 : 0) * (f.today ? 2 : 1), can = (f.talked ? 0 : 1) + gift + (rq ? 4 : 0);
    const up = N.top ? '' : `เป็น${N.nm}ในอีก ${N.left} แต้ม · รับ ${money(N.pay)}`;
    const [sc, p] = f.today && !f.gave ? [6, 'วันนี้วันเกิด! ให้ของขวัญได้ความสนิท ×2'] : !N.top && N.left <= can ? [5 - N.left / 100 + f.lv / 10, up] : rq ? [4, `มี ${fkIt(rq.item)} ที่เขาอยากได้แล้ว · ส่งได้ ${money(rq.pay)}`]
      : s ? [3, `มีเรื่องรอเล่าต่อ «${esc(s.name)}»`] : !f.talked && !N.top ? [1 - N.left / 100, up] : [0, ''];
    return { f, sc, p };
  }).filter(x => x.sc).sort((a, b) => b.sc - a.sc).slice(0, 3);
}
const FK_CHIPS = [['', 'ทั้งหมด'], ['talk', 'ยังไม่คุยวันนี้'], ['gift', 'ยังไม่ให้ของ'], ['new', 'ยังไม่รู้จัก']], fkIn = { '': () => 1, talk: f => !f.talked, gift: f => !f.gave, new: f => !f.lv && !f.gone };
const fkHit = (t, q) => !q || t.toLowerCase().includes(q);
function fkCard(f, q) {
  const N = fkNext(f), rq = f.req && !f.req.done && fkHas(f.req.item) >= f.req.n, s = STORIES.some(s => s.state === 'on' && s.step?.npc === f.id && (s.n || s.si));
  const tag = LOVEV.id === f.id ? '💘' : f.today ? '🎂' : rq ? '📦' : s ? '📖' : '';
  return `<button class="fkC lv${f.lv}${f.gone ? ' gone' : ''}${fkHit(f.name + ' ' + fkTr(f), q) ? '' : ' off'}" data-n="${esc((f.name + ' ' + fkTr(f)).toLowerCase())}" data-m="${svJ({ fn: 'fkOpen', id: f.id })}"><span class="fkP">${fkPic(f)}</span><b>${esc(fkNm(f))}</b><small>${f.gone ? 'ในความทรงจำ' : esc(f.lv ? FOLK_LVN[f.lv] : fkJob(f) || FOLK_LVN[0])}</small><u><s style="width:${N.pct}%"></s></u>${tag ? `<em>${tag}</em>` : ''}${f.talked && !f.gone ? '<i class="fkOk" aria-label="คุยแล้ววันนี้"></i>' : ''}</button>`;
}
function folksPanel(p) {
  if (!FOLKS) return `<h2>ชาวเมือง</h2><div class="fk">${'<div class="sub">กำลังโหลด...</div>'}</div>`;
  const f0 = p.fo && folkById(p.fo); if (f0) return folkPage(f0, p);
  if (p.tab === 'story') return storiesPanel(p);
  const T = fkToday(), i = Math.min(p.hi || 0, T.length - 1), h = T[i], q = (p.fq || '').trim().toLowerCase(), rq = FOLKS.filter(f => f.req && !f.req.done), ready = rq.filter(f => fkHas(f.req.item) >= f.req.n).length;
  const L = FOLKS.map((f, i) => [f, i]).sort((a, b) => b[0].p - a[0].p || a[1] - b[1]).map(x => x[0]).filter(fkIn[p.ff || ''] || fkIn['']);
  const hero = h ? fkHero({ c: 'who lv' + h.f.lv, who: h.f, m: { fn: 'fkOpen', id: h.f.id }, k: 'วันนี้แวะหา', t: esc(fkNm(h.f)), p: h.p, b: fkMeet(h.f),
    x: T.length > 1 ? `<div class="fkOr"><small>หรือ</small>${T.map((t, k) => k === i ? '' : `<button data-m="${svJ({ fn: 'fkHi', i: k })}" class="lv${t.f.lv}" aria-label="${esc(fkNm(t.f))}">${fkPic(t.f)}</button>`).join('')}</div>` : '' }) : '';
  return `<h2>ชาวเมือง</h2><div class="fk">${fkTabs()}${hero}
    <button class="fkRow" data-m="${svJ({ fn: 'openJournal' })}"><i>📋</i><span><b>${rq.length ? `วันนี้มีคำขอ ${rq.length} เรื่อง` : 'ช่วยครบทุกคนแล้ววันนี้'}</b><small>${ready ? `มีของครบ ส่งได้เลย ${ready} เรื่อง` : rq.length ? 'หาของไปให้ ได้เงินกับความสนิท' : 'พรุ่งนี้มีเรื่องใหม่'}</small></span><u></u></button>
    <div class="fkHd"><span><b>อัลบั้มชาวเมือง</b><small>รู้จักแล้ว ${FOLKS.filter(f => f.lv).length}/${FOLKS.length} คน</small></span><input id="fkQ" type="search" placeholder="ค้นหาชื่อ" autocomplete="off" enterkeyhint="search" value="${esc(p.fq || '')}"></div>
    <div class="fkChips">${FK_CHIPS.map(([k, t]) => `<button class="${(p.ff || '') === k ? 'on' : ''}" data-m="${svJ({ fn: 'fkFl', k })}">${t}</button>`).join('')}</div>
    <div class="fkG">${L.map(f => fkCard(f, q)).join('')}</div>${L.length ? '' : `<div class="fkNo">${p.ff === 'new' ? 'รู้จักทุกคนในเมืองแล้ว' : 'วันนี้ครบทุกคนแล้ว พรุ่งนี้มาใหม่นะ'}</div>`}<div class="fkNo fkNf" hidden>ไม่เจอชื่อนี้</div></div>`;
}
// ------------------------------------------------------------------ one person
function folkPage(f, p) {
  warmFilter();
  const N = fkNext(f), k = picOf(f.name), nm = esc(fkNm(f)), s = STORIES.find(x => x.o === f.id), rq = f.req, have = rq ? Math.min(fkHas(rq.item), rq.n) : 0, love = f.love && fkHas(f.love), like = (f.likes || []).find(fkHas), mine = LOVEV.id === f.id;
  const day = [[f.talked, '💬', 'คุย', f.talked ? 'คุยแล้ว' : '+1 แต้ม'], [f.gave, '🎁', 'ให้ของ', f.gave ? 'ให้แล้ว' : love ? 'มีของโปรด +6 แต้ม' : like ? 'มีของที่ชอบ +3 แต้ม' : '+1 ถึง +6 แต้ม'],
    ...(rq ? [[rq.done, G.items[rq.item]?.icon || '📋', rq.done ? 'คำขอวันนี้' : `ขอ ${esc(G.items[rq.item]?.name || '')}`, rq.done ? 'ช่วยแล้ว' : have >= rq.n ? `ครบแล้ว · ได้ ${money(rq.pay)}` : `มี ${have}/${rq.n} · ได้ ${money(rq.pay)}`, have >= rq.n]] : [])];
  const tale = s ? `<section class="fkSec"><h3>เรื่องของ${nm}</h3>${fkTale(s)}</section>` : '';
  const likes = [...new Set([...(f.love ? [f.love] : []), ...(f.likes || [])])];
  const body = f.gone ? '' : `<section class="fkSec"><h3>วันนี้</h3><div class="fkDay">${day.map(([ok, ic, t, u, hot]) => `<div class="${ok ? 'ok' : hot ? 'hot' : ''}"><i>${ic}</i><span><b>${t}</b><small>${u}</small></span></div>`).join('')}</div></section>`;
  const more = `<section class="fkSec"><h3>ของที่ชอบ</h3>${likes.length ? `<div class="fkLk">${likes.map(id => `<button class="${id === f.love ? 'best' : ''}" data-m="${svJ({ fn: 'fkItem', id })}">${itemIco(id, 30, 26)}<span>${esc(G.items[id]?.name || id)}</span>${fkHas(id) ? `<em>${fkHas(id)}</em>` : ''}</button>`).join('')}</div>` : ''}${f.love ? '' : `<p class="fkTip">${likes.length ? 'สนิทถึงเพื่อนสนิท จะรู้ของโปรดด้วย' : 'ลองให้ของดู หรือสนิทถึงเพื่อน แล้วจะรู้ว่าชอบอะไร'}</p>`}</section>`;
  const rel = f.rel?.length ? `<section class="fkSec"><h3>คนรอบตัว</h3><div class="fkRl">${f.rel.filter(r => r.w).map(r => { const o = folkById(r.w); return `<button data-m="${svJ({ fn: 'fkOpen', id: r.w })}"${o ? '' : ' disabled'}><span class="fkF">${o ? fkPic(o) : r.ic}</span><span><b>${esc(r.n)}</b><small>${esc(r.d)}</small></span></button>`; }).join('')}${f.rel.some(r => !r.w) ? `<p class="fkTip">🔒 ยังมีความลับอีก ${f.rel.filter(r => !r.w).length} เรื่อง · สนิทถึงเพื่อนสนิทแล้วจะเล่าให้ฟัง</p>` : ''}</div></section>` : '';
  const now = f.doing ? `<span>📍 ${esc(tr(f.doing))}</span>` : '', pl = f.plan ? `<span>🕒 ${esc(f.plan.time)} ${esc(tr(f.plan.activity))}</span>` : '', bd = f.bday ? `<span>🎂 ${f.bday[1]} ${G.months?.[f.bday[0] - 1] || ''}${f.today ? ' · วันนี้!' : ''}</span>` : '';
  return `<h2>${nm}</h2><div class="fk">${fkTop(p.from === 'ms' ? 'เรื่องหลัก' : p.tab === 'story' ? 'ชั้นหนังสือ' : 'ทุกคน', { fn: 'fkBack' }, '')}<div class="fkPg lv${f.lv}"><div class="fkA"><div class="fkSt who">${k && TACHIE.has(k) ? `<img class="fkBig" src="${tcSrc(k, f.lv > 1 ? 'h' : 'n')}" style="${tcFit(k)}" alt="" draggable="false">` : fkPic(f)}</div>
    <div class="fkLv"><div class="fkNm"><b>${nm}</b><small>${esc(fkRole(f))}</small></div><p>${esc(f.about || '')}</p>${fkHt(f)}<div class="fkLn"><b>${fmRole(f) || (mine ? '💘 แฟนของคุณ' : FOLK_LVN[f.lv])}</b><small>${f.gone ? '' : N.top ? 'เต็ม 10 ดวง' : `เป็น${N.nm}ในอีก ${N.left} แต้ม · รับ ${money(N.pay)}`}</small></div></div>
    <div class="fkBt">${fkMeet(f)}</div>${now || pl || bd ? `<div class="fkInf">${now}${pl}${bd}</div>` : ''}</div>
    <div class="fkB">${p.tab === 'story' ? tale + body : body + fmSec(f) + tale}${more}${rel}</div></div></div>`;
}
// a story inside its person's page: picture, chapters, the next step
const FK_TONE = [[/^(ฮา|ตลก|โรมคอม|เม้าท์)/, 'sun'], [/^(ดราม่า|ซึ้ง)/, 'sea'], [/^(ลึกลับ|สืบสวน)/, 'plum'], [/^(อบอุ่น|น่ารัก|แฟชั่น)/, 'rose'], [/./, 'leaf']], fkTone = s => (FK_TONE.find(([r]) => r.test(s.tone)) || [])[1] || 'leaf';
const fkChap = s => s.state === 'done' ? `อ่านจบแล้ว ${s.total} บท` : `บทที่ ${s.n + 1}${s.t ? ` ${esc(s.t)}` : ''}`;
function fkStepB(s) {   // the buttons of the current step of a story
  const st = s.state === 'on' && s.step; if (!st) return '';
  const tg = st.npc && folkById(st.npc), full = st.k !== 'do' || (st.prog || 0) >= st.n;
  return st.k === 'go' ? fkPlace(st, { fn: 'storyGo', o: s.o }) : tg?.gone ? B('อ่านความทรงจำต่อ', { fn: 'fkMem', id: tg.id, o: s.o }, 'primary', !full) : tg ? fkMeet(tg, full ? 'primary' : '') : B(st.k === 'pay' ? `จ่าย ${money(st.cost)}` : 'ส่งรายงาน', { fn: 'storyGo', o: s.o }, 'primary', !full);
}
const fkStepP = s => { const st = s.state === 'on' && s.step; return st && st.k === 'do' ? `<span class="fkBar"><s style="width:${Math.min(100, 100 * (st.prog || 0) / st.n)}%"></s><b>${Math.min(st.prog || 0, st.n)}/${st.n}</b></span>` : ''; };
const fkRead = s => s.n || s.si ? B('อ่านย้อนหลัง', { fn: 'storyRead', o: s.o }, 'flat') : '';
function fkTale(s) {
  return `<div class="fkTale ${fkTone(s)}"><div class="fkCv"${s.bg ? ` style="background-image:url(${fkMs(s.bg)})"` : ''}><small>${esc(s.tone)}</small><b>${esc(s.name)}</b></div>
    <div class="fkDo"><div class="fkCp">${fkPips(s.n, s.total, s.state !== 'done')}<small>${fkChap(s)}</small></div><p>${esc(storyHint(s))}</p>${fkStepP(s)}${s.state === 'on' ? fkClock(s.step) : ''}<div class="fkBt">${fkStepB(s)}${fkRead(s)}</div></div></div>`;
}
// ------------------------------------------------------------------ tab 2: the shelf
const FK_SEC = [['go', 'อ่านค้างไว้'], ['new', 'เรื่องใหม่'], ['wait', 'พรุ่งนี้'], ['lock', 'รอสนิทขึ้น'], ['done', 'อ่านจบแล้ว']], fkSec = s => s.state === 'on' ? s.n || s.si ? 'go' : 'new' : s.state === 'locked' ? 'lock' : s.state;
function fkBook(s, q) {
  const f = folkById(s.o), k = fkSec(s); if (!f) return ''; const hay = `${s.name} ${tr(s.name)} ${f.name} ${fkTr(f)}`;
  return `<button class="fkBk2 ${fkTone(s)} ${k}${fkHit(hay, q) ? '' : ' off'}" data-n="${esc(hay.toLowerCase())}" data-m="${svJ({ fn: 'fkOpen', id: s.o })}"><span class="fkCov"><b>${esc(s.name)}</b>${fkPic(f, k !== 'lock')}<u><s style="width:${100 * s.n / s.total}%"></s></u></span>
    <small>${k === 'lock' ? `❤️ ${s.p}/${s.need}` : k === 'done' ? 'จบแล้ว' : k === 'wait' ? 'เปิดพรุ่งนี้' : k === 'new' ? esc(fkNm(f)) : `บท ${s.n + 1}/${s.total}`}</small></button>`;
}
function storiesPanel(p) {
  const by = Object.fromEntries(FK_SEC.map(([k]) => [k, STORIES.filter(s => fkSec(s) === k)])), pt = s => folkById(s.o)?.p || 0; for (const k in by) by[k].sort((a, b) => k === 'go' ? b.n - a.n || b.si - a.si : k === 'lock' ? (a.need - a.p) - (b.need - b.p) : pt(b) - pt(a));
  const L = FK_SEC.filter(([k]) => by[k].length), sec = by[p.sf]?.length ? p.sf : L[0]?.[0], pool = [...by.go, ...by.new].slice(0, 3), i = Math.min(p.hi || 0, pool.length - 1), s = pool[i] || by.wait[0] || by.lock[0], f = s && folkById(s.o), q = (p.fq || '').trim().toLowerCase();
  const hero = s && f ? fkHero({ c: 'tale ' + fkTone(s), bg: s.bg && fkMs(s.bg), who: s.bg ? null : f, m: { fn: 'fkOpen', id: s.o }, k: `${s.n || s.si ? 'อ่านต่อ' : s.state === 'on' ? 'เริ่มเรื่องใหม่' : 'เรื่องต่อไป'} · ${esc(fkNm(f))}`, t: esc(s.name), pips: fkPips(s.n, s.total), p: esc(storyHint(s)), ck: s.state === 'on' ? fkClock(s.step) : '', b: fkStepB(s),
    x: fkStepP(s) + (pool.length > 1 ? `<div class="fkOr"><small>หรือ</small>${pool.map((t, k) => { const g = folkById(t.o); return k === i || !g ? '' : `<button data-m="${svJ({ fn: 'fkHi', i: k })}" class="lv${g.lv}" aria-label="${esc(t.name)}">${fkPic(g)}</button>`; }).join('')}</div>` : '') }) : '';
  return `<h2>เรื่องของแต่ละคน</h2><div class="fk">${fkTabs()}${hero}
    <div class="fkHd"><span><b>ชั้นหนังสือ</b><small>อ่านจบแล้ว ${by.done.length}/${STORIES.length} เรื่อง</small></span><input id="fkQ" type="search" placeholder="ค้นหาเรื่อง" autocomplete="off" enterkeyhint="search" value="${esc(p.fq || '')}"></div>
    ${L.length < 2 ? '' : `<div class="fkChips">${L.map(([k, t]) => `<button class="${sec === k ? 'on' : ''}" data-m="${svJ({ fn: 'fkSf', k })}">${t} <i>${by[k].length}</i></button>`).join('')}</div>`}
    <div class="fkG books">${(by[sec] || []).map(s => fkBook(s, q)).join('')}</div>${sec === 'lock' ? '<p class="fkTip">ตัวเลขคือความสนิทที่ต้องมี ก่อนเปิดบทต่อไป</p>' : ''}<div class="fkNo fkNf" hidden>ไม่เจอเรื่องนี้</div></div>`;
}
// ------------------------------------------------------------------ 🎁 a present: what they love comes first, then what they like, then your ⭐ things
function folkGiftPanel(p) {
  const f = folkById(p.fid), skip = new Set(['petegg', 'fcbait']), q = (p.fq || '').trim().toLowerCase(), hot = id => f?.love === id ? 2 : f?.likes?.includes(id) ? 1 : 0, x = f?.today ? 2 : 1;
  const inv = Object.entries(me.inv || {}).filter(([id, n]) => n > 0 && G.items[id] && G.items[id].kind !== 'gear' && !skip.has(id)).sort((a, b) => hot(b[0]) - hot(a[0]) || starFirst(a, b) || (G.items[b[0]].base || 0) - (G.items[a[0]].base || 0));
  const card = ([id, n]) => `<div class="fkGf h${hot(id)}${fkHit(G.items[id].name, q) ? '' : ' off'}" data-n="${esc(G.items[id].name.toLowerCase())}">${itemIco(id, 46, 40)}<b>${STARS.has(id) ? '⭐' : ''}${esc(G.items[id].name)}</b><small>${['มี', 'ชอบ · มี', 'ของโปรด · มี'][hot(id)]} ${n}</small>${B(`ให้ +${[1, 3, 6][hot(id)] * x} แต้ม`, { fn: 'folkGive', npc: p.npc, item: id }, hot(id) ? 'primary' : '')}</div>`;
  return `<h2>ให้ของขวัญ</h2><div class="fk auto"><div class="fkTop"><b>ให้ของขวัญ</b></div>${f ? `<div class="fkGv lv${f.lv}"><span class="fkF">${fkPic(f)}</span><span><b>${esc(fkNm(f))}</b>${fkHt(f)}<small>${f.today ? '🎂 วันนี้วันเกิด! ความสนิท ×2' : 'ให้ได้วันละ 1 ชิ้น · ครบ 10 แต้ม ได้หัวใจ 1 ดวง'}</small></span></div>` : ''}
    ${inv.length > 12 ? '<div class="fkHd"><span><b>ในกระเป๋า</b></span><input id="fkQ" type="search" placeholder="ค้นหาของ" autocomplete="off" enterkeyhint="search" value="' + esc(p.fq || '') + '"></div>' : ''}
    ${inv.length ? `<div class="fkG gifts">${inv.map(card).join('')}</div><div class="fkNo fkNf" hidden>ไม่เจอของชื่อนี้</div>` : '<div class="fkNo">กระเป๋าว่าง ลองซื้อขนมหรือของฝากมาให้ดูนะ</div>'}</div>`;
}
// ------------------------------------------------------------------ 📜 read a story back from the start
function storyLogPanel(p) {
  const L = STORYLOG && STORYLOG.o === p.o ? STORYLOG : null, s = STORIES.find(x => x.o === p.o), back = fkTop('กลับ', { fn: 'fkOpen', id: p.o, tab: 'story' }, esc(L?.name || s?.name || 'อ่านย้อนหลัง'));
  const line = l => { const t = stTxt(l), m = t.match(/^(💬|📍|❓)\s*(.*)$/), o = m && m[1] === '💬' && FOLKS?.find(x => x.name.replace(/\s*\(.*$/, '') === m[2]);
    return m ? m[1] === '💬' ? `<div class="fkSay">${o ? `<span class="fkF">${fkPic(o, true)}</span>` : ''}<b>${esc(m[2])}</b></div>` : `<div class="fkSys">${m[1]} ${esc(m[2])}</div>` : `<p class="${/^\(.*\)$/.test(t.trim()) ? 'act' : ''}">${esc(t)}</p>`; };
  return `<h2>${esc(L?.name || s?.name || 'อ่านย้อนหลัง')}</h2><div class="fk fkLog">${back}${!L ? '<div class="fkNo">กำลังโหลด...</div>' : !L.chs.length ? '<div class="fkNo">ยังไม่ได้เล่นเรื่องนี้เลย</div>'
    : L.chs.map((c, i) => `<details ${i === L.chs.length - 1 ? 'open' : ''}><summary><i>${i + 1}</i><b>${esc(c.t)}</b><small>${c.done ? '' : 'กำลังเล่น'}</small></summary><div class="fkPaper">${c.lines.map(line).join('')}</div></details>`).join('')}</div>`;
}
Object.assign(FN, {
  fkOpen(m) { if (!panel) return; const sh = $('#panel .sheet'); if (!['folks', 'ms'].includes(panel.kind)) return openPanel({ kind: 'folks', tab: m.tab, fo: m.id }); if (panel.kind === 'ms') return openPanel({ kind: 'folks', fo: m.id, from: 'ms', ss: panel.ss }); FX.play('book'); if (!panel.fo) panel._fs = sh?.scrollTop || 0; panel.fo = m.id; refreshPanel(true); if (sh) sh.scrollTop = 0; },
  fkBack() { if (!panel) return; if (panel.from === 'ms') return openPanel({ kind: 'ms', ss: panel.ss }); const sh = $('#panel .sheet'), y = panel._fs || 0; panel.fo = null; refreshPanel(true); if (sh) sh.scrollTop = y; },
  fkMem(m) { const f = folkById(m.id); if (f) storyChoices({ fid: f.id, name: f.name, face: f.face }).find(x => x.so === m.o)?.fn(); },   // 🕯️ the next step with someone who has gone: no walk, straight from the book
  fkHi(m) { panel.hi = m.i; refreshPanel(true); },
  fkFl(m) { panel.ff = m.k; refreshPanel(true); },
  fkSf(m) { panel.sf = m.k; refreshPanel(true); },
  fkItem(m) { toast(`${G.items[m.id]?.name || ''}: หาได้ที่${itemWhere(m.id)}`, G.items[m.id]?.icon || '🛒'); },
  fkTalk(m) { const f = folkById(m.id); if (!f) return; const o = f.npc != null && P.get(f.npc); if (o) { closePanel(); return walkToTalk(o); } const n = STAFF.find(n => STAFF_AT[n.st] === n && staffFolk(n)?.id === f.id) || STAFF.find(n => staffFolk(n)?.id === f.id); if (!n) return FN.folkGo(fkGoM(f)); closePanel(); n.guide ? guideTalk(n) : talkTo(n, n.st, 1); },
});
// typing a name hides the cards that do not match (nothing is redrawn, so the keyboard stays up)
document.addEventListener('input', e => { if (e.target.id !== 'fkQ' || !panel) return; const q = (panel.fq = e.target.value).trim().toLowerCase(), g = $('#panel .fkG'); if (!g) return; let n = 0; for (const c of g.children) { const ok = fkHit(c.dataset.n || '', q); c.classList.toggle('off', !ok); if (ok) n++; } const no = $('#panel .fkNf'); if (no) no.hidden = n > 0 || !g.children.length; });
// 💬 whoever you talk to (or pick a present for) waits until you are done (rules: server/befriend.js). After 20 s they used to walk off, and the present was never given (bug 23 Dec)
setInterval(() => { const id = panel?.kind === 'folkgift' ? panel.npc : dlgQ?.npc; if (id < 0 && P.get(id)?.fid) send({ t: 'npchold', id }); }, 5000);
