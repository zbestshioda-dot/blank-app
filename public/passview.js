'use strict';
/* 🎟️ the town pass (a night road of 30 stops: premium above, free below) · 💱 diamonds → LC · 👑 the VIP card. Rules: passOp / gemswap in server/index.js, tiers in server/vip.js.
   (part of game.js: the server puts this file back at its `//#part passview.js` line) Look = public/css/passview.css */
let passRes = null; const GX = { n: 10, seen: -1 };
const psImg = { c: '<img src="assets/hud/coin.webp?v=d3" alt="LC">', g: '<img src="assets/hud/gem.webp?v=d3" alt="เพชร">', e: '<img src="assets/items2/petegg.webp" alt="ไข่สัตว์เลี้ยง">' }, psK = n => n >= 1000 ? n / 1000 + 'k' : n;
const psMan = (of, h) => `<canvas class="psMan" data-ppl="${esc(JSON.stringify({ h, L: [{ g: me.gender, lk: me.look || {}, of, x: 50 }] }))}"></canvas>`;
const psGift = (r, of) => r.outfit ? (of ? psMan(of, .92) + `<small>+${r.gems} ${psImg.g}</small>` : `${psImg.g}<small>${r.gems + (passRes.ofG || 0)}</small>`)
  : r.pet ? (me.pets || []).includes(r.pet) && !passRes.g.includes(20) ? `${psImg.g}<small>${r.gems + 100}</small>` : `<canvas class="psPt" data-pet="${r.pet}" width="84" height="84"></canvas><small>+${r.gems} ${psImg.g}</small>`
  : r.eggs ? `${psImg.e}<small>${r.gems ? `+${r.gems} ${psImg.g}` : 'x' + r.eggs}</small>${r.gems ? `<s>x${r.eggs}</s>` : ''}` : r.gems ? `${psImg.g}<small>${r.gems}</small>` : `${psImg.c}<small>${psK(r.money)}</small>`;
