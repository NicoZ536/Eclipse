/** Valtheris: Bauplan-Helfer für rechtwinklige Höfe und die Szenen der Ruinenstadt. */
import { exact as Math } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { GROUND, SOLID, sdBox, type Sdf } from '../canvas';
import type { GenRoom } from '../plan';
import { Stage, type RoomCtx } from '../stage';

const G = GROUND;
export const QUARTER = Math.PI / 2;
/** Farbe der Finsternis, die durch die Stadt sickert */
export const VIOLET = '#b06bff';
/** Eckszene von rund 7 x 7 m. Rückwand bei lz = -3.8; `o` = Seite (+1/-1), auf der die zweite Wand liegt. */
export type Scene = (s: Stage, o: number) => void;

/** Apsis eines Hofs: Wand, Lage, halbe Breite und Tiefe hinter der Mauerflucht */
export interface Niche { k: number; t: number; half: number; depth: number }
export const NICHES = new WeakMap<GenRoom, Niche>();
/** Wände hinten im Bild (-z, -x): nur dort darf Hohes stehen */
export const REAR = [2, 3];

/** Rechtwinkliger Hof mit vier Wänden (0 = +z, 1 = +x, 2 = -z, 3 = -x), Türöffnungen und vier Ecken. */
export class Court {
  /** halbe Breite (x) und Tiefe (z) */ readonly hw: number; readonly hd: number;
  private doors: { k: number; t: number }[] = [];
  /** Blickachse der Eckszenen: alle Reihen eines Hofs stehen parallel */ readonly alongX: boolean;
  /** Apsis, falls eine angelegt wurde */ readonly niche: Niche | undefined;

