// ของเสริมดวง: Shopee affiliate links under "ข้อควรระวัง". Not shown inside the game.
// topic = the matter (0 งาน 1 เงิน 2 รัก 3 ครอบครัว 4 รายได้เสริม 5 สุขภาพ) · p = planet (0 อาทิตย์ … 3 พุธ 4 พฤหัส 5 ศุกร์ …) or null
// An item with no name yet stays hidden. No prices here (they change), no promise of luck or money.
const SHOP = [
  { topic: 1, p: null, name: '', text: '', url: 'https://s.shopee.co.th/7AgLkodu7C' },
  { topic: 1, p: null, name: '', text: '', url: 'https://s.shopee.co.th/2Lb5zxr637' },
  { topic: 1, p: null, name: '', text: '', url: 'https://s.shopee.co.th/3Vn3O9tlHI' },
  { topic: 1, p: null, name: '', text: '', url: 'https://s.shopee.co.th/8KsJ959PKa' },
];
// up to three for this matter, those of the planets just read first
const shopFor = (topic, planets, list = SHOP) => list.filter(x => x.topic === topic && x.name).sort((a, b) => planets.includes(b.p) - planets.includes(a.p)).slice(0, 3);
if (typeof module !== 'undefined') module.exports = { SHOP, shopFor };
