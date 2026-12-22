import { SOLID, type RegionId } from '../contracts/ids';
import type { LevelMap, MapRoom } from '../contracts/sim';

/** Wie ein Ort nachhallt, abgeleitet aus dem, was man dort sieht. Reine Rechnung auf der Karte, siehe docs/SOUNDDESIGN.md, 6. */
export type RoomClass = 'platz' | 'wald' | 'hof' | 'schlucht' | 'halle' | 'kammer' | 'wasserhalle' | 'wasserflaeche' | 'lavakessel' | 'leere' | `arena_${Exclude<RegionId, 'hub'>}`;

const HALL = /Kapelle|Kirche|Halle|Saal|Gruft|Thron|Sakristei|Skriptorium|Bibliothek|Waschhaus|Schenke|Sternwarte|Tempel|Große Esse|Reliquiar/;
/** Strahlen je Raum, ihre größte Länge und Schrittweite in m */ const RAYS = 24, REACH = 26, STRIDE = 0.7;
const FREE = -1, OUTSIDE = -2;

/** Füllung einer Zelle: SOLID.*, FREE oder OUTSIDE */
function cell(m: LevelMap, x: number, z: number): number {
  const cx = Math.floor(x), cz = Math.floor(z);
  if (cx < 0 || cz < 0 || cx >= m.w || cz >= m.h) return OUTSIDE;
  const i = cz * m.w + cx;
  return m.solid[i] ? m.fill[i]! : FREE;
}

/** Anteil der Strahlen, die auf die jeweilige Füllung treffen; ausgehend von der freien Zelle nächst der Raummitte. */
export function surroundings(m: LevelMap, r: Pick<MapRoom, 'x' | 'z'>): number[] {
  let { x, z } = r;
  for (let k = 0; k < 200 && cell(m, x, z) !== FREE; k++) { x = r.x + Math.sin(k * 2.4) * k * 0.12; z = r.z + Math.cos(k * 2.4) * k * 0.12; }
  const share = new Array<number>(8).fill(0);
  for (let k = 0; k < RAYS; k++) {
    const a = (k / RAYS) * Math.PI * 2, sx = Math.sin(a), cz = Math.cos(a);
    for (let d = 1; d < REACH; d += STRIDE) { const f = cell(m, x + sx * d, z + cz * d); if (f === FREE) continue; if (f >= 0) share[f]! += 1 / RAYS; break; }
  }
  return share;
}

export function classOf(m: LevelMap, r: MapRoom): RoomClass {
  const s = surroundings(m, r), stone = s[SOLID.wall]! + s[SOLID.ruin]!, cliff = s[SOLID.cliff]!, region = m.regionId;
  if (region === 'hub') return stone >= 0.4 ? 'hof' : cliff >= 0.3 ? 'schlucht' : 'platz';
  if (r.type === 'secret') return 'kammer';
  if (r.type === 'boss') return `arena_${region}`;
  if (region === 'sanctum') return HALL.test(r.name) || stone + cliff >= 0.35 ? 'wasserhalle' : 'wasserflaeche';
  if (HALL.test(r.name)) return 'halle';
  if (s[SOLID.void]! >= 0.5) return 'leere';
  if (s[SOLID.lava]! >= 0.5) return 'lavakessel';
  if (cliff >= 0.45) return 'schlucht';
  if (stone >= 0.4) return 'hof';
  if (s[SOLID.forest]! >= 0.4) return 'wald';
  return region === 'woods' ? 'wald' : 'platz';
}

/** Klasse je Raum einer Karte und der Raum, in dem man steht. Einmal beim Kartenladen anlegen. */
export class RoomMap {
  readonly classes: RoomClass[];
  private at = 0;
  constructor(readonly map: LevelMap) { this.classes = map.rooms.map((r) => classOf(map, r)); }

  /** Index des Raums mit der kleinsten Entfernung im Verhältnis zu seiner Größe; erst ein deutlich näherer Raum übernimmt. */
  update(x: number, z: number): number {
    const near = (r: MapRoom) => Math.hypot(r.x - x, r.z - z) / r.r;
    let best = this.at, dist = this.map.rooms[best] ? near(this.map.rooms[best]!) * 0.85 : Infinity;
    for (const [i, r] of this.map.rooms.entries()) { const d = near(r); if (d < dist) { dist = d; best = i; } }
    return (this.at = best);
  }
  get index() { return this.at; }
  get room(): MapRoom | undefined { return this.map.rooms[this.at]; }
  get current(): RoomClass { return this.classes[this.at] ?? 'platz'; }
}
