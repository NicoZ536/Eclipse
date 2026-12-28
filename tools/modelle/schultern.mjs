/**
 * Sucht Figuren, denen das Zerlegen an der Schulter hilft (zerlegen.mjs): Wie weit zieht sich die Haut zwischen Arm und Rumpf in den Bewegungen lang, wie viel davon ist Platte, was kostete der Schnitt? Die Zahlen sagen, wo es sich lohnt nachzusehen, nicht, ob es besser wird: Roben und nackte Haut dehnen sich auch, werden zerlegt aber schlechter.
 *   node tools/modelle/schultern.mjs [name …] [--teil 1/3]     ohne Namen: alle Zweibeiner; schreibt nichts, eine Zeile je Figur (durch Tab getrennt)
 */
import { existsSync, readFileSync } from 'node:fs';
import { ROOT, withTools } from './start.mjs';

const args = process.argv.slice(2), part = args.includes('--teil') ? args[args.indexOf('--teil') + 1].split('/').map(Number) : [1, 1], names = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--teil');
const CLIPS = ['idle', 'run', 'attack1', 'attack2', 'heavy', 'castUp', 'dodge', 'hit', 'death'];
process.chdir(ROOT);
await withTools(async (load) => {
  const { loadFigures, posesOf, figureFiles, skeletonOf } = await load('posen.ts'), { measure } = await load('spannung.ts'), { takeApart } = await load('zerlegung.ts'), { jointsOf } = await load('gelenke.ts'), { decodeModel } = await load('/../../src/render/imported/format.ts');
  await loadFigures();
  for (const name of (names.length ? names : figureFiles()).filter((_, i) => i % part[1] === part[0] - 1)) {
    const path = `src/render/imported/data/${name}.bin`; if (!existsSync(path)) continue; const file = new Uint8Array(readFileSync(path)), d = decodeModel(file.slice().buffer), parentOf = skeletonOf(name);
    if (!parentOf || !d.bones.includes('armL') || !d.bones.includes('armR')) { console.log(`${name}\t–\tkeine Arme am Zweibeiner`); continue; }
    if (d.cuts) { console.log(`${name}\t–\tschon zerlegt`); continue; }
    const arm = d.bones.map((b) => { for (let q = b; q; q = parentOf(q)) if (q === 'armL' || q === 'armR') return true; return false; }), share = (w) => { let s = 0; arm.forEach((yes, k) => { if (yes) s += w[k]; }); return s; };
    const { poses, rig } = posesOf(name, d, CLIPS), s = measure(file, rig, poses, (a, b) => Math.abs(share(a) - share(b)) > 0.04);
    // Anteil von Metall und punktiertem Stein an der Haut, die sich dort mischt
    let plate = 0, all = 0; for (let v = 0; v < d.n; v++) { let x = 0; for (let k = 0; k < 4; k++) if (arm[d.skinIndex[v * 4 + k]]) x += d.skinWeight[v * 4 + k]; if (x < 0.1 || x > 0.9) continue; const l = d.looks[d.look[v]]; all++; if ((l.metal ?? 0) >= 0.2 || l.stipple) plate++; }
    const { joints, after, before } = takeApart(d, jointsOf(true), parentOf, poses);
    console.log([name, `${(s.most * 100).toFixed(0)} cm`, `${s.sum.toFixed(2)} m`, `${Math.round((plate / (all || 1)) * 100)} %`, `+${after[0] - before[0]}`, `${joints.map((j) => `${(j.rim[0] * 100).toFixed(0)} cm`).join('/')}`].join('\t'));
  }
});
process.exit(0);
