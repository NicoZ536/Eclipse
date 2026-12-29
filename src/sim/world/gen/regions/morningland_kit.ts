/**
 * Bausatz für die Abschnitte im Land im Morgen: Jeder Auftrag beschreibt Umland, Bäche, Wege, Raumformen und Räume selbst (docs/MISSIONEN.md). Grundrisse: gen/sections/morningland.ts,
 * die Räume tragen hier dieselben Zeichen. Was überall gilt, macht der Bausatz: In jedem Kampf- und Zielraum gibt es Tücher oder Läden zum Öffnen (docs/MORGENLAND.md).
 */
import type { PropKind } from '../../../../contracts/ids';
import { exact } from '../../../../core/exact';
import { TAU, dist } from '../../../../core/math';
import { GROUND, SOLID, sdCircle, type MapCanvas } from '../canvas';
import { jammed, propSpot, thingSpot } from '../outline';
import { sample, type GenLink, type GenRoom, type Plan } from '../plan';
import type { RoomCtx } from '../stage';
import { calm } from './ashlands_scenes';
import type { Shape } from './ashlands_kit';
import { cloths, homes, panes, yard } from './morningland_light';
import * as S from './morningland_scenes';
import * as T from './morningland_scenes2';
import type { Geformt } from './orte_kit';
import { lining } from './shared';
import type { RegionGen, RoomModule } from './types';

export const G = GROUND;
export interface ValeRoom extends RoomModule {
  /** Tücher im Raum; sonst vier an Zielen, drei in Kampfräumen, eines am Rastplatz */ cloths?: number;
  /** Saal, Hof oder Garten: Belag, Schnitt der Ecken, Wand aus Mauer oder Hecke, Läden an den Wänden. `rot` richtet ihn gerade aus */ walls?: { ground: number; cut?: number; hedge?: boolean; panes?: number; rot?: number };
  /** Bauernhäuser am Rand, je mit so vielen Läden */ homes?: number[];
  /** eigener Umriss (morningland_platz) statt der Raumform */ umriss?(c: MapCanvas, r: GenRoom, floor: number): void;
}
export interface ValeLook {
  /** was zwischen den Räumen liegt, solange `land` nichts anderes malt; sonst Hecken */ base?: number; /** Boden, sonst Gras */ floor?: number;
  land?(c: MapCanvas, p: Plan): void; /** Bäche als Linienzug, Hauptwege bekommen dort eine Brücke */ brooks?: [number, number][][]; /** halbe Breite der Bäche */ wide?: number;
  /** Raumform je Zeichen, `_` für alle übrigen; sonst eine runde Wiese */ shape?: Record<string, Shape>;
  /** Bild jedes Wegstücks, Name aus `T.WAYS` in der Reihenfolge der Verbindungen */ ways: string[];
  /** Dinge am Weg zwischen zwei Räumen, von Hand gesetzt (orte_kit: `amWeg`) */ legs?(c: MapCanvas, p: Plan): void;
  rooms: Record<string, ValeRoom>; /** Raum des Zwischenbosses */ mini?: string; finish?(c: MapCanvas, p: Plan): void;
}
/** Was der Kartenbau des Gebiets schon vor den Wegen wissen muss */ export type Prepare = (c: MapCanvas, p: Plan, water: Uint8Array, ways: Map<GenLink, T.Way>) => void;
const signOf = (p: Plan, r: GenRoom) => Object.keys(p.byKey).find((k) => p.byKey[k] === r)!;
export const room = (name: string, dress: (x: RoomCtx) => void, o: Partial<ValeRoom> = {}): ValeRoom => ({ name, dress, ...o });
/** Rand entlang der Wand, dem hier und da Stücke fehlen */
export const rim = (x: RoomCtx, n: number, kinds: readonly (PropKind | null)[], scale = 1, margin = 0.7) => lining(x, n, margin, (s, i) => S.row(s, kinds, i, scale));

