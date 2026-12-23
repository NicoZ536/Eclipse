/** Gegner der ersten Mission: bekannte Gestalten mit eigenen Namen, eigenen Kräften und klar angesagten Angriffen. */
import type { EnemyId } from '../../contracts/ids';
import { Abilities, reg } from '../../sim/registry';
import { shot } from '../../sim/ai/kit';
import { chargeTick, foe, halt } from '../enemies/abilities';

export type FoeId = 'first' | 'shield' | 'brute' | 'archer' | 'pack' | 'weak' | 'guard' | 'raider' | 'chief' | 'horde';
export interface Foe { def: EnemyId; name: string; hp: number; /** Kraft der Hiebe */ power: number; poise?: number; scale?: number; speed?: number; brain?: string }
/** Werte für Stufe 1; `hp` ist das fertige Leben. Kein Gegner muss lange weichgeklopft werden: Jeder zeigt eine Sache. */
export const FOES: Record<FoeId, Foe> = {
  first: { def: 'lost', name: 'Verlorener', hp: 190, power: 14 },
  shield: { def: 'cursed_knight', name: 'Schildträger', hp: 520, power: 21, poise: 90, scale: 1.05, brain: 'prolog_shield' },
  brute: { def: 'drowned', name: 'Der Große aus der Senke', hp: 760, power: 28, poise: 240, scale: 1.55, speed: 2.2, brain: 'prolog_brute' },
  archer: { def: 'ruin_archer', name: 'Schütze', hp: 190, power: 20, brain: 'prolog_archer' },
  pack: { def: 'lost', name: 'Verlorener', hp: 130, power: 14, scale: 0.95 },
  weak: { def: 'lost', name: 'Verlorener', hp: 200, power: 17 },
  guard: { def: 'lost', name: 'Verlorener', hp: 200, power: 18 },
  raider: { def: 'ruin_archer', name: 'Schütze', hp: 170, power: 20, brain: 'prolog_archer' },
  chief: { def: 'cursed_knight', name: 'Der Karrenführer', hp: 2300, power: 29, poise: 200, scale: 1.45, speed: 3.1, brain: 'prolog_chief' },
  horde: { def: 'lost', name: 'Verlorener', hp: 130, power: 17 },
};

reg(Abilities,
  // Der Große: ein einziger, weit angesagter Sprung. Wer rollt oder zwei Schritte geht, ist sicher.
  foe('pl_throw', 'Wuchtiger Sprung', 7, 1.45, 2.4, { anim: 'leap', lunge: 4.2, active: 0.3, recover: 1.5, turn: 1.1, unblockable: true, armored: true, tags: ['heavy'], telegraph: { k: 'rect', l: 6.4, w: 2.6 }, onEnd: halt,
    hits: [{ at: 0.26, shape: { k: 'rect', l: 2.6, w: 2.6 }, damage: 2, heavy: true, knockback: 1.6, fx: 'earthsplitter' }] }),
  foe('pl_swat', 'Rückhand', 2.6, 0.9, 3, { anim: 'sweep', recover: 0.9, hits: [{ at: 0, shape: { k: 'cone', r: 3.1, arc: 2 }, damage: 0.9, knockback: 1 }] }),
  // Schützen: gerade, langsam, im gleichen Takt. Deckung hält alles ab, Parieren wirft oder schlägt den Pfeil weg.
  foe('pl_shot', 'Pfeil', 26, 0.95, 1.6, { anim: 'bow', move: 0, turn: 3, recover: 0.5, telegraph: { k: 'rect', l: 24, w: 0.5 }, onActive: ({ w, a, aim }) => { shot(w, a, { look: 'arrow', element: 'physical', dir: aim, speed: 15, dmg: 1.1, radius: 0.3, life: 1.8, knockback: 0.3 }); } }),
  // Karrenführer: weiter Hieb nach vorn (blocken) und angesagter Sturm (ausweichen)
  foe('pl_sweep', 'Peitschenhieb', 3.6, 1.05, 2.2, { anim: 'sweep', recover: 1, turn: 2, hits: [{ at: 0, shape: { k: 'cone', r: 4.2, arc: 2.4 }, damage: 1.25, knockback: 1.2, poise: 20 }] }),
  foe('pl_ram', 'Durchgehende Pferde', 13, 1.35, 7, { anim: 'dash', lunge: 10, active: 0.75, recover: 1.7, turn: 1.6, unblockable: true, armored: true, tags: ['heavy', 'charge'], telegraph: { k: 'rect', l: 11, w: 2.4 }, onTick: chargeTick({ dmg: 1.7, width: 1.35, knockback: 2, stunOnWall: 4 }), onEnd: halt }),
);
