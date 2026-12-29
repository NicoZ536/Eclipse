/**
 * Nennt je Figur ihre Tuch- und Haarketten und die Netzfläche daran (cm²). Ketten ohne Fläche bewegen nichts.
 *   node tools/modelle/ketten.mjs [kennung …] [--lose]     --lose: nur Figuren mit leeren Ketten
 */
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), empty = args.includes('--lose'), ids = args.filter((a) => !a.startsWith('--')); process.chdir(ROOT);
await withTools(async (load) => {
  const { figureFiles, loadFigures, wearers } = await load('posen.ts'), { hungOn } = await load('behangen.ts'); await loadFigures();
  for (const id of ids.length ? ids : figureFiles().flatMap((f) => wearers(f).filter((w) => !w.look).map((w) => w.id))) {
    let all; try { all = hungOn(id); } catch (e) { console.log(`${id}: ${e.message}`); continue; } if (!all.length) continue; const bare = all.filter((c) => c.area < 1e-4); if (empty && !bare.length) continue;
    console.log(`${id}: ${bare.length} von ${all.length} Ketten leer${bare.length === all.length ? ' – NICHTS BEWEGT SICH' : ''}`);
    console.log(`  ${all.map((c) => `${c.name} an ${c.parent} ${c.bones}${c.hair ? ' Haar' : ''} ${(c.area * 1e4).toFixed(0)}/${(c.tip * 1e4).toFixed(0)}`).join(' · ')}`);
  }
});
process.exit(0);
