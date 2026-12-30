import type { Ctx } from './module';

/** Treffer der Suche mit Strg+P. `words` wird mitdurchsucht, aber nicht gezeigt. */
export interface SearchItem { label: string; note: string; icon: string; words?: string; /** Vorsprung vor gleich guten Treffern, etwa 3 für etwas, das man tun kann */ lead?: number; /** Führt nur zu einer Übersicht: entfällt, wenn etwas mit gleichem Namen zum Bearbeiten führt */ spare?: boolean; run(): void }
/** Lässt Übersichten weg, deren Namen es auch zum Bearbeiten gibt */
export function withoutSpares<T extends { label: string; spare?: boolean }>(items: readonly T[]): T[] { const real = new Set(items.filter((i) => !i.spare).map((i) => i.label)); return items.filter((i) => !i.spare || !real.has(i.label)); }
/** Quelle der Suche. Jedes Modul darf eine anmelden: `searchSources.set('meine', () => […])`. Sie wird erst gefragt, wenn jemand sucht. */
export type SearchSource = (ctx: Ctx) => SearchItem[] | Promise<SearchItem[]>;
export const searchSources = new Map<string, SearchSource>();
/** Quellen, die in einem eigenen Spiel gelten, und nur dort. Alle übrigen kennen Eclipse. */ export const OWN_SOURCES: ReadonlySet<string> = new Set(['own']);

/** Verweis eines Projektinhalts auf etwas im Spiel oder im Projekt, Ziel als `Tabelle/kennung` (`Enemies/lost`, `Sounds/chest`, `scripts/abc`) */
export interface Link { to: string; what: string }
/** Eintrag eines Projektabschnitts mit seinen Verweisen */ export interface Linked { id: string; name: string; links: Link[]; /** öffnet ihn in seinem Fenster */ open?(): void }
/** Wer die Verweise eines Abschnitts genau kennt, meldet sie hier unter dessen Kennung an. Ohne Anmeldung sucht das Fenster „Abhängigkeiten“ selbst nach bekannten Kennungen. */
export const linkSources = new Map<string, (data: never) => Linked[]>();
