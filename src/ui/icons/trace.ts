/** Baupläne als Flächen in der Bildebene: gemeinsame Grundlage der einfarbigen Zeichen (gear.ts) und der kolorierten Motive (ware.ts). */
import { squeezed, standing, twinOf, type ItemLook, type P2, type Solid, type Tone, type V3 } from '../../data/items/looks/solids';

/** `halves`: die beiden Seiten eines Körpers, davon liegt eine im Schatten */
export interface Shape { pts: P2[]; m: Tone; /** eigene Farbe statt der des Stoffs */ c?: string; z: number; hole?: P2[]; /** weitere Durchbrüche */ more?: P2[][]; halves?: [P2[], P2[]] }
type Move = (p: V3) => V3;
const turned = (r: V3 | undefined): Move => { if (!r) return (p) => p; const [sx, cx, sy, cy, sz, cz] = [Math.sin(r[0]), Math.cos(r[0]), Math.sin(r[1]), Math.cos(r[1]), Math.sin(r[2]), Math.cos(r[2])]; return ([x, y, z]) => { const a = x * cz - y * sz, b = x * sz + y * cz, c = b * cx - z * sx, d = b * sx + z * cx; return [a * cy + d * sy, c, d * cy - a * sy]; }; };
/** Umriss eines Schlauchs in der Bildebene; zeigt die Achse zum Betrachter, bleibt ein Kreis. */
function ribbon(c: P2[], r: number[], round = true): P2[] {
  let len = 0; for (let i = 1; i < c.length; i++) len += Math.hypot(c[i]![0] - c[i - 1]![0], c[i]![1] - c[i - 1]![1]); const R = Math.max(...r);
  if (round && len < R * 0.6) { const [x, y] = c[0]!; return Array.from({ length: 20 }, (_, i): P2 => [x + Math.cos((i / 20) * 6.283) * R, y + Math.sin((i / 20) * 6.283) * R]); }
  const a: P2[] = [], b: P2[] = []; c.forEach(([x, y], i) => { const p = c[Math.max(0, i - 1)]!, q = c[Math.min(c.length - 1, i + 1)]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, k = r[Math.min(i, r.length - 1)]!; a.push([x + nx * k, y + ny * k]); b.push([x - nx * k, y - ny * k]); }); return [...a, ...b.reverse()];
}
/** Ein Schlauch zerfällt an seiner Mittellinie in zwei Seiten */
const split = (pts: P2[], c: P2[]): [P2[], P2[]] | undefined => (pts.length === c.length * 2 ? [[...pts.slice(0, c.length), ...[...c].reverse()], [...pts.slice(c.length), ...c]] : undefined);
function flatten(items: readonly Solid[], at: Move, k: number, out: Shape[]) {
  const to = (p: V3): P2 => { const q = at(p); return [q[0], q[1]]; }, z = (p: V3) => at(p)[2];
  for (const s of items) switch (s.k) {
    case 'blade': { const r = s.st.map(([y, , b]) => to([b, y, 0])), l = s.st.map(([y, a]) => to([-a, y, 0])).reverse(), mid = s.st.slice(0, -1).map(([y, a, b]) => [y, (b - a) / 2, (a + b) * 0.085] as const); const spine = s.st.map(([y, a, b]) => to([(b - a) / 2, y, 0])); out.push({ pts: [...r, ...l], m: s.m, z: z([0, 0, 0]), halves: [[...r, ...[...spine].reverse()], [...l, ...spine]], ...(s.core ? { hole: [...mid.map(([y, x, q]) => to([x + q, y, 0])), ...mid.map(([y, x, q]) => to([x - q, y, 0])).reverse()] } : {}) }); break; }
    case 'plate': out.push({ pts: s.pts.map(([x, y]) => to([x, y, (s.z ?? 0) + s.d / 2])), m: s.m, z: z([0, 0, (s.z ?? 0) + s.d / 2]) }); break;
    case 'lathe': { const y = s.pts.map((p) => p[1]), c = s.pts.map(([, h]) => to([0, h, 0])), flat = Math.hypot(c[0]![0] - c[c.length - 1]![0], c[0]![1] - c[c.length - 1]![1]) < Math.abs(y[0]! - y[y.length - 1]!) * k * 0.35, R = Math.max(...s.pts.map((p) => p[0])); const pts = ribbon(flat ? [c[0]!] : c, flat ? [R * k] : s.pts.map((p) => p[0] * k), flat); out.push({ pts, m: s.m, z: z([0, 0, 0]) + R * k * 0.5, halves: flat ? undefined : split(pts, c) }); break; }
    case 'tube': { const q = s.pts.map(at), c = q.map(([x, y]): P2 => [x, y]), way = (deep: 0 | 1) => q.reduce((n, p, i) => (i ? n + Math.hypot(p[0] - q[i - 1]![0], p[1] - q[i - 1]![1], (p[2] - q[i - 1]![2]) * deep) : 0), 0), pts = ribbon(c, s.r.map((r) => r * k), way(0) < way(1) * 0.7 /* ein kurzer Reif von der Seite ist ein Band, keine Kugel */); out.push({ pts, m: s.m, z: s.pts.reduce((a, p) => a + z(p), 0) / s.pts.length, halves: split(pts, c) }); break; }
    case 'gem': { const m = turned(s.rot), v: V3[] = [[0, -s.h, 0], [s.r, 0, 0], [0, s.h, 0], [-s.r, 0, 0]]; let q = v.map((p) => { const [a, b, c] = m(p); return to([a + s.at[0], b + s.at[1], c + s.at[2]]); }); if (Math.hypot(q[0]![0] - q[2]![0], q[0]![1] - q[2]![1]) < s.r * k) { const [x, y] = to(s.at); q = [[x, y - s.r * k], [x + s.r * k, y], [x, y + s.r * k], [x - s.r * k, y]]; } out.push({ pts: q, m: s.m, z: z(s.at) + 0.04, halves: [[q[0]!, q[1]!, q[2]!], [q[2]!, q[3]!, q[0]!]] }); break; }
    case 'ring': { const n = 32, P = (R: number) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283, u = Math.cos(a) * R, v = Math.sin(a) * R, [x, y, w] = s.at; return to(s.ax === 'y' ? [x + u, y, w + v] : s.ax === 'x' ? [x, y + u, w + v] : [x + u, y + v, w]); }), a = P(s.R + s.r), w = (l: P2[], q: 0 | 1) => Math.max(...l.map((p) => p[q])) - Math.min(...l.map((p) => p[q]));
      if (Math.min(w(a, 0), w(a, 1)) < s.r * k * 2.4) { const c = to(s.at), e = a.reduce((b, p) => (Math.hypot(p[0] - c[0], p[1] - c[1]) > Math.hypot(b[0] - c[0], b[1] - c[1]) ? p : b)); out.push({ pts: ribbon([e, [2 * c[0] - e[0], 2 * c[1] - e[1]]], [s.r * k]), m: s.m, z: z(s.at) }); } else out.push({ pts: a, m: s.m, z: z(s.at), hole: P(s.R - s.r).reverse() }); break; }
    case 'group': { const m = turned(s.rot), q = s.s ?? 1; flatten(s.items, (p) => { const [a, b, c] = m([p[0] * q, p[1] * q, p[2] * q]); return at([a + s.at[0], b + s.at[1], c + s.at[2]]); }, k * q, out); break; }
  }
}
/** Lange Waffen liegen schräg im Feld, wie die vorhandenen Waffenzeichen */
const TILT = (45 * Math.PI) / 180;
/** Grenzen einer Flächenliste: x von/bis, y von/bis */
export function limits(list: readonly Shape[]): [number, number, number, number] { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (const s of list) for (const [x, y] of s.pts) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } return [a, b, c, d]; }
/** Dreht im Uhrzeigersinn um `tilt` und verbreitert vorher um `fat` */
function lay(list: Shape[], tilt: number, fat: number) { const s = Math.sin(tilt), c = Math.cos(tilt), turn = ([x, y]: P2): P2 => [x * fat * c + y * s, y * c - x * fat * s]; for (const e of list) { e.pts = e.pts.map(turn); if (e.hole) e.hole = e.hole.map(turn); if (e.more) e.more = e.more.map((h) => h.map(turn)); if (e.halves) e.halves = [e.halves[0].map(turn), e.halves[1].map(turn)]; } }
/** Ein Teil für sich, von hinten nach vorn; `ready` sind die Flächen aus seiner Modelldatei */
export function traceSolids(items: readonly Solid[], tilt: number, fat: number, ready?: Shape[]): Shape[] { const list: Shape[] = ready ?? []; if (!ready) flatten(items, (p) => p, 1, list); lay(list, tilt, fat); return list.sort((a, b) => a.z - b.z); }
/** Getragenes zeigt sein Zeichen samt Rumpf oder Hand aus dem Bauplan: Die Flächen der Modelldatei kommen dorthin, wo in `items` der Bauplan `main` steckt. `null`, wenn er nicht in einer Gruppe steckt. */
function inBody(items: readonly Solid[], main: readonly Solid[], ready: readonly Shape[], at: Move = (p) => p, k = 1, deep = false): Shape[] | null {
  if (items.some((q) => main.includes(q))) {
    if (!deep) return null;
    const out = ready.map((e): Shape => { const to = ([x, y]: P2): P2 => { const q = at([x, y, e.z]); return [q[0], q[1]]; }; return { ...e, pts: e.pts.map(to), z: at([0, 0, e.z])[2], ...(e.hole ? { hole: e.hole.map(to) } : {}), ...(e.more ? { more: e.more.map((h) => h.map(to)) } : {}), ...(e.halves ? { halves: [e.halves[0].map(to), e.halves[1].map(to)] as [P2[], P2[]] } : {}) }; });
    flatten(items.filter((q) => !main.includes(q)), at, k, out); return out;
  }
  for (const s of items) {
    if (s.k !== 'group') continue; const m = turned(s.rot), q = s.s ?? 1, inner: Move = (p) => { const [a, b, c] = m([p[0] * q, p[1] * q, p[2] * q]); return at([a + s.at[0], b + s.at[1], c + s.at[2]]); }, found = inBody(s.items, main, ready, inner, k * q, true);
    if (!found) continue;
    const twin = twinOf(s, items), other = twin && inBody([s], main, ready, ([x, y, z]) => at([-x, y, z]), k); if (other) found.push(...other);
    flatten(items.filter((e) => e !== s && e !== twin), at, k, found); return found;
  }
  return null;
}
/** Alle Flächen eines Stücks in Vorderansicht, von hinten nach vorn, samt Grenzen */
export function trace(look: ItemLook, tilt?: number, /** Schmales noch kräftiger */ stout = 1, /** Flächen aus der Modelldatei */ ready?: Shape[]): { list: Shape[]; box: readonly [number, number, number, number] } {
  const list: Shape[] = ready ?? [], whole = ready && look.item && inBody(look.item, look.main, ready); if (whole) list.splice(0, Infinity, ...whole); else if (!ready) flatten([...standing(look), ...(look.side ?? [])], ([x, y, z]) => [x, squeezed(look, y), z], 1, list);
  else if (look.squeeze !== undefined) { const shrink = ([x, y]: P2): P2 => [x, squeezed(look, y)]; for (const e of list) { e.pts = e.pts.map(shrink); if (e.hole) e.hole = e.hole.map(shrink); if (e.more) e.more = e.more.map((h) => h.map(shrink)); if (e.halves) e.halves = [e.halves[0].map(shrink), e.halves[1].map(shrink)]; } }
  // Was der Bauplan frei um das Stück kreisen lässt, steckt nicht in der Datei
  if (ready && look.item && look.main.every((q) => look.item!.includes(q))) flatten(look.item.filter((q) => !look.main.includes(q)), (p) => p, 1, list);
  const [x0, x1, y0, y1] = limits(list), long = (y1 - y0) / (x1 - x0 || 1), fat = long > 7 ? 2 : long > 4 ? 1.6 : long > 2.6 ? 1.25 : 1;
  if (tilt !== undefined || (!look.item && (look.squeeze !== undefined || long > 2.3))) lay(list, tilt ?? TILT, long > 4 ? fat * stout : fat);
  return { list: list.sort((a, b) => a.z - b.z), box: limits(list) };
}
