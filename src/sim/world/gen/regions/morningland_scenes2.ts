/** Land im Morgen: Kapelle, Webhaus, Haus und Garten von Karhaz, der Wintergarten, dazu die Szenen am Weg und der Boden. */
import { exact as Math } from '../../../../core/exact';
import type { PropKind } from '../../../../contracts/ids';
import { TAU, dist, wrapAngle } from '../../../../core/math';
import { eventDef } from '../../events/registry';
import { BACK, GROUND, sdBox, sdCircle, type MapCanvas } from '../canvas';
import type { GenLink, Plan } from '../plan';
import type { RoomCtx, Stage } from '../stage';
import { slab } from './frostcrown_scenes';
import { row } from './morningland_scenes';
import { isCover } from './morningland_light';
import { landmark, wall } from './shared';

const G = GROUND, DARK = { light: false } as const, FLAT = { variant: 0 } as const;
const near = (x: RoomCtx, a: number, gap: number) => x.exits.some((e) => Math.abs(wrapAngle(e - a)) < gap);

// ------------------------------------------------------------ Kapelle
/** Altar der Kapelle: Kerzen, Blumen, und ein Tuch liegt schon zusammengefaltet */
export const altar = (s: Stage) => { slab(s, 3.6, 2.8, G.tile, -1.4); landmark(s, 'altar', -1.8, 0.9, { scale: 1.2, ground: G.tile }); for (const k of [-1, 1]) { s.put('candles', k * 1.7, -1.6); s.put('flower_bed', k * 2.9, -1.4, Math.PI / 2, { scale: 0.6 }); s.put('banner', k * 2.5, -3.1); } s.put('statue', 0, -3.4, 0, { inSolid: true, scale: 1.2 }); };
/** Bankreihen vor dem Altar */
export const pews = (s: Stage) => { slab(s, 3.6, 2.6, G.tile, -1.2); for (const z of [-2.6, -1.2, 0.2]) for (const k of [-1, 1]) s.put('garden_bench', k * 1.4, z, Math.PI); s.put('candles', 3, -2.6, 0, DARK); };
/** Wo man Abschied nimmt: ein leerer Sarg voller Blumen */
export const farewell = (s: Stage) => { slab(s, 3.2, 2.2, G.stone, -1.2); s.put('coffin', 0, -1.6, Math.PI / 2); s.put('flower_bed', 0, -0.4, 0, { scale: 0.6 }); s.put('candles', -1.7, -1.6); s.put('candles', 1.7, -1.6, 0, DARK); s.put('garden_bench', 3, -0.6, -0.8); s.put('urn', -2.8, -0.7); };

// ------------------------------------------------------------ Webhaus und Färberei
/** Webstuhl, an dem noch ein halbes Tuch hängt, daneben Garnkisten und der Hocker */
export const weaving = (s: Stage) => { s.put('loom', -1.4, -1, 0.05); s.put('loom', 1.5, -1.1, -0.05); s.put('crate', 0, -0.7, 0.3, { scale: 0.7 }); s.put('urn', 3, -0.4); s.put('crate', -3.2, -0.6, 0.5, { scale: 0.75 }); };
/** Fertige Tücher, sauber aufgehängt. Mechthild hat auf jedes einen Namen gestickt. */
export const finished = (s: Stage) => { s.put('cloth_line', -1.7, -0.9); s.put('cloth_line', 1.7, -0.9); s.put('crate', 0, -0.4, 0.2, { scale: 0.7 }); s.put('candles', 3.4, -0.4); };
/** Färbebottiche: Weiß, Grau und Taubenblau, dahinter trocknen die Bahnen */
export const vats = (s: Stage) => { slab(s, 3.8, 2.6, G.stone, -1.4); s.put('cloth_line', -1.7, -3); s.put('cloth_line', 1.7, -3); for (const i of [-1, 0, 1]) s.put('barrel', i * 1.6, -1.5, 0, { scale: 1.3 }); s.put('table', 3.4, -0.7, -0.4, { scale: 0.85 }); s.put('crate', -3.4, -0.7, 0.3); };

