/**
 * Entfernt verdeckte Stellen, die in einer Bewegung durch die Kleidung stoßen (deckung.ts). Nach entspannen.mjs aufrufen:
 *   node tools/modelle/bedecken.mjs name … [--messen] [--weich] [--faerben] [--futter]     --messen: nur messen, nichts schreiben; --weich: vorher Gewichte beider Schichten angleichen (Überwürfe);
 *   --faerben: dicht Verdecktes nimmt die Farbe der Deckschicht an (Überwurf über einem Kleid);
 *   --eigene: auch die eigenen Fähigkeiten der Gegner mit ihren echten Zeiten prüfen, nicht nur die allgemeinen Bewegungen;
 *   --futter: nichts entfernen, nur offenen Schalen eine Innenseite geben, wo man sonst durch die Figur hindurchsieht
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), only = args.includes('--messen'), soft = args.includes('--weich'), dye = args.includes('--faerben'), lining = args.includes('--futter'), acts = args.includes('--eigene'), names = args.filter((a) => !a.startsWith('--'));
process.chdir(ROOT);
await withTools(async (load) => {
  const { loadFigures, posesOf } = await load('posen.ts'), { cover, soften, line, holes } = await load('deckung.ts'), { decodeModel } = await load('/../../src/render/imported/format.ts');
  await loadFigures(); if (acts) await load('/../../src/sim/content.ts');
  const reg = acts ? await load('/../../src/sim/registry.ts') : null, own = reg ? (id) => (reg.Enemies.find(id)?.abilities ?? []).map((k) => reg.Abilities.get(k)) : undefined;
  for (const name of names) for (const dir of ['data', 'close']) {
    const path = `${ROOT}src/render/imported/${dir}/${name}.bin`; if (!existsSync(path)) { if (dir === 'data') console.log(`${name}: keine Datei`); continue; }
    let file = new Uint8Array(readFileSync(path)); const was = file, d = decodeModel(file.slice().buffer), { poses, rig } = posesOf(name, d, undefined, own); if (soft) { const s = soften(file, rig, poses); file = s.file; console.log(`${name}: angeglichen, durchgestoßen ${s.before} → ${s.after}`); }
    if (lining) { const r = line(file, rig, poses), seen = (f) => { const h = holes(f, rig, poses); return `${h.mean.toFixed(1)}/${h.most.toFixed(0)}`; }; if (!only && r.file !== was) writeFileSync(path, r.file); console.log(`${name}: Löcher ${seen(was)} → ${seen(r.file)} ‰, Dreiecke ${r.added.map((a) => (a < 0 ? "" : "+") + a).join('/')}, ${was.length} → ${r.file.length} Bytes`); continue; }
    const r = cover(file, rig, poses, dye);
    if (!only && r.file !== was) writeFileSync(path, r.file);
    console.log(`${name}: durchgestoßen ${r.before} → ${r.after} in ${poses.length} Haltungen, Dreiecke −${r.gone.join('/')} von ${d.lists.map((l) => l.length / 3).join('/')}, ${was.length} → ${r.file.length} Bytes`);
  }
});
process.exit(0);
