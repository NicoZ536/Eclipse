/** Platte aus beliebigem Umriss (auch mit Buchten), Vorderkanten gefast. Gemeinsam genutzt von Figuren und Bodenstücken. */
import * as THREE from 'three';

export interface Slab { v: [number, number, number][]; /** je Fläche drei Punkte und ihr Anteil: Vorderseite, Fase, Rand, Rückseite */ faces: { side: 'front' | 'bevel' | 'rim' | 'back'; f: number[] }[] }
/** Umriss gegen den Uhrzeigersinn; die Vorderseite zeigt nach +z. Ohne Fase für die Spielansicht, wo sie unter einem Bildpunkt läge. */
export function slab(pts: readonly (readonly [number, number])[], depth: number, z = 0, bevelled = true): Slab {
  const n = pts.length; let size = Infinity; for (let i = 0; i < n; i++) { const a = pts[i]!, b = pts[(i + 1) % n]!; size = Math.min(size, Math.hypot(a[0] - b[0], a[1] - b[1])); }
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const inset = Math.min(size * 0.35, Math.min(x1 - x0, y1 - y0) * 0.14, depth * 0.7), v: Slab['v'] = [], ring = (h: number, q: number) => { const s = v.length; for (let i = 0; i < n; i++) {
    const a = pts[(i + n - 1) % n]!, p = pts[i]!, b = pts[(i + 1) % n]!; let ax = p[1] - a[1], ay = a[0] - p[0], bx = b[1] - p[1], by = p[0] - b[0]; const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1; ax /= la; ay /= la; bx /= lb; by /= lb;
    let nx = ax + bx, ny = ay + by; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; const k = q / Math.max(0.5, nx * ax + ny * ay); v.push([p[0] - nx * k, p[1] - ny * k, z + h]); } return s; };
  const a = ring(depth / 2, bevelled ? inset : 0), b = bevelled ? ring(depth / 2 - inset * 0.7, 0) : a, c = ring(-depth / 2, 0), bevel: number[] = [], rim: number[] = [], front: number[] = [], back: number[] = [];
  for (let i = 0; i < n; i++) { const m = (i + 1) % n; if (bevelled) bevel.push(b + i, b + m, a + m, b + i, a + m, a + i); rim.push(c + i, c + m, b + m, c + i, b + m, b + i); }
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(pts.map(([x, y]) => new THREE.Vector2(x, y)), [])) { front.push(a + i!, a + j!, a + k!); back.push(c + i!, c + k!, c + j!); }
  return { v, faces: [{ side: 'front', f: front }, { side: 'bevel', f: bevel }, { side: 'rim', f: rim }, { side: 'back', f: back }] };
}
