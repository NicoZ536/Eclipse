/** Zeichenfläche des Kartengenerators: Zellen carven, Boden malen, Requisiten mit Rücksicht auf Wege platzieren. */
import { exact } from '../../../core/exact';
import { GROUND, SOLID } from '../../../contracts/ids';
import type { PropKind } from '../../../contracts/ids';
import type { Gate, Interactable, InteractableKind, LightPlacement, PropPlacement } from '../../../contracts/sim';
import { clamp, smoothstep, hypot } from '../../../core/math';
import { Rng, hash2 } from '../../../core/rng';

/** Vorzeichenbehafteter Abstand: innen negativ. */
export type Sdf = (x: number, z: number) => number;
export interface Pt { x: number; z: number }

export const sdCircle = (cx: number, cz: number, r: number): Sdf => (x, z) => hypot(x - cx, z - cz) - r;
export const sdEllipse = (cx: number, cz: number, rx: number, rz: number, rot = 0): Sdf => {
  const c = exact.cos(rot), s = exact.sin(rot), m = Math.min(rx, rz);
  return (x, z) => { const dx = x - cx, dz = z - cz; return (hypot((dx * c - dz * s) / rx, (dx * s + dz * c) / rz) - 1) * m; };
};
/** Gedrehtes Rechteck mit halben Maßen; `cut` schrägt die Ecken ab. */
export const sdBox = (cx: number, cz: number, hw: number, hd: number, rot = 0, cut = 0): Sdf => {
  const c = exact.cos(rot), s = exact.sin(rot);
  return (x, z) => {
    const dx = x - cx, dz = z - cz, ax = Math.abs(dx * c - dz * s), az = Math.abs(dx * s + dz * c);
    return Math.max(ax - hw, az - hd, cut ? (ax + az - (hw + hd - cut)) * 0.7071 : -Infinity);
  };
};

