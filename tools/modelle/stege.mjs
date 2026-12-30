/**
 * Trennt Stege zwischen Hand und Leib in den groben Netzstufen fertiger Figuren (steg.ts). Innenseiten bleiben, passen in Spieldateien aber nicht mehr zu den umgesetzten Dreiecken: danach `rueckseiten` für diese Figuren, das denselben Schritt auch selbst aufruft.
 *   node tools/modelle/stege.mjs [name …] [--messen]     ohne Namen: alle Figuren außer `KEEP`; --messen: nur zählen, nichts schreiben
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), dry = args.includes('--messen'), names = args.filter((a) => !a.startsWith('--')); process.chdir(ROOT);
await withTools(async (load) => {
  const { KEEP, unbridged } = await load('steg.ts');
  for (const dir of ['data', 'close']) for (const entry of readdirSync(`src/render/imported/${dir}`).filter((f) => f.endsWith('.bin'))) {
    const name = entry.slice(0, -4); if (names.length ? !names.includes(name) : KEEP.has(name) || /^[aswuo]_/.test(name)) continue;
    const path = `src/render/imported/${dir}/${entry}`, was = new Uint8Array(readFileSync(path)), { file, cut, lost } = unbridged(was, dir === 'close'); if (!cut) continue;
    if (!dry) writeFileSync(path, file); console.log(`${dir}/${name}: ${cut} Stege${lost ? `, ${lost} Dreiecke weg` : ''}, ${was.length} → ${file.length} Bytes`);
  }
});
process.exit(0);
