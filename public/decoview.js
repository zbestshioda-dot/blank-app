'use strict';
// 🛋️ the decorating window: what still waits in storage first, then what stands in the home. One tap on a card = that piece is in your hand (homedeco.js), ✓ on it brings you back here, on the same shelf.
// Three tabs: the pieces, floors + walls, growing the home (myhome.js). Look = the "🛋️ Decorating" block at the end of style.css
// (part of game.js: the server puts this file back at its `//#part decoview.js` line)
const HD_CAT = [['basic', 'พื้นฐาน'], ['live', 'นั่งเล่น'], ['bed', 'ห้องนอน'], ['kitchen', 'ครัว'], ['bath', 'ห้องน้ำ'], ['deco', 'ของแต่ง'], ['fun', 'บันเทิง'], ['wall', 'กั้นห้อง'], ['garden', 'สวน']];
const hdCat = k => { const c = G.shop.furniture[fbase(k)]?.cat || 'basic'; return c === 'starter' ? 'bed' : HD_CAT.some(x => x[0] === c) ? c : 'basic'; };   // the home's own bed is a bedroom piece
let hdSeen = {};   // the shelf you were on: back there after every piece
const hdTabs = on => fkTabBar([['deco', '', 'ของในบ้าน', { fn: 'open', kind: 'homedeco', set: { ht: 'deco' } }], ['style', '', 'พื้นและผนัง', { fn: 'open', kind: 'homedeco', set: { ht: 'style' } }], ['grow', '', 'ขยายบ้าน', { fn: 'open', kind: 'myhome' }]], on);
function homeDecoHtml(p) {
  if (me.house < 0) return `<h2>จัดบ้าน</h2><div class="fk hd">${fkName('จัดบ้าน')}<p class="ckN">ต้องมีบ้านของตัวเองก่อน รับบ้านกระท่อมฟรีได้ที่คุณจิ๋ม</p><div class="fkBt hdE">${B('พาไปหาคุณจิ๋ม', { fn: 'guide', key: 'estate' }, 'primary')}</div></div>`;
  const h = wd?.houses?.[me.house]; if (!h) return '';
  const m0 = P.get(myId), rr = m0 && areaOf(m0.x, m0.y), here = !!rr && (rr.rk === 'house' || rr.yard) && rr.house === me.house, far = here ? '' : '<p class="hdF">เข้าไปในบ้านหรือสวนของคุณก่อน แล้วค่อยจัดวาง</p>';
  if (p.ht === 'style') return `<h2>จัดบ้าน</h2><div class="fk hd">${hdTabs('style')}${far}${hdStyle(p, rr)}</div>`;
  const own = [...new Set(['sbed', ...(me.furniture || []), ...(me.keep || [])])].filter(k => G.shop.furniture[fbase(k)]), out = own.filter(k => furnPos(h, k)), box = own.filter(k => !furnPos(h, k));
  const hs = p.hs || hdSeen.hs || (box.length ? 'box' : 'out'), all = hs === 'box' ? box : out, cats = HD_CAT.map(([k, t]) => [k, t, all.filter(o => hdCat(o) === k).length]).filter(c => c[2]);
  const want = p.dtab || hdSeen.dtab, tab = cats.some(c => c[0] === want) ? want : 'all'; hdSeen = { hs, dtab: want || tab };
  const groups = new Map(); for (const k of all) if (tab === 'all' || hdCat(k) === tab) { const b = fbase(k); (groups.get(b) || groups.set(b, []).get(b)).push(k); }   // the same piece bought several times shows once
  const yard = !!rr?.yard, fits = b => (hdCat(b) === 'garden') === yard, L = [...groups].sort(([x], [y]) => fits(y) - fits(x) || furnGrade(G.shop.furniture[y]) - furnGrade(G.shop.furniture[x]));   // what belongs where you stand comes first
  const card = ([b, ks]) => { const f = G.shop.furniture[b], n = ks.length, at = hs === 'out' && furnPos(h, ks[0])[0];
    const go = hs === 'box' ? { fn: 'hdGo', k: f.tile ? nextSoil() || ks[0] : ks[0] } : n === 1 ? { fn: 'hdGo', k: ks[0] } : { fn: 'decoPick' };
    const two = hs === 'out' ? B(f.tile ? 'เก็บหมด' : 'เก็บ', f.tile ? { fn: 'soilStore' } : { t: 'hplace', k: ks[n - 1], store: 1 }, 'hdS') : f.multi ? B('ขายคืน', { fn: 'fkPop', k: 'hdSell', f: ks[n - 1] }, 'hdS') : '';
    return `<div class="hdC"><button data-m="${svJ(go)}"${here ? '' : ' disabled'}><span class="ckP"><canvas data-spr="${furnSpr(ks[0])}" width="96" height="80"></canvas>${n > 1 ? `<u>${n}</u>` : ''}</span><b>${esc(f.name)}</b><small>${hs === 'box' ? 'แตะเพื่อวาง' : n > 1 ? `วางไว้ ${n} ชิ้น` : at === 9 ? 'อยู่ในสวน' : `อยู่ชั้น ${at}`}</small></button>${two}</div>`; };
  const seg = (k, t, n) => `<button class="${hs === k ? 'on' : ''}" data-m="${svJ({ fn: 'qtab', set: { hs: k, dtab: 'all' } })}"><b>${t}</b><span>${n}</span></button>`;
  return `<h2>จัดบ้าน</h2><div class="fk hd">${hdTabs('deco')}${far}<div class="hdT">${seg('box', 'ยังไม่ได้วาง', box.length)}${seg('out', 'วางแล้ว', out.length)}</div>
    ${cats.length > 1 ? `<div class="fkChips">${[['all', 'ทั้งหมด', all.length], ...cats].map(([k, t, n]) => `<button class="${tab === k ? 'on' : ''}" data-m="${svJ({ fn: 'qtab', set: { dtab: k } })}">${t} ${n}</button>`).join('')}</div>` : ''}
    ${hs === 'out' && out.length && here ? `<div class="hdM"><span><b>ย้ายหลายชิ้น</b><small>ปิดหน้านี้ แล้วลากของในห้องได้เลย</small></span>${B('จัดในห้อง', { fn: 'decoPick' })}</div>` : ''}
    ${L.length ? `<div class="hdG">${L.map(card).join('')}</div>` : `<div class="hdE"><b>${hs === 'box' ? 'วางของครบทุกชิ้นแล้ว' : 'ยังไม่ได้วางอะไรเลย'}</b><p>${hs === 'box' ? 'ซื้อชิ้นใหม่ได้ที่ร้านเฟอร์นิเจอร์' : 'เลือกของจากช่องยังไม่ได้วาง'}</p>${hs === 'box' ? `<div class="fkBt">${B('พาไปร้านเฟอร์นิเจอร์', { fn: 'guide', key: 'furnshop' }, 'primary')}</div>` : ''}</div>`}</div>`;
}
// floor and wallpaper of the storey you stand on: tap one = it is on at once
function hdStyle(p, rr) {
  const isF = p.hw !== 'wall', inR = rr?.rk === 'house' && rr.house === me.house, fl = rr?.rk === 'house' ? rr.floor || 1 : 1, now = houseStyle({ house: me.house, floor: fl })[isF ? 0 : 1], defs = isF ? G.shop.hfloors : G.shop.hwalls, have = (isF ? me.hfl : me.hwl) || [];
  const ids = Object.keys(defs).filter(id => !defs[id].price || have.includes(id)).sort((a, b) => (b === now) - (a === now)), seg = (k, t) => `<button class="${isF === (k === 'floor') ? 'on' : ''}" data-m="${svJ({ fn: 'qtab', set: { hw: k } })}"><b>${t}</b></button>`;
  return `<div class="hdT">${seg('floor', 'พื้น')}${seg('wall', 'ผนัง')}</div><p class="ckN">${inR ? `แตะแบบที่ชอบ เปลี่ยนให้ชั้น ${fl} ทันที` : 'เข้าไปในตัวบ้านก่อน แล้วเลือกให้ชั้นที่ยืนอยู่'}</p>
    <div class="hdG st">${ids.map(id => `<div class="hdC${id === now ? ' on' : ''}"><button data-m="${svJ({ t: 'hstyle', fl, [isF ? 'floor' : 'wall']: id })}"${inR && id !== now ? '' : ' disabled'}><span class="ckP">${styleThumb(isF, id)}</span><b>${esc(defs[id].name)}</b>${id === now ? '<small>ใช้อยู่</small>' : ''}</button></div>`).join('')}</div><p class="ckN">แบบอื่นๆ มีขายที่ร้านเฟอร์นิเจอร์</p>`;
}
FN.hdGo = m => { decoFromPanel = true; startPlace(m.k); };
// selling a piece back asks first: the button sits right under the one that places it
FKPOP.hdSell = q => { const f = G.shop.furniture[fbase(q.f)]; if (!f) return '';
  return `<div class="ckX"><span class="ckP"><canvas data-spr="${furnSpr(q.f)}" width="150" height="130"></canvas></span><h4>${esc(f.name)}</h4><p>ขายคืนได้ครึ่งหนึ่งของราคาที่ซื้อ</p><div class="fkBt">${B('ขายคืน 1 ชิ้น', { fn: 'hdSold', k: q.f }, 'primary')}</div></div>`; };
FN.hdSold = m => { send({ t: 'hplace', k: m.k, del: 1 }); FN.fkPop({}); };
