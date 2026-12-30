import { weaponKin } from '../../contracts/ids';
import type { Actor } from '../../contracts/sim';
import type { World } from '../World';
import { angleDiff } from '../../core/math';
import { fv } from './effects';

export interface GuardProfile {
  /** Anteil, der durchkommt */ leak: number; /** halber Blockwinkel */ arc: number; /** Parierfenster in s */ parry: number;
  /** Ausdauer je Schadenspunkt (relativ zum Leben) */ cost: number; /** Faktor auf den festen Ausdaueranteil je geblocktem Treffer (Talente) */ effort: number; /** wirft parierte Geschosse zurück */ reflect: boolean;
}
const HEAVY: GuardProfile = { leak: 0.35, arc: 1.05, parry: 0.17, cost: 1, effort: 1, reflect: false };
const PROFILES: Record<string, GuardProfile> = {
  sword_shield: { leak: 0.1, arc: 1.4, parry: 0.25, cost: 0.6, effort: 1, reflect: true },
  hammer: HEAVY, greatsword: { ...HEAVY, leak: 0.3 },
  daggers: { leak: 0.5, arc: 0.95, parry: 0.2, cost: 1.2, effort: 1, reflect: false },
  shortsword: { leak: 0.4, arc: 1, parry: 0.22, cost: 1.1, effort: 1, reflect: false },
  shadowblades: { leak: 0.45, arc: 1, parry: 0.2, cost: 1.1, effort: 1, reflect: false },
};
const WARD: GuardProfile = { leak: 0.45, arc: 1.2, parry: 0.16, cost: 1.2, effort: 1, reflect: false };
const DEFAULT: GuardProfile = { leak: 0.2, arc: 1.2, parry: 0.2, cost: 0.8, effort: 1, reflect: false };

export function guardOf(a: Actor): GuardProfile {
  if (!a.setup) return a.look?.weapon === 'sword_shield' ? PROFILES.sword_shield! : DEFAULT;
  const g = PROFILES[weaponKin(a.setup.weapon)] ?? WARD, k = fv(a, 'parry_window');
  if (!k) return g;
  const ease = 1 - Math.min(0.6, k / 200);
  return { ...g, parry: g.parry * (1 + k / 100), cost: g.cost * ease, effort: ease };
}

/** Ergebnis der Deckung gegen einen Treffer aus Richtung `dir` (Schlagrichtung). */
export function guardCheck(w: World, a: Actor, dir: number): 'none' | 'block' | 'parry' {
  if (!a.guarding) return 'none';
  const g = guardOf(a);
  if (Math.abs(angleDiff(a.facing, dir + Math.PI)) > g.arc) return 'none';
  return !w.bare.has(a.id) && a.mem.canParry && a.mem.guardT !== undefined && a.mem.guardT < g.parry ? 'parry' : 'block';
}

/** Schützt gerade etwas, das nur eigene Schritte lang hält: eine Rolle oder das Fenster einer Parade? */
export const sheltered = (a: Actor): boolean => a.action?.id === 'dodge' || (a.guarding && !!a.mem.canParry && a.mem.guardT !== undefined && a.mem.guardT < guardOf(a).parry);
/** Rollt er gerade über das hinweg, was ihn träfe? */
export const rolls = (w: World, a: Actor): boolean => a.action?.id === 'dodge' && !w.bare.has(a.id);

/** Nach dem Loslassen muss die Deckung kurz ruhen, bevor wieder pariert werden kann – kein Dauertippen. */
const REST = 0.35;
export function updateGuard(w: World, a: Actor, want: boolean, dt: number) {
  const m = a.mem, was = a.guarding && m.guardT !== undefined;
  a.guarding = want && !a.action && a.stamina > 0;
  if (!a.guarding) { m.guardT = undefined; return; }
  // guardOff = letzter Tick mit Deckung; so zählt die Ruhezeit auch, wenn ein Angriff oder Taumeln die Deckung beendet hat.
  if (was) m.guardT += dt; else { m.canParry = w.state.time - (m.guardOff ?? -9) > REST; m.guardT = 0; m.parried = undefined; }
  m.guardOff = w.state.time;
}
