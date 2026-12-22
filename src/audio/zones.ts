import type { Actor, Zone } from '../contracts/sim';
import { shapeHits } from '../sim/combat/shapes';
import { PRIO, type Desk, type LoopCue, type Point, type Prio, type Scene } from './desk';

/** Einschlag: Klang in dem Augenblick, in dem eine Zone scharf wird. `every`: gleiche Zonen zusammen höchstens so oft (Wellen, Reihen, Ringe) */
interface Impact { name: string; db?: number; rate?: number; prio?: Prio; every: number; /** Beiklang */ plus?: string; /** Kette rasch folgender Zonen: dB und Ratenschritt je weiterem Glied */ run?: [db: number, rate: number] }
const Z = (name: string, every: number, o: Omit<Impact, 'name' | 'every'> = {}): Impact => ({ name, every, ...o }), BIG = { prio: PRIO.own };
/** Nicht genannte Zonen bleiben still oder melden sich über Schleife, Fähigkeit oder eigenes fx. */
export const ZONE_SOUND: Record<string, Impact> = {
  ash_meteor: Z('meteor_impact', 0.08, { ...BIG, db: -2, run: [-0.5, 0.01] }), lightning_strike: Z('lightning_strike', 0.06, { ...BIG, run: [-1, 0] }), sky_tear: Z('lightning_strike', 0.1, BIG), boulder: Z('wall_crash', 0.1, { ...BIG, db: -2 }), meteor: Z('ar_star_hit', 0.08, BIG),
  quake: Z('slam', 0.1), hoof_ring: Z('slam', 0.1, { db: -3 }), leap_landing: Z('at_land', 0.5, BIG), echo_shockring: Z('slam', 0.15, { db: -5 }),
  antler_roots: Z('boss_hollow_stag_roots', 0.12, { run: [-1, 0.02] }), thorn_ring: Z('boss_hollow_stag_roots', 0.5, { ...BIG, db: 3, rate: 0.8 }), thorn_trail: Z('boss_hollow_stag_roots', 0.15, { db: -8, rate: 1.3, run: [-0.5, 0] }), tidal_wave: Z('boss_drowned_oracle_tide', 1.5, BIG), echo_flood: Z('boss_drowned_oracle_tide', 1.5, BIG), geyser: Z('boss_drowned_oracle_geyser', 0.07, { run: [-1, 0.01] }),
  echo_hammer: Z('boss_ash_tyrant_hammer', 0.12, BIG), lava_fissure: Z('boss_ash_tyrant_fissure', 0.3), hunting_fissure: Z('boss_ash_tyrant_fissure', 0.15, { db: -4, run: [-0.3, 0.02] }), lava_flood: Z('boss_ash_tyrant_fissure', 0.4, { ...BIG, db: 3 }),
  eclipse_burst: Z('eclipse_blast', 0.15, { db: -5 }), eclipse_void: Z('eclipse_blast', 0.5, { ...BIG, db: -4, rate: 0.8 }), eclipse_ring: Z('fg_ring', 0.2, { db: -3 }), heart_ring: Z('eh_nova2', 0.2, { db: -2 }), heart_counter_ring: Z('eh_nova2', 0.2, { db: -2, rate: 1.12 }), echo_stag_lane: Z('ab_hs_charge', 0.4, { db: -2 }),
  volatile: Z('ex_small', 0.1, { rate: 0.8, plus: 'imp_fire' }), fire_burst: Z('ex_small', 0.1, { db: -3 }), firebomb: Z('ex_small', 0.1, { plus: 'imp_fire' }), ember_burst: Z('imp_fire', 0.1, { db: 5 }), forge_embers: Z('imp_fire', 0.1, { db: 3 }), ember_pool: Z('imp_fire', 0.15, { db: -2 }), echo_embers: Z('imp_fire', 0.15, { db: -4 }), ash_ring: Z('imp_fire', 0.2, { db: 7 }),
  frost_echo: Z('ar_frost_echo', 0.1), frostflask: Z('imp_ice', 0.1, { db: 5 }), ice_burst: Z('imp_ice', 0.1, { db: 4 }), mirror_burst: Z('imp_ice', 0.1, { db: 7 }), cold_spring: Z('imp_ice', 0.2, { db: 2 }),
  hex: Z('imp_dark', 0.1, { db: 3 }), rift: Z('imp_dark', 0.08, { db: 8, rate: 0.85, run: [-1, 0] }), void_rift_line: Z('imp_dark', 0.08, { db: 8, run: [-0.5, 0.01] }), fold_exit: Z('imp_dark', 0.1, { db: 8 }), void_thorn: Z('imp_dark', 0.08, { db: 6, run: [-0.5, 0.02] }), shadow_pool: Z('imp_dark', 0.08, { db: 7, rate: 0.85, run: [-1, 0] }), fold_scar: Z('imp_dark', 0.1, { db: 2, rate: 0.8 }), crystal_mine: Z('imp_arcane', 0.1, { db: 5 }),
  smoke: Z('sp_smoke_burst', 0.1),
};
/** Schleife je Zone, solange sie wirkt. Wände in Bewegung (`zl_roll`) klingen schon kurz vorher. */
export const ZONE_LOOP: Record<string, string> = {
  fire_pool: 'zl_fire', ember_pool: 'zl_fire', burning_ground: 'zl_fire', flame_circle: 'zl_fire', fire_trail: 'zl_fire', lava_fissure: 'zl_fire', hunting_fissure: 'zl_fire', echo_embers: 'zl_fire', wrath_aura: 'zl_fire',
  poison_pool: 'zl_poison', venom_wake: 'zl_poison', plague_pool: 'zl_poison', blizzard: 'zl_frost', ice_ground: 'zl_frost', frost_field: 'zl_frost', frost_trail: 'zl_frost', cold_spring: 'zl_frost',
  shadow_pool: 'zl_dark', smoke: 'zl_dark', shade_mist: 'zl_dark', judgement_mark: 'zl_dark', eclipse_void: 'zl_dark', fold_scar: 'zl_dark', wandering_void: 'zl_dark', void_rift: 'zl_dark',
  bulwark: 'zl_ward', warding_banner: 'zl_ward', soul_well: 'zl_ward', safe_bubble: 'zl_ward', protect_field: 'zl_ward', void_beam: 'zl_beam', gaze_beam: 'zl_beam', tidal_wave: 'zl_roll', lava_flood: 'zl_roll', ground_wave: 'zl_roll', eclipse_wave: 'zl_roll', echo_wave: 'zl_roll', echo_flood: 'zl_roll',
};
/** Höchstens so viele Zonenschleifen, auf dem Handy eine weniger; Strahlen dürfen zu zweit sein */ const MANY = 4, BEAMS = 2;
/** Fluten sind eine Wand aus vielen Bahnen: ein Klang je Wand und Richtung in so vielen s */ const WALLS = new Set(['tidal_wave', 'echo_flood']), WALL = 6;
/** So nah hat ein gegnerischer Einschlag Vorrang vor Beiwerk, m */ const NEAR = 10; /** So lange nach dem letzten Glied zählt eine Kette weiter, s */ const CHAIN = 0.6, LINKS = 6;
/** Vergangenes klingt nach: Klang, wenn eine Zone endet */ const PARTING: Record<string, Impact> = { echo_stag_lane: Z('imp_soul', 0.1, { db: 4 }) };
/** So weit trägt der Rand einer Zone in m */ const HEARD = 14, FADE = 0.3, EARLY = 0.5;
/** Gegnerischer Boden ist wichtiger als eigener */ const FOE = 3;