// ------------------------------------------------------------ Haus
/** Gesindeküche: Der Herd ist warm, das Frühstück für Linn steht bereit, seit hundert Jahren jeden Morgen neu */
export const kitchen = (s: Stage) => { slab(s, 4, 2.8, G.tile, -1.4); landmark(s, 'forge_ruin', -2.6, 2.4, { ground: G.tile }); s.put('table', -2.8, 0.2, 0.2); s.put('barrel', 3.5, -1.8); s.put('urn', 2.8, -0.7); s.put('flour_sacks', -3.8, -1.6, 0.1, { variant: 1, scale: 0.9 }); };
/** Anrichte: gestapeltes Geschirr, Tischtücher, ein Zettel mit Albrechts Anweisungen */
export const pantry = (s: Stage) => { slab(s, 3.8, 2.4, G.tile, -1.4); s.put('bookshelf', -1.7, -2.9, 0, { scale: 0.95 }); s.put('bookshelf', 0.4, -2.9, 0, { scale: 0.95 }); s.put('crate', 2.4, -2.7, 0.1); s.put('barrel', 3.5, -2.2); s.put('table', -0.8, -0.9, 0.05); s.put('urn', 2.2, -1.2); };
/** Dienertisch: Hier haben zwölf Leute gegessen, jeder Platz trägt ein Namensschild */
export const staffTable = (s: Stage) => { s.put('long_table', 0, -1.2); for (const k of [-1, 1]) { s.put('garden_bench', k * 0.95, -2.4, 0, { scale: 0.9 }); s.put('garden_bench', k * 0.95, 0, Math.PI, { scale: 0.9 }); } s.put('candles', 2.4, -1.3); s.put('urn', -2.4, -1.4); };
/** Wäschekammer: Leintücher bis unter die Decke */
export const linen = (s: Stage) => { slab(s, 3.4, 2.2, G.wood, -1.3); for (const i of [-1, 0, 1]) s.put('bookshelf', i * 2, -2.8, 0, { scale: 0.9 }); s.put('crate', -2.3, -1, 0.1); s.put('crate', -1.2, -1.2, 0.4, { scale: 0.85 }); s.put('cloth_line', 1.6, -0.8, 0.2, { scale: 0.8 }); };
/** Kutschhof: Albrecht hat hier die Wagen einteilen lassen. Der Platz für den Schlitten ist leer. */
export const coaches = (s: Stage) => { slab(s, 4.2, 2.8, G.stone, -1.4); s.put('cart', -2.6, -2, 0.1); s.put('fence', 0.6, -3.3); s.put('banner', 2.6, -3.1); s.put('lantern', 2.6, -1.8); s.put('barrel', 3.8, -1.4); s.put('log', 0.7, -1.2, Math.PI / 2, { ...FLAT, scale: 0.7 }); s.put('crate', -3.9, -0.4, 0.4); };

