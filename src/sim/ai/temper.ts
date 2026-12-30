/** Gemüt der Gegner und Begleiter: Abweichungen vom üblichen Verhalten, je Art oder je Figur (`mem.temper`). Ohne Eintrag ändert sich nichts. Gesetzt vom Inhaltspaket (src/pack/sim/behaviour) und vom Debugging-Modus. */
import type { Actor } from '../../contracts/sim';
import type { AbilityDef } from '../../contracts/defs';

/** Fähigkeit, die eine Art zusätzlich zu denen ihres Hirns einsetzt */ export interface ExtraAbility { id: string; /** Abstand Rand zu Rand in m */ min?: number; max?: number; /** Atempause danach in s */ rest?: number }
export interface Temper {
  /** anderes Hirn (Register `Brains`) */ brain?: string;
  /** Angriffslust: Atempausen zwischen Angriffen geteilt durch diesen Wert */ aggression?: number;
  /** Wahrnehmungsradius in m */ sense?: number; /** Wunschabstand in m */ keep?: number; /** so weit verfolgt er ein Ziel, in m */ leash?: number;
  /** Faktor auf die Einsatzreichweite aller Fähigkeiten */ reach?: number; /** Faktor auf alle Abklingzeiten */ cooldown?: number;
  /** Abklingzeit einzelner Fähigkeiten in s */ cooldowns?: Record<string, number>; /** gesperrte Fähigkeiten */ off?: string[]; /** zusätzliche Fähigkeiten */ extra?: ExtraAbility[];
  /** wartet nicht, bis er an der Reihe ist */ eager?: boolean; /** greift erst an, wenn ihn jemand verletzt */ passive?: boolean;
}
export const TEMPERS: { kinds: Record<string, Temper> | null; /** wie `RULES.live` */ live: boolean } = { kinds: null, live: false };
export function temper<K extends keyof Temper>(a: Actor, key: K): Temper[K] {
  if (TEMPERS.kinds === null && !TEMPERS.live) return undefined; const own = (a.mem.temper as Temper | undefined)?.[key]; return own !== undefined ? own : TEMPERS.kinds === null ? undefined : TEMPERS.kinds[a.defId]?.[key];
}
export const rangeOf = (a: Actor, d: AbilityDef) => d.range * (temper(a, 'reach') ?? 1);
export const barredFor = (a: Actor, id: string): boolean => temper(a, 'off')?.includes(id) ?? false;
