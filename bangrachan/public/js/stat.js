// วัดผลตัวทดลองบนเว็บจริง: ส่งเวลาเล่น ด่านที่ถึง และคำตอบ 3 ข้อ ไม่มีชื่อผู้เล่น · เปิดจากที่อื่น (ลิงก์ทดลอง ไฟล์ในเครื่อง) ไม่ส่งอะไรเลย
(() => {
if (!window.BRLIVE) return;
let id = ''; try { id = localStorage.getItem('bangrachan.id') || ''; } catch (e) { }
if (!/^[a-f0-9]{16}$/.test(id)) { id = [...crypto.getRandomValues(new Uint8Array(8))].map(x => x.toString(16).padStart(2, '0')).join(''); try { localStorage.setItem('bangrachan.id', id); } catch (e) { } }
let was = '';   // s.sid: ย้ายเครื่องด้วยรหัสเซฟแล้วยังนับเป็นคนเดิม
const send = out => { const s = window.__br.s; if (!s) return; if (!s.sid) s.sid = id; const l = s.log.sess, m = { id: /^[a-f0-9]{16}$/.test(s.sid) ? s.sid : id, sec: Math.round(l.reduce((a, x) => a + x[2], 0)), first: l[0] ? Math.round(l[0][2]) : 0, stage: s.stage, hall: s.bld.hall, lose: s.cnt.lose || 0, auto: s.cnt.autow || 0, fight: s.cnt.fight || 0, mark: s.log.mark, ask: s.log.ask }, t = JSON.stringify(m); if (t === was) return; was = t;
  try { if (out && navigator.sendBeacon) navigator.sendBeacon('stat', t); else fetch('stat', { method: 'POST', body: t, keepalive: true }).catch(() => { was = ''; }); } catch (e) { was = ''; } };
setTimeout(send, 1500); setInterval(() => { if (!document.hidden) send(); }, 60e3); addEventListener('pagehide', () => send(1)); document.addEventListener('visibilitychange', () => { if (document.hidden) send(1); });
})();
