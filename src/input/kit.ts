import type { AbilityDef } from '../contracts/defs';
import type { Actor, PlayerSetup } from '../contracts/sim';
import { fv } from '../sim/combat/effects';
import { Abilities } from '../sim/registry';

/** Was die Tasten wissen müssen. */
export type Kit = Pick<PlayerSetup, 'abilities' | 'ultimate' | 'special'> & { weapon?: PlayerSetup['weapon'] };
export type CastSlot = 'a1' | 'a2' | 'a3' | 'a4' | 'ult' | 'special';

/**
 * Belegung der eigenen Figur. In einer Welt über das Netz fehlt `setup` am übertragenen Akteur; dann gilt die von außen gemeldete Belegung.
 * Ist auch die unbekannt, bleiben alle Tasten bedienbar (die Simulation kennt die Fähigkeiten), nur ohne Namen und eigenes Zeichen.
 */
export const kitOf = (me: { setup: PlayerSetup | null }, reported: Kit | null): Kit | null => me.setup ?? reported;

export function abilityIn(kit: Kit | null, slot: CastSlot | 'heavy'): AbilityDef | undefined {
  if (!kit) return undefined; if (slot === 'heavy') return Abilities.find(`${kit.weapon}_h`); const id = slot === 'ult' ? kit.ultimate : slot === 'special' ? kit.special : kit.abilities[+slot[1]! - 1]; return id ? Abilities.find(id) : undefined;
}

/** „Ferner Frost“ legt die Frostnova an den Zielpunkt: Dann zielt sie wie eine Bodenfähigkeit (Reichweite NOVA_REACH in data/abilities/arcanist). */
let farNova: AbilityDef | undefined;
export const farDef = (me: Actor, d: AbilityDef | undefined): AbilityDef | undefined => (d?.id === 'frost_nova' && fv(me, 'a_nova_far') ? (farNova ??= { ...d, aim: 'point', range: 9 }) : d);
/** So lange läuft die leichte Kette nach einer Pause weiter, s (Regel in sim/combat/control) */ const CHAIN = 0.45;
/** Welcher Schlag der leichten Kette als Nächstes kommt. Der übertragene Akteur kennt die Kette nicht, darum merkt sich die Anzeige den letzten Schlag selbst. */
export class ChainWatch {
  private last: AbilityDef | undefined; private until = 0;
  /** `running`: den laufenden Schlag nennen statt des nächsten; `now` in s */
  next(me: Pick<Actor, 'action'>, kit: Kit | null, now: number, running = false): AbilityDef | undefined {
    const a = me.action, d = a ? Abilities.find(a.id) : undefined; if (d?.slot === 'light') { this.last = d; this.until = now + CHAIN; if (running) return d; } else if (now > this.until) this.last = undefined;
    const first = Abilities.find(`${kit?.weapon}_l1`); return this.last?.next && this.last.weapon === first?.weapon ? Abilities.find(this.last.next) : first;
  }
}
