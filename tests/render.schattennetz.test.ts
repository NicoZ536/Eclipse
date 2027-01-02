/** Das vergröberte Schattennetz ragt nicht über die sichtbare Fläche: Sonst beschattet ein Tisch sich selbst, und weil die Schattenkarte beim Gehen mitrückt, flackert er von Bild zu Bild zwischen hell und dunkel. */
import { expect, it } from 'vitest';
import type * as THREE from 'three';
import { propGeometry, propShadow } from '../src/render/props';
import { THEMES } from '../src/render/environment/theme';

/** zur Sonne */ const SUN = [-0.64, 0.768, 0], /** Versatz der Schattenkarte: entlang der Normale und zum Licht hin (m) */ NORMAL = 0.05, ALONG = 0.038;
type V = number[];
const sub = (a: V, b: V): V => a.map((q, k) => q - b[k]!), cross = (a: V, b: V): V => [a[1]! * b[2]! - a[2]! * b[1]!, a[2]! * b[0]! - a[0]! * b[2]!, a[0]! * b[1]! - a[1]! * b[0]!], dot = (a: V, b: V) => a[0]! * b[0]! + a[1]! * b[1]! + a[2]! * b[2]!;
const triangles = (g: THREE.BufferGeometry): V[][] => { const P = g.getAttribute('position'), I = g.index!, o: V[][] = []; for (let t = 0; t < I.count; t += 3) o.push([0, 1, 2].map((k) => { const i = I.getX(t + k); return [P.getX(i), P.getY(i), P.getZ(i)]; })); return o; };
/** Steht von p aus etwas vor der Sonne? */
const hit = (T: V[][], p: V) => T.some(([a, b, c]) => { const e = sub(b!, a!), f = sub(c!, a!), h = cross(SUN, f), d = dot(e, h); if (Math.abs(d) < 1e-9) return false; const s = sub(p, a!), u = dot(s, h) / d, q = cross(s, e), v = dot(SUN, q) / d; return u >= 0 && v >= 0 && u + v <= 1 && dot(f, q) / d > 0; });
/** Fläche der größten waagerechten Dreiecke, die nur im Schattennetz im Schatten liegt (m²) */
function falseShade(kind: string, v: number): number {
  const g = propGeometry(kind, v, THEMES.woods), real = triangles(g), proxy = triangles(propShadow(g, 2)); let sum = 0;
  const big = real.map((t) => { const n = cross(sub(t[1]!, t[0]!), sub(t[2]!, t[0]!)), l = Math.hypot(...n) || 1; return { t, n: n.map((q) => q / l), area: l / 2 }; }).filter((q) => q.n[1]! > 0.85 && q.area > 0.02).sort((a, b) => b.area - a.area).slice(0, 40);
  for (const { t, n, area } of big) for (const [a, b] of [[1 / 3, 1 / 3], [0.6, 0.2], [0.2, 0.6], [0.2, 0.2]] as const) { const p = [0, 1, 2].map((k) => t[0]![k]! * (1 - a - b) + t[1]![k]! * a + t[2]![k]! * b); if (!hit(real, p.map((q, k) => q + n[k]! * 0.012)) && hit(proxy, p.map((q, k) => q + n[k]! * NORMAL + SUN[k]! * ALONG))) sum += area / 4; }
  return sum;
}
it('Tische, Portal, Leuchtturm und Bühne beschatten sich nicht selbst', () => { for (const [kind, v, most] of [['feast', 0, 0.02], ['b_portal', 0, 0.2], ['b_portal', 1, 0.2], ['lighthouse', 0, 0.2], ['cold_forge', 1, 0.2], ['bath_tub', 0, 0.15]] as const) expect(falseShade(kind, v), `${kind} ${v}`).toBeLessThan(most); }, 60000);
