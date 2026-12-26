// 🧰 the tool button of your own yard: one tap swaps what is in your hand, hoe → seeds → can → empty hand (part of game.js, see server/static.js)
// anywhere else, or with something in hand that is no garden tool: the same button shows that thing and one tap puts it back in the bag (user, 25 Dec: nobody knew how; it never covers another button)
// it has no fixed corner: toolBtnPlace() puts it at the empty place nearest to the big button (freeSpot, popstage.js), so it never lies on another button, on any screen or for left-handed players
const TOOLS = [['hoe', 'จอบ'], ['seed', 'เมล็ด'], ['wcan', 'บัวรดน้ำ']];   // seed = the seed you used last (the bed's card and window hand you another kind)
const toolNext = (cur, have) => { const c = cur.startsWith('sd_') ? 'seed' : cur, L = [...TOOLS.map(t => t[0]).filter(have), '']; return L[(L.indexOf(c) + 1) % L.length]; };
const toolOwn = id => id === 'seed' ? seedMine().length > 0 : id.startsWith('sd_') ? seedOf(id.slice(3)) > 0 : me?.inv?.[id] > 0;
let toolSendT = 0;
const toolHold = id => { holdSet(id); clearTimeout(toolSendT); toolSendT = setTimeout(() => send({ t: 'hold', item: heldTool, head: heldHead ? 1 : 0 }), 320); toolBtnTick(); };   // tapping through the tools tells the server only where you stopped
const toolIs = id => id === 'hoe' || id === 'wcan' || id.startsWith('sd_');
const toolYard = () => { const m = P.get(myId), A = m && areaOf(m.x, m.y); return !!(A?.yard && A.house === me.house && TOOLS.some(t => toolOwn(t[0]))); };
const toolPuts = () => !!heldTool && !(toolIs(heldTool) && toolYard());   // the button is "put away" now
const toolBtnOn = () => (!!heldTool || toolYard()) && !placing && !picking;
// 🏡→ garden tools go back into the bag by themselves once you have left your own yard and house; taken out on the way home (bought just now) they stay in the hand
const toolLeft = (S, id, home) => { if (!id || !toolIs(id)) { S.in = S.out = 0; return false; } if (home) { S.in = 1; S.out = 0; return false; } if (!S.in || ++S.out < 3) return false; S.in = S.out = 0; return true; };   // three looks in a row: a door is no leaving
const toolAt = { in: 0, out: 0 };
function toolBtnPlace(el) {
  const a = $('#actBtn')?.getBoundingClientRect(); if (!a?.width) return;
  const z = el.currentCSSZoom || 1, w = el.offsetWidth * z, h = el.offsetHeight * z + 8, lefty = document.documentElement.classList.contains('lefty');   // (+8: its name plate hangs below)
  const obs = [...popRects(POP_HUD + ',#nearBtns button,#mapX', el, '.fBed'), ...popSafe(innerWidth, innerHeight)], r = el.getBoundingClientRect(), b = { left: r.left, top: r.top, right: r.left + w, bottom: r.top + h };
  if (el._put === innerWidth + 'x' + innerHeight + lefty && !obs.some(o => popHit(o, b))) { el.style.visibility = ''; return; }   // still a free place: it stays where your thumb knows it
  const at = freeSpot(w, h, lefty ? a.right : a.left, a.top, obs, innerWidth, innerHeight, 7, 1); el.style.visibility = at ? '' : 'hidden'; if (!at) return;   // no room at all: unseen, never on top of another button
  const mv = (k, to, now) => el.style.setProperty(k, Math.round((parseFloat(getComputedStyle(el)[k]) || 0) + (to - now) / z) + 'px', 'important');
  mv('left', at[0] - w / 2, r.left); mv('top', at[1] - h / 2, r.top); el._put = innerWidth + 'x' + innerHeight + lefty;
}
function toolBtnTick() {
  const el = $('#toolBtn'); if (!el || !G || !me) return;
  el.classList.toggle('hidden', !toolBtnOn()); if (el.classList.contains('hidden')) return;
  const crop = heldTool.startsWith('sd_') ? heldTool.slice(3) : '', t = TOOLS.find(q => q[0] === (crop ? 'seed' : heldTool)), k = toolPuts() ? 'put' : t ? t[0] : 'hand', upgrade = me?.farmKit?.[heldTool] && farmUpgradeArt(heldTool), sig = k + (upgrade || '') + heldTool + (crop && seedOf(crop));
  if (el.dataset.sig !== sig) { el.dataset.sig = sig; el.dataset.k = upgrade ? 'upgraded' : k === 'put' && t && !crop ? t[0] : k; const ic = el.querySelector('span'); ic.innerHTML = upgrade || crop || k === 'put' ? itemIco(heldTool, 36, 28) : t ? G.items[k].icon : '✋'; bindSpr(ic); el.querySelector('small').textContent = (k === 'put' ? document.documentElement.lang === 'en' ? 'Put away' : 'เก็บ' : tr(upgrade ? farmLevel(heldTool).name : t ? t[1] : 'มือเปล่า')) + (crop && k !== 'put' ? ' ' + seedOf(crop) : ''); }
  toolBtnPlace(el);
}
$('#toolBtn').onclick = () => { FX.play('click'); if (toolPuts()) { toolHold(''); return toast('เก็บเข้ากระเป๋าแล้ว', '🎒'); } const k = toolNext(heldTool, toolOwn); k === 'seed' ? seedHold(seedMine()[0]) : toolHold(k); };
// 🌱→🚿 the last seed (or the last empty cell) is sown: the can comes into the hand by itself, if you own one and something really is dry
let toolSown = 0;
const toolPlanted = () => { toolSown = performance.now(); };
const toolSowMore = h => heldTool.startsWith('sd_') && toolOwn(heldTool) && h[2].some(k => G.shop.furniture[fbase(k)]?.tile && furnPos(h, k)?.[0] === 9 && !h[10]?.[k]);   // seeds left and a free cell: go on sowing
setInterval(() => {
  const h = toolSown && me && wd?.houses?.[me.house];
  if (h) { if (performance.now() - toolSown > 4000 || heldTool === 'wcan' || !toolOwn('wcan')) toolSown = 0; else if (!toolSowMore(h) && Object.values(h[10] || {}).some(c => c?.[2] === 0 && c[1] > Date.now() + clockOff)) { toolSown = 0; toolHold('wcan'); } }
  if (G && me && toolLeft(toolAt, heldTool, inMyHome())) { toolHold(''); toast('ออกจากบ้านแล้ว เก็บเครื่องมือเข้ากระเป๋าให้', '🎒'); }
  toolBtnTick();
}, 300);
