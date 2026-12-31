/**
 * Zählt, was je Bildpunkt wirklich läuft: Aus einem Fragment-Shader wird eine Fassung, die mitzählt und statt der Farbe die Summe ausgibt.
 * Weg: übersetztes und optimiertes SPIR-V, je Grundblock eine Zahl dazu, zurück nach GLSL. Gezählt werden dieselben Befehle wie in shader.mjs, aber nur in durchlaufenen Zweigen und je Schleifenrunde.
 * Ausgabe: Rechenbefehle, Texturzugriffe, 1 = der Punkt blieb leer (verworfen oder durchsichtig), 1. Braucht glslang-tools, spirv-tools und spirv-cross.
 */
import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
const run = promisify(execFile), WORK = /= Op(F|I|S(?!electionMerge)|U|Ext|Dot|Vector|Matrix|Select|Composite|Bit|Shift|Logical|Convert|DP|Fwidth)/, NOT = /= Op(Undef|ExtInstImport|Function|SpecConst)/, TEX = /= OpImage(Sample|Fetch|Gather)/, END = /^\s*Op(Branch|BranchConditional|Switch|Return|Kill|Unreachable|TerminateInvocation)\b/;
let serial = 0;
/** Farbausgabe heißt bei Three.js `pc_fragColor` */
export async function counting(fs, { keep = false } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'schritte-')), f = (n) => join(dir, n);
  try {
    writeFileSync(f('x.frag'), fs.replace(/#version 300 es/, '#version 320 es').replace(/\baverage\b/g, 'average_'));
    await run('glslangValidator', ['-G', '--aml', '--amb', '-S', 'frag', '-o', f('x.spv'), f('x.frag')]).catch((e) => { throw new Error(String(e.stdout ?? e).split('\n').filter((l) => /ERROR/.test(l)).slice(0, 3).join(' ')); });
    await run('spirv-opt', ['-O', f('x.spv'), '-o', f('o.spv')]); const { stdout } = await run('spirv-dis', ['--no-color', '--raw-id', '--no-header', '--no-indent', f('o.spv')], { maxBuffer: 1e9 }), src = stdout.split('\n').filter((l) => l && !/^\s*;/.test(l));
    const out = src.map((l) => /^OpName (%\d+) "pc_fragColor"/.exec(l)?.[1]).find(Boolean); if (!out) throw new Error('keine Farbausgabe'); const find = (r) => src.map((l) => r.exec(l)?.[1]).find(Boolean), float = find(/^(%\d+) = OpTypeFloat 32/), v4 = find(new RegExp(`^(%\\d+) = OpTypeVector ${float} 4`)), bool = find(/^(%\d+) = OpTypeBool/) ?? '%zBool', v2 = find(new RegExp(`^(%\\d+) = OpTypeVector ${float} 2`)) ?? '%zV2';
    const consts = new Map(), num = (n) => { if (!consts.has(n)) consts.set(n, `%zN${n}`); return consts.get(n); }, body = []; let block = [], ops = 0, tex = 0, total = 0, inFn = false; const at = src.findIndex((l) => /= OpFunction /.test(l)), id = () => `%zT${serial++}`;
    const finish = (empty) => { const [c, a, b, v] = [id(), id(), id(), id()], l = [`${c} = OpLoad ${v2} %zCount`, `${a} = OpCompositeExtract ${float} ${c} 0`, `${b} = OpCompositeExtract ${float} ${c} 1`]; let e = '%zOne'; if (!empty) { const [o, s, m, w1, w2, w3, w4, t1, t2] = Array.from({ length: 9 }, id); e = id(); l.push(`${o} = OpLoad ${v4} ${out}`, `${s} = OpCompositeExtract ${float} ${o} 3`, `${w1} = OpCompositeExtract ${float} ${o} 0`, `${w2} = OpCompositeExtract ${float} ${o} 1`, `${w3} = OpCompositeExtract ${float} ${o} 2`, `${t1} = OpFAdd ${float} ${w1} ${w2}`, `${t2} = OpFAdd ${float} ${t1} ${w3}`, `${w4} = OpFAdd ${float} ${t2} ${s}`, `${m} = OpFOrdLessThan ${bool} ${w4} %zEps`, `${e} = OpSelect ${float} ${m} %zOne %zNull`); } l.push(`${v} = OpCompositeConstruct ${v4} ${a} ${b} ${e} %zOne`, `OpStore ${out} ${v}`); return l; };
    const flush = (tail) => { if (ops || tex) { const [l, a, c] = [id(), id(), id()]; body.push(`${l} = OpLoad ${v2} %zCount`, `${c} = OpCompositeConstruct ${v2} ${num(ops)} ${num(tex)}`, `${a} = OpFAdd ${v2} ${l} ${c}`, `OpStore %zCount ${a}`); } total += ops; ops = tex = 0; body.push(...tail); };
    for (let i = at; i < src.length; i++) {
      const l = src[i]; if (/= OpFunction /.test(l)) inFn = true; if (WORK.test(l) && !NOT.test(l)) ops++; if (TEX.test(l)) { tex++; ops++; }
      if (/^Op(SelectionMerge|LoopMerge)/.test(l)) { block = [l]; continue; }
      if (inFn && END.test(l)) { const tail = [...block]; block = []; if (/^OpReturn$/.test(l.trim())) flush([...tail, ...finish(false), 'OpReturn']); else if (/^Op(Kill|TerminateInvocation)/.test(l)) flush([...tail, ...finish(true), 'OpReturn']); else flush([...tail, l]); continue; }
      body.push(l);
    }
    const head = src.slice(0, at), zero = '%zNull'; if (bool === '%zBool') head.push('%zBool = OpTypeBool'); if (v2 === '%zV2') head.push(`%zV2 = OpTypeVector ${float} 2`); num(0);
    head.push(`${zero} = OpConstant ${float} 0`, `%zOne = OpConstant ${float} 1`, `%zEps = OpConstant ${float} 0.004`, `%zPtr = OpTypePointer Private ${v2}`, `%zStart = OpConstantComposite ${v2} ${zero} ${zero}`, '%zCount = OpVariable %zPtr Private %zStart'); for (const [n, k] of consts) head.push(`${k} = OpConstant ${float} ${n}`);
    /* doppelte Festwerte stören niemanden; der Zähler steht nicht in der Schnittstelle, das verlangt erst SPIR-V 1.4 */
    writeFileSync(f('z.asm'), [...head, ...body].join('\n')); await run('spirv-as', ['--target-env', 'opengl4.5', '-o', f('z.spv'), f('z.asm')]); const { stdout: glsl } = await run('spirv-cross', ['--version', '300', '--es', f('z.spv')], { maxBuffer: 1e9 }); if (keep) return { dir, glsl, total }; return { glsl, total };
  } finally { if (!keep) rmSync(dir, { recursive: true, force: true }); }
}
if (process.argv[1]?.endsWith('schritte.mjs') && process.argv[2]) { const r = await counting(readFileSync(process.argv[2], 'utf8'), { keep: true }); console.log(r.dir, r.total, r.glsl.length); }
