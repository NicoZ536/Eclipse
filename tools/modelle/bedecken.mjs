/**
 * Entfernt verdeckte Stellen, die in einer Bewegung durch die Kleidung stoßen (deckung.ts). Nach entspannen.mjs aufrufen:
 *   node tools/modelle/bedecken.mjs name … [--messen] [--weich]     --messen: nur messen, nichts schreiben; --weich: vorher Gewichte beider Schichten angleichen (Überwürfe)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), only = args.includes('--messen'), soft = args.includes('--weich'), names = args.filter((a) => !a.startsWith('--'));
process.chdir(ROOT);
await withTools(async (load) => {
  const { loadFigures, posesOf } = await load('posen.ts'), { cover, soften } = await load('deckung.ts'), { decodeModel } = await load('/../../src/render/imported/format.ts');
  await loadFigures();
  for (const name of names) {
    const path = `${ROOT}src/render/imported/data/${name}.bin`; if (!existsSync(path)) { console.log(`${name}: keine Datei`); continue; }
    let file = new Uint8Array(readFileSync(path)); const was = file, d = decodeModel(file.slice().buffer), { poses, rig } = posesOf(name, d); if (soft) { const s = soften(file, rig, poses); file = s.file; console.log(`${name}: angeglichen, durchgestoßen ${s.before} → ${s.after}`); }
    const r = cover(file, rig, poses);
    if (!only && r.file !== was) writeFileSync(path, r.file);
    console.log(`${name}: durchgestoßen ${r.before} → ${r.after} in ${poses.length} Haltungen, Dreiecke −${r.gone.join('/')} von ${d.lists.map((l) => l.length / 3).join('/')}, ${was.length} → ${r.file.length} Bytes`);
  }
});
process.exit(0);
