'use strict';
/* 🏅 the medal cabinet (23 Dec, user-set: pretty and fun to use; was achvPanel in profile.js): every achievement is a medal in a velvet tray, one tray per kind of life. An empty place shows how far you are.
   On top what waits to be claimed, then the three you nearly have. Tap a medal = the closer look: what for, what it pays, wear its title, or the way to go for it.
   Second tab = life goals (dreamsPanel in profile.js). Rules: achClaim in server/index.js; look = public/css/medals.css
   (part of game.js: the server puts this file back at its `//#part medals.js` line, inside game.js's wrapper) */
const MD_OF = { fish: 'fish legendfish shark chest fishdex epicfish goldenfish himma rods', farm: 'harvest plots durian cooked cravings', main: 'msEnds bus99', rich: 'worth garage toolup tooltop built', days: 'loginDays weekAll', egg: 'tomes secrets zsurvive wishwin mayorfound' };
const MD_IN = Object.fromEntries(Object.entries(MD_OF).flatMap(([g, l]) => l.split(' ').map(s => [s, g])));
const MD_GRP = [['fish', '🎣', 'ตกปลา'], ['farm', '🌾', 'สวนและครัว'], ['life', '🏙️', 'ชีวิตในเมือง'], ['rich', '💰', 'ฐานะและของสะสม'], ['folk', '💞', 'เรื่องของชาวเมือง'], ['main', '🚌', 'เรื่องหลัก'], ['days', '📅', 'ขาประจำ'], ['job', '💼', 'งานอาชีพ'], ['egg', '❔', 'ความลับของเมือง']];
const mdGrp = a => a.secret ? 'egg' : a.c ? 'job' : /^story/.test(a.stat) ? 'folk' : /^end_/.test(a.stat) ? 'main' : MD_IN[a.stat] || 'life';
const MD_IC = { fish: '🎣', shark: '🦈', chest: '💰', fishdex: '📘', epicfish: '🐠', goldenfish: '🐟', himma: '🔱', legendfish: '🐉', rods: '🎣', harvest: '🌾', plots: '🏡', durian: '🍈', cooked: '🍳', cravings: '🍛', donated: '🙏', trades: '🤝', worth: '💰', calls: '📱', degree: '🎓', mails: '✉️', loginDays: '📅', weekAll: '📜', rides: '🎡', pray: '🪷', quizOk: '💡', missions: '💼', dogs: '🐶', built: '🏛️', storyDone: '📖', msEnds: '🚌', bus99: '🎫', toolup: '🔧', tooltop: '⚙️', garage: '🚗', secrets: '🪧', tomes: '📜', zsurvive: '🧟', wishwin: '⛲', mayorfound: '🔎', end_happy: '🌅', end_true: '🚌', end_love: '💕', end_friendship: '🏡', end_tragic: '✉️', end_secret: '🔑' };
// where to go for the ones you don't have yet
const MD_GO = { fish: 'pier_l1', shark: 'pier_l1', chest: 'pier_l1', fishdex: 'pier_l1', epicfish: 'pier_l1', goldenfish: 'pier_l1', rods: 'fishclub', harvest: 'estate', plots: 'estate', durian: 'estate', cooked: 'kitchen', cravings: 'restaurant', pray: 'wat_pray', degree: 'school', quizOk: 'school', garage: 'dealer' };
const MD_FN = { himma: { fn: 'open', kind: 'lbook', set: { go: 's_hm' } }, storyDone: { fn: 'openStories' }, msEnds: { fn: 'openMain' }, bus99: { fn: 'openMain' }, weekAll: { fn: 'open', kind: 'quests', set: { tab: 'week' } }, mails: { fn: 'open', kind: 'mail' }, calls: { fn: 'open', kind: 'friends' }, trades: { fn: 'open', kind: 'friends' }, missions: { fn: 'open', kind: 'career' }, worth: { fn: 'open', kind: 'career' } };
const mdWho = a => /^story_/.test(a.stat) ? folkById(a.stat.slice(6)) : null;   // whose story it is
const mdWay = a => { if (a.c) return me.career === a.c ? { fn: 'open', kind: 'career' } : null; if (/^end_/.test(a.stat)) return { fn: 'openMain' }; const f = mdWho(a); return f ? { fn: 'open', kind: 'folks', set: { fo: f.id } } : MD_FN[a.stat] || (MD_GO[a.stat] && targetOf(MD_GO[a.stat]) ? { fn: 'guide', key: MD_GO[a.stat] } : null); };
const mdSt = a => (me.achGot || []).includes(a.id) ? 'got' : (me.ach || []).includes(a.id) ? 'new' : 'lock';
const mdVal = a => Math.min(a.n, me.stats?.[a.stat] || 0), mdPct = a => mdSt(a) === 'lock' ? Math.min(100, 100 * mdVal(a) / a.n) : 100, mdHid = a => a.secret && mdSt(a) === 'lock';
function mdFace(a) {   // what is stamped on it: the person the story is about, else a small picture
  if (mdHid(a)) return '<i>❔</i>';
  const f = mdWho(a), k = f && picOf(f.name);
  return k ? `<i class="fc"><img class="fkI" src="assets/folk/${k}_${mdSt(a) === 'lock' ? 'n' : 'h'}.webp?v=${FK_V}" alt="" loading="lazy" draggable="false"></i>` : `<i>${a.c ? G.careers[a.c].icon : MD_IC[a.stat] || (/^story_/.test(a.stat) ? '📖' : '⭐')}</i>`;
}
const mdDisc = a => `<span class="md r${a.r || 1} ${mdSt(a)}${a.nt ? ' nt' : ''}" style="--p:${Math.round(mdPct(a))}%">${mdFace(a)}</span>`;
const mdName = a => mdHid(a) ? '???' : String(a.title).split('\n')[0];
const mdBtn = (a, bare) => `<button class="mdB ${mdSt(a)}" data-m="${svJ({ fn: 'fkPop', k: 'medal', id: a.id })}" aria-label="${esc(mdName(a))}">${mdDisc(a)}${bare ? '' : `<b>${esc(mdName(a))}</b>`}</button>`;
const mdTabs = on => fkTabBar([['achv', '🏅', 'เหรียญของฉัน', { fn: 'open', kind: 'achv' }, achTodo().length], ['dreams', '🌟', 'ความฝัน', { fn: 'open', kind: 'dreams', set: { from: 'achv' } }]], on);
function achvPanel() {
  if (!FOLKS && !panel.fq) { panel.fq = 1; send({ t: 'folks' }); }   // whose faces belong on the story medals
  const A = G.ach, todo = achTodo(), sum = todo.reduce((t, id) => t + achRew(A.find(x => x.id === id) || {}), 0), got = (me.ach || []).length, on = A.find(a => a.id === me.title);
  const near = A.filter(a => mdSt(a) === 'lock' && !a.secret && a.n > 1 && mdPct(a) >= 34 && (!a.c || a.c === me.career)).sort((x, y) => mdPct(y) - mdPct(x)).slice(0, 3);
  const g0 = panel.mg || '', T = MD_GRP.map(([k, ic, t]) => ({ k, ic, t, L: A.filter(a => mdGrp(a) === k) })).filter(g => g.L.length), n = L => L.filter(a => mdSt(a) !== 'lock').length;
  const chips = `<div class="fkChips"><button class="${g0 ? '' : 'on'}" data-m="${svJ({ fn: 'qtab', set: { mg: '' } })}">ทั้งหมด</button>${T.map(g => `<button class="${g0 === g.k ? 'on' : ''}" data-m="${svJ({ fn: 'qtab', set: { mg: g.k } })}">${g.t}</button>`).join('')}</div>`;
  const tray = g => { const L = g.L.slice().sort((x, y) => String(x.c || '').localeCompare(String(y.c || '')) || x.stat.localeCompare(y.stat) || x.n - y.n);
    let body;
    if (g.k === 'job') { const C = [...new Set(L.map(a => a.c))].sort((x, y) => (y === me.career) - (x === me.career) || n(L.filter(a => a.c === y)) - n(L.filter(a => a.c === x))); body = C.map(c => `<div class="mdJ${c === me.career ? ' my' : ''}"><small>${G.careers[c].icon}<b>${G.careers[c].name}</b></small>${L.filter(a => a.c === c).map(a => mdBtn(a, 1)).join('')}</div>`).join(''); }
    else body = `<div class="mdG">${(g.k === 'folk' ? L.sort((x, y) => (mdSt(y) !== 'lock') - (mdSt(x) !== 'lock')) : L).map(a => mdBtn(a)).join('')}</div>`;
    return `<section class="mdT"><h3><i>${g.ic}</i><span>${g.t}</span><em>${n(g.L)}/${g.L.length}</em></h3>${body}</section>`; };
  return `<h2>ความสำเร็จ</h2><div class="fk mdW">${bsBack('เหรียญของฉัน')}${mdTabs('achv')}
    <div class="mdH"><span class="mdR" style="--p:${Math.round(got / A.length * 100)}%"><img src="assets/nlt/act/trophy.webp?v=3" alt=""></span><div><b>${got}<small>/${A.length} เหรียญ</small></b><p>${on ? `ใช้ฉายา ${titleHtml(on.title, on.r)}` : 'แตะเหรียญที่ได้แล้ว เลือกเป็นฉายาบนหัวได้'}</p></div></div>
    ${todo.length ? `<div class="mdC"><span><b>มีรางวัลรอรับ ${todo.length} อย่าง</b>รวมเป็น ${fkGem(sum)}</span>${B('รับทั้งหมด', { t: 'achclaim', id: 'all' }, 'primary')}</div>` : ''}
    ${near.length ? `<div class="fkHd"><b>อีกนิดเดียว</b></div><div class="mdN">${near.map(a => `<button data-m="${svJ({ fn: 'fkPop', k: 'medal', id: a.id })}">${mdDisc(a)}<span><b>${esc(mdName(a))}</b><small>${esc(a.desc)}</small><span class="fkBar"><s style="width:${mdPct(a)}%"></s><b>${mdVal(a).toLocaleString()}/${a.n.toLocaleString()}</b></span></span>${fkGem(achRew(a))}</button>`).join('')}</div>` : ''}
    <div class="fkHd"><b>ตู้เหรียญ</b></div>${chips}${T.filter(g => !g0 || g.k === g0).map(tray).join('')}</div>`;
}
FKPOP.medal = q => {
  const a = G.ach.find(x => x.id === q.id); if (!a) return ''; const s = mdSt(a), hid = mdHid(a), on = me.title === a.id, way = s === 'lock' && !hid && mdWay(a), c = a.c && G.careers[a.c];
  return `<div class="mdBig r${a.r || 1} ${s}">${mdDisc(a)}</div><div class="mdX"><b>${esc(mdName(a))}</b><p>${hid ? 'ยังเป็นความลับ ลองสังเกตรอบตัว แล้วฟังชาวเมืองคุยกัน' : esc(a.desc)}</p>
    <div class="mdTg"><span class="rtag r${a.r || 1}">${RAR[a.r || 1]}</span>${c ? `<span>${c.icon} ${c.name}</span>` : ''}${a.nt ? '<span>เหรียญเล็ก ไม่มีฉายา</span>' : hid ? '' : `<span>ฉายา ${titleHtml(a.title.split('\n')[0], a.r)}</span>`}</div>
    ${hid ? '' : `<span class="fkBar"><s style="width:${mdPct(a)}%"></s><b>${(s === 'lock' ? mdVal(a) : a.n).toLocaleString()}/${a.n.toLocaleString()}</b></span>`}
    <div class="fkBt">${s === 'new' ? B(`รับ 💎${achRew(a)}`, { t: 'achclaim', id: a.id }, 'primary') : ''}${s === 'lock' ? `<span class="mdP">รางวัล ${hid ? '💎?' : fkGem(achRew(a))}</span>` : ''}${way ? B('ไปทำเลย', way, 'primary') : ''}${s !== 'lock' && !a.nt ? B(on ? 'ถอดฉายา' : 'ใช้ฉายานี้', { t: 'title', id: on ? '' : a.id }, s === 'got' && !on ? 'primary' : '') : ''}</div>
    ${s === 'lock' && c && me.career !== a.c ? `<p class="fkTip">ต้องทำอาชีพ${c.name}</p>` : ''}</div>`;
};