  constructor(readonly x: RoomCtx) {
    const { c, room: r } = x, own = (dx: number, dz: number) => c.owner[c.idx(r.x + dx, r.z + dz)] === r.id + 1;
    let hw = 0, hd = 0; while (hw < 24 && own(hw + 0.5, 0.5)) hw++; while (hd < 24 && own(0.5, hd + 0.5)) hd++;
    this.hw = hw; this.hd = hd; this.niche = NICHES.get(r);
    for (let k = 0; k < 4; k++) { const line = this.wall(k, 0, 0); for (let t = 0.5 - this.half(k); t < this.half(k); t++) { const p = line.w(t, -1.5); if (c.open(p.x, p.z)) this.doors.push({ k, t }); } }
    this.alongX = this.open(1) + this.open(3) > this.open(0) + this.open(2);
  }
  /** halbe Länge der Wand k */ half(k: number) { return k % 2 ? this.hd : this.hw; }
  private open(k: number) { const n = this.niche; return this.doors.filter((d) => d.k === k && !(n && n.k === k && Math.abs(d.t - n.t) < n.half)).length; }
  /** Ist der Wandabschnitt um `t` frei von Türen? */
  solid(k: number, t: number, half = 1) { return !this.doors.some((d) => d.k === k && Math.abs(d.t - t) < half + 0.9); }
  /** Bühne vor Wand k: `t` Meter seitlich, `inset` Meter davor, Blick in den Hof. */
  wall(k: number, t: number, inset: number): Stage {
    const { c, rng, room: r } = this.x, a = k * QUARTER, d = (k % 2 ? this.hw : this.hd) - inset, m = new Stage(c, rng, r.x + Math.sin(a) * d, r.z + Math.cos(a) * d, a + Math.PI, r.id);
    return t ? m.sub(t, 0) : m;
  }
  /** Bühne an Hofkoordinaten (Mitte = 0,0). */
  at(u: number, v: number, rot = 0) { const { c, rng, room: r } = this.x; return new Stage(c, rng, r.x + u, r.z + v, rot, r.id); }
  /** Gleichmäßige Reihe entlang aller Wände; Türen bleiben offen, `margin` hält die Ecken frei. */
  run(step: number, inset: number, margin: number, fn: (s: Stage, i: number, k: number) => void, walls: number[] = [0, 1, 2, 3]) {
    for (const k of walls) {
      const span = 2 * (this.half(k) - margin), n = Math.max(0, Math.floor(span / step));
      for (let i = 0; i <= n; i++) { const t = (i - n / 2) * step; if (this.solid(k, t)) fn(this.wall(k, t, inset), i, k); }
    }
  }
  /** Stirnseite des Hofs: die Apsis oder eine hintere Wand ohne Tür, notfalls keine. */
  head(inset: number): Stage | null {
    if (this.niche) return this.wall(this.niche.k, this.niche.t, inset - this.niche.depth);
    const free = REAR.filter((k) => this.solid(k, 0, 4)).sort((a, b) => this.open((b + 2) % 4) - this.open((a + 2) % 4));
    return free.length ? this.wall(free[0]!, 0, inset) : null;
  }
  /** Eckszenen von hinten nach vorn: die erste ist der Blickfang, die vierte liegt vor der Bühne und muss niedrig sein. Belegte Ecken werden übersprungen. */
  corners(...scenes: Scene[]) {
    const { c, room: r } = this.x, list: [number, number][] = [[-1, -1], ...this.x.rng.shuffle([[1, -1], [-1, 1]] as [number, number][]), [1, 1]], d = 3.8;
    let n = 0;
    for (const [sx, sz] of list) {
      const scene = scenes[n]; if (!scene) return;
      const px = r.x + sx * (this.hw - d), pz = r.z + sz * (this.hd - d); if (!c.clear(px, pz, 1.2, { lane: false })) continue;
      const rot = this.alongX ? (sz > 0 ? Math.PI : 0) : -sx * QUARTER, o = this.alongX ? (sz > 0 ? -sx : sx) : sx * sz;
      scene(new Stage(c, this.x.rng, px, pz, rot, r.id), o); n++;
    }
  }
  /** Bodenmuster: `fn` erhält Hofkoordinaten der Zellmitte, Wandabstand und bisherigen Boden (null = lassen). */
  pave(fn: (u: number, v: number, wall: number, now: number) => number | null) {
    const { c, room: r } = this.x, m = Math.max(this.hw, this.hd);
    for (let z = r.z - m; z < r.z + m; z++) for (let x = r.x - m; x < r.x + m; x++) {
      const i = c.idx(x, z); if (c.solid[i] || c.owner[i] !== r.id + 1) continue;
      const u = x + 0.5 - r.x, v = z + 0.5 - r.z, g = fn(u, v, Math.min(this.hw - Math.abs(u), this.hd - Math.abs(v)), c.ground[i]!); if (g !== null) c.ground[i] = g;
    }
  }
  /** Mauert Teile des Hofs wieder zu; die Zugänge behalten ihre volle Breite. */
  mask(sd: Sdf, fill: number, rough = 0) {
    const { c, room: r, plan } = this.x, m = Math.max(this.hw, this.hd) + 1, ways = plan.links.filter((l) => l.a === r || l.b === r).flatMap((l) => l.pts.map((p) => ({ p, w: l.width / 2 + 1.2 })));
    c.each(sd, r, m, rough, (i, x, z) => { if (c.lane[i] || c.owner[i] !== r.id + 1 || ways.some((w) => Math.max(Math.abs(w.p.x - x), Math.abs(w.p.z - z)) < w.w)) return; c.solid[i] = 1; c.fill[i] = fill; });
  }
  /** Schrägt die Ecken zum Achteck ab. */
  octagon(fill: number = SOLID.wall) { const { x: cx, z: cz } = this.x.room, cut = Math.min(this.hw, this.hd) * 0.55, f = sdBox(cx, cz, this.hw, this.hd, 0, cut); this.mask((x, z) => 0.01 - f(x, z), fill); }
}
const PAVED = new Set<number>([G.stone, G.tile, G.path, G.wood]);
/** Bodenfeld einer Szene: gewachsener Boden läuft weich aus, Belag bröckelt am Rand und hat Lücken. */
const slab = (s: Stage, hw: number, hd: number, ground: number, lx = 0, lz = 0) => {
  const p = s.w(lx, lz), built = PAVED.has(ground), c = s.c;
  c.each(sdBox(p.x, p.z, hw, hd, s.rot, Math.min(hw, hd) * 0.3), p, hw + hd + 2, built ? 0.8 : 1.5, (i, x, z, d) => { if (!c.solid[i] && !(built && d > -1.6 && c.noise(x, z, 2.6, 33) > 0.66)) c.ground[i] = ground; });
};
const row = (s: Stage, kind: PropKind, n: number, step: number, lz: number, rot = 0) => { for (let i = 0; i < n; i++) s.put(kind, (i - (n - 1) / 2) * step, lz, rot); };

