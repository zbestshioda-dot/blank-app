'use strict';
// 🔄 how a placed piece of furniture is turned: plain pieces mirror (0/1); pieces with views (FURNITURE.rot) turn 4 ways (0-3)
const turnOf = (fd, v) => fd?.rot ? (Math.round(+v) || 0) & 3 : v ? 1 : 0;
module.exports = { turnOf };