/** Spielart ab hier: dieselbe Requisite ohne Schnee und Eis (Einrichtung der Orte hinter vereisten Türen). Teilbar durch 2 bis 6, damit Körper und Modell zusammenbleiben. */
export const THAWED = 1020;
/** Requisiten, die von Haus aus Schnee oder Eis tragen */
export const ICED = new Set<string>(['millstone', 'gearwork', 'pelt_rack', 'hearth', 'archive_shelf', 'lectern', 'book_pile', 'bell_frame', 'bath_stove', 'pipes', 'bath_tub', 'boat_wreck', 'net_rack', 'mooring', 'chain_link', 'drop_hammer', 'cold_forge', 'charcoal_kiln', 'bellows', 'firewood', 'child_bed', 'sledge']);
/** Kollisionsradius (bei scale 1) und Platzbedarf der Requisiten. */
export const COLLIDE: Partial<Record<PropKind, number>> = {
  thorns: 0.55, tree_dead: 0.4, tree_pine: 0.45, tree_twisted: 0.55, tree_giant: 2, stump: 0.5, log: 0.7, rock: 0.55, rock_large: 1.4, coral: 0.5,
  pillar: 0.6, pillar_broken: 0.6, wall_ruin: 0.9, statue: 0.8, statue_broken: 0.8, statue_giant: 2.4, obelisk: 0.7, rubble: 0.6,
  gravestone: 0.35, coffin: 0.7, altar: 0.9, well: 1.1, fence: 0.3, gatehouse: 2.2, tower_ruin: 2.6, house_ruin: 2.8, bridge_rail: 0,
  tent: 1.3, crate: 0.5, barrel: 0.4, cart: 1.1, sled: 1, banner: 0.2, banner_torn: 0.2, cage: 0.8, weapon_rack: 0.6, bookshelf: 0.8, table: 0.8, urn: 0.25,
  campfire: 0.7, torch: 0.2, brazier: 0.4, lantern: 0.2, crystal_blue: 0.5, crystal_violet: 0.5, rune_stone: 0.5, monolith: 1.1, chain_pillar: 0.8, eclipse_shard: 0.7,
  lava_vent: 0.7, charred_tree: 0.4, obsidian: 0.7, giant_ribs: 1, forge_ruin: 2.4, anvil: 0.42,
  ore_cart: 0.95, crane: 0.9, chimney: 1.25, glass_kiln: 2.15, glass_orbs: 0.95, coal_heap: 1.75, toll_bar: 0.6, roof_buried: 2.3, sun_link: 1.7, trip_hammer: 1.4, giant_skull: 2.8, fire_bowl: 2, telescope: 1.4, cask: 1.6,
  ice_spire: 0.6, snow_drift: 0.8, sledge: 1.1, frozen_traveler: 0.45, frozen_fountain: 2.2, firewood: 0.8, child_bed: 0.9,
  lighthouse: 3.2, wind_stone: 1.2, dune_tent: 1.4, blind_mirror: 0.6, buried_colossus: 2.2, brass_lamp: 0.25, drafting_table: 0.8, sand_drift: 0.8, dead_palm: 0.4,
  millstone: 1.3, gearwork: 1, cogwheel: 0.5, flour_sacks: 0.9, pelt_rack: 0.9, hearth: 1.2, archive_shelf: 0.8, lectern: 0.5, book_pile: 0.7, bell_frame: 1.6, bell_rope: 0.6, bath_stove: 1.1, pipes: 0.8, bath_tub: 0.95,
  boat_wreck: 1.4, net_rack: 0.9, mooring: 0.4, chain_link: 1, drop_hammer: 1.5, cold_forge: 1.3, charcoal_kiln: 1.7, bellows: 0.8,
  ship_rib: 0.7, mast: 0.5, ship_stern: 3, figurehead: 0.8, anchor: 0.8, stilt_hut: 2.6, fish_rack: 0.9, smoke_hut: 1.8, buoy: 0.6, driftwood: 0.7, giant_clam: 0.95, sea_stack: 1.5, bell_tower: 2.4, sail_tent: 1.4,
  /* Land im Morgen; durch Weizen und Beete geht man hindurch */ cloth_line: 1, haystack: 1.1, apple_tree: 0.35, farmhouse: 3.3, garden_bench: 0.7, loom: 1, long_table: 1.3, greenhouse_wall: 1.2, sundial: 0.55, swing: 0.3, beehive: 0.45,
  cellar_door: 1.7, prop_beam: 0.9, bunk: 0.95, candle_wall: 0.8, chalk_wall: 0.9, dug_earth: 0.8,
  /* Wahrzeichen */ printing_press: 1.3, wine_press: 1.3, kettledrums: 1.4, judge_seat: 1.7, portcullis: 1.6, palanquin: 1.4, gallows: 1.7, coal_tower: 1.9, salt_hill: 2, donkey: 0.8, tower_door: 2.2, ship_hull: 1.9, veiled_mirror: 0.6,
  bread_oven: 1.2, memorial_stone: 0.7, grand_lectern: 1, scarecrow_post: 0.3, coach: 1.6, toy_dog: 0.45, hammock: 1.3, great_nail: 1.5, cargo_basket: 1.2, trapdoor: 1.4,
  path_altar: 1.5, b_smithy: 3.4, b_archive: 3.6, b_sanctuary: 3.6, b_market: 3, b_portal: 2.2,
};

/** Durchgehbares: braucht beim Aufstellen keinen Platz, an Pfeilern und Palisade stößt man trotzdem an (Formen in data/colliders). */
export const OPENWORK: Partial<Record<PropKind, number>> = { arch: 0.5, arch_broken: 0.5, sun_gate: 0.5, b_training: 0.5, stage_arch: 0.5, toll_gate: 0.5, dome_ribs: 0.5 };

/**
 * Festes ohne eigenen Platzbedarf: Szenen dürfen es dicht an anderes stellen, aber es sieht nach Hindernis aus und hält deshalb auf (`firm` in gen/validate). Halbmesser bei scale 1, die Form steht in data/colliders.
 * Wäsche, Lampen und Wimpel auf dünnen Pfosten, Hühner und Flaches bleiben durchlässig.
 */
export const LATE_BODY: Partial<Record<PropKind, number>> = { sacks: 0.6, woodpile: 0.8, blocks: 0.8, boat: 1.1, easel: 0.5, feast: 0.9, nets: 0.8, stairs: 1.35, rift: 1.1 };

