'use strict';
/* 📸 the photographer's camera window (what can be taken here, today; the week's best) and 📔 the town album: 16 prints glued on pages, a tap = the print large + how to get it.
   Rules: server/photo.js, the shot itself: photogame.js. (part of game.js: `//#part albumview.js`) Look = the "📸 Camera + album" block at the end of style.css */
const AL_BG = { a_duck: 'p_lake', a_rabbit: 'p_farm', a_hamster: 'p_flower', a_cat: 'p_market' };
const AL_HOW = { t_dawn: 'ถ่ายตอน 05:00–07:00 น. ที่จุดไหนก็ได้', t_dusk: 'ถ่ายตอน 17:00–19:00 น. ที่จุดไหนก็ได้', t_night: 'ถ่ายตอน 20:00–04:00 น. ที่จุดไหนก็ได้', t_rain: 'ถ่ายตอนฝนตก ที่จุดไหนก็ได้' }, AL_WHEN = { t_dawn: '05:00–07:00', t_dusk: '17:00–19:00', t_night: '20:00–04:00', t_rain: 'ตอนฝนตก' };
const alImg = x => `<span class="alI" style="${phBgSt(AL_BG[x.id] || x.id)}">${AL_BG[x.id] ? `<u style="${phSjSt(x.subj)}"></u>` : ''}</span>`;
const alStar = n => `<em class="alS">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">⭐</i>`).join('')}</em>`;
const alBy = id => G.photo.album.find(x => x.id === id), alOk = () => me.career === 'photographer' || me.admin;
FKPOP.alb = q => {
  const x = alBy(q.id), n = (me.alb || {})[q.id] || 0; if (!x) return '';
  return `<div class="alX"><div class="alP big${n ? '' : ' no'}">${alImg(x)}<b>${esc(x.name)}</b>${n ? alStar(n) : ''}</div><p>${n === 3 ? 'ภาพนี้สมบูรณ์แบบแล้ว' : n ? 'ถ่ายซ้ำวันละครั้ง ให้ตรงขึ้นเพื่อได้ 3 ดาว' : x.chase ? 'จับน้องที่หลุดมาในภารกิจช่างภาพ แล้วจะได้รูปนี้' : AL_HOW[x.id] || 'ไปถ่ายที่จุดนี้ ปุ่มกล้องจะขึ้นเมื่อเดินเข้าใกล้'}</p>${n && AL_HOW[x.id] && n < 3 ? `<p>${AL_HOW[x.id]}</p>` : ''}${alOk() ? '' : '<p>ต้องเป็นช่างภาพถึงจะถ่ายได้ สมัครกับพี่โฟกัส</p>'}${x.xy && n < 3 ? B('พาไป', { fn: 'guidePt', x: x.xy.x, y: x.xy.y, area: 'town', label: x.name }, 'primary') : ''}</div>`;
};
function albumHtml() {
  const A = G.photo, got = me.alb || {}, n = A.album.filter(x => got[x.id]).length, st = A.album.reduce((s, x) => s + (got[x.id] || 0), 0);
  const secs = Object.entries(A.cats).map(([c, nm]) => {
    const xs = A.album.filter(x => x.cat === c), k = xs.filter(x => got[x.id]).length, all = k === xs.length;
    return `<section class="alB"><header><b>${nm}</b><span>${k}/${xs.length}</span><em class="${all ? 'ok' : ''}">${all ? 'ครบแล้ว' : `ครบได้ 💎${A.gems}`}</em></header><div class="alG">${xs.map(x => { const s = got[x.id]; return `<button class="alP${s ? '' : ' no'}" data-m="${svJ({ fn: 'fkPop', k: 'alb', id: x.id })}">${alImg(x)}<b>${esc(x.name)}</b>${s ? alStar(s) : `<small>${x.chase ? 'จากภารกิจ' : AL_WHEN[x.id] || 'ไปถ่ายที่จุด'}</small>`}</button>`; }).join('')}</div></section>`;
  }).join('');
  return `<div class="fk pol alb">${fkName('อัลบั้มเมือง')}<div class="alT"><p><b>${n}<small>/${A.album.length} รูป</small></b><i style="--p:${n / A.album.length * 100}%"></i></p><span>⭐ ${st}/${A.album.length * 3}</span></div>${secs}</div>`;
}
function cameraHtml() {
  const L = window.PHL, wk = L?.top || [], rows = (L?.here || []).map(([id, done]) => { const x = alBy(id), n = (me.alb || {})[id] || 0; return x ? `<div class="alR">${alImg(x)}<div><b>${esc(x.name)}</b>${n ? alStar(n) : '<small class="nw">รูปใหม่ ยังไม่มีในอัลบั้ม</small>'}</div>${done ? '<em>ถ่ายแล้ววันนี้</em>' : B('ถ่ายรูป', { t: 'photo', op: 'shoot', id }, 'primary')}</div>` : ''; }).join(''), left = (L?.here || []).filter(h => !h[1]).length;
  const say = !L ? 'รอเดี๋ยว กำลังดูแสงให้' : left ? 'แสงกำลังสวยเลย กดตอนแบบอยู่กลางภาพนะ' : L.here.length ? 'วันนี้ตรงนี้ครบแล้ว ลองเดินไปจุดอื่นดู' : 'ตรงนี้ยังไม่มีอะไรให้ถ่าย ลองเดินไปจุดอื่น';
  const PZ = [60, 30, 15], n = Object.keys(me.alb || {}).filter(alBy).length;
  return `<div class="fk pol cam">${fkName('กล้องของฉัน')}<div class="poS caS" style="--bg:url(${sftUrl('photographer_bg')})"><img src="${tcSrc('focus', 'n')}" alt="" draggable="false"><p><b>พี่โฟกัส</b>${say}</p></div>
    ${rows ? `<h4>ถ่ายได้ตรงนี้ <small>รูปละครั้งต่อวัน ใช้พลัง 4</small></h4><div class="alL">${rows}</div>` : ''}
    <button class="caA" data-m="${svJ({ fn: 'open', kind: 'album' })}"><span>${G.photo.album.filter(x => x.cat !== 'animal' && x.id !== 't_rain').slice(0, 3).map(alImg).join('')}</span><div><b>อัลบั้มเมือง</b><i style="--p:${n / G.photo.album.length * 100}%"></i><small>เก็บแล้ว ${n} จาก ${G.photo.album.length} รูป</small></div></button>
    <h4>ช่างภาพประจำสัปดาห์ <small>อันดับ 1 ได้ฉายาด้วย</small></h4><ol class="caW">${wk.map(([nm, s, f], i) => `<li class="r${i + 1}"><i>${i + 1}</i>${pplFace(f || pplIn(nm), 44)}<b data-raw>${esc(nm)}</b><span>⭐ ${s}</span>${PZ[i] ? `<em>💎${PZ[i]}</em>` : ''}</li>`).join('') || `<li class="no">${L ? 'ยังไม่มีใครได้ดาวสัปดาห์นี้ คนแรกเป็นคุณได้เลย' : 'กำลังโหลด'}</li>`}</ol><p class="poH">สัปดาห์นี้คุณได้ ${L?.me || 0} ดาว</p></div>`;
}