interface Seen { zone: Zone; x: number; z: number; left: number }
/** Nächster Punkt einer Zone zum Helden; steht er darin, ist es sein eigener Ort. */
export function nearest(z: Zone, p: Point & { radius?: number }): { at: Point; gap: number } { const at = { x: 0, z: 0 }, gap = nearestTo(z, p, at); return { at, gap }; }
/** Dasselbe ohne neue Objekte, für den Bildtakt: schreibt den Ort nach `out`, liefert den Abstand */
function nearestTo(z: Zone, p: Point & { radius?: number }, out: Point): number {
  const s = z.shape, fx = Math.sin(z.rot), fz = Math.cos(z.rot), dx = p.x - z.x, dz = p.z - z.z;
  if (shapeHits(s, z.x, z.z, z.rot, p.x, p.z, p.radius ?? 0)) { out.x = p.x; out.z = p.z; return 0; }
  if (s.k === 'rect') { const f = Math.max(s.offset ?? 0, Math.min((s.offset ?? 0) + s.l, dx * fx + dz * fz)), q = Math.max(-s.w / 2, Math.min(s.w / 2, dx * fz - dz * fx)); out.x = z.x + fx * f + fz * q; out.z = z.z + fz * f - fx * q; }
  else { const o = s.k === 'circle' ? s.offset ?? 0 : 0, cx = z.x + fx * o, cz = z.z + fz * o, d = Math.hypot(p.x - cx, p.z - cz) || 1, r = s.k === 'ring' && d < s.inner ? s.inner : Math.min(d, s.r); out.x = cx + ((p.x - cx) / d) * r; out.z = cz + ((p.z - cz) / d) * r; }
  return Math.hypot(out.x - p.x, out.z - p.z);
}

