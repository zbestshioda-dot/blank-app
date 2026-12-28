'use strict';
/* 👥 the friends window (23 Dec, user-set: pretty and fun to use; was a case in gang.js): who is around right now. The friends who are on stand together in one picture, with you among them; each has a card with where they are and one tap to be there.
   Then the friends who are away, then everybody else who is in town (tap = their page). Numbers, stars and deleting stay in the phone's contact list (contacts.js). Look = public/css/friends.css
   (part of game.js: the server puts this file back at its `//#part friends.js` line, inside game.js's wrapper) */
const frBg = () => { const h = hourNow(); return h < 5 || h >= 19 ? 5 : h >= 17 ? 4 : 0; };   // the picture is taken at this hour
const frFace = f => pplIn(f.n) || CTC_FACE?.get(f.p) || null, frJob = c => CAREER_ICON(c);
const frGoal = () => COOPV && !COOPV.done ? `<div class="frGo"><i>🤝</i><span><b>${tr('เป้าหมายร่วมของเมือง')} · ${esc(tr(COOPV.name))}</b><span class="fkBar"><s style="width:${Math.min(100, 100 * COOPV.got / COOPV.n)}%"></s><b>${COOPV.got}/${COOPV.n}</b></span><small>${COOPV.me >= COOPV.min ? tr('คุณช่วยครบแล้ว รอเมืองทำสำเร็จ') : `${tr('ช่วยอีก')} ${COOPV.min - COOPV.me} ${esc(tr(COOPV.unit))} ${tr('จะได้ส่วนแบ่งรางวัล')}`}</small></span></div>` : '';
function friendsPanel(p) {
  const by = (a, b) => (b.fav || 0) - (a.fav || 0) || (b.lastOff || 0) - (a.lastOff || 0), all = me.friends || [], free = f => f.on && !f.afk;
  const on = all.filter(f => p.availableOnly ? free(f) : f.on).sort((a, b) => (b.fav || 0) - (a.fav || 0) || free(b) - free(a)), off = p.availableOnly ? [] : all.filter(f => !f.on).sort(by), names = new Set(all.map(f => f.n));
  const others = [...P.values()].filter(x => !x.npc && x.id !== myId && !names.has(x.name)), more = p.frAll ? others.length : 12;
  if (all.length) ctcAsk(all.map(f => f.p).join());
  const few = on.slice(0, 4), mid = Math.ceil(few.length / 2), pic = pplPic({ c: 'frP', bg: frBg(), h: few.length > 2 ? .56 : .64, L: [...few.slice(0, mid).map(f => ({ f: frFace(f) || {}, n: f.n, m: { fn: 'fkPop', k: 'friend', p: f.p } })), { f: pplMe(), n: 'คุณ', k: 1.06 }, ...few.slice(mid).map(f => ({ f: frFace(f) || {}, n: f.n, m: { fn: 'fkPop', k: 'friend', p: f.p } }))] });
  const say = !all.length ? 'ยังไม่มีเพื่อนในเครื่อง' : on.length ? `ตอนนี้อยู่ในเมือง ${on.length} คน` : tr(p.availableOnly ? 'ไม่มีเพื่อนที่พร้อมตอนนี้' : 'ตอนนี้เพื่อนๆ ยังไม่เข้าเมือง');
  const card = f => `<div class="frC${f.afk ? ' afk' : ''}"><button class="frT" data-m="${svJ({ fn: 'fkPop', k: 'friend', p: f.p })}">${pplFace(f.p, f.n, f.afk ? 'on afk' : 'on')}<span><b>${f.fav ? '<i>⭐</i>' : ''}<span data-raw>${esc(f.n)}</span></b><small>${f.afk ? 'ไม่อยู่หน้าจอ' : esc(f.where || 'ในเมือง')}</small></span></button><div class="frB">${B('ไปหา', { t: 'friendgo', phone: f.p }, 'primary')}<button data-m="${svJ({ t: 'call', phone: f.p })}" aria-label="โทร" ${call ? 'disabled' : ''}>${ctcTel}</button></div></div>`;
  const row = f => `<button class="frO" data-m="${svJ({ fn: 'fkPop', k: 'friend', p: f.p })}">${pplFace(f.p, f.n, 'off')}<span><b>${f.fav ? '<i>⭐</i>' : ''}<span data-raw>${esc(f.n)}</span></b><small>${friendSeenTxt(f.lastOff)}</small></span></button>`;
  const who = x => `<button class="frW" data-m="${svJ({ fn: 'modProf', pid: x.id })}">${pplFace({ g: x.g, lk: x.lk || {}, of: x.of || '' }, x.name, x.afk ? 'on afk' : 'on')}<b data-raw>${x.adm ? '👑 ' : ''}${esc(x.name)}</b><small>${frJob(x.c)} ${esc(G.careers[x.c]?.name || '')}</small></button>`;
  return `<h2>เพื่อน</h2><div class="fk fr">${p.soc ? '' : fkName('เพื่อน')}${pic}<div class="frS"><b>${say}</b><small>${all.length ? `เพื่อนทั้งหมด ${all.length} คน` : 'เดินไปหาผู้เล่นในเมือง กด "คุย" แล้วกด "ขอเบอร์"'}</small></div>
    ${all.length ? `<div class="fkChips">${[['ทั้งหมด', 0], ['ว่างอยู่ตอนนี้', 1]].map(([t, v]) => `<button class="${!!p.availableOnly === !!v ? 'on' : ''}" data-m="${svJ({ fn: 'qtab', set: { availableOnly: !!v } })}">${t}</button>`).join('')}</div>` : ''}
    ${on.length ? `<div class="frL">${on.map(card).join('')}</div>` : ''}
    <div class="frA">${fkRow('➕', 'เพิ่มเพื่อนด้วยเบอร์', '', { fn: 'open', kind: 'phone', set: { tab: 'contacts' } })}${fkRow('💌', 'ชวนเพื่อนนอกเกม', 'ได้รางวัลทั้งคู่', { fn: 'openInvite' })}${fkRow('🤝', 'สมุดคู่พี่เลี้ยง', me.mt ? 'ดูว่าเหลืออะไรให้ทำ' : 'ดูแลเพื่อนที่คุณชวนมา', { fn: 'mtoOpen' })}</div>${frGoal()}
    ${off.length ? `<div class="fkHd"><b>ไม่อยู่ตอนนี้</b><em>${off.length}</em></div><div class="frG">${off.map(row).join('')}</div>` : ''}
    <div class="fkHd"><span><b>คนอื่นในเมืองตอนนี้</b><small>แตะเพื่อดูหน้าของเขา</small></span><em>${others.length}</em></div>${others.length ? `<div class="frWs">${others.slice(0, more).map(who).join('')}</div>${others.length > more ? `<div class="fkBt frM">${B(`ดูอีก ${others.length - more} คน`, { fn: 'qtab', set: { frAll: 1 } })}</div>` : ''}` : '<p class="fkNo">ตอนนี้ยังไม่มีคนอื่นในเมือง</p>'}</div>`;
}
FKPOP.friend = q => {
  const f = (me.friends || []).find(f => f.p === q.p); if (!f) return ''; const o = f.on && [...P.values()].find(x => !x.npc && x.name === f.n);
  return `${pplPic({ c: 'frP one', bg: frBg(), h: .74, L: [{ f: frFace(f) || {}, x: 50 }] })}<div class="mdX"><b>${f.fav ? '⭐ ' : ''}<span data-raw>${esc(f.n)}</span></b><p>${f.on ? f.afk ? 'ไม่อยู่หน้าจอ' : `อยู่ที่ ${esc(f.where || 'ในเมือง')}` : friendSeenTxt(f.lastOff)}</p>
    ${f.on ? `<div class="fkBt">${B('ไปหา', { t: 'friendgo', phone: f.p }, 'primary')}${B('โทร', { t: 'call', phone: f.p }, '', !!call)}</div>` : ''}
    <div class="frK">${f.home === 1 ? fkRow('🏡', 'ไปเที่ยวบ้าน', '', { t: 'visit', p: f.p }) : ''}${o ? fkRow('🪪', 'ดูหน้าของเขา', '', { fn: 'modProf', pid: o.id }) : ''}${fkRow('⭐', f.fav ? 'เอาออกจากคนโปรด' : 'ตั้งเป็นคนโปรด', '', { t: 'contact_pin', phone: f.p })}${fkRow('📋', `เบอร์ ${ctcNo(f.p)}`, 'แตะเพื่อคัดลอก', { fn: 'ctcCopy', v: f.p })}</div></div>`;
};
