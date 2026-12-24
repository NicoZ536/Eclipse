import { HUNT_LAID } from './hunts';
import { LIGHT_HIT, LIGHT_LAID, LIGHT_LOOP } from './light';
import { CHAIN_LAID } from './chain';
import { MORNING_LAID, MORNING_ZONE } from './morning';
import { UNDER_LAID } from './undercity';
import { WINTER_LAID } from './winter';
import { SEA_HIT, SEA_LAID, SEA_LOOP } from './sea';
import type { Actor, Zone } from '../contracts/sim';
import { shapeHits } from '../sim/combat/shapes';
import { PRIO, type Desk, type LoopCue, type Point, type Prio, type Scene } from './desk';
import { STAGE_LAID, STAGE_ZONE, ownZones } from './stages';

/** Einschlag: Klang in dem Augenblick, in dem eine Zone scharf wird. `every`: gleiche Zonen zusammen höchstens so oft (Wellen, Reihen, Ringe) */
interface Impact { name: string; db?: number; rate?: number; prio?: Prio; every: number; /** Beiklang */ plus?: string; /** Kette rasch folgender Zonen: dB und Ratenschritt je weiterem Glied */ run?: [db: number, rate: number]; /** Der Mindestabstand gilt je Richtung */ lane?: boolean; /** Lange Reihe: rückt auch aus der Nähe nicht auf, damit sie keine Ansage verdrängt */ soft?: boolean }
const Z = (name: string, every: number, o: Omit<Impact, 'name' | 'every'> = {}): Impact => ({ name, every, ...o }), BIG = { prio: PRIO.own };
/** Nicht genannte Zonen bleiben still oder melden sich über Schleife, Fähigkeit oder eigenes fx. */
export const ZONE_SOUND: Record<string, Impact> = {
  ...Object.fromEntries(Object.entries(MORNING_ZONE).map(([k, [n, every, db, rate]]) => [k, Z(n, every, { db, rate })])),
  ash_meteor: Z('meteor_impact', 0.08, { ...BIG, db: -2, run: [-0.5, 0.01] }), lightning_strike: Z('lightning_strike', 0.06, { ...BIG, run: [-1, 0] }), sky_tear: Z('lightning_strike', 0.1, BIG), boulder: Z('wall_crash', 0.1, { ...BIG, db: -2 }), meteor: Z('ar_star_hit', 0.08, BIG),
  quake: Z('slam', 0.1), hoof_ring: Z('slam', 0.1, { db: -3 }), leap_landing: Z('at_land', 0.5, BIG), echo_shockring: Z('slam', 0.15, { db: -5 }),
  antler_roots: Z('boss_hollow_stag_roots', 0.12, { run: [-1, 0.02] }), thorn_ring: Z('hs_ring_shut', 0.5, { prio: PRIO.key }), thorn_trail: Z('hs_thorn_ripe', 0.18, { soft: true }), tidal_wave: Z('boss_drowned_oracle_tide', 1.5, BIG), echo_flood: Z('boss_drowned_oracle_tide', 1.5, BIG), geyser: Z('boss_drowned_oracle_geyser', 0.07, { run: [-1, 0.01] }),
  echo_hammer: Z('boss_ash_tyrant_hammer', 0.12, BIG), lava_fissure: Z('boss_ash_tyrant_fissure', 0.3), hunting_fissure: Z('boss_ash_tyrant_fissure', 0.15, { db: -4, run: [-0.3, 0.02] }), lava_flood: Z('boss_ash_tyrant_fissure', 0.4, { ...BIG, db: 3 }),
  eclipse_burst: Z('eclipse_blast', 0.15, { db: -5 }), eclipse_void: Z('eclipse_blast', 0.5, { ...BIG, db: -4, rate: 0.8 }), eclipse_ring: Z('fg_ring', 0.2, { db: -3 }), heart_ring: Z('eh_nova2', 0.2, { db: -2 }), heart_counter_ring: Z('eh_nova2', 0.2, { db: -2, rate: 1.12 }), echo_stag_lane: Z('ab_hs_charge', 0.4, { db: -2 }),
  /* Platten einer Bodenwelle: alle Bahnen zusammen, eine nach der anderen */ ground_wave: Z('fg_slab', 0.18, { soft: true, run: [-0.3, 0] }), echo_wave: Z('fg_slab', 0.22, { soft: true, db: -4, rate: 0.9 }), /* die Klinge läuft: ein Klang je Bahn */ eclipse_wave: Z('fg_blade_run', 0.6, { soft: true, lane: true }),
  /* Strahlen zünden */ void_beam: Z('beam_ignite', 0.5, BIG), gaze_beam: Z('beam_ignite', 0.5, { ...BIG, rate: 0.85 }), eclipse_dark: Z('eh_dark_bite', 0.5, BIG), wandering_void: Z('imp_dark', 0.3, { ...BIG, db: 6, rate: 0.75 }),
  volatile: Z('ex_small', 0.1, { rate: 0.8, plus: 'imp_fire' }), fire_burst: Z('ex_small', 0.1, { db: -3 }), firebomb: Z('ex_small', 0.1, { plus: 'imp_fire' }), ember_burst: Z('imp_fire', 0.1, { db: 5 }), forge_embers: Z('imp_fire', 0.1, { db: 3 }), ember_pool: Z('imp_fire', 0.15, { db: -2 }), fire_pool: Z('imp_fire', 0.15, { db: 1, rate: 0.9 }), echo_embers: Z('imp_fire', 0.15, { db: -4 }), ash_ring: Z('imp_fire', 0.2, { db: 7 }),
  frost_echo: Z('ar_frost_echo', 0.1), frostflask: Z('imp_ice', 0.1, { db: 5 }), ice_burst: Z('imp_ice', 0.1, { db: 4 }), mirror_burst: Z('imp_ice', 0.1, { db: 7 }),
  ice_flood: Z('boss_drowned_oracle_tide', 1.5, BIG), bucket_wave: Z('imp_ice', 0.18, { soft: true, db: 1, run: [-0.3, 0] }), plinth_ice: Z('imp_ice', 0.1, { db: 4 }), ice_hole: Z('fg_slab', 0.12, BIG), fish_net: Z('slam', 0.12, { db: -6 }),
  drop_hammer: Z('at_land', 0.12, { ...BIG, db: -2 }), chain_roll: Z('ab_hs_charge', 0.3, { db: -2 }), coal_spill: Z('imp_fire', 0.12, { db: 3 }), oil_splash: Z('imp_poison', 0.12, { db: 2, rate: 0.75 }), ...Object.fromEntries(Object.entries(LIGHT_HIT).map(([k, [n, every, db, rate]]) => [k, Z(n, every, { db, rate, soft: k === 'grave_crack' })])),
  millstone_drop: Z('at_land', 0.2, BIG), plank_burst: Z('slam', 0.18, { soft: true, db: -4, run: [-0.3, 0] }), trap: Z('slam', 0.12, { db: -9, rate: 1.4 }), pounce_landing: Z('at_land', 0.3, { ...BIG, db: -3 }),
  snuff: Z('imp_dark', 0.12, { db: 5 }), hot_wax: Z('imp_fire', 0.1, { db: 1 }), dark_ring: Z('imp_dark', 0.2, { db: 4, rate: 0.85 }), bell_toll: Z('fg_ring', 1, { ...BIG, db: 3, rate: 0.6 }), bell_ring: Z('fg_ring', 0.2, { db: -3 }), bell_weight: Z('at_land', 0.12, { ...BIG, db: -3 }),
  icicle: Z('imp_ice', 0.08, { db: 5, run: [-1, 0.01] }), ice_spikes: Z('imp_ice', 0.08, { db: 2, run: [-1, 0.02] }), frost_thread: Z('imp_ice', 0.1, { db: 0, rate: 1.25 }), ice_crack: Z('fg_slab', 0.18, { soft: true, run: [-0.3, 0] }), snow_load: Z('slam', 0.12, { db: -4 }), roof_slide: Z('at_land', 0.3, BIG), sledge_run: Z('ab_hs_charge', 0.4, { db: -2 }), lantern_ring: Z('imp_fire', 0.2, { db: 7 }), cold_spring: Z('imp_ice', 0.2, { db: 2 }),
  hex: Z('imp_dark', 0.1, { db: 3 }), rift: Z('imp_dark', 0.08, { db: 8, rate: 0.85, run: [-1, 0] }), void_rift_line: Z('eh_rift', 0.1, { run: [-0.4, 0.01] }), fold_exit: Z('imp_dark', 0.1, { db: 8 }), void_thorn: Z('imp_dark', 0.08, { db: 6, run: [-0.5, 0.02] }), shadow_pool: Z('imp_dark', 0.08, { db: 7, rate: 0.85, run: [-1, 0] }), fold_scar: Z('imp_dark', 0.1, { db: 2, rate: 0.8 }), crystal_mine: Z('imp_arcane', 0.1, { db: 5 }),
  smoke: Z('sp_smoke_burst', 0.1), arrow_rain: Z('arrow_rain', 0.3), poison_pool: Z('pool_poison', 0.25), snare: Z('co_trap_snap', 0.2), /* Fundstücke: die Falle spannt sich, der Hammer fällt leiser als die der Schmiede */ set_trap: Z('co_trap_set', 0.3, { db: -2, rate: 1.08 }), beat_hammer: Z('slam', 0.15, { db: -1, rate: 0.82, plus: 'hit_metal' }),
  // Unterstadt
  sound_ring: Z('fg_ring', 0.2, { db: -5, rate: 1.1 }), rockfall: Z('slam', 0.1, { db: -3, rate: 0.9, run: [-1, 0.02] }), lock_snap: Z('co_trap_snap', 0.12, { db: 2, rate: 0.8 }), gavel_fall: Z('at_land', 0.15, { ...BIG, db: -3, rate: 1.1 }), crowd_run: Z('ab_hs_charge', 0.4, { ...BIG, rate: 1.1 }),
  // Zwischengegner
  arrow_volley: Z('arrow_rain', 0.4), arrow_mark: Z('arrow_rain', 0.35, { db: -3, rate: 1.1 }), baptism_pool: Z('boss_drowned_oracle_geyser', 0.15, { db: -8, rate: 1.25 }), baptism_burst: Z('boss_drowned_oracle_geyser', 0.07, { run: [-1, 0.01] }), tide_ring: Z('boss_drowned_oracle_tide', 0.4, { db: -7, rate: 1.25 }),
  hot_chain: Z('imp_fire', 0.1, { db: 2, rate: 0.85, plus: 'hit_metal' }), chain_ring: Z('hit_metal', 0.4, { db: 3, rate: 0.55 }), shackle: Z('hit_metal', 0.1, { db: 2, rate: 0.7 }), chain_link: Z('wall_crash', 0.1, { db: -4, rate: 1.05 }),
  ...Object.fromEntries(Object.entries(SEA_HIT).map(([k, [n, every, db, rate]]) => [k, Z(n, every, { db, rate })])),
};
/** Klingt, sobald die Fläche daliegt */ export const LAID: Record<string, Impact> = { tide_gap: Z('do_gap', 0.6, { prio: PRIO.key }), snare: Z('co_trap_set', 0.3), stone_calm: Z('sh_gain', 1, { db: -3, rate: 0.8 }), /* der Schatten bleibt zurück */ shadow_echo: Z('imp_dark', 0.3, { db: 1, rate: 0.7 }), ...Object.fromEntries(Object.entries({ ...WINTER_LAID, ...HUNT_LAID, ...LIGHT_LAID, ...CHAIN_LAID, ...SEA_LAID, ...MORNING_LAID, ...UNDER_LAID }).map(([k, [n, every, db, rate]]) => [k, Z(n, every, { db, rate })])) };
/** Der zweite Mond eines Fundstücks nutzt das Bild der Beute, geht aber beim Ausweichen auf */ const MOON = Z('ar_ring', 0.4, { db: -7, rate: 1.2 });
/** Flächen, die dem Helden den Weg weisen: Sie weichen nicht mit dem Übrigen, wenn Gefahr droht */ const GUIDE = new Set(['tide_gap']); /** Strahlen reißen bei ihrem Ursprung ab, nicht am fernen Ende */ const BEAM = new Set(['gaze_beam', 'void_beam', 'jar_beam', 'hand_mirror']); /** Dauer schon in der Vorwarnzeit */ const RISING = new Set(['drowning_flood']);
/** Schleife je Zone, solange sie wirkt. Wände in Bewegung (`WALL_LOOP`) klingen schon kurz vorher. */
export const ZONE_LOOP: Record<string, string> = {
  ...LIGHT_LOOP,
  fire_pool: 'zl_fire', ember_pool: 'zl_fire', linn_lantern: 'zl_fire', sled_stove: 'zl_fire', coast_fire: 'zl_fire', burning_ground: 'zl_fire', flame_circle: 'zl_fire', fire_trail: 'zl_fire', lava_fissure: 'zl_fire', hot_chain: 'zl_fire', hunting_fissure: 'zl_fire', echo_embers: 'zl_fire', wrath_aura: 'zl_fire',
  poison_pool: 'zl_poison', venom_wake: 'zl_poison', plague_pool: 'zl_poison', blizzard: 'zl_frost', ice_ground: 'zl_frost', frost_field: 'zl_frost', frost_trail: 'zl_frost', smoke_fill: 'zl_dark', cold_spring: 'zl_frost',
  shadow_pool: 'zl_dark', smoke: 'zl_dark', shade_mist: 'zl_dark', judgement_mark: 'zl_dark', eclipse_void: 'zl_dark', fold_scar: 'zl_dark', wandering_void: 'zl_dark', void_rift: 'zl_dark',
  bulwark: 'zl_ward', warding_banner: 'zl_ward', soul_well: 'zl_ward', safe_bubble: 'zl_ward', protect_field: 'zl_ward', void_beam: 'zl_beam', gaze_beam: 'zl_beam', tidal_wave: 'do_wave_loop', lava_flood: 'zl_roll', echo_flood: 'do_wave_loop',
  flame_mantle: 'zl_fire', /* Sog aus Talent und Fund */ maw: 'wk_pull_loop', judgement_pull: 'wk_pull_loop', void_heart: 'wk_pull_loop', /* zieht und steigt schon, bevor es zuschlägt */ undertow: 'do_pull_loop', drowning_flood: 'do_pull_loop', /* der Weg durch die Flut */ tide_gap: 'do_gap_loop', thorn_trail: 'zl_briar', ...SEA_LOOP,
};
/** Höchstens so viele Zonenschleifen, auf dem Handy eine weniger; Strahlen dürfen zu zweit sein */ const MANY = 4, BEAMS = 2;
/** Schleifen bewegter Wände */ const WALL_LOOP = new Set(['zl_roll', 'do_wave_loop']); /** Fluten sind eine Wand aus vielen Bahnen: ein Klang je Wand und Richtung in so vielen s */ const WALLS = new Set(['tidal_wave', 'echo_flood']), WALL = 6;
/** So nah hat ein gegnerischer Einschlag Vorrang vor Beiwerk, m */ const NEAR = 10; /** So lange nach dem letzten Glied zählt eine Kette weiter, s */ const CHAIN = 0.6, LINKS = 6;
/** Vergangenes klingt nach: Klang, wenn eine Zone endet und ihr Boss noch lebt */ export const PARTING: Record<string, Impact> = { echo_stag_lane: Z('imp_soul', 0.1, { db: 4 }), /* das Wasser läuft ab */ drowning_flood: Z('do_drain', 1, BIG), /* der Strahl reißt ab */ gaze_beam: Z('beam_out', 1, { db: 1, rate: 0.9 }), void_beam: Z('beam_out', 1), /* das Licht kehrt zurück */ eclipse_dark: Z('boss_open', 1, { ...BIG, db: -4, rate: 0.7 }) };
/**
 * Was kommt, bevor es trifft: Der Klang endet auf dem Einschlag. `most`: höchstens so viele zugleich, die nächsten zuerst. `lead`: beginnt so viele s vorher und läuft durch.
 * `laid`: erklingt beim Legen. Verschwindet die Zone vorher, bricht er ab.
 */
