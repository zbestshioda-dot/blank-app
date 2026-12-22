'use strict';
// 🎓 the university: no job needs a diploma any more (2 Dec), so studying teaches the job you already have.
// Every class gives job EXP and finishing the course a bonus (D.LICENSES[id].xp = [each class, on finishing], in "actions"; a mission is 1.5–2.5).
// While unemployed the EXP is kept (a.uniX) until the day you are hired.
// Diplomas earned before this rule hand over their EXP once, at the counter (a.uniOk = the diplomas already paid).
const classXp = (id, L) => L[id]?.xp?.[0] || 0, gradXp = (id, L) => L[id]?.xp?.[1] || 0;
const total = (id, L) => classXp(id, L) * (L[id]?.classes || 0) + gradXp(id, L);
const jobless = a => !a.career || a.career === 'none';
// n EXP for this player: { xp } to add to the job now, or { kept } = saved for the first job
function give(a, n) { if (!(n > 0)) return { xp: 0, kept: 0 }; if (!jobless(a)) return { xp: n, kept: 0 }; a.uniX = (a.uniX || 0) + n; return { xp: 0, kept: a.uniX }; }
const take = a => { const n = a.uniX || 0; if (n) a.uniX = 0; return n; };   // save-ok: hired → the caller adds n to the job's EXP
const paid = (a, id) => { if (!(a.uniOk || []).includes(id)) a.uniOk = [...(a.uniOk || []), id]; };
const oldOnes = (a, L) => (a.licenses || []).filter(id => L[id]?.xp && !(a.uniOk || []).includes(id));
const owed = (a, L) => oldOnes(a, L).reduce((t, id) => t + total(id, L), 0);
function claim(a, L) { const n = owed(a, L); for (const id of oldOnes(a, L)) paid(a, id); return n; }
module.exports = { classXp, gradXp, total, give, take, paid, owed, claim };
