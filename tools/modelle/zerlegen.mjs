/**
 * Zerlegt Figuren in starre Einzelteile (zerlegen.ts), wenn ihre Angaben `modular` nennen. Letzter Schritt nach umwandeln, haende, entspannen und nachbessern; das Rohmodell wird nicht gebraucht:
 *   node tools/modelle/zerlegen.mjs <name …> [--quelle <ordner>] [--ziel <ordner>] [--angabe '<json>']
 * `--quelle`, `--ziel`: Ordner mit `data` und `close` statt src/render/imported, zum Vergleichen; `--angabe`: `modular` von hier statt aus der Angabedatei.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), option = (name, other) => { const i = args.indexOf(`--${name}`); return i < 0 ? other : args.splice(i, 2)[1]; };
const home = `${ROOT}src/render/imported`, source = resolve(option('quelle', home)), target = resolve(option('ziel', source)), wish = option('angabe', '');
if (!args.length) { console.error('Aufruf: node tools/modelle/zerlegen.mjs <name …>'); process.exit(1); }
/** So viel Haut (m²) darf ein Schnitt der Kehle zuliebe auf die andere Seite legen */ const ASTRAY = 0.006;
let bad = 0;
await withTools(async (load) => {
  const { checkSettings } = await load('angaben.ts'), { loadFigures, skeletonOf, posesOf } = await load('posen.ts'), { takeApart } = await load('zerlegen.ts'), { jointsOf } = await load('gelenke.ts'), { decodeModel } = await load('/../../src/render/imported/format.ts');
  await loadFigures();
  for (const name of args) {
    const settings = JSON.parse(readFileSync(`${ROOT}tools/modelle/angaben/${name}.json`, 'utf8')); if (wish) settings.modular = JSON.parse(wish); checkSettings(settings, name);
    if (!settings.modular) { console.log(`${name}: keine Angabe \`modular\``); continue; }
    const parentOf = skeletonOf(name); if (!parentOf) { console.log(`${name}: niemand trägt diese Datei`); continue; }
    for (const dir of ['data', 'close']) {
      const path = `${source}/${dir}/${name}.bin`; if (!existsSync(path)) continue; const d = decodeModel(new Uint8Array(readFileSync(path)).slice().buffer);
      if (d.cuts) { console.log(`${dir}/${name}: schon zerlegt`); continue; }
      const { file, joints, before, after } = takeApart(d, jointsOf(settings.modular), parentOf, posesOf(name, d).poses), more = after.map((n, i) => `${before[i]} → ${n} (+${((n / before[i] - 1) * 100).toFixed(1)} %)`);
      console.log(`${dir}/${name}: ${more.join(', ')} Dreiecke, ${(file.length / 1000).toFixed(1)} kB`);
      for (const j of joints) console.log(`  ${j.joint.padEnd(10)} Ränder ${j.loops.join('/')}, Schnittlinie ${j.rim.map((x) => `${(x * 100).toFixed(0)} cm`).join('/')}, Kappen ${j.caps.join('/')} Dreiecke${Math.max(0, ...j.astray) > ASTRAY ? `  ACHTUNG: Schnitt neben dem Gelenk, ${j.astray.map((x) => `${(x * 1e4).toFixed(0)} cm²`).join('/')} auf der falschen Seite` : ''}`);
      if (dir === 'data' && file.length > 150_000) { bad++; console.error(`  ${file.length} Bytes, mehr als 150 kB`); continue; }
      mkdirSync(`${target}/${dir}`, { recursive: true }); writeFileSync(`${target}/${dir}/${name}.bin`, file);
    }
  }
});
process.exit(bad ? 1 : 0);