export const LIGHT: Partial<Record<PropKind, Omit<LightPlacement, 'x' | 'z'>>> = {
  path_altar: { y: 1.4, color: '#ffd58a', intensity: 9, range: 7, flicker: 0.12 },
  campfire: { y: 1, color: '#ff9446', intensity: 26, range: 13, flicker: 0.35 }, torch: { y: 1.9, color: '#ffa04e', intensity: 13, range: 9, flicker: 0.3 },
  brazier: { y: 1.3, color: '#ff8a3c', intensity: 18, range: 11, flicker: 0.3 }, lantern: { y: 1.7, color: '#ffc46a', intensity: 10, range: 8, flicker: 0.1 },
  candles: { y: 0.6, color: '#ffbf70', intensity: 5, range: 5, flicker: 0.2 }, mushroom_glow: { y: 0.5, color: '#4fd8e8', intensity: 6, range: 6, flicker: 0.05 },
  crystal_blue: { y: 1, color: '#58b8ff', intensity: 10, range: 8, flicker: 0.05 }, crystal_violet: { y: 1, color: '#b06bff', intensity: 10, range: 8, flicker: 0.05 },
  eclipse_shard: { y: 1.4, color: '#c04bff', intensity: 13, range: 9, flicker: 0.12 }, rift: { y: 1.4, color: '#a53cff', intensity: 16, range: 10, flicker: 0.25 },
  lava_vent: { y: 0.6, color: '#ff5a1e', intensity: 14, range: 9, flicker: 0.25 }, forge_ruin: { y: 1.4, color: '#ff6a22', intensity: 20, range: 12, flicker: 0.25 },
  chimney: { y: 1.2, color: '#ff6a22', intensity: 10, range: 8, flicker: 0.25 }, glass_kiln: { y: 1.4, color: '#ff8a3c', intensity: 22, range: 13, flicker: 0.2 }, sun_link: { y: 0.9, color: '#ff7a24', intensity: 12, range: 9, flicker: 0.15 }, fire_bowl: { y: 2.4, color: '#ff8a3c', intensity: 30, range: 16, flicker: 0.3 },
  candle_wall: { y: 1.3, color: '#ffbf70', intensity: 9, range: 7, flicker: 0.2 },
  ice_spire: { y: 1.2, color: '#8fd8ff', intensity: 8, range: 7, flicker: 0.04 }, frozen_fountain: { y: 1.6, color: '#8fd8ff', intensity: 14, range: 11, flicker: 0.04 },
  brass_lamp: { y: 1.8, color: '#ffc062', intensity: 15, range: 8.5, flicker: 0.12 }, lighthouse: { y: 6, color: '#ffe2ae', intensity: 30, range: 16, flicker: 0.02 },
};

