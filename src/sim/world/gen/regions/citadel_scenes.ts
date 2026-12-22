/**
 * Werkzeug und Szenen der Zitadelle. Leitmotiv: konzentrische Ringe, Augen und alles in Paaren –
 * links kalt und blau, rechts violett. Vorn (+z) liegt immer die Raummitte.
 */
import type { PropKind } from '../../../../contracts/ids';
import { TAU, dist, lerp, wrapAngle } from '../../../../core/math';
import { GROUND, SOLID, sdCircle, type MapCanvas, type PropOpts, type Pt, type Sdf } from '../canvas';
import type { GenLink, GenRoom, Plan } from '../plan';
import type { RoomCtx, Stage } from '../stage';

const G = GROUND;

// ------------------------------------------------------------ Formen
/** Beliebiges Vieleck, gerade scharfe Kanten. */
export const sdPoly = (v: Pt[]): Sdf => (x, z) => {
  let d = Infinity, inside = false;
  for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
    const a = v[i]!, b = v[j]!, ex = b.x - a.x, ez = b.z - a.z, wx = x - a.x, wz = z - a.z, t = Math.max(0, Math.min(1, (wx * ex + wz * ez) / (ex * ex + ez * ez)));
    d = Math.min(d, Math.hypot(wx - ex * t, wz - ez * t));
    if (a.z > z !== b.z > z && x < (ex * (z - a.z)) / ez + a.x) inside = !inside;
  }
  return inside ? -d : d;
};
/** Vieleck mit den Eckabständen `radii` rund um einen Punkt. */
export const radial = (at: Pt, rot: number, radii: number[]): Sdf => sdPoly(radii.map((r, i) => { const a = rot + (i / radii.length) * TAU; return { x: at.x + Math.sin(a) * r, z: at.z + Math.cos(a) * r }; }));
export const ngon = (at: Pt, n: number, r: number, rot = 0): Sdf => radial(at, rot, Array.from({ length: n }, () => r));
/** Mandelform eines Auges: halbe Länge a, halbe Höhe b, Spitzen auf der lokalen x-Achse. */
export const lens = (at: Pt, a: number, b: number, rot: number): Sdf => {
  const R = (a * a + b * b) / (2 * b), off = R - b, c = Math.cos(rot), s = Math.sin(rot);
  return (x, z) => { const dx = x - at.x, dz = z - at.z, u = dx * c - dz * s, v = dx * s + dz * c; return Math.max(Math.hypot(u, v - off), Math.hypot(u, v + off)) - R; };
};
/** Strahlenkranz mit n Zacken zwischen ri und ro. */
export const rays = (at: Pt, n: number, ri: number, ro: number, rot = 0): Sdf => (x, z) => {
  const t = ((Math.atan2(x - at.x, z - at.z) - rot) / TAU) * n, f = Math.abs(t - Math.round(t)) * 2; return Math.hypot(x - at.x, z - at.z) - lerp(ro, ri, Math.min(1, f * 1.5));
};
export const both = (...l: Sdf[]): Sdf => (x, z) => { let d = Infinity; for (const f of l) d = Math.min(d, f(x, z)); return d; };

/** Gibt dem Raum seinen Umriss; bereits gelegte Brücken behalten ihren Belag. */
export function lay(x: RoomCtx, sd: Sdf, ground: number = G.stone) {
  const { c, room: r } = x; c.each(sd, r, r.r * 1.5 + 4, 0, (i) => { if (c.solid[i]) { c.solid[i] = 0; c.fill[i] = SOLID.none; c.ground[i] = ground; } c.owner[i] = r.id + 1; });
}
/** Beißt eine runde Lücke in den Rand: aus der Scheibe wird ein Halbmond. */
export function bite(x: RoomCtx, ang: number | undefined, d: number, rad: number) {
  if (ang === undefined) return; const p = polar(x.room, ang, d); x.c.block(sdCircle(p.x, p.z, rad), p, rad + 1, SOLID.void);
}
/** Bodenringe von außen nach innen: [Radius, Bodenart] */
export function rings(x: RoomCtx, ...list: [number, number][]) { for (const [r, g] of list) x.c.paint(sdCircle(x.room.x, x.room.z, r), x.room, r + 1, g); }
/** Färbt nur den eigenen Raumboden, Brücken bleiben unberührt. */
export function tone(x: RoomCtx, sd: Sdf, ground: number) { const { c, room: r } = x; c.each(sd, r, r.r * 1.6, 0, (i) => { if (!c.solid[i] && c.owner[i] === r.id + 1) c.ground[i] = ground; }); }
/** Eingelegtes Auge: Lid, Iris, Pupille */
export function eyeInlay(c: MapCanvas, at: Pt, a: number, rot: number) {
  c.paint(lens(at, a, a * 0.62, rot), at, a + 1, G.tile); c.paint(sdCircle(at.x, at.z, a * 0.5), at, a, G.corrupted); c.paint(sdCircle(at.x, at.z, a * 0.2), at, a, G.ash);
}
/** Hohe Rückwand hinter dem Raum: halbmondförmig, direkt am Rand. */
export function apse(x: RoomCtx, ang: number, half: number, thick: number, fill: number = SOLID.wall) {
  const { c, room: r } = x; c.each(sdCircle(r.x, r.z, r.r + thick + 1), r, r.r + thick + 2, 0, (i, px, pz) => {
    const a = Math.abs(wrapAngle(Math.atan2(px - r.x, pz - r.z) - ang)) / half; if (a < 1 && c.solid[i] && Math.hypot(px - r.x, pz - r.z) < r.r + 1 + thick * Math.sqrt(1 - a * a)) c.fill[i] = fill;
  });
}
export const polar = (o: Pt, ang: number, d: number): Pt => ({ x: o.x + Math.sin(ang) * d, z: o.z + Math.cos(ang) * d });

