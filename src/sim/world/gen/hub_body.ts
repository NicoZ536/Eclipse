/**
 * Heimatbasis: Körper. In der Zuflucht stehen viele Spieler beisammen, und jeder sieht seinen eigenen Stand (Ausbau, Kapitel). Darum stößt man auf jeder Stufe
 * an genau dieselben Körper: an die des vollen Ausbaus bei Tageslicht. Bilder, die nicht dazugehören, sind durchlässig (`soft`); Körper ohne eigenes Bild an gleicher Stelle
 * liegen verborgen (`hidden`) unter dem, was dort auf dieser Stufe steht.
 */
import { exact } from '../../../core/exact';
import type { PropKind } from '../../../contracts/ids';
import type { PropPlacement } from '../../../contracts/sim';

/** Schlankes, das mit dem Ausbau kommt und geht: Daran stößt niemand, auch nicht auf der höchsten Stufe */
const THIN: ReadonlySet<PropKind> = new Set<PropKind>(['lantern', 'torch', 'banner', 'banner_torn', 'candles', 'urn', 'mushroom_glow']);
const key = (p: PropPlacement) => `${p.x.toFixed(2)},${p.z.toFixed(2)}`;
const form = (p: PropPlacement) => `${key(p)}|${p.kind}|${p.rot.toFixed(3)}|${p.scale.toFixed(3)}`;

/** Der Markt wächst zur Seite. Diese Bauform trifft alle vier Stufen am besten. */ const MARKET = 2;
/** Die Körper aller Stufen: alles Feste des vollen Ausbaus, Schlankes nur, wenn es auch auf der untersten Stufe steht. */
export function bodiesOfHub(low: readonly PropPlacement[], full: readonly PropPlacement[], day: readonly PropPlacement[], /** rückt die Körper auseinander, verändert nur x und z */ spread: (bodies: PropPlacement[]) => void): Shared {
  const always = new Set(low.map(form)), before = new Set(full.map(form)), bodies = day.filter((p) => p.collide > 0 && (!THIN.has(p.kind) || always.has(form(p)))).map((p) => (p.kind === 'b_market' ? { ...p, variant: MARKET } : p));
  const names = bodies.map(form), set = bodies.map((p) => ({ ...p })); spread(set); return { bodies: new Map(names.map((n, i) => [n, set[i]!])), late: new Set(names.filter((f) => !before.has(f))) };
}
export interface Shared { /** nach ihrer ursprünglichen Lage in hub_dress */ bodies: ReadonlyMap<string, PropPlacement>; /** kommt erst mit dem Tageslicht (hub_dress, furnishDay) */ late: ReadonlySet<string> }
/**
 * Wo mit dem Ausbau etwas Festes hinkommt, liegt vorher schon etwas gleich Großes, nur ärmlicher: zerlegte Kisten, ein Trümmerhaufen statt des Zelts.
 * [Art, rechts, vorn, Drehung, Größe, Spielart] im Maß und in der Richtung des späteren Stücks; fehlt die Art, steht dort dasselbe Stück.
 */