// ------------------------------------------------------------ Garnison
/** Zelte der Nachtwache, Feuerstelle noch warm von etwas anderem */
export const bivouac: Scene = (s, o) => { slab(s, 3.6, 3.4, G.dirt); s.put('tent', o * 1.9, -1.7, 0, { scale: 0.85, variant: 0 }); s.put('tent', -o * 2, -1.9, o * 0.12, { scale: 0.85, variant: 2 }); s.put('weapon_rack', o * 3.2, 2.7, -o * QUARTER); s.put('crate', -o * 3.2, 1.5); s.put('crate', -o * 2.2, 2.1, 0.3); s.put('barrel', -o * 3.2, 2.6); s.put('bones', -o * 0.9, 1.4); s.put('log', o * 0.7, 2.1, 0.1, { scale: 0.9 }); };
export const armoury: Scene = (s, o) => { slab(s, 3.6, 3.4, G.dirt); for (const i of [-1, 0, 1]) { s.put('weapon_rack', i * 2.5, -3); if (i) s.put('banner', i * 1.25, -3.5); } s.put('table', o * 1.4, -0.4, 0.05); s.put('candles', -o * 0.1, -0.6); s.put('crate', o * 3.1, 0.8); s.put('crate', o * 3.1, 1.9, 0.2); s.put('barrel', o * 3.2, -1.3); s.put('brazier', -o * 2.4, 0.3); };
/** Übungsplatz: Pfosten in Reih und Glied, Umzäunung zur Mitte offen */
export const drill: Scene = (s, o) => { slab(s, 3.6, 3.6, G.dirt); for (const a of [-0.6, 1.4]) for (const b of [-1.8, 0.4]) s.put('stump', o * a, b); row(s, 'fence', 2, 3.2, -3.4); for (const b of [-1.7, 1.5]) s.put('fence', o * 3.4, b, -o * QUARTER); s.put('weapon_rack', -o * 2.3, -2.6); s.put('skull_pile', o * 2.4, 2.4); };
export const watchPost: Scene = (s, o) => { slab(s, 3.6, 3.6, G.stone); s.put('tower_ruin', o * 0.9, -0.9, 0, { inSolid: true }); s.put('rubble', -o * 2.2, 0.3); s.put('banner_torn', -o * 2.6, -3); s.put('torch', -o * 1.6, 1.9); s.put('barrel', o * 2.6, 2.4); };

// ------------------------------------------------------------ Bibliothek
export const stacks: Scene = (s, o) => { slab(s, 3.4, 3, G.wood); row(s, 'bookshelf', 3, 2.05, -1.1); row(s, 'bookshelf', 3, 2.05, 1.6); s.put('candles', o * 3.4, 0.3); s.put('urn', -o * 3.3, 0.2); };
/** Lesetische, an denen niemand aufgestanden ist */
export const readingRoom: Scene = (s, o) => { slab(s, 3.4, 3, G.wood); s.put('table', -1.4, -0.9); s.put('table', 1.4, -0.9); s.put('table', o * 1.4, 1.4); s.put('candles', 0, -0.9); s.put('bones', -o * 1.3, 0.5); s.put('candles', o * 0.1, 1.4, 0, { light: false }); s.put('statue', o * 2.6, -2.6, -o * 0.78, { scale: 0.8 }); };
export const fallenShelves: Scene = (s, o) => { slab(s, 3.8, 3.6, G.moss); s.put('bookshelf', -o * 1, -1.2, 0.5); s.put('bookshelf', o * 0.9, 0.2, 0.9); s.put('bookshelf', o * 2.3, -1.9, 0.3); s.put('rubble', o * 2.8, 1.3); s.put('rubble', -o * 0.4, 1.7, 0, { scale: 0.8 }); s.put('vines', 0, -3.3); s.put('vines', o * 3.3, 0, -o * QUARTER); s.put('fern', -o * 1.8, 0.8); s.put('candles', o * 1.4, -3, 0, { light: VIOLET }); };

