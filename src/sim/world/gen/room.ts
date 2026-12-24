/**
 * Freiraum: Nichts steckt ineinander. Nach allen Szenen und vor dem Nachweis der Wege geht `makeRoom` einmal über die Karte und vergleicht die Umrisse der gezeichneten Modelle.
 * Ziele, Truhen und Stationen stehen fest; danach kommt Großes vor Kleinem. Wer keinen Platz hat, rückt an die nächste freie Stelle; findet sich keine, entfällt er.
 */
import type { Gate, Interactable, LightPlacement, PropPlacement } from '../../../contracts/sim';
import type { MapCanvas } from './canvas';
import { rooted } from './mingle';
import { LAYERS, SIZE, jammed, propSpot, thingSpot, type Shape, type Spot } from './outline';

type Thing = Omit<Interactable, 'id' | 'progress'>;
export type Ground = Pick<MapCanvas, 'w' | 'h' | 'solid' | 'fill'> & { lane?: Uint8Array };
export interface Yard { props: PropPlacement[]; interactables: Thing[]; lights: LightPlacement[]; gates: Pick<Gate, 'x' | 'z' | 'rot' | 'len' | 'look'>[] }

const BUCKET = 4;
/** Belegte Umrisse einer Karte, nach Nachbarschaft sortiert */
export class Taken {
  private cells = new Map<number, Spot[]>();
  add(s: Spot) { const r = s.shape.reach * s.scale; for (let x = Math.floor((s.x - r) / BUCKET); x <= Math.floor((s.x + r) / BUCKET); x++) for (let z = Math.floor((s.z - r) / BUCKET); z <= Math.floor((s.z + r) / BUCKET); z++) { const k = (x + 64) * 4096 + z + 64, l = this.cells.get(k); if (l) l.push(s); else this.cells.set(k, [s]); } }
  /** Wer steht im Weg? `skip` = gehört dazu */
  hit(s: Spot, skip?: (o: Spot) => boolean): Spot | null {
    const r = s.shape.reach * s.scale, x0 = Math.floor((s.x - r) / BUCKET), x1 = Math.floor((s.x + r) / BUCKET), z0 = Math.floor((s.z - r) / BUCKET), z1 = Math.floor((s.z + r) / BUCKET), many = x1 > x0 || z1 > z0, seen: Spot[] = [];
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (const o of this.cells.get((x + 64) * 4096 + z + 64) ?? []) { if (many) { if (seen.includes(o)) continue; seen.push(o); } if (!skip?.(o) && jammed(s, o)) return o; }
    return null;
  }
}
/** Geschlossenes Tor als schmaler Riegel über die ganze Höhe */
const bars = new Map<number, Shape>();
function gateSpot(g: Yard['gates'][number]): Spot {
  const w = Math.max(2, Math.round(g.len / SIZE)); let s = bars.get(w);
  if (!s) { const n = w * 4, all = (1 << (LAYERS.length - 1)) - 1; s = { xs: new Float32Array(n), zs: new Float32Array(n), bits: new Uint8Array(n).fill(all), x0: -Math.floor(w / 2), z0: -2, w, h: 4, grid: new Uint8Array(n).fill(all), reach: (w / 2 + 2) * SIZE, foot: n * SIZE * SIZE }; for (let i = 0; i < n; i++) { s.xs[i] = ((i % w) + s.x0 + 0.5) * SIZE; s.zs[i] = (Math.floor(i / w) + s.z0 + 0.5) * SIZE; } bars.set(w, s); }
  return { kind: 'gate', x: g.x, z: g.z, rot: g.rot, scale: 1, shape: s };
}
/** Alles, was auf einer fertigen Karte steht: Danach richten sich die Randbilder. */
export function takenOf(m: Yard): Taken { const t = new Taken(); for (const p of m.props) { const s = p.hidden ? null : propSpot(p); if (s) t.add(s); } for (const i of m.interactables) { const s = thingSpot(i); if (s) t.add(s); } return t; }
/** Was nicht in Wand und Fels gehört, hält mit seinem Fuß Abstand davon: höchstens so viele m² dürfen hineinragen */ const LEAN = 0.09, /** Mauern folgen begradigten Linien und treten so weit vor die Zellkante */ GAP = 0.3;
function inWall(g: Ground, s: Spot): boolean {
  const c = Math.cos(s.rot) * s.scale, n = Math.sin(s.rot) * s.scale, { xs, zs, bits } = s.shape; let hit = 0;
  for (let i = 0; i < xs.length; i++) { if (!(bits[i]! & 3)) continue; const x = s.x + xs[i]! * c + zs[i]! * n, z = s.z + zs[i]! * c - xs[i]! * n, x0 = Math.floor(x - GAP), x1 = Math.floor(x + GAP), z0 = Math.floor(z - GAP) * g.w, z1 = Math.floor(z + GAP) * g.w; if (g.solid[z0 + x0] || g.solid[z0 + x1] || g.solid[z1 + x0] || g.solid[z1 + x1]) hit++; }
  return hit * (SIZE * s.scale) ** 2 > LEAN;
}
/** Bauten und Wahrzeichen, an denen Regeln oder Wege hängen: Sie stehen, wo ihre Szene sie hinstellt */
const FIXED = /^(b_|lighthouse$|farmhouse$|sun_gate$|buried_colossus$|wind_stone$|frozen_fountain$|ship_stern$|bell_tower$|drop_hammer$|plinth$|straw_mat$|hammer_pad$|jetty$|boat$)/;
/** Ringe um den alten Platz, der Reihe nach weiter weg; Kleines rückt höchstens zwei, Großes drei Meter */
const RINGS = [0.25, 0.5, 0.75, 1, 1.3, 1.6, 2, 2.5, 3], TURNS = 12;

