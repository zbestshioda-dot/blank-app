'use strict';
// 💇 looks rules (hair colour, skin, 😊 face): which shop sells what, which faces are free. Glue (pay, toasts) stays in index.js.
const D = require('./data.js');
const BARBER = new Set(['hair', 'face']);   // the barber does hair and faces; the fashion shop the rest
const soldAt = (shopType, cat) => (shopType === 'barber') === BARBER.has(cat);
const freeFace = id => !!D.LOOKS.face[id] && !D.LOOKS.face[id].price;   // f0-f8: picked when the character is made, free to switch back
const startFace = id => freeFace(id) ? id : 'f0';
// may the player wear this look without owning it? (skin tones and free faces)
const freeLook = (cat, id) => cat === 'skin' ? !!D.LOOKS.skin[id] : cat === 'face' ? freeFace(id) : false;
module.exports = { soldAt, freeFace, startFace, freeLook };
