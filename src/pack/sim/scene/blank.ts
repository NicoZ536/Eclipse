import { SOLID } from '../../../contracts/ids';
import { BACK } from '../../../sim/world/gen/canvas';
import { type Blank, blankOf } from '../../shape/scene';
import type { Origin } from './work';

/** Rand aus gefülltem Gelände: Dort endet die Kamera, dahinter zeichnet das Spiel seine Umgebung */ const RIM = 6;
let last: { key: string; o: Origin } | null = null;
/** Urfassung einer eigenen leeren Karte: ebener Boden, ein Startraum, sonst nichts. Gleiche Angaben ergeben dasselbe Objekt, damit Schlüssel und Ergebnisse gültig bleiben. */
export function blankOrigin(raw: Blank): Origin {
  const b = blankOf(raw), key = JSON.stringify([b.w, b.h, b.ground, b.fill, b.room, b.title]); if (last?.key === key) return last.o;
  const { w, h } = b, n = w * h, solid = new Uint8Array(n).fill(1), fill = new Uint8Array(n).fill(b.fill || SOLID.cliff), ground = new Uint8Array(n).fill(b.ground), x = w / 2, z = h / 2, r = b.room ? Math.min(b.room, w / 2 - RIM, h / 2 - RIM) : Math.min(w, h) / 2 - RIM;
  for (let cz = RIM; cz < h - RIM; cz++) for (let cx = RIM; cx < w - RIM; cx++) if (!b.room || (cx + 0.5 - x) ** 2 + (cz + 0.5 - z) ** 2 < r * r) { solid[cz * w + cx] = 0; fill[cz * w + cx] = SOLID.none; }
  last = { key, o: { w, h, solid, fill, ground, props: [], lights: [], interactables: [], gates: [], rooms: [{ id: 0, type: 'start', x, z, r, name: b.title, links: [], depth: 0, tags: [] }], spawn: { x, z, facing: BACK + Math.PI }, arena: null } }; return last.o;
}
