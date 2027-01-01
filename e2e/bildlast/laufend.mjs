/**
 * Was wirklich läuft: baut in einen Fragmentshader Zähler ein. shader.mjs zählt alle Zweige, hier meldet jeder Bildpunkt die Befehle der Blöcke, durch die er gekommen ist.
 * GLSL → SPIR-V (glslang, spirv-opt -O, wie in shader.mjs), je Grundblock ein Zähler, zurück nach GLSL (spirv-cross). Braucht `apt-get install glslang-tools spirv-tools spirv-cross`.
 * `metall`: `discard` beendet nichts. So übersetzt es ANGLE für Metal (EmitMetal.cpp: `metal::discard_fragment()` ohne Rücksprung), der Rest des Shaders steht danach weiter im Weg. Erst ein `return` endet dort wirklich; steht es unmittelbar hinter `discard`, streicht ANGLE es (PruneNoOps.cpp), darum schreiben unsere Shader `if(x) discard; if(x) return;`. Ob der Chip den Rest eines ganz verworfenen Punkts trotzdem auslässt, sagt keine Quelle.
 * Jeder Befehl gehört zu einer Anweisung des Quelltexts; benachbarte Anweisungen teilen sich eines von `SLOTS` Fächern.
 * `skalar` gewichtet dieselben Befehle grob nach skalaren Rechenschritten, weil Apples Chips Vektoren einzeln rechnen und `smoothstep` kein einzelner Befehl ist. Die Gewichte sind geschätzt (Tabelle WEIGHT), keine Angabe von Apple.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';

export const SLOTS = 64;
const COUNTS = /^Op(F|I|S|U|Ext|Dot|Vector|Matrix|Select|Composite|Bit|Shift|Logical|Convert|DP|Fwidth)/, NOT = /^Op(ExtInstImport|Source|SelectionMerge|Store|Undef|String|Extension|Function|SpecConst)/, TEX = /^OpImage(Sample|Fetch|Gather)/;
/** Rechenschritte je Komponente; Vorzeichen, Umsortieren und Umdeuten gelten als kostenlos, Texturzugriffe stehen in ihrer eigenen Spalte */
const WEIGHT = { FNegate: 0, CompositeExtract: 0, CompositeConstruct: 0, CompositeInsert: 0, VectorShuffle: 0, Bitcast: 0, Image: 0, SampledImage: 0, ImageFetch: 0, ImageSampleImplicitLod: 0, ImageSampleExplicitLod: 0, ImageSampleDrefImplicitLod: 0, ImageSampleDrefExplicitLod: 0, ImageQuerySizeLod: 0, FDiv: 2, FMod: 4, Fwidth: 3, FwidthFine: 3, DPdx: 1, DPdy: 1 };
const WEIGHT_EXT = { FAbs: 0, FMix: 2, SmoothStep: 6, Pow: 5, Sin: 4, Cos: 4, Exp: 3, Exp2: 2, Log: 3, Log2: 2, Sqrt: 2, InverseSqrt: 2, Atan2: 14, Atan: 10, FClamp: 1, Normalize: 3, Cross: 2, Reflect: 3 };
function weigh(o, sizes, kind) {
  const w = o.split(' '), name = w[0].slice(2), c = sizes.get(w[1]) ?? 1; if (name === 'Dot') return kind.get(w[2]) ?? 3; if (/^Matrix|^VectorTimesMatrix/.test(name)) return c * 3; if (name !== 'ExtInst') return (WEIGHT[name] ?? 1) * c;
  const e = w[3]; if (e === 'Length' || e === 'Distance') return 5; if (e === 'Normalize') return c * 2 + 2; return (WEIGHT_EXT[e] ?? 1) * c;
}
let dir = null; const done = new Map();
const run = (cmd, ...args) => { try { return execFileSync(cmd, args, { maxBuffer: 1e9, stdio: 'pipe' }).toString(); } catch (e) { throw new Error(`${cmd}: ${String(e.stdout || e.stderr || e.message).split('\n').filter((l) => /error|ERROR/.test(l)).slice(0, 4).join(' | ') || e.message}`); } };