// 👀 the closer look at this month's prizes, for everybody, bought or not: the outfit turning with its light (men's / women's), the pet walking
const psPet = R => R.premR.find(r => r.pet)?.pet, psLook = (k, h, c) => `<button class="${c}" data-m="${svJ({ fn: 'fkPop', k: 'psLook', id: k })}">${h}</button>`;
FKPOP.psLook = p => {
  const R = passRes; if (!R) return ''; const pet = psPet(R), isP = p.id === 'p', v = p.v || (me.gender === 'f' ? 'f' : 'm'), o = isP ? G.pets[pet] : G.outfitDefs[R.of]; if (!o) return '';
  const tab = (l, set, on) => B(l, { fn: 'fkPopSet', set }, on ? 'on' : '');
  return `<div class="psK"><canvas id="psStage" data-k="${isP ? `p:${pet}|` : `o:${R.of}|${v}`}"></canvas><div class="psKt">${tab('ชุดชาย', { id: 'o', v: 'm' }, !isP && v === 'm')}${tab('ชุดหญิง', { id: 'o', v: 'f' }, !isP && v === 'f')}${pet ? tab(esc(G.pets[pet].name), { id: 'p' }, isP) : ''}</div>
    <h3>${esc(isP ? o.name : v === 'f' && o.nf ? o.nf : o.name)}</h3><p>${isP ? 'รางวัลพรีเมียมขั้น 20 เดินตามคุณในเมือง' : 'รางวัลพรีเมียมขั้น 30 ใส่แล้วมีออร่าแบบนี้'}</p></div>`;
};
function passHtml() {
  const R = passRes, top = `<div class="fk psv${R ? ' m' + R.s.slice(5) : ''}">${fkName('พาสเมือง')}`; if (!R) return `${top}<p class="psN">กำลังโหลด…</p></div>`;
  if (R.from) return `${top}<div class="psS"><div class="psI"><b>เริ่ม 1 ธ.ค.</b><small>เล่นสะสมแต้ม รับรางวัล 30 ขั้น</small></div>${psMan('', .8)}</div></div>`;
  const N = R.free.length, tier = Math.min(N, Math.floor(R.p / R.pts)), left = R.end - Date.now() - clockOff, days = Math.max(0, Math.ceil(left / 864e5)), back = tier - R.g.length, can = tier - R.f.length + (R.prem ? back : 0), done = tier >= N;
  const cell = (tr, t) => { const got = R[tr].includes(t), lock = tr === 'g' && !R.prem, h = psGift((tr === 'g' ? R.premR : R.free)[t - 1], R.of);
    return !got && !lock && t <= tier ? `<button class="psG ok" data-m="${svJ({ t: 'tpass', op: 'claim', n: t, tr })}">${h}<em>รับ</em></button>` : (r => { const c = `psG${got ? ' got' : lock ? ' lock' : ''}`, q = h + (got || lock ? '<u></u>' : ''); return r.outfit && R.of || r.pet ? psLook(r.pet ? 'p' : 'o', q, c + ' see') : `<div class="${c}">${q}</div>`; })((tr === 'g' ? R.premR : R.free)[t - 1]); };
  let cols = ''; for (let t = 1; t <= N; t++) cols += `<div class="psC${t <= tier ? ' on' : ''}${t === tier + 1 ? ' nx' : ''}${t % 10 ? '' : ' ms'}">${cell('g', t)}<b class="psD">${t}</b>${cell('f', t)}</div>`;
  const sum = k => R.premR.reduce((s, r) => s + (r[k] || 0), 0), late = left < 3 * 864e5, pet = psPet(R);
  return `${top}<div class="psS"><div class="psI"><small>เดือน${CAL_M[+R.s.slice(5) - 1]}</small><b>${R.of && G.outfitDefs?.[R.of] ? esc(ofName(G.outfitDefs[R.of])) : 'รางวัล 30 ขั้น'}</b><span>${R.of ? 'รางวัลพรีเมียมขั้น 30' : 'เล่นสะสมแต้ม'}</span><em>เหลือ ${days} วัน</em>${R.of ? psLook('o', 'ดูตัวอย่าง', 'psLk') : ''}</div>${psMan(R.of || P.get(myId)?.of || '', .84)}</div>
    <div class="psB"><b class="psE">${tier}</b><div><b>${done ? 'ครบทุกขั้นแล้ว' : `อีก ${R.pts - R.p % R.pts} นาที ถึงขั้น ${tier + 1}`}</b><span class="psP"><s style="width:${done ? 100 : R.p % R.pts / R.pts * 100}%"></s></span><small>อยู่ในเมือง 1 นาที ได้ 1 แต้ม</small></div></div>
    ${can ? `<div class="fkBt psA">${B(`รับทั้งหมด ${can} ชิ้น`, { t: 'tpass', op: 'claim', n: 'all', tr: 'a' }, 'primary')}</div>` : ''}
    <div class="psT"><div class="psL"><span class="g">พรีเมียม</span><i></i><span>ฟรี</span></div><div class="psR">${cols}</div></div>
    <div class="psX${R.prem ? ' own' : ''}"><h4>${R.prem ? 'พรีเมียมเดือนนี้เปิดแล้ว' : 'พาสพรีเมียมได้เพิ่ม'}</h4><div class="psW">${R.of ? psLook('o', `${psMan(R.of, .95)}<b>ชุดพิเศษ</b>`, 'psLt') : ''}${pet ? psLook('p', `<canvas class="psPt" data-pet="${pet}" width="84" height="84"></canvas><b>${esc(G.pets[pet]?.name || '')}</b>`, 'psLt') : ''}<span>${psImg.g}<b>${sum('gems')}</b></span><span>${psImg.e}<b>${sum('eggs')} ใบ</b></span><span>${psImg.c}<b>${sum('money').toLocaleString('en-US')}</b></span></div>
      ${R.prem ? '' : `<p>${back > 0 ? `ซื้อแล้วรับย้อนหลังได้ทันที ${back} ขั้น` : 'รับย้อนหลังได้ทุกขั้นที่ผ่านมา'}</p>`}${late && R.pay ? '<p>ซื้อช่วงนี้ได้พรีเมียมเดือนหน้าด้วย</p>' : ''}
      <div class="fkBt">${R.prem && !late ? '' : B(R.pay ? `ซื้อ ฿${R.thb}` : 'ยังไม่เปิดขาย', { fn: 'passBuy' }, 'psBuy', !R.pay)}${R.pay && (me.contacts || []).length ? B('ให้เพื่อน', { fn: 'passGift' }) : ''}</div></div></div>`;
}
// ------------------------------------------------------------------ 💱 diamonds → LC
const GX_R = 500, GX_D = 100, gxMax = () => Math.min(GX_D - (me.gsw || 0), me.gems || 0);
function gemxHtml() {
  const used = me.gsw || 0, mx = gxMax(), ok = !me.gemInf && mx >= 10; GX.n = ok ? clamp(GX.n, 10, mx) : 10;
  const won = GX.seen >= 0 && used > GX.seen ? used - GX.seen : 0; GX.seen = used; if (won) GX.won = [won, Date.now()];
  const w = GX.won && Date.now() - GX.won[1] < 2600 ? GX.won[0] : 0;
  return `<div class="fk gxv">${fkName('แลกเพชรเป็นเงิน')}<div class="gxS${w ? ' won' : ''}"><div class="gxO"><img src="assets/gemshop/gem.webp?v=1" alt=""><b id="gxA">${GX.n}</b><small>เพชร</small></div><i class="gxW"></i><div class="gxO"><img src="assets/hud/coin.webp?v=d3" alt=""><b id="gxB">${(GX.n * GX_R).toLocaleString('en-US')}</b><small>LC</small></div>${w ? `<div class="gxF">${Array.from({ length: 14 }, (_, i) => `<img src="assets/hud/coin.webp?v=d3" alt="" style="left:${8 + i * 37 % 84}%;animation-delay:${i * 7 % 10 * .07}s">`).join('')}</div><em>ได้ ${(w * GX_R).toLocaleString('en-US')} LC แล้ว</em>` : ''}</div>
    <div class="gxM"><span>มี ${fkGem(me.gemInf ? 0 : me.gems)}</span><span>เงินสด ${fkCoin(Math.round(me.money))}</span></div>
    ${ok ? `<div class="gxP"><input type="range" id="gxN" min="10" max="${mx}" value="${GX.n}" aria-label="จำนวนเพชร"><div class="gxK">${[...new Set([10, 50, mx])].filter(n => n <= mx).map(n => B(n === mx ? `มากสุด ${n}` : n, { fn: 'gxSet', n }, n === GX.n ? 'on' : '')).join('')}</div></div>
      <div class="fkBt">${B(gxTxt(), { fn: 'gxGo' }, 'primary gxGo')}</div>` : `<p class="psN">${me.gemInf ? 'แอดมินเพชรไม่จำกัด แลกไม่ได้' : used > GX_D - 10 ? 'วันนี้แลกครบแล้ว พรุ่งนี้มาแลกใหม่ได้' : 'ต้องมีเพชรอย่างน้อย 10 เม็ด'}</p>${me.gemInf || used > GX_D - 10 ? '' : `<div class="fkBt">${B('ไปร้านเพชร', { fn: 'openTopup' })}</div>`}`}
    <div class="gxD"><small>วันนี้แลกไป ${used} จาก ${GX_D}</small><span class="psP"><s style="width:${used / GX_D * 100}%"></s></span><small>1 เพชร = ${GX_R} LC แลกแล้วคืนไม่ได้</small></div></div>`;
}
const gxTxt = () => `แลก ${GX.n} เพชร ได้ ${(GX.n * GX_R).toLocaleString('en-US')} LC`;
function gxBind(root) {   // (called by pplBind) the numbers follow the finger without drawing the window again
  const s = root.querySelector('#psStage'); if (s) svStageRun(s);
  const r = root.querySelector('#gxN'); if (!r) return;
  r.oninput = () => { GX.n = +r.value; root.querySelector('#gxA').textContent = GX.n; root.querySelector('#gxB').textContent = (GX.n * GX_R).toLocaleString('en-US'); root.querySelector('.gxGo').textContent = window.tr?.(gxTxt()) || gxTxt(); root.querySelectorAll('.gxK button').forEach(b => b.classList.toggle('on', JSON.parse(b.dataset.m).n === GX.n)); };
}
// ------------------------------------------------------------------ 👑 VIP
function vipHtml() {
  const R = payRes, top = `<div class="fk vpv">${fkName('VIP')}`; if (!R?.vip) return `${top}<p class="psN">${creds?.guest ? 'สมัครบัญชีก่อนถึงจะเติมเพชรได้' : 'กำลังโหลด…'}</p></div>`;
  const n = x => x.toLocaleString('en-US'), paid = R.paid || 0, lv = R.vip.filter(t => paid >= t.thb).length, nx = R.vip[lv], was = lv ? R.vip[lv - 1].thb : 0, M = R.vm, glow = lv && M && M.thb >= M.need[lv], see = lv || 1;
  const renew = [[me.card?.until, 'บัตรรายเดือน'], [R.vipT, 'ฉายาพิเศษ']].filter(([u]) => u > Date.now() + clockOff && u - Date.now() - clockOff <= R.rnD * 864e5).map(x => x[1]);
  return `${top}<div class="vpK v${lv}${glow ? ' glow' : ''}"><img src="assets/ui/pi_crown.webp?v=2" alt=""><div><small>LIFETOWN</small><strong>${lv ? 'VIP ' + lv : 'ยังไม่เป็น VIP'}</strong><b data-raw>${esc(me.name)}</b></div>${psMan(P.get(myId)?.of || '', .92)}</div>
    ${nx ? `<div class="vpU"><b>เติมอีก ฿${n(nx.thb - paid)} ถึง VIP ${nx.lv}</b><span class="psP"><s style="width:${(paid - was) / (nx.thb - was) * 100}%"></s></span><small>เติมสะสม ฿${n(paid)} จาก ฿${n(nx.thb)}</small></div>` : `<div class="vpU"><b>ถึงขั้นสูงสุดแล้ว</b><small>เติมสะสม ฿${n(paid)}</small></div>`}
    <h4>เพชรที่ได้เมื่อถึงแต่ละขั้น</h4><div class="vpS">${R.vip.map(t => `<div class="v${t.lv}${paid >= t.thb ? ' got' : t === nx ? ' nx' : ''}"><b>${t.lv}</b><span>${psImg.g}${n(t.gems)}</span><small>${paid >= t.thb ? 'ได้แล้ว' : `฿${n(t.thb)}`}</small></div>`).join('')}</div>
    <h4>${lv ? 'ชื่อของคุณในแชท' : 'ชื่อในแชทเมื่อเป็น VIP 1'}</h4><div class="vpM"><span class="vipC v${see}${glow ? ' vg' : ''}">${see}</span><b class="vipN v${see}" data-raw>${esc(me.name)}</b><span>สวัสดีชาวเมือง</span></div>
    ${lv && M ? `<h4>แสงประจำเดือน</h4><div class="vpU"><b>${glow ? 'เดือนนี้บัตรเรืองแสงแล้ว' : `เติมเดือนนี้อีก ฿${n(M.need[lv] - M.thb)} บัตรจะเรืองแสง`}</b><span class="psP"><s style="width:${Math.min(100, M.thb / M.need[lv] * 100)}%"></s></span><small>${glow ? `ได้ ${M.gems[lv]} เพชรแล้ว เรืองแสงถึงสิ้นเดือน` : `แถม ${M.gems[lv]} เพชร เรืองแสงถึงสิ้นเดือน`}</small></div>` : ''}
    ${renew.length ? `<div class="vpU"><b>${renew.join(' + ')} ใกล้หมด</b><small>ต่อตอนนี้แถม ${R.rnG} เพชร</small></div>` : ''}<div class="fkBt">${B('ไปร้านเพชร', { fn: 'openTopup' })}</div></div>`;
}
Object.assign(FN, {
  openPass() { send({ t: 'tpass', op: 'view' }); openPanel({ kind: 'tpass' }); },
  gxSet(m) { GX.n = m.n; FX.play('click'); refreshPanel(true); },
  gxGo() { send({ t: 'gemswap', n: GX.n }); },
});
setInterval(() => { const b = $('#passBtn'); if (!b || !me) return; const n = Math.max(0, me.tp || 0); b.classList.toggle('tpHas', n > 0); $('#meGems')?.classList.toggle('tpHas', n > 0); const s = b.querySelector('s'); if (s) s.textContent = n > 9 ? '9+' : n || ''; }, 1500);
