// Asking about the chart. Needs server.js; the chart itself works without it.
(() => {
  const $ = id => document.getElementById(id), mk = (p, t, s, c) => { const e = document.createElement(t); if (s != null) e.textContent = s; if (c) e.className = c; p.appendChild(e); return e; };
  const FIRST = ['ปีนี้การงานควรขยับหรือรอ', 'เรื่องเงินต้องระวังอะไร', 'ความรักแบบไหนเข้ากับดวงนี้'], NOTIME = ['ช่วงนี้ดาวไหนเด่นกับดวงนี้', 'นิสัยเด่นจากดาวเกิดคืออะไร'];
  let duang = null, talk = [], busy = null, me;
  try { me = localStorage.rdMe || (localStorage.rdMe = crypto.randomUUID()); } catch { me = 'x' + Math.random().toString(36).slice(2).padEnd(10, '0'); }   // only counts today's questions

  const tips = list => { $('tips').textContent = ''; for (const t of list) mk($('tips'), 'button', t).onclick = () => send(t); [...$('tips').children].forEach(b => { b.type = 'button'; }); };
  const grow = () => { const q = $('q'); q.style.height = 'auto'; q.style.height = q.scrollHeight + 3 + 'px'; };
  const lock = on => { $('qs').disabled = on; [...$('tips').children].forEach(b => { b.disabled = on; }); };
  async function send(text) {
    text = text.trim(); $('qe').textContent = ''; if (busy || !duang) return;
    if (!text) { $('qe').textContent = 'พิมพ์คำถามก่อนส่ง'; $('q').focus(); return; }
    const typed = $('q').value.trim() === text; if (typed) { $('q').value = ''; grow(); }
    const run = busy = new AbortController(), box = mk($('log'), 'article'); mk(box, 'h3', text); const a = mk(box, 'div', null, 'a'); mk(a, 'p', 'กำลังอ่านผังดวง', 'wait'); lock(true);
    box.scrollIntoView({ block: 'nearest' });
    const late = setTimeout(() => run.abort('late'), 45000);
    try {
      const r = await fetch('api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ me, q: text, talk: talk.slice(-4), chart: { asc: duang.asc, pl: duang.pl, day: duang.day } }), signal: run.signal }), j = await r.json().catch(() => null);
      if (!r.ok || !j) throw { say: j?.err };
      a.textContent = ''; j.answer.split(/\n+/).forEach(p => p.trim() && mk(a, 'p', p.trim()));
      if (j.refs.length) { const p = mk(a, 'p', 'อ่านจาก ', 'ref'); j.refs.forEach(([n, w], i) => { if (i) p.append(', '); mk(p, 'b', n); p.append(' ' + w); }); }
      if (j.left <= 3) mk(a, 'p', j.left ? `วันนี้ถามได้อีก ${j.left} ข้อ` : 'วันนี้ถามครบแล้ว พรุ่งนี้ถามต่อได้', 'ref');
      talk.push([text, j.answer]); tips(j.next);
    } catch (e) {
      if (run.signal.reason === 'new') return;   // another chart was made meanwhile: this talk is gone
      box.remove(); if (!$('q').value) { $('q').value = text; grow(); }   // the question is never lost
      $('qe').textContent = e.say || (location.protocol === 'file:' ? 'เปิดจากไฟล์ตรงๆ จะถาม AI ไม่ได้ ต้องเปิดผ่านเซิร์ฟเวอร์' : 'ต่อ AI ไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองส่งอีกครั้ง');
    } finally { clearTimeout(late); if (busy === run) { busy = null; lock(false); } }
  }
  addEventListener('duang', () => {
    busy?.abort('new'); busy = null; duang = DUANG(); talk = []; $('log').textContent = ''; $('qe').textContent = ''; $('q').value = '';
    $('chat').hidden = false; $('demo').hidden = $('ago').hidden = true; tips(duang.asc == null ? NOTIME : FIRST); lock(false);
    $('aw').textContent = duang.asc == null ? `กำลังดูดวงของ ${duang.label} ไม่มีเวลาเกิด จึงตอบได้กว้างๆ` : `กำลังดูดวงลัคนาราศี${duang.rasi} ${duang.label}`;
  });
  addEventListener('thaam', e => { const q = $('q'); q.value = `เรื่อง${e.detail}ของฉันเป็นยังไง`; grow(); $('qf').scrollIntoView({ block: 'center' }); q.focus({ preventScroll: true }); });
  $('q').oninput = () => { grow(); $('qe').textContent = ''; };
  $('q').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('qf').requestSubmit(); } };
  $('qf').onsubmit = e => { e.preventDefault(); send($('q').value); };
})();