// ------------------------------------------------------------ Markt
const goods = (kind: PropKind, second: PropKind): Scene => (s, o) => {
  slab(s, 3.6, 2.6, G.dirt, 0, -0.9); s.put('table', -1.3, -0.8); s.put('table', 1.3, -0.8); s.put('banner_torn', 0, -2.6, 0, { scale: 1.1 }); s.put('banner', o * 3.3, -0.8, -o * QUARTER);
  for (const i of [-1.6, -0.6, 0.7, 1.7]) s.put(i < 0 ? kind : second, i, -2.4 - Math.abs(i) * 0.3); s.put(kind, o * 2.9, 0.7); s.put(second, o * 2.8, -2.2); s.put('lantern', -o * 2.7, -0.4);
};
export const potterStall = goods('urn', 'crate');
export const wineStall = goods('barrel', 'barrel');
export const clothStall = goods('crate', 'urn');
export const strandedCart: Scene = (s, o) => { slab(s, 3.4, 3.2, G.dirt); s.put('cart', o * 0.9, -1.2, o * 0.4); s.put('crate', -o * 1.2, -1.9, 0.3); s.put('crate', -o * 1.6, -0.7, 0.9); s.put('barrel', o * 2.8, 0.2); s.put('barrel', o * 2.5, 1.2); s.put('bones', -o * 0.4, 1.1); s.put('urn', -o * 2.5, 0.6); s.put('skull_pile', o * 1.3, 1.3); };

// ------------------------------------------------------------ Gräber
/** Reihen gefallener Schwertbrüder unter hohem Gras */
export const tombRows: Scene = (s, o) => {
  slab(s, 3.7, 3.7, G.grass); for (const z of [-2.7, -0.4, 1.9]) { for (const i of [-1.5, -0.5, 0.5, 1.5]) if (s.rng.chance(0.85)) s.put('gravestone', i * 1.65 + s.rng.range(-0.2, 0.2), z + s.rng.range(-0.25, 0.25), s.rng.range(-0.1, 0.1)); }
  s.put('candles', o * 1.6, 0.4); s.put('candles', -o * 0.8, -1.9, 0, { light: false });
};
export const mausoleum: Scene = (s, o) => { slab(s, 3.6, 3.6, G.tile); s.put('altar', 0, -2.4); s.put('coffin', -1.7, -0.6, QUARTER); s.put('coffin', 1.7, -0.6, QUARTER); for (const i of [-1, 1]) { s.put('pillar', i * 3, -3); s.put('pillar_broken', i * 3, 1.6); s.put('candles', i * 1.1, -2.9, 0, i < 0 ? {} : { light: false }); } s.put('urn', o * 3.2, -0.6); s.put('urn', o * 3.2, 0.2); };
/** Ein Grab wurde von innen geöffnet */
export const openedGrave: Scene = (s, o) => { slab(s, 3.6, 3.6, G.grass); s.paint(1.9, G.corrupted, 0.7, o * 0.6, -0.8); s.put('coffin', o * 0.6, -0.9, 0.35); s.put('rubble', o * 2.4, 0.2, 0, { scale: 0.8 }); s.put('statue_broken', o * 2.7, -2.7, -o * 0.6); s.put('candles', -o * 0.9, -2.3, 0, { light: VIOLET }); s.put('gravestone', -o * 2.3, -2.6, 0.5); s.put('gravestone', -o * 2.2, 0.2, -0.3); s.put('bones', o * 0.7, 1); s.put('fern', o * 2.9, 1.9); };

