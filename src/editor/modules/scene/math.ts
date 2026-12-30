import type { Transform, Vec3 } from '../../core/scene';

/** Rechnungen der Anfasser, ohne Bild und ohne Spiel: überall gleich und prüfbar. */
export type Axis = 'x' | 'y' | 'z';
export interface Freedom { move: readonly Axis[]; rotate: readonly Axis[]; scale: 'none' | 'uniform' | 'free' }
export const FREE: Freedom = { move: ['x', 'y', 'z'], rotate: ['x', 'y', 'z'], scale: 'free' };
export const AXES: readonly Axis[] = ['x', 'y', 'z'];
const RAD = Math.PI / 180, tidy = (v: number) => Math.round(v * 1e5) / 1e5 || 0;
export const snapTo = (v: number, step: number) => (step > 0 ? tidy(Math.round(v / step) * step) : v);
export const copy = (t: Transform): Transform => ({ position: { ...t.position }, rotation: { ...t.rotation }, scale: { ...t.scale } });
export const middle = (l: readonly Vec3[]): Vec3 => { const n = l.length || 1; return { x: l.reduce((a, p) => a + p.x, 0) / n, y: l.reduce((a, p) => a + p.y, 0) / n, z: l.reduce((a, p) => a + p.z, 0) / n }; };
/** −180 bis 180 */ export const wrap = (deg: number) => tidy(((((deg + 180) % 360) + 360) % 360) - 180);

/** Welche Griffe eine Auswahl insgesamt bekommt */
export function common(l: readonly Freedom[]): Freedom { if (!l.length) return { move: [], rotate: [], scale: 'none' }; return { move: AXES.filter((a) => l.some((f) => f.move.includes(a))), rotate: l.length > 1 ? (l.some((f) => f.move.includes('x') && f.move.includes('z')) ? ['y'] : []) : l[0]!.rotate, scale: l.every((f) => f.scale === 'none') ? 'none' : l.length === 1 && l[0]!.scale === 'free' ? 'free' : 'uniform' }; }
export function moved(t: Transform, d: Vec3, f: Freedom): Transform { const o = copy(t); for (const a of AXES) if (f.move.includes(a)) o.position[a] = tidy(o.position[a] + d[a]); return o; }
/** Dreht um die gemeinsame Mitte; ein einzelnes Objekt bleibt an seinem Platz. */
export function turned(t: Transform, axis: Axis, deg: number, pivot: Vec3 | null, f: Freedom): Transform {
  const o = copy(t); if (pivot && axis === 'y') { const c = Math.cos(deg * RAD), s = Math.sin(deg * RAD), x = t.position.x - pivot.x, z = t.position.z - pivot.z; if (f.move.includes('x')) o.position.x = tidy(pivot.x + x * c + z * s); if (f.move.includes('z')) o.position.z = tidy(pivot.z + z * c - x * s); }
  if (f.rotate.includes(axis)) o.rotation[axis] = wrap(t.rotation[axis] + deg); return o;
}
export function scaled(t: Transform, k: Vec3, pivot: Vec3 | null, f: Freedom): Transform {
  const o = copy(t), hold = (v: number) => Math.min(100, Math.max(0.05, tidy(v))); if (f.scale === 'uniform') { const u = Math.max(k.x, k.y, k.z) !== 1 && Math.min(k.x, k.y, k.z) === 1 ? Math.max(k.x, k.y, k.z) : Math.min(k.x, k.y, k.z); for (const a of AXES) o.scale[a] = hold(t.scale[a] * u); } else if (f.scale === 'free') for (const a of AXES) o.scale[a] = hold(t.scale[a] * k[a]);
  if (pivot) for (const a of AXES) if (f.move.includes(a)) o.position[a] = tidy(pivot[a] + (t.position[a] - pivot[a]) * k[a]); return o;
}
/** Bewegung eines Objekts auf eines darunter übertragen: gleicher Abstand, gleicher Winkel, gleiche Größe im Verhältnis */
export function follow(child: Transform, from: Transform, to: Transform, f: Freedom): Transform {
  const turn = to.rotation.y - from.rotation.y, k = from.scale.x ? to.scale.x / from.scale.x : 1, d = { x: to.position.x - from.position.x, y: to.position.y - from.position.y, z: to.position.z - from.position.z };
  return turned(k === 1 ? moved(child, d, f) : scaled(moved(child, d, f), { x: k, y: k, z: k }, to.position, f), 'y', turn, to.position, f);
}

export type Edge = 'min' | 'mid' | 'max';
/** Richtet an der gemeinsamen Kante oder Mitte aus */
export function align(l: readonly Transform[], axis: Axis, edge: Edge): Transform[] { const v = l.map((t) => t.position[axis]), lo = Math.min(...v), hi = Math.max(...v), to = edge === 'min' ? lo : edge === 'max' ? hi : (lo + hi) / 2; return l.map((t) => { const o = copy(t); o.position[axis] = tidy(to); return o; }); }
/** Gleiche Abstände zwischen dem ersten und letzten */
export function distribute(l: readonly Transform[], axis: Axis): Transform[] { const order = l.map((t, i) => ({ i, v: t.position[axis] })).sort((a, b) => a.v - b.v), n = order.length - 1, lo = order[0]?.v ?? 0, step = n > 0 ? (order[n]!.v - lo) / n : 0, out = l.map(copy); order.forEach((o, k) => { out[o.i]!.position[axis] = tidy(lo + step * k); }); return out; }

// ---- Zeiger
export interface Ray3 { origin: Vec3; direction: Vec3 }
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z, sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
/** Schnitt mit einer Ebene; null, wenn der Blick an ihr entlangläuft */
export function onPlane(r: Ray3, at: Vec3, normal: Vec3): Vec3 | null { const d = dot(r.direction, normal); if (Math.abs(d) < 1e-4) return null; const t = dot(sub(at, r.origin), normal) / d; return t > 0 ? { x: r.origin.x + r.direction.x * t, y: r.origin.y + r.direction.y * t, z: r.origin.z + r.direction.z * t } : null; }
/** Strecke auf einer Achse, die dem Blickstrahl am nächsten kommt */
export function onAxis(r: Ray3, at: Vec3, axis: Vec3): number | null { const w = sub(at, r.origin), b = dot(axis, r.direction), k = 1 - b * b; return k < 1e-3 ? null : (dot(r.direction, w) * b - dot(axis, w)) / k; }
/** Abstand eines Punkts zu einer Strecke im Bild */
export function toSegment(p: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }): number { const x = b.x - a.x, y = b.y - a.y, l = x * x + y * y, t = l ? Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.y - a.y) * y) / l)) : 0; return Math.hypot(p.x - a.x - x * t, p.y - a.y - y * t); }
/** Streuung des Pinsels: gleicher Startwert, gleiche Stellen */
export function scatter(x: number, z: number, r: number, count: number, gap: number, taken: readonly { x: number; z: number }[], rnd: () => number): { x: number; z: number }[] { const out: { x: number; z: number }[] = []; for (let i = 0; i < count * 6 && out.length < count; i++) { const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r, p = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d }; if (![...taken, ...out].some((q) => Math.hypot(q.x - p.x, q.z - p.z) < gap)) out.push(p); } return out; }