// ------------------------------------------------------------ Lage
/** Freier Abstand zu allen Räumen und Brücken; hinter Rätselräumen bleibt Platz für die Kammer. */
export function gap(p: Plan, x: number, z: number, skip?: GenRoom): number {
  let s = 1e3; const near = (ox: number, oz: number, r: number) => { const dx = ox - x, dz = oz - z, d = dx * dx + dz * dz, m = s + r; if (m > 0 && d < m * m) s = Math.sqrt(d) - r; };
  for (const r of p.rooms) if (r !== skip) near(r.x, r.z, r.r + (r.type === 'puzzle' ? 8 : 0));
  for (const l of p.links) for (const q of l.pts) if (!skip || (q.x - skip.x) ** 2 + (q.z - skip.z) ** 2 >= skip.r * skip.r) near(q.x, q.z, l.width / 2);
  return s;
}
/** Sichtbare Zugänge (Geheimgänge verraten sich nicht). */
export function mouths(x: RoomCtx): number[] {
  const r = x.room; return x.plan.links.filter((l) => l.kind !== 'secret' && (l.a === r || l.b === r)).map((l) => { const pts = l.a === r ? l.pts : [...l.pts].reverse(), q = pts.find((o) => dist(o.x, o.z, r.x, r.z) >= r.r * 0.9) ?? pts[pts.length - 1]!; return Math.atan2(q.x - r.x, q.z - r.z); });
}
/** Länge der Augenwinkel der Arena in Raumradien */
export const EYE = 1.48;
/** Richtung der Augenwinkel der Bossarena: möglichst weit weg von Brücken und Kartenrand. */
export function eyeAxis(p: Plan): number {
  const b = p.boss, d = b.r * EYE; let best = 0, bs = -Infinity;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI; let s = Infinity;
    for (const k of [0, Math.PI]) { const q = polar(b, a + k, d); s = Math.min(s, gap(p, q.x, q.z, b), q.x - 3, q.z - 3, p.w - 3 - q.x, p.h - 3 - q.z); }
    if (s > bs) { bs = s; best = a; }
  }
  return best;
}
/** Achse, deren beide Enden am weitesten von den Ausgängen entfernt liegen */
export function quiet(x: RoomCtx): number {
  let best = 0, bs = -1; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI; let s = 9; for (const e of x.exits) s = Math.min(s, Math.abs(wrapAngle(e - a)), Math.abs(wrapAngle(e - a - Math.PI))); if (s > bs + 1e-6) { bs = s; best = a; } } return best;
}
/** Bis zu n Richtungen, die `clear` rad Abstand zu allen Ausgängen und `space` rad untereinander halten. */
export function free(x: RoomCtx, n: number, clear: number, space: number): number[] {
  const out: number[] = []; for (let i = 0; i < 72 && out.length < n; i++) { const a = x.spots[0]! + (i / 72) * TAU; if (!x.exits.some((e) => Math.abs(wrapAngle(e - a)) < clear) && !out.some((o) => Math.abs(wrapAngle(o - a)) < space)) out.push(a); } return out;
}
/** Kanzel auf langen Brücken: Punkt in der Mitte oder null */
export function pulpit(p: Plan, l: GenLink): Pt | null {
  const out = l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r); if (l.kind !== 'main' || out.length < 11) return null;
  const m = out[out.length >> 1]!; for (const r of p.rooms) if (dist(r.x, r.z, m.x, m.z) < r.r + 10) return null;
  for (const k of p.links) if (k !== l) for (const q of k.pts) if (dist(q.x, q.z, m.x, m.z) < 13) return null;
  return m;
}

