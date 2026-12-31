/** Welche Modelldateien eine Karte braucht: für die Umgebung selbst und für den Helfer, der ihre Requisiten baut (./propsOf). Der Helfer lädt dieses Teil nur, wenn die Dateien des Spiels unverändert gelten. */
import type { LevelMap } from '../../contracts/sim';
import type { Steps } from '../figures/core/tables';
import { awaitImported, importedFile } from '../imported';
import { proven } from '../imported/proven';
import { importedProps } from '../props';
import { interactItems, namesOf, told, type Item } from '../props/imported';
import { resourceOf } from './objects/kinds';
import type { Theme } from './theme';

/** Dinge auf dem Boden und alles Benutzbare, das im Gebiet vorkommen kann. Nur am Rand Stehendes fehlt: Das weiß erst der Aufbau. */
export const itemsOf = (map: LevelMap, theme: Theme): [things: Item[], useful: Item[]] => [map.props.filter((p) => !p.hidden), interactItems(theme.id, new Set(map.interactables.filter((i) => i.kind === 'resource').map((i) => resourceOf(i, theme.id))))];
/** Dateien dieser Dinge */ export const filesFor = (items: Iterable<Item>, theme: Theme): string[] => namesOf(items, theme.id);
/** Fordert sie schon an */ export function askFor(names: Iterable<string>): void { for (const n of new Set(names)) importedFile(n); }
/** Wartet auf diese Dateien und merkt sich, was die Seite über sie wissen will */
export function* readFiles(names: readonly string[], /** Wird daraus gebaut? */ needed?: (name: string) => boolean): Steps { yield* awaitImported(names, needed); for (const n of names) if (!proven.has(n)) { const keeps = told(n); if (keeps !== undefined) proven.set(n, keeps); } }
/** Führt aus, als gäbe es keine Modelldateien */
export function planOnly(run: () => void): void { const { of } = importedProps; importedProps.of = null; try { run(); } finally { importedProps.of = of; } }