interface Rise extends Impact { most: number; lead?: number; laid?: boolean; reverse?: boolean }
const R = (name: string, every: number, most: number, o: Omit<Rise, 'name' | 'every' | 'most'> = {}): Rise => ({ name, every, most, ...o });
export const RISE: Record<string, Rise> = {
  ash_meteor: R('at_meteor_fall', 0.2, 3), leap_landing: R('at_leap_fall', 0.5, 1, BIG), geyser: R('do_gurgle', 0.45, 2), echo_hammer: R('eh_hammer_fall', 0.4, 2), baptism_burst: R('do_gurgle', 0.45, 2, { rate: 1.1 }), thorn_ring: R('hs_ring_grow', 1, 1, BIG), thorn_trail: R('hs_thorn_ripe', 0.3, 1, { laid: true, db: -7, rate: 0.6 }),
  /* zieht sich zusammen, bevor es aufreißt */ eclipse_void: R('eclipse_blast', 1, 1, { ...BIG, db: -13, rate: 0.7, reverse: true }),
  tidal_wave: R('do_wave_go', 0.5, 2, { ...BIG, lead: 0.7 }),
};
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
  private waiting = new Map<number, Seen>(); private known = new Set<number>(); private alive = new Set<number>(); private time = 0; private chains = new Map<string, { at: number; n: number }>(); /** Wert: Zone, falls sie zuletzt wirkte; Abgebrochenes klingt nicht nach. */ private leaving = new Map<number, Zone | null>(); /** Zonen, deren Kommen schon zu hören ist oder nicht zählt; Wert: läuft bis, Weltzeit */ private rising = new Map<number, number>(); private sent = new Map<string, number>(); private fresh: Zone[] = []; private lying = new Set<number>();
  reset() { this.waiting.clear(); this.known.clear(); this.chains.clear(); this.leaving.clear(); this.rising.clear(); this.sent.clear(); this.lying.clear(); }
  update(s: Scene, desk: Desk) {
    const { zones, time } = s.g.state, { lying } = this, dt = Math.max(0, time - this.time), { alive } = this; alive.clear(); this.time = time;
    for (const z of zones ?? []) {
      const sound = !!ZONE_SOUND[z.look], parts = !!PARTING[z.look], laid = z.look === 'prey_mark' && z.element === 'arcane' ? MOON : LAID[z.look]; if (!sound && !parts && !laid) continue; alive.add(z.id); if (laid && !this.lying.has(z.id)) { this.lying.add(z.id); if (z.t < 0.3) { /* eine lange Gasse meldet sich dort, wo sie mir am nächsten ist */ if (s.me && z.shape.k === 'rect') nearestTo(z, s.me, this.spot); this.hit(z, s.me && z.shape.k === 'rect' ? this.spot : z, s, desk, laid); } } if (parts) this.leaving.set(z.id, z.t >= z.arm ? z : null); if (!sound) continue; const left = z.arm - z.t; if (left > 0 && RISE[z.look] && z.team === 'foes' && !this.rising.has(z.id)) this.fresh.push(z);
      if (left > 0) { const w = this.waiting.get(z.id); if (w) { w.x = z.x; w.z = z.z; w.left = left; } else this.waiting.set(z.id, { zone: z, x: z.x, z: z.z, left }); this.known.add(z.id); }
      else if (this.waiting.delete(z.id) || (z.arm <= 0 && z.t < 0.2 && !this.known.has(z.id))) { this.known.add(z.id); this.hit(z, z, s, desk); }
    }
    if (this.fresh.length) { this.rise(s, desk); this.fresh.length = 0; } if (this.rising.size) for (const [id, until] of this.rising) if (!alive.has(id)) { this.rising.delete(id); if (until - time > 0.06) desk.stop(`rise:${id}`, 0.06); }
    // Kurzlebiges verschwindet im selben Schritt, in dem es zuschlägt; dann entscheidet die Restzeit. Sonst wurde es abgebrochen.
    if (this.waiting.size) for (const [id, w] of this.waiting) if (!alive.has(id)) { this.waiting.delete(id); if (w.left <= dt + 0.04) this.hit(w.zone, w, s, desk); }
    if (this.leaving.size) for (const [id, z] of this.leaving) if (!alive.has(id)) { this.leaving.delete(id); if (z && !gone(this.owner(z, s))) this.hit(z, z.shape.k === 'rect' && !BEAM.has(z.look) ? { x: z.x + Math.sin(z.rot) * z.shape.l, z: z.z + Math.cos(z.rot) * z.shape.l } : z, s, desk, PARTING[z.look]); }
    if (this.known.size > 300) for (const id of this.known) if (!alive.has(id)) this.known.delete(id); if (lying.size > 60) for (const id of lying) if (!alive.has(id)) lying.delete(id);
    this.sustain(s, desk);
  }
  /** Bestellt, was im Kommen ist. Wer nicht drankommt, bleibt stumm: Gleiches daneben ist schon zu hören. */
  private rise(s: Scene, desk: Desk) {
    const me = s.me, gap = (z: Zone) => (me ? Math.hypot(z.x - me.x, z.z - me.z) : 0); if (this.fresh.length > 1) this.fresh.sort((a, b) => gap(a) - gap(b));
    for (const z of this.fresh) {
      const d = RISE[z.look]!, left = z.arm - z.t; if (d.lead && left > d.lead) continue; this.rising.set(z.id, 0); if (d.laid && z.t > 0.3) continue; const wall = WALLS.has(z.look), key = `${d.name}${wall ? Math.round(z.rot * 4) : ''}`, { time } = this;
      if (time - (this.sent.get(key) ?? -9) < (wall ? WALL : d.every)) continue; let n = 0; for (const [id, until] of this.rising) if (until > time && this.looks.get(id) === z.look) n++; if (n >= d.most) continue;
      this.sent.set(key, time); this.looks.set(z.id, z.look); this.rising.set(z.id, time + left); if (me && wall) nearestTo(z, me, this.spot); const at = wall && me ? { x: this.spot.x, z: this.spot.z } : { x: z.x, z: z.z };
      desk.play({ name: d.name, bus: this.owner(z, s)?.boss ? 'boss' : 'foe', prio: d.prio ?? PRIO.normal, at, far: true, db: d.db, rate: d.rate, reverse: d.reverse, id: `rise:${z.id}`, end: d.laid || d.lead ? undefined : left, limits: FLAT });
    }
    if (this.looks.size > 60) for (const id of this.looks.keys()) if (!this.alive.has(id)) this.looks.delete(id);
  }
  private looks = new Map<number, string>();
  private owner(z: Zone, s: Scene): Actor | undefined { return s.g.state.actors.find((a) => a.id === z.ownerId); }
  private hit(z: Zone, at: Point, s: Scene, desk: Desk, d: Impact | undefined = ZONE_SOUND[z.look]) {
    if (!d) return; // die Zone hat inzwischen ihr Aussehen gewechselt, etwa eine zugeschnappte Falle
    const own = z.ownerId === s.me?.id || GUIDE.has(z.look), bus = z.team === 'heroes' ? (own ? 'own' : 'ally') : this.owner(z, s)?.boss ? 'boss' : 'foe', p = { x: at.x, z: at.z }, near = z.team === 'foes' && !!s.me && Math.hypot(p.x - s.me.x, p.z - s.me.z) < NEAR, prio = own || (near && !d.soft) ? (Math.max(PRIO.own, d.prio ?? 0) as Prio) : d.prio ?? PRIO.normal, wall = WALLS.has(z.look), key = wall || d.lane ? `zone:${d.name}:${Math.round(z.rot * 4)}` : `zone:${d.name}`, every = wall ? WALL : d.every;
    let n = 0; if (d.run) { const c = this.chains.get(z.look), { time } = this; if (!c) this.chains.set(z.look, { at: time, n: 0 }); else if (time - c.at >= every) { n = c.n = time - c.at < CHAIN ? Math.min(LINKS, c.n + 1) : 0; c.at = time; } else return; }
    const db = (d.db ?? 0) + (bus === 'ally' ? -5 : 0) + n * (d.run?.[0] ?? 0), rate = n && d.run![1] ? (d.rate ?? 1) * (1 + n * d.run![1]) : d.rate;
    desk.play({ name: d.name, bus, prio, at: p, db, rate, limits: [{ key, every }] }); if (d.plus) desk.play({ name: d.plus, bus, prio: PRIO.back, at: p, db: db + 2, limits: [{ key: `zone:${d.plus}+`, every: d.every }] });
  }
  /** Je Klang nur die nächste Zone: Drei Glutfelder nebeneinander sind ein Feuer. Vorrang: ich stehe darin, näher, größer. */
  private best: Ring[] = []; private rings = new Map<string, Ring>(); private spot: Point = { x: 0, z: 0 };
  private sustain(s: Scene, desk: Desk) {
    const me = s.me, { best, spot } = this; best.length = 0; if (!me) return;
    for (const z of s.g.state.zones ?? []) {
      const name = ZONE_LOOP[z.look]; if (!name || (z.t < z.arm - (WALL_LOOP.has(name) ? EARLY : 0) && !RISING.has(z.look)) || z.t > z.arm + z.life - 0.05) continue; const gap = nearestTo(z, me, spot); if (gap > HEARD) continue;
      /* je Flutwand eine Schleife */ let id = WALLS.has(z.look) ? `${name}:${Math.round(z.rot * 4)}` : name, b = this.taken(id); if (name === 'zl_beam') for (let i = 1; i < BEAMS && b && b.zone !== z.id; i++) b = this.taken((id = `${name}${i + 1}`));
      if (b && !(gap < b.gap || (gap === b.gap && z.team === 'foes' && !b.foe))) continue; if (!b) best.push((b = this.ring(id, name)));
      b.zone = z.id; b.foe = z.team === 'foes'; b.gap = gap; b.rank = gap - reach(z) - (GUIDE.has(z.look) ? 6 : 0); b.at.x = spot.x; b.at.z = spot.z; b.cue.bus = b.foe ? 'foe' : z.ownerId === me.id || GUIDE.has(z.look) ? 'own' : 'ally'; b.cue.db = b.foe ? FOE : 0;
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
const FLAT: never[] = [], /** Mit seinem Herrn endet auch, was nachklänge. */ gone = (a: Actor | undefined) => !a || a.dead;
const nearer = (a: Ring, b: Ring) => a.rank - b.rank;
/** Größe zählt beim Vorrang wie bis zu 1,5 m Nähe */ const reach = (z: Zone) => Math.min(1.5, (z.shape.k === 'rect' ? Math.max(z.shape.l, z.shape.w) : z.shape.r) * 0.2);
// Etappen: eigene Klänge statt der Leihgaben (stages.ts)
ownZones(ZONE_SOUND, STAGE_ZONE); ownZones(LAID, STAGE_LAID);