// ------------------------------------------------------------ Stadt
export const townhouse: Scene = (s, o) => { slab(s, 3.6, 3.6, G.grass); slab(s, 1.4, 2.2, G.stone, 0, 2.2); s.put('house_ruin', o * 0.8, -0.8); s.put('fence', -o * 3.4, -1.9, QUARTER); s.put('barrel', -o * 2.5, 1.6); s.put('bush', o * 3.1, 2.6); s.put('lantern', -o * 1.4, 2.7); s.put('urn', o * 1.4, 2.6); };
export const heroStatue: Scene = (s, o) => { slab(s, 2.6, 2.6, G.stone, o * 0.6, -0.8); s.put('statue', o * 0.6, -0.8, -o * 0.4, { scale: 1.2 }); for (const [a, b] of [[-1.6, 0.9], [2.4, 1.1]] as const) s.put('brazier', o * a, b, 0, a < 0 ? {} : { light: false }); s.put('urn', o * 2.6, -2.4); s.put('urn', o * 1.9, -2.9); s.put('vines', -o * 1, -3.3); };
/** Säulengang über Eck, halb eingestürzt */
export const cloister: Scene = (s, o) => { slab(s, 3.6, 3.6, G.stone); slab(s, 2.4, 2.4, G.moss, -o * 0.9, 0.9); for (const i of [-1, 0, 1]) { s.put(i ? 'pillar' : 'pillar_broken', o * (i * 2.4 - 0.4), -2); if (i < 1) s.put(i ? 'pillar' : 'pillar_broken', o * 2, i * -2.4 + 0.4); } s.put('statue_broken', o * 3, -3, -o * 0.78, { scale: 0.8 }); s.put('bush', -o * 1.6, 0.4); s.put('rubble', -o * 0.2, 1.2, 0, { scale: 0.8 }); };
export const collapsedHouse: Scene = (s, o) => { slab(s, 3.6, 3.4, G.dirt); s.put('wall_ruin', -o * 1.3, -2.9, 0, { variant: 1 }); s.put('wall_ruin', o * 2.9, 0.1, -o * QUARTER, { variant: 2 }); s.put('rubble', o * 1.9, -2.6); s.put('rubble', o * 0.6, -0.4); s.put('rubble', -o * 1.1, 0.6, 1); s.put('table', -o * 1.2, -1); s.put('urn', o * 1.4, 1); s.put('fern', -o * 2.6, 1.2); };
/** Brunnenecke der Frauen, die auf die Heimkehr warteten */
export const fountain: Scene = (s, o) => { s.paint(3.4, G.stone, 0.8, o * 0.4, -0.7); s.paint(2, G.shallow, 0.5, o * 0.4, -0.7); s.put('well', o * 0.4, -0.7); s.put('statue', o * 0.4, -3); s.put('urn', -o * 1.5, 0.5); s.put('urn', -o * 2, -0.2); s.put('bush', o * 2.9, 0.9); s.put('bush', -o * 2.4, -2.8); };
/** Finsternis bricht durch den Boden */
export const breach: Scene = (s, o) => { s.paint(2.4, G.corrupted, 1.4, o * 0.6, -0.6); s.put('eclipse_shard', o * 1, -1); s.put('crystal_violet', -o * 0.8, -2.2); s.put('rubble', o * 2.6, 0.7); s.put('rubble', o * 2.8, -2.5); s.put('rubble', -o * 1.2, 0.6, 0, { scale: 0.8 }); s.put('skull_pile', o * 0.6, 1.4); };
export const orchard: Scene = (s, o) => { slab(s, 3.6, 3.6, G.grass); s.put('tree_twisted', o * 1.2, -1.2); s.put('roots', o * 0.2, 0.2); s.put('tree_dead', -o * 1.8, -2.4); s.put('bush', o * 1.7, 1.3); s.put('bush', o * 3, -3); s.put('fern', -o * 0.8, 1); s.put('log', o * 3.1, 2.2, QUARTER); };
/** Kerkerwagen vor dem Gericht: die Riegel sind aufgebogen */
export const dungeonCages: Scene = (s, o) => { slab(s, 3.6, 3.4, G.dirt); s.put('cage', -o * 1.6, -2.4); s.put('cage', o * 0.6, -2.4); s.put('cage', o * 2.7, -1, -o * QUARTER); s.put('chain_pillar', o * 2.8, 1.6); s.put('bones', -o * 0.8, -0.5); s.put('bones', o * 1.2, 0.4); s.put('skull_pile', o * 1.1, -0.9); s.put('torch', -o * 2.9, -1.3, 0, {}); };
/** Schranke und Bänke der Zuhörer */
export const benches: Scene = (s, o) => { for (const z of [-2.4, -0.8, 0.8]) for (const i of [-1, 1]) s.put('log', i * 1.7 - o * 0.3, z, 0, { scale: 0.85, variant: 0 }); s.put('banner_torn', o * 3.3, -3, -o * 0.78); s.put('candles', o * 3, 1.6, 0, { light: false }); row(s, 'fence', 2, 3.3, 2.3); };
/** Vier Steinsärge, jeder mit eigenem Namen, keiner mit Leiche */
export const crypts: Scene = (s, o) => { slab(s, 3.5, 3.4, G.stone); for (const a of [-1.3, 1.3]) for (const b of [-2, 0.7]) s.put('coffin', a, b, 0); s.put('candles', 0, -2.9); s.put('candles', 0, 1.6, 0, { light: false }); s.put('statue', o * 3, -0.7, -o * QUARTER, { scale: 0.8 }); s.put('urn', o * 3, 0.9); s.put('urn', -o * 2.7, -2.8); };
export const starCharts: Scene = (s, o) => { slab(s, 3.4, 3.2, G.wood); s.put('bookshelf', -0.9, -2.9); s.put('bookshelf', 0.9, -2.9); s.put('table', o * 0.4, -0.7); s.put('candles', -o * 0.9, -0.7); s.put('rune_stone', o * 2.7, -1.2, -o * QUARTER); s.put('urn', o * 2.8, 0.7); s.put('urn', -o * 2.2, -2.7); };
export const lootedStrongbox: Scene = (s, o) => { s.put('crate', o * 2.6, -2.6); s.put('crate', o * 1.5, -2.7, 0.3); s.put('crate', o * 2.6, -1.5, 0.2); s.put('urn', o * 0.6, -2.9); s.put('urn', o * 1.6, -1.6); s.put('cage', -o * 1.1, -2.2); s.put('bones', 0, -0.4); s.put('lantern', o * 2.8, -0.4); };
export const chapelCorner: Scene = (s, o) => { slab(s, 3, 3, G.stone); s.put('statue', o * 1.5, -1.8, -o * 0.78); s.put('candles', o * 0.3, -1.2); s.put('candles', o * 1.6, -0.1, 0, { light: false }); s.put('urn', o * 2.8, -0.6); s.put('pillar_broken', -o * 1.4, -2.7); s.put('vines', o * 3.4, 0.8, -o * QUARTER); };
export const innCorner: Scene = (s, o) => { slab(s, 3.2, 3, G.wood); s.put('table', o * 1.4, -1.4); s.put('barrel', o * 2.9, -2.8); s.put('barrel', o * 2, -3); s.put('barrel', o * 3, -1.9); s.put('log', o * 1.4, 0.3, 0, { scale: 0.85, variant: 0 }); s.put('candles', o * 0.1, -1.6); s.put('banner_torn', -o * 0.8, -3.2); s.put('crate', -o * 1.8, -2.7, 0.2); };
