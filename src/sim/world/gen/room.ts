/**
 * Freiraum: Nichts steckt ineinander. Nach allen Szenen und vor dem Nachweis der Wege geht `makeRoom` einmal über die Karte und vergleicht die Umrisse der gezeichneten Modelle.
 * Ziele, Truhen und Stationen stehen fest; danach kommt Großes vor Kleinem. Wer keinen Platz hat, rückt an die nächste freie Stelle; findet sich keine, entfällt er.
 */
import { exact } from '../../../core/exact';
import type { Gate, Interactable, LightPlacement, PropPlacement } from '../../../contracts/sim';
import { bodiesOf, bodyDist } from '../../colliders';
import { isTall, type MapCanvas } from './canvas';
import { loose, rooted } from './mingle';
import { SIZE, apart, close, jammed, propSpot, slab, thingSpot, type Spot } from './outline';

type Thing = Omit<Interactable, 'id' | 'progress'>;
export type Ground = Pick<MapCanvas, 'w' | 'h' | 'solid' | 'fill'> & { lane?: Uint8Array; /** Räume: Ihre Mitte bleibt als Kampffläche frei */ stages?: MapCanvas['stages'] };
export interface Yard { props: PropPlacement[]; interactables: Thing[]; lights: LightPlacement[]; gates: Pick<Gate, 'x' | 'z' | 'rot' | 'len' | 'look'>[] }

const BUCKET = 4;
/** Belegte Umrisse einer Karte, nach Nachbarschaft sortiert */
export class Taken {
  private cells = new Map<number, Spot[]>();
  add(s: Spot) { const r = s.shape.reach * s.scale; for (let x = Math.floor((s.x - r) / BUCKET); x <= Math.floor((s.x + r) / BUCKET); x++) for (let z = Math.floor((s.z - r) / BUCKET); z <= Math.floor((s.z + r) / BUCKET); z++) { const k = (x + 64) * 4096 + z + 64, l = this.cells.get(k); if (l) l.push(s); else this.cells.set(k, [s]); } }
  /** Wer steht im Weg? `skip` = gehört dazu */
  hit(s: Spot, skip?: (o: Spot) => boolean, /** nach strengem Maß: schon die Berührung zählt */ strict = false): Spot | null {
    const r = s.shape.reach * s.scale, x0 = Math.floor((s.x - r) / BUCKET), x1 = Math.floor((s.x + r) / BUCKET), z0 = Math.floor((s.z - r) / BUCKET), z1 = Math.floor((s.z + r) / BUCKET), many = x1 > x0 || z1 > z0, seen: Spot[] = [];
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) for (const o of this.cells.get((x + 64) * 4096 + z + 64) ?? []) { if (many) { if (seen.includes(o)) continue; seen.push(o); } if (!skip?.(o) && (strict ? apart(s, o) && close(s, o) > 0.03 : jammed(s, o))) return o; }
    return null;
  }
}
/** Geschlossenes Tor samt Pfosten und dem, was daran angeweht ist, als Riegel über die ganze Höhe */
export function gateSpot(g: Yard['gates'][number]): Spot { const hidden = g.look === 'hidden'; return { kind: 'gate', x: g.x, z: g.z, rot: g.rot, scale: 1, shape: slab(g.len + (hidden ? 0 : 2.6), hidden ? 1.2 : 1.8) }; }
/** Alles, was auf einer fertigen Karte steht: Danach richten sich die Randbilder. Dort (`y`) zählen auch Äste und Streben. */
export function takenOf(m: Yard, /** Standhöhe, wo das Gelände bekannt ist */ y?: (p: PropPlacement) => number): Taken { const t = new Taken(); for (const p of m.props) { const s = p.hidden ? null : propSpot(p, !!y); if (s) t.add(y ? { ...s, y: y(p) } : s); } for (const i of m.interactables) { const s = thingSpot(i); if (s) t.add(s); } return t; }
/** Was nicht in Wand und Fels gehört, hält mit seinem Fuß Abstand davon: höchstens so viele m² dürfen hineinragen */ const LEAN = 0.09, /** Mauern folgen begradigten Linien und treten so weit vor die Zellkante */ GAP = 0.3;
export function inWall(g: Pick<Ground, 'w' | 'h' | 'solid'>, s: Spot): boolean {
  const c = exact.cos(s.rot) * s.scale, n = exact.sin(s.rot) * s.scale, { xs, zs, bits } = s.shape; let hit = 0;
  for (let i = 0; i < xs.length; i++) { if (!(bits[i]! & 3)) continue; const x = s.x + xs[i]! * c + zs[i]! * n, z = s.z + zs[i]! * c - xs[i]! * n, x0 = Math.floor(x - GAP), x1 = Math.floor(x + GAP), z0 = Math.floor(z - GAP) * g.w, z1 = Math.floor(z + GAP) * g.w; if (g.solid[z0 + x0] || g.solid[z0 + x1] || g.solid[z1 + x0] || g.solid[z1 + x1]) hit++; }
  return hit * (SIZE * s.scale) ** 2 > LEAN;
}
/** Bauten und Wahrzeichen, an denen Regeln oder Wege hängen: Sie stehen, wo ihre Szene sie hinstellt */
export const FIXED = /^(b_|lighthouse$|farmhouse$|buried_colossus$|wind_stone$|giant_ribs$|frozen_fountain$|ship_stern$|bell_tower$|drop_hammer$|plinth$|straw_mat$|hammer_pad$|jetty$|boat$|great_nail$|toll_gate$|dome_ribs$|tower_door$|ship_hull$|stage_arch$)/;
/** Wahrzeichen, die eine gezeichnete Karte selbst gesetzt hat: Sie bleiben, alles andere weicht ihnen */ export const LANDMARKS = new WeakSet<PropPlacement>();
/** Fundstücke, an deren genauem Platz nichts hängt */ const LIGHTWEIGHT = new Set<string>(['lore', 'resource']);
/** Ringe um den alten Platz, der Reihe nach weiter weg: Meist genügt eine Handbreit; nur wo alles voll ist, geht es an eine freie Stelle in der Nähe */
const RINGS = [0.25, 0.5, 0.75, 1, 1.3, 1.6, 2, 2.5, 3, 3.6, 4.3, 5], TURNS = 14, /** so weit rückt eine Requisite, ein Krug */ FAR = 5, NEAR = 2.5;

