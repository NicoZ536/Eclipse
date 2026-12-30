/**
 * Rechnet den Lidweg gezeichneter Gesichter (lidweg.ts) und legt ihn im Kopf der Spiel- und der Nahdatei ab. Nach jedem neuen Zeichnen der Augen oder `nachbessern.mjs --lider` wieder aufrufen; Innenseiten bleiben.
 *   node tools/modelle/lidweg.mjs [name …] [--messen]     ohne Namen: alle Figuren außer npc_veyra (wird gesondert gepflegt); --messen: nur rechnen, nichts schreiben
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), dry = args.includes('--messen'), names = args.filter((a) => !a.startsWith('--')); process.chdir(ROOT);
await withTools(async (load) => {
  const posen = await load('posen.ts'); await posen.loadFigures();
  const { decodeModel } = await load('/../../src/render/imported/format.ts'), { written } = await load('innenseiten.ts'), { spotsOf, bestWay, seatFold, needOf, forward } = await load('lidweg.ts');
  const files = [...new Set(['data', 'close'].flatMap((dir) => readdirSync(`src/render/imported/${dir}`)).filter((f) => f.endsWith('.bin') && !/^[aswuo]_/.test(f)).map((f) => f.slice(0, -4)))];
  for (const name of names.length ? names : files.filter((n) => n !== 'npc_veyra')) {
    const own = ['data', 'close'].map((dir) => `src/render/imported/${dir}/${name}.bin`).filter(existsSync).map((path) => ({ path, d: decodeModel(new Uint8Array(readFileSync(path)).slice().buffer) })).filter(({ d }) => d.bones?.includes('x_lid')); if (!own.length) continue;
    const rig = posen.rigOf(name); if (!rig?.has('x_lid')) { console.log(`${name}: kein Skelett mit Mimikknochen`); continue; }
    const all = () => own.flatMap(({ d }) => spotsOf(d, rig)), before = all(); if (!before.length) continue; const now = [rig.lidLean ?? 0, 0], need = needOf(before, now), rest = own.map(({ d }) => Float32Array.from(d.position));
    let best = null; for (const part of [1, 0.8, 0.6, 0.4, 0.2, 0]) {
      own.forEach(({ d }, i) => { d.position.set(rest[i]); seatFold(d, part); }); const way = bestWay(all(), need); if (!way) continue;
      const cost = forward(way) + 0.012 * (1 - part); /* eine offene Falte zählt so viel wie gut 3 mm Vorstehen */ if (!best || cost < best.cost) best = { way, part, cost };
    }
    if (!best) best = { way: now, part: null }; const { way, part } = best; own.forEach(({ d }, i) => { d.position.set(rest[i]); if (part !== null) seatFold(d, part); }); const [from, to] = [now, way].map(([lean, tuck]) => lean * 0.11 - tuck);
    if (!dry) for (const { path, d } of own) { d.lidWay = way; const file = written(d, { lists: d.lists, ...(d.lining ? { lining: d.lining } : {}) }); if (path.includes('/data/') && file.length > 150_000) throw new Error(`${name}: ${file.length} Bytes, mehr als 150 kB`); writeFileSync(path, file); }
    console.log(`${name}: ${way.join(' / ')}, geschlossen ${((from - to) * rig.body.head * 1000).toFixed(1)} mm weiter hinten, Falte zu ${part === null ? 0 : part * 100} % gesenkt`);
  }
});
process.exit(0);
