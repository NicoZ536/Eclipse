/**
 * Entfernt verdeckte Stellen, die in einer Bewegung durch die Kleidung stoßen (deckung.ts). Nach entspannen.mjs aufrufen:
 *   node tools/modelle/bedecken.mjs name … [--messen] [--weich] [--faerben] [--futter]     --messen: nur messen, nichts schreiben; --weich: vorher Gewichte beider Schichten angleichen (Überwürfe);
 *   --faerben: dicht Verdecktes nimmt die Farbe der Deckschicht an (Überwurf über einem Kleid);
 *   --eigene: auch die eigenen Fähigkeiten der Gegner mit ihren echten Zeiten prüfen, nicht nur die allgemeinen Bewegungen;
 *   --duenn: nur kleine Knochenanteile weglassen, bis Platz für die Rückseiten ist (zerlegte Figuren, für die das Entfernen nicht gilt);
 *   --futter: nichts entfernen, nur offenen Schalen eine Innenseite geben, wo man sonst durch die Figur hindurchsieht
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), only = args.includes('--messen'), soft = args.includes('--weich'), dye = args.includes('--faerben'), lining = args.includes('--futter'), thin = args.includes('--duenn'), acts = args.includes('--eigene'), names = args.filter((a) => !a.startsWith('--'));
process.chdir(ROOT);
await withTools(async (load) => {
  const { loadFigures, posesOf } = await load('posen.ts'), { cover, soften, line, holes } = await load('deckung.ts'), { withWeights } = await load('spannung.ts'), { decodeModel } = await load('/../../src/render/imported/format.ts');
  /** So groß darf die Spieldatei vor rueckseiten.mjs sein (Bytes) */ const ROOM = 144_000;
  /** Knochenanteile unter `least` weglassen, der Rest teilt sie auf */
  const pruned = (file, least) => {
    const d = decodeModel(file.slice().buffer), rows = new Map(), names = d.bones.length;
    for (let v = 0; v < d.n; v++) { if (rows.has(d.place[v])) continue; const row = new Array(names).fill(0); let sum = 0; for (let k = 0; k < 4; k++) { const w = d.skinWeight[v * 4 + k]; if (w >= least) { row[d.skinIndex[v * 4 + k]] += w; sum += w; } } rows.set(d.place[v], row.map((w) => w / sum)); }
    return withWeights(file, d, (place) => rows.get(place));
  };
  await loadFigures(); if (acts) await load('/../../src/sim/content.ts');
  const reg = acts ? await load('/../../src/sim/registry.ts') : null, own = reg ? (id) => (reg.Enemies.find(id)?.abilities ?? []).map((k) => reg.Abilities.get(k)) : undefined;
  for (const name of names) for (const dir of ['data', 'close']) {
    const path = `${ROOT}src/render/imported/${dir}/${name}.bin`; if (!existsSync(path)) { if (dir === 'data') console.log(`${name}: keine Datei`); continue; }
    let file = new Uint8Array(readFileSync(path)); const was = file, d = decodeModel(file.slice().buffer), { poses, rig } = posesOf(name, d, undefined, own); if (soft) { const s = soften(file, rig, poses); file = s.file; console.log(`${name}: angeglichen, durchgestoßen ${s.before} → ${s.after}`); }
    if (lining) { const r = line(file, rig, poses), seen = (f) => { const h = holes(f, rig, poses); return `${h.mean.toFixed(1)}/${h.most.toFixed(0)}`; }; if (!only && r.file !== was) writeFileSync(path, r.file); console.log(`${name}: Löcher ${seen(was)} → ${seen(r.file)} ‰, Dreiecke ${r.added.map((a) => (a < 0 ? "" : "+") + a).join('/')}, ${was.length} → ${r.file.length} Bytes`); continue; }
    if (thin) { let least = 0.02; for (; dir === 'data' && file.length > ROOM && least < 0.13; least += 0.02) file = pruned(file, least); if (!only && file !== was) writeFileSync(path, file); console.log(`${dir}/${name}: ${was.length} → ${file.length} Bytes`); continue; }
    const r = cover(file, rig, poses, dye);
    // Wird die Spieldatei zu groß, fallen Knochenanteile weg, die niemand sieht: Die Rückseiten brauchen danach noch Platz
    for (let least = 0.04; dir === 'data' && r.file.length > ROOM && least < 0.13; least += 0.02) r.file = pruned(r.file, least);
    if (!only && r.file !== was) writeFileSync(path, r.file);
    console.log(`${name}: durchgestoßen ${r.before} → ${r.after} in ${poses.length} Haltungen, Dreiecke −${r.gone.join('/')} von ${d.lists.map((l) => l.length / 3).join('/')}, ${was.length} → ${r.file.length} Bytes`);
  }
});
process.exit(0);
