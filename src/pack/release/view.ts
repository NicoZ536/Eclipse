/** Bild, Klang und Oberfläche einer veröffentlichten Fassung. Neue Dateien unter `../view` gelten ohne weitere Anmeldung. */
import type { Applier } from '../section';
import type { Entry, ViewParts } from '../live';
import { applyView } from '../liveView';
import { idOf } from './rules';

const VIEW = import.meta.glob<{ default: Applier<never> }>('../view/*.ts', { eager: true });
/** `files`: Kennung einer Datei → Adresse */
export function useView(parts: ViewParts, sections: Readonly<Record<string, object>>, files: Record<string, string>): void {
  const by = new Map(Object.entries(VIEW).flatMap(([p, m]) => (m.default?.shape ? [[idOf(p), m.default] as const] : []))); applyView(parts, Object.keys(sections).sort().filter((id) => by.has(id)).map((id) => [by.get(id)!, sections[id]!] as unknown as Entry<never>), files);
}
