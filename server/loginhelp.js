// 🆘 help from the login page (can't get in / forgot PIN): no account is logged in, so the rules here keep it from being spammed.
// The report goes into the same bug list admins already read; admins answer with God mode → setpin and the contact given.
const KINDS = { login: '🚪 เข้าเกมไม่ได้', pin: '🔑 ลืม PIN' };
const PER_IP = 3, IP_MS = 3600e3, ALL_PER_HOUR = 40;

// clean: the server's text cleaner (strips control chars, trims to n)
function check(m, clean) {
  const kind = KINDS[m?.kind] ? m.kind : null; if (!kind) return { err: 'เลือกประเภทปัญหาก่อน' };
  const id = clean(m.id, 16).toLowerCase(), contact = clean(m.contact, 80), text = clean(m.text, 500);
  if (id && !/^[a-z0-9_.-]{2,16}$/.test(id)) return { err: 'ID 2–16 ตัว ใช้ A–Z, a–z, 0–9 และ _ - .' };
  if (kind === 'pin' && !id) return { err: 'ใส่ ID ที่ลืม PIN ด้วย' };
  if (contact.length < 3) return { err: 'ใส่ช่องทางติดต่อกลับ (LINE, Facebook หรืออีเมล)' };
  if (kind === 'login' && text.length < 5) return { err: 'เล่าอาการอีกนิด (อย่างน้อย 5 ตัวอักษร)' };
  return { kind, id, contact, text, dev: String(m.dev || '').replace(/[^a-z0-9]/gi, '').slice(0, 24) };
}

// limits: { ip: Map ip -> [times], all: [times] } kept by the caller; true = allowed (and counted)
function allow(lim, ip, t) {
  lim.all = lim.all.filter(x => t - x < 3600e3); if (lim.all.length >= ALL_PER_HOUR) return false;
  const l = (lim.ip.get(ip) || []).filter(x => t - x < IP_MS); if (l.length >= PER_IP) return false;
  l.push(t); lim.ip.set(ip, l); lim.all.push(t);
  if (lim.ip.size > 5000) for (const [k, v] of lim.ip) if (!v.some(x => t - x < IP_MS)) lim.ip.delete(k);
  return true;
}

// is the sender the owner? same phone (device id in its localStorage) is strong, same network is a hint
function seen(acc, dev, ip) {
  if (!acc) return '';
  if (dev && (acc.devs || []).includes(dev)) return 'dev';
  if (ip && (acc.ips || []).includes(ip)) return 'ip';
  return 'none';
}
const SEEN = { dev: ' ✅ ส่งจากเครื่องที่บัญชีนี้เคยเล่น', ip: ' 🟡 เน็ตเดียวกับที่บัญชีนี้เคยเล่น (เครื่องอื่น)', none: ' ⚠️ เครื่องและเน็ตไม่ตรงกับบัญชีนี้ ถามยืนยันตัวก่อน' };

// the bug-list entry; login stays empty so "fixed" never mails whoever owns the typed ID
function entry(r, ua, build, t, exists, how = '') {
  const text = `🆘 ${KINDS[r.kind]} · ID: ${r.id || '-'}${r.id ? (exists ? ' (มีบัญชีนี้)' : ' (ไม่พบบัญชีนี้)') : ''}${SEEN[how] || ''} · ติดต่อกลับ: ${r.contact}${r.text ? ' · ' + r.text : ''}`;
  return { t, by: '🆘 หน้าล็อกอิน', login: '', lh: 1, text, where: 'หน้าล็อกอิน', ua, build };
}

module.exports = { check, allow, entry, seen, KINDS };
