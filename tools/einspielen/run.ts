/** Ablauf des Einspielens, getrennt vom Aufruf (tools/einspielen.mjs), damit Tests ihn ohne eigenen Prozess prüfen. */
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CONTENT, PUBLIC, changesOf, planFiles, readProject, type ReadProject } from './plan';

export interface Out { say(line: string): void; fault(line: string): void }
/** Führt einen Aufruf aus und liefert den Rückgabewert des Programms. `target` ist der Projektordner. */
export async function einspielen(args: readonly string[], target: string, { say, fault }: Out): Promise<number> {
  const dry = args.includes('--trocken'), empty = args.includes('--leeren'), file = args.find((a) => !a.startsWith('--')), odd = args.find((a) => a.startsWith('--') && !['--trocken', '--leeren'].includes(a));
  if (odd || empty === !!file) { fault(odd ? `Unbekannte Angabe ${odd}` : 'Aufruf: npm run editor:einspielen <datei.eclipse.json> [-- --trocken]  oder  npm run editor:einspielen -- --leeren'); return 2; }
  try {
    let project: ReadProject | null = null;
    if (file) {
      if (!existsSync(file)) throw new Error(`Die Datei ${file} gibt es nicht.`);
      const { known, probe } = await import('./probe'); project = readProject(readFileSync(file, 'utf8'), known());
      const tried = probe(project), findings = [...project.findings, ...tried.findings];
      say(`Projekt „${project.name}“`); for (const s of project.sections) say(`  ${s.title}: ${s.count} ${s.count === 1 ? 'Änderung' : 'Änderungen'}${s.sides.length ? '' : ' (nur für den Editor)'}`); if (project.files.length) say(`  Dateien: ${project.files.length}`);
      for (const f of findings) say(`${f.level === 'error' ? 'FEHLER ' : 'Hinweis '} ${f.text}`);
      if (findings.some((f) => f.level === 'error')) throw new Error('Nichts eingespielt: Erst die Fehler beheben.');
      if (project.sections.some((s) => s.sides.includes('sim'))) say(`Karten geprüft. ${tried.maps.length ? `Verändert: ${tried.maps.join(', ')}` : 'Keine der Proben ändert sich.'}`);
      if (!project.sections.length && !project.files.length) throw new Error('Das Projekt enthält keine Änderungen. Zum Zurücknehmen dient --leeren.');
    }
    const plan = planFiles(project), have = new Map<string, Buffer>(); for (const dir of [CONTENT, PUBLIC]) if (existsSync(join(target, dir))) for (const f of readdirSync(join(target, dir))) have.set(dir + f, readFileSync(join(target, dir, f)));
    const changes = changesOf(plan, have); say(changes.length ? `${dry ? 'Es änderte sich' : 'Geändert'}:` : 'Es ändert sich nichts.'); for (const c of changes) say(`  ${c.what.padEnd(9)} ${c.path}`);
    if (!dry) for (const c of changes) { const at = join(target, c.path); if (c.what === 'entfällt') rmSync(at); else { mkdirSync(dirname(at), { recursive: true }); writeFileSync(at, plan.get(c.path)!); } }
    if (dry) say('Probelauf: nichts geschrieben.'); else if (changes.length) say('Fertig. Jetzt Tests und Bau laufen lassen, dann wie jede Änderung veröffentlichen.'); return 0;
  } catch (e) { fault(e instanceof Error ? e.message : String(e)); return 1; }
}
