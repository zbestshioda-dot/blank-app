'use strict';
/* 🏥 the hospital's counter: หมอแพร by day, พยาบาลแก้ว on the night shift (it never closes); your chart (health, what you caught and the medicine that fits), the ways to get well, the medicine cabinet;
   for doctors: the badge (patients cured), the ICU call, who lies in the six beds, the shift. A medicine's closer look = SV_SHOP.hospital in shopview.js. Rules: hospital.* / bed.* / icu.* in server/index.js.
   (part of game.js: the server puts this file back at its `//#part hospitalview.js` line) Look = the "🏥 Hospital" block at the end of style.css */
const HO_RANK = [[0, 'แพทย์ฝึกหัด'], [5, 'หมอเวร'], [50, 'หมอมือทอง'], [200, 'แพทย์ผู้เชี่ยวชาญ'], [500, 'ตำนานโรงพยาบาล']];
const hoMeds = () => Object.keys(G.items).filter(id => G.items[id].pharmacy);
function hoWhen(b) {   // a bed on the ward board: [style, what it says]
  if (!b) return ['', 'ว่าง']; if (b[1] === myId) return ['me', 'คุณ']; if (b[6]) return ['down', 'หมดสติ']; return b[4] ? ['ill', 'รอรักษา'] : ['ok', 'รอตรวจ'];
}
function hospitalHtml(p) {
  const st = p.st; if (!SFT.at) sftLoad('doctor').then(() => { if (panel?.st === st) refreshPanel(true); });
  const doc = job('doctor'), night = !isOpen(G.deskOf.doctor), dz = me.dz || [], hp = Math.floor(me.health), top = me.hCap || 100, cost = dz.length ? 1500 + 500 * (dz.length - 1) : 800, beds = wd?.beds || [], wait = beds.filter(b => b && b[1] !== myId).length;
  const act = (a, o = {}) => ({ t: 'act', st, a, ...o }), low = hp < 40 ? ' low' : hp < 75 ? ' mid' : '';
  const say = dz.length ? 'อาการแบบนี้รักษาได้ค่ะ กินยาให้ตรงโรคก็หาย' : hp < 60 ? 'ดูเพลียๆ นะคะ พักให้หมอดูแลก่อนไหม' : doc ? wait ? `มีคนไข้รอคุณหมออยู่ ${wait} เตียงค่ะ` : 'ตอนนี้คนไข้เรียบร้อยดีทุกคนค่ะ' : 'เจ็บตรงไหน บอกได้เลยนะคะ';
  const hero = `<div class="poS hoS${night ? ' nt' : ''}" style="--bg:url(${sftUrl('doctor_bg')})"><img src="${tcSrc(night ? 'kaew' : 'prae', dz.length ? 'n' : 'h')}" alt="" draggable="false"><p><b>${night ? 'พยาบาลแก้ว เวรดึก' : 'หมอแพร'}</b>${say}</p></div>`;
  const sick = dz.map(d => { const D = G.diseases[d], id = hoMeds().find(k => G.items[k].cures?.includes(d)), it = G.items[id], n = me.inv?.[id] || 0;
    return `<div class="hoZ"><b>${D.name}</b><small>${D.sym.join(' · ')}</small>${it ? `<div><span>${svIco(id)}</span><p>ยาที่ตรงโรค<b>${esc(it.name)}</b></p>${n ? B('กินยาเลย', { t: 'use', item: id }, 'primary') : B(`ซื้อ ${money(it.base)}`, act('medbuy', { item: id }), 'primary')}</div>` : ''}</div>`; }).join('');
  const chart = `<div class="hoC"><h3>แฟ้มคนไข้ <em>${esc(me.name)}</em></h3><div class="hoH${low}"><span>สุขภาพ</span><u><s style="width:${clamp(100 * hp / top, 0, 100)}%"></s></u><b>${hp}/${top}</b></div>${sick || `<p class="hoOk">${hp >= 98 ? 'แข็งแรงดี ไม่ต้องรักษา' : 'ไม่ได้ป่วย แค่ร่างกายยังไม่เต็มร้อย'}</p>`}</div>`;
  const well = !dz.length && hp >= 98 ? '' : `<h4>รักษาที่นี่เลย</h4><div class="poG hoG"><div class="poC"><span>${sftPic('steth', 4.6)}</span><b>ให้พยาบาลรักษา</b><small>${dz.length ? 'หายทุกโรคทันที สุขภาพ +40' : 'สุขภาพ +40 ทันที'}</small>${B(money(cost), act('heal'), 'primary')}</div>
    <div class="poC"><span>${sftPic('drip', 4.8)}</span><b>นอนรอหมอที่เตียง</b><small>ถูกกว่า จ่ายราว ${money(300)}–${money(450)} หมอจะเดินมาหา</small>${B(beds.length && beds.every(Boolean) ? 'เตียงเต็ม' : 'ไปที่เตียง', { fn: 'hoBed' }, 'primary', beds.length > 0 && beds.every(Boolean))}</div></div>`;
  const cab = `<h4>ตู้ยา</h4><div class="hoM">${hoMeds().map(id => SV_MK.i(st, id, p)).sort((a, b) => !!b.cure - !!a.cure || a.lc - b.lc).map(g => `<div class="${g.cure ? 'fit' : ''}"><button class="hoL" data-m="${svJ({ fn: 'sv', k: g.k })}"><span>${g.pic}</span>${g.cure ? '<i>ตรงโรค</i>' : ''}${g.cnt ? `<em>มี ${g.cnt}</em>` : ''}<b>${esc(g.nm)}</b><small>${G.items[g.k.slice(2)].cures ? g.sub : `สุขภาพ +${G.items[g.k.slice(2)].eat?.health || 0}`}</small></button>${B(money(g.lc), g.buy(1), 'primary')}</div>`).join('')}</div>`;
  let duty = '';
  if (doc) {
    const n = me.doc || 0, R = poRank(n, HO_RANK), w = poSecs(me.icuNext), cur = me.mis?.kind === 'icu', pay = G.icu.pay[Math.min(me.lv, G.icu.pay.length) - 1] * 2.2;
    duty = `<div class="poB hoB"><i>${'★'.repeat(R.i + 1)}<s>${'★'.repeat(4 - R.i)}</s></i><div><b>${R.name}</b><small>รักษาคนไข้หายแล้ว ${n.toLocaleString('en-US')} คน</small>${R.next ? `<span class="psP"><s style="width:${(n - R.from) / (R.next[0] - R.from) * 100}%"></s></span><small>อีก ${R.next[0] - n} คน เป็น${R.next[1]}</small>` : ''}</div></div>
      <div class="hoI"><span>${sftPic('red', 4.2)}</span><div><b>เคสฉุกเฉินที่ ICU</b><small>${cur ? 'คนไข้กำลังรอคุณหมออยู่' : `ได้ราว ${money(pay)} ต่อเคส ทำเร็วได้เพิ่ม 25%`}</small></div>${B(cur ? 'กลับไปรักษา' : me.mis ? 'มีงานค้างอยู่' : w > 0 ? `อีก ${w} วิ` : 'ไป ICU', { fn: 'guide', key: 'icu' }, 'primary', !cur && (!!me.mis || w > 0))}</div>
      <h4>คนไข้ในวอร์ด</h4><div class="hoW">${[0, 1, 2, 3, 4, 5].map(i => { const b = beds[i], [c, t] = hoWhen(b), go = b && b[1] !== myId; return `<button class="${c}" ${go ? `data-m="${svJ({ fn: 'guide', key: 'bed' + i })}"` : 'disabled'}><i>${i + 1}</i><b>${b ? esc(b[0]) : 'เตียงว่าง'}</b><small>${b && go ? `${t} · สุขภาพ ${b[3]}` : t}</small></button>`; }).join('')}</div>${wait ? '<p class="poH">แตะคนไข้ แล้วเดินไปตรวจที่เตียงได้เลย</p>' : ''}
      ${night ? '' : `<div class="poI">${sftBox('doctor')}</div>`}`;
  }
  const join = doc ? '' : `<div class="poJ hoJ">${sftPic('steth', 4)}<p><b>อยากเป็นหมอไหม?</b>${night ? `หมอแพรเข้านอนแล้ว มาสมัครได้ตั้งแต่ ${hhmm(G.hours[G.deskOf.doctor][0])} น.` : 'คุยกับหมอแพรที่ยืนอยู่ข้างๆ เพื่อสมัครงาน ต้องเรียนจบแพทย์ก่อน'}</p></div>`;
  const ill = dz.length || hp < 60;   // a doctor who is well sees the work first
  return `<div class="fk pol hos">${fkName('โรงพยาบาล')}${hero}${doc && !ill ? duty + chart + well : chart + well + duty}${cab}${join}</div>`;
}
FN.hoBed = () => { const i = (wd?.beds || []).findIndex(b => !b); FN.guide({ key: 'bed' + Math.max(0, i) }); };
