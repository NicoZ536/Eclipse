/** Vom Grundriss zum Raumplan: Spiegelung, Streuung, Rollen, Wegführung und Fortschrittstiefe. */
import type { MapRoom, RoomType } from '../../../contracts/sim';
import { clamp, clamp01, dist } from '../../../core/math';
import type { Rng } from '../../../core/rng';
import type { Layout, Slot } from './layouts';
import type { Pt } from './canvas';

export interface GenRoom extends MapRoom {
  slot: Slot;
  /** Radius eines Wahrzeichens in der Mitte, um das der Weg herumführt */ core: number;
  /** Tore schließen beim Kampf */ lock: boolean;
}
export interface GenLink { a: GenRoom; b: GenRoom; kind: 'main' | 'side' | 'secret'; pts: Pt[]; /** Verlauf ohne die Raummitten, für sichtbare Spuren */ trail: Pt[]; width: number; /** Nebelmeer: Hier rudert man. Beim Bau gewöhnlicher Boden, zuletzt geflutet (gen/sea/launch) */ sail?: true }
export interface Plan { w: number; h: number; rooms: GenRoom[]; links: GenLink[]; start: GenRoom; /** Bossraum, bei Aufträgen das Ende der Karte */ boss: GenRoom; layout: string; /** Räume nach ihrem Zeichen im Grundriss */ byKey: Record<string, GenRoom>; /** Fuß des Leuchtturms, wenn der Abschnitt ihn selbst setzt */ tower?: Pt; /** freie Expedition ohne Auftrag */ free?: true }

const FIXED: Record<Exclude<Slot, 'side'>, RoomType> = { start: 'start', fight: 'combat', key: 'elite', camp: 'camp', secret: 'secret', boss: 'boss' };

export function makePlan(layout: Layout, rng: Rng, style: 'organic' | 'ortho' | 'straight'): Plan {
  const mx = rng.chance(0.5) && !layout.fixed && !layout.east, mz = rng.chance(0.5) && !layout.fixed, swap = rng.chance(0.5) && !layout.east, w = swap ? layout.h : layout.w, h = swap ? layout.w : layout.h;
  const keys = Object.keys(layout.nodes), byKey: Record<string, GenRoom> = {};
  // Jeder Lauf: Schatz, Ereignis, Händler; dann Schrein und Rätsel, darüber hinaus Zugaben.
  const sides: RoomType[] = ['treasure', 'event', 'merchant', ...rng.shuffle(['shrine', 'puzzle'] as RoomType[]), ...rng.shuffle(['event', 'treasure'] as RoomType[])];
  const rooms = keys.map((k, id): GenRoom => {
    const [slot, x0, z0, r] = layout.nodes[k]!, j = slot === 'boss' || slot === 'start' || style === 'ortho' ? 0 : layout.sway ?? 2.2;
    let x = (mx ? layout.w - x0 : x0) + rng.range(-j, j), z = (mz ? layout.h - z0 : z0) + rng.range(-j, j); if (swap) [x, z] = [z, x];
    return (byKey[k] = {
      id, slot, type: slot === 'side' ? 'path' : FIXED[slot], x: clamp(Math.round(x), r + 5, w - r - 5), z: clamp(Math.round(z), r + 5, h - r - 5),
      r: slot === 'fight' ? r + rng.range(-0.8, 0.8) : r, name: '', links: [], depth: 0, tags: [], core: 0, lock: slot === 'key' || slot === 'boss',
    });
  });
  for (const r of rng.shuffle(rooms.filter((o) => o.slot === 'side'))) r.type = sides.shift() ?? 'treasure';
  /* Eigene Gebiete bestimmen ihre Nebenräume selbst (gen/lands) */ if (layout.types) for (const k in layout.types) byKey[k]!.type = layout.types[k]!;
  const links: GenLink[] = layout.links.split(' ').map((s) => {
    const a = byKey[s[0]!]!, b = byKey[s[2]!]!, kind = s[1] === '-' || s[1] === '=' ? 'main' : s[1] === '~' ? 'side' : 'secret';
    a.links.push(b.id); b.links.push(a.id);
    return { a, b, kind, pts: [], trail: [], width: kind === 'main' ? (style === 'ortho' ? 7 : 6) : kind === 'side' ? 5 : 4.2, ...(s[1] === '=' ? { sail: true as const } : {}) };
  });
  const start = byKey[layout.start ?? 'S']!, boss = byKey[layout.end ?? 'X']!, plan: Plan = { w, h, rooms, links, start, boss, layout: layout.name, byKey, ...(layout.tower ? { tower: { x: layout.tower[0], z: layout.tower[1] } } : {}) };
  // Gezeichnete Verläufe machen Spiegelung und Drehung der Karte mit
  const drawn = (l: GenLink): Pt[] | undefined => { const key = Object.keys(byKey).find((k) => byKey[k] === l.a)! + '-' + Object.keys(byKey).find((k) => byKey[k] === l.b)!, via = layout.via?.[key]; return via && [l.a, ...via.map(([x0, z0]) => { const x = mx ? layout.w - x0 : x0, z = mz ? layout.h - z0 : z0; return swap ? { x: z, z: x } : { x, z }; }), l.b]; };
  for (const l of links) { const own = drawn(l); l.pts = own ? sample(own, 2) : route(plan, l, rng, style); l.trail = l.pts.filter((q) => dist(q.x, q.z, l.a.x, l.a.z) > l.a.r * 0.6 && dist(q.x, q.z, l.b.x, l.b.z) > l.b.r * 0.6); }
  const far = distances(rooms, start.id), end = distances(rooms, boss.id);
  for (const r of rooms) r.depth = r === boss ? 1 : clamp01(far[r.id]! / Math.max(1, far[r.id]! + end[r.id]!));
  // Ein Teil der gewöhnlichen Kämpfe sperrt den Raum: Rhythmuswechsel, aber nie zu Beginn.
  for (const r of rooms) if (r.slot === 'fight' && r.depth > 0.3 && rng.chance(0.35)) r.lock = true;
  return plan;
}

