// 🧰 the tool button of your own yard: one tap swaps what is in your hand, hoe → seeds → can → empty hand (part of game.js, see server/static.js)
// it has no fixed corner: toolBtnPlace() puts it at the empty place nearest to the big button (freeSpot, popstage.js), so it never lies on another button, on any screen or for left-handed players
const TOOLS = [['hoe', 'จอบ'], ['seed', 'เมล็ด'], ['wcan', 'บัวรดน้ำ']];   // seed = the seed you used last (the bed's card and window hand you another kind)
const toolNext = (cur, have) => { const c = cur.startsWith('sd_') ? 'seed' : cur, L = [...TOOLS.map(t => t[0]).filter(have), '']; return L[(L.indexOf(c) + 1) % L.length]; };
const toolOwn = id => id === 'seed' ? seedMine().length > 0 : id.startsWith('sd_') ? seedOf(id.slice(3)) > 0 : me?.inv?.[id] > 0;
let toolSendT = 0;
const toolHold = id => { holdSet(id); clearTimeout(toolSendT); toolSendT = setTimeout(() => send({ t: 'hold', item: heldTool, head: heldHead ? 1 : 0 }), 320); toolBtnTick(); };   // tapping through the tools tells the server only where you stopped
const toolBtnOn = () => { const m = P.get(myId), A = m && areaOf(m.x, m.y); return !!(A?.yard && A.house === me.house && TOOLS.some(t => toolOwn(t[0]))) && !placing && !picking; };
function toolBtnPlace(el) {
  const a = $('#actBtn')?.getBoundingClientRect(); if (!a?.width) return;
  const z = el.currentCSSZoom || 1, w = el.offsetWidth * z, h = el.offsetHeight * z + 8, lefty = document.documentElement.classList.contains('lefty');   // (+8: its name plate hangs below)
  const obs = [...popRects(POP_HUD + ',#nearBtns button,#mapX', el, '.fBed'), ...popSafe(innerWidth, innerHeight)], r = el.getBoundingClientRect(), b = { left: r.left, top: r.top, right: r.left + w, bottom: r.top + h };
  if (el._put === innerWidth + 'x' + innerHeight + lefty && !obs.some(o => popHit(o, b))) return;   // still a free place: it stays where your thumb knows it
  const at = freeSpot(w, h, lefty ? a.right : a.left, a.top, obs, innerWidth, innerHeight, 7, 1); if (!at) return;
  const mv = (k, to, now) => el.style.setProperty(k, Math.round((parseFloat(getComputedStyle(el)[k]) || 0) + (to - now) / z) + 'px', 'important');
  mv('left', at[0] - w / 2, r.left); mv('top', at[1] - h / 2, r.top); el._put = innerWidth + 'x' + innerHeight + lefty;
}
function toolBtnTick() {
  const el = $('#toolBtn'); if (!el || !G || !me) return;
  el.classList.toggle('hidden', !toolBtnOn()); if (el.classList.contains('hidden')) return;
  const crop = heldTool.startsWith('sd_') ? heldTool.slice(3) : '', t = TOOLS.find(q => q[0] === (crop ? 'seed' : heldTool)), k = t ? t[0] : 'hand', sig = k + crop + (crop && seedOf(crop));
  if (el.dataset.sig !== sig) { el.dataset.sig = sig; el.dataset.k = k; el.querySelector('span').innerHTML = crop ? itemIco(crop, 28, 28) : t ? G.items[k].icon : '✋'; el.querySelector('small').textContent = tr(t ? t[1] : 'มือเปล่า') + (crop ? ' ' + seedOf(crop) : ''); }
  toolBtnPlace(el);
}
$('#toolBtn').onclick = () => { FX.play('click'); const k = toolNext(heldTool, toolOwn); k === 'seed' ? seedHold(seedMine()[0]) : toolHold(k); };
// 🌱→🚿 the last seed (or the last empty cell) is sown: the can comes into the hand by itself, if you own one and something really is dry
let toolSown = 0;
const toolPlanted = () => { toolSown = performance.now(); };
const toolSowMore = h => heldTool.startsWith('sd_') && toolOwn(heldTool) && h[2].some(k => G.shop.furniture[fbase(k)]?.tile && furnPos(h, k)?.[0] === 9 && !h[10]?.[k]);   // seeds left and a free cell: go on sowing
setInterval(() => {
  const h = toolSown && me && wd?.houses?.[me.house];
  if (h) { if (performance.now() - toolSown > 4000 || heldTool === 'wcan' || !toolOwn('wcan')) toolSown = 0; else if (!toolSowMore(h) && Object.values(h[10] || {}).some(c => c?.[2] === 0 && c[1] > Date.now() + clockOff)) { toolSown = 0; toolHold('wcan'); } }
  toolBtnTick();
}, 300);
