/**
 * Dauerhafte Eigenschaften von Gegnern: Elementwiderstände, Elite-Haken und Bossregeln.
 * Nutzt die Effekthaken des Kampfsystems (`effectsOf` liest `actor.mem.fx`), damit Schaden an einer Stelle berechnet wird.
 */
import type { Actor } from '../../contracts/sim';
import type { EffectDef } from '../../contracts/defs';
import type { World } from '../World';
import { EliteMods, Enemies, kinOf } from '../registry';
import { LIGHT_EFFECT, isMorning } from '../world/light';
import { VEIL_EFFECT } from './morningKit';

const resist: EffectDef = { id: 'ai_resist', incoming: ({ a, element }) => 1 - (Enemies.find(a.defId)?.resist?.[element] ?? 0) };
/** Nur direkte Treffer: Bodenflächen und Fernwirkungen lösen Elite-Haken nicht aus. */
const elite: EffectDef = { id: 'ai_elite', onHit: ({ w, a, target, tags, amount }) => { if (!tags.includes('zone')) for (const id of a.elite) EliteMods.find(id)?.onHit?.(w, a, target, amount); } };
const leech: EffectDef = { id: 'ai_leech', onHit: ({ w, a, target, tags }) => { if (!tags.includes('leech')) return; target.energy = Math.max(0, target.energy - 8); w.heal(a, a, a.stats.maxHp * 0.03); } };
/** Verwundbarkeitsfenster und Schutzphasen der Bosse und Zwischengegner: mem.taken ist ein Schadensfaktor. */
/** Eispanzer (mem.iced, als Schild): Feuer bricht ihn schneller. */
const iced: EffectDef = { id: 'ai_iced', incoming: ({ a, element }) => (a.mem.iced && a.shield > 0 && element === 'fire' ? 1.6 : 1) };
const bossGuard: EffectDef = { id: 'ai_boss', incoming: ({ a }) => a.mem.taken ?? 1 };

export function attachPassives(w: World, a: Actor) {
  const l: { def: EffectDef; value: number }[] = []; if (Enemies.find(a.defId)?.resist) l.push({ def: resist, value: 1 });
  const kin = kinOf(a.defId); if (kin === 'soul_eater') l.push({ def: leech, value: 1 }); if (w.state.spec.regionId === 'frostcrown') l.push({ def: iced, value: 1 }); if (isMorning(w)) l.push({ def: LIGHT_EFFECT, value: 1 }); if (kin === 'veil_walker') l.push({ def: VEIL_EFFECT, value: 1 }); if (a.elite.length) l.push({ def: elite, value: 1 }); if (a.boss || a.midboss) l.push({ def: bossGuard, value: 1 }); a.mem.fx = l;
}
