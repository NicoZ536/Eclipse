import type { AbilityDef } from '../contracts/defs';
import type { PlayerSetup } from '../contracts/sim';
import { Abilities } from '../sim/registry';

/** Was die Tasten wissen müssen. */
export type Kit = Pick<PlayerSetup, 'abilities' | 'ultimate' | 'special'> & { weapon?: PlayerSetup['weapon'] };
export type CastSlot = 'a1' | 'a2' | 'a3' | 'a4' | 'ult' | 'special';

/**
 * Belegung der eigenen Figur. In einer Welt über das Netz fehlt `setup` am übertragenen Akteur; dann gilt die von außen gemeldete Belegung.
 * Ist auch die unbekannt, bleiben alle Tasten bedienbar (die Simulation kennt die Fähigkeiten), nur ohne Namen und eigenes Zeichen.
 */
export const kitOf = (me: { setup: PlayerSetup | null }, reported: Kit | null): Kit | null => me.setup ?? reported;

export function abilityIn(kit: Kit | null, slot: CastSlot): AbilityDef | undefined {
  if (!kit) return undefined; const id = slot === 'ult' ? kit.ultimate : slot === 'special' ? kit.special : kit.abilities[+slot[1]! - 1]; return id ? Abilities.find(id) : undefined;
}
