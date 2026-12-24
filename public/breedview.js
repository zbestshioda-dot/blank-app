'use strict';
/* 🥚 The nest at the ranch office (24 Dec, user-set: pets breed only here, only two that are at the full bond level): pick two of yours, or one of yours and the one walking behind a friend who stands here too; the egg waits in the nest until you fetch what comes out.
   (part of game.js: the server puts this file back at its `//#part breedview.js` line, inside game.js's wrapper) Rules = server/breed.js, look = the "🥚 The nest" block at the end of style.css */
const BR_V = 1, brImg = (k, c = '') => `<img class="${c}" src="assets/breed/${k}.webp?v=${BR_V}" alt="" draggable="false">`;   // pictures cut by tools/cut_breed.py
const brNow = () => Date.now() + clockOff;
const brEgg = () => me?.brd?.egg || null, brReady = () => { const e = brEgg(); return !!e && e.t <= brNow(); };
const brRest = id => { const t = me.brd?.rest?.[id] || 0; return t > brNow() ? t : 0; };
const brPlain = id => { const p = G.pets[id]; return !!p && !p.gem && !p.adm && !p.until && !p.space && !p.bred; };   // same as the server's plain()
const brFull = () => (me.pets || []).filter(id => brPlain(id) && ptBond(id).lv >= G.breed.lv);
const brUncle = () => ({ g: 'm', lk: { ...NPC_LOOK['ลุงทุ่ง'] }, of: 'farmer' });
const brAt = () => STN('staff_rancher') || STN('ranch');
// friends standing here with a pet at the full level behind them
const brMates = () => { const s = brAt(), q = P.get(myId); if (!s || !q) return []; return [...P.values()].filter(o => o.id !== myId && !o.npc && !o.bot && brPlain(o.pt) && (o.plv || 0) >= G.breed.lv && Math.hypot(o.x - s.x, o.y - s.y) <= G.breed.near + .5); };
const brFee = (x, y, two) => Math.round((Math.max(G.pets[x]?.price || 0, G.pets[y]?.price || 0) >= G.breed.top ? G.breed.dear : G.breed.fee) / (two ? 2 : 1));
const brGot = () => (G.breed?.mix || []).filter(([k]) => (me.pets || []).includes(k)).length;
function breedPanel(p) {
  const e = brEgg(), rdy = brReady(), full = brFull(), mates = brMates(), mate = mates.find(o => o.id === p.bf);
  if (p.bx && (!full.includes(p.bx) || brRest(p.bx))) p.bx = ''; if (p.by && (!full.includes(p.by) || brRest(p.by))) p.by = ''; if (p.bf && !mate) p.bf = 0;
  const y = mate ? mate.pt : p.by, two = p.bx && y, nest = (id, i, m) => `<${m ? 'button' : 'span'} class="brN n${i} ${id ? 'in' : ''}" ${m ? `data-m="${svJ(m)}" aria-label="${id ? 'เอาออกจากรัง' : 'รังว่าง'}"` : ''}>${m ? brImg('nest', 'b') : ''}${id ? ptPic(id, 170) : m ? '<em>เลือกข้างล่าง</em>' : ''}${m ? brImg('nest_f', 'f') : ''}</${m ? 'button' : 'span'}>`;
  const say = e ? rdy ? 'ออกมาแล้วหลาน! มาดูหน้ามันเร็ว' : 'ไข่อุ่นดี ลุงเฝ้าให้เอง' : two ? 'คู่นี้เข้ากันดีนะ ให้ลุงจัดรังเลยไหม' : full.length || mates.length ? 'เลือกมาสองตัวเลยหลาน เดี๋ยวลุงจัดรังให้' : 'ดูแลให้มันรักหลานเต็มที่ก่อน แล้วค่อยพามาหาลุง';
  const stage = `<div class="brS">${pplPic({ c: 'ptP', bg: 0, h: .56, L: [{ f: brUncle(), x: 14 }] })}<p class="brSay">${say}</p>${e ? `${nest(e.a, 1)}${rdy ? `<span class="brN eg rdy">${brImg('nest', 'b')}${brImg('egg2', 'e')}${brImg('nest_f', 'f')}</span>` : `<span class="brN eg">${brImg('inc', 'k')}</span>`}${nest(e.b, 2)}` : `${nest(p.bx, 1, { fn: 'brPick', id: p.bx || '' })}<b class="brH ${two ? 'on' : ''}">♥</b>${nest(y, 2, { fn: 'brPick', id: mate ? '' : p.by || '', f: mate ? mate.id : 0 })}`}</div>`;
  const nm = (id, o) => esc(o ? o.pn || G.pets[id].name : ptName(id));
  let h;
  if (e) h = `<div class="brT"><b>${rdy ? 'ไข่ฟักแล้ว' : `<span class="qcd" data-t="${e.t}"></span>`}</b><small>${rdy ? 'ลูกสัตว์ตัวใหม่รออยู่ในรัง' : 'ออกจากเกมไข่ก็ฟักต่อ ฟักเสร็จแล้วมารับที่นี่'}</small>${e.w ? `<small>จับคู่กับ <span data-raw>${esc(e.w)}</span></small>` : ''}</div>
    ${rdy ? `<div class="fkBt ptB">${B('รับลูกสัตว์', { t: 'brd', op: 'hatch' }, 'primary')}</div>` : ''}`;
  else {
    const n = two ? brFee(p.bx, y, !!mate) : 0, near = (me.pets || []).filter(id => brPlain(id) && ptBond(id).lv < G.breed.lv).sort((a, b) => (me.petBond?.[b]?.xp || 0) - (me.petBond?.[a]?.xp || 0)).slice(0, 3);
    h = `${two ? `<div class="fkBt ptB brGo">${B(mate ? `ชวน ${esc(mate.name)} · คนละ ${money(n)}` : `จับคู่ · ${money(n)}`, mate ? { t: 'req', kind: 'breed', to: mate.id, x: p.bx } : { t: 'brd', op: 'pair', x: p.bx, y }, 'primary')}</div>` : ''}
      ${full.length ? `<div class="fkHd"><b>ตัวที่สนิทเต็มแล้ว</b><small>${full.length} ตัว</small></div><div class="fkG">${full.map(id => { const r = brRest(id), on = p.bx === id || p.by === id; return `<button class="fkC gq${svPetR(id)} ${on ? 'on' : ''} ${r ? 'dim' : ''}" ${r ? 'disabled' : ''} data-m="${svJ({ fn: 'brPick', id })}"><span class="fkP">${ptPic(id)}</span><b data-raw>${esc(ptName(id))}</b><small>${r ? `พัก <span class="qcd" data-t="${r}"></span>` : on ? 'อยู่ในรัง' : G.fishRarity[svPetR(id)]}</small></button>`; }).join('')}</div>` : ''}
      ${mates.length ? `<div class="fkHd"><b>เพื่อนที่ยืนอยู่ตรงนี้</b><small>จ่ายคนละครึ่ง ได้ไข่คนละใบ</small></div>${mates.map(o => `<button class="fkRow brF ${p.bf === o.id ? 'on' : ''}" data-m="${svJ({ fn: 'brPick', f: o.id })}">${ptPic(o.pt, 60)}<span><b data-raw>${nm(o.pt, o)}</b><small>ของ <span data-raw>${esc(o.name)}</span></small></span><u></u></button>`).join('')}` : ''}
      ${full.length < 2 && near.length ? `<div class="fkHd"><b>ใกล้สนิทเต็มที่สุด</b><small>ต้องเลเวล ${G.breed.lv}</small></div><div class="brL">${near.map(id => { const x = me.petBond?.[id]?.xp || 0; return `<div>${ptPic(id, 60)}<span><b data-raw>${esc(ptName(id))}</b><span class="fkBar"><s style="width:${Math.round(x / 9)}%"></s><b>เลเวล ${ptBond(id).lv} · ${x}/900</b></span></span></div>`; }).join('')}</div><div class="fkBt ptB">${B('ไปดูแลสัตว์เลี้ยง', { fn: 'open', kind: 'pets' }, 'primary')}</div>` : ''}
      ${full.length || near.length ? '' : `<div class="fkBt ptB">${B('พาไปร้านสัตว์เลี้ยง', { fn: 'guide', key: 'petshop1' }, 'primary')}</div>`}
      <p class="fkTip">พ่อแม่ไม่หาย แค่พัก 20 ชั่วโมง ไข่ฟัก 8 ชั่วโมง ได้ตัวที่คุณยังไม่มี${mates.length ? '' : ' · จับคู่กับเพื่อนก็ได้ ให้เพื่อนพาตัวที่สนิทเต็มมายืนตรงนี้'}</p>`;
  }
  const mix = G.breed.mix || [];
  return `<h2>รังของลุงทุ่ง</h2><div class="fk pt br">${fkName('รังของลุงทุ่ง')}${stage}${h}${mix.length ? `<div class="fkHd"><b>สมุดลูกผสมลับ</b><small>${brGot()}/${mix.length}</small></div><div class="brM">${mix.map(([k, q, w]) => { const g = (me.pets || []).includes(k); return `<div class="${g ? 'ok' : ''}">${ptPic(k, 84)}<b>${g ? esc(G.pets[k].name) : 'ยังไม่รู้จัก'}</b><small>${q}</small>${w ? `<em>คนแรก: <span data-raw>${esc(w)}</span></em>` : ''}</div>`; }).join('')}</div>` : ''}</div>`;
}
// the row in the 🐾 window: what waits at the ranch, one tap = the way there
function brRow() {
  if (!G.breed) return ''; const e = brEgg(), n = brFull().filter(id => !brRest(id)).length;
  if (!e && !n) return ''; const ic = brImg('egg1', 'brI');
  return `<div class="brW">${e ? fkRow(ic, brReady() ? 'ไข่ฟักแล้ว ไปรับลูกสัตว์' : 'ไข่อยู่ในรังของลุงทุ่ง', brReady() ? 'รออยู่ที่ฟาร์มปศุสัตว์' : `อีก <span class="qcd" data-t="${e.t}"></span>`, { fn: 'brGo' }, brReady() ? 'on' : '') : fkRow(ic, 'พาไปผสมพันธุ์กับลุงทุ่ง', n > 1 ? `สนิทเต็มแล้ว ${n} ตัว` : 'สนิทเต็มแล้ว 1 ตัว หาอีกตัว หรือจับคู่กับเพื่อน', { fn: 'brGo' })}</div>`;
}
const brTalk = () => brReady() ? { label: '🐣 รับลูกสัตว์ ไข่ฟักแล้ว!', fn: FN.brOpen, cls: 'primary' } : { label: '🥚 ผสมพันธุ์สัตว์', fn: FN.brOpen, cls: 'good' };
function brMsg(m) {
  if (m.book) G.breed = m.book;
  if (m.laid) { FX.play('chime'); if (panel?.kind === 'breed') { panel.bx = panel.by = ''; panel.bf = 0; $('#panel .sheet').scrollTop = 0; } else toast('ไข่อยู่ในรังแล้ว อีก 8 ชั่วโมงมารับลูกที่ลุงทุ่ง', '🥚'); }
  if (panel?.kind === 'breed') refreshPanel(true);
}
setInterval(() => { if (panel?.kind === 'breed' && brReady() && $('#panel .brS .eg:not(.rdy)')) refreshPanel(true); }, 1000);   // the clock ran out while you watched
Object.assign(FN, {
  brOpen() { dialogClose(); openPanel({ kind: 'breed' }); },
  brGo() { const s = brAt(); closePanel(); if (s) setGuide({ x: s.x, y: s.y, label: 'ลุงทุ่ง', area: s.area }, false, true); },
  brPick(m) {   // tap a card = into the first empty nest; tap it again (or the nest) = out
    const p = panel; if (p?.kind !== 'breed') return;
    if (m.f) p.bf = p.bf === m.f ? 0 : (p.by && !p.bx ? p.bx = p.by : 0, p.by = '', m.f);
    else if (!m.id) return; else if (p.bx === m.id) { p.bx = p.by; p.by = ''; } else if (p.by === m.id) p.by = ''; else if (!p.bx) p.bx = m.id; else if (p.bf) p.bx = m.id; else p.by = m.id;
    FX.play('pop'); refreshPanel(true);
  },
});
