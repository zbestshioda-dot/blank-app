'use strict';
// 🪪 the player page: pcHero = one person's card (yours, another player's, a post writer's), then everything you can change as picture
// buttons, 🛠️ your tools, 💼 every job. The scene behind the character: scenes.js. Look: public/css/profcard.css
// (part of game.js: the server puts this file back at its `//#part profcard.js` line, inside game.js's wrapper)
const pcM = m => `data-m="${esc(JSON.stringify(m))}"`;
const pcT = (ic, label, m, n = '', dis = false) => `<button class="pcT" ${pcM(m)}${dis ? ' disabled' : ''}><i>${ic}</i><b>${label}</b>${n ? `<em>${n}</em>` : ''}</button>`;   // a picture button, n = a small count on its corner
const pcN = (ic, v, label, m) => { const t = m ? 'button' : 'div'; return `<${t} class="pcN"${m ? ' ' + pcM(m) : ''}><b>${ic}<span${String(v).length > 7 ? ' class="s"' : ''}>${esc(v)}</span></b><small>${label}</small></${t}>`; };   // one number of the card
const pcTier = lv => lv ? 1 + Math.floor((lv - 1) / 3) : 0;   // tool colour: +1–3 bronze, +4–6 gold, +7–9 purple, +10–12 red
const pcGo = set => ({ fn: 'pcGo', set });
const pcBk = (m, t = 'กลับ') => `<button class="pcBk" title="${t}" aria-label="${t}" ${pcM(m)}></button>`;   // the round back button, the ✕ button's twin on the left
const pcBack = m => '<i class="pcTop"></i>' + pcBk(m), pcFrom = p => p.from === 'profile' ? pcBk({ fn: 'open', kind: 'profile' }) : '';   // of a page of its own (title, picture, frame, scene) · of another window opened from the player page
// ✍️ a few words about themselves (server: `bio` in cmd_looks.js): yours opens a small box to write in, somebody without one shows nothing
const pcBio = o => !o.mine ? o.bio ? `<p class="pcBio" data-raw>${esc(o.bio)}</p>` : ''
  : panel?.bioEd ? `<form class="pcBioF"><textarea id="bioIn" maxlength="100" rows="3" placeholder="เช่น ชอบตกปลา ทักมาคุยได้นะ">${esc(me.bio || '')}</textarea><div>${B('ยกเลิก', { fn: 'mtab', set: { bioEd: 0 } })}${B('บันทึก', { fn: 'bioSave' }, 'primary')}</div></form>`
  : `<button class="pcBio mine${me.bio ? '' : ' no'}" ${pcM({ fn: 'bioEdit' })}>${me.bio ? `<span data-raw>${esc(me.bio)}</span>` : '<span>เขียนแนะนำตัวให้คนอื่นรู้จัก</span>'}${pfIc('i', 'rename')}</button>`;
