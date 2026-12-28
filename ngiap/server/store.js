// เก็บโลกลงไฟล์ data/<รหัส>.json · ทุก 30 วิ ทันทีเมื่อมีคนล้มหรือได้วิทยุ ตอนคนออกหมด และตอนปิดเครื่อง · สำรองวันละไฟล์ เก็บ 14 วัน
const fs = require('fs'), path = require('path'), { World, DT } = require('./world.js'), { TownWorld } = require('./town.js');
const ID = /^[a-z0-9]{7}$/, EVERY = 30, REST = 20, NEW = 900, KEEP = 14, OWN = 3;
module.exports = (dir, now = Date.now) => {
  const back = path.join(dir, 'back'), worlds = new Map(), F = id => path.join(dir, id + '.json'); fs.mkdirSync(back, { recursive: true });
  const day = () => new Date(now() + 7 * 36e5).toISOString().slice(0, 10), days = new Map(), read = f => { const o = JSON.parse(fs.readFileSync(f, 'utf8')); return (o && o.kind === 'town' ? TownWorld : World).unpack(o); }, olds = id => fs.readdirSync(back).filter(f => f.startsWith(id + '.')).sort().reverse();
  // ใครสร้างเมืองไหน { รหัสเมือง: รหัสเครื่อง } · นับเฉพาะเมืองที่ยังเป็นของคนสร้าง
  const MK = path.join(dir, 'makers.json'); let made = {}; try { made = JSON.parse(fs.readFileSync(MK, 'utf8')) || {}; } catch (e) { if (e.code !== 'ENOENT') console.error('[ngiap] อ่านรายชื่อคนสร้างไม่ได้', e.message); } const note = () => { try { fs.writeFileSync(MK + '.tmp', JSON.stringify(made)); fs.renameSync(MK + '.tmp', MK); } catch (e) { console.error('[ngiap] เก็บรายชื่อคนสร้างไม่ได้', e.message); } };
  const S = {
    // เมืองที่คนนี้สร้างไว้แล้ว: idle = เปิดไว้แต่ยังไม่มีใครเข้า (ใช้ซ้ำได้) · full = ครบจำนวนแล้ว
    mine(by, kind) { const L = Object.keys(made).filter(id => made[id] === by && S.has(id)), idle = L.find(id => { const w = worlds.get(id); return w && !w.seats.length && w instanceof kind; }); return { idle, full: L.filter(id => { const w = worlds.get(id); return !w || w.seats.length; }).length >= OWN }; },
    // เลิกนับเมืองนี้เป็นของเขา · ตัวเมืองไม่ถูกลบ เพื่อนยังเล่นต่อได้
    drop1(id, by) { if (!by || made[id] !== by) return; delete made[id]; note(); const w = worlds.get(id); if (w) w.by = ''; },
    make(id, w, by) { w.by = by; worlds.set(id, w); for (const k in made) if (!S.has(k)) delete made[k]; made[id] = by; note(); },
    worlds, bad: 0, has: id => worlds.has(id) || fs.existsSync(F(id)) || olds(id).length > 0,
    // โลกที่เปิดอยู่ หรืออ่านจากไฟล์ · ไฟล์เสีย = เก็บไว้ดู แล้วใช้ไฟล์สำรองล่าสุดที่อ่านได้ · null = ไม่เคยมี
    open(id, max) {
      if (!ID.test(id || '')) return null; if (worlds.has(id)) return worlds.get(id); if (!S.has(id)) return null; if (worlds.size >= max) throw new Error('เปิดเต็มจำนวนโลกแล้ว'); let w;
      try { w = read(F(id)); } catch (e) {
        if (e.code && e.code !== 'ENOENT') throw e; console.error('[ngiap] เซฟเสีย', id, e.message); if (!e.code) fs.renameSync(F(id), `${F(id)}.bad-${now()}`);
        for (const f of olds(id)) try { w = read(path.join(back, f)); break; } catch { /* ลองวันก่อนหน้า */ } if (!w) throw new Error('ไม่มีไฟล์สำรองที่อ่านได้ ' + id);
      }
      w.id = id; worlds.set(id, w); return w;
    },
    // เรียกทุกก้าว: ถึงเวลาก็เซฟ ไม่มีคนแล้วก็เซฟแล้วปิด
    care(w) {
      if (w.by === '' && made[w.id]) { delete made[w.id]; note(); }
      w.since = (w.since || 0) + DT; if (!w.seats.length) { if (w.empty > NEW) worlds.delete(w.id); return; } if (w.busy || w.retry > now()) return;
      const rest = w.empty > REST; if (!rest && !w.hot && (w.empty ? w.rested : w.since < EVERY)) return; if (!w.empty) w.rested = 0; else w.rested = 1; S.save(w, rest);
    },
    async save(w, rest) {
      w.busy = 1; w.hot = 0; w.since = 0; const f = F(w.id), text = JSON.stringify(w.pack());
      try {
        await fs.promises.writeFile(f + '.tmp', text); if (worlds.get(w.id) !== w || S.shut) return; await fs.promises.rename(f + '.tmp', f); S.bad = 0;
        if (days.get(w.id) !== day()) { await fs.promises.copyFile(f, path.join(back, `${w.id}.${day()}.json`)); days.set(w.id, day()); for (const o of olds(w.id).slice(KEEP)) await fs.promises.unlink(path.join(back, o)); }
        if (rest && !w.seats.some(s => s.send)) { worlds.delete(w.id); days.delete(w.id); }
      } catch (e) { S.bad = 1; w.hot = 1; w.retry = now() + 5000; console.error('[ngiap] เซฟไม่ได้', w.id, e.message); } finally { w.busy = 0; }
    },
    // โลกพัง: ทิ้งตัวในหน่วยความจำ ให้ทุกคนต่อใหม่จากเซฟล่าสุด
    drop(id) { const w = worlds.get(id); worlds.delete(id); for (const s of w.seats) { const c = s.send; s.send = null; if (c && c.close) c.close(); } },
    flush() { S.shut = 1; for (const w of worlds.values()) if (w.seats.length) try { const t = F(w.id) + '.end'; fs.writeFileSync(t, JSON.stringify(w.pack())); fs.renameSync(t, F(w.id)); } catch (e) { console.error('[ngiap] เซฟตอนปิดไม่ได้', w.id, e.message); } },
  };
  return S;
};
