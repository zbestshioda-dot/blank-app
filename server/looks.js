'use strict';
// 💇 looks rules (hair colour + style, skin, 😊 face): which shop sells what, which faces are free. Glue (pay, toasts) stays in index.js.
const D = require('./data.js');
const BARBER = new Set(['hair', 'face', 'hs']);   // the barber does hair and faces; the fashion shop the rest
const soldAt = (shopType, cat) => (shopType === 'barber') === BARBER.has(cat);
const freeFace = id => !!D.LOOKS.face[id] && !D.LOOKS.face[id].price;   // f0-f8: picked when the character is made, free to switch back
const startFace = id => freeFace(id) ? id : 'f0';
const freeHs = id => !!D.LOOKS.hs?.[id] && !D.LOOKS.hs[id].price;   // 💇 the 4 starter hair styles
const startHs = id => freeHs(id) ? id : undefined;   // (none = the outfit's own style)
// may the player wear this look without owning it? (skin tones and free faces)
const freeLook = (cat, id) => cat === 'skin' ? !!D.LOOKS.skin[id] : cat === 'face' ? freeFace(id) : cat === 'hs' ? freeHs(id) : false;
module.exports = { soldAt, freeFace, startFace, freeHs, startHs, freeLook };