// one person: the scene on top, the picture on its edge, name + title, job + level (yours with the EXP bar), three numbers, up to three medals
function pcHero(o) {
  const c = G.careers[o.c] || {}, jx = o.mine ? me.jx : null, pct = !jx ? 0 : jx.max ? 100 : Math.min(100, jx.cur / jx.need * 100), hasJob = o.c && o.c !== 'none';
  const med = (o.med || []).map(([t, r]) => `<span class="achC" style="--rc:${RAR_COL[r || 1] || '#c9bfae'}">${pfIc('i', 'title')}<b class="rar${r || 1}">${esc(t)}</b></span>`).join('');
  return `<div class="pcC"><div class="pcCov"${o.mine ? ` ${pcM(pcGo({ showEd: 1 }))} title="แตะเพื่อแต่งฉาก"` : ''}>${showCv(o.seal && !o.seal.left ? { ...o.sh, sl: 1 } : o.sh, 640, innerWidth > innerHeight && innerHeight < 520 ? 176 : 254)}${sealBtn(o.seal, o.name, o.mine)}</div>
    <div class="pcId"><span class="phWrap pcAv${(o.fr ?? -1) >= 0 ? ' fr' : ''}"><img class="ph phZoom" title="แตะเพื่อดูรูปใหญ่" src="${o.src}"${o.st} alt="">${frameHtml(o.fr ?? -1, 124)}</span>
      <div class="pcWho"><div class="pcNm"><b>${o.adm ? '👑 ' : ''}${esc(o.name)}</b>${o.mine ? `<button class="pcRen" title="เปลี่ยนชื่อ" aria-label="เปลี่ยนชื่อ" data-m='{"fn":"rename"}'>${pfIc('i', 'rename')}</button>` : ''}</div>${o.title ? `<div class="pcTi">${o.title}</div>` : ''}</div></div>
    ${pcBio(o)}<div class="pcLv"><div>${hasJob ? `<b>${pfIc('c', o.c)} ${c.name || ''}</b><strong>Lv.${o.lv || 1}</strong>` : `<b>${pfIc('i', 'nojob')} ${'ยังไม่มีอาชีพ'}</b>`}${jx ? `<small>${jx.max ? 'เลเวลสูงสุดแล้ว' : o.c === 'office' ? `${Math.floor(jx.cur)}/${jx.need} กะ` : `EXP ${Math.floor(jx.cur * 10) / 10}/${jx.need}`}</small>` : o.tag || ''}</div>
      ${jx ? `<span class="pcBar"><u style="width:${pct.toFixed(1)}%"></u></span>` : ''}${o.mine && !hasJob ? B(pfIc('i', 'findjob') + ' หางานทำ', pcGo({ ptab: 'jobs' }), 'good') : ''}</div>
    <div class="pcNs">${o.nums.join('')}</div>${o.more ? `<div class="pcMore">${o.more}</div>` : ''}${med ? `<${o.mine ? `button ${pcM(pcGo({ showEd: 1, shTab: 'ach' }))} title="แตะเพื่อเลือกเหรียญที่โชว์"` : 'div'} class="pcMed">${med}</${o.mine ? 'button' : 'div'}>` : o.mine && o.has ? `<button ${pcM(pcGo({ showEd: 1, shTab: 'ach' }))} class="pcMed no">เลือกเหรียญที่อยากโชว์</button>` : o.mine ? '<div class="pcMed no">🏅 ยังไม่มีเหรียญ ลองทำงาน ตกปลา หรือเข้าเกมทุกวัน</div>' : ''}${o.mine ? sealSoon(o.seal) : ''}</div>`;
}
const pcGang = (g, m) => g ? pcN(`<q style="background:${esc(g.color || '#70503B')}">${esc(g.icon || '🏴')}</q>`, g.name, 'แก๊ง', m) : pcN(pfIc('i', 'gang'), 'ไม่มี', 'แก๊ง', m);
const pcNum = n => n >= 1e7 ? (Math.floor(n / 1e5) / 10).toLocaleString('en-US') + ' ล้าน' : Math.round(n || 0).toLocaleString('en-US');
// ---- your own page
function profPage(p) {
  const ti = G.ach.find(x => x.id === me.title) || (G.lux || []).find(x => x.id === me.title) || (me.title === 'vip' && me.vipT > Date.now() + clockOff ? G.payTitle : me.title === 'mod' && me.mod ? { id: 'mod', title: '🛡️ ผู้ดูแลหมู่บ้าน', r: 6 } : me.title === 'tid' && me.tid ? { id: 'tid', title: '🙏 ทิด', r: 4 } : null);
  if (p.titles) return `${pcBack({ fn: 'titles' })}<h2>🏅 เปลี่ยนฉายา</h2><div class="sub">ฉายาลอยบนหัว ทุกคนในเมืองเห็น · แตะป้ายเพื่อดูวิธีได้</div>${achGrid()}${me.kings?.length ? `<div class="secT">🏆 ฉายาจากการแข่งขัน (เลือกอันที่จะโชว์)</div><div class="list">${[...me.kings, ['none', '🏅 ใช้ฉายาปกติของฉันแทน']].map(([k, t], i) => { const on = me.kpick === k || !me.kpick && i === 0 || me.kpick && me.kpick !== 'none' && k !== 'none' && !me.kings.some(([x]) => x === me.kpick) && i === 0;   // 'none' = my own title: only that row is on
      return `<div class="item ${on ? 'done' : ''}"><div class="nm">${esc(t)}</div>${on ? '<span class="tag">✅ ใช้อยู่</span>' : B('ใช้', { t: 'ktitle', k }, 'primary')}</div>`; }).join('')}</div>` : ''}${me.mod && !me.admin ? (() => { const on = me.title === 'mod'; return `<div class="secT">🛡️ ฉายาผู้ช่วยดูแล</div><div class="list"><div class="item done"><div class="em">🛡️</div><div class="nm">${titleHtml('🛡️ ผู้ดูแลหมู่บ้าน', 6)}<span class="rtag r6">${RAR[6]}</span><small>ใช้ได้ตลอดที่เป็นผู้ช่วยดูแล</small></div>${B(on ? 'ใช้อยู่ ✓' : 'ใช้', { t: 'title', id: on ? '' : 'mod' }, on ? 'primary' : 'good')}</div></div>`; })() : ''}${(() => { const on = me.title === 'tid'; return `<div class="secT">🙏 ฉายาทิด</div><div class="list"><div class="item ${me.tid ? 'done' : ''}"><div class="em">🙏</div><div class="nm">${titleHtml('🙏 ทิด', 4)}<span class="rtag r4">${RAR[4]}</span><small>${me.tid ? 'ถาวร · 🧘 จิตใจสงบ: หิวช้าลง 10%' : 'บวชพระครบ 3 วันในเกม แล้วลาสิกขา'}</small></div>${me.tid ? B(on ? 'ใช้อยู่ ✓' : 'ใช้', { t: 'title', id: on ? '' : 'tid' }, on ? 'primary' : 'good') : ''}</div></div>`; })()}${(() => { const T = G.payTitle; if (!T) return ''; const has = me.vipT > Date.now() + clockOff, on = me.title === T.id; const left = has ? Math.ceil((me.vipT - Date.now() - clockOff) / 86400e3) : 0;
      return `<div class="secT">💖 ฉายาผู้สนับสนุน</div><div class="list"><div class="item ${has ? 'done' : ''}"><div class="em">💖</div><div class="nm">${titleHtml(T.title, T.r)}<span class="rtag r8">${RAR[8]}</span><small>${has ? `เหลืออีก ${left} วัน` : 'ได้จากแพ็กเติมเงิน ฿49 (30 วัน)'}</small></div>${has ? B(on ? 'ใช้อยู่ ✓' : 'ใช้', { t: 'title', id: on ? '' : T.id }, on ? 'primary' : 'good') : G.pay ? B('ดูแพ็ก', { fn: 'payPack', id: 'vip' }) : ''}</div></div>`; })()}<div class="secT">👑 ฉายาเศรษฐี (ซื้อด้วยเงิน)</div><div class="list">${(G.lux || []).map(T => { const has = (me.luxT || []).includes(T.id), on = me.title === T.id;
      return `<div class="item ${has ? 'done' : ''}"><div class="em">👑</div><div class="nm">${titleHtml(T.title, T.r)}<span class="rtag r${T.r}">${RAR[T.r] || ''}</span><small>${has ? 'เป็นเจ้าของแล้ว' : money(T.price)}</small></div>${has ? B(on ? 'ใช้อยู่ ✓' : 'ใช้', { t: 'title', id: on ? '' : T.id }, on ? 'primary' : 'good') : B(`ซื้อ ${money(T.price)}`, { t: 'luxbuy', id: T.id }, '', me.money < T.price)}</div>`; }).join('')}</div>`;
  if (p.avPick) {   // 🙂 pick a townsfolk picture + background colour, or a photo of your own (saved on the server, everyone sees it)
    const n = myPic || !avPk(myAvp) ? -1 : avIdx(me.name, me.gender, myAvp), b = avBgI(me.name, myAvp);
    return `${pcBack(pcGo({}))}<h2>🙂 รูปหน้า</h2><div class="sub">แตะรูปเพื่อใส่ทันที · ทุกคนในเมืองเห็นรูปนี้${myPic ? ' · ⚠️ รูปจากอัลบั้มจะถูกแทนที่' : ''}</div>
      <div class="avGrid">${Array.from({ length: 16 }, (_, i) => `<button class="avT${i === n ? ' on' : ''}" data-m='${JSON.stringify({ t: 'avpick', n: i, b })}' style="background:${AV_BG[b]}!important"><img src="assets/avatar/a${i}.webp?v=1" alt=""></button>`).join('')}</div>
      <div class="secT">🎨 สีพื้นหลัง</div><div class="avBgs">${AV_BG.map((c, i) => `<button class="avC${i === b ? ' on' : ''}" data-m='${JSON.stringify({ t: 'avpick', n: Math.max(0, n === -1 ? avIdx(me.name, me.gender, myAvp) : n), b: i })}' style="background:${c}!important"></button>`).join('')}</div>
      <div class="secT">📷 หรือใช้รูปอื่น</div><div class="grid2">${B('🙂 หน้าตัวละครของฉัน', { t: 'avpick', reset: 1 }, 'good')}${B('📷 รูปจากอัลบั้มในเครื่อง', { fn: 'photo' }, 'good')}${myPic ? B('🗑️ ลบรูปของฉัน', { fn: 'photoDel' }) : ''}</div>`;
  }
  if (p.frames) return `${pcBack({ fn: 'frames' })}<h2>🏵️ กรอบรูป</h2>${frameRows()}`;
  const sh = { of: '', pet: '', car: '', ach: [], ...(me.show || {}) }, shCv = { of: sh.of, pet: sh.pet, car: sh.car, hue: me.vpaint?.[sh.car] || 0, bg: sh.bg || 0, spic: mySPic, g: me.gender, lk: me.look || {}, wg: me.wgo ? 1 : 0 };
  const myAch = G.ach.filter(a => !a.nt && (me.ach || []).includes(a.id)).sort((x, y) => (y.r || 1) - (x.r || 1));
  if (p.showEd) {   // tabs (one category at a time), small tiles you tap directly, the preview stays on top while you pick
  const tab = p.shTab || 'of', tile = (on, inner, m) => `<div class="shTile ${on ? 'on' : ''}" data-m='${JSON.stringify({ t: 'show', ...m })}'>${inner}</div>`;
  const none = '<div class="shNone">🚫</div><small>ไม่โชว์</small>';
  const grid = tab === 'of' ? ['now', '', ...(me.outfits || [])].map(id => tile(id === 'now' ? !!sh.now : !sh.now && sh.of === id, `<canvas data-of="${id === 'now' ? P.get(myId)?.of || '' : id}" width="72" height="96"></canvas><small>${id === 'now' ? 'ชุดที่ใส่อยู่' : id ? esc(ofName(G.outfitDefs[id]) || id) : 'ชุดปกติ'}</small>`, { of: id }))
    : tab === 'pet' ? ['', ...(me.pets || []).filter(id => G.pets[id])].map(id => tile(sh.pet === id, id ? `<canvas data-pet="${id}" width="72" height="72"></canvas><small>${esc(me.pnames?.[id] || G.pets[id].name)}</small>` : none, { pet: id }))
    : tab === 'car' ? ['', ...(me.vehicles || []).filter(k => G.shop.vehicles[k])].map(k => tile(sh.car === k, k ? `<canvas class="vfit" data-spr="w_${k}_s" width="110" height="64"></canvas><small>${esc(G.shop.vehicles[k].name)}</small>` : none, { car: k }))
    : tab === 'bg' ? [`<div class="shTile ${mySPic ? 'on' : ''}" data-m='${JSON.stringify({ fn: 'spicPick' })}'><div class="shNone" style="${mySPic ? `background:url(${mySPic}) center/cover` : 'background:#fff'};width:64px;height:44px;border-radius:8px;line-height:44px">${mySPic ? '' : '📷'}</div><small>${mySPic ? 'เปลี่ยนรูป' : 'รูปของฉัน'}</small></div>`, ...(mySPic ? [`<div class="shTile" data-m='${JSON.stringify({ t: 'spic', data: '' })}'><div class="shNone">🗑️</div><small>ลบรูป</small></div>`] : []), ...SHOW_BG.map((b, i) => tile(!mySPic && (sh.bg || 0) === i, `<canvas data-show='{"bg":${i},"no":1}' width="160" height="100"></canvas><small>${b[0]}</small>`, { bg: i }))] : null;
  const achs = myAch.map(a => { const on = sh.ach.includes(a.id); return `<div class="item ${on ? 'done' : ''}"><div class="em">🏅</div><div class="nm">${titleHtml(a.title, a.r || 1)}</div>${B(on ? 'โชว์อยู่ ✓' : 'โชว์', { fn: 'showAch', id: a.id }, on ? 'primary' : 'good')}</div>`; }).join('');
  const tabs = [['of', '👕 ชุด'], ['pet', '🐾 สัตว์'], ['car', '🚗 รถ'], ['bg', '🌅 ฉาก'], ['ach', '🏅 เหรียญ']].map(([k, l]) => B(l, { fn: 'mtab', set: { shTab: k } }, tab === k ? 'primary' : '')).join('');
  return `${pcBack({ fn: 'showEd' })}<h2>🌅 ฉากโชว์</h2><div class="pcEd"><div class="shTop">${showCv(shCv, 640, 254)}<div class="tabs shTabs">${tabs}</div></div>
    <div>${grid ? `<div class="sub">แตะเพื่อเลือก · อันที่มีกรอบทองคืออันที่โชว์อยู่</div><div class="shGrid">${grid.join('')}</div>` : `<div class="sub">เลือกโชว์ได้ 3 เหรียญ · โชว์อยู่ ${sh.ach.length}</div><div class="list">${achs || '<div class="sub">ยังไม่มีเหรียญ ลองทำความสำเร็จดูนะ</div>'}</div>`}</div></div>`;
  }
  const tab = p.ptab === 'gear' || p.ptab === 'jobs' ? p.ptab : '';
  const head = `<h2>ข้อมูลผู้เล่น</h2><div class="fk pf">${fkTabBar([['', 'ข้อมูล'], ['gear', 'อุปกรณ์'], ['jobs', 'อาชีพ']].map(([k, l]) => [k, '', l, pcGo({ ptab: k })]), tab)}`;
  if (tab === 'jobs') return `${head}${pcJobs()}</div>`;
  if (tab === 'gear') return `${head}${pcGear()}</div>`;
  const top3 = sh.ach.map(id => myAch.find(a => a.id === id)).filter(Boolean).slice(0, 3), src = myPic || facePng(), st = avSt(myPic, me.name, myAvp), ph = me.pph || [];
  const dp = dreamPath(me.lifeGoal), dpc = !dp ? '' : dp.next ? Math.min(99, Math.floor(dp.value / dp.next.n * 100)) + '%' : '✓';
  return `${head}<div class="pcG">${pcHero({ mine: 1, seal: me.seal, name: me.name, adm: me.admin, src, st, fr: me.frame, sh: shCv, c: me.career, lv: me.lv, title: ti ? titleHtml(ti.title, ti.r) : '', med: top3.map(a => [a.title, a.r]), has: myAch.length,
    nums: [pcN(pfIc('i', 'money'), pcNum(me.worth), 'ทรัพย์สิน (LC)'), pcN(pfIc('i', 'like'), pcNum(me.plk), 'ไลค์', { fn: 'pcLike' }), pcGang(me.gang, { fn: 'open', kind: 'gang' })] })}
    <div class="pcSide"><div class="fkHd"><b>แต่งโปรไฟล์</b></div><div class="pcTs">${pcT(`<img class="pcMini" src="${src}"${st} alt="">`, 'รูปหน้า', pcGo({ avPick: 1 }))}${pcT(pfIc('i', 'title'), 'ฉายา', pcGo({ titles: 1 }), myAch.length || '')}${pcT(pfIc('i', 'frame'), 'กรอบรูป', pcGo({ frames: 1 }), (me.frames || []).length || '')}${pcT(pfIc('i', 'scene'), 'ฉากโชว์', pcGo({ showEd: 1 }))}${pcT(pfIc('i', 'aura'), 'ออร่า', { fn: 'open', kind: 'auras', set: { from: 'profile' } })}</div>
      <div class="fkHd"><b>เรื่องของฉัน</b></div><div class="pcTs">${pcT(pfIc('i', 'dream'), 'ความฝัน', { fn: 'open', kind: 'dreams', set: { from: 'profile' } }, dpc)}${G.photo ? pcT(pfIc('i', 'album'), 'อัลบั้มเมือง', { fn: 'open', kind: 'album', set: { from: 'profile' } }, `${Object.keys(me.alb || {}).length}/${G.photo.album.length}`) : ''}${pcT(pfIc('i', 'photo'), 'ช่างถ่ายให้', { fn: 'mtab', set: { pfPh: p.pfPh ? 0 : 1 } }, ph.length || '')}${pcT(pfIc('i', 'share'), 'การ์ดอวด', { fn: 'shareProf' })}${pcT(pfIc('i', 'persona'), 'การ์ดตัวตน', { fn: 'open', kind: 'persona', set: { from: 'profile' } })}</div>
      ${!p.pfPh ? '' : ph.length ? `<div class="alG">${ph.map((x, i) => `<div class="alP">${pplPic({ bg: 'park', L: [{ f: pplMe() }], h: .86, d: .04, c: 'alI' })}<b data-raw>${esc(x.by)}</b>${alStar(x.s)}</div>`).join('')}</div>` : '<div class="pcFar">ยังไม่มีรูป แตะผู้เล่นที่เป็นช่างภาพแล้วกดจ้างถ่ายรูปได้เลย</div>'}</div></div></div>`;
}
// 🛠️ the workshop with your job's own tool on the bench, then every other tool as a picture card with its level
function pcGear() {
  const T = G.gear?.types || {}, MX = (G.gear?.cost?.length || 13) - 1, best = {}, up = {};
  for (const [k, q] of Object.entries(me.inv || {})) if (q > 0 && G.items[k]?.kind === 'gear') { const { gt, glv } = G.items[k]; if (!best[gt] || glv > best[gt]) best[gt] = glv; }
  for (const u of me.gup || []) if (u?.t) { up[u.t] = u.to; best[u.t] ||= u.to - 1; }   // at the workshop right now
  const my = T[me.career] ? me.career : '', ml = best[my] || 0, tag = lv => lv ? `<u class="t${pcTier(lv)}">+${lv}</u>` : '';
  const next = up[my] ? `กำลังอัปเป็น +${up[my]} ที่ร้าน` : !ml ? `ชิ้นแรก ${money(T[my]?.price || 0)}` : ml < MX ? `ขั้นต่อไป +${ml + 1} ราคา ${money(G.gear.cost[ml + 1])}` : 'สูงสุดแล้ว';
  const card = t => { const lv = best[t] || 0; return `<div class="pfC${lv ? '' : ' off'}"><span class="ckP"><i>${pfIc('g', t)}</i>${tag(lv)}</span><b>${esc(T[t].name || t)}</b>${lv ? `<span class="pfL"><s class="t${pcTier(lv)}" style="width:${Math.max(9, lv / MX * 100).toFixed(0)}%"></s></span>` : ''}<small>${up[t] ? `กำลังอัปเป็น +${up[t]}` : lv ? `ขั้น ${lv} จาก ${MX}` : 'ยังไม่มี'}</small></div>`; };
  const rest = Object.keys(T).filter(t => t !== my).sort((a, b) => (best[b] || 0) - (best[a] || 0));
  return `<div class="pfH" style="--bg:url(${sftUrl('mech_bg')})"><span class="pfB"><i>${pfIc('g', my || 'workshop')}</i>${tag(ml)}</span></div>
    <div class="pfD"><small>${my ? `อุปกรณ์ประจำอาชีพ${me.jx?.tool > 0 ? ` เงินงาน +${me.jx.tool}%` : ''}` : `อัปได้ถึง +${MX} ที่ร้านช่างเปี๊ยก`}</small><h4>${my ? esc(T[my].name) : 'อัปอุปกรณ์'}</h4>${my ? `<span class="pfP">${Array.from({ length: MX }, (_, i) => `<i${i < ml ? ` class="t${pcTier(i + 1)}"` : ''}></i>`).join('')}</span><p>${next}</p>` : ''}<div class="fkBt">${B('พาไปร้านช่างเปี๊ยก', { fn: 'guide', key: 'toolshop' }, 'primary')}</div></div>
    <div class="fkHd"><b>${my ? 'อุปกรณ์อื่น' : 'อุปกรณ์ทั้งหมด'}</b><small>มีแล้ว ${rest.filter(t => best[t]).length} จาก ${rest.length} ชิ้น</small></div><div class="pfG">${rest.map(card).join('')}</div>`;
}
// 💼 you at work on top, then the jobs you did (from me.jh), then the ones to try: each card is its workplace; tap one = FKPOP.jbOne (jobview.js)
const pcJbg = id => `assets/shift/s/${id === 'mechanic' ? 'mech' : id}.webp?v=1`;   // small pictures of the shift scenes: tools/cut_shift_small.py
function pcJobs() {
  const h = new Map((me.jh || []).map(j => [j.c, j])), my = G.careers[me.career], jx = me.jx, hasJob = me.career && me.career !== 'none', at = c => esc(tr(jbPl(c)));
  const all = Object.keys(G.careers).filter(id => id !== 'none' && id !== me.career && (!G.careers[id].secret || h.has(id))), did = all.filter(id => h.has(id)).sort((x, y) => h.get(y).L - h.get(x).L), fresh = all.filter(id => !h.has(id));
  const card = id => { const j = h.get(id); return `<button class="pfJ" ${pcM({ fn: 'fkPop', k: 'jbOne', id })}><span style="background-image:url(${pcJbg(id)})">${j ? `<u>Lv.${j.L}</u>` : ''}</span><i>${pfIc('c', id)}</i><b>${esc(G.careers[id].name)}</b><small>${j ? esc(j.t) : at(id)}</small></button>`; };
  const group = (t, L, s) => L.length ? `<div class="fkHd"><b>${t}</b><small>${s}</small></div><div class="pfG j">${L.map(card).join('')}</div>` : '';
  return `${hasJob ? `<div class="pfH" style="--bg:url(${sftUrl((me.career === 'mechanic' ? 'mech' : me.career) + '_bg')})"><canvas data-of="${me.career}" width="72" height="96"></canvas></div>
    <div class="pfD"><small>อาชีพปัจจุบัน${h.get(me.career) ? ' ขั้น' + esc(h.get(me.career).t) : ''}</small><h4>${esc(my.name)} <em>Lv.${me.lv}</em></h4>${!jx ? '' : jx.max ? '<p>เลเวลสูงสุดแล้ว</p>' : jbBar(jx.cur, jx.need)}<div class="fkBt">${B('งานของฉัน', { fn: 'open', kind: 'career' }, 'primary')}${B('ดูข้อมูล', { fn: 'fkPop', k: 'jbOne', id: me.career })}</div></div>`
    : '<p class="ckN">ยังไม่มีอาชีพ แตะอาชีพที่สนใจเพื่อดูว่าทำอะไร แล้วกดเดินไปสมัคร</p>'}${group('อาชีพที่เคยทำ', did, 'กลับไปทำต่อได้ เลเวลยังอยู่')}${group('อาชีพที่น่าลอง', fresh, `${fresh.length} อาชีพ`)}`;
}
// ---- other people
const pcOther = (inf, o) => ({ name: inf?.name || o?.name || '', src: facePic(inf?.pic, inf?.name || o?.name, o?.g ?? inf?.sh?.g, inf?.avp, o || inf?.sh), st: avSt(inf?.pic, inf?.name || o?.name, inf?.avp), fr: inf?.fr ?? -1, sh: inf?.sh || { of: o?.of || '', bg: 0, g: o?.g, lk: o?.lk || {} }, med: (inf?.ach || []).slice(0, 3), seal: inf?.seal, bio: inf?.bio || '',
  more: inf ? [`🎣 ตกปลา Lv.${inf.fishLv}`, `📅 อยู่ในเมือง ${inf.days} วัน`, inf.home ? '🏠 มีบ้าน' : '', inf.degree ? '🎓 จบปริญญา' : '', inf.phone ? `📱 ${esc(inf.phone)}` : ''].filter(Boolean).map(x => `<span>${x}</span>`).join('') + (inf.gear || []).map(([t, lv]) => `<span class="t${pcTier(lv)}">${G.gear?.types[t]?.icon || ''} ${esc(G.gear?.types[t]?.name || t)} +${lv}</span>`).join('') : '' });
