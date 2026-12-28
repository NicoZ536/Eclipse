/** Schreibt die Umrisse aller Gegenstandsmodelle nach src/data/items/looks/outlines/, je Art eine Datei. Nach jeder Umwandlung eines Gegenstands aufrufen: node tools/modelle/umrisse.mjs */
import { mkdirSync, writeFileSync } from 'node:fs';
import { ROOT, withTools } from './start.mjs';

process.chdir(ROOT);
await withTools(async (load) => {
  const { allOutlines, packed } = await load('umriss.ts'), folder = `${ROOT}src/data/items/looks/outlines/`; mkdirSync(folder, { recursive: true });
  for (const [kind, all] of Object.entries(allOutlines())) {
    const lines = Object.entries(all).map(([name, list]) => `  ${JSON.stringify(name)}: ${JSON.stringify(packed(list))}`), text = lines.length ? `{\n${lines.join(',\n')}\n}\n` : '{}\n';
    writeFileSync(`${folder}${kind}.json`, text);
    console.log(`${kind}: ${lines.length} Umrisse, ${Math.round(text.length / 1000)} kB`);
  }
});
