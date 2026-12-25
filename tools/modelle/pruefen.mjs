/**
 * Erzeugt die Prüfmodelle (GLB) und schickt sie durch den Umwandler: node tools/modelle/pruefen.mjs [ordner] [name …]
 * GLB und Ergebnis liegen danach im Ordner (Standard: test-results/modelle, nicht eingecheckt); ansehen mit tools/modelle/vergleich.mjs.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT, withTools } from './start.mjs';

const [folder = join(ROOT, 'test-results/modelle'), ...only] = process.argv.slice(2), out = resolve(folder); mkdirSync(out, { recursive: true });
await withTools(async (load) => {
  const { exportProbe } = await load('pruefmodelle.ts'), { PROBES } = await load('proben.ts'), { convert } = await load('umwandler.ts');
  for (const [name, probe] of Object.entries(PROBES)) {
    if (only.length && !only.includes(name)) continue;
    const glb = await exportProbe(probe); writeFileSync(join(out, `${name}.glb`), glb);
    const { file, report } = await convert(glb, probe.settings); writeFileSync(join(out, `${name}.bin`), file);
    console.log(`${name}: GLB ${(glb.length / 1e6).toFixed(1)} MB, ${report.source} → ${report.triangles.join(' / ')} Dreiecke, ${report.points} Punkte, ${(file.length / 1000).toFixed(1)} kB, ${report.seconds.toFixed(1)} s\n  ${report.colors.join(' ')}`);
    if (report.skeleton) { const { bones, own, ratios, gaps, notes, table } = report.skeleton; console.log(`  Skelett: ${bones} Knochen, selbst gebunden ${Math.round(own * 100)} %, ${JSON.stringify(ratios)}`); for (const g of [...gaps, ...notes]) console.log(`  - ${g}`); if (process.env.DEBUG) for (const b of table) console.log(`    ${b.name.padEnd(28)} ${b.at.map((v) => v.toFixed(2)).join(' ')}  ${b.to}`); }
  }
});
process.exit(0);
