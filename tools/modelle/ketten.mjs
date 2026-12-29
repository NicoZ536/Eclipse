/**
 * Zählt je Figur, wie viel Netzfläche (cm²) an ihren Stoff- und Haarketten hängt: fertiges Netz im Spiel, also Modelldatei samt dem, was der Bauplan dazu zeichnet.
 *   node tools/modelle/ketten.mjs [datei …] [--alle]     ohne Namen: alle Figuren mit einer Kette, die nichts bewegt; --alle: auch die übrigen
 */
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), all = args.includes('--alle'), names = args.filter((a) => !a.startsWith('--')); process.chdir(ROOT);
await withTools(async (load) => {
  const { loadFigures, figureFiles, wearers, modelOf } = await load('posen.ts'); await loadFigures(); const { hung } = await load('kettenflaeche.ts'); let none = 0, some = 0;
  for (const name of names.length ? names : figureFiles()) for (const who of wearers(name).slice(0, names.length ? 9 : 1)) {
    const m = modelOf(who.id, who.look); if (!m.rig.chains.length) continue; some++; const rows = hung(m.geometry, m.rig), dead = rows.every((r) => r.area < 1);
    if (dead) none++; if (!all && !names.length && !rows.some((r) => r.area < 1)) continue;
    console.log(`${dead ? 'LEER ' : rows.some((r) => r.area < 1) ? 'teils' : 'gut  '} ${name}${who.id === name ? '' : ` (${who.id})`}: ${rows.map((r) => `${r.name}·${r.joints}${r.hair ? 'h' : ''}=${Math.round(r.area)}`).join(' ')}`);
  }
  console.log(`${none} von ${some} Figuren mit Ketten: keine einzige bewegt etwas`);
});
process.exit(0);
