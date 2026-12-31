/**
 * Rechenbefehle je Bildpunkt der benutzten Shader, nach Aufrufen sortiert. Braucht einen Ordner aus `bildlast.mjs auf … --shader` und die Pakete glslang-tools und spirv-tools.
 * node e2e/bildlast/shader.mjs <ordner> [szene]
 * Gezählt wird das übersetzte und optimierte SPIR-V über alle Zweige: Ein Vergleich vorher/nachher desselben Shaders trägt, die Zahl selbst ist kein Maß für Metal.
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const [dir, scene = ''] = process.argv.slice(2), tmp = mkdtempSync(join(tmpdir(), 'shader-')), seen = new Map();
const HEAVY = /Sin|Cos|Tan|Atan|Pow|Exp|Log|Sqrt|Normalize|Length|Distance|FDiv/;
/** Rechnen, davon teure (Winkel, Potenzen, Wurzeln, Teilen), Texturzugriffe, Ableitungen, Sprünge */
function cost(src, stage) {
  const key = stage + src; if (seen.has(key)) return seen.get(key); const f = join(tmp, `x.${stage}`), s = join(tmp, 'x.spv'), o = join(tmp, 'o.spv'); writeFileSync(f, src.replace(/#version 300 es/, '#version 320 es').replace(/\baverage\b/g, 'average_').replace(/#extension GL_ANGLE_multi_draw[^\n]*/g, '').replace(/\bgl_DrawID\b/g, 'gl_InstanceID') /* glslang kennt den Namen schon */); let out = null;
  try { execFileSync('glslangValidator', ['-G', '--aml', '--amb', '-S', stage, '-o', s, f], { stdio: 'pipe' }); execFileSync('spirv-opt', ['-O', s, '-o', o]); const l = execFileSync('spirv-dis', ['--no-color', o], { maxBuffer: 1e9 }).toString().split('\n').filter((x) => !/Op(Decorate|MemberDecorate|Name|MemberName|Type|Constant|Variable|Source|Capability|Entry|Execution|Memory|ExtInst(Import)|Label|Function|Return|AccessChain|Load|Store|Undef|SelectionMerge|LoopMerge|Phi)/.test(x)), n = (r) => l.filter((x) => r.test(x)).length; out = { rechnen: n(/Op(F|I|S|U|Ext|Dot|Vector|Matrix|Select|Composite|Bit|Shift|Logical|Convert|DP|Fwidth)/), teuer: l.filter((x) => HEAVY.test(x)).length, texturen: n(/OpImage(Sample|Fetch|Gather)/), ableitungen: n(/OpFwidth|OpDPd/), spruenge: n(/OpBranchConditional|OpSwitch/) }; } catch (e) { out = { fehler: String(e.stdout ?? e.message).split('\n').find((x) => /ERROR/.test(x))?.slice(0, 160) ?? 'nicht übersetzbar' }; }
  seen.set(key, out); return out;
}
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json') && x.startsWith(scene.replaceAll(':', '-')))) { const r = JSON.parse(readFileSync(join(dir, f), 'utf8')); if (!r.programme[0]?.fs) { console.log(f, 'ohne Quelltexte, mit --shader aufnehmen'); continue; } console.log(f); console.table(r.programme.map((p) => ({ stoff: p.name.split(' ')[0], kennung: (p.fs.match(/#define (USE_\w+|ENG_DIR)/g) ?? []).map((x) => x.slice(8)).join(' ').slice(0, 40), aufrufe: p.aufrufe, dreiecke: p.dreiecke, discard: p.discard, ...cost(p.fs, 'frag'), eckpunkt: cost(p.vs, 'vert').rechnen }))); }
/** Arbeit je Bildpunkt des Bildes: gerechnete Fläche mal Befehle über alle Zweige */
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json') && x.startsWith(scene.replaceAll(':', '-')))) {
  const r = JSON.parse(readFileSync(join(dir, f), 'utf8')); if (!r.flaeche || !r.programme[0]?.fs) continue; const rows = r.flaeche.map((e) => { const p = r.programme.find((q) => q.nr === e.nr), c = p ? cost(p.fs, 'frag') : null; return { nr: e.nr, art: e.art, stoff: p?.name.split(' ')[0] ?? '?', aufrufe: e.aufrufe, flaeche: e.flaeche, rechnen: c?.rechnen, texturen: c?.texturen, arbeit: Math.round(e.flaeche * (c?.rechnen ?? 0)) }; }).sort((x, y) => y.arbeit - x.arbeit), sum = (k, only = () => true) => rows.filter(only).reduce((n, x) => n + x[k], 0);
  console.log(f, 'gerechnete Fläche', sum('flaeche').toFixed(2), 'davon deckend', sum('flaeche', (x) => x.art === 'deckend').toFixed(2), '· Arbeit je Bildpunkt', sum('arbeit')); console.table(rows.slice(0, 24));
}
rmSync(tmp, { recursive: true, force: true });
