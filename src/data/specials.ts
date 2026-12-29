/** Spezialgegenstände (Taste 2). Die gleichnamigen Fähigkeiten liefert Paket „Kampf & Klassen“; Freischaltung im Archiv. */
import type { BossId, ResourceId } from '../contracts/ids';
import { FROST, FROST_READY, LIGHT, LIGHT_READY } from './stages';
export interface SpecialDef { id: string; name: string; desc: string; icon: string; /** benötigtes Level */ level: number; cost: Partial<Record<ResourceId, number>>; /** erst nach diesem Boss erlernbar */ needs?: BossId }
export const SPECIALS: readonly SpecialDef[] = [
  { id: 'sp_firebomb', name: 'Feuerflasche', desc: 'Zerplatzt am Ziel und verursacht 220 % Feuerschaden und starke Verbrennung. Der Boden brennt 4 s lang weiter.', icon: 'sp_firebomb', level: 2, cost: { gold: 120, essence: 15 } },
  { id: 'sp_smoke', name: 'Rauchphiole', desc: 'Erzeugt 4 s lang dichten Rauch. Helden darin sind unsichtbar, Gegner geschwächt und verlangsamt.', icon: 'sp_smoke', level: 5, cost: { gold: 260, essence: 35, moonwood: 15 } },
  { id: 'sp_ward', name: 'Schutzamulett', desc: 'Gibt allen Helden im Umkreis von 7 m 6 s lang einen Schild in Höhe von 20 % des maximalen Lebens.', icon: 'sp_ward', level: 8, cost: { gold: 450, essence: 60, valtherite: 15 } },
  { id: 'sp_frostflask', name: 'Frostphiole', desc: 'Durchnässt und unterkühlt Gegner am Ziel. Danach liegt dort 4 s lang glattes Eis.', icon: 'sp_frostflask', level: 11, cost: { gold: 700, essence: 90, tidepearl: 15 } },
  { id: 'sp_soulbell', name: 'Seelenglocke', desc: 'Verursacht bei nahen Gegnern schweren Haltungsschaden, heilt euch um 8 % und ruft für 8 s eine Verlorene Seele.', icon: 'sp_soulbell', level: 15, cost: { gold: 1100, essence: 140, emberglass: 18 } },
  ...(FROST_READY ? [{ id: 'sp_lantern', name: 'Linns Laterne', desc: 'Stellt 12 s lang ein Feuer auf. Im Umkreis von 5 m wird es warm: Ihr bekommt langsam Leben zurück und verursacht 12 % mehr Schaden. Kälte und Verlangsamung enden.', icon: 'sp_lantern', ...FROST.lantern, needs: 'frost_nurse' as const }] : []),
  ...(LIGHT_READY ? [{ id: 'sp_mirror', name: 'Handspiegel', desc: 'Wirft 4 s lang Licht nach vorn. Gegner darin sind geblendet: Sie erleiden 30 % mehr Schaden und sind langsamer. Alle außer Bossen und Zwischengegnern taumeln einmal.', icon: 'sp_mirror', ...LIGHT.mirror, needs: 'light_keeper' as const }] : []),
];
export const findSpecial = (id: string | null | undefined): SpecialDef | undefined => SPECIALS.find((s) => s.id === id);
