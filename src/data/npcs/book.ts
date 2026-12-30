/** Verzeichnis der Gesprächspartner. Die Regeln schlagen hier nach; gefüllt wird es von ./index, das mit der ersten Karte kommt (app/charts). So bleiben der Titel und der Helfer, der nur Karten baut (app/charts.worker), ohne alle Gesprächstexte. */
import type { NpcDef } from '../story/types';

const book = new Map<string, NpcDef>();
/** Das Inhaltspaket will wissen, wann die Bewohner da sind */ export const lateFolk: { now: (() => void) | null } = { now: null };
export const enterFolk = (l: readonly NpcDef[]) => { for (const n of l) book.set(n.id, n); lateFolk.now?.(); };
export const npcById = (id: string): NpcDef | undefined => over.get(id) ?? book.get(id);
export const allNpcs = (): NpcDef[] => (over.size ? [...new Map([...book, ...over]).values()] : [...book.values()]);
/**
 * Inhaltspaket: eigene Bewohner und geänderte des Spiels. `over` geht dem Verzeichnis vor; ohne Inhalt ist es leer.
 * Eigene Bewohner leihen sich Gestalt und Stimme (`NpcDef.figure`, `voice`): Danach fragen Bild und Klang mit `figureOf` und `voiceOf`.
 */
const over = new Map<string, NpcDef>();
export const setOver = (l: readonly NpcDef[]): void => { over.clear(); for (const n of l) over.set(n.id, n); };
/** Eintrag des Spiels, auch wenn ein geänderter davorliegt */ export const plainNpc = (id: string): NpcDef | undefined => book.get(id);
/** Eigene Bewohner aus dem Editor */ export const ownFolk = (): NpcDef[] => [...over.values()].filter((n) => n.id.startsWith('x_'));
export const figureOf = (id: string): string => over.get(id)?.figure ?? id;
export const voiceOf = (id: string): string => over.get(id)?.voice ?? id;
