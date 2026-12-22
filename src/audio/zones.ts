import type { WorldState, Zone } from '../contracts/sim';
import { PRIO, type BusName, type Cue, type Prio } from './desk';

const Z = (name: string, prio: Prio = PRIO.normal, fallback?: string) => ({ name, prio, fallback, bus: (/^boss_|^meteor|^lightning_strike|^wall_crash/.test(name) ? 'boss' : 'foe') as BusName });
/** Zonen mit Vorwarnzeit: Klang in dem Augenblick, in dem sie scharf werden. Nicht genannte Zonen bleiben still oder melden sich über ein eigenes fx. */
export const ZONE_SOUND: Record<string, ReturnType<typeof Z>> = {
  ash_meteor: Z('meteor_impact', PRIO.own, 'slam'), lightning_strike: Z('lightning_strike', PRIO.own, 'lightning'), boulder: Z('wall_crash', PRIO.own, 'slam'),
  quake: Z('slam'), hoof_ring: Z('slam'), leap_landing: Z('slam', PRIO.own),
  antler_roots: Z('boss_hollow_stag_roots', PRIO.normal, 'hit_heavy'), thorn_ring: Z('boss_hollow_stag_roots', PRIO.normal, 'hit_heavy'),
  tidal_wave: Z('boss_drowned_oracle_tide', PRIO.own, 'ice'), echo_flood: Z('boss_drowned_oracle_tide', PRIO.own, 'ice'), geyser: Z('boss_drowned_oracle_geyser', PRIO.normal, 'ice'),
  echo_hammer: Z('boss_ash_tyrant_hammer', PRIO.own, 'slam'), lava_fissure: Z('boss_ash_tyrant_fissure', PRIO.normal, 'fire'), hunting_fissure: Z('boss_ash_tyrant_fissure', PRIO.normal, 'fire'), lava_flood: Z('boss_ash_tyrant_fissure', PRIO.own, 'fire'),
  volatile: Z('imp_fire', PRIO.normal, 'fire'), fire_burst: Z('imp_fire', PRIO.normal, 'fire'), firebomb: Z('imp_fire', PRIO.normal, 'fire'), frost_echo: Z('imp_ice', PRIO.normal, 'ice'), frostflask: Z('imp_ice', PRIO.normal, 'ice'),
  hex: Z('imp_shadow', PRIO.normal, 'shadow'), rift: Z('imp_shadow', PRIO.normal, 'shadow'), fold_exit: Z('imp_shadow', PRIO.normal, 'shadow'), void_thorn: Z('imp_shadow', PRIO.normal, 'shadow'), crystal_mine: Z('imp_arcane', PRIO.normal, 'arcane'),
};
interface Seen { look: string; x: number; z: number; left: number }
/** Meldet Einschläge verzögerter Zonen. Kurzlebige Zonen verschwinden im selben Schritt, in dem sie zuschlagen; dann entscheidet die Restzeit. */
export class ZoneWatch {
  private waiting = new Map<number, Seen>(); private time = 0;
  reset() { this.waiting.clear(); }
  update(s: Pick<WorldState, 'zones' | 'time'>, play: (c: Cue) => void) {
    const dt = Math.max(0, s.time - this.time), alive = new Set<number>(); this.time = s.time;
    for (const z of (s.zones ?? []) as Zone[]) {
      if (!ZONE_SOUND[z.look] || z.arm <= 0) continue; alive.add(z.id); const left = z.arm - z.t;
      if (left > 0) this.waiting.set(z.id, { look: z.look, x: z.x, z: z.z, left }); else if (this.waiting.delete(z.id)) this.hit(z, play);
    }
    for (const [id, w] of this.waiting) if (!alive.has(id)) { this.waiting.delete(id); if (w.left <= dt + 0.04) this.hit(w, play); } // sonst abgebrochen
  }
  private hit(z: { look: string; x: number; z: number }, play: (c: Cue) => void) { const d = ZONE_SOUND[z.look]!; play({ name: d.name, bus: d.bus, prio: d.prio, at: { x: z.x, z: z.z }, fallback: d.fallback }); }
}
