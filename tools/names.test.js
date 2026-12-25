'use strict';
// 🔎 no name is used that nobody declares, no function is written twice (server files, the joined game.js, the page's own scripts)
const A = require('assert'), fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(R, f), 'utf8');
let N; try { N = require('./names'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; console.log('FAIL acorn / eslint-scope are missing here: run `npm ci` once'); process.exit(1); }
A.deepEqual(N.free('let a=1; function f(b){ return a+b+c } typeof d'), { c: 1 }); A.equal(N.twice('function f(){} function f(){}').length, 1);   // the checker itself sees both
const JS = Object.getOwnPropertyNames(globalThis).filter(n => /^[A-Z]/.test(n)).concat('undefined', 'NaN', 'Infinity', 'globalThis', 'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURIComponent', 'decodeURIComponent', 'escape', 'unescape', 'console', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'queueMicrotask', 'eval', 'structuredClone', 'performance', 'fetch', 'crypto', 'atob', 'btoa');
const NODE = new Set([...JS, 'require', 'module', 'exports', '__dirname', '__filename', 'process', 'global', 'setImmediate', 'clearImmediate']);
const PAGE = new Set([...JS, ...'window document location history navigator screen localStorage sessionStorage matchMedia addEventListener removeEventListener dispatchEvent requestAnimationFrame cancelAnimationFrame requestIdleCallback getComputedStyle innerWidth innerHeight devicePixelRatio scrollX scrollY scrollTo alert confirm prompt open close self caches clients skipWaiting registration speechSynthesis SpeechSynthesisUtterance Audio AudioContext webkitAudioContext OfflineAudioContext Image Option Path2D DOMMatrix CanvasRenderingContext2D HTMLCanvasElement HTMLImageElement HTMLElement Element Node NodeFilter NodeList CSS Notification File FileReader ImageData OffscreenCanvas OffscreenCanvasRenderingContext2D createImageBitmap BarcodeDetector DOMParser XMLHttpRequest PointerEvent MouseEvent TouchEvent KeyboardEvent MutationObserver ResizeObserver IntersectionObserver Worker WebSocket importScripts postMessage visualViewport'.split(' '),
  ...'FX NEWS NEWS_OLD LT_LANG tr leafLoop NPC_LOOK npcLookOf KB UIK UIZ module'.split(' '),   // the page's other scripts put these on `window`
  ...'adConfig adBreak google'.split(' ')]);                              // the ads
let bad = 0;
const look = (name, src, ok, node) => { for (const [n, l] of Object.entries(N.free(src, node))) if (!ok.has(n)) { bad++; console.log(`FAIL ${name}:${l} uses "${n}", which nothing declares${name === 'game.js' ? ` ("${src.split('\n')[l - 1].trim().slice(0, 70)}")` : ''}`); } for (const t of N.twice(src, node)) { bad++; console.log(`FAIL ${name}: function written twice: ${t}`); } };
for (const f of fs.readdirSync(R + '/server')) if (f.endsWith('.js')) look('server/' + f, rd('server/' + f), NODE, 1);
look('game.js', require('./client_src').src(), PAGE);
for (const m of [...rd('public/index.html').matchAll(/<script src="([\w.]+\.js)/g)].map(m => m[1]).concat('sw.js')) if (m !== 'game.js') look('public/' + m, rd('public/' + m), PAGE);
if (bad) process.exit(1);
console.log('ok   every name used in server/ and public/ is declared, no function twice');