type Poor = readonly [PropKind, number, number, number, number, number];
const POOR: Partial<Record<PropKind, readonly Poor[]>> = {
  campfire: [['stump', 0, 0, 0, 0.9, 0]], garden_bench: [['log', 0, 0, 0.05, 0.62, 0]], long_table: [['log', -0.1, -0.35, 0.04, 0.94, 0], ['log', -0.15, 0.62, -0.05, 0.86, 1]],
  flour_sacks: [['rubble', 0, 0, 0.6, 1, 2]], lectern: [['pillar_broken', 0, 0, 0, 0.62, 3]], grand_lectern: [['crate', -0.52, 0.02, 0.1, 0.95, 1], ['crate', 0.55, 0, -0.12, 0.95, 2]], book_pile: [['rubble', 0, 0, 0.3, 0.85, 1]],
  haystack: [['rubble', 0, 0, 0.4, 1.1, 2]], beehive: [['stump', 0, 0, 0, 0.6, 1]], swing: [['log', 0, 0, 0.05, 0.88, 0]],
  crate: [['rubble', 0, 0.05, 0.4, 0.85, 1]], brazier: [['rock', 0, 0, 0, 0.7, 1]],
  tent: [['rubble', -0.75, -1.05, 1, 1, 1], ['rubble', 0.75, -1, 2.2, 1, 2], ['rubble', 0, 0.1, 0, 1.1, 3], ['rubble', -0.75, 1.1, 3, 1, 1], ['rubble', 0.75, 1.1, 4.4, 1.15, 2]],
  crystal_blue: [['rock', 0, 0, 0, 0.7, 0]], crystal_violet: [['rock', 0, 0, 1, 0.65, 1]], eclipse_shard: [['rock', 0, 0, 0, 0.95, 0]],
  statue: [['statue_broken', 0, 0, 0, 1, 0]], pillar: [['pillar_broken', 0, 0, 0, 0.7, 3]],
};
/** Der Doppelstapel ist fast zwei Meter breit: Dort liegt links und rechts etwas */
const PAIR: readonly Poor[] = [['rubble', 0, 0.05, 0.4, 0.85, 1], ['rubble', 0.85, 0.2, 1.3, 0.75, 2]];
/** Platzhalter für das, was erst nach dem Sieg über die Eclipse dasteht: gestapeltes Holz der Holzfäller statt der Festtafel, ein Stein statt Jorens Grab */
const LATE: Partial<Record<PropKind, readonly Poor[]>> = { table: [['firewood', 0.05, 0.15, 0.03, 1.12, 2]], gravestone: [['rock', 0, 0, 0.3, 0.8, 0]], weapon_rack: [['log', 0, 0, 0.08, 0.8, 0]] };
const DECOR = /^(fern|bush|vines|candles|bones|lantern|torch|banner|banner_torn|urn|mushroom_glow|reeds)$/;
/** Fackel statt Feuerschale: Das dünne Stück ist dort schon das Bild des Körpers */ const STAND_IN = /^(torch|lantern)$/;
const near = (a: PropPlacement, b: PropPlacement) => exact.hypot(a.x - b.x, a.z - b.z);
const soft = (p: PropPlacement): PropPlacement => ({ ...p, soft: true, scale: p.kind === 'rubble' ? p.scale * 0.62 : p.scale }); // Schutt, über den man steigen kann, liegt flach
/** Gleicht die Requisiten einer Stufe mit den gemeinsamen Körpern ab. */
export function embody(props: readonly PropPlacement[], { bodies, late }: Shared): PropPlacement[] {
  const open = new Map(bodies), out: PropPlacement[] = [], loose: PropPlacement[] = [];
  for (const p of props) { const b = p.collide > 0 ? open.get(form(p)) : undefined; if (!b) { (p.collide > 0 ? loose : out).push(p); continue; } open.delete(form(p)); out.push({ ...p, x: b.x, z: b.z, ...(b.variant === p.variant ? {} : { body: b.variant }) }); }
  const gaps = [...open], kept = loose.filter((p) => DECOR.test(p.kind) || p.kind.startsWith('b_') || !gaps.some(([, b]) => near(p, b) < 0.8 + b.collide)); // Loses Gerümpel weicht dem, was dort für alle liegt
  for (const [name, b] of gaps) {
    out.push({ ...b, hidden: true });  const s = exact.sin(b.rot) * b.scale, c = exact.cos(b.rot) * b.scale;
    if (kept.some((p) => STAND_IN.test(p.kind) && near(p, b) < 0.45)) continue;
    for (const [kind, x, z, rot, scale, variant] of (late.has(name) ? LATE[b.kind] : b.kind === 'crate' && b.variant === 2 ? PAIR : POOR[b.kind]) ?? [[b.kind, 0, 0, 0, 1, b.variant] as Poor]) out.push({ kind, x: b.x + x * c + z * s, z: b.z + z * c - x * s, rot: b.rot + rot, scale: b.scale * scale, variant, collide: b.collide, soft: true });
  }
  return [...out, ...kept.map(soft)];
}
