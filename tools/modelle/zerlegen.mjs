/**
 * Zerlegt Figuren in starre Einzelteile (zerlegung.ts), wenn ihre Angaben `modular` nennen. Schritt nach umwandeln, haende, entspannen und nachbessern, danach folgt nur noch rueckseiten.mjs; das Rohmodell wird nicht gebraucht:
 *   node tools/modelle/zerlegen.mjs <name …> [--quelle <ordner>] [--ziel <ordner>] [--angabe '<json>']
 * `--quelle`, `--ziel`: Ordner mit `data` und `close` statt src/render/imported, zum Vergleichen; `--angabe`: `modular` von hier statt aus der Angabedatei.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), option = (name, other) => { const i = args.indexOf(`--${name}`); return i < 0 ? other : args.splice(i, 2)[1]; };
const home = `${ROOT}src/render/imported`, source = resolve(option('quelle', home)), target = resolve(option('ziel', source)), wish = option('angabe', '');
if (!args.length) { console.error('Aufruf: node tools/modelle/zerlegen.mjs <name …>'); process.exit(1); }
/** So viel Haut (m²) darf ein Schnitt einer Kehle zuliebe auf die andere Seite legen. An der Schulter sagt das Maß nichts: Dort wandern gute Schnitte weit und schlechte (Roben) kaum. */ const astrayAt = (joint) => (joint.startsWith('shoulder') ? Infinity : 0.003);
/** Weiter unten am Glied (Anteil) sitzt kein Schnitt mehr am Gelenk: Der Oberarm bliebe am Rumpf und risse vom Unterarm ab. Abhilfe: `pull` anheben */ const FAR_DOWN = 0.65;
let bad = 0;
await withTools(async (load) => {
  const { checkSettings } = await load('angaben.ts'), { loadFigures, skeletonOf, posesOf } = await load('posen.ts'), { takeApart, slimmed } = await load('zerlegung.ts'), { jointsOf } = await load('gelenke.ts'), { decodeModel } = await load('/../../src/render/imported/format.ts');
  await loadFigures();
  for (const name of args) {
    const settings = JSON.parse(readFileSync(`${ROOT}tools/modelle/angaben/${name}.json`, 'utf8')); if (wish) settings.modular = JSON.parse(wish); checkSettings(settings, name);
    if (!settings.modular) { console.log(`${name}: keine Angabe \`modular\``); continue; }
    const parentOf = skeletonOf(name); if (!parentOf) { console.log(`${name}: niemand trägt diese Datei`); continue; }
    for (const dir of ['data', 'close']) {
      const path = `${source}/${dir}/${name}.bin`; if (!existsSync(path)) continue; const d = decodeModel(new Uint8Array(readFileSync(path)).slice().buffer);
      if (d.cuts) { console.log(`${dir}/${name}: schon zerlegt`); continue; }
      const cut = (m) => takeApart(m, jointsOf(settings.modular), parentOf, poses), { poses } = posesOf(name, d), most = dir === 'data' ? settings.modular.most ?? Infinity : Infinity, before = d.lists.map((l) => l.length / 3);
      let taken = cut(d); for (let goal = before[0], i = 0; taken.after[0] > most && i < 4; i++) { goal -= taken.after[0] - most; taken = cut(await slimmed(d, goal)); }
      const { file, joints, after } = taken, more = after.map((n, i) => `${before[i]} → ${n} (${n < before[i] ? '' : '+'}${((n / before[i] - 1) * 100).toFixed(1)} %)`);
      console.log(`${dir}/${name}: ${more.join(', ')} Dreiecke, ${(file.length / 1000).toFixed(1)} kB`);
      for (const j of joints) console.log(`  ${j.joint.padEnd(10)} Ränder ${j.loops.join('/')}, Schnittlinie ${j.rim.map((x) => `${(x * 100).toFixed(0)} cm`).join('/')}, Kappen ${j.caps.join('/')} Dreiecke, Lage ${j.along.map((x) => x.toFixed(2)).join('/')}${Math.max(0, ...j.astray) > astrayAt(j.joint) ? `  ACHTUNG: Schnitt neben dem Gelenk, ${j.astray.map((x) => `${(x * 1e4).toFixed(0)} cm²`).join('/')} auf der falschen Seite` : ''}${Math.max(...j.along) > FAR_DOWN ? '  ACHTUNG: Schnitt zu weit unten am Glied' : ''}`);
      if (dir === 'data' && file.length > 150_000) { bad++; console.error(`  ${file.length} Bytes, mehr als 150 kB`); continue; }
      mkdirSync(`${target}/${dir}`, { recursive: true }); writeFileSync(`${target}/${dir}/${name}.bin`, file);
    }
  }
});
process.exit(bad ? 1 : 0);
