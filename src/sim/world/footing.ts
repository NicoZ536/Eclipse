/**
 * Startplatz für Gegner: frei, in keinem gezeichneten Ding und mit einem Ausweg, durch den der eigene Körper passt.
 * Freier Boden allein genügt nicht: Zwischen Holzstapel und Zaun ist Platz zum Stehen, aber kein Weg hinaus, und Fässer, Truhen und Tafeln haben keinen Stoßkörper.
 */
import type { Interactable, LevelMap } from '../../contracts/sim';
import type { World } from '../World';
import { isFree, pathClear } from '../movement';
import { jammed, slab, thingSpot, type Shape, type Spot } from './gen/outline';
import { loose } from './gen/mingle';
import { hasOutlines } from './gen/outlineTable';
import { takenOf, type Taken } from './gen/room';
import { isInside, isTrapped } from './rescue';
import { bars } from './shared';

/** Suchraster und Reichweite des Auswegs in Metern: So weit hinaus oder über so viel Fläche muss der Körper kommen */
const STEP = 0.25, FAR = 9, ROOMY = 30, SPAN = Math.ceil(FAR / STEP) + 1, WIDE = SPAN * 2 + 1;
const seen = new Uint8Array(WIDE * WIDE), stack: number[] = [];
/** Beim Gehen schiebt sich ein Körper an Kanten vorbei, an denen er im Raster hängen bliebe */ const SLIP = 0.94;
/** Findet ein Körper dieser Größe von hier aus eigener Kraft hinaus? */
export function hasWayOut(w: World, x: number, z: number, r: number): boolean {
  seen.fill(0); stack.length = 0; const mid = SPAN * WIDE + SPAN; seen[mid] = 1; stack.push(mid); let cells = 0;
  while (stack.length) {
    const at = stack.pop()!, i = (at % WIDE) - SPAN, j = Math.floor(at / WIDE) - SPAN; if ((i * i + j * j) * STEP * STEP >= FAR * FAR || ++cells * STEP * STEP >= ROOMY) return true;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const k = at + dj * WIDE + di; if (seen[k]) continue; seen[k] = 1; if (isFree(w, x + (i + di) * STEP, z + (j + dj) * STEP, r * SLIP)) stack.push(k); }
  }
  return false;
}

/** Durch Gras, Schnee und Knochen darf er kommen, nicht durch Säcke und Kerzen, auch wenn sie keinen Stoßkörper haben. Leuchtpilze reichen bis zur Schulter. */
const firm = (p: LevelMap['props'][number]) => p.collide > 0 || p.kind === 'mushroom_glow' || !loose(p.kind);
/** Umrisse dieser Requisiten, einmal je Karte */
const props = new WeakMap<LevelMap, Taken>();
const propsOf = (m: LevelMap) => { let t = props.get(m); if (!t) props.set(m, (t = takenOf({ props: m.props.filter(firm), interactables: [], gates: [], lights: [] }))); return t; };
/** Rechnet die Umrisse vorab, etwa hinter dem Ladebild: Sonst entstehen sie im ersten Takt des ersten Kampfes */ export const prepareFooting = (m: LevelMap): void => { if (hasOutlines()) propsOf(m); };
/** Umriss eines Stehenden bis Kopfhöhe: Unter Baumkronen und Bögen darf er stehen */
const bodies = new Map<number, Shape>();
function bodyOf(r: number): Shape { let s = bodies.get(r); if (!s) { const full = slab(r * 2, r * 2, true); bodies.set(r, (s = { ...full, bits: full.bits.map((v) => v & 7), grid: full.grid.map((v) => v & 7) })); } return s; }
const solid = (i: Interactable) => !(i.kind === 'breakable' && i.state) && i.kind !== 'rune_plate' && i.kind !== 'npc';

/** Nächster guter Startplatz. `from` wie bei `freeSpot`: geradlinig erreichbar. Mit `roomId` muss er auch von den Helden zu erreichen sein. Findet sich auf acht Meter (für Gegner eines Raums auf vierzehn: Ein Koloss passt nicht in jede Hälfte) nichts Gutes, bleibt es beim üblichen freien Platz. */
export function footing(w: World, x: number, z: number, r: number, o: { from?: { x: number; z: number }; roomId?: number } = {}): { x: number; z: number } {
  const { from, roomId = -1 } = o, shut = w.state.gates.some((g) => g.closed && bars(g, roomId) && g.look !== 'hidden') && w.map.rooms.some((q) => q.id === roomId);
  const body: Spot | null = hasOutlines() ? { kind: 'person', x, z, rot: 0, scale: 1, shape: bodyOf(r), thing: true } : null, things = body ? w.state.interactables.filter((i) => solid(i) && Math.abs(i.x - x) < 14 && Math.abs(i.z - z) < 14).map(thingSpot).filter((s): s is Spot => !!s) : [];
  const clear = (px: number, pz: number) => { if (!body) return true; body.x = px; body.z = pz; return !propsOf(w.map).hit(body) && !things.some((t) => jammed(body, t)); };
  const sound = (px: number, pz: number) => isFree(w, px, pz, r) && (!from || pathClear(w, from.x, from.z, px, pz)) && (roomId < 0 || !isTrapped(w, { x: px, z: pz })) && (!shut || isInside(w, roomId, { x: px, z: pz })) && hasWayOut(w, px, pz, r);
  // Der übliche freie Platz zuerst: Nur wer dort schlecht stünde, rückt weiter.
  const usual = w.freeSpot(x, z, r, from); if (clear(usual.x, usual.z) && sound(usual.x, usual.z)) return usual;
  for (const strict of [true, false]) for (let d = 0; d <= (roomId < 0 ? 8 : 14); d += 0.5) for (let k = 0; k < (d ? 14 : 1); k++) {
    const a = (k / 14) * Math.PI * 2 + d, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; if ((!strict || clear(px, pz)) && sound(px, pz)) return { x: px, z: pz };
  }
  return usual;
}
