// 🐺 werewolf night: nobody in the hunt may ride (wolves and the humans they chase both go on foot, so a bike can't outrun the wolf)
const inHunt = (ww, id) => !!(ww && ww.ph === 'on' && (ww.wolves?.has(id) || ww.alive?.has(id)));
const rideBlock = (ww, id) => !inHunt(ww, id) ? '' : ww.wolves.has(id) ? '🐺 หมาป่าขี่พาหนะไม่ได้! วิ่งล่าด้วยขาตัวเอง' : '🌕 คืนหมาป่าห้ามขี่พาหนะ! วิ่งหนีด้วยขาตัวเอง';
module.exports = { inHunt, rideBlock };
