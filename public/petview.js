'use strict';
/* 🐾 the pets window (24 Dec, user ask: pretty and fun to use): you and the pet that follows you in a garden, three ways to look after it, then the album of every pet you own; tap one = closer look.
   (part of game.js: the server puts this file back at its `//#part petview.js` line, inside game.js's wrapper) Look = the "🗂️ Sixteen windows" block at the end of style.css */
const ptName = id => me.pnames?.[id] || G.pets[id].name;
const ptBond = id => { const b = me.petBond?.[id] || { xp: 0, d: {} }, lv = Math.min(10, Math.floor((b.xp || 0) / 100) + 1); return { lv, pc: lv >= 10 ? 100 : (b.xp || 0) % 100, d: b.d || {} }; };
const ptPic = (id, w = 84) => `<canvas class="pr${G.pets[id].rar}" data-pet="${id}" width="${w}" height="${w}"></canvas>`;
const ptSk = id => { const s = petSkill(id); return [['รายได้', s.pay], ['โชคปลา', s.fish], ['คราฟต์', s.drop]].filter(x => x[1]).map(([n, v]) => `<span>${n} <b>+${v}%</b></span>`).join(''); };
function petsPanel(p) {
  const mine = favSort('pet', (me.pets || []).filter(id => G.pets[id]).sort((a, b) => svPetR(b) - svPetR(a))), on = me.pet && G.pets[me.pet] ? me.pet : '', q = on ? ptBond(on) : null, today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
  const care = (op, ic, n, s) => { const did = q.d[op] === today && !me.admin; return `<button class="${did ? 'did' : ''}" ${did ? 'disabled' : ''} data-m="${svJ({ t: 'petcare', op })}"><i>${ic}</i><b>${n}</b><small>${did ? 'วันนี้ทำแล้ว' : s}</small></button>`; };
  const rs = [...new Set(mine.map(svPetR))].sort((a, b) => b - a), f = p.ptr === 'fav' || rs.includes(p.ptr) ? p.ptr : '', L = mine.filter(id => !f || (f === 'fav' ? FAV.pet.has(id) : svPetR(id) === f));
  return `<h2>สัตว์เลี้ยง</h2><div class="fk pt">${fkName('สัตว์เลี้ยง')}
    <div class="ptS">${pplPic({ c: 'ptP', bg: 1, h: .68, L: [{ f: pplMe(), x: on ? 33 : 50 }] })}${on ? `<button class="ptO" data-m="${svJ({ fn: 'fkPop', k: 'ptOne', id: on })}" aria-label="${esc(ptName(on))}">${ptPic(on, 220)}</button>` : ''}</div>
    ${on ? `<div class="ptN"><b data-raw>${esc(ptName(on))}</b><span class="fkBar"><s style="width:${q.pc}%"></s><b>${q.lv >= 10 ? 'สนิทสุดแล้ว' : `สนิทเลเวล ${q.lv} · ${q.pc}/100`}</b></span><small>ยิ่งสนิท ความสามารถยิ่งแรง ตอนนี้ +${(q.lv - 1) * 5}%</small></div>
      <div class="ptC">${care('pat', '🖐️', 'ลูบหัว', 'ฟรี')}${care('feed', '🍖', 'ให้อาหาร', '300 LC')}${care('play', '🎾', 'วิ่งเล่น', '💎2')}</div>
      <div class="fkBt ptB">${me.leash ? B(me.leashOn ? 'ถอดสายจูง' : 'ใส่สายจูง', { t: 'pet.leash' }) : ''}${B('พาเข้าบ้าน', { t: 'pet.call', id: '' })}</div>`
      : `<div class="ggH0"><b>${mine.length ? 'วันนี้พาใครไปเดินเล่นดี' : 'ยังไม่มีเพื่อนตัวน้อย'}</b><small>${mine.length ? 'แตะตัวที่ชอบในอัลบั้ม แล้วเรียกออกมาเดินตามคุณ' : 'รับเลี้ยงได้ที่ร้านสัตว์เลี้ยง หรือฟักจากไข่ปริศนา'}</small></div>${mine.length ? '' : `<div class="fkBt ptB">${B('พาไปร้านสัตว์เลี้ยง', { fn: 'guide', key: 'petshop1' }, 'primary')}</div>`}`}
    ${brRow()}${mine.length ? `<div class="fkHd"><b>อัลบั้มของฉัน</b><small>${mine.length} ตัว</small></div>${mine.length > 6 ? `<div class="fkChips">${[['', 'ทั้งหมด'], ...(mine.some(id => FAV.pet.has(id)) ? [['fav', '★ ที่ชอบ']] : []), ...rs.map(r => [r, G.fishRarity[r]])].map(([k, n]) => B(n, { fn: 'mtab', set: { ptr: k } }, k === f ? 'on' : '')).join('')}</div>` : ''}
      <div class="fkG">${L.map(id => `<button class="fkC gq${svPetR(id)} ${id === on ? 'on' : ''}" data-m="${svJ({ fn: 'fkPop', k: 'ptOne', id })}"><span class="fkP">${ptPic(id)}</span><b data-raw>${esc(ptName(id))}</b><small>${id === on ? 'เดินตามอยู่' : G.fishRarity[svPetR(id)]}</small>${FAV.pet.has(id) ? '<em>★</em>' : ''}</button>`).join('')}</div>` : ''}</div>`;
}
FKPOP.ptOne = q => { const id = q.id, pt = G.pets[id], r = pt && svPetR(id); if (!pt || !(me.pets || []).includes(id)) return ''; const on = me.pet === id, b = ptBond(id), nm = me.pnames?.[id];
  return `<div class="ptBig gq${r}">${ptPic(id, 340)}</div><h3 class="ggPh" data-raw>${esc(ptName(id))}</h3><p class="mdX"><u class="gqT gq${r}">${G.fishRarity[r]}</u>${nm ? ` ${esc(pt.name)}` : ''} สนิทเลเวล ${b.lv}</p><p class="mdX">${esc(pt.desc || '')}</p><div class="ptK">${ptSk(id)}</div>
    <div class="fkBt ptB">${on ? B('พาเข้าบ้าน', { t: 'pet.call', id: '' }) : B('เรียกออกมาเดินเล่น', { fn: 'ptCall', id }, 'primary')}</div><div class="fkBt ptB">${B(nm ? 'เปลี่ยนชื่อ' : 'ตั้งชื่อ', { fn: 'petName', id })}${B(FAV.pet.has(id) ? '★ ที่ชอบ' : '☆ ที่ชอบ', { fn: 'favT', k: 'pet', id })}</div>`; };
Object.assign(FN, { ptCall(m) { send({ t: 'pet.call', id: m.id }); FN.fkPop({}); $('#panel .sheet').scrollTop = 0; } });
