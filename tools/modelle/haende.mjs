/**
 * Schließt die flachen Hände der Figuren (haende.ts): um einen Griff zur Faust, sonst locker gekrümmt. Nach jeder Umwandlung einer Figur aufrufen, vor dem Entspannen:
 *   node tools/modelle/haende.mjs [name …] [--messen]     ohne Namen: alle; schon geschlossene bleiben, wie sie sind
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), only = args.includes('--messen'), names = args.filter((a) => !a.startsWith('--'));
process.chdir(ROOT);
await withTools(async (load) => {
  const { loadFigures, figureFiles, gripsOf } = await load('posen.ts'), { measureHand, withHands } = await load('haende.ts'), { decodeModel } = await load('/../../src/render/imported/format.ts');
  await loadFigures();
  for (const name of names.length ? names : figureFiles()) {
    const files = ['close', 'data'].map((dir) => `${ROOT}src/render/imported/${dir}/${name}.bin`).filter((p) => existsSync(p)).map((path) => { const file = new Uint8Array(readFileSync(path)); return { path, file, d: decodeModel(file.slice().buffer) }; });
    if (!files.length || !files[0].d.bones?.includes('handL')) continue;
    if (files.every((f) => f.d.hands)) { console.log(`${name}: schon geschlossen`); continue; }
    if (files.some((f) => f.d.hands)) { console.log(`${name}: erst Spiel- und Nahdatei umwandeln, dann schließen (nur eine von beiden ist neu)`); continue; }
    const grips = gripsOf(name); if (!grips) { console.log(`${name}: niemand trägt diese Datei`); continue; }
    const hands = [], done = {}, notes = [];
    for (const side of ['L', 'R']) {
      const wish = grips.grip[side], h = wish === 'flat' ? 'soll flach bleiben' : measureHand(files[0].d, side, wish, grips.at('hand' + side), grips.at('fore' + side));
      if (typeof h === 'string') { done[side] = 'flat'; notes.push(`${side} flach (${h})`); } else { done[side] = wish; hands.push(h); notes.push(`${side} ${wish === 'fist' ? 'Faust' : 'locker'}, ${(h.length * 100).toFixed(0)} cm`); }
    }
    console.log(`${name}: ${notes.join('; ')}`);
    if (!only) for (const f of files) writeFileSync(f.path, withHands(f.file, f.d, hands, done));
  }
});
process.exit(0);
