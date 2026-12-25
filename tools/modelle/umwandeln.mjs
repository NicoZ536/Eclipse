/**
 * Wandelt GLB-Dateien aus dem 3D-Generator in Modelldateien fürs Spiel um.
 *   node tools/modelle/umwandeln.mjs tools/modelle/angaben/<name>.json […]   → src/render/imported/data/<name>.bin
 *   --quelle <datei.glb>   statt `source` in den Angaben (nur bei einer Angabedatei)
 *   --ziel <ordner>        anderer Zielordner
 *   --farben               nur die Farben der Textur nennen, als Hilfe für `areas`
 * Danach die Kennung in src/render/imported/table.ts eintragen.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { brotliCompressSync } from 'node:zlib';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), option = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? '' : args.splice(i, 2)[1]; }, flag = (name) => { const i = args.indexOf(`--${name}`); if (i >= 0) args.splice(i, 1); return i >= 0; };
const source = option('quelle'), target = option('ziel') || join(ROOT, 'src/render/imported/data'), onlyColors = flag('farben');
if (!args.length || (source && args.length > 1)) { console.error('Aufruf: node tools/modelle/umwandeln.mjs <angaben.json> […] [--quelle datei.glb] [--ziel ordner] [--farben]'); process.exit(1); }
let bad = 0;
await withTools(async (load) => {
  const { convert } = await load('umwandler.ts');
  for (const path of args) {
    const name = basename(path, '.json');
    try {
      const settings = JSON.parse(readFileSync(path, 'utf8')), glb = source ? resolve(source) : settings.source && resolve(dirname(path), settings.source);
      if (!glb) throw new Error('keine GLB: `source` in den Angaben oder --quelle');
      const { file, report } = await convert(new Uint8Array(readFileSync(glb)), settings);
      console.log(`${name}: ${report.source} → ${report.triangles.join(' / ')} Dreiecke, ${report.points} Punkte, ${(file.length / 1000).toFixed(1)} kB (${(brotliCompressSync(file).length / 1000).toFixed(1)} kB übertragen), ${report.seconds.toFixed(1)} s`);
      console.log(`  Farben: ${report.colors.join(' ')}`);
      if (report.bones.length) console.log(`  Knochen: ${report.bones.join(' ')}`);
      if (settings.kind === 'figure' && file.length > 150_000) console.warn('  Mehr als 150 kB: `triangles` senken');
      if (!onlyColors) { mkdirSync(target, { recursive: true }); writeFileSync(join(target, `${name}.bin`), file); }
    } catch (e) { bad++; console.error(`${name}: ${e.message}`); if (process.env.DEBUG) console.error(e.stack); }
  }
});
process.exit(bad ? 1 : 0);
