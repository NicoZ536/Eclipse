/** Schreibt die Umrisse aller Gegenstandsmodelle nach src/data/items/looks/outlines.json. Nach jeder Umwandlung eines Gegenstands aufrufen: node tools/modelle/umrisse.mjs */
import { writeFileSync } from 'node:fs';
import { ROOT, withTools } from './start.mjs';

process.chdir(ROOT);
await withTools(async (load) => {
  const { allOutlines } = await load('umriss.ts'), all = allOutlines();
  const lines = Object.entries(all).map(([name, list]) => `  ${JSON.stringify(name)}: ${JSON.stringify(list)}`);
  writeFileSync(`${ROOT}src/data/items/looks/outlines.json`, `{\n${lines.join(',\n')}\n}\n`);
  console.log(`${lines.length} Umrisse geschrieben`);
});