/** Wegstrecke (Meter) von einem Raum zu allen anderen, Geheimgänge ausgenommen, wenn möglich. */
export function distances(rooms: MapRoom[], from: number): number[] {
  const d = rooms.map(() => Infinity), open = new Set([from]); d[from] = 0;
  while (open.size) {
    let cur = -1, best = Infinity; for (const o of open) if (d[o]! < best) { best = d[o]!; cur = o; }
    open.delete(cur); const a = rooms[cur]!;
    for (const n of a.links) { const b = rooms[n]!, v = best + dist(a.x, a.z, b.x, b.z); if (v < d[n]! - 1e-6) { d[n] = v; open.add(n); } }
  }
  return d;
}

function route(p: Plan, l: GenLink, rng: Rng, style: 'organic' | 'ortho' | 'straight'): Pt[] {
  const { a, b } = l, cand: Pt[][] = [], len = dist(a.x, a.z, b.x, b.z);
  if (style === 'ortho') {
    if (Math.abs(a.x - b.x) < 7 || Math.abs(a.z - b.z) < 7) cand.push([a, b]);
    for (const t of [0.5, 0.38, 0.62]) { const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; cand.push([a, { x, z: a.z }, { x, z: b.z }, b], [a, { x: a.x, z }, { x: b.x, z }, b]); }
    cand.push([a, { x: b.x, z: a.z }, b], [a, { x: a.x, z: b.z }, b]);
  } else if (style === 'straight') {
    cand.push([a, b]); for (const s of [0.16, -0.16, 0.3, -0.3]) cand.push([a, { x: (a.x + b.x) / 2 + (b.z - a.z) * s, z: (a.z + b.z) / 2 - (b.x - a.x) * s }, b]);
  } else {
    const flip = rng.chance(0.5) ? 1 : -1;
    for (const s of [0.16, -0.16, 0.05, 0.28, -0.28]) cand.push(curve(a, b, s * flip * (l.kind === 'secret' ? 0.5 : 1)));
  }
  let best = cand[0]!, bs = Infinity;
  cand.forEach((c, i) => {
    let s = i * 0.6;
    for (const q of sample(c, 2)) {
      if (q.x < 7 || q.z < 7 || q.x > p.w - 7 || q.z > p.h - 7) s += 40;
      for (const r of p.rooms) if (r !== a && r !== b) { const o = r.r + 5 + l.width / 2 - dist(q.x, q.z, r.x, r.z); if (o > 0) s += o * (r.slot === 'boss' ? 12 : 3); }
      if (dist(q.x, q.z, a.x, a.z) > a.r + 2 && dist(q.x, q.z, b.x, b.z) > b.r + 2) for (const k of p.links) if (k.pts.length && k !== l) for (const o of k.pts) if (Math.abs(o.x - q.x) < 7 && Math.abs(o.z - q.z) < 7 && dist(o.x, o.z, q.x, q.z) < 7) s += 0.4;
    }
    if (s < bs) { bs = s; best = c; }
  });
  return sample(best, Math.min(2, len / 8));
}
function curve(a: Pt, b: Pt, bulge: number): Pt[] {
  const nx = b.z - a.z, nz = a.x - b.x, c1 = { x: a.x + (b.x - a.x) * 0.33 + nx * bulge, z: a.z + (b.z - a.z) * 0.33 + nz * bulge }, c2 = { x: a.x + (b.x - a.x) * 0.67 + nx * bulge * 0.4, z: a.z + (b.z - a.z) * 0.67 + nz * bulge * 0.4 };
  const out: Pt[] = [];
  for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t; out.push({ x: u * u * u * a.x + 3 * u * u * t * c1.x + 3 * u * t * t * c2.x + t * t * t * b.x, z: u * u * u * a.z + 3 * u * u * t * c1.z + 3 * u * t * t * c2.z + t * t * t * b.z }); }
  return out;
}
/** Gleichmäßig verteilte Punkte auf einem Linienzug. */
export function sample(pts: Pt[], step: number): Pt[] {
  const out: Pt[] = [{ x: pts[0]!.x, z: pts[0]!.z }];
  for (let i = 1; i < pts.length; i++) { const a = pts[i - 1]!, b = pts[i]!, n = Math.max(1, Math.round(dist(a.x, a.z, b.x, b.z) / step)); for (let k = 1; k <= n; k++) out.push({ x: a.x + ((b.x - a.x) * k) / n, z: a.z + ((b.z - a.z) * k) / n }); }
  return out;
}