/** Richtung zum oberen Bildrand. Die Kamera blickt immer entlang (-x, -z); vorn im Bild liegt (+x, +z). */
export const BACK = exact.atan2(-1, -1);
/** Hohes vorn im Raum würde die Bühne verdecken: Dort steht stattdessen die niedrige Fassung (null = nichts). */
export const LOW: Partial<Record<PropKind, PropKind | null>> = {
  tree_dead: 'stump', tree_pine: 'bush', tree_twisted: 'roots', tree_giant: 'roots', charred_tree: 'log', pillar: 'pillar_broken', statue: 'statue_broken', statue_giant: 'rubble', obelisk: 'rune_stone', monolith: 'rune_stone',
  house_ruin: 'rubble', tower_ruin: 'rubble', gatehouse: 'rubble', forge_ruin: 'obsidian', chain_pillar: 'rubble', giant_ribs: 'bones', chimney: 'rubble', glass_kiln: 'glass_orbs', crane: 'crate', roof_buried: 'rubble', trip_hammer: 'crate', giant_skull: 'skull_pile', toll_bar: null, fire_bowl: 'brazier', telescope: 'crate', cask: 'barrel', bookshelf: 'crate', banner: null, banner_torn: null, arch: null, arch_broken: 'rubble',
  ice_spire: 'snow_drift', frozen_fountain: 'snow_drift', child_bed: 'crate', buried_colossus: 'rubble', dune_tent: 'crate', drafting_table: 'crate', dead_palm: 'stump', /* Windsteine bleiben auch vorn hoch: Ihr Schatten ist die Regel */
  ship_rib: 'driftwood', mast: 'driftwood', ship_stern: 'driftwood', figurehead: 'shells', stilt_hut: 'fish_rack', smoke_hut: 'crate', sea_stack: 'rock', bell_tower: 'rubble', sail_tent: 'crate',
  cellar_door: 'rubble', bunk: 'crate', candle_wall: 'candles', chalk_wall: 'rubble', prop_beam: 'rubble',
  gearwork: 'flour_sacks', pelt_rack: 'crate', hearth: 'firewood', archive_shelf: 'book_pile', bell_frame: 'crate', bell_rope: null, bath_stove: 'bath_tub', pipes: 'bath_tub', net_rack: 'mooring', drop_hammer: 'crate', cold_forge: 'crate', charcoal_kiln: 'firewood',
  printing_press: 'crate', wine_press: 'barrel', kettledrums: 'crate', judge_seat: 'crate', stage_arch: null, portcullis: 'rubble', palanquin: 'crate', gallows: 'crate', coal_tower: 'coal_heap', salt_hill: 'snow_drift', toll_gate: null, dome_ribs: null, tower_door: null, ship_hull: 'driftwood', veiled_mirror: 'crate',
  grand_lectern: 'book_pile', scarecrow_post: 'fence', coach: 'crate', great_nail: 'chain_link', cargo_basket: 'crate',
  haystack: 'wheat', apple_tree: 'flower_bed', farmhouse: 'flower_bed', cloth_line: null, sun_gate: null, loom: 'garden_bench', greenhouse_wall: 'flower_bed', swing: null,
};

/** Verdeckt die Requisite, was hinter ihr liegt? */
export const isTall = (k: PropKind): boolean => k in LOW && !(k in OPENWORK);

export interface PropOpts { /** nur Körper, siehe PropPlacement */ hidden?: true; /** steht auch vorn im Raum in voller Höhe (Körper eines Ereignisses, Wahrzeichen) */ tall?: boolean; rot?: number; scale?: number; variant?: number; /** Standard: nach Art */ collide?: number; /** Licht unterdrücken oder umfärben */ light?: false | string; /** auch auf Wegen erlaubt (z. B. Torbögen) */ onLane?: boolean; /** darf in Wänden/Wasser stehen */ inSolid?: boolean }

export class MapCanvas {
  solid: Uint8Array; fill: Uint8Array; ground: Uint8Array;
  /** 1 = Laufweg, muss frei von Hindernissen bleiben */ lane: Uint8Array;
  /** Raum-ID + 1 je Zelle, 0 = keiner */ owner: Uint8Array;
  /** Wahrzeichen von Hand gebauter Räume: Sie rücken beim Aufräumen nicht, das Übrige weicht */ held?: Set<PropPlacement>;
  props: PropPlacement[] = []; lights: LightPlacement[] = [];
  interactables: Omit<Interactable, 'id' | 'progress'>[] = []; gates: Omit<Gate, 'id'>[] = [];
  /** Räume für die Bühnenregel (vorn niedrig); leer = Regel aus */ stages: (Pt & { r: number })[] = [];
  private buckets = new Map<number, PropPlacement[]>();
  private nseed: number; private roughCache: Float32Array;

  /** Um jede Plattform läuft ein Geländer (Himmelskette) */ railed = false;
  constructor(readonly w: number, readonly h: number, readonly rng: Rng, base: number, ground: number) {
    const n = w * h;
    this.solid = new Uint8Array(n).fill(1); this.fill = new Uint8Array(n).fill(base); this.ground = new Uint8Array(n).fill(ground);
    this.lane = new Uint8Array(n); this.owner = new Uint8Array(n); this.roughCache = new Float32Array(n).fill(-10); this.nseed = rng.int(1, 1 << 30);
  }

