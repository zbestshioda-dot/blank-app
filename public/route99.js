'use strict';
// 🚌 the main story window (part of game.js; split from daily.js and redone 23 Dec, user ask): a cinema card with the one thing to do now, under it the bus of line 99 —
// every chapter is a window of the bus: lit = played (tap = watch it again), shining = you are here, fogged = still ahead. The endings are tickets.
// Season 1 = the day bus, season 2 = the night bus, season 3 = the red bus. Small pictures assets/ms/s + assets/end/s (tools/cut_folks.py); look = public/css/folks.css
const r9Got = () => !!MSV?.endings.some(e => e.name);
const r9Can = n => n === 1 || (n === 2 ? !!G.s2 && (me.admin || r9Got()) : !!G.s3 && (me.admin || G.s3.open && !!me.s2?.done));
const r9Auto = () => r9Can(3) && me.s2?.done ? 3 : r9Can(2) && MSV.end ? 2 : 1;   // open on the season that has something to do
// a window: { n: number, t: title, s: 'ok' played | 'on' here | '' ahead, bg: small picture, m: what a tap does }
const r9W = w => `<button class="r9W ${w.s}" data-m="${svJ(w.m)}" style="--bg:url(/${fkMs(w.s ? w.bg : w.bg + '_f', 1)})" aria-label="${esc(`บทที่ ${w.n} ${w.s ? w.t : 'ยังไม่ถึง'}`)}"><i>${w.n}</i>${w.s ? `<b>${esc(w.t)}</b>` : ''}${w.s === 'ok' ? '<u></u>' : ''}</button>`;
const r9Bus = (c, sign, k, wins) => `<div class="r9 ${c}"><div class="r9S"><b>99</b><span>${sign}</span><small>${k}</small></div><div class="r9G">${wins.map(w => typeof w === 'string' ? w : r9W(w)).join('')}</div><div class="r9F"><i></i><i></i></div></div>`;
const r9Win = (i, at, n, t, bg, play) => ({ n, t, bg, s: i < at ? 'ok' : i === at ? 'on' : '', m: i < at || me.admin ? play : i === at ? { fn: 'r9Top' } : { fn: 'r9Fog', n } });
// who the step is about: their face and where they are now
const r9Who = f => f ? `<button class="fkRow face" data-m="${svJ({ fn: 'fkOpen', id: f.id, from: 'ms' })}"><span class="fkF">${fkPic(f, true)}</span><span><b>${esc(fkNm(f))}</b><small>${f.gone ? '🕯️ ในความทรงจำ' : f.doing ? `📍 ${esc(tr(f.doing))}` : esc(f.about || '')}</small></span><u></u></button>` : '';
const r9Row = (ic, t, sub, m) => `<${m ? 'button' : 'div'} class="fkRow${m ? '' : ' off'}"${m ? ` data-m="${svJ(m)}"` : ''}><i>${ic}</i><span><b>${t}</b><small>${sub}</small></span>${m ? '<u></u>' : ''}</${m ? 'button' : 'div'}>`;
const r9Mini = (bg, k, t, p, b) => `<div class="fkHero mini"><img src="${bg}" alt="" loading="lazy"><div class="fkDo"><small>${k}</small><b>${t}</b><p>${p}</p>${b ? `<div class="fkBt">${b}</div>` : ''}</div></div>`;
const r9Bar = (t, a, n) => `<div class="r9Q${a >= n ? ' ok' : ''}"><span>${t}</span><b>${Math.min(a, n)}/${n}</b><s><u style="width:${Math.min(100, 100 * a / n)}%"></u></s></div>`;
function r9S1(v) {
  const st = v.step, f = st?.npc && folkById(st.npc), E = v.end && v.endings.find(e => e.k === v.end), n = v.endings.filter(e => e.name).length;
  const full = st?.k === 'do' ? (st.prog || 0) >= st.n : st?.k === 'give' ? (me.inv?.[st.item] ?? st.have ?? 0) >= st.n : true, lbl = { talk: 'คุยตอนนี้', give: 'ให้ตอนนี้', do: 'รายงานผล' }[st?.k] || 'ไปต่อ', adv = { fn: 'msAdv' };
  const b = !st ? B(`เริ่มรอบที่ ${v.run + 1}`, { fn: 'msNew' }, 'primary') : st.k === 'choice' ? B('ตัดสินใจ', { fn: 'msAsk' }, 'primary') : st.k === 'scene' ? B('ดูฉากต่อ', adv, 'primary')
    : st.k === 'go' ? fkPlace(st, adv) : f && !f.gone && !fkNear(f) ? fkMeet(f, full ? 'primary' : '') : B(lbl, adv, 'primary', !full);
  const hero = !st ? fkHero({ c: 'cine', bg: `assets/end/${v.end || 'happy'}.webp`, k: `จบรอบที่ ${v.run} แล้ว`, t: esc(E?.name || 'ถึงปลายทาง'), p: 'ถ้าเลือกต่างไป เรื่องจะจบอีกแบบ · เงิน บ้าน อาชีพ ของ และความสนิทอยู่ครบ', b })
    : fkHero({ c: 'cine', bg: fkMs(v.bg), m: st.k === 'scene' ? adv : st.k === 'choice' ? { fn: 'msAsk' } : null, k: `บทที่ ${v.ch + 1}/${v.total}${v.run > 1 ? ` · รอบที่ ${v.run}` : ''}`, t: esc(v.chs[v.ch]), pips: fkPips(v.si, v.sn), p: esc(msHint(st)), b,
      x: r9Who(f) + (v.pay ? `<p class="fkTip">จบบทนี้ได้ ${money(v.pay)}</p>` : '') });
  const end = `<button class="r9W end ${E ? 'ok' : ''}" data-m="${svJ({ fn: 'r9End' })}" style="--bg:url(/${E ? `assets/end/s/${v.end}.webp` : fkMs('epilogue_f', 1)})"><b>ปลายทาง</b><small>${n}/${v.endings.length}</small></button>`;
  const ep = me.ep || {}, epi = !(r9Got() || me.admin) ? '' : r9Mini(fkMs('epilogue', 1), 'บทที่ 9–10', 'หลังเที่ยวสุดท้าย', ep.done ? `จบแล้ว · คุณเลือก${ep.done === 'architect' ? 'เปิดประตูเมือง' : 'เป็นผู้พิทักษ์เมือง'}` : ep.st ? 'ผ่านบทที่ 9 แล้ว เลือกชะตาของเมืองได้เลย' : 'มีป้ายรถเมล์ริมทะเลที่ไม่เคยเห็น กับกล่องเหล็กที่ล็อกรหัสไว้ · ได้ 6,000 LC + 💎20',
    ep.done ? B('ดูอีกครั้ง', { t: 'epilogue', op: 'read' }) : B(ep.st ? 'ดูบันทึกในกล่อง' : 'ไปที่ป้ายที่ 0', { t: 'epilogue', op: 'read' }, 'primary'));
  const bd = v.b.filter(([, k]) => k).sort((a, b) => b[1] - a[1]);
  return `${hero}<div class="fkHd"><b>เส้นทาง</b><small>รู้ความจริงแล้ว ${v.clues}/5</small></div>
    ${r9Bus('', E ? esc(E.name || '') : 'ปลายทาง ยังไม่มีใครรู้', `${Math.min(v.end ? v.total : v.ch, v.total)}/${v.total}`, [...v.chs.map((t, i) => r9Win(i, v.end ? 99 : v.ch, i + 1, t, `ch${i + 1}`, { t: 'ms', a: 'replay', ch: i })), end])}${epi}
    <div class="fkHd" id="r9E"><b>ตั๋วปลายทาง</b><small>ไปถึงแล้ว ${n}/${v.endings.length}</small></div>
    <div class="r9T">${v.endings.map(e => `<div class="${e.name ? 'got' : ''}"><img src="assets/end/s/${e.k}${e.name ? '' : '_f'}.webp" alt="" loading="lazy"><span><small>${e.name ? `${esc(e.tag)} · รอบที่ ${e.run}` : 'คำใบ้'}</small><b>${esc(e.name || e.hint)}</b></span></div>`).join('')}</div>
    ${bd.length ? `<div class="fkHd"><b>คนที่ผูกพันในรอบนี้</b></div><div class="r9P">${bd.map(([id, k]) => { const o = folkById(id); return `<button data-m="${svJ({ fn: 'fkOpen', id, from: 'ms' })}"${o ? '' : ' disabled'}><span class="fkF">${o ? fkPic(o, k > 0) : '🙂'}</span><b>${esc(msNm(id) || id)}</b><small>${v.love === id ? '💘' : k > 0 ? '❤️'.repeat(Math.min(3, Math.ceil(k / 3))) : '💔'}</small></button>`; }).join('')}</div>` : ''}
    ${v.log.length ? `<details class="fkMem"><summary><b>สิ่งที่เลือกไว้ในรอบนี้</b><i>${v.log.length}</i></summary>${v.log.map(([c, t]) => `<p><i>บท ${c + 1}</i>${esc(t)}</p>`).join('')}</details>` : ''}
    <div class="fkHd"><b>ของในเมืองที่เกี่ยวกับเรื่องนี้</b></div>${r9Row('🗝️', 'สมุดล่าความลับเมือง', `เจอแล้ว ${(me.eggsFound || []).length}/${G.eggBook?.length || 18}`, { fn: 'openEggBook' })}${r9Row('🔍', 'ถอดรหัสความทรงจำ', 'ไขสำเร็จครั้งแรกของวัน ได้ 1,500 LC + 💎5', { fn: 'openMemLock' })}${r9Row('🔮', 'การ์ดตัวตนของคุณ', 'ดูว่าคุณเป็นคนแบบไหน แล้วแชร์ให้เพื่อน', { fn: 'openPersona' })}`;
}
// 🌌 season 2 «เงาใต้เมือง»: a chapter opens by living in town and reading one letter a day
const R9_GL = { shards: '🧩 เศษความทรงจำ', fish: '🐟 ตกปลา', harvest: '🌾 เก็บเกี่ยวผัก', dungeon: '⛏️ ลงถ้ำสมบัติ', jobDone: '💼 ทำงานสำเร็จ', cooked: '🍳 ทำอาหาร', merit: '🙏 ทำบุญ', missions: '📋 ภารกิจรายวัน' };
function r9S2() {
  const s = me.s2 || {}, A = G.s2, at = s.done ? 99 : s.ch || 0, c = A[Math.min(at, A.length - 1)], si = s.st || 0, st = s.done ? null : c.steps[si], fin = !s.done && c.choices && si >= c.steps.length, last = A[A.length - 1].choices || [], E = s.done && last.find(x => x.id === s.done);
  const nm = t => esc(String(t).replace(/^[^\p{L}]+/u, '').split(' — ')[0]), sub = t => esc(String(t).split(' — ')[1] || '');
  const need = !s.done && !si && c.gate ? Object.entries(c.gate).map(([k, n]) => [R9_GL[k] || k, k === 'shards' ? s.shards || 0 : me.stats?.[k] || 0, n]) : [], shut = !me.admin && need.some(([, a, n]) => a < n), adv = { t: 's2', op: 'adv' };
  const have = st?.k === 'give' ? me.inv?.[st.item] || 0 : 0;
  const hero = s.done ? fkHero({ c: 'cine', bg: fkMs(E?.bg || c.bg), k: 'จบภาค 2 แล้ว', t: nm(E?.t || c.t), p: 'แตะหน้าต่างรถเพื่อดูแต่ละบทย้อนหลังได้' })
    : fin ? fkHero({ c: 'cine', bg: fkMs(c.bg), k: `บทที่ ${c.ch} · เลือกตอนจบ`, t: esc(c.t), p: 'ทุกการตัดสินใจพาคุณมาถึงตรงนี้ เลือกด้วยหัวใจของคุณเอง', x: `<div class="r9Ch">${c.choices.map(o => `<button data-m="${svJ({ t: 's2', op: 'choose', id: o.id })}"><b>${nm(o.t)}</b><small>${sub(o.t)}</small></button>`).join('')}</div>` })
    : shut ? fkHero({ c: 'cine', bg: fkMs(c.bg), k: `บทที่ ${c.ch} · ยังไม่เปิด`, t: esc(c.t), p: 'ใช้ชีวิตในเมืองไปเรื่อย ๆ ครบเมื่อไรบทนี้เปิดเอง', x: need.map(q => r9Bar(...q)).join('') })
    : fkHero({ c: 'cine', bg: fkMs((c.steps[Math.max(0, si - 1)] || {}).bg || c.bg), k: `บทที่ ${c.ch}/${A[A.length - 1].ch}`, t: esc(c.t), pips: fkPips(si, c.steps.length), p: esc(st?.label || '') + (st?.k === 'give' ? ` (มี ${Math.min(have, st.n || 1)}/${st.n || 1})` : ''),
      b: !st ? '' : st.k === 'go' ? fkPlace(st, adv) : B(st.k === 'choice' ? 'ตัดสินใจ' : st.k === 'give' ? 'มอบของ' : 'ดูฉากนี้', adv, 'primary', st.k === 'give' && !me.admin && have < (st.n || 1)) });
  const read = s.dDay === new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10) && !me.admin;
  return `${hero}${read ? r9Row('💌', 'อ่านจดหมายวันนี้แล้ว', `เศษความทรงจำ ${s.shards || 0} ชิ้น · พรุ่งนี้มีฉบับใหม่`) : r9Row('💌', 'จดหมายจากชาวเมือง', `เปิดอ่านได้ 250 LC + เศษความทรงจำ 1 ชิ้น (มี ${s.shards || 0})`, { t: 's2', op: 'daily' })}${me.admin ? r9Row('🌑', 'เงา 03:17 บุกน้ำพุ', 'เปิดอีเวนต์ทั้งเมือง (แอดมิน)', { t: 'rift', op: 'start' }) : ''}
    <div class="fkHd"><b>เที่ยวกลางคืน</b><small>จบครบได้ 114,000 LC + 💎290</small></div>
    ${r9Bus('night', E ? nm(E.t) : 'เที่ยว 03:17 · ใต้เมือง', `${Math.min(at, A.length)}/${A.length}`, [...A.map((x, i) => r9Win(i, at, x.ch, x.t, x.bg, { t: 's2', op: 'replay', i })), `<div class="r9W end ${E ? 'ok' : ''}" style="--bg:url(/${fkMs(E ? 'n_pier_dawn' : 'n_pier_dawn_f', 1)})"><b>ตอนจบ</b>${E ? '<small>ไปถึงแล้ว</small>' : ''}</div>`])}`;
}
// 🎫 season 3 «คนที่คุณยังไม่ได้บอก»: one chapter a day; the answers to its questions stay in this browser
function r9S3() {
  const s = me.s3 || { ch: 0, st: 0, f: {}, cday: -1, dead: {}, lt: {} }, A = G.s3.ch, c = A[s.ch], f = s.f || {}, today = Math.floor((Date.now() + 7 * 3600e3) / 864e5), ok = x => !x || x.split('&').every(k => k[0] === '!' ? !f[k.slice(1)] : !!f[k]);
  let i = s.st || 0; while (c && c.steps[i] && !ok(c.steps[i].if)) i++;
  const st = c?.steps[i], shut = c && !me.admin && !s.st && s.ch > 0 && today <= s.cday, n = x => Number.isInteger(x.ch) ? x.ch : '★', adv = { t: 's3', op: 'adv' }, on = st?.k === 'stat' && s.sb != null, did = on ? Math.max(0, (me.stats?.[st.stat] || 0) - s.sb) : 0;
  const E = Object.entries(G.s3.ends || {}), got = k => s.end?.[k] != null, nE = E.filter(([k]) => got(k)).length, rode = !me.admin && today <= (s.rd ?? -1);
  const hero = !c ? fkHero({ c: 'cine', bg: fkMs('n_pier_dawn'), k: 'จบภาค 3 แล้ว', t: nE >= E.length ? 'ถึงปลายทางครบทุกเที่ยว' : 'รถสาย 99 ยังวิ่งอยู่', p: nE >= E.length ? 'ขอบคุณที่ขึ้นรถมาด้วยกันจนสุดสาย' : rode ? 'พรุ่งนี้ขึ้นเที่ยวใหม่ได้อีก 1 เที่ยว' : 'แตะตั๋วด้านล่าง ขึ้นเที่ยวใหม่ได้วันละเที่ยว' })
    : fkHero({ c: 'cine', bg: fkMs((c.steps[Math.max(0, i - 1)] || {}).bg || c.bg), k: Number.isInteger(c.ch) ? `บทที่ ${c.ch}` : 'บทพิเศษ', t: esc(c.t), pips: shut ? '' : fkPips(i, c.steps.length), p: shut ? 'เปิดพรุ่งนี้ · วันละ 1 บท' : esc(st?.label || ''), x: on ? r9Bar('ทำไปแล้ว', did, st.n) : '',
      b: shut || !st ? '' : st.k === 'go' ? fkPlace(st, adv) : B(on ? 'รายงานผล' : 'ดูฉากนี้', adv, 'primary', on && did < st.n) });
  const mail = Object.entries(G.s3.letter).filter(([w]) => s.dead?.[w] != null && !s.lt?.[w]).map(([w, t]) => { const left = G.s3.ld - (today - s.dead[w]); return left <= 0 || me.admin ? r9Row('💌', esc(t), 'มีจดหมายถึงคุณ แตะเพื่อเปิดอ่าน', { t: 's3', op: 'letter', who: w }) : r9Row('💌', 'จดหมายกำลังเดินทางมา', `อีก ${left} วันถึง`); }).join('');
  return `${hero}${mail}<div class="fkHd"><b>เที่ยวสีแดง</b><small>วันละ 1 บท</small></div>${r9Bus('red', 'ถึง คนที่ยังไม่ได้บอก', `${Math.min(s.ch, A.length)}/${A.length}`, A.map((x, k) => ({ ...r9Win(k, s.ch, n(x), x.t, x.bg, { t: 's3', op: 'replay', i: k }) })))}${nE ? `<div class="fkHd"><b>ตั๋วปลายทาง</b><small>ไปถึงแล้ว ${nE}/${E.length}</small></div><div class="r9T">${E.map(([k, [t, h, bg]]) => `<div class="${got(k) ? 'got' : ''}" role="button" tabindex="0" data-m="${svJ({ t: 's3', op: 'ride', k })}"><img src="${fkMs(bg + (got(k) ? '' : '_f'), 1)}" alt="" loading="lazy"><span><small>${got(k) ? 'แตะเพื่อดูอีกครั้ง' : 'คำใบ้'}</small><b>${esc(got(k) ? t : h)}</b></span></div>`).join('')}</div>` : ''}<p class="fkTip">คำตอบส่วนตัวของคุณเก็บไว้ในเครื่องนี้เท่านั้น</p>`;
}
function msPanel(p) {
  const v = MSV; if (!v) return '<h2>เรื่องหลัก</h2><div class="fk"><div class="fkNo">กำลังโหลด...</div></div>';
  const on = p.ss && r9Can(p.ss) ? p.ss : r9Auto(), T = [[1, 'สาย 99'], [2, 'เงาใต้เมือง'], [3, 'คนที่คุณยังไม่ได้บอก']].filter(([n]) => r9Can(n) || n === 2 && G.s2);
  return `<h2>${['', 'สาย 99 ไม่เคยถึงปลายทาง', 'เงาใต้เมือง', 'คนที่คุณยังไม่ได้บอก'][on]}</h2><div class="fk">${fkTabs()}${T.length > 1 ? `<div class="r9N">${T.map(([n, t]) => `<button class="${on === n ? 'on' : ''}${r9Can(n) ? '' : ' no'}" data-m="${svJ({ fn: 'r9Go', n })}"><small>ภาค ${n}</small><b>${r9Can(n) ? t : 'ยังไม่เปิด'}</b></button>`).join('')}</div>` : ''}${[0, r9S1, r9S2, r9S3][on](v)}</div>`;
}
Object.assign(FN, {
  r9Go(m) { if (!r9Can(m.n)) return toast('เล่นเรื่องสาย 99 ให้จบสักแบบก่อน แล้วภาค 2 จะเปิด', '🔒', false); panel.ss = m.n; refreshPanel(true); FN.r9Top(); },
  r9Fog(m) { toast(`บทที่ ${m.n} ยังไม่ถึง เล่นบทก่อนหน้าให้จบก่อนนะ`, '🔒', false); },
  r9Top() { $('#panel .sheet')?.scrollTo({ top: 0, behavior: 'smooth' }); },
  r9End() { $('#r9E')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); },
});
