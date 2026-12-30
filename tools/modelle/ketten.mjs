/**
 * Zählt je Figur, wie viel Netzfläche (cm²) an ihren Stoff- und Haarketten hängt: fertiges Netz im Spiel, also Modelldatei samt dem, was der Bauplan dazu zeichnet.
 *   node tools/modelle/ketten.mjs [datei …] [--alle]     ohne Namen: alle Figuren mit einer Kette, die nichts bewegt; --alle: auch die übrigen
 *   node tools/modelle/ketten.mjs --stoss <datei …>     misst je Figur in Lauf, Hieb und Sturz, wie viel vom Bein durch den gebundenen Stoff stößt und wie weit sich Kanten dehnen (stoss.ts)
 */
import { clothOf } from './haengen.mjs';
import { FIXES } from './nachbesserungen.mjs';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), all = args.includes('--alle'), names = args.filter((a) => !a.startsWith('--')); process.chdir(ROOT);
await withTools(async (load) => {
  const { loadFigures, figureFiles, wearers, modelOf } = await load('posen.ts'); await loadFigures(); if (args.includes('--stoss')) {
    const { pokes } = await load('stoss.ts'), { importedFile } = await load('/../../src/render/imported/index.ts'), { rigOf } = await load('posen.ts');
    for (const name of names) {
      const d = importedFile(name)?.data, hangs = (FIXES[name] ?? []).filter((f) => f.drape); if (!d || !hangs.length) { console.log(`${name}: kein Eintrag \`drape\` oder keine Spieldatei`); continue; }
      const top = rigOf(name).at('legL')[1], cloth = new Set(hangs.flatMap((f) => [...clothOf(d, { ...f, on: undefined })])); for (let v = 0; v < d.n; v++) if (d.position[v * 3 + 1] > top) cloth.delete(d.place[v]);
      const p = pokes(name, d, cloth, top); console.log(`${name}: durch den Stoff im Mittel ${p.mean.toFixed(1)} %, höchstens ${p.worst.toFixed(0)} % der Beinpunkte; längste Dehnung ${(p.stretch * 100).toFixed(0)} cm`);
    }
    return;
  }
  const { hung } = await load('kettenflaeche.ts'); let none = 0, some = 0;
  for (const name of names.length ? names : figureFiles()) for (const who of wearers(name).slice(0, names.length ? 9 : 1)) {
    const m = modelOf(who.id, who.look); if (!m.rig.chains.length) continue; some++; const rows = hung(m.geometry, m.rig), dead = rows.every((r) => r.area < 1);
    if (dead) none++; if (!all && !names.length && !rows.some((r) => r.area < 1)) continue;
    console.log(`${dead ? 'LEER ' : rows.some((r) => r.area < 1) ? 'teils' : 'gut  '} ${name}${who.id === name ? '' : ` (${who.id})`}: ${rows.map((r) => `${r.name}·${r.joints}${r.hair ? 'h' : ''}=${Math.round(r.area)}`).join(' ')}`);
  }
  console.log(`${none} von ${some} Figuren mit Ketten: keine einzige bewegt etwas`);
});
process.exit(0);
