/**
 * Wandelt GLB-Dateien aus dem 3D-Generator in Modelldateien fürs Spiel um.
 *   node tools/modelle/umwandeln.mjs tools/modelle/angaben/<name>.json […]   → src/render/imported/data/<name>.bin
 *   --quelle <datei.glb>   statt `source` in den Angaben (nur bei einer Angabedatei)
 *   --ziel <ordner>        anderer Zielordner
 *   --nah                  Nahfassung für Gespräche und Kamerafahrten → src/render/imported/close/<name>.bin (gleiche Angaben, viel mehr Dreiecke)
 *   --farben               nur die Farben der Textur nennen, als Hilfe für `areas`
 *   --skelett              jeden Knochen der GLB mit Lage und Spielknochen nennen, als Hilfe für `skeleton`
 * Danach die Kennung in src/render/imported/table.ts eintragen.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { brotliCompressSync } from 'node:zlib';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), option = (name) => { const i = args.indexOf(`--${name}`); return i < 0 ? '' : args.splice(i, 2)[1]; }, flag = (name) => { const i = args.indexOf(`--${name}`); if (i >= 0) args.splice(i, 1); return i >= 0; };
const close = flag('nah'), source = option('quelle'), target = option('ziel') || join(ROOT, 'src/render/imported', close ? 'close' : 'data'), onlyColors = flag('farben'), listBones = flag('skelett');
/** Dreiecke der Nahfassung; ihre beiden gröberen Listen braucht niemand */ const CLOSE = [26000, 1200, 600];
if (!args.length || (source && args.length > 1)) { console.error('Aufruf: node tools/modelle/umwandeln.mjs <angaben.json> […] [--quelle datei.glb] [--ziel ordner] [--farben] [--skelett]'); process.exit(1); }
// Gemessen wird immer am Baukasten-Modell, auch wenn die Kennung schon in `table.ts` steht
const previous = new Proxy({}, { get: () => '' }); globalThis.__imported = { figures: previous, items: previous, props: previous };
let bad = 0;
await withTools(async (load) => {
  const { convert } = await load('umwandler.ts');
  for (const path of args) {
    const name = basename(path, '.json');
    try {
      const settings = JSON.parse(readFileSync(path, 'utf8')), glb = source ? resolve(source) : settings.source && resolve(dirname(path), settings.source);
      if (close) settings.triangles = CLOSE;
      if (!glb) throw new Error('keine GLB: `source` in den Angaben oder --quelle');
      const { file, report } = await convert(new Uint8Array(readFileSync(glb)), settings);
      console.log(`${name}: ${report.source} → ${report.triangles.join(' / ')} Dreiecke, ${report.points} Punkte, ${(file.length / 1000).toFixed(1)} kB (${(brotliCompressSync(file).length / 1000).toFixed(1)} kB übertragen), ${report.seconds.toFixed(1)} s`);
      console.log(onlyColors ? `  Farben der Textur: ${report.texture.join(' ')}` : `  Farben: ${report.colors.join(' ')}`);
      if (report.bones.length) console.log(`  Knochen: ${report.bones.join(' ')}`);
      const { skeleton } = report;
      if (skeleton) {
        console.log(`  Skelett der GLB: ${skeleton.bones} Knochen, ${Math.round((1 - skeleton.own) * 100)} % der Punkte daraus; Größe gegen bisher: ${Object.entries(skeleton.ratios).map(([part, r]) => `${part} ${r.toFixed(2).replace('.', ',')}`).join(', ')}`);
        for (const gap of skeleton.gaps) console.warn(`  FEHLT: ${gap}`);
        for (const note of skeleton.notes) console.log(`  Hinweis: ${note}`);
        if (listBones) for (const b of skeleton.table) console.log(`  ${b.name.padEnd(28)} ${b.at.map((v) => v.toFixed(2).padStart(6)).join(' ')}   ${b.to}`);
      } else if (settings.kind === 'figure') console.log('  Kein Skelett übernommen, alle Punkte bindet der Umwandler selbst');
      for (const box of report.strays) console.log(`  Schwebt frei: "drop": [${JSON.stringify(box.map((corner) => corner.map((v) => Number(v.toFixed(2)))))}]`);
      if (settings.kind === 'figure' && !close && file.length > 150_000) console.warn('  Mehr als 150 kB: `triangles` senken');
      if (!onlyColors) { mkdirSync(target, { recursive: true }); writeFileSync(join(target, `${name}.bin`), file); }
    } catch (e) { bad++; console.error(`${name}: ${e.message}`); if (process.env.DEBUG) console.error(e.stack); }
  }
});
process.exit(bad ? 1 : 0);
