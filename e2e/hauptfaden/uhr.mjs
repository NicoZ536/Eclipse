/**
 * Uhr am Übersetzer: Welcher Grafikaufruf hält den Hauptfaden auf, für welches Programm, und wird ein Programm gefragt oder gebunden, bevor es sich fertig gemeldet hat (KHR_parallel_shader_compile)?
 * Eingeschaltet mit UHR=1 vor erstbesuch.mjs, bosskampf.mjs und jedem Lauf über seite.mjs. UHR=<ordner> legt zusätzlich den Text jedes Programms dort ab.
 * „zu früh“ gilt unabhängig vom Rechner: In Safari hält genau das die Seite an, denn dort übersetzt ANGLE in Nebenfäden (DisplayMtl.mm, enableParallelMtlLibraryCompilation).
 * NEBENHER=<ms>: Jedes Programm meldet sich erst so viele ms nach dem Auftrag fertig, in beiden Kernen. So verhält sich Safari am iPhone; WebKitGTK übersetzt im Auftrag selbst und Chromium kennt die Erweiterung hier nicht.
 * Dann zeigt „zu früh“ jede Stelle, an der das iPhone stünde, samt der Wartezeit, die noch offen war.
 */
import { mkdirSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
/** Läuft in der Seite, vor dem Spiel */
export function clock(beside) {
  const P = WebGL2RenderingContext.prototype, U = (window.__uhr = { calls: [], progs: [] }), texts = new WeakMap(), of = new WeakMap(), DONE = 0x91b1, now = () => performance.now();
  if (beside) { const ext = P.getExtension, names = P.getSupportedExtensions; P.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? (ext.call(this, n) ?? { COMPLETION_STATUS_KHR: DONE }) : ext.call(this, n); }; P.getSupportedExtensions = function () { const l = names.call(this) ?? []; return l.includes('KHR_parallel_shader_compile') ? l : [...l, 'KHR_parallel_shader_compile']; }; const ask = P.getProgramParameter; P.getProgramParameter = function (p, n) { return n === DONE ? now() - (of.get(p)?.t ?? 0) >= beside : ask.call(this, p, n); }; }
  const trail = (n = 9) => new Error().stack.split('\n').slice(3).map((l) => l.trim().replace(/@.*|^at /g, '').split(' ')[0]).filter((x) => x && x.length > 2 && !/http|^file|^renderObject/.test(x)).slice(0, n).join(' < ');
  const where = () => { const a = window.__app, v = document.querySelector('.load-veil'); return `${a?.screen ?? 'Start'}${v && !v.hidden && !v.classList.contains('load-out') ? ' (Ladebild)' : ''}`; };
  const prog = (p) => { let e = p && of.get(p); if (p && !e) { of.set(p, (e = { nr: U.progs.length, name: '?', size: 0, ready: false, early: '', ms: 0, asks: 0, t: 0, wo: '', text: [] })); U.progs.push(e); } return e; };
  const clocked = (k, who) => { const g = P[k]; if (typeof g !== 'function') return; P[k] = function (...x) { const t = now(), r = g.apply(this, x), ms = now() - t, e = who?.call(this, x, r, ms, k); if (e) e.ms += ms; if (ms > 0.5) U.calls.push({ t, k, ms, nr: e ? e.nr : -1, wo: where() }); return r; }; };
  const early = (e, k) => { if (e && !e.ready && !e.early) { const open = beside ? beside - (now() - e.t) : 0; if (beside && open <= 0) return e; /* fertig, nur nie gefragt: wartet nicht */ e.early = `${k} ${Math.round(now() - e.t)} ms nach dem Auftrag, ${where()} @${Math.round(now())} < ${trail()}`; } return e; };
  const src = P.shaderSource; P.shaderSource = function (s, t) { texts.set(s, t); return src.call(this, s, t); }; const shaders = new WeakMap();
  const compile = P.compileShader; P.compileShader = function (s) { const t = now(); compile.call(this, s); shaders.set(s, now() - t); };
  const attach = P.attachShader; P.attachShader = function (p, s) { attach.call(this, p, s); const e = prog(p), t = texts.get(s) ?? ''; e.text.push(t); e.size += t.length; e.ms += shaders.get(s) ?? 0; e.front = (e.front ?? 0) + (shaders.get(s) ?? 0); const kinds = [...t.matchAll(/#define (SHADER_(?:TYPE|NAME)|USE_\w+|DOUBLE_SIDED|ALPHA_TO_COVERAGE) ?(\S*)/g)].map((m) => m[2] || m[1].replace('USE_', '')); e.name = [...new Set([...(e.name === '?' ? [] : e.name.split(' ')), ...kinds])].join(' '); };
  clocked('linkProgram', ([p]) => { const e = prog(p); e.t = now(); e.wo = where(); e.ready = false; e.by = trail(12); return e; });
  clocked('getProgramParameter', ([p, n], r) => { const e = prog(p); if (n !== DONE) return early(e, 'getProgramParameter'); e.asks++; if (r && !e.ready) { e.ready = true; e.took = now() - e.t; } return e; });
  for (const k of ['getProgramInfoLog', 'getActiveUniform', 'getActiveAttrib', 'getUniformLocation', 'getAttribLocation', 'useProgram']) clocked(k, ([p], _r, _ms, n) => early(prog(p), n));
  for (const k of ['deleteProgram', 'deleteShader', 'getShaderInfoLog', 'getShaderParameter', 'fenceSync', 'getSyncParameter', 'clientWaitSync', 'getError', 'readPixels', 'getBufferSubData', 'checkFramebufferStatus', 'getParameter', 'bufferData', 'texImage2D', 'texSubImage2D', 'texStorage2D', 'texSubImage3D', 'renderbufferStorageMultisample', 'flush', 'finish']) clocked(k);
}
export const CLOCK = process.env.UHR ? `(${clock})(${+(process.env.NEBENHER ?? 0)});` : '';
/** Auswertung: `b` = Seite; `least`: Aufrufe ab so vielen ms */
/** `gaps`: [Beginn, Dauer, Name] langer Stillstände; sie werden in ihre Grafikaufrufe zerlegt */
export async function showClock(b, title = '', { least = 8, gaps = [] } = {}) {
  if (!CLOCK) return null; const { calls, progs } = await b.run('return __uhr'), f = (v) => v.toFixed(1), by = new Map(); console.log(`\n-- Übersetzer ${title}: ${progs.length} Programme, ${Math.round(progs.reduce((n, p) => n + p.size, 0) / 1000)} kB Text, ${f(progs.reduce((n, p) => n + p.ms, 0))} ms auf dem Hauptfaden`);
  for (const p of progs) { const g = by.get(p.wo) ?? [0, 0, 0]; g[0]++; g[1] += p.ms; g[2] = Math.max(g[2], p.ms); by.set(p.wo, g); } for (const [w, [n, ms, most]] of by) console.log(`   bestellt in ${w}: ${n} Programme, ${f(ms)} ms, größtes ${f(most)}`);
  for (const p of progs.filter((x) => x.ms > least).sort((x, y) => y.ms - x.ms)) console.log(`   #${p.nr} ${f(p.ms)} ms (davon Text ${f(p.front ?? 0)}) ${p.size} Zeichen @${Math.round(p.t)} ${p.wo}: ${p.name.slice(0, 150)}`);
  for (const [t, d, n = ''] of [...gaps].sort((x, y) => y[1] - x[1]).slice(0, 12)) { const sum = new Map(); let gl = 0; for (const c of calls) if (c.t >= t - 1 && c.t < t + d) { const k = `${c.k}${c.nr < 0 ? '' : ` #${c.nr}`}`; sum.set(k, (sum.get(k) ?? 0) + c.ms); gl += c.ms; } console.log(`   Stillstand ${f(d)} ms @${Math.round(t)} ${n}, davon Grafikaufrufe ${f(gl)}: ${[...sum].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, v]) => `${k} ${f(v)}`).join(', ')}`); }
  const other = calls.filter((c) => c.nr < 0 && c.ms > least); for (const c of other.slice(0, 30)) console.log(`   ${c.k} ${f(c.ms)} ms @${Math.round(c.t)} ${c.wo}`); const hasty = progs.filter((p) => p.early); console.log(`   zu früh gefragt: ${hasty.length}`); for (const p of hasty) console.log(`      #${p.nr} ${p.early}: ${p.name.slice(0, 110)}${process.env.NEBENHER ? `\n         bestellt von ${p.by}` : ''}`);
  if (process.env.UHR !== '1') { mkdirSync(process.env.UHR, { recursive: true }); for (const p of progs) writeFileSync(join(process.env.UHR, `${title.replace(/\W+/g, '_')}-${String(p.nr).padStart(3, '0')}.glsl`), `// ${p.name}\n// ${p.wo} ${f(p.ms)} ms\n${p.text.join('\n//======== Fragment\n')}`); }
  return { calls, progs };
}
