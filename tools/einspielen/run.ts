/** Ablauf des Einspielens, getrennt vom Aufruf (tools/einspielen.mjs), damit Tests ihn ohne eigenen Prozess prüfen. */
import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { CONTENT, type FileChange, PUBLIC, type Plan, changesOf, planFiles, readProject, type ReadProject } from './plan';

/** Größte Projektdatei: alle Dateien in Base64, dazu reichlich Platz für die Abschnitte */ export const FILE_MAX = 200_000_000;
/** Bisherige Dateien in den beiden Zielordnern. Ein Verweis oder Unterordner stammt nicht vom Werkzeug: Darüber schriebe oder löschte es anderswo. */
function present(target: string): Map<string, Buffer> {
  const have = new Map<string, Buffer>(), odd = (path: string) => new Error(`„${path}“ ist kein gewöhnlicher Inhalt. Räume ihn von Hand weg, ehe du einspielst.`);
  for (const dir of [CONTENT, PUBLIC]) { const at = join(target, dir); if (!existsSync(at)) continue; if (!lstatSync(at).isDirectory()) throw odd(dir); for (const e of readdirSync(at, { withFileTypes: true })) { if (!e.isFile()) throw odd(dir + e.name); have.set(dir + e.name, readFileSync(join(at, e.name))); } } return have;
}
/** Erst alles daneben ablegen, dann in einem Zug umbenennen: Bricht das Schreiben ab (Platte voll), bleibt der alte Stand heil. */
function write(target: string, changes: readonly FileChange[], plan: Plan): void {
  const fresh = changes.filter((c) => c.what !== 'entfällt').map((c) => ({ at: join(target, c.path), data: plan.get(c.path)! })), spare = (at: string) => `${at}.neu`;
  try { for (const f of fresh) { mkdirSync(dirname(f.at), { recursive: true }); writeFileSync(spare(f.at), f.data); } } catch (e) { for (const f of fresh) rmSync(spare(f.at), { force: true }); throw e; }
  for (const f of fresh) renameSync(spare(f.at), f.at); for (const c of changes) if (c.what === 'entfällt') rmSync(join(target, c.path), { force: true }); /* `.neu` eines früheren Abbruchs ist da schon umbenannt */
}

export interface Out { say(line: string): void; fault(line: string): void }
/** Führt einen Aufruf aus und liefert den Rückgabewert des Programms. `target` ist der Projektordner. */
export async function einspielen(args: readonly string[], target: string, { say, fault }: Out): Promise<number> {
  const dry = args.includes('--trocken'), empty = args.includes('--leeren'), file = args.find((a) => !a.startsWith('--')), odd = args.find((a) => a.startsWith('--') && !['--trocken', '--leeren'].includes(a));
  if (odd || empty === !!file) { fault(odd ? `Unbekannte Angabe ${odd}` : 'Aufruf: npm run editor:einspielen <datei.eclipse.json> [-- --trocken]  oder  npm run editor:einspielen -- --leeren'); return 2; }
  try {
    let project: ReadProject | null = null;
    if (file) {
      if (!existsSync(file) || !statSync(file).isFile()) throw new Error(`Die Datei ${file} gibt es nicht.`); if (statSync(file).size > FILE_MAX) throw new Error(`Die Projektdatei ist größer als ${FILE_MAX / 1e6} MB.`);
      const { known, probe } = await import('./probe'); project = readProject(readFileSync(file, 'utf8'), known());
      const tried = probe(project), findings = [...project.findings, ...tried.findings];
      say(`Projekt „${project.name}“`); for (const s of project.sections) say(`  ${s.title}: ${s.count} ${s.count === 1 ? 'Änderung' : 'Änderungen'}${s.sides.length ? '' : ' (nur für den Editor)'}`); if (project.files.length) say(`  Dateien: ${project.files.length}`);
      for (const f of findings) say(`${f.level === 'error' ? 'FEHLER ' : 'Hinweis '} ${f.text}`);
      if (findings.some((f) => f.level === 'error')) throw new Error('Nichts eingespielt: Erst die Fehler beheben.');
      if (project.sections.some((s) => s.sides.includes('sim'))) say(`Karten geprüft. ${tried.maps.length ? `Verändert: ${tried.maps.join(', ')}` : 'Keine der Proben ändert sich.'}`);
      if (!project.sections.length && !project.files.length) throw new Error('Das Projekt enthält keine Änderungen. Zum Zurücknehmen dient --leeren.');
    }
    const plan = planFiles(project), have = present(target);
    const changes = changesOf(plan, have); say(changes.length ? `${dry ? 'Es änderte sich' : 'Geändert'}:` : 'Es ändert sich nichts.'); for (const c of changes) say(`  ${c.what.padEnd(9)} ${c.path}`);
    if (!dry) write(target, changes, plan);
    if (dry) say('Probelauf: nichts geschrieben.'); else if (changes.length) say('Fertig. Jetzt Tests und Bau laufen lassen, dann wie jede Änderung veröffentlichen.'); return 0;
  } catch (e) { fault(e instanceof Error ? e.message : String(e)); return 1; }
}
