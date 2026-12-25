/**
 * Anmeldung der Umrisse. Die Tabelle (data/outlines) wiegt rund 27 kB und wird erst mit der ersten Karte gebraucht; der Titel lädt sie darum nicht mit.
 * Wer Karten baut oder die Welt zeichnet, bindet `./outlineData` ein; die gebaute Seite holt sie vor dem Betreten jeder Karte (app/charts), beim Entwickeln und in Tests tut es tools/bau.ts (`makerAtHand`).
 */
import type { FINE, OUTLINES, THINGS } from '../../../data/outlines';

interface Tables { OUTLINES: typeof OUTLINES; FINE: typeof FINE; THINGS: typeof THINGS }
let tables: Tables | null = null;
export const setOutlines = (t: Tables) => { tables = t; };
export const hasOutlines = () => !!tables;
export function outlines(): Tables { if (!tables) throw new Error('Die Umrisse sind nicht geladen (sim/world/gen/outlineData).'); return tables; }