  // ------------------------------------------------------------ Rauschen
  /** Wertrauschen 0..1 mit Wellenlänge `size` Meter. */
  noise(x: number, z: number, size: number, salt = 0): number {
    const u = x / size, v = z / size, x0 = Math.floor(u), z0 = Math.floor(v), fx = smoothstep(u - x0), fz = smoothstep(v - z0);
    const left = hash2(this.nseed + salt, x0), right = hash2(this.nseed + salt, x0 + 1);
    const a = hash2(left, z0) / 4294967296, b = hash2(right, z0) / 4294967296, c = hash2(left, z0 + 1) / 4294967296, d = hash2(right, z0 + 1) / 4294967296;
    return (a + (b - a) * fx) * (1 - fz) + (c + (d - c) * fx) * fz;
  }
  /** Randrauheit je Zelle (ganzzahlige Koordinaten), zwei Oktaven, -1..1 */
  rough(x: number, z: number): number {
    const i = z * this.w + x, hit = this.roughCache[i]; if (hit !== undefined && hit > -9) return hit;
    return (this.roughCache[i] = (this.noise(x, z, 5) - 0.5) * 1.35 + (this.noise(x, z, 2.1, 7) - 0.5) * 0.65);
  }

  // ------------------------------------------------------------ Zellen
  idx(x: number, z: number) { return Math.floor(z) * this.w + Math.floor(x); }
  inside(x: number, z: number, m = 2) { return x >= m && z >= m && x < this.w - m && z < this.h - m; }
  open(x: number, z: number) { return this.inside(x, z, 0) && this.solid[this.idx(x, z)] === 0; }
  /** Ruft `fn` für jede Zelle im Umkreis auf, deren Abstand (plus Rauheit) negativ ist. */
  each(sd: Sdf, at: Pt, reach: number, rough: number, fn: (i: number, x: number, z: number, d: number) => void) {
    const x0 = Math.max(2, Math.floor(at.x - reach)), x1 = Math.min(this.w - 3, Math.ceil(at.x + reach)), z0 = Math.max(2, Math.floor(at.z - reach)), z1 = Math.min(this.h - 3, Math.ceil(at.z + reach));
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      let d = sd(cx + 0.5, cz + 0.5); if (d > rough * 1.2 + 0.01) continue;
      if (rough) d += this.rough(cx, cz) * rough;
      if (d <= 0) fn(cz * this.w + cx, cx + 0.5, cz + 0.5, d);
    }
  }
  /** Öffnet Gelände. */
  carve(sd: Sdf, at: Pt, reach: number, ground: number, rough = 0, owner = 0) {
    this.each(sd, at, reach, rough, (i) => { this.solid[i] = 0; this.fill[i] = SOLID.none; this.ground[i] = ground; if (owner) this.owner[i] = owner; });
  }
  /** Füllt Gelände wieder (Teich, Felsen, Lavabecken); Laufwege bleiben frei. */
  block(sd: Sdf, at: Pt, reach: number, fill: number, rough = 0) {
    this.each(sd, at, reach, rough, (i) => { if (this.lane[i]) return; this.solid[i] = 1; this.fill[i] = fill; });
  }
  /** Ändert die Füllung bereits blockierter Zellen. */
  tint(sd: Sdf, at: Pt, reach: number, fill: number, rough = 0) { this.each(sd, at, reach, rough, (i) => { if (this.solid[i]) this.fill[i] = fill; }); }
  /** Malt Bodenarten auf begehbare Zellen. */
  paint(sd: Sdf, at: Pt, reach: number, ground: number, rough = 0, chance = 1) {
    this.each(sd, at, reach, rough, (i, x, z) => { if (!this.solid[i] && (chance >= 1 || this.noise(x, z, 1.6, 31) < chance)) this.ground[i] = ground; });
  }
  /** Je Zelle der letzte Durchgang von `along`, der sie getroffen hat */
  private hits?: Uint32Array;
  private runs = 0;
  /** Zellen im Abstand `half` um einen Linienzug (schnell: jede Teilstrecke nur in ihrer Umgebung). */
  private along(pts: Pt[], half: number, rough: number, fn: (i: number) => void) {
    const hit = (this.hits ??= new Uint32Array(this.solid.length)), run = ++this.runs, m = half + rough * 1.2;
    for (let k = 1; k < pts.length; k++) {
      const a = pts[k - 1]!, b = pts[k]!, dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1e-6;
      const x0 = Math.max(2, Math.floor(Math.min(a.x, b.x) - m)), x1 = Math.min(this.w - 3, Math.ceil(Math.max(a.x, b.x) + m)), z0 = Math.max(2, Math.floor(Math.min(a.z, b.z) - m)), z1 = Math.min(this.h - 3, Math.ceil(Math.max(a.z, b.z) + m));
      for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
        const i = cz * this.w + cx; if (hit[i] === run) continue;
        const px = cx + 0.5 - a.x, pz = cz + 0.5 - a.z, t = clamp((px * dx + pz * dz) / l2, 0, 1), d = hypot(px - dx * t, pz - dz * t) - half;
        if (d > rough * 1.2 + 0.01 || (rough && d + this.rough(cx, cz) * rough > 0) || (!rough && d > 0)) continue;
        hit[i] = run; fn(i);
      }
    }
  }
  /** Öffnet einen Weg durch blockiertes Gelände; bereits offene Zellen behalten ihren Boden. */
  carvePath(pts: Pt[], half: number, ground: number, rough = 0) { this.along(pts, half, rough, (i) => { if (this.solid[i]) { this.solid[i] = 0; this.fill[i] = SOLID.none; this.ground[i] = ground; } }); }
  /** Malt eine Spur auf begehbaren Boden. */
  paintPath(pts: Pt[], half: number, ground: number, rough = 0) { this.along(pts, half, rough, (i) => { if (!this.solid[i]) this.ground[i] = ground; }); }
  keepPath(pts: Pt[], half: number) { this.along(pts, half, 0, (i) => { if (!this.lane[i]) this.lane[i] = 1; }); }
  keep(sd: Sdf, at: Pt, reach: number, on = 1) { this.each(sd, at, reach, 0, (i) => { this.lane[i] = on; }); }
  /** Bodenflecken über die ganze Karte: `from` -> `to`, wo das Rauschen über der Schwelle liegt. */
  speckle(from: number, to: number, size: number, threshold: number, salt: number) {
    for (let i = 0; i < this.ground.length; i++) if (!this.solid[i] && this.ground[i] === from && this.noise(i % this.w, (i / this.w) | 0, size, salt) > threshold) this.ground[i] = to;
  }

  // ------------------------------------------------------------ Requisiten
  private near(x: number, z: number) { return this.buckets.get(Math.floor(x / 6) * 1024 + Math.floor(z / 6)); }
  private index(p: PropPlacement) {
    const r = p.collide + 2.5;
    for (let bx = Math.floor((p.x - r) / 6); bx <= Math.floor((p.x + r) / 6); bx++) for (let bz = Math.floor((p.z - r) / 6); bz <= Math.floor((p.z + r) / 6); bz++) {
      const k = bx * 1024 + bz; let l = this.buckets.get(k); if (!l) this.buckets.set(k, (l = [])); l.push(p);
    }
  }
  /** Ist der Kreis frei von Wänden, Wegen und anderen Hindernissen? */
  clear(x: number, z: number, r: number, o: { lane?: boolean; solid?: boolean } = {}): boolean {
    if (!this.inside(x, z)) return false;
    for (let cz = Math.floor(z - r); cz <= Math.floor(z + r); cz++) for (let cx = Math.floor(x - r); cx <= Math.floor(x + r); cx++) {
      const i = cz * this.w + cx, nx = clamp(x, cx, cx + 1), nz = clamp(z, cz, cz + 1); if (hypot(nx - x, nz - z) >= r) continue;
      if ((!o.solid && this.solid[i]) || (!o.lane && this.lane[i])) return false;
    }
    for (const p of this.near(x, z) ?? []) if (hypot(p.x - x, p.z - z) < p.collide + r) return false;
    return true;
  }
  /** Setzt eine Requisite, sofern Platz ist. Hindernisse blockieren nie einen Weg. */
  prop(kind: PropKind, x: number, z: number, o: PropOpts = {}): PropPlacement | null {
    if (!o.tall && kind in LOW && this.isFront(x, z)) { const low = LOW[kind], scale = Math.min(1.1, o.scale ?? 1); if (!low || o.onLane) return null; /* niedrige Fassung eines Bogens läge als Schutt im Weg */
      const p = this.prop(low, x, z, { ...o, collide: undefined, tall: true, scale }); if (p?.kind === 'statue_broken' && this.solid[this.idx(x, z)]) p.kind = 'pillar_broken'; /* die Trümmer einer Statue lägen unsichtbar unter Wasser und hielten trotzdem auf */ return p; }
    const scale = o.scale ?? 1, collide = o.collide ?? (COLLIDE[kind] ?? 0) * scale;
    if (collide > 0) { if (!this.clear(x, z, collide + 0.05, { lane: o.onLane, solid: o.inSolid })) return null; }
    else if (!this.inside(x, z) || (!o.inSolid && this.solid[this.idx(x, z)])) return null;
    const p: PropPlacement = { kind, x, z, rot: o.rot ?? this.rng.range(0, Math.PI * 2), scale, variant: o.variant ?? this.rng.int(0, 3), collide: collide || (OPENWORK[kind] ?? 0) * scale, ...(o.hidden ? { hidden: true as const } : {}) };
    this.props.push(p); if (collide > 0) this.index(p);
    const l = LIGHT[kind]; if (l && o.light !== false) this.lights.push({ ...l, x, z, color: o.light || l.color, range: l.range * Math.sqrt(scale), intensity: l.intensity * scale });
    return p;
  }
  /** Liegt der Punkt im vorderen Drittel eines Raums (zur Kamera hin)? */
  isFront(x: number, z: number): boolean { for (const s of this.stages) { const dx = x - s.x, dz = z - s.z; if (hypot(dx, dz) < s.r + 3) return (dx + dz) * 0.7071 > s.r * 0.35; } return false; }
  /** Steht zwischen diesem Punkt und der Kamera (+x,+z) etwas Hohes? */
  hidden(x: number, z: number): boolean { return this.props.some((p) => { if (!(p.kind in LOW) || p.kind in OPENWORK || p.collide <= 0) return false; const dx = p.x - x, dz = p.z - z, along = (dx + dz) * 0.7071, side = Math.abs(dx - dz) * 0.7071; return along > -0.3 && along < 4 && side < p.collide + 0.9; }); }
  removeProps(filter: (p: PropPlacement) => boolean) {
    /* Ihr Licht geht mit, sonst schiene es aus dem Nichts */ const gone = new Set<string>(); this.props = this.props.filter((p) => { if (!filter(p)) return true; if (p.kind in LIGHT) gone.add(`${p.x},${p.z}`); return false; }); if (gone.size) this.lights = this.lights.filter((l) => !gone.has(`${l.x},${l.z}`)); this.buckets.clear(); for (const p of this.props) if (p.collide > 0 && !(p.kind in OPENWORK)) this.index(p);
  }
  light(x: number, z: number, color: string, intensity = 14, range = 10, y = 2, flicker = 0.05) { this.lights.push({ x, z, y, color, intensity, range, flicker }); }

  /** Vereinheitlicht alle Lichter auf eine warme und eine kühle Leuchtfarbe (Stilvorgabe: höchstens zwei je Raum). */
  tone(warm: string, cool: string) { for (const l of this.lights) { const n = parseInt(l.color.slice(1), 16); l.color = n >> 16 > (n & 255) ? warm : cool; } }

  /** Interaktionsobjekt; der Platz davor bleibt frei. */
  thing(kind: InteractableKind, x: number, z: number, o: Partial<Omit<Interactable, 'id' | 'kind' | 'x' | 'z'>> = {}) {
    const i = { kind, x, z, rot: 0, radius: 0.8, state: 0, prompt: '', hold: 0, roomId: -1, data: {}, ...o };
    this.interactables.push(i); this.keep(sdCircle(x, z, 1.3), { x, z }, 2); return i;
  }
}
export { GROUND, SOLID };