// ------------------------------------------------------------ Garten
/** Rosenbogen über der Bank, Linns Lieblingsplatz am Nachmittag */
export const bower = (s: Stage) => { s.paint(3, G.stone, 0.6, 0, -0.9); s.put('sun_gate', 0, -2, 0, { inSolid: true, scale: 1.05 }); s.put('garden_bench', 0, -2.6); s.put('flower_bed', -2.9, -1.2, 0.3); s.put('flower_bed', 2.9, -1.2, -0.3); s.put('urn', -1.7, 0); s.put('urn', 1.7, 0); };
/** Beetrondell mit einem Standbild: Karhaz trägt seine kleine Tochter auf den Schultern */
export const monument = (s: Stage) => { s.paint(3.4, G.path, 0.5, 0, -1.4); landmark(s, 'statue', -1.8, 0.8, { scale: 1.4, ground: G.stone }); for (const [x, z, a] of [[-2.7, -1.8, Math.PI / 2], [2.7, -1.8, Math.PI / 2], [-1.6, 0, 0], [1.6, 0, 0]] as const) s.put('flower_bed', x, z, a, { scale: 0.85 }); };
/** Glaswand mit Töpfen: Hier zieht der Gärtner Zitronenbäume vor */
export const glasshouse = (s: Stage) => { slab(s, 4.4, 2.6, G.tile, -1.5); for (const i of [-1, 0, 1]) s.put('greenhouse_wall', i * 3, -3.3, 0, { inSolid: true }); for (const i of [-1, 1]) s.put('greenhouse_wall', i * 4.4, -1.9, Math.PI / 2, { inSolid: true }); s.put('table', -2, -2.2, 0.05, { scale: 0.9 }); s.put('apple_tree', 2.4, -2.1, 0, { scale: 0.7 }); s.put('urn', -0.2, -2.3); s.put('urn', 0.7, -2.3); s.put('flower_bed', 0, -0.8); };
/** Musikplatz: Pfeiler im Halbkreis, Bänke für die Zuhörer */
export const bandstand = (s: Stage) => { s.paint(3.6, G.tile, 0.4, 0, -1.2); s.ring('pillar', 5, 3.4, { from: Math.PI * 0.62, to: Math.PI * 1.38, scale: 0.9 }); s.put('table', 0, -1.8, 0, { scale: 0.8 }); s.put('garden_bench', -1.6, 0.4, Math.PI - 0.2); s.put('garden_bench', 1.6, 0.4, Math.PI + 0.2); s.put('lantern', 2.8, -0.4); };
/** Torbogen genau über einem Weg, kurz hinter dem Raumrand und quer zur Fahrbahn. Vorn im Bild entfällt er. */
export function arch(x: RoomCtx, l: GenLink, scale: number, out = 1.2): Stage | null {
  const r = x.room, pts = l.a === r ? l.pts : [...l.pts].reverse(), i = pts.findIndex((q) => dist(q.x, q.z, r.x, r.z) > r.r + out); if (i < 1 || i + 1 >= pts.length) return null;
  const q = pts[i]!, a = pts[i - 1]!, b = pts[i + 1]!, s = x.mid(Math.atan2(a.x - b.x, a.z - b.z)), at = { x: q.x - r.x, z: q.z - r.z }, sin = Math.sin(s.rot), cos = Math.cos(s.rot), t = s.sub(at.x * cos - at.z * sin, at.x * sin + at.z * cos);
  t.put('sun_gate', 0, 0, 0, { onLane: true, inSolid: true, scale }); return t;
}
/** Gartentor: offenes Tor mit zwei Pfeilern über dem Ausgang, der zum Sommerhaus führt */
export function gardenGate(x: RoomCtx) {
  const b = x.plan.boss, far = (l: GenLink) => { const o = l.a === x.room ? l.b : l.a; return dist(o.x, o.z, b.x, b.z); }, l = x.plan.links.filter((o) => o.kind === 'main' && (o.a === x.room || o.b === x.room)).sort((p, q) => far(p) - far(q))[0], s = l && arch(x, l, 1.3); if (!s) return;
  for (const k of [-1, 1]) { s.put('lantern', k * 3.1, 0.6); s.put('flower_bed', k * 3.6, 1.4, Math.PI / 2, { scale: 0.7 }); }
}

// ------------------------------------------------------------ Heuboden
/** Linns Versteck: Decke, Bücher, eine Kiste voller Schätze und ein Guckloch, durch das man das Sommerhaus sieht */
export function hayloft(x: RoomCtx) {
  const a = x.spots[1] ?? x.spots[0]! + 1.2, b = x.spots[2] ?? a + 1.2, put = (v: number, m: number, fn: (s: Stage) => void) => fn(x.at(v, wall(x, v) - m));
  put(a, 1.3, (s) => { s.put('haystack', -0.8, 0, 0, { scale: 0.9 }); s.put('haystack', 1, -0.2, 1, { scale: 0.7 }); }); put(b, 1.2, (s) => { s.put('fur_rug', 0, 0.6); s.put('crate', -0.8, 0, 0.2, { scale: 0.7 }); s.put('lantern', 0.9, 0); });
  x.rim(9, x.room.r - 0.7, (s, i) => row(s, ['haystack', 'crate', null, 'barrel'], i, 0.6), 0.55); x.mid().litter(['straw_mat'], 2, 2.6);
}

