/**
 * Belohnungen des Wüstenkapitels (`perk` in data/chapters/lightsands). Sie hängen allein an den Merkern der geschafften Schritte, wirken nur in der Wüste und nur bei dem, der sie hat.
 * Alles liegt in `mem` der Figur; `perkHold` fragt die Kurbel, `glare` der Schaden, `coolRate` die Hitze.
 */
import { SAND_PERK } from '../../data/stages';
import type { World } from '../World';
import { storyOf } from './api';

export function sandPerks(w: World) {
  if (w.state.spec.regionId !== 'lightsands' || w.mem.sandFor === w.players.at(-1)?.id) return; w.mem.sandFor = w.players.at(-1)!.id; // nur wenn jemand Neues da ist
  for (const p of w.players) {
    const has = (step: string) => storyOf(w, p.id).has(`done_${step}`);
    if (has('sands_trail') && !p.mem.sandFlask) { p.mem.sandFlask = true; p.potions++; }
    if (has('sands_lampers')) p.mem.heatRate = Math.min(p.mem.heatRate ?? 1, SAND_PERK.scarf);
    if (has('sands_mirrors')) p.mem.perkHold = SAND_PERK.hold;
    if (has('sands_marshal')) p.mem.glare = SAND_PERK.glare;
    if (has('sands_lamps')) p.mem.coolRate = SAND_PERK.cool;
  }
}
