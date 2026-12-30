import type { Ctx } from './module';

/** Treffer der Suche mit Strg+P. `words` wird mitdurchsucht, aber nicht gezeigt. */
export interface SearchItem { label: string; note: string; icon: string; words?: string; /** Vorsprung vor gleich guten Treffern, etwa 3 für etwas, das man tun kann */ lead?: number; run(): void }
/** Quelle der Suche. Jedes Modul darf eine anmelden: `searchSources.set('meine', () => […])`. Sie wird erst gefragt, wenn jemand sucht. */
export type SearchSource = (ctx: Ctx) => SearchItem[] | Promise<SearchItem[]>;
export const searchSources = new Map<string, SearchSource>();
/** Quellen, die in einem eigenen Spiel gelten, und nur dort. Alle übrigen kennen Eclipse. */ export const OWN_SOURCES: ReadonlySet<string> = new Set(['own']);

/** Verweis eines Projektinhalts auf etwas im Spiel oder im Projekt, Ziel als `Tabelle/kennung` (`Enemies/lost`, `Sounds/chest`, `scripts/abc`) */
export interface Link { to: string; what: string }
/** Eintrag eines Projektabschnitts mit seinen Verweisen */ export interface Linked { id: string; name: string; links: Link[]; /** öffnet ihn in seinem Fenster */ open?(): void }
/** Wer die Verweise eines Abschnitts genau kennt, meldet sie hier unter dessen Kennung an. Ohne Anmeldung sucht das Fenster „Abhängigkeiten“ selbst nach bekannten Kennungen. */
export const linkSources = new Map<string, (data: never) => Linked[]>();
