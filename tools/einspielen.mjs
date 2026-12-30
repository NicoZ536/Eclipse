// Spielt ein Projekt des Editors ins Spiel ein:
//   npm run editor:einspielen <datei.eclipse.json>            prüfen und schreiben
//   npm run editor:einspielen -- <datei> --trocken            nur zeigen, was sich änderte
//   npm run editor:einspielen -- --leeren [--trocken]         eingespielten Inhalt zurücknehmen
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2), dry = args.includes('--trocken'), empty = args.includes('--leeren'), file = args.find((a) => !a.startsWith('--')), odd = args.find((a) => a.startsWith('--') && !['--trocken', '--leeren'].includes(a));
/** Anderer Zielordner, nur für Tests */
const target = process.env.EINSPIELEN_ZIEL ? resolve(process.env.EINSPIELEN_ZIEL) : root;
if (odd || empty === !!file) { console.error(odd ? `Unbekannte Angabe ${odd}` : 'Aufruf: npm run editor:einspielen <datei.eclipse.json> [-- --trocken]  oder  npm run editor:einspielen -- --leeren'); process.exit(2); }

const vite = await createServer({ root, configFile: join(root, 'vite.config.ts'), logLevel: 'error', appType: 'custom', optimizeDeps: { noDiscovery: true, include: [] }, server: { middlewareMode: true, hmr: false, ws: false, watch: null } });
let code = 0;
try {
  const { readProject, planFiles, changesOf, CONTENT, PUBLIC } = await vite.ssrLoadModule('/tools/einspielen/plan.ts'); let project = null;
  if (file) {
    if (!existsSync(file)) throw new Error(`Die Datei ${file} gibt es nicht.`); const { known, probe } = await vite.ssrLoadModule('/tools/einspielen/probe.ts');
    project = readProject(readFileSync(file, 'utf8'), known()); const tried = probe(project), findings = [...project.findings, ...tried.findings];
    console.log(`Projekt „${project.name}“`); for (const s of project.sections) console.log(`  ${s.title}: ${s.count} ${s.count === 1 ? 'Änderung' : 'Änderungen'}${s.sides.length ? '' : ' (nur für den Editor)'}`); if (project.files.length) console.log(`  Dateien: ${project.files.length}`);
    if (project.sections.some((s) => s.sides.includes('sim'))) console.log(`Karten geprüft. ${tried.maps.length ? `Verändert: ${tried.maps.join(', ')}` : 'Keine der Proben ändert sich.'}`);
    for (const f of findings) console.log(`${f.level === 'error' ? 'FEHLER ' : 'Hinweis '} ${f.text}`);
    if (findings.some((f) => f.level === 'error')) throw new Error('Nichts eingespielt: Erst die Fehler beheben.');
    if (!project.sections.length && !project.files.length) throw new Error('Das Projekt enthält keine Änderungen. Zum Zurücknehmen dient --leeren.');
  }
  const plan = planFiles(project), have = new Map(); for (const dir of [CONTENT, PUBLIC]) if (existsSync(join(target, dir))) for (const f of readdirSync(join(target, dir))) have.set(dir + f, readFileSync(join(target, dir, f)));
  const changes = changesOf(plan, have); console.log(changes.length ? `${dry ? 'Es änderte sich' : 'Geändert'}:` : 'Es ändert sich nichts.'); for (const c of changes) console.log(`  ${c.what.padEnd(9)} ${c.path}`);
  if (!dry) for (const c of changes) { const at = join(target, c.path); if (c.what === 'entfällt') rmSync(at); else { mkdirSync(dirname(at), { recursive: true }); writeFileSync(at, plan.get(c.path)); } }
  if (dry) console.log('Probelauf: nichts geschrieben.'); else if (changes.length) console.log('Fertig. Jetzt Tests und Bau laufen lassen, dann wie jede Änderung veröffentlichen.');
} catch (e) { console.error(e instanceof Error ? e.message : e); code = 1; } finally { await vite.close(); }
process.exit(code);