/** Jede Anweisung auf eine eigene Zeile, damit OpLine sie benennt */
function split(src) {
  const lines = []; let skip = false; for (const l of src.replace(/\/\*[^]*?\*\//g, (m) => m.replace(/[^\n]/g, '')).split('\n')) { if (skip || /^\s*#/.test(l)) { lines.push(l); skip = l.endsWith('\\'); continue; } lines.push(...l.replace(/\/\/.*$/, '').replace(/([;{}])/g, '$1\n').split('\n').map((x) => x.trim()).filter(Boolean)); } return lines;
}
/** Quelltext mit Zählern: `{ text, slots, all }`; `slots` benennt die Fächer, `all` = Befehle über alle Zweige */
export function instrument(src, /** auch je Fach zählen; sonst nur die Summen, das übersetzt schneller. 'lese' = die Fächer zählen Texturzugriffe statt Rechenschritte */ each = true, metall = false) {
  if (metall && /\bdiscard\b/.test(src)) { /* merken statt enden, verworfen wird erst ganz am Schluss */ src = src.replace(/\bdiscard\s*;/g, 'metallWeg=true;').replace(/void\s+main\s*\(/, 'void metallMain(').replace(/(\n[ \t]*precision highp int;[^\n]*\n)/, '$1bool metallWeg=false;\n') + '\nvoid main(){ metallMain(); if(metallWeg) discard; }\n'; } const key = each + src, reads = each === 'lese', had = done.get(key); if (had) return had; dir ??= mkdtempSync(join(tmpdir(), 'laufend-')); const f = (n) => join(dir, n);
  /* Three.js nimmt am Ende jede Farbe mit der Einheitsmatrix mal. Metal streicht das bei schneller Mathematik, spirv-opt nicht: Es zählte neun Schritte, die auf dem iPhone keiner rechnet */ src = src.replace(/mat3\( 1\.0+(?:,-?0\.0+){3},1\.0+(?:,-?0\.0+){3},1\.0+ \) \* /g, '');
  const lines = split(src.replace(/#version 300 es/, '#version 320 es').replace(/\baverage\b/g, 'average_')); writeFileSync(f('a.frag'), lines.join('\n'));
  run('glslangValidator', '-G', '-g', '--aml', '--amb', '-S', 'frag', '-o', f('a.spv'), f('a.frag')); run('spirv-opt', '-O', f('a.spv'), '-o', f('b.spv'));
  const asm = run('spirv-dis', '--no-color', '--raw-id', f('b.spv')).split('\n'), op = (l) => l.trim().replace(/^%\S+ = /, ''), blocks = [], perLine = new Map(), sizes = new Map(), kind = new Map(); for (const l of asm) { const m = /^\s*(%\S+) = OpType(Vector|Matrix) %\S+ (\d)/.exec(l); if (m) sizes.set(m[1], m[2] === 'Matrix' ? 9 : +m[3]); const t = /^\s*(%\S+) = Op\w+ (%\S+)/.exec(l); if (t) kind.set(t[1], sizes.get(t[2]) ?? 1); } let total = 0; let block = null, line = 0;
  for (const [i, l] of asm.entries()) { const o = op(l); if (/^OpLabel/.test(o)) { block = { at: i, n: new Map(), tex: 0, ops: 0 }; blocks.push(block); continue; } if (!block) continue; if (/^OpFunctionEnd/.test(o)) { block = null; continue; } if (/^OpLine/.test(o)) { line = +o.split(' ')[2]; continue; } if (/^OpNoLine/.test(o)) { line = 0; continue; } if (/^Op(Phi|Variable)/.test(o)) { block.at = i; continue; } if (TEX.test(o)) { block.tex++; if (reads) { block.n.set(line, (block.n.get(line) ?? 0) + 1); perLine.set(line, (perLine.get(line) ?? 0) + 1); } } if (COUNTS.test(o) && !NOT.test(o)) { block.ops++; total++; const c = weigh(o, sizes, kind); block.w = (block.w ?? 0) + c; if (!reads) block.n.set(line, (block.n.get(line) ?? 0) + c); if (!reads) perLine.set(line, (perLine.get(line) ?? 0) + c); } }
  // Benachbarte Anweisungen teilen sich ein Fach, bis es voll ist; so ist jeder Befehl zugeordnet
  const order = [...perLine].filter(([, n]) => n).sort((a, b) => a[0] - b[0]), full = order.reduce((n, [, c]) => n + c, 0) / (reads ? 1e9 : SLOTS * 0.8), slot = new Map(), slots = []; for (const [l, c] of order) { let g = slots.at(-1); if (!g || (g.n + c > full && slots.length < SLOTS)) slots.push((g = { text: '', n: 0 })); g.n += c; g.text += `${g.text ? ' ¶ ' : ''}${(lines[l - 1] ?? '?').slice(0, reads ? 240 : 70)}`; slot.set(l, slots.length - 1); }
  // eigene Typen und Festwerte; doppelte Typen verbietet SPIR-V, vorhandene werden also gesucht
  const find = (r) => asm.find((l) => r.test(l))?.trim().split(' ')[0], types = [], id = (n) => `%z${n}`; let float = find(/= OpTypeFloat 32$/); if (!float) { float = id('f'); types.push(`${float} = OpTypeFloat 32`); }
  let ptr = find(new RegExp(`= OpTypePointer Private ${float}$`)); if (!ptr) { ptr = id('p'); types.push(`${ptr} = OpTypePointer Private ${float}`); } const names = [];
  const first = each ? 0 : SLOTS; for (let i = first; i <= SLOTS + 2; i++) { types.push(`${id('v' + i)} = OpVariable ${ptr} Private`); names.push(`OpName ${id('v' + i)} "zaehl${i}"`); }
  const consts = new Map(), con = (v) => { let c = consts.get(v); if (!c) { const s = `OpConstant ${float} ${v}`, old = asm.find((l) => l.trim().endsWith('= ' + s))?.trim().split(' ')[0]; c = old ?? id('c' + v); if (!old) types.push(`${c} = ${s}`); consts.set(v, c); } return c; }; let n = 0;
  const add = (v, by) => { const a = id('a' + n++), b = id('a' + n++); return [`${a} = OpLoad ${float} ${id('v' + v)}`, `${b} = OpFAdd ${float} ${a} ${con(by)}`, `OpStore ${id('v' + v)} ${b}`]; };
  const extra = new Map(blocks.map((b) => { const per = new Map(), sum = b.w ?? 0; for (const [l, c] of b.n) { const s = slot.get(l) ?? 0; per.set(s, (per.get(s) ?? 0) + c); } return [b.at, [...(b.ops ? add(SLOTS, b.ops) : []), ...(sum ? add(SLOTS + 1, sum) : []), ...(b.tex ? add(SLOTS + 2, b.tex) : []), ...(each ? [...per].flatMap(([s, c]) => add(s, c)) : [])]]; }));
  const fn = asm.findIndex((l) => /= OpFunction /.test(l)), deco = asm.findIndex((l) => /^\s*Op(Name|MemberName|Decorate|MemberDecorate)/.test(l)), out = []; for (const [i, l] of asm.entries()) { if (i === deco) out.push(...names); if (i === fn) out.push(...types); if (!/^\s*Op(No)?Line/.test(l)) out.push(l); if (extra.has(i)) out.push(...extra.get(i)); }
  writeFileSync(f('c.asm'), out.join('\n')); run('spirv-as', '--target-env', 'spv1.0', f('c.asm'), '-o', f('c.spv')); let text = run('spirv-cross', '--version', '300', '--es', f('c.spv'));
  const zero = Array.from({ length: SLOTS + 3 - first }, (_, i) => `zaehl${i + first}=0.;`).join(''), pick = (at) => `(k<1?zaehl${SLOTS + at}:k<2?${at ? '0.' : `zaehl${SLOTS + 2}`}:${Array.from({ length: each ? SLOTS / 2 : 0 }, (_, i) => `k==${i + 2}?zaehl${i * 2 + at}:`).join('')}0.)`;
  for (let i = first; i <= SLOTS + 2; i++) if (!new RegExp(`float zaehl${i};`).test(text)) text = text.replace(/void main\(\)/, `float zaehl${i};\n$&`);
  text = text.replace(/\bdiscard;/g, '{ zaehlWeg=true; if(uZaehl.w==1.||uZaehl.w==3.) return; discard; }').replace(/void main\(\)/, 'uniform highp vec4 uZaehl;\nvoid zaehlMain()'); const target = /layout\(location = 0\) out \w+ vec4 (\w+)/.exec(text)?.[1]; if (!target) throw new Error('kein Farbziel');
  text = text.replace('uniform highp vec4 uZaehl;\n', '').replace(/(#version[^\n]*\n(?:\s*#extension[^\n]*\n)*(?:precision[^\n]*\n)*)/, '$1bool zaehlWeg=false; uniform highp vec4 uZaehl; /* w: 1 zählen, 2 zählen und wirklich verwerfen, 3 nur zählen, was verworfen wird */\n').replace('void zaehlMain()', 'void zaehlMain();\nvoid zaehlMain()') + `\nvoid main(){ ${zero} zaehlMain(); if(uZaehl.w>0.){ int k=int(uZaehl.z+.5); float a=${pick(0)},b=${pick(1)}; ${target}=uZaehl.y>0.?vec4(b/8.,1.,a/8.,1.):vec4(uZaehl.x,a,b,1.); if(uZaehl.w==3.&&!zaehlWeg) ${target}=vec4(0.); } }\n`;
  const r = { text, slots, all: total }; done.set(key, r); return r;
}
if (process.argv[1]?.endsWith('laufend.mjs')) { const r = instrument(readFileSync(process.argv[2], 'utf8')); console.log(r.text.length, r.all); console.table(r.slots.slice(0, 20)); if (process.argv[3]) writeFileSync(process.argv[3], r.text); }
