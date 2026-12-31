/** Holt Modelldateien nach (Tabelle: table.ts). Hier liegt nur, was der Start braucht; Lesen und Aufbauen (`loader.ts`, `build.ts`) kommen mit dem ersten Modell. */
import { Late } from '../../core/late';
import { waitFor, type Steps } from '../figures/core/tables';
import type { ImportedModel } from './loader';
import { proven } from './proven';

export type { ImportedModel };
import { importedIds, importedName, type ImportedKind } from './table';
export { importedName };
/** So lange (ms) wartet ein Aufbau in Schritten auf seine Dateien, danach erscheint zunächst das bisherige Modell */
const PATIENCE = 12_000;
/** Abstand der Nachfragen, solange jemand auf eine Datei wartet */
const POLL = 200;

const files = new Map<string, Late<ImportedModel>>();
/** Wann hat zuletzt jemand auf diese Datei gewartet? Vorsorglich Geholtes (am Feuer 40 Figuren späterer Gebiete auf einmal) bleibt gepackt. */ const awaited = new Map<string, number>();
function late(name: string): Late<ImportedModel> {
  let l = files.get(name);
  if (!l) files.set(name, (l = new Late(`Modell ${name}`, async () => (await import('./loader')).loadModel(name, () => performance.now() - (awaited.get(name) ?? -1e9) < 1000, () => proven.has(name)))));
  return l;
}

/** Beim Auspacken unbrauchbar: gilt wie eine, die nicht zu bekommen ist */ const spoiled = new Set<string>();
/** Das Modell, sonst null; dann wird es geholt. */
export const importedFile = (name: string): ImportedModel | null => (spoiled.has(name) ? null : late(name).fetch());
/** Da oder mehrmals gescheitert: Warten bringt nichts mehr. */
export function importedSettled(name: string): boolean {
  const l = late(name);
  return spoiled.has(name) || !!l.fetch() || l.failed;
}
/** Die Datei wurde ausgetauscht (core/swap): beim nächsten Bedarf neu holen */
export function forgetImported(name: string): void { files.delete(name); closeFiles.delete(name); proven.delete(name); spoiled.delete(name); }
/** Fertig gebautes Modell des Inhaltspakets unter eigenem Namen (pack/view/objects); null nimmt es zurück */
const lent = new Set<string>(); /** Trägt gerade etwas aus dem Inhaltspaket einen Dateinamen? Ein Helfer kennt das nicht */ export const lending = () => lent.size > 0;
export function lendImported(name: string, load: (() => Promise<ImportedModel>) | null): void { if (load) lent.add(name); else lent.delete(name); if (load) files.set(name, new Late(`Modell ${name}`, load)); else files.delete(name); }
/** Wartet in Schritten auf alle Dateien; am Stück Gebautes wartet nie. */
export function* awaitImported(names: readonly string[], /** Muss diese Datei auch ausgepackt werden? Nicht, wenn ihre Netze schon stehen */ needed: (name: string) => boolean = () => true): Steps {
  if (!names.length) return;
  for (const n of names) importedFile(n);
  yield* waitFor(() => { const now = performance.now(); for (const n of names) awaited.set(n, now); return names.every(importedSettled); }, PATIENCE);
  for (const n of names) { const m = importedFile(n); if (m?.open && needed(n)) try { yield* m.open(); } catch (e) { spoiled.add(n); console.warn(`Modelldatei ${n} ist unbrauchbar, es bleibt beim bisherigen Modell:`, e); } }
}
const closeFiles = new Map<string, Late<ImportedModel>>();
/** Wartet auf den feinen Körper für Nahaufnahmen; null, wenn er nicht zu bekommen ist */
export function* awaitClose(name: string): Steps<ImportedModel | null> {
  let l = closeFiles.get(name);
  if (!l) closeFiles.set(name, (l = new Late(`Nahmodell ${name}`, async () => (await import('./loader')).loadClose(name))));
  const file = l;
  yield* waitFor(() => !!file.fetch() || file.failed, PATIENCE);
  closeFiles.delete(name); // die Netze stehen danach im Modell, die Datei liegt im Zwischenspeicher des Browsers
  return file.now;
}
/** Fordert alle Dateien zugleich an und meldet sich einmal, sobald alle da oder gescheitert sind. */
export function whenImported(names: readonly string[], then: () => void): void {
  for (const n of names) { awaited.set(n, performance.now()); importedFile(n); } // `every` hört bei der ersten fehlenden auf und holte sonst eine nach der anderen
  const look = () => { const now = performance.now(); for (const n of names) awaited.set(n, now); if (names.every(importedSettled)) then(); else setTimeout(look, POLL); };
  look();
}
/** Alles aus der Tabelle, für Entwicklerseiten und Werkzeuge */
export async function loadAllImported(): Promise<void> {
  const names = (['figures', 'items', 'props'] satisfies ImportedKind[]).flatMap((kind) => importedIds(kind).map((id) => importedName(kind, id))).filter(Boolean);
  await new Promise<void>((done) => whenImported(names, done));
}