// ------------------------------------------------------------ Paare
/** Zwei Requisiten spiegelbildlich – entweder beide oder keine. */
export function pair(s: Stage, kind: PropKind | [PropKind, PropKind], lx: number, lz: number, rot = 0, o: PropOpts = {}): boolean {
  const [l, r] = Array.isArray(kind) ? kind : [kind, kind], lit = s.c.lights.length, a = s.put(l, -lx, lz, rot, { variant: 0, ...o }); if (!a) return false;
  if (s.put(r, lx, lz, -rot, { variant: 1, ...o })) return true;
  s.c.props.pop(); a.x = -999; s.c.lights.length = lit; return false; // auch aus dem Kollisionsraster heraus
}
const CRYSTALS: [PropKind, PropKind] = ['crystal_blue', 'crystal_violet'];
export const twinLight = (s: Stage, lx: number, lz: number, o: PropOpts = {}) => pair(s, CRYSTALS, lx, lz, 0, o);
/** Säulenpaar an jedem sichtbaren Zugang */
export function flank(x: RoomCtx, kind: PropKind | [PropKind, PropKind], d: number, side = 3.9, o: PropOpts = {}) { for (const e of mouths(x)) pair(x.at(e, d), kind, side, 0, 0, o); }
/** Ein zerbrochener Bogen über jedem sichtbaren Zugang */
export function archways(x: RoomCtx, d: number) { for (const e of mouths(x)) x.at(e, d).put('arch_broken', 0, 0, 0, { onLane: true }); }

