'use strict';
// 🔗 links that say who is asking (29 Dec, docs/design/invites.md): /?pot=CODE = come and eat with me, /?card=ID = a postcard. The page is the login page with its own preview picture and words for chat apps (no names in it: it is kept in memory for everybody);
// who sent it is asked for by the page: GET /api/invite?pot=… / ?card=…
const OG = {
  pot: { t: 'เพื่อนชวนไปกินชาบูด้วยกัน', d: 'วงชาบูที่ลานน้ำพุ ทุกคืนสองทุ่มครึ่ง กดแล้วเข้าไปนั่งข้างหม้อได้เลย ไม่ต้องสมัคร ไม่ต้องโหลด', i: 'og_pot.jpg?v=1' },
  card: { t: 'มีโปสการ์ดถึงคุณจากเพื่อนในเมือง', d: 'แตะเพื่อเปิดอ่าน ตัวละครกับบ้านของคุณยังอยู่ที่เดิม', i: 'og_card.jpg?v=1' },
};
const q = url => new URLSearchParams(String(url || '').split('?')[1] || '');
const code = v => /^[A-Z0-9]{6}$/.test(v = String(v || '').toUpperCase()) ? v : '', id = v => /^[\w-]{8}$/.test(v = String(v || '')) ? v : '';
const ask = url => { const s = q(url), c = code(s.get('pot')), i = id(s.get('card')); return c ? { k: 'pot', v: c } : i ? { k: 'card', v: i } : null; };
const kind = url => ask(url)?.k || '';
// the head of index.html for that link. og:url and canonical go away: they would send the chat app back to the plain front page and its picture
function page(html, k) {
  const o = OG[k]; if (!o) return html;
  return html.replace(/<link rel="canonical"[^>]*>\n?/, '').replace(/<meta property="og:url"[^>]*>\n?/, '')
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${o.t}`).replace(/(<meta property="og:description" content=")[^"]*/, `$1${o.d}`).replace(/(<meta property="og:image:alt" content=")[^"]*/, `$1${o.t}`)
    .replace(/(<meta (?:property="og:image"|name="twitter:image") content="https:\/\/[^/"]+\/)[^"]*/g, `$1${o.i}`).replace('</head>', '<meta name="robots" content="noindex">\n</head>');
}
module.exports = { OG, ask, kind, page };
