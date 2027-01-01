'use strict';
/* 📜 the quest window (23 Dec, user-set: pretty and fun to use; was case 'quests' in gang.js): the town's notice board.
   On top the way to the chest: a round stamp per favour, filled with the smiling face of the one you helped, the chest at its end. Under it the notes people pinned up: who asks, what, how far you are, what it pays, one button.
   Third tab = what coming back pays (login days, the town passport). Rules: server/quests.js; look = public/css/questbook.css
   (part of game.js: the server puts this file back at its `//#part questbook.js` line, inside game.js's wrapper) */
const qbWho = x => QUEST_GIVER[x.type] || QUEST_GIVER.folk;
const qbPic = x => { const k = picOf(qbWho(x).name); return k ? `<img class="fkI" src="assets/folk/${k}_${x.done ? 'h' : 'n'}.webp?v=${FK_V}" alt="" draggable="false">` : `<span class="fkI">${faceHtml(x.type, 64) || '📜'}</span>`; };
const qbNm = g => tr(g.name).replace(/\s*\(.*$/, '');
function qbTabs(on) {
  const d = me.quests, w = me.wquests, n = q => q ? ` ${q.list.filter(x => x.done).length}/3` : '';
  return fkTabBar([['now', '', 'วันนี้', { fn: 'open', kind: 'quests' }], ['day', '', `ประจำวัน<em>${n(d)}</em>`, { fn: 'open', kind: 'quests', set: { tab: 'day' } }], ['week', '', `สัปดาห์<em>${n(w)}</em>`, { fn: 'open', kind: 'quests', set: { tab: 'week' } }], ['prize', '', 'รางวัล', { fn: 'open', kind: 'rewards' }]], on);
}
// the board: three stamps and the chest
function qbBoard(q, wk) {
  const n = q.list.filter(x => x.done).length, st = Math.min(q.streak || 0, 5);
  return `<div class="qbB"><div class="qbH"><b>${q.bonus ? 'ครบแล้ว! ได้โบนัสเข้ากระเป๋าแล้ว' : `ช่วยครบ 3 คน รับเพิ่ม ${fkCoin(q.bonusAmount)}`}</b><small>${wk ? 'เริ่มใหม่วันจันทร์ ในอีก' : 'เควสต์ใหม่ในอีก'} <span class="qcd" data-t="${q.resetAt}"></span></small></div>
    <div class="qbW">${q.list.map((x, i) => `<i class="${x.done ? 'ok' : i === n ? 'on' : ''}" aria-label="${i + 1}/3">${x.done ? qbPic(x) : i + 1}</i><s class="${x.done ? 'ok' : ''}"></s>`).join('')}<img class="${q.bonus ? 'open' : ''}" src="assets/bld/${q.bonus ? 'xd_chest' : 'x_chest'}.webp?v=${AV}${bldTag('x_chest')}" alt="โบนัส"></div>
    ${wk ? '' : `<div class="qbF"><span>${[0, 1, 2, 3, 4].map(i => `<i class="${i < st ? 'on' : ''}">🔥</i>`).join('')}</span><small>${q.streak ? `ทำครบติดกัน ${q.streak} วัน · โบนัส +${st * 10}%` : 'ทำครบทุกวัน โบนัสเพิ่มวันละ 10%'}</small></div>`}</div>`;
}
FN.qbChat = () => { closePanel(); foldChat(false); setTimeout(() => $('#cbIn')?.focus(), 60); };   // "say something in the chat": opens the chat, ready to type
// a note on the board
function qbNote(x, i, o = {}) {
  const g = qbWho(x), c = x.career ? G.careers[x.career] : null, wrong = c && me.career !== x.career, tgt = x.type === 'earn' ? workTarget(me.career) : x.type === 'dailyall' ? '' : questTgt(x.type), swap = !o.wk && !o.extra && !x.done && !me.quests.rerolled;
  const go = o.go || (tgt ? { fn: 'guide', key: tgt } : x.type === 'chat' && !x.done ? { fn: 'qbChat' } : null), [, t1, sub, t2] = o.text ? [0, o.text] : tr(x.text).match(/^([^(]*)\(([^)]*)\)\s*(.*)$/) || [0, tr(x.text)], text = esc(t2 ? `${t1.trim()} ${t2}` : t1);
  const all = x.type === 'dailyall' && !x.done ? me.quests : null, dn = all?.list.filter(y => y.done).length;   // days of all three daily quests: say what today still needs, or that it is counted and the next one is tomorrow
  return `<div class="qbN n${i % 3}${x.done ? ' done' : ''}"><button class="qbP" data-m="${svJ({ fn: 'qtalk', type: x.type })}" aria-label="${esc(qbNm(g))}">${qbPic(x)}</button>
    <div class="qbT"><small><b>${esc(qbNm(g))}</b>${o.extra ? '<em>งานเสริม</em>' : ''}</small><p>“${esc(x.done ? g.thx : g.ask)}”</p><strong>${text}</strong>${sub ? `<small class="sb">${esc(sub)}</small>` : ''}${all ? `<small class="sb">${all.bonus ? 'นับวันนี้ให้แล้ว พรุ่งนี้มาทำต่อ' : `วันนี้ทำแล้ว ${dn}/3 ข้อ ครบ 3 นับเป็น 1 วัน`}</small>` : ''}${wrong && !x.done ? `<small class="no">ต้องเป็น${c.name}</small>` : ''}</div>
    <div class="qbD"><span class="fkBar"><s style="width:${Math.min(100, x.p / x.n * 100)}%"></s><b>${x.p.toLocaleString()}/${x.n.toLocaleString()}</b></span>${fkCoin(x.reward)}</div>
    ${x.done ? '<i class="qbS">สำเร็จ</i>' : all && !all.bonus ? `<div class="fkBt">${B('ดูเควสต์ประจำวัน', { fn: 'open', kind: 'quests', set: { tab: 'day' } }, 'primary')}</div>` : go || swap ? `<div class="fkBt">${go ? B('ไปเลย', go, 'primary') : ''}${swap ? B('ขอเปลี่ยน', { t: 'quest_reroll', i }, 'flat') : ''}</div>` : ''}</div>`;
}
function questsPanel(p) {
  const q = me.quests; if (!q) return '';
  if (!p.tab || p.tab === 'now') return todayPanel();
  if (p.tab === 'week' && me.wquests) return `<h2>เควสต์รายสัปดาห์</h2><div class="fk qb">${qbTabs('week')}${qbBoard(me.wquests, 1)}<div class="qbL">${me.wquests.list.map((x, i) => qbNote(x, i, { wk: 1 })).join('')}</div>
    <p class="fkTip">นับจากสิ่งที่ทำทุกวัน รวมเควสต์รายวันด้วย ครบทั้ง 3 ข้อได้ฉายา “นักล่าเควสต์”</p></div>`;
  const f = q.fishing, all = q.list.every(x => x.done), rq = (FOLKS || []).filter(f => f.req && !f.req.done).length;
  return `<h2>เควสต์ประจำวัน</h2><div class="fk qb">${qbTabs('day')}${qbBoard(q)}<div class="qbL">${q.list.map((x, i) => qbNote(x, i)).join('')}
    ${f ? qbNote({ ...f, type: 'fish' }, 3, { extra: 1, text: `ตกปลาให้ได้ ${f.n} ตัว`, go: { fn: 'guidePt', x: 26, y: 67, area: 'town', label: window.LT_LANG === 'en' ? 'Fishing pier' : 'ท่าตกปลา' } }) : ''}</div>
    <div class="fkHd"><b>${all ? 'ครบแล้ว ทำอะไรต่อดี' : 'ยังมีงานอื่นรออยู่'}</b></div>
    ${fkRow('💼', 'ภารกิจอาชีพ', me.career === 'none' ? 'ยังไม่มีอาชีพ มาเลือกงานแรกกัน' : `งานของ${G.careers[me.career].name} ได้เงินและ EXP`, { fn: 'open', kind: 'career' })}
    ${fkRow('📋', 'คำขอของชาวเมือง', rq ? `วันนี้มี ${rq} เรื่อง ช่วยแล้วเขาสนิทกับเรามากขึ้น` : 'ช่วยแล้วเขาสนิทกับเรามากขึ้น', { fn: 'openJournal' })}</div>`;
}
// 🎁 what coming back pays
function rewardsPanel() {
  const L = me.login; if (!L) return '';
  const it = L.big.item && G.shop.furniture[L.big.item], into = L.every - L.toBig, todo = achTodo(), own = me.keep || [], day = Math.min(L.streak, 7);
  const gifts = Object.entries(G.shop.furniture).filter(([, f]) => f.gift);
  return `<h2>รางวัล</h2><div class="fk qb">${qbTabs('prize')}
    <div class="qbB pr"><div class="qbH"><b>เข้าเกมติดกัน ${L.streak} วัน</b><small>วันนี้ได้แล้ว ${money(L.today)} · พรุ่งนี้มาอีก ได้ ${money(L.tomorrow)}</small></div>
      <div class="qbDy">${L.table.map((v, i) => `<span class="${i + 1 < day ? 'ok' : i + 1 === day ? 'on' : ''}"><small>${i === 6 ? 'วัน 7+' : `วัน ${i + 1}`}</small><img src="assets/hud/${i === 6 ? 'money' : 'coin'}.webp?v=d3" alt=""><b>${i === 6 ? Math.max(v, L.today) : v}</b></span>`).join('')}</div></div>
    <div class="qbBig"><span class="qbG">${it ? `<canvas data-spr="${furnSpr(L.big.item)}" width="96" height="72"></canvas>` : '<img src="assets/hud/gift.webp?v=d3" alt="">'}</span><div><small>ของขวัญใหญ่ทุก ${L.every} วันที่เข้าเกม</small><b>${money(L.big.cash)}${it ? ` + ${esc(it.name)}` : ''}</b><span class="fkBar"><s style="width:${into / L.every * 100}%"></s><b>${into}/${L.every} วัน</b></span><small>อีก ${L.toBig} วัน ขาดได้ ไม่เริ่มนับใหม่</small></div></div>
    <div class="fkHd"><span><b>ของขวัญที่สะสมได้</b><small>มีแล้ว ${gifts.filter(([k]) => own.includes(k)).length}/${gifts.length} ชิ้น หาซื้อไม่ได้</small></span></div>
    <div class="qbGs">${gifts.map(([k, f]) => `<span class="${own.includes(k) ? 'ok' : ''}" title="${esc(f.name)}"><canvas data-spr="${furnSpr(k)}" width="64" height="48"></canvas><small>${own.includes(k) ? esc(f.name) : 'ยังไม่ได้'}</small></span>`).join('')}</div>
    ${passportCard(me.passport)}
    ${fkRow('🏅', `ความสำเร็จ ${(me.ach || []).length}/${G.ach.length}`, todo.length ? `มีรางวัลรอรับ ${todo.length} อย่าง` : 'ดูเหรียญทั้งหมด', { fn: 'open', kind: 'achv' }, todo.length ? 'hot' : '')}</div>`;
}