// ------------------------------------------------------------ Szenen
/** Zwei Throne: einer wartet, einer wurde zerschlagen. */
export const thrones = (s: Stage) => {
  s.paint(4.4, G.tile, 0); s.paint(3, G.corrupted, 0, 0, -1.6);
  pair(s, 'altar', 1.9, -1.6); s.put('obelisk', -1.9, -3.25); s.put('pillar_broken', 1.9, -3.25); s.put('banner', -3.6, -2.6, 0.2); s.put('banner_torn', 3.6, -2.6, -0.2); s.put('rubble', 3.3, -0.9, 0.6, { collide: 0 });
  pair(s, 'stairs', 1.9, 0.2); pair(s, 'candles', 0.5, -2.2, 0, { light: false }); pair(s, 'brazier', 4, 0, 0, { light: '#c04bff' });
};
/** Zwei Särge nebeneinander, an ihren Häuptern die Gestalten der Schlafenden */
export const sleepers = (s: Stage) => {
  s.paint(3.6, G.tile, 0); pair(s, 'coffin', 1.3, -0.6); pair(s, 'statue', 1.3, -2.3); pair(s, 'candles', 2.6, 0.2, 0, { light: false }); twinLight(s, 3.3, -1.8, { scale: 0.8 }); s.put('urn', 0, 0.3);
};
/** Zwei Gestalten strecken über einem Riss die Hände nacheinander aus. */
export const reaching = (s: Stage) => {
  s.paint(3.6, G.corrupted, 0); pair(s, 'statue', 2.4, -1.4, Math.PI / 2); s.put('rift', 0, -1.4); pair(s, 'rubble', 1.6, -3.1, 0, { collide: 0 }); pair(s, 'candles', 1.2, 0.4, 0, { light: false }); pair(s, 'pillar_broken', 3.9, -2.4);
};
/** Dieselbe Gestalt zweimal: einmal heil, einmal gestürzt */
export const image = (s: Stage) => {
  s.paint(3, G.tile, 0); s.put('statue', -1.7, -1.8); s.put('statue_broken', 1.7, -1.8); s.put('rubble', 2.9, -0.5, 0.4, { collide: 0 }); s.put('rubble', 1.3, -0.1, 1, { collide: 0 }); s.put('candles', -1.7, -0.3, 0, { light: false }); s.put('crystal_violet', 0, -2.2, 0, { scale: 0.8 });
};
export const monoliths = (s: Stage) => {
  s.paint(3.2, G.corrupted, 0); pair(s, 'monolith', 1.6, -1.3, 0.25, { scale: 0.9 }); s.put('eclipse_shard', 0, -2.1, 0, { scale: 0.7 }); pair(s, 'candles', 0.8, -0.2, 0, { light: false }); pair(s, 'rune_stone', 3.4, -1, 0.5);
};
/** Schreibpulte der Chronisten, die Rücken an Rücken dasselbe Buch schrieben */
export const scribes = (s: Stage) => {
  s.paint(3.8, G.tile, 0); for (const i of [0.95, 2.75]) pair(s, 'bookshelf', i, -2.3 + (i > 2 ? 0.5 : 0), i > 2 ? 0.35 : 0); pair(s, 'table', 1.3, -0.2, Math.PI / 2); pair(s, 'candles', 2.4, -0.4); s.put('urn', 0, -0.9); s.put('rubble', 3.4, 0.7, 1, { collide: 0 });
};
/** Käfige zwischen Kettenpfeilern: was hier saß, hat sich herausgelöst */
export const prison = (s: Stage) => {
  s.paint(3.4, G.ash, 0); pair(s, 'cage', 1.5, -1.3, 0.2); pair(s, 'chain_pillar', 3.5, -2.1); s.put('skull_pile', 0, -2.7); pair(s, 'bones', 1.2, 0.7, 0.5); twinLight(s, 3.5, -0.1, { scale: 0.7 });
};
/** Ein Riss, an vier Ketten gelegt */
export const boundRift = (s: Stage) => {
  s.paint(3.4, G.corrupted, 0); s.put('rift', 0, -1.4); pair(s, 'chain_pillar', 2.6, -2.7, 0.6); pair(s, 'chain_pillar', 2.8, 0, -0.6); pair(s, 'rune_stone', 1.2, -2.4);
};
/** Ein Tor, dessen Schwelle ins Leere führt */
export const goneGate = (s: Stage) => {
  s.paint(2.8, G.tile, 0); s.put('arch_broken', 0, -2.4); s.put('stairs', 0, -1); pair(s, 'pillar_broken', 2.7, -1.7); twinLight(s, 2, -0.7, { scale: 0.75 }); pair(s, 'rubble', 1.4, 0.6, 0.7, { collide: 0 });
};
/** Beet aus gewachsenem Licht, sichelförmig */
export const crystalBed = (kind: 'crystal_blue' | 'crystal_violet') => (s: Stage) => {
  s.paint(3.6, kind === 'crystal_blue' ? G.moss : G.corrupted, 0); [-2, -1, 0, 1, 2].forEach((i) => s.put(kind, i * 1.4, -2.6 + Math.abs(i) * 0.75, i * 0.4, { scale: 1.35 - Math.abs(i) * 0.25, light: i ? false : undefined }));
  pair(s, 'urn', 0.9, -0.7); s.put('rune_stone', 0, 0.5, 0, { scale: 0.8 });
};
/** Lager früherer Wanderer. Zwei Schlafplätze, zwei Tote, ein Banner. */
export const expedition = (s: Stage) => {
  s.paint(3.6, G.dirt, 0); pair(s, 'tent', 2.3, -0.9, 0.5, { scale: 0.9 }); s.put('banner_torn', 0, -2.4); s.put('weapon_rack', 0, -1.3); s.put('bones', -0.7, 0.4, 0.3); s.put('bones', 0.6, 0.4, -0.3); s.put('lantern', 0, 1);
};
/** Letzter Stand: Schildreihe, Waffen, Schädel – mit Blick auf den Riss */
export const lastStand = (s: Stage) => {
  s.paint(3.2, G.ash, 0); s.put('rift', 0, -2.8); pair(s, 'banner_torn', 2.3, -2.2, 0.3); pair(s, 'weapon_rack', 2.6, -0.5, 0.7); s.put('skull_pile', 0, -0.9); pair(s, 'bones', 1.3, -0.4, 0.8); pair(s, 'gravestone', 3.7, -1.7, 0.4);
};
/** Dinge aus allen Welten, durch Risse gefallen und hier gestrandet */
export const flotsam = (s: Stage) => {
  s.paint(3.4, G.ash, 0); s.put('cart', -1.7, -1.5, 0.9); s.put('statue_broken', 1.6, -2.1, 0.5); s.put('tree_dead', 3.3, -1.1); s.put('gravestone', -3.3, -0.4, 0.4); s.put('barrel', 0.2, -2.6); s.put('crate', -0.1, -0.6, 0.6); s.put('stump', 2.5, 0.3); s.put('coral', -3, -2.2, 0, { scale: 0.8 }); s.put('crystal_violet', 0.4, 0.9, 0, { scale: 0.6 });
};
/** Reliquienwand: gleiche Urnen, gleich viele Kerzen */
export const reliquary = (s: Stage) => {
  s.paint(3, G.tile, 0); for (const i of [0.6, 1.5, 2.4]) pair(s, 'urn', i, -2.6 + i * 0.2); pair(s, 'pillar', 3.4, -1.7); pair(s, 'candles', 1.1, -1.6, 0, { light: false }); s.c.light(s.x, s.z, '#ffbf70', 8, 7, 1, 0.2); s.put('rune_stone', 0, -1.7);
};
