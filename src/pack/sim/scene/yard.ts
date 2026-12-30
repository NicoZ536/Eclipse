import type { LevelMap, MapRoom, RoomType } from '../../../contracts/sim';
import { hash2, Rng } from '../../../core/rng';
import { hypot } from '../../../core/math';
import { MapCanvas } from '../../../sim/world/gen/canvas';
import type { GenLink, GenRoom, Plan } from '../../../sim/world/gen/plan';

/** Werkbank: dieselbe Zeichenfläche, auf der der Kartenbau arbeitet, über einer schon fertigen Karte. So setzt der Editor Räume und Ereignisse mit den Bausteinen des Spiels. */
export function benchOf(map: LevelMap, seed: number): MapCanvas {
  const c = new MapCanvas(map.w, map.h, new Rng(seed), 1, 0); c.solid = map.solid; c.fill = map.fill; c.ground = map.ground; c.props = map.props; c.lights = map.lights; c.interactables = map.interactables; c.gates = map.gates; c.stages = map.rooms;
  /* baut nebenbei das Nachbarschaftsverzeichnis der Requisiten auf */ c.removeProps(() => false); return c;
}
/** Was die Werkbank ersetzt statt verändert hat, kommt zurück in die Karte. */
export function finishBench(map: LevelMap, c: MapCanvas): void { map.props = c.props; map.lights = c.lights; map.interactables = c.interactables; map.gates = c.gates; }
/** Fester Startwert aus einer Kennung: dieselbe Kennung ergibt überall dasselbe Ergebnis */
export function seedOf(id: string, salt = 0): number { let n = salt; for (let i = 0; i < id.length; i++) n = hash2(n, id.charCodeAt(i)); return n; }

const SLOT: Partial<Record<RoomType, GenRoom['slot']>> = { start: 'start', combat: 'fight', elite: 'key', camp: 'camp', secret: 'secret', boss: 'boss' };
export const genRoom = (r: MapRoom): GenRoom => ({ ...r, tags: [...r.tags], links: [...r.links], slot: SLOT[r.type] ?? 'side', core: 0, lock: r.tags.includes('lock') });
/** Plan, wie ihn die Bausteine erwarten: alle Räume der Karte und die bekannten Verbindungen, notfalls gerade */
export function planOf(map: LevelMap, own: readonly GenLink[] = []): Plan {
  const rooms = map.rooms.map(genRoom), byId = new Map(rooms.map((r) => [r.id, r])), links: GenLink[] = own.map((l) => ({ ...l, a: byId.get(l.a.id)!, b: byId.get(l.b.id)! })), start = rooms.find((r) => r.type === 'start') ?? rooms[0]!;
  for (const a of rooms) for (const id of a.links) { const b = byId.get(id); if (b && a.id < b.id && !links.some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a))) links.push({ a, b, kind: 'main', pts: line(a, b), trail: [], width: 6 }); }
  return { w: map.w, h: map.h, rooms, links, start, boss: rooms.find((r) => r.type === 'boss') ?? start, layout: 'editor', byKey: {} };
}
type Pt = { x: number; z: number };
export function line(a: Pt, b: Pt, step = 2): Pt[] { const n = Math.max(2, Math.ceil(hypot(b.x - a.x, b.z - a.z) / step)); return Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })); }

/** Raum nach seinem Namen im Projekt: `start`, `boss`, `r3` oder ein selbst angelegter (`made:…`) */
export function roomNamed(map: Pick<LevelMap, 'rooms'>, own: ReadonlyMap<string, number>, name: unknown): MapRoom | undefined {
  if (typeof name !== 'string' || !name) return undefined; if (own.has(name)) return map.rooms.find((r) => r.id === own.get(name)); if (name === 'start' || name === 'boss') return map.rooms.find((r) => r.type === name); const n = /^r(\d+)$/.exec(name); return n ? map.rooms[Number(n[1])] : undefined;
}
export function roomAt(map: Pick<LevelMap, 'rooms'>, x: number, z: number, /** notfalls der nächste */ nearest = false): number {
  let best = -1, d = Infinity; for (const r of map.rooms) { const q = hypot(r.x - x, r.z - z) - r.r; if (q < d) { d = q; best = r.id; } } return d <= 0.5 || nearest ? best : -1;
}
