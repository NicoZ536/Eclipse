/**
 * Entspannt die Hautgewichte der Figuren (spannung.ts), damit sich in keiner Bewegung etwas langzieht. Nach jeder Umwandlung einer Figur aufrufen:
 *   node tools/modelle/entspannen.mjs [name …] [--messen] [--teil 1/3]     ohne Namen: alle; --messen: nur messen, nichts schreiben; --aus <ordner>: Dateien von dort (mit data und close)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), only = args.includes('--messen'), part = args.includes('--teil') ? args[args.indexOf('--teil') + 1].split('/').map(Number) : [1, 1];
const from = args.includes('--aus') ? resolve(args[args.indexOf('--aus') + 1]) : `${ROOT}src/render/imported`, names = args.filter((a, i) => !a.startsWith('--') && !['--teil', '--aus'].includes(args[i - 1]));
process.chdir(ROOT);
await withTools(async (load) => {
  const { loadFigures, posesOf, figureFiles } = await load('posen.ts'), { relax, measure } = await load('spannung.ts'), { decodeModel } = await load('/../../src/render/imported/format.ts');
  await loadFigures();
  const list = (names.length ? names : figureFiles()).filter((_, i) => i % part[1] === part[0] - 1);
  for (const name of list) for (const dir of ['data', 'close']) {
    const path = `${from}/${dir}/${name}.bin`; if (!existsSync(path)) continue;
    const file = new Uint8Array(readFileSync(path)), start = performance.now(), d = decodeModel(file.slice().buffer), { poses, rig } = posesOf(name, d);
    if (!poses.length) { console.log(`${name}: keine Haltungen (niemand trägt diese Datei)`); continue; }
    if (d.cuts) { const s = measure(file, rig, poses); console.log(`${dir}/${name}: zerlegt, ${s.bad} Kanten, längste +${(s.most * 100).toFixed(0)} cm, Summe ${s.sum.toFixed(1)} m; bleibt, wie es ist`); continue; }
    const r = relax(file, rig, poses), show = (s) => `${s.bad} Kanten, längste +${(s.most * 100).toFixed(0)} cm, Summe ${s.sum.toFixed(1)} m`;
    if (!only && r.file !== file) writeFileSync(path, r.file);
    console.log(`${dir}/${name}: ${show(r.before)} → ${show(r.after)}, ${(r.changed * 100).toFixed(0)} % geändert, ${poses.length} Haltungen, ${((performance.now() - start) / 1000).toFixed(0)} s, ${file.length} → ${r.file.length} Bytes`);
  }
});
process.exit(0);