/** Wasser entlang der Linien. Die Felder, durch die später ein Weg führt, baut `crossings` zur Brücke um. */
function stream(c: MapCanvas, lines: [number, number][][], wide: number): Uint8Array {
  const mask = new Uint8Array(c.w * c.h);
  for (const l of lines) for (const q of sample(l.map(([x, z]) => ({ x, z })), 1.2)) { const r = wide + c.noise(q.x, q.z, 14, 43) * 1.4; c.each(sdCircle(q.x, q.z, r), q, r + 1, 0.5, (j) => { mask[j] = 1; if (c.solid[j]) c.fill[j] = SOLID.water; }); }
  return mask;
}
function open(m: ValeRoom, x: RoomCtx) {
  const s = x.room.slot, goal = s === 'key'; m.shape?.(x); let n = m.cloths ?? (goal ? 4 : s === 'fight' ? 3 : s === 'camp' ? 1 : 0);
  if (m.walls) { const w = m.walls, y = yard(x, w.ground, { cut: w.cut ?? 0.3, fill: w.hedge ? SOLID.forest : SOLID.wall, ...(w.rot === undefined ? {} : { rot: w.rot }) }), k = w.panes ?? 0; if (k) { panes(x, y, k); n = m.cloths ?? Math.max(1, n - k); } }
  (m as Geformt).figur?.(x); // der Hof hat den Raum eben neu geöffnet
  if (m.homes) { homes(x, m.homes, S.doorstep); n = m.cloths ?? Math.max(1, n - m.homes.reduce((a, b) => a + b, 0)); }
  if (n) cloths(x, n);
}
/** Zuletzt: Was flach unter einem Tuch, an einem Ziel oder neben einem Laden liegt und hineinragt, entfällt */
function untangle(c: MapCanvas) { const things = c.interactables.flatMap((i) => (i.kind === 'breakable' ? [] : thingSpot(i) ?? [])); c.removeProps((p) => { if (p.hidden || p.collide > 0) return false; const s = propSpot(p); return !!s && things.some((o) => jammed(o, s)); }); }
/** Attrappen, die in einem kleinen Raum an ein Tuch oder ans Ziel stoßen, rücken ein Stück zur Seite, samt ihrem unsichtbaren Körper */
function loosen(c: MapCanvas) {
  const things = c.interactables.filter((i) => i.kind !== 'breakable');
  for (const i of things) {
    if (i.kind !== 'beat' || i.data.role !== 'decoy') continue; const others = things.flatMap((o) => (o === i ? [] : thingSpot(o) ?? [])), stuck = () => { const s = thingSpot(i); return !!s && others.some((o) => jammed(o, s)); }; if (!stuck()) continue;
    const x = i.x, z = i.z, body = c.props.find((p) => p.hidden && p.x === x && p.z === z);
    for (let k = 0; k < 48; k++) { const a = (k % 8) * (TAU / 8), r = 0.3 * (1 + Math.floor(k / 8)); i.x = x + exact.sin(a) * r; i.z = z + exact.cos(a) * r; if (!stuck() && c.clear(i.x, i.z, 0.6, { lane: true })) break; i.x = x; i.z = z; }
    if (body) { body.x = i.x; body.z = i.z; }
  }
}
export function vale(l: ValeLook, whole: RegionGen, prepare: Prepare): RegionGen {
  const floor = l.floor ?? whole.ground, fitted = new Map<string, RoomModule>();
  for (const [k, m] of Object.entries(l.rooms)) fitted.set(k, { ...m, shape: (x) => { open(m, x); } });
  return {
    ...whole, sections: undefined, base: l.base ?? SOLID.forest, ground: floor, module: (p, r) => (r.slot === 'boss' ? /* die Arena mit ihren acht Lichtplätzen gehört auch zur freien Karte */ { ...whole.boss, name: fitted.get(signOf(p, r))?.name ?? whole.boss.name } : fitted.get(signOf(p, r))), ...(l.mini ? { mini: { ...fitted.get(l.mini)!, boss: whole.mini!.boss } } : { mini: undefined }),
    land(c, p) {
      l.land?.(c, p); const ways = new Map<GenLink, T.Way>(); p.links.forEach((k, i) => { const w = T.WAYS.find((o) => o.name === l.ways[i % l.ways.length]); if (w && k.kind !== 'secret') ways.set(k, w); });
      prepare(c, p, stream(c, l.brooks ?? [], l.wide ?? 2), ways); calm(c);
    },
    room(c, r, x) { const own = r.slot === 'boss' ? undefined : l.rooms[signOf(x.plan, r)]?.umriss; if (own) return own(c, r, floor); const s = r.slot === 'boss' ? undefined : l.shape?.[signOf(x.plan, r)] ?? l.shape?._; if (s) s(c, r, x, floor); else whole.room(c, r, x); },
    finish(c, p) { l.legs?.(c, p); l.finish?.(c, p); whole.finish(c, p); loosen(c); untangle(c); },
  };
}
export { BACK, SOLID, sdBox, sdCircle, sdEllipse } from '../canvas';
export { arch, blob, bowl, court, fwd, hero, lake, posts, row, scenes, set, square, type Scene, type Shape } from './ashlands_kit';
export { S, T, dist };
export type { MapCanvas, Plan, RoomCtx };
