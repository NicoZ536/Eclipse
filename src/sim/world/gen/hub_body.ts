/**
 * Heimatbasis: Körper. In der Zuflucht stehen viele Spieler beisammen, und jeder sieht seinen eigenen Stand (Ausbau, Kapitel). Darum stößt man auf jeder Stufe
 * an genau dieselben Körper: an die des vollen Ausbaus. Bilder, die nicht dazugehören, sind durchlässig (`soft`); Körper ohne eigenes Bild an gleicher Stelle
 * liegen verborgen (`hidden`) unter dem, was dort auf dieser Stufe steht.
 */
import type { PropKind } from '../../../contracts/ids';
import type { PropPlacement } from '../../../contracts/sim';

/** Schlankes, das mit dem Ausbau kommt und geht: Daran stößt niemand, auch nicht auf der höchsten Stufe */
const THIN: ReadonlySet<PropKind> = new Set<PropKind>(['lantern', 'torch', 'banner', 'banner_torn', 'candles', 'urn', 'mushroom_glow']);
const key = (p: PropPlacement) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`;
const form = (p: PropPlacement) => `${key(p)}|${p.kind}|${p.rot.toFixed(3)}|${p.scale.toFixed(3)}`;

/** Der Markt wächst zur Seite. Diese Bauform trifft alle vier Stufen am besten. */ const MARKET = 2;
/** Die Körper aller Stufen: alles Feste des vollen Ausbaus, Schlankes nur, wenn es auch auf der untersten Stufe steht. */
export function bodiesOfHub(low: readonly PropPlacement[], full: readonly PropPlacement[]): PropPlacement[] {
  const always = new Set(low.map(form)); return full.filter((p) => p.collide > 0 && (!THIN.has(p.kind) || always.has(form(p)))).map((p) => (p.kind === 'b_market' ? { ...p, variant: MARKET } : p));
}
/**
 * Wo mit dem Ausbau etwas Festes hinkommt, liegt vorher schon etwas gleich Großes, nur ärmlicher: zerlegte Kisten, ein Wrack statt des Zelts.
 * [Art, rechts, vorn, Drehung, Größe, Spielart] im Maß und in der Richtung des späteren Stücks; fehlt die Art, steht dort dasselbe Stück.
 */
type Poor = readonly [PropKind, number, number, number, number, number];
const POOR: Partial<Record<PropKind, readonly Poor[]>> = {
  crate: [['rubble', 0, 0.05, 0.4, 0.85, 1]], brazier: [['stump', 0, 0, 0, 0.85, 0]],
  tent: [['cart', 0, -0.3, 0, 1, 1], ['rubble', -0.8, 0.9, 1, 1, 0], ['rubble', 0.7, 1.1, 2, 1, 2], ['rubble', 1.05, -0.5, 0, 1, 0], ['rubble', -1.05, -0.6, 3, 1, 1]],
  crystal_blue: [['rock', 0, 0, 0, 0.75, 0]], crystal_violet: [['rock', 0, 0, 1, 0.75, 1]], eclipse_shard: [['rock', 0, 0, 0, 1.1, 0], ['rock', 0.5, 0.4, 0, 0.8, 1]],
  statue: [['statue_broken', 0, 0, 0, 1, 0]], pillar: [['pillar_broken', 0, 0, 0, 1, 0]],
};
const DECOR = /^(fern|bush|vines|candles|bones|lantern|torch|banner|banner_torn|urn|mushroom_glow|reeds)$/;
const near = (a: PropPlacement, b: PropPlacement) => Math.hypot(a.x - b.x, a.z - b.z);
const soft = (p: PropPlacement): PropPlacement => ({ ...p, soft: true, scale: p.kind === 'rubble' ? p.scale * 0.62 : p.scale }); // Schutt, über den man steigen kann, liegt flach
/** Gleicht die Requisiten einer Stufe mit den gemeinsamen Körpern ab. */
export function embody(props: readonly PropPlacement[], bodies: readonly PropPlacement[]): PropPlacement[] {
  const open = new Map(bodies.map((b) => [form(b), b])), out: PropPlacement[] = [], loose: PropPlacement[] = [];
  for (const p of props) { const b = p.collide > 0 ? open.get(form(p)) : undefined; if (!b) { (p.collide > 0 ? loose : out).push(p); continue; } open.delete(form(p)); out.push(b.variant === p.variant ? p : { ...p, body: b.variant }); }
  const gaps = [...open.values()], kept = loose.filter((p) => DECOR.test(p.kind) || p.kind.startsWith('b_') || !gaps.some((b) => near(p, b) < 0.8 + b.collide)); // Loses Gerümpel weicht dem, was dort für alle liegt
  for (const b of gaps) {
    out.push({ ...b, hidden: true });  const s = Math.sin(b.rot) * b.scale, c = Math.cos(b.rot) * b.scale;
    for (const [kind, x, z, rot, scale, variant] of POOR[b.kind] ?? [[b.kind, 0, 0, 0, 1, b.variant] as Poor]) out.push({ kind, x: b.x + x * c + z * s, z: b.z + z * c - x * s, rot: b.rot + rot, scale: b.scale * scale, variant, collide: b.collide, soft: true });
  }
  return [...out, ...kept.map(soft)];
}
