/** Spezialgegenstände (Taste 2). Die gleichnamigen Fähigkeiten liefert Paket „Kampf & Klassen“; Freischaltung im Archiv. */
import type { ResourceId } from '../contracts/ids';
export interface SpecialDef { id: string; name: string; desc: string; icon: string; /** benötigtes Level */ level: number; cost: Partial<Record<ResourceId, number>> }
export const SPECIALS: readonly SpecialDef[] = [
  { id: 'sp_firebomb', name: 'Feuerflasche', desc: 'Zerplatzt am Ziel: 220 % Feuerschaden, starke Verbrennung und 4 s brennender Boden.', icon: 'sp_firebomb', level: 2, cost: { gold: 120, essence: 15 } },
  { id: 'sp_smoke', name: 'Rauchphiole', desc: 'Dichter Rauch für 4 s: Verbündete darin sind unsichtbar, Gegner geschwächt und verlangsamt.', icon: 'sp_smoke', level: 5, cost: { gold: 260, essence: 35, moonwood: 15 } },
  { id: 'sp_ward', name: 'Schutzamulett', desc: 'Ein Schild über 20 % eures Lebens schützt 6 s lang alle Helden im Umkreis von 7 m.', icon: 'sp_ward', level: 8, cost: { gold: 450, essence: 60, valtherite: 15 } },
  { id: 'sp_frostflask', name: 'Frostphiole', desc: 'Durchnässt und unterkühlt Gegner am Ziel schlagartig und hinterlässt 4 s glattes Eis.', icon: 'sp_frostflask', level: 11, cost: { gold: 700, essence: 90, tidepearl: 15 } },
  { id: 'sp_soulbell', name: 'Seelenglocke', desc: 'Ihr Klang erschüttert nahe Gegner, heilt euch um 8 % und ruft für 8 s eine Verlorene Seele.', icon: 'sp_soulbell', level: 15, cost: { gold: 1100, essence: 140, emberglass: 18 } },
];
export const findSpecial = (id: string | null | undefined): SpecialDef | undefined => SPECIALS.find((s) => s.id === id);
