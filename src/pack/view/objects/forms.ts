/** Eigene Körper der Werkstatt, gebaut mit dem Baukasten des Spiels: gleiche gebrochene Kanten, gleicher Farbverlauf, gleiche Schraffur. */
import * as THREE from 'three';
import { Geo, SURF, type Paint } from '../../../render/geo/Geo';
import { Part, box, ico, lathe, rock } from '../../../render/geo/Part';
import type { FormId } from '../../shape/objects';

const PLAIN: Paint = { c: '#b8a688', lo: '#5a4e42', vary: 0.1, edge: 0.5, surf: SURF.plain };
/** Gedrehter Körper mit geschlossenem Boden */
function turned(profile: [number, number][], sides = 20): Part { const p = lathe(profile, sides, 0, true), c = p.vert(0, 0, 0), R = profile[0]![0], uv = (i: number) => { const a = (i / sides) * Math.PI * 2; return [Math.sin(a) * R, Math.cos(a) * R]; }; for (let i = 0; i < sides; i++) { const n = (i + 1) % sides; p.tri(n, i, c, [...uv(n), ...uv(i), 0, 0]); } return p; }
/** Körper von 1 m, Fuß bei y = 0 */
function body(id: FormId): [Part, Partial<Paint>] {
  switch (id) {
    case 'sphere': return [ico(0.5, 2).move(0, 0.5, 0), { smooth: true }];
    case 'cylinder': return [turned([[0.46, 0], [0.5, 0.03], [0.5, 0.97], [0.46, 1]]), {}];
    case 'cone': return [turned([[0.5, 0], [0.5, 0.03], [0.012, 1]]), {}];
    case 'plane': return [box(1, 0.06, 1, 0.012).move(0, 0, 0), {}];
    case 'ring': { const p = new Part(), n = 24, k = 8, R = 0.42, r = 0.08; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = (i / n) * Math.PI * 2, b = (j / k) * Math.PI * 2, q = R + Math.cos(b) * r; p.vert(Math.cos(a) * q, 0.5 + Math.sin(a) * q, Math.sin(b) * r); }
      const u = (Math.PI * 2 * R) / n, v = (Math.PI * 2 * r) / k, at = (i: number, j: number) => (i % n) * k + (j % k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) p.quad(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), [i * u, j * v, (i + 1) * u, j * v, (i + 1) * u, (j + 1) * v, i * u, (j + 1) * v]); return [p, { smooth: true }]; }
    case 'wedge': { const p = new Part(), [a, b, c, d, e, f] = [[-0.5, 0, 0.5], [0.5, 0, 0.5], [-0.5, 0, -0.5], [0.5, 0, -0.5], [-0.5, 1, -0.5], [0.5, 1, -0.5]].map(([x, y, z]) => p.vert(x!, y!, z!)) as [number, number, number, number, number, number]; p.quad(a, b, f, e); p.quad(d, c, e, f); p.quad(c, d, b, a); p.tri(a, e, c); p.tri(b, d, f); return [p, {}]; }
    case 'stone': return [rock(0.55, 0.5, 0.5, 5, 2, 7).move(0, 0.45, 0), { surf: SURF.stone, c: '#8e8878', lo: '#3e3a42', vary: 0.16 }];
    default: return [box(1, 1, 1, 0.04), {}];
  }
}
export function formGeometry(id: FormId): THREE.BufferGeometry { const [p, k] = body(id); return new Geo(7).add(p, { ...PLAIN, ...k }).build(false); }

/** Schrift als Relief: Umrisse der Buchstaben, 1 m hoch und 12 cm dick. Innenliegende Umrisse werden zu Löchern. */
export function inkGeometry(ink: readonly number[][]): THREE.BufferGeometry {
  const loops = ink.map((l) => Array.from({ length: l.length / 2 }, (_, i) => new THREE.Vector2(l[i * 2], l[i * 2 + 1]))), area = loops.map((l) => Math.abs(THREE.ShapeUtils.area(l))), inside = (p: THREE.Vector2, l: THREE.Vector2[]) => { let on = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const a = l[i]!, b = l[j]!; if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) on = !on; } return on; };
  const depth = loops.map((l, i) => loops.filter((o, j) => j !== i && area[j]! > area[i]! && inside(l[0]!, o)).length), part = new Part(), D = 0.06;
  loops.forEach((outer, i) => {
    if (depth[i]! % 2) return; const holes = loops.filter((l, j) => depth[j] === depth[i]! + 1 && inside(l[0]!, outer)).map((l) => (THREE.ShapeUtils.area(l) > 0 ? [...l].reverse() : l)), rim = THREE.ShapeUtils.area(outer) < 0 ? [...outer].reverse() : outer, all = [rim, ...holes].flat(), front = all.map((p) => part.vert(p.x, p.y, D)), back = all.map((p) => part.vert(p.x, p.y, -D));
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(rim, holes) as [number, number, number][]) { part.tri(front[a]!, front[b]!, front[c]!); part.tri(back[a]!, back[c]!, back[b]!); }
    let from = 0; for (const l of [rim, ...holes]) { for (let k = 0; k < l.length; k++) { const a = from + k, b = from + ((k + 1) % l.length); part.quad(back[a]!, back[b]!, front[b]!, front[a]!); } from += l.length; }
  });
  return new Geo(7).add(part, PLAIN).build(false);
}
