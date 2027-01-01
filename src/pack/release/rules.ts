/**
 * Spielregeln einer veröffentlichten Fassung. Lädt nur, wer eine hat: das Spiel über ./load, der Kartenhelfer über seine erste Nachricht, der Spielserver beim ersten Bedarf.
 * Die Anwendungen kommen von selbst dazu: Eine neue Datei unter `../sim` gilt hier ohne weitere Anmeldung.
 */
import '../../sim/content'; // alle Register, damit jeder Abschnitt überall dasselbe vorfindet
import { type Entry, rebuilt, rule } from '../live';
import type { Applier, Shape, SimHost } from '../section';

const SIM = import.meta.glob<{ default: Applier<never, SimHost> }>('../sim/*.ts', { eager: true }), SHAPES = import.meta.glob<{ shape?: Shape }>('../shape/*.ts', { eager: true });
export const idOf = (path: string): string => /([\w-]+)\.ts$/.exec(path)![1]!;
/** Anwendungen der Regeln nach Abschnitt */ export const simAppliers: ReadonlyMap<string, Applier<never, SimHost>> = new Map(Object.entries(SIM).map(([p, m]) => [idOf(p), m.default]));
/** Formen aller Abschnitte */ export const shapes: ReadonlyMap<string, Shape> = new Map(Object.values(SHAPES).flatMap((m) => (m.shape ? [[m.shape.id, m.shape]] : [])));

/** Nur die Abschnitte, aus denen Regeln werden. Aussehen, Klang und Oberfläche wiegen mit eingebetteten Bildern bis zu 8 MB; wer nur rechnet, soll sie nicht aufheben. */
export const rulesOf = (sections: Readonly<Record<string, object>>): Record<string, object> => Object.fromEntries(Object.entries(sections).filter(([id]) => simAppliers.has(id)));
/** Setzt die Regeln dieser Abschnitte ein und löst dabei die bisherigen ab; null = keine, dann gilt wieder das gebaute Spiel. Scheitert auch nur einer, ebenso: Halb angewendet spielte jeder etwas anderes. */
export function useRules(sections: Readonly<Record<string, object>> | null): void {
  if (!sections) return rebuilt(); const entries = Object.keys(sections).sort().filter((id) => simAppliers.has(id)).map((id): Entry<SimHost> => [simAppliers.get(id)!, sections[id]!]);
  try { rule(entries, true); } catch (e) { rebuilt(); throw e; }
}
