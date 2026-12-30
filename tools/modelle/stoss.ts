/** Misst, was in der Bewegung durch hängenden Stoff stößt und wie stark sich das Netz dabei dehnt. Für tools/modelle/ketten.mjs --stoss. WO=1 davor nennt die Kanten, die sich am stärksten dehnen */
import type { AnimClip } from '../../src/contracts/ids';
import type { MeshData } from '../../src/render/imported/format';
import { posesOf } from './posen';

export interface Poke { /** mittlere und größte Zahl durchstoßender Beinpunkte je Haltung */ mean: number; worst: number; /** Haltung mit dem größten Wert */ at: number; poses: number; legs: number; /** längste Kante gegen ihre Ruhelänge, wenn sie mehr als 6 cm wächst (m) */ stretch: number; torn: number }
const CLIPS: AnimClip[] = ['idle', 'walk', 'run', 'attack1', 'heavy', 'hit', 'death'];
/** `cloth`: Orte des Stoffs. Was unter ihm liegt, sind alle übrigen Punkte an Hüfte und Beinen */
export function pokes(name: string, d: MeshData, cloth: Set<number>, top: number): Poke {
  const { poses } = posesOf(name, d, CLIPS), T = d.lists[1], P = d.position, tris: number[] = [], legs: number[] = [], seen = new Set<number>(), out = new Float32Array(d.n * 3), main = (v: number) => { let k = 0; for (let i = 1; i < 4; i++) if (d.skinWeight[v * 4 + i]! > d.skinWeight[v * 4 + k]!) k = i; return d.bones![d.skinIndex[v * 4 + k]!]!; };
  for (let t = 0; t < T.length; t += 3) { const v = [T[t]!, T[t + 1]!, T[t + 2]!]; if (v.filter((i) => cloth.has(d.place[i]!)).length > 1) tris.push(...v); else for (const i of v) if (!seen.has(d.place[i]!) && !cloth.has(d.place[i]!) && P[i * 3 + 1]! < top - 0.05 && /^(leg|shin|foot|toe)/.test(main(i))) { seen.add(d.place[i]!); legs.push(i); } }
  const hips = d.bones!.indexOf('hips'), used = [...new Set([...T])], edges: [number, number, number][] = []; for (let t = 0; t < T.length; t += 3) for (let k = 0; k < 3; k++) { const a = T[t + k]!, b = T[t + ((k + 1) % 3)]!; if (a < b && (cloth.has(d.place[a]!) || cloth.has(d.place[b]!))) edges.push([a, b, Math.hypot(P[a * 3]! - P[b * 3]!, P[a * 3 + 1]! - P[b * 3 + 1]!, P[a * 3 + 2]! - P[b * 3 + 2]!)]); }
  const long = new Map<string, number>(); let sum = 0, worst = 0, at = 0, stretch = 0, torn = 0; const step = Math.max(1, Math.floor(legs.length / 220)), some = legs.filter((_, i) => i % step === 0);
  poses.forEach((M, p) => {
    for (const v of used) { let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const w = d.skinWeight[v * 4 + k]!; if (!w) continue; const m = d.skinIndex[v * 4 + k]! * 12, a = P[v * 3]!, b = P[v * 3 + 1]!, c = P[v * 3 + 2]!; x += w * (M[m]! * a + M[m + 1]! * b + M[m + 2]! * c + M[m + 3]!); y += w * (M[m + 4]! * a + M[m + 5]! * b + M[m + 6]! * c + M[m + 7]!); z += w * (M[m + 8]! * a + M[m + 9]! * b + M[m + 10]! * c + M[m + 11]!); } out[v * 3] = x; out[v * 3 + 1] = y; out[v * 3 + 2] = z; }
    for (const [a, b, l] of edges) { const g = Math.hypot(out[a * 3]! - out[b * 3]!, out[a * 3 + 1]! - out[b * 3 + 1]!, out[a * 3 + 2]! - out[b * 3 + 2]!) - l; if (g > 0.12) { torn++; if (process.env.WO) { const c = (v: number) => `${cloth.has(d.place[v]!) ? 'Stoff' : 'fest'} ${main(v)} y${P[v * 3 + 1]!.toFixed(1)}`, key = `${c(a)} – ${c(b)}`; long.set(key, (long.get(key) ?? 0) + 1); } } stretch = Math.max(stretch, g); }
    // Strahl vom Beinpunkt quer zur Hüftachse: liegt der Stoff nur noch innen, ist das Bein hindurch
    const h = hips * 12, r = d.rest!, hx = r[hips * 3]!, hy = r[hips * 3 + 1]!, hz = r[hips * 3 + 2]!, O = [0, 4, 8].map((k) => M[h + k]! * hx + M[h + k + 1]! * hy + M[h + k + 2]! * hz + M[h + k + 3]!), up = [M[h + 1]!, M[h + 5]!, M[h + 9]!]; let hit = 0;
    for (const v of some) {
      const q = [out[v * 3]!, out[v * 3 + 1]!, out[v * 3 + 2]!], e = q.map((x, k) => x - O[k]!), a = e.reduce((s, x, k) => s + x * up[k]!, 0), dir = e.map((x, k) => x - up[k]! * a), l = Math.hypot(...dir); if (l < 0.02) continue; const [dx, dy, dz] = dir.map((x) => x / l) as [number, number, number]; let inside = false, outside = false;
      for (let t = 0; t < tris.length && !outside; t += 3) {
        const i = tris[t]! * 3, j = tris[t + 1]! * 3, k = tris[t + 2]! * 3, ux = out[j]! - out[i]!, uy = out[j + 1]! - out[i + 1]!, uz = out[j + 2]! - out[i + 2]!, wx = out[k]! - out[i]!, wy = out[k + 1]! - out[i + 1]!, wz = out[k + 2]! - out[i + 2]!, px = dy * wz - dz * wy, py = dz * wx - dx * wz, pz = dx * wy - dy * wx, det = ux * px + uy * py + uz * pz; if (Math.abs(det) < 1e-12) continue;
        const sx = q[0]! - out[i]!, sy = q[1]! - out[i + 1]!, sz = q[2]! - out[i + 2]!, u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue; const cx = sy * uz - sz * uy, cy = sz * ux - sx * uz, cz = sx * uy - sy * ux, w = (dx * cx + dy * cy + dz * cz) / det; if (w < 0 || u + w > 1) continue; const f = (wx * cx + wy * cy + wz * cz) / det; if (f > -0.004) outside = true; else if (f > -l) inside = true;
      }
      if (inside && !outside) hit++;
    }
    const part = (hit / (some.length || 1)) * 100; sum += part; if (part > worst) { worst = part; at = p; }
  });
  if (process.env.WO) console.log([...long].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, n]) => `    ${n}× ${k}`).join('\n'));
  return { mean: sum / poses.length, worst, at, poses: poses.length, legs: legs.length, stretch, torn: torn / poses.length };
}