export function makeRoom(g: Ground, y: Yard, o: { /** bleibt in jedem Fall stehen */ keep?: (p: PropPlacement) => boolean } = {}): { moved: number; gone: number } {
  const taken = new Taken(), things = y.interactables, stats = { moved: 0, gone: 0 }, cell = (x: number, z: number) => Math.floor(z) * g.w + Math.floor(x), lamps = new Map<string, LightPlacement[]>(), at = (p: { x: number; z: number }) => `${p.x},${p.z}`;
  for (const l of y.lights) { const k = at(l), q = lamps.get(k); if (q) q.push(l); else lamps.set(k, [l]); }
  const dark = new Set<LightPlacement>(), shift = (p: { x: number; z: number }, to: { x: number; z: number } | null) => { for (const l of lamps.get(at(p)) ?? []) { if (to) { l.x = to.x; l.z = to.z; } else dark.add(l); } };
  /** Nächster freier Platz auf gleichem Grund; auf Laufwege rückt nichts */
  const place = (s: Spot, free: (s: Spot) => boolean, reach: number, foot: number): boolean => {
    const x = s.x, z = s.z, i = cell(x, z), solid = g.solid[i], fill = g.fill[i], lane = g.lane, onLane = !!lane?.[i];
    for (const r of RINGS) { if (r > reach) break; for (let k = 0; k < TURNS; k++) {
      const a = ((k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI * 2) / TURNS + s.rot; s.x = x + Math.sin(a) * r; s.z = z + Math.cos(a) * r; if (s.x < 2 || s.z < 2 || s.x >= g.w - 2 || s.z >= g.h - 2) continue; const j = cell(s.x, s.z); if (g.solid[j] !== solid || g.fill[j] !== fill) continue;
      if (lane && !onLane && foot > 0) { let bad = false; for (let q = 0; q < 8 && !bad; q++) { const b = (q * Math.PI) / 4; if (lane[cell(s.x + Math.sin(b) * foot, s.z + Math.cos(b) * foot)] === 1) bad = true; } if (bad || lane[j] === 1) continue; }
      if (free(s)) return true; } }
    s.x = x; s.z = z; return false;
  };
  for (const q of y.gates) if (q.look !== 'hidden' && q.look !== 'tide') taken.add(gateSpot(q));
  const pots: Thing[] = []; for (const i of things) { if (i.kind === 'breakable') { pots.push(i); continue; } const s = thingSpot(i); if (s) taken.add(s); }
  // Die Requisite IST das Ziel oder Ereignis, oder ihr Bild kommt vom Objekt an gleicher Stelle
  const lost = new Set<PropPlacement>(), stand = things.filter((i) => i.kind !== 'breakable'), own = (p: PropPlacement) => stand.some((i) => Math.abs(i.x - p.x) < 0.3 && Math.abs(i.z - p.z) < 0.3), rest: { p: PropPlacement; s: Spot; n: number; rank: number }[] = [];
  y.props.forEach((p, n) => { const s = propSpot(p); if (!s) return; if (p.hidden) return; if (FIXED.test(p.kind) || o.keep?.(p) || own(p)) { taken.add(s); return; } rest.push({ p, s, n, rank: p.collide > 0 ? s.shape.foot * p.scale * p.scale : 0 }); });
  rest.sort((a, b) => b.rank - a.rank || a.n - b.n); const potsAt = rest.findIndex((r) => r.rank < 0.9);
  const settlePots = () => { const gone = new Set<Thing>(); for (const i of pots) { const s = thingSpot(i)!, free = (q: Spot) => !taken.hit(q) && !inWall(g, q); if (!free(s)) { if (place(s, free, 2, 0.35)) { i.x = s.x; i.z = s.z; stats.moved++; } else { gone.add(i); stats.gone++; continue; } } taken.add(s); } if (gone.size) y.interactables = y.interactables.filter((i) => !gone.has(i)); };
  rest.forEach(({ p, s }, n) => {
    if (n === potsAt) settlePots(); const wild = rooted(p.kind) || !!g.solid[cell(p.x, p.z)], free = (q: Spot) => !taken.hit(q) && (wild || !inWall(g, q));
    if (!free(s)) { const from = { x: p.x, z: p.z }; if (place(s, free, p.collide > 0.9 ? 3 : 2, p.collide)) { shift(from, s); p.x = s.x; p.z = s.z; stats.moved++; } else { shift(from, null); lost.add(p); stats.gone++; return; } }
    taken.add(s);
  });
  if (potsAt < 0) settlePots();
  if (lost.size) y.props = y.props.filter((p) => !lost.has(p)); if (dark.size) y.lights = y.lights.filter((l) => !dark.has(l)); return stats;
}