/** Einschläge und Schleifen der Zonen, gelesen am Zustand: So klingt es auch beim Koop-Gast. */
export class ZoneWatch {
  private waiting = new Map<number, Seen>(); private known = new Set<number>(); private alive = new Set<number>(); private time = 0; private chains = new Map<string, { at: number; n: number }>(); private leaving = new Map<number, Zone>();
  reset() { this.waiting.clear(); this.known.clear(); this.chains.clear(); this.leaving.clear(); }
  update(s: Scene, desk: Desk) {
    const { zones, time } = s.g.state, dt = Math.max(0, time - this.time), { alive } = this; alive.clear(); this.time = time;
    for (const z of zones ?? []) {
      if (!ZONE_SOUND[z.look]) continue; alive.add(z.id); if (PARTING[z.look]) this.leaving.set(z.id, z); const left = z.arm - z.t;
      if (left > 0) { const w = this.waiting.get(z.id); if (w) { w.x = z.x; w.z = z.z; w.left = left; } else this.waiting.set(z.id, { zone: z, x: z.x, z: z.z, left }); this.known.add(z.id); }
      else if (this.waiting.delete(z.id) || (z.arm <= 0 && z.t < 0.2 && !this.known.has(z.id))) { this.known.add(z.id); this.hit(z, z, s, desk); }
    }
    // Kurzlebiges verschwindet im selben Schritt, in dem es zuschlägt; dann entscheidet die Restzeit. Sonst wurde es abgebrochen.
    if (this.waiting.size) for (const [id, w] of this.waiting) if (!alive.has(id)) { this.waiting.delete(id); if (w.left <= dt + 0.04) this.hit(w.zone, w, s, desk); }
    if (this.leaving.size) for (const [id, z] of this.leaving) if (!alive.has(id)) { this.leaving.delete(id); if (z.t >= z.arm) this.hit(z, z.shape.k === 'rect' ? { x: z.x + Math.sin(z.rot) * z.shape.l, z: z.z + Math.cos(z.rot) * z.shape.l } : z, s, desk, PARTING[z.look]); }
    if (this.known.size > 300) for (const id of this.known) if (!alive.has(id)) this.known.delete(id);
    this.sustain(s, desk);
  }
  private owner(z: Zone, s: Scene): Actor | undefined { return s.g.state.actors.find((a) => a.id === z.ownerId); }
  private hit(z: Zone, at: Point, s: Scene, desk: Desk, d: Impact = ZONE_SOUND[z.look]!) {
    const own = z.ownerId === s.me?.id, bus = z.team === 'heroes' ? (own ? 'own' : 'ally') : this.owner(z, s)?.boss ? 'boss' : 'foe', p = { x: at.x, z: at.z }, near = z.team === 'foes' && !!s.me && Math.hypot(p.x - s.me.x, p.z - s.me.z) < NEAR, prio = own || near ? PRIO.own : d.prio ?? PRIO.normal, wall = WALLS.has(z.look), key = wall ? `zone:${d.name}:${Math.round(z.rot * 4)}` : `zone:${d.name}`, every = wall ? WALL : d.every;
    let n = 0; if (d.run) { const c = this.chains.get(z.look), { time } = this; if (!c) this.chains.set(z.look, { at: time, n: 0 }); else if (time - c.at >= every) { n = c.n = time - c.at < CHAIN ? Math.min(LINKS, c.n + 1) : 0; c.at = time; } else return; }
    const db = (d.db ?? 0) + (bus === 'ally' ? -5 : 0) + n * (d.run?.[0] ?? 0), rate = n && d.run![1] ? (d.rate ?? 1) * (1 + n * d.run![1]) : d.rate;
    desk.play({ name: d.name, bus, prio, at: p, db, rate, limits: [{ key, every }] }); if (d.plus) desk.play({ name: d.plus, bus, prio: PRIO.back, at: p, db: db + 2, limits: [{ key: `zone:${d.plus}+`, every: d.every }] });
  }
  /** Je Klang nur die nächste Zone: Drei Glutfelder nebeneinander sind ein Feuer. Vorrang: ich stehe darin, näher, größer. */
  private best: Ring[] = []; private rings = new Map<string, Ring>(); private spot: Point = { x: 0, z: 0 };
  private sustain(s: Scene, desk: Desk) {
    const me = s.me, { best, spot } = this; best.length = 0; if (!me) return;
    for (const z of s.g.state.zones ?? []) {
      const name = ZONE_LOOP[z.look]; if (!name || z.t < z.arm - (name === 'zl_roll' ? EARLY : 0) || z.t > z.arm + z.life - 0.05) continue; const gap = nearestTo(z, me, spot); if (gap > HEARD) continue;
      /* je Flutwand eine Schleife */ let id = WALLS.has(z.look) ? `${name}:${Math.round(z.rot * 4)}` : name, b = this.taken(id); if (name === 'zl_beam') for (let i = 1; i < BEAMS && b && b.zone !== z.id; i++) b = this.taken((id = `${name}${i + 1}`));
      if (b && !(gap < b.gap || (gap === b.gap && z.team === 'foes' && !b.foe))) continue; if (!b) best.push((b = this.ring(id, name)));
      b.zone = z.id; b.foe = z.team === 'foes'; b.gap = gap; b.rank = gap - reach(z); b.at.x = spot.x; b.at.z = spot.z; b.cue.bus = b.foe ? 'foe' : z.ownerId === me.id ? 'own' : 'ally'; b.cue.db = b.foe ? FOE : 0;
    }
    if (best.length > 1) best.sort(nearer); const n = Math.min(best.length, s.phone ? MANY - 1 : MANY); for (let i = 0; i < n; i++) desk.loop(best[i]!.id, best[i]!.cue);
  }
  private taken(id: string): Ring | undefined { for (const b of this.best) if (b.key === id) return b; return undefined; }
  /** Je Schleife ein Wunsch, der nur nachgeführt wird: Im Kampf laufen sie in jedem Bild. */
  private ring(key: string, name: string): Ring {
    let r = this.rings.get(key); if (!r) { const at = { x: 0, z: 0 }; this.rings.set(key, (r = { key, id: `zone:${key}`, zone: 0, foe: false, gap: 0, rank: 0, at, cue: { name, bus: 'foe', at, range: HEARD + 2, db: 0, fade: FADE, send: 0.2 } })); } return r;
  }
}
interface Ring { key: string; id: string; zone: number; foe: boolean; gap: number; rank: number; at: Point; cue: LoopCue }
const nearer = (a: Ring, b: Ring) => a.rank - b.rank;
/** Größe zählt beim Vorrang wie bis zu 1,5 m Nähe */ const reach = (z: Zone) => Math.min(1.5, (z.shape.k === 'rect' ? Math.max(z.shape.l, z.shape.w) : z.shape.r) * 0.2);
