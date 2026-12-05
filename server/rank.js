'use strict';
// 🎖️ career ranks + base salary: every career climbs 6 ranks by job level; the base salary is paid once a Thai day, on the first work of the day
const RANKS = [[1, 'ฝึกหัด', 200], [5, 'ประจำ', 400], [10, 'ชำนาญการ', 700], [20, 'อาวุโส', 1100], [30, 'หัวหน้า', 1600], [40, 'ปรมาจารย์', 2500]];   // [from level, title, salary LC/day]
const NO_SALARY = new Set(['none', 'beggar', 'monk']);   // the beggar must stay poor, the monk lives on alms
const rankOf = L => { let i = 0; while (i + 1 < RANKS.length && L >= RANKS[i + 1][0]) i++; return i; };
// what the career panel shows
function view(career, L, paidDay, today) {
  const i = rankOf(L), r = RANKS[i], nx = RANKS[i + 1], pay = !NO_SALARY.has(career);
  return { i, t: r[1], sal: pay ? r[2] : 0, paid: paidDay === today ? 1 : 0, next: nx ? { L: nx[0], t: nx[1], sal: pay ? nx[2] : 0 } : null };
}
// the salary due now (0 = none): first work of the day in a paid career
const salaryDue = (career, L, paidDay, today) => NO_SALARY.has(career) || paidDay === today ? 0 : RANKS[rankOf(L)][2];
module.exports = { RANKS, NO_SALARY, rankOf, view, salaryDue };