// ------------------------------------------------------------ Wintergarten
/** Boden: helle Fliesen, vier Wege von den Fenstern zur Mitte, außen ein Beet */
export function hallFloor(x: RoomCtx, rot: number) {
  const { c, room: r } = x; c.paint(sdCircle(r.x, r.z, r.r), r, r.r + 1, G.tile); c.paint((px, pz) => Math.abs(dist(px, pz, r.x, r.z) - r.r * 0.8) - 0.9, r, r.r + 1, G.stone);
  for (let k = 0; k < 2; k++) c.paint(sdBox(r.x, r.z, 1.4, r.r, rot + (k * TAU) / 4), r, r.r + 2, G.stone); c.paint(sdCircle(r.x, r.z, 4.2), r, 6, G.wood);
}
/** Glaswände rundum, dahinter das Sommerhaus. Vorn im Bild stehen nur Beete, damit man alles sieht. */
export function hallDress(x: RoomCtx) {
  const { c, room } = x, r = room.r, lights = c.interactables.filter((i) => isCover(i) && i.roomId === room.id), rot = Math.atan2(lights[0]!.x - room.x, lights[0]!.z - room.z), n = 36;
  for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; const window = i % 9 === 0; if (near(x, a, window ? 0.1 : 0.25)) continue; x.at(a, r + 0.25).put('greenhouse_wall', 0, 0, 0, { inSolid: true, ...(window ? { tall: true, onLane: true } : {}) }); }
  for (const l of x.plan.links) if (l.a === room || l.b === room) arch(x, l, 1.4, 1.8);
  // Das Haus schließt hinten an den Wintergarten an
  for (const k of [-0.5, 0, 0.5]) { const a = BACK + k; if (!near(x, a, 0.42)) x.at(a, r + 5.2).put('farmhouse', 0, 0, 0, { inSolid: true, scale: k ? 1.05 : 1.25 }); }
  const open = (a: number, g: number) => !near(x, a, 0.34) && lights.every((i) => Math.abs(wrapAngle(Math.atan2(i.x - room.x, i.z - room.z) - a)) > (i.kind === 'sun_shutter' ? g : 0.1));
  // Linns Platz: Hier wird am Ende ihre Laterne abgestellt
  const seat = Array.from({ length: 40 }, (_, i) => BACK + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * TAU) / 40).find((a) => open(a, 0.24)) ?? BACK + 0.6; eventDef('morning_lantern')?.place(x.at(seat, r - 1.7), x);
  let k = 0; x.rim(40, r - 0.9, (s, _i, a) => { if (!open(a, 0.17) || Math.abs(wrapAngle(a - seat)) < 0.22) return; row(s, ['flower_bed', 'urn', 'flower_bed', 'garden_bench', 'flower_bed', 'urn'], k++, 0.85); }, 0.3);
}