const pcMail = n => pcT('<img src="assets/hud/mail.webp?v=d3" alt="">', 'จดหมาย', { fn: 'open', kind: 'mail', set: { to: n } });
// 🏡 their home with its picture: one tap = at the gate (every home is open while its owner is online)
const pcHome = (inf, on) => inf?.home && !(inf.me || inf.id === myId) ? `<button class="pcHm" ${pcM({ fn: 'homeVisit', id: inf.id })}${on ? '' : ' disabled'}>${hmPic(inf.hlv)}<span><b>เยี่ยมชมบ้าน</b><small>${on ? esc(G.homeLv[inf.hlv - 1]?.name || 'บ้าน') : 'ไปได้ตอนเจ้าของบ้านออนไลน์'}</small></span></button>` : '';
// what you can do with this player because of their work, their car or yours: a picture, one line, the button
const pcDo = (bg, t, s, x) => `<div class="pcDo"><div class="pcDh">${bg[0] === '<' ? `<i class="car">${bg}</i>` : `<i style="--bg:url(${pcJbg(bg)})"></i>`}<span><b>${t}</b><small>${s}</small></span></div><div class="pcDb">${x}</div></div>`;
const pcAmt = (id, l, v, lo, hi) => `<label>${l}<input id="${id}" type="number" inputmode="numeric" value="${v}" min="${lo}"${hi ? ` max="${hi}"` : ''}>LC</label>`;
function playerPage(p) {
  const o = P.get(p.pid); if (!o) return '';
  const m = P.get(myId), d = m ? Math.hypot(o.x - m.x, o.y - m.y) : Infinity, far = d > 5.5;
  if (o.npc) {
    if (o.wk && o.desc) return `<h2>${esc(o.name)} <span class="tag">NPC</span></h2><div class="sub">${esc(o.desc)}</div>`;
    if (o.wk) return `<h2>${CAREER_ICON(o.c)} ${esc(o.name)} <span class="tag">NPC</span></h2><div class="sub">ทำงาน${G.careers[o.c]?.name || ''}แทน เพราะตอนนี้ไม่มีผู้เล่นทำงานนี้ออนไลน์${o.c === 'police' ? ' · สายตรวจจะวิ่งไล่จับคนที่ถูกแจ้งความ' : ''}</div>`;
    return `<h2>🏘️ ${esc(o.name)} <span class="tag">ชาวเมือง</span></h2><div class="sub">ชาวบ้านที่เดินไปมาในเมือง ทักทายกันได้ในแชท</div>`;
  }
  const v = G.shop.vehicles[o.veh], food = o.c === 'monk' ? Object.entries(me.inv).filter(([id, q]) => q > 0 && G.items[id]?.eat?.hunger > 0).slice(0, 6) : [];
  const known = (me.contacts || []).some(c => c.n === o.name), inf = infoCache.get(o.id), like = inf && inf.plk != null, liked = !!inf?.plkT;
  const hero = pcHero({ ...pcOther(inf, o), name: o.name, adm: o.adm, c: o.c, lv: o.lv, title: eerTitle(titleHtml(o.title, o.tr), o), tag: o.afk ? '<span class="tag">💤 ไม่อยู่</span>' : '',
    nums: [pcN(pfIc('i', 'money'), inf ? pcNum(inf.worth) : '…', 'ทรัพย์สิน (LC)'), pcN(pfIc('i', 'like'), like ? pcNum(inf.plk) : '…', 'ไลค์'), pcGang(o.gg && { icon: o.gg[0], name: o.gg[1], color: o.gg[2] })] });
  return `<h2>ข้อมูลผู้เล่น</h2><div class="fk pf po">${p.from === 'friends' ? fkTop('', { fn: 'open', kind: 'friends' }, 'ข้อมูลผู้เล่น') : fkName('ข้อมูลผู้เล่น')}<div class="pcG">${hero}<div class="pcSide">
    <div class="pcTs n4">${like ? pcT(pfIc('i', 'like'), liked ? 'ส่งแล้ววันนี้' : 'กดหัวใจ', { t: 'plike', id: o.id }, '', liked) : ''}${pcT(known ? '✅' : '➕', known ? 'เพื่อนกันแล้ว' : 'เพิ่มเพื่อน', { t: 'req', kind: 'phone', to: o.id }, '', far || known)}${pcT('🤝', 'แลกเปลี่ยน', { fn: 'tradeReq', to: o.id }, '', far)}${pcMail(o.name)}</div>
    ${me.admin && !o.adm ? `<div style="margin:6px 0">${B('👻 สิง (ดูสดๆ ผู้เล่นไม่รู้)', { fn: 'posGo', id: o.id }, 'primary')}</div>` : ''}
    ${far ? '<div class="pcFar">📍 อยู่ไกลไป เดินเข้าไปใกล้ๆ ก่อนถึงจะกดได้</div>' : ''}
      ${o.c === 'photographer' ? pcDo('<span class="pcDe">📸</span>', 'จ้างถ่ายรูป', 'รูปไปอยู่ในโปรไฟล์คุณ ภาพเบลอคืนเงิน', pcAmt('phFee', 'ค่าจ้าง', 300, G.photo?.fee[0] || 100, G.photo?.fee[1] || 5000) + B('จ้างเลย', { fn: 'phHire', id: o.id }, 'primary', far)) : ''}
      ${o.jl ? pcDo('police', `<span data-raw>${esc(o.name)}</span> ติดคุกอยู่`, 'ช่วยจ่ายค่าประกัน เขาจะออกมาได้ทันที', B('ประกันตัวให้', { t: 'bail', id: o.id }, 'primary', !!me.jail)) : o.wd && !me.crook ? pcDo('police', `ติดหมายจับ ${'⭐'.repeat(o.wd)}`, 'เข้าไปใกล้ๆ แล้วกดจับกุมได้', B('จับกุม', { t: 'arrest', id: o.id }, 'primary', far)) : ''}
      ${me.mod && !o.adm ? `<div class="grid2">${B('ปิดเสียง', { fn: 'modMute', to: o.id, n: o.name }, 'warn')}${B('เตะออก', { fn: 'modKick', to: o.id, n: o.name }, 'bad')}</div>` : ''}
      ${v && v.kind !== 'heli' && !v.mount && o.veh !== 'escoot' ? pcDo(crPic(o.veh, 72, 50), me.pass === o.id ? 'คุณนั่งไปด้วยอยู่' : `กำลังขี่${esc(v.name)}`, me.pass === o.id ? 'ลงได้ทุกเมื่อ' : 'ขอไปด้วยกันได้ เขาต้องกดรับก่อน', B(me.pass === o.id ? 'ลงรถ' : v.kind === 'moto' ? 'ขอซ้อนท้าย' : 'ขอขึ้นรถ', me.pass === o.id ? { t: 'hopoff' } : { t: 'req', kind: 'hop', to: o.id }, 'primary', far && me.pass !== o.id)) : ''}
      ${job('doctor') ? pcDo('doctor', 'เสนอปฐมพยาบาล', 'ตั้งค่ารักษาเอง เขาต้องกดรับก่อน', pcAmt('feeIn', 'ค่ารักษา', 200, 0, 1000) + B('เสนอรักษา', { fn: 'heal', to: o.id }, 'primary', far)) : ''}
      ${o.c === 'monk' ? pcDo('monk', 'ใส่บาตรพระ', 'ได้บุญ ความสุขเพิ่ม และพร 10 นาที', food.length ? `<div class="pcFd">${food.map(([id]) => `<button ${pcM({ t: 'alms_give', to: o.id, item: id })}${far ? ' disabled' : ''}>${itemIco(id, 40, 40)}<b>${esc(G.items[id].name)}</b></button>`).join('')}</div>` : B('ไปซื้อของใส่บาตร', { fn: 'guide', key: 'tshop' })) : ''}
      ${o.c === 'beggar' ? pcDo('beggar', 'บริจาคให้ขอทาน', 'อิ่มบุญ ความสุขเพิ่ม', pcAmt('donIn', 'ให้เงิน', 20, 1) + B('บริจาค', { fn: 'donate', to: o.id }, 'primary', far)) : ''}
    ${pcHome(inf, 1)}<div class="grid2 pcEnd">${B((me.blk || []).includes(o.name) ? '🔓 เลิกบล็อก' : '🔇 บล็อก', { fn: 'block', to: o.id, n: o.name })}${B('🚩 รายงาน', { fn: 'report', to: o.id, n: o.name })}</div></div></div></div>`;
}
function fbProfPage(p) {   // 📘 a post writer's page from the lifebook feed (works when they're offline too)
  const inf = fbInfo.get(p.iid), back = `<h2>ข้อมูลผู้เล่น</h2><div class="fk pf po">${fkTop('', { fn: 'social', k: 'ideas' }, 'ข้อมูลผู้เล่น')}`;
  if (!inf) return `${back}<p class="ckN">กำลังโหลด...</p></div>`;
  return `${back}<div class="pcG">${pcHero({ ...pcOther(inf), adm: inf.adm, c: inf.c, lv: inf.lv, title: titleHtml(inf.title, inf.tr), tag: `<span class="tag">${inf.on ? '🟢 ออนไลน์' : '⚪ ออฟไลน์'}</span>`,
    nums: [pcN(pfIc('i', 'money'), pcNum(inf.worth), 'ทรัพย์สิน (LC)'), pcN(pfIc('i', 'like'), pcNum(inf.plk), 'ไลค์')] })}
    <div class="pcSide"><div class="pcTs n4">${pcT(inf.known ? '✅' : '➕', inf.known ? 'เพื่อนกันแล้ว' : 'เพิ่มเพื่อน', { t: 'fbadd', id: p.iid }, '', inf.known || !inf.on)}${pcMail(inf.name)}</div>${pcHome(inf, inf.on)}${inf.known || inf.on ? '' : '<div class="pcFar">เพิ่มเพื่อนได้ตอนเขาออนไลน์ (เขาต้องกดรับ) · ส่งจดหมายได้ตลอด</div>'}</div></div></div>`;
}
Object.assign(FN, {
  pcGo(m) { Object.assign(panel, { titles: false, frames: false, showEd: false, avPick: '', pfPh: 0, bioEd: 0 }, m.set); refreshPanel(true); const s = $('#panelBody')?.parentElement; if (s) s.scrollTop = 0; },   // another page of this window: always from its top
  bioEdit() { panel.bioEd = 1; refreshPanel(true); const i = $('#bioIn'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } },
  bioSave() { const v = $('#bioIn')?.value.trim(); if (v == null) return; panel.bioEd = 0; if (v !== (me.bio || '')) { send({ t: 'bio', v }); me.bio = v; } refreshPanel(true); },
  pcLike: () => toast('แตะรูปคนอื่นแล้วกดหัวใจให้กันได้วันละครั้ง', '❤️'),
});