export function makeRoom(g: Ground, y: Yard, o: { /** bleibt in jedem Fall stehen */ keep?: (p: PropPlacement) => boolean; /** nur rund um diese Stellen, auf einer sonst fertigen Karte: Was dort im Weg ist, entfällt, statt zu rücken */ around?: readonly { x: number; z: number }[]; /** Von Hand gebauter Ort: höchstens so weit rücken, und wer nicht weicht, bleibt stehen */ handmade?: number; /** davon nur eine Handbreit: Unter diesem Bild liegt ein Körper, den es verdecken muss */ pinned?: (p: PropPlacement) => boolean; /** runde Plätze, die frei bleiben */ blocks?: readonly { x: number; z: number; r: number }[] } = {}): { moved: Set<PropPlacement>; gone: number } {
  const taken = new Taken(), things = y.interactables, stats = { moved: new Set<PropPlacement>(), gone: 0 }, cell = (x: number, z: number) => Math.floor(z) * g.w + Math.floor(x), lamps = new Map<string, LightPlacement[]>(), at = (p: { x: number; z: number }) => `${p.x},${p.z}`;
  for (const l of y.lights) { const k = at(l), q = lamps.get(k); if (q) q.push(l); else lamps.set(k, [l]); }
  const dark = new Set<LightPlacement>(), shift = (p: { x: number; z: number }, to: { x: number; z: number } | null) => { for (const l of lamps.get(at(p)) ?? []) { if (to) { l.x = to.x; l.z = to.z; } else dark.add(l); } };
  /** Nächster freier Platz auf gleichem Grund; auf Laufwege und vor Objekte rückt nichts */
  const place = (s: Spot, free: (s: Spot) => boolean, reach: number, foot: number): boolean => {
    if (o.around) return false; const x = s.x, z = s.z, i = cell(x, z), solid = g.solid[i], fill = g.fill[i], lane = g.lane, onLane = !!lane?.[i];
    for (const r of RINGS) { if (r > reach) break; for (let k = 0; k < TURNS; k++) {
      const a = ((k % 2 ? -1 : 1) * Math.ceil(k / 2) * Math.PI * 2) / TURNS + s.rot; s.x = x + exact.sin(a) * r; s.z = z + exact.cos(a) * r; if (s.x < 2 || s.z < 2 || s.x >= g.w - 2 || s.z >= g.h - 2) continue; const j = cell(s.x, s.z); if (g.solid[j] !== solid || g.fill[j] !== fill) continue;
      if (lane && !onLane && foot > 0) { let bad = false; for (let q = 0; q < 8 && !bad; q++) { const b = (q * Math.PI) / 4; if (lane[cell(s.x + exact.sin(b) * foot, s.z + exact.cos(b) * foot)]) bad = true; } if (bad || lane[j]) continue; }
      if (free(s)) return true; } }
    s.x = x; s.z = z; return false;
  };
  /** Hohes rückt nie zwischen die Kamera (+x, +z) und etwas, das man finden soll */
  const veils = (p: PropPlacement, s: Spot) => isTall(p.kind) && things.some((i) => { if (i.kind === 'breakable') return false; const dx = s.x - i.x, dz = s.z - i.z, along = (dx + dz) * 0.7071; return along > -0.3 && along < 4.4 && Math.abs(dx - dz) * 0.7071 < p.collide + 1; });
  /** Vor jedem Objekt bleibt Platz zum Stehen, und zur Raummitte hin rückt nichts in die Kampffläche */
  const air = (p: PropPlacement, x: number, z: number, i: { x: number; z: number }) => Math.min(...bodiesOf({ ...p, x, z }).map((b) => bodyDist(b, i.x, i.z)));
  const crowds = (p: PropPlacement, s: Spot) => p.collide > 0 && ((!o.handmade && things.some((i) => { if (i.kind === 'breakable') return false; if (Math.abs(s.x - i.x) > 6 || Math.abs(s.z - i.z) > 6) return false; const d = air(p, s.x, s.z, i); return d < 1.3 && d < air(p, p.x, p.z, i); }))
    || !!g.stages?.some((q) => { const d = exact.hypot(s.x - q.x, s.z - q.z); return d < q.r * 0.75 && d < exact.hypot(p.x - q.x, p.z - q.z) - 0.05; }));
  for (const q of y.gates) if (q.look !== 'tide') taken.add(gateSpot(q));
  const far = (p: { x: number; z: number }, d: number) => !!o.around && !o.around.some((q) => Math.abs(q.x - p.x) < d && Math.abs(q.z - p.z) < d);
  const pots: Thing[] = [], finds: Thing[] = []; for (const b of o.blocks ?? []) taken.add({ kind: 'platz', x: b.x, z: b.z, rot: 0, scale: 1, shape: slab(b.r * 2, b.r * 2, true), thing: true }); for (const i of things) { /* Der Kistenstapel der ersten Mission ist eine Sperre und bleibt liegen */ if (LIGHTWEIGHT.has(i.kind) && !i.data.event && !o.around && !o.handmade) { finds.push(i); continue; } if (i.kind === 'breakable' && !i.data.stack && !o.handmade && !far(i, 6)) { pots.push(i); continue; } const s = thingSpot(i); if (s) taken.add(s); }
  // Die Requisite IST das Ziel oder Ereignis, oder ihr Bild kommt vom Objekt an gleicher Stelle
  const lost = new Set<PropPlacement>(), stand = things.filter((i) => i.kind === 'event' || i.kind === 'quest' || i.kind === 'beat' || i.kind === 'campfire' || i.kind === 'lost_soul'), mates = new Set(stand.map((i) => { let best: PropPlacement | null = null, d = i.kind === 'quest' || i.kind === 'beat' ? 0.05 : 0.3; for (const p of y.props) { const q = exact.hypot(p.x - i.x, p.z - i.z); if (q < d && !loose(p.kind)) { d = q; best = p; } } return best; })), rest: { p: PropPlacement; s: Spot; n: number; rank: number }[] = [];
  /* Gerippe zuletzt: Steht ein Ziel oder Ereignis, das selbst eine Requisite ist, zwischen den Rippen, entfallen sie */
  const order = y.props.map((p, n) => [p, n] as const), late = order.filter(([p]) => p.kind === 'giant_ribs');
  if (late.length) order.splice(0, order.length, ...order.filter(([p]) => p.kind !== 'giant_ribs'), ...late);
  order.forEach(([p, n]) => { const s = propSpot(p); if (!s) return; const wide = s.shape.reach * s.scale; if (p.hidden || far(p, 8 + wide)) return; if (far(p, 3 + wide) || FIXED.test(p.kind) || p.kind === 'rail_track' /* kürzt erst trim, in der Flucht */ || LANDMARKS.has(p) || o.keep?.(p) || mates.has(p)) { if (p.kind === 'giant_ribs' && !far(p, 3 + wide) && taken.hit(s, undefined, true)) { lost.add(p); stats.gone++; return; } /* Gerippe rücken nicht: Unter ihren Bögen führen Wege hindurch */ taken.add(s); return; } rest.push({ p, s, n, rank: loose(p.kind) ? 0 : s.shape.foot * p.scale * p.scale * (p.collide > 0 ? 1 : 0.4) }); });
  // Fundstücke haben Vorrang vor allem, was rücken kann; nur Bauten, Zielen und Toren gehen sie aus dem Weg
  for (const i of finds) { const s = thingSpot(i)!, free = (q: Spot) => !taken.hit(q); if (!free(s) && place(s, free, NEAR, 0.3)) { i.x = s.x; i.z = s.z; } taken.add(s); }
  rest.sort((a, b) => b.rank - a.rank || a.n - b.n); const potsAt = rest.findIndex((r) => r.rank < 0.9);
  const settlePots = () => { const gone = new Set<Thing>(); for (const i of pots) { const s = thingSpot(i)!, free = (q: Spot) => !taken.hit(q) && !inWall(g, q); if (!free(s)) { if (place(s, free, NEAR, 0.35)) { i.x = s.x; i.z = s.z; } else { gone.add(i); stats.gone++; continue; } } taken.add(s); } if (gone.size) y.interactables = y.interactables.filter((i) => !gone.has(i)); };
  rest.forEach(({ p, s }, n) => {
    if (n === potsAt) settlePots(); const wild = rooted(p.kind) || !!g.solid[cell(p.x, p.z)], free = (q: Spot) => !taken.hit(q) && (wild || !inWall(g, q));
    if (!free(s)) { const from = { x: p.x, z: p.z }; if (place(s, (q) => free(q) && !veils(p, q) && !crowds(p, q), o.handmade ? (o.pinned?.(p) ? 0.5 : o.handmade) : FAR, p.collide)) { shift(from, s); p.x = s.x; p.z = s.z; stats.moved.add(p); } else if (!o.handmade || (o.pinned && !o.pinned(p) && (p.soft || loose(p.kind)))) { shift(from, null); lost.add(p); stats.gone++; return; } }
    taken.add(s);
  });
  if (potsAt < 0) settlePots();
  if (lost.size) y.props = y.props.filter((p) => !lost.has(p)); if (dark.size) y.lights = y.lights.filter((l) => !dark.has(l)); return stats;
}
