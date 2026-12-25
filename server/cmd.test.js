'use strict';
// 📨 the commands of server/cmd_*.js, the buildings of server/act_*.js and the parts of the town (server/town_*.js): what they take from index.js is really given, values index.js replaces are never copied,
// and every message the page sends has somebody who answers it
const A = require('assert'), fs = require('fs'), rd = f => fs.readFileSync(__dirname + '/' + f, 'utf8'), N = require('../tools/names'), { GROUPS } = require('./cmd');
const walk = (n, f) => { if (!n || typeof n !== 'object') return; f(n); for (const k in n) if (k !== 'loc' && k !== 'range') { const v = n[k]; if (Array.isArray(v)) v.forEach(x => walk(x, f)); else if (v && v.type) walk(v, f); } };
const { ast, sm } = N.read(rd('index.js'), 1), mod = sm.scopes.find(s => s.type === 'function' && s.block === ast), lets = new Set(mod.variables.filter(v => v.references.some(r => r.isWrite() && !r.init)).map(v => v.name));
let list; walk(ast, n => { if (n.type === 'VariableDeclarator' && n.id.name === 'TOWN') list = n.init.properties; });
const plain = new Set(list.filter(p => p.kind === 'init').map(p => p.key.name)), get = new Set(list.filter(p => p.kind === 'get').map(p => p.key.name)), set = new Set(list.filter(p => p.kind === 'set').map(p => p.key.name)), used = new Set(), cmds = new Set(), acts = new Set(), AG = require('./act').GROUPS;
for (const n of plain) A(!lets.has(n), `index.js replaces "${n}" (let): give it to the commands as get ${n}() { return ${n}; }`);
for (const [k, G] of [['cmd', GROUPS], ['act', AG]]) A.deepEqual(fs.readdirSync(__dirname).filter(f => f.startsWith(k + '_') && !f.endsWith('.test.js')).map(f => f.slice(4, -3)).sort(), [...G].sort(), `${k}.js reads every ${k}_ file`);
// 🧱 the parts: index.js joins every town_*.js once, in this order; what a part gives joins the list for the parts after it (before that, only as town.name when it runs)
const parts = [...rd('index.js').matchAll(/^(?:const \{[^}]*\} = |\} = )?join\(TOWN, require\('\.\/(town_\w+)'\)\);$/gm)].map(m => m[1]), given = new Set(), own = {};
A.deepEqual([...parts].sort(), fs.readdirSync(__dirname).filter(f => /^town_\w+\.js$/.test(f)).map(f => f.slice(0, -3)).sort(), 'index.js joins every town_ file once');
A.deepEqual([...parts].sort(), require('../tools/server_src').files().slice(1).map(f => f.slice(0, -3)).sort(), 'each has its line "// … → server/town_x.js" in index.js, where it belongs');
const fnOf = a => a.body.find(n => n.type === 'ExpressionStatement' && n.expression.type === 'AssignmentExpression').expression.right;
for (const p of parts) {
  const r = N.read(rd(p + '.js'), 1), fn = fnOf(r.ast), sc = r.sm.scopes.filter(x => x.block === fn).at(-1);
  own[p] = fn.body.body.at(-1).argument.properties.map(x => x.key.name);
  for (const n of own[p]) { const v = sc.set.get(n); A(v && !v.references.some(x => x.isWrite() && !x.init), `${p}.js gives "${n}" away but replaces it later: keep it as a let in index.js (town.${n})`); A(!plain.has(n) && !get.has(n) && !given.has(n), `"${n}" is given twice`); given.add(n); }
}
const early = new Set(plain);   // what is there when a part is read
for (const g of [...parts, ...GROUPS.map(g => 'cmd_' + g), ...AG.map(g => 'act_' + g)]) {
  const a = N.read(rd(g + '.js'), 1).ast, fn = fnOf(a);
  walk(fn, n => {
    if (n.type === 'VariableDeclarator' && n.init?.name === 'town') for (const p of n.id.properties) { used.add(p.key.name); A(early.has(p.key.name), `${g}.js takes "${p.key.name}" out of town: ${get.has(p.key.name) ? 'index.js replaces it, write town.' + p.key.name : given.has(p.key.name) ? 'a part further down gives it, write town.' + p.key.name : 'it is not in the list at the end of index.js'}`); }
    if (n.type === 'MemberExpression' && n.object.name === 'town') { used.add(n.property.name); A(early.has(n.property.name) || get.has(n.property.name) || given.has(n.property.name), `${g}.js: town.${n.property.name} is not in the list at the end of index.js`); }
    if (n.type === 'AssignmentExpression' && n.left.object?.name === 'town') A(set.has(n.left.property.name), `${g}.js writes town.${n.left.property.name}: it needs a set in the list`);
  });
  if (own[g]) { own[g].forEach(n => early.add(n)); continue; }
  for (const p of fn.body.body.at(-1).argument.properties) { const k = p.key.name ?? p.key.value; for (const n of k.split(' ')) { const to = g.startsWith('act_') ? acts : cmds; A(!to.has(n), `"${n}" twice`); to.add(n); } }
}
walk(ast, n => { if (n.type === 'VariableDeclarator' && n.init?.callee?.name === 'join') n.id.properties.forEach(p => used.add(p.key.name)); });
A.deepEqual([...plain, ...get, ...given].filter(n => !used.has(n)), [], 'given but used by nobody: take it off the list in index.js (or off the return of its part)');
// the glue: an unknown name stops the start, a get / set pair reaches the real value
let v = 1; const town = new Proxy({}, { has: () => true, get: () => () => 0 }); A(town);
A.throws(() => require('./cmd')({}), /is not in the list/);
const all = require('./cmd')(Object.fromEntries([...plain, ...get, ...given].map(k => [k, () => 0]))); A.equal(all.size, cmds.size); A(!all.has('constructor'));
A.throws(() => require('./act')({}), /is not in the list/);
const press = require('./act')(Object.fromEntries([...plain, ...get, ...given].map(k => [k, () => 0]))); A.equal(press.size, acts.size); for (const n of acts) A(/^\w+\.\w+$/.test(n), n);
// what act() hands over is all a building asks for
A(/const f = ACTS\.get\(key\);.*\n  return f && f\(a, m, s, \{ key, wb \}\);\n\}/.test(rd('index.js')));
for (const g of AG) for (const p of rd(`act_${g}.js`).matchAll(/^    '[\w. ]+': \((.*?)\) => /gm)) A(/^a, m, s(, \{ (key|wb|key, wb) \})?$/.test(p[1]), `act_${g}.js: ${p[0]}`);
// every { t: 'name' } of the page is answered
const stay = new Set(); walk(ast, n => { if (n.type === 'FunctionDeclaration' && n.id.name === 'onMessage0') walk(n, x => { if (x.type === 'SwitchCase') stay.add(x.test.value); if (x.type === 'BinaryExpression' && x.left.object?.name === 'm' && x.left.property?.name === 't') stay.add(x.right.value); }); });
const page = new Set(); walk(N.read(require('../tools/client_src').src()).ast, n => { if (n.type === 'CallExpression' && n.callee.name === 'send' && n.arguments[0]?.type === 'ObjectExpression') for (const p of n.arguments[0].properties) if (p.key?.name === 't' && typeof p.value.value === 'string') page.add(p.value.value); });
A(page.size > 100); A.deepEqual([...page].filter(t => !cmds.has(t) && !stay.has(t)), [], 'the page sends it, nobody answers');
console.log(`ok   ${cmds.size} commands in ${GROUPS.length} files, ${acts.size} building actions in ${AG.length} files, ${page.size} messages of the page answered, ${parts.length} parts of the town`);