// ------------------------------------------------------------ Am Weg
type Zone = 'field' | 'village' | 'garden';
export interface Way { name: string; zone?: Zone[]; /** nur auf breiten Hauptwegen */ main?: true; /** wird an jeder dritten Stelle des Wegs gerufen; x = Kante des Wegs auf dieser Seite */ dress(s: Stage, i: number, side: number, x: number): void }
const face = (side: number) => -side * 1.57;
/** Jeder Weg bekommt sein eigenes Bild, ohne Wiederholung innerhalb eines Laufs */
export const WAYS: Way[] = [
  { name: 'Weg durchs Korn', zone: ['field'], dress: (s, i, side, x) => { for (const z of [-2, -0.4, 1.2, 2.6]) for (const o of [0.5, 2.1]) if (s.rng.chance(0.85)) s.put('wheat', x + side * o, z + s.rng.range(-0.2, 0.2), s.rng.range(-0.2, 0.2)); if (i % 4 === 1 && side > 0) s.put('lantern', x, 0); } },
  { name: 'Allee der Apfelbäume', dress: (s, i, side, x) => { s.put('apple_tree', x + side * 0.7, 0, s.rng.range(0, TAU), { scale: s.rng.range(1, 1.2) }); if (i % 3 === 1 && side < 0) s.put('crate', x - 0.2, 1.7, 0.4, { scale: 0.8 }); } },
  { name: 'Zaun mit Milchkannen', zone: ['field', 'village'], dress: (s, i, side, x) => { if (side < 0) for (const z of [-1.7, 1.7]) s.put('fence', x - 0.3, z, 1.57); else if (i % 3 === 0) { s.put('barrel', x + 0.3, 0); s.put('barrel', x + 0.5, 1, 0, { scale: 0.85 }); } else if (i % 3 === 1) s.put('garden_bench', x + 0.4, 0, -1.57); } },
  { name: 'Weg zwischen Heuhaufen', zone: ['field'], dress: (s, i, side, x) => { if ((i + (side > 0 ? 1 : 0)) % 2) s.put('haystack', x + side * 1.2, 0, s.rng.range(0, TAU), { scale: s.rng.range(0.75, 1.05) }); else if (i % 4 === 0) s.put('cart', x + side * 1.4, 0.4, 0.3 * side, { scale: 0.9 }); } },
  { name: 'Wäsche am Wegrand', zone: ['field', 'village'], dress: (s, i, side, x) => { if (side < 0 || i % 3 === 0) s.put('cloth_line', x + side * 0.8, 0, 1.57, { variant: i }); else if (i % 3 === 1) s.put('crate', x + 0.4, 0, 0.3, { scale: 0.8 }); } },
  { name: 'Blumenrain', dress: (s, i, side, x) => { s.put('flower_bed', x + side * 0.3, 0, 1.57, { variant: i }); if (i % 4 === 2 && side > 0) s.put('garden_bench', x + 1.1, 1.8, -1.57); } },
  { name: 'Prozessionsweg zur Kapelle', zone: ['village', 'garden'], dress: (s, i, side, x) => { if (i % 3 === 0) s.put('statue', x + side * 0.7, 0, face(side), { scale: 0.85 }); else s.put(i % 3 === 1 ? 'candles' : 'flower_bed', x + side * 0.1, 0, face(side), { scale: 0.8, light: side > 0 ? undefined : false }); } },
  { name: 'Weg der Laternen', zone: ['village', 'garden'], dress: (s, i, side, x) => { if (i % 2 === (side > 0 ? 0 : 1)) s.put('lantern', x, 0, face(side)); else s.put('urn', x + side * 0.2, 0.5); } },
  { name: 'Schilfpfad am Bach', dress: (s, i, side, x) => { for (const z of [-1.4, 0.2, 1.7]) if (s.rng.chance(0.75)) s.put('reeds', x + side * s.rng.range(0.2, 1.2), z, s.rng.range(0, TAU), { inSolid: true }); if (i % 4 === 1 && side < 0) s.put('stump', x, 0); } },
  { name: 'Rosenbögen', zone: ['garden'], main: true, dress: (s, i, side, x) => { if (i % 4 === 1) { if (side > 0 && i > 3 && !s.c.isFront(s.x, s.z)) s.put('sun_gate', 0, 0, 0, { onLane: true, scale: 1.4 }); return; } s.put('flower_bed', x + side * 0.2, 0, 1.57, { scale: 0.9 }); } },
  { name: 'Hier haben sie gerastet', dress: (s, i, side, x) => { if ((i + (side > 0 ? 1 : 0)) % 2) { s.put('straw_mat', x + side * 0.5, 0, Math.PI / 2 - s.rot); s.put('urn', x + side * 0.2, 0.9, 0, { scale: 0.7 }); } else if (i % 4 === 0) s.put('lantern', x + side * 0.2, 0); } },
  { name: 'Bienenweg', zone: ['field', 'village'], dress: (s, i, side, x) => { if (i % 2 === 0 && side < 0) s.put('beehive', x - 0.4, 0, face(side)); else if (side > 0 || i % 2) s.put('flower_bed', x + side * 0.3, 0, 1.57, { scale: 0.75 }); } },
  { name: 'Hohlweg mit Feldsteinen', zone: ['field'], dress: (s, i, side, x) => { s.put(i % 3 === 1 ? 'rock_large' : 'rock', x + side * 0.6, 0, 0, { scale: i % 3 === 1 ? 0.65 : 1 }); s.put('bush', x + side * 0.9, 1.7); } },
  { name: 'Weg der Fuhrwerke', zone: ['village'], dress: (s, i, side, x) => { if (i % 4 === 0 && side > 0) s.put('cart', x + 0.9, 0, -0.4, { scale: 0.95 }); else if (i % 4 === 2) { s.put('crate', x + side * 0.3, 0, 0.2); s.put('flour_sacks', x + side * 0.7, 1.4, 0, { scale: 0.75 }); } else s.put('fence', x + side * 0.3, 0, 1.57); } },
  { name: 'Heckenweg im Schlossgarten', zone: ['garden'], dress: (s, i, side, x) => { for (const z of [-1.5, 0, 1.5]) s.put('bush', x + side * 0.4, z, 0, { scale: 1.1 }); if (i % 3 === 1) s.put('urn', x, 0); } },
  { name: 'Pfad der Wegsteine', dress: (s, i, side, x) => { if (i % 2 === (side > 0 ? 0 : 1)) s.put('rune_stone', x + side * 0.2, 0, face(side), { scale: 0.8, light: false }); else s.put('bush', x + side * 0.6, 0.4); } },
];
export const zoneOf = (l: GenLink): Zone => { const d = (l.a.depth + l.b.depth) / 2; return d < 0.38 ? 'field' : d < 0.72 ? 'village' : 'garden'; };
/** Verteilt die Wegbilder auf die Verbindungen einer Karte: zuerst, was zur Gegend passt */
export function castWays(c: MapCanvas, p: Plan): Map<GenLink, Way> {
  let deck: Way[] = []; const out = new Map<GenLink, Way>();
  for (const l of p.links) { if (l.kind === 'secret') continue; if (!deck.length) deck = c.rng.shuffle([...WAYS]); const z = zoneOf(l), i = deck.findIndex((w) => (!w.zone || w.zone.includes(z)) && (!w.main || l.kind === 'main')), w = deck.splice(Math.max(0, i), 1)[0]!; out.set(l, w); }
  return out;
}
/** Kleine Szene hinter dem Tuch am Weg */
export const NOOKS: ((s: Stage) => void)[] = [
  (s) => { s.put('garden_bench', 0, -2.4); s.put('flower_bed', -1.9, -2, 0.4, { scale: 0.7 }); },
  (s) => { s.put('straw_mat', -0.9, -2.3, Math.PI / 2 - s.rot); s.put('straw_mat', 1.2, -2.4, Math.PI / 2 - s.rot); s.put('urn', 0.2, -2.8); },
  (s) => { s.put('haystack', -0.8, -2.8, 0, { scale: 0.8 }); s.put('crate', 1.2, -2.5, 0.3); },
  (s) => { s.put('beehive', -0.7, -2.6); s.put('beehive', 0.8, -2.7); s.put('flower_bed', 2.2, -1.8, 1, { scale: 0.6 }); },
  (s) => { s.put('rune_stone', 0, -2.7, 0, { light: false }); s.put('candles', 1.1, -2.4); s.put('flower_bed', -1.4, -2.3, 0, { scale: 0.6 }); },
  (s) => { s.put('table', 0, -2.6); s.put('urn', 1.5, -2.4); s.put('barrel', -1.7, -2.5); },
];

// ------------------------------------------------------------ Boden
/** Wege laufen durch die Räume weiter; Acker, Pflaster und Dielen behalten ihren Belag, auf dem Acker bleibt eine Fahrspur. */
export function tracks(c: MapCanvas, p: Plan) {
  for (const l of p.links) if (l.kind !== 'secret') for (const r of [l.a, l.b]) for (const q of l.pts) {
    const d = dist(q.x, q.z, r.x, r.z); if (d > r.r * 1.15 || d < (r === p.boss ? 99 : r.core ? r.core + 2.2 : 0)) continue; const main = l.kind === 'main';
    c.each(sdCircle(q.x, q.z, main ? 1.3 : 0.8), q, 4, 0.6, (i) => { const g = c.ground[i]; if (!c.solid[i] && (g === G.grass || g === G.moss || g === G.field)) c.ground[i] = main ? G.path : G.dirt; });
  }
}
/** Nutzbares Stück Land zwischen den Wegen: Äcker am Anfang, Streuobst dahinter. Nur Bild, begehbar bleibt nur, was es war. */
export function meadows(c: MapCanvas) { c.speckle(G.grass, G.moss, 11, 0.66, 21); c.speckle(G.grass, G.dirt, 7, 0.86, 22); }
