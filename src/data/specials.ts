/** Spezialgegenstände (Taste 2). Die gleichnamigen Fähigkeiten liefert Paket „Kampf & Klassen“; Freischaltung im Archiv. */
import type { ResourceId } from '../contracts/ids';
export interface SpecialDef { id: string; name: string; desc: string; icon: string; /** benötigtes Level */ level: number; cost: Partial<Record<ResourceId, number>> }
export const SPECIALS: readonly SpecialDef[] = [
  { id: 'sp_firebomb', name: 'Brandphiole', desc: 'Zerbirst am Ziel und hinterlässt brennenden Boden.', icon: 'sp_firebomb', level: 2, cost: { gold: 120, essence: 15 } },
  { id: 'sp_smoke', name: 'Rauchbeutel', desc: 'Dichter Rauch: Gegner verlieren dich und deinen Partner aus den Augen.', icon: 'sp_smoke', level: 5, cost: { gold: 260, essence: 35, moonwood: 15 } },
  { id: 'sp_ward', name: 'Schutzsiegel', desc: 'Legt einen Kreis, der euch beide vor Schaden schützt.', icon: 'sp_ward', level: 8, cost: { gold: 450, essence: 60, valtherite: 15 } },
  { id: 'sp_frostflask', name: 'Frostflasche', desc: 'Eisiger Splitterregen, der Gegner unterkühlt.', icon: 'sp_frostflask', level: 11, cost: { gold: 700, essence: 90, tidepearl: 15 } },
  { id: 'sp_soulbell', name: 'Seelenglocke', desc: 'Ihr Klang heilt euch und bannt nahe Geister.', icon: 'sp_soulbell', level: 15, cost: { gold: 1100, essence: 140, emberglass: 18 } },
];
export const findSpecial = (id: string | null | undefined): SpecialDef | undefined => SPECIALS.find((s) => s.id === id);
