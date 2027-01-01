'use strict';
// 🔄 how a placed piece of furniture is turned: plain pieces mirror (0/1); pieces with views (FURNITURE.rot) turn 4 ways (0-3)
// Pieces that got their views later (2 Jan, TURN_NEW: `r5`) keep 1 = mirrored, as players have left them; their side view is saved as 5: 0 front, 5 side, 2 back, 3 other side
const turnOf = (fd, v) => { const n = Math.round(+v) || 0; return fd?.rot ? fd.r5 && n === 5 ? 5 : n & 3 : v ? 1 : 0; };
const TURN_NEW = 'xpendant xfan xwclock llampb tcushion tlamp xmagrack xflamp xalamp blight lshelf lrugrd llampy xsofa2 xrtable xbeanbag khorse xaircon brug jkotatsu lsofab lsofao lruggr lrugor tdaybed xlsofa xtv2 xrocker kcrib xsideboard xaquarium lhutch xdlamp xchest bchest pstar xbookshelf xshelf_s xgchair xcoatrack xmirror pbear xdesk xpcdesk2 xblanket pcloud prug xwardrobe xdrawers xcrib tcabinet pbed pvanity xmicrowave xespresso xlaundry xheater jtea kstove kshelf krice xbarstool xwasher kfridge xdishrack xcafeset xiron xvacuum kcounter kisland xksink xdrinkfridge cr_box mtlamp';   // printed by tools/cut_furniture.py
function addViews(F) {
  for (const k of TURN_NEW.split(' ')) { const s = F[k].spr; F[k].rot = [s, s + '_s', s + '_b']; F[k].r5 = 1; }
  for (const k of 'lbench f4urr f4urg f4uro f4urb lconsole lnight ldresser ltable'.split(' ')) if (F[k].rot.length < 3) F[k].rot = [...F[k].rot, F[k].spr + '_b'];   // they only had a front and a side
}
module.exports = { turnOf, addViews, TURN_NEW };
