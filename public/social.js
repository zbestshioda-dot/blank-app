'use strict';
/* 📘 lifebook, the town's own social feed (23 Dec, user-set: pretty and fun to use; was in gang.js and panels.js). A post with no picture is a little stage: its writer stands there and says it.
   Blue and white like the real thing (user-set 12 + 15 Dec), without the wooden frame.
   Tabs: feed (+ ideas for the game, reviews, the Facebook group) · friends (friends.js) · jobs · notices. Rules = ideaOp / ideaView / grevView in server/index.js
   (part of game.js: the server puts this file back at its `//#part social.js` line, inside game.js's wrapper) Look = the "👥 Phone windows" block at the end of style.css */
const sfAgo = t => { const m = Math.max(0, Math.round((Date.now() + clockOff - t) / 60e3)); return m < 1 ? 'เมื่อกี้' : m < 60 ? `${m} นาทีที่แล้ว` : m < 1440 ? `${Math.floor(m / 60)} ชม.ที่แล้ว` : `${Math.floor(m / 1440)} วันที่แล้ว`; };
const sfFace = (I, i) => i.av ? `<span class="ctcF"><img src="fbav/${i.id}?v=${i.av}" alt=""></span>` : pplFace(I.who?.[i.f] || pplIn(i.n), i.n);   // their own photo, or their character
const sfBg = i => [0, 1, 10, 4, 2, 7, 5][i.id % 7];   // where the writer stands
const sfTab = (k, m = {}) => ({ fn: 'social', k, ...m });
function socHead(k) {
  const feed = ['ideas', 'bug', 'gidea', 'grev'].includes(k), n = lbUnread(), c = (kk, l) => `<button class="${k === kk ? 'on' : ''}" data-m="${svJ(sfTab(kk))}">${l}</button>`;
  return `<div class="fk sfTop">${fkTabBar([['ideas', '', 'ฟีด', sfTab('ideas')], ['friends', '', 'เพื่อน', sfTab('friends')], ['career', '', 'หางาน', sfTab('career')], ['noti', '', 'แจ้งเตือน', sfTab('noti'), n]], feed ? 'ideas' : k)}${feed ? `<div class="fkChips sfSub">${c('ideas', 'โพสต์')}${c('gidea', 'ไอเดียทำเกม')}${c('grev', 'รีวิวเกม')}<button data-m="${svJ({ fn: 'fbGroup' })}">กลุ่มเฟสบุ๊ค</button></div>` : ''}</div>`;
}
// one post, or one idea (p.kind 'gidea'): the writer, what they say, what the town thinks of it
function sfPost(I, i, p) {
  const open = p.open === i.id, idea = p.kind === 'gidea', t = i.text || '', lines = t.split('\n').length, stage = !i.img && !idea && t.length <= 150 && lines < 5, cm = open ? i.cm : [], who = I.who?.[i.f];
  const say = stage ? `<div class="sfSay${t.length < 34 ? ' big' : ''}">${pplPic({ bg: sfBg(i), L: [{ f: who || pplIn(i.n) || {}, x: 18 }], h: .8, d: .04 })}<q data-raw>${esc(t)}</q></div>` : `${t ? `<p class="sfTx" data-raw>${esc(t)}</p>` : ''}${i.img ? `<img class="sfPh phZoom" src="fbimg/${i.id}?t=${i.t}" alt="" loading="lazy">` : ''}`;
  const b = (op, on, ic, n, l) => `<button class="${on ? 'on ' : ''}${op}" data-m="${svJ({ fn: 'idea', op, id: i.id })}" aria-label="${l}"><i>${ic}</i><b>${n || (op === 'unlike' ? '' : tr(l))}</b></button>`;
  const say1 = c => `<div class="sfCm">${pplFace(I.who?.[c.f] || pplIn(c.n), c.n)}<span><b>${c.a ? '👑 ' : ''}<span data-raw>${esc(c.n)}</span> <small>${sfAgo(c.t)}</small></b><span data-raw>${esc(c.text)}</span></span></div>`;
  return `<article class="sfP">${idea ? `<div class="sfId"><em>${IDEA_CAT[i.cat] || IDEA_CAT.other}</em>${i.st ? `<u class="${i.st}">${i.st === 'done' ? 'ใส่ในเกมแล้ว' : 'กำลังจะทำ'}</u>` : ''}<b>${i.likes - i.dislikes}<small>โหวต</small></b></div>` : ''}
    <header><button class="sfWho" data-m="${svJ({ fn: 'fbWho', id: i.id })}">${sfFace(I, i)}<span><b data-raw>${esc(i.n)}</b><small>${sfAgo(i.t)}</small></span></button>${i.mine ? `<button class="sfDel" data-m="${svJ({ fn: 'idea', op: 'del', id: i.id })}" aria-label="ลบโพสต์">🗑️</button>` : ''}</header>
    ${say}<div class="sfAc">${b('like', i.liked, '👍', i.likes, idea ? 'อยากได้' : 'ถูกใจ')}${b('unlike', i.disliked, '👎', i.dislikes, 'ไม่ถูกใจ')}${b('open', open, '💬', i.cm.length, 'คอมเมนต์')}</div>
    ${idea && I.admin ? `<div class="fkChips sfAd">${[['plan', 'กำลังจะทำ'], ['done', 'ทำแล้ว'], ['', 'ล้าง']].map(([st, l]) => `<button class="${st && i.st === st ? 'on' : ''}" data-m="${svJ({ fn: 'idea', op: 'st', st, id: i.id })}">${l}</button>`).join('')}</div>` : ''}
    ${open ? `<div class="sfCs">${cm.map(say1).join('') || '<p>ยังไม่มีใครคอมเมนต์ เริ่มเลย</p>'}<div class="elA"><input id="ideaCm${i.id}" maxlength="150" placeholder="เขียนความคิดเห็น"><button data-m="${svJ({ fn: 'idea', op: 'cm', id: i.id })}">ส่ง</button></div></div>` : i.cm.length ? `<button class="sfLast" data-m="${svJ({ fn: 'idea', op: 'open', id: i.id })}"><b data-raw>${esc(i.cm.at(-1).n)}</b> <span data-raw>${esc(i.cm.at(-1).text)}</span></button>` : ''}
  </article>`;
}
function sfList(I, p, none) {   // the newest dozen; older ones one tap away (every writer's outfit is a picture to fetch)
  if (!I) return '<p class="fkNo">กำลังเปิดฟีด…</p>'; const n = p.more || 12;
  return (I.list.slice(0, n).map(i => sfPost(I, i, p)).join('') || `<p class="fkNo">${none}</p>`) + (I.list.length > n ? `<div class="fkBt"><button data-m="${svJ({ fn: 'fkSet', set: { more: n + 12 } })}">ดูโพสต์ก่อนหน้านี้</button></div>` : '');
}
const sfTips = () => { const n = Object.keys(me.fishdex || {}).length; return [me.lv > 1 ? `${tr('เลเวล')} ${me.lv} ${tr('แล้ว')}!` : '', n > 2 ? `${tr('ปลาในสมุดของฉันตอนนี้')} ${n} ${tr('ชนิด')}` : '', tr('ใครว่างไปตกปลาด้วยกันบ้าง'), me.house !== undefined && me.house !== null ? tr('บ้านแต่งเสร็จแล้ว แวะมาเที่ยวได้นะ') : '', tr('วันนี้ใครแต่งตัวสวยสุดในเมือง')].filter(Boolean); };
function ideasPanel(p) {
  const I = window.__ideas?.sort === 'gidea' ? null : window.__ideas, on = (me.friends || []).filter(f => f.on);
  if (on.length) ctcAsk((me.friends || []).map(f => f.p).join());
  const row = on.length ? `<div class="sfOn">${on.map(f => `<button data-m="${svJ({ fn: 'fkPop', k: 'friend', p: f.p })}">${pplFace(f.p, f.n, f.afk ? 'on afk' : 'on')}<b data-raw>${esc(f.n)}</b></button>`).join('')}</div>` : '';
  const mine = myPic ? `<span class="ctcF"><img src="${myPic}" alt=""></span>` : pplFace(pplMe(), me.name);
  return `<h2>ฟีด</h2><div class="fk sf">${row}<div class="sfNew"><div>${mine}<textarea id="ideaIn" maxlength="300" rows="2" placeholder="วันนี้มีอะไรอยากเล่าให้ทั้งเมืองฟัง"></textarea></div>
    ${fbImg ? `<div class="sfPv"><img src="${fbImg}" alt=""><button data-m="${svJ({ fn: 'fbClr' })}" aria-label="เอารูปออก"></button></div>` : `<div class="sfTp">${sfTips().map(t => `<button data-m="${svJ({ fn: 'sfPut', v: t })}">${esc(t)}</button>`).join('')}</div>`}
    <div class="fkBt"><button data-m="${svJ({ fn: 'fbSnap' })}"><i>📸</i>ถ่ายรูป</button><button data-m="${svJ({ fn: 'fbAlbum' })}"><i>🖼️</i>เลือกรูป</button><button class="primary" data-m="${svJ({ fn: 'idea', op: 'post' })}">โพสต์</button></div></div>
    <div class="fkChips">${[['new', 'ล่าสุด'], ['top', 'ยอดนิยม']].map(([s, l]) => `<button class="${(p.sort === 'top') === (s === 'top') ? 'on' : ''}" data-m="${svJ({ fn: 'idea', op: 'sort', sort: s })}">${l}</button>`).join('')}</div>${sfList(I, p, 'ยังไม่มีใครโพสต์ มาเป็นคนแรกของเมืองเลย')}</div>`;
}
// 💡 game ideas: players suggest what to add, vote with 👍 / 👎, the developer marks them planned / done
const IDEA_CAT = { job: '💼 อาชีพ', build: '🏠 สถานที่', event: '🎉 อีเวนต์', item: '🎁 ของ/ชุด', game: '🎮 มินิเกม', other: '✨ อื่นๆ' };
function gideaPanel(p) {
  const I = window.__ideas?.sort === 'gidea' ? window.__ideas : null;
  return `<h2>เสนอไอเดียทำเกม</h2><div class="fk sf"><div class="sfNew idea"><b>อยากให้เมืองมีอะไรเพิ่ม</b><small>ไอเดียที่คนโหวตเยอะ ผู้พัฒนาหยิบไปทำก่อน ได้ใส่ในเกมแล้วมีแจ้งเตือนถึงคุณ</small>
    <div class="sfTp">${Object.entries(IDEA_CAT).map(([c, l]) => `<button class="${(p.cat || 'other') === c ? 'on' : ''}" data-m="${svJ({ fn: 'idea', op: 'cat', cat: c })}">${l}</button>`).join('')}</div>
    <textarea id="ideaIn" maxlength="300" rows="3" placeholder="เช่น อยากให้มีร้านไอศกรีมริมทะเล ขายดีตอนหน้าร้อน"></textarea><div class="fkBt"><button class="primary" data-m="${svJ({ fn: 'idea', op: 'post' })}">ส่งไอเดีย</button></div></div>
    <div class="fkHd"><span><b>ไอเดียจากชาวเมือง</b><small>เรียงตามคะแนนโหวต</small></span>${I ? `<em>${I.list.length}</em>` : ''}</div>${sfList(I, p, 'ยังไม่มีไอเดีย มาเป็นคนแรกเลย')}</div>`;
}
const sfStar = (n, c = '') => `<span class="sfSt ${c}" aria-label="${n}/5"><i style="width:${n / 5 * 100}%"></i></span>`;
function grevPanel(p) {
  const V = window.GREV || { list: [], avg: 0, n: 0, mine: null, hist: [] }, cur = p.stars || V.mine?.stars || 5, mx = Math.max(1, ...(V.hist || []));
  const card = r => `<article class="sfP rv"><header><span class="sfWho">${pplFace(r.f || pplIn(r.name), r.name)}<span><b data-raw>${esc(r.name)}</b><small>${CAREER_ICON(r.c)} ${G.careers?.[r.c]?.name || ''} ${sfAgo(r.t)}</small></span></span>${sfStar(r.stars)}</header><p class="sfTx" data-raw>${esc(r.text)}</p><div class="sfAc"><button class="${r.liked ? 'on ' : ''}like" data-m="${svJ({ t: 'grev', op: 'like', id: r.id })}"><i>👍</i><b>${r.likes || 'ถูกใจ'}</b></button>${r.mine || me.admin || me.mod ? `<button class="sfDel" data-m="${svJ({ t: 'grev', op: 'del', id: r.id })}" aria-label="ลบรีวิว">🗑️</button>` : ''}</div></article>`;
  return `<h2>รีวิวเกม</h2><div class="fk sf"><div class="sfAvg"><div><b>${V.n ? V.avg.toFixed(1) : '–'}</b>${sfStar(V.n ? V.avg : 0, 'm')}<small>${V.n} รีวิว</small></div>${(V.hist || []).length ? `<div class="h">${[5, 4, 3, 2, 1].map(s => `<span><b>${s}</b><s><i style="width:${(V.hist[s - 1] || 0) / mx * 100}%"></i></s></span>`).join('')}</div>` : ''}</div>
    <div class="sfNew idea"><b>${V.mine ? 'แก้รีวิวของคุณ' : 'คุณให้ Lifetown กี่ดาว'}</b><div class="sfPk">${[1, 2, 3, 4, 5].map(s => `<button class="${s <= cur ? 'on' : ''}" data-m="${svJ({ fn: 'grevStar', s })}" aria-label="${s}"></button>`).join('')}</div>
      <textarea id="grevTxt" rows="3" maxlength="240" placeholder="ชอบอะไร อยากให้เพิ่มอะไร">${esc(p.draft ?? V.mine?.text ?? '')}</textarea><div class="fkBt"><button class="primary" data-m="${svJ({ fn: 'grevPost' })}">${V.mine ? 'อัปเดตรีวิว' : 'ส่งรีวิว'}</button></div></div>
    ${(V.list || []).length ? `<div class="fkHd"><span><b>คนอื่นว่าอย่างไร</b></span></div>${V.list.map(card).join('')}` : '<p class="fkNo">ยังไม่มีรีวิว มาเขียนคนแรกกัน</p>'}</div>`;
}
function lbNotiHtml() {
  const L = me.lbn || [], seen = me.lbnSeen || 0, row = x => `<div class="sfN ${x.t > seen ? 'new' : ''}"><i>${x.ic}</i><span><span data-raw>${esc(tr(x.text))}</span><small>${sfAgo(x.t)}</small></span></div>`, nw = L.filter(x => x.t > seen), old = L.filter(x => !(x.t > seen));
  return `<h2>แจ้งเตือน</h2><div class="fk sf">${pushState() !== 'on' ? `<div class="mkAsk sfPu"><span><b>รู้ทันทีแม้ปิดเกมอยู่</b><small>มีคนถูกใจ คอมเมนต์ หรือซื้อของของคุณ มือถือจะเตือนให้</small></span><button data-m="${svJ({ fn: 'pushOn' })}">เปิดเตือน</button></div>` : ''}${nw.length ? `<div class="fkHd"><span><b>ใหม่</b></span><em>${nw.length}</em></div><div class="sfNs">${nw.map(row).join('')}</div>` : ''}${old.length ? `<div class="fkHd"><span><b>ก่อนหน้านี้</b></span></div><div class="sfNs">${old.map(row).join('')}</div>` : ''}${L.length ? '' : `<div class="stGo">${pplPic({ bg: frBg(), L: [{ f: pplMe(), x: 50 }], h: .8, d: .05 })}<b>ยังเงียบอยู่</b><p>โพสต์อะไรสักอย่าง แล้วรอดูว่าใครจะมาถูกใจ</p><div class="fkBt"><button class="primary" data-m="${svJ(sfTab('ideas'))}">ไปโพสต์</button></div></div>`}</div>`;
}
function socJobs(p) {   // 💼 the job board: whom to ask, where, what you need first. (Your own job, missions and quitting = the full window, one tap away)
  const cur = G.careers[me.career], L = Object.entries(G.careers).filter(([id, c]) => id !== 'none' && id !== me.career && !c.secret).map(([id, c]) => ({ id, c, s: STAFF.find(x => x.career === id && !x.keeper), miss: (c.need || []).filter(l => !lic(l)).map(l => G.licenses[l].name) })).filter(j => !p.licensedOnly || !j.miss.length);
  const card = j => { const [d, ...r] = String(j.c.desc || '').split(' · '); return `<article class="sfJ">${j.s ? fkPic({ name: j.s.name, lv: 1 }) : `<span class="fkI">${j.c.icon}</span>`}<div><b>${j.c.icon} ${esc(j.c.name)}</b><small>${j.s ? `<span data-raw>${esc(tr(j.s.short || j.s.name))}</span> ` : ''}${esc(STN(j.c.where)?.label || '')}</small>${j.miss.length ? `<em>ต้องมี ${j.miss.join(', ')}</em>` : ''}<details><summary>งานทำอะไรบ้าง</summary><p>${j.c.desc}</p></details></div><button data-m="${svJ({ fn: 'guide', key: j.s ? j.s.st : j.c.where })}">ไปสมัคร</button></article>`; };
  return `<h2>หางาน</h2><div class="fk sf"><button class="sfMy" data-m="${svJ({ fn: 'open', kind: 'career' })}">${pplPic({ bg: 0, L: [{ f: pplMe(), x: 50 }], h: .9, d: .1 })}<span><small>ตอนนี้คุณเป็น</small><b>${cur.icon} ${esc(cur.name)}${me.career === 'none' ? '' : ` <u>Lv.${me.lv}</u>`}</b><small>${me.career === 'none' ? 'เลือกงานข้างล่าง แล้วเดินไปคุยกับเจ้าหน้าที่' : 'ดูภารกิจ เงินเดือน หรือลาออก'}</small></span></button>
    ${me.jobWait > 0 ? `<p class="stTip">สมัครงานใหม่ได้ในอีก ${Math.ceil(me.jobWait / 60000)} นาที</p>` : ''}${me.rod ? '' : `<div class="mkAsk"><span><b>ยังไม่มีเงินเลย?</b><small>ซื้อเบ็ด ${money(G.fishing.rod)} กับน้าเล็ก แล้วตกปลาขาย ไม่ต้องสมัครงาน</small></span><button data-m="${svJ({ fn: 'guide', key: 'staff_fishing' })}">พาไป</button></div>`}
    <div class="fkHd"><span><b>รับสมัครอยู่</b><small>เปลี่ยนงานแล้วรอ 5 นาทีถึงสมัครใหม่ได้</small></span><em>${L.length}</em></div><div class="fkChips">${[['ทุกงาน', 0], ['ทำได้เลย', 1]].map(([l, v]) => `<button class="${!!p.licensedOnly === !!v ? 'on' : ''}" data-m="${svJ({ fn: 'fkSet', set: { licensedOnly: v } })}">${l}</button>`).join('')}</div>${L.map(card).join('')}</div>`;
}
Object.assign(FN, { sfPut(m) { const e = $('#ideaIn'); if (!e) return; e.value = m.v; e.focus(); FX.play('click'); } });
