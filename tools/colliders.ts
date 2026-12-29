/**
 * Leitet die Kollisionsformen der Requisiten aus den gezeichneten Modellen ab: COLLIDERS=neu npx vitest run tests/world.colliders.test.ts -t erzeugt
 * Nach jeder Änderung an einem Modell neu erzeugen; tests/world.colliders.test.ts prüft, dass Tabelle und Modell zusammenpassen.
 */
import '../src/sim/content';
import { propGeometry, findDef } from '../src/render/props';
import { footprint } from '../src/render/props/footprint';
import { THEMES } from '../src/render/environment/theme';
import { COLLIDE, LATE_BODY, OPENWORK } from '../src/sim/world/gen/canvas';

/** Stamm genügt: Äste, Laub und dünne Stäbe darüber streift man */
const ROUND = /^(tree_(dead|pine|twisted)|apple_tree|charred_tree|stump|coral|crystal_|urn|torch|banner|lantern|brazier)/;
const C = 0.05, N = 220, HALF = N / 2, HERO = 0.47, /** so weit darf die Form vor dem Modell stehen */ TOL = 0.09, /** so tief darf man höchstens ins Modell ragen (große Modelle: 6 % ihrer Breite) */ DEEP = 0.16, MAX = 9;
const P = (i: number) => (i - HALF + 0.5) * C;

/** Quadrierte euklidische Entfernung (in Zellen) zur nächsten markierten Zelle */
function edt(on: Uint8Array): Float32Array {
  const f = new Float32Array(N * N); for (let i = 0; i < f.length; i++) f[i] = on[i] ? 0 : 1e9; const v = new Int32Array(N), z = new Float32Array(N + 1), a = new Float32Array(N);
  const line = (at: number, st: number) => { for (let i = 0; i < N; i++) a[i] = f[at + i * st]!; let k = 0; v[0] = 0; z[0] = -1e9; z[1] = 1e9; for (let q = 1; q < N; q++) { let s = 0; for (;;) { const p = v[k]!; s = (a[q]! + q * q - a[p]! - p * p) / (2 * q - 2 * p); if (s > z[k]! || k === 0) break; k--; } if (s <= z[k]!) { v[k] = q; } else { k++; v[k] = q; z[k] = s; } z[k + 1] = 1e9; } k = 0; for (let q = 0; q < N; q++) { while (z[k + 1]! < q) k++; f[at + q * st] = (q - v[k]!) ** 2 + a[v[k]!]!; } };
  for (let x = 0; x < N; x++) line(x, N); for (let y = 0; y < N; y++) line(y * N, 1); return f;
}
const seg = (x: number, z: number, s: number[]) => { const bx = (s[3] ?? s[0]!) - s[0]!, bz = (s[4] ?? s[1]!) - s[1]!, l = bx * bx + bz * bz, t = l ? Math.min(1, Math.max(0, ((x - s[0]!) * bx + (z - s[1]!) * bz) / l)) : 0; return Math.hypot(x - s[0]! - bx * t, z - s[1]! - bz * t) - s[2]!; };

/** Wedelspitzen der Palme hängen weit vor dem Fuß: Man streift sie, am Boden steht dort nichts */
const aloft = (kind: string, s: number[]) => (kind === 'dead_palm' && Math.hypot(s[0]!, s[1]!) > 1.5);

export function fit(kind: string, v: number): number[][] {
  const g = propGeometry(kind, v, THEMES.hub), top = g.boundingBox!.max.y, f = footprint(g, Math.min(0.3, top * 0.4), 1.7, C), on = new Uint8Array(N * N);
  for (let i = 0; i < f.pts.length; i += 2) { const x = Math.round(f.pts[i]! / C + HALF - 0.5), z = Math.round(f.pts[i + 1]! / C + HALF - 0.5); if (x > 0 && z > 0 && x < N - 1 && z < N - 1) on[z * N + x] = 1; }
  // Fläche, die der Held gar nicht betreten könnte: Modell samt Winkeln und Hohlräumen, in die er nicht passt
  const dF = edt(on), free = new Uint8Array(N * N), stack = [0]; free[0] = 1; const lim = (HERO / C) ** 2;
  while (stack.length) { const i = stack.pop()!, x = i % N; for (const n of [x > 0 ? i - 1 : -1, x < N - 1 ? i + 1 : -1, i - N, i + N]) if (n >= 0 && n < free.length && !free[n] && dF[n]! >= lim) { free[n] = 1; stack.push(n); } }
  const dC = edt(free), T: [number, number][] = [], out = new Uint8Array(N * N); for (let i = 0; i < out.length; i++) { const inside = dC[i]! > lim; if (inside && (i % N) % 2 === 0 && ((i / N) | 0) % 2 === 0) T.push([P(i % N), P((i / N) | 0)]); if (!inside && dF[i]! > (TOL / C) ** 2) out[i] = 1; }
  const D = edt(out), room = (x: number, z: number) => { const i = Math.round(x / C + HALF - 0.5), j = Math.round(z / C + HALF - 0.5); return i < 0 || j < 0 || i >= N || j >= N ? 0 : Math.sqrt(D[j * N + i]!) * C - C * 0.5; };
  let left = T, area = T.length; const st = area > 1200 ? 0.2 : 0.1, cand: number[][] = [];
  for (let z = -5; z < 5; z += st) for (let x = -5; x < 5; x += st) {
    const r = room(x, z); if (r < 0.08) continue; cand.push([x, z, r]);
    for (let q = 0; q < 16; q++) { const a = (q / 16) * Math.PI, ux = Math.sin(a), uz = Math.cos(a); for (const k of [1, 0.8, 0.55]) { const R = r * k; if (R < 0.08) continue; let lo = 0, hi = 0; while (room(x + ux * (hi + 0.1), z + uz * (hi + 0.1)) >= R) hi += 0.1; while (room(x + ux * (lo - 0.1), z + uz * (lo - 0.1)) >= R) lo -= 0.1; if (hi - lo > 0.15) cand.push([x + ux * lo, z + uz * lo, R, x + ux * hi, z + uz * hi]); } }
  }
  const b = g.boundingBox!, deep = Math.max(DEEP, 0.06 * Math.min(b.max.x - b.min.x, b.max.z - b.min.z)), S: number[][] = [], far = () => { let m = 0; for (const [x, z] of T) m = Math.max(m, Math.min(...S.map((s) => seg(x, z, s)))); return m; };
  // Gierige Überdeckung: Der Gewinn einer Form sinkt nur, also genügt es, die jeweils beste neu zu zählen
  const step = area > 1200 ? 3 : 1, gain = (c: number[]) => { let n = 0; for (let i = 0; i < left.length; i += step) if (seg(left[i]![0], left[i]![1], c) <= 0) n += step; return n - (c.length > 3 ? 0.5 : 0); }, heap = cand.map((c) => ({ c, g: gain(c) })).sort((a, b) => a.g - b.g);
  while (S.length < (kind === 'giant_ribs' || kind === 'b_training' ? 14 : MAX) && left.length && heap.length) {
    for (;;) { const e = heap.pop()!, g = gain(e.c); if (!heap.length || g >= heap[heap.length - 1]!.g) { if (g >= 3) S.push(e.c); else heap.length = 0; break; } e.g = g; let lo = 0, hi = heap.length; while (lo < hi) { const m = (lo + hi) >> 1; if (heap[m]!.g < g) lo = m + 1; else hi = m; } heap.splice(lo, 0, e); }
    const best = S[S.length - 1]; if (!best || !heap.length) break; left = left.filter(([x, z]) => seg(x, z, best) > 0); if (far() < deep) break;
  }
  return S.filter((s) => !aloft(kind, s)).map((s) => s.map((q) => Math.round(q * 100) / 100));
}
/** Passt der runde Radius: keine Lücke vor dem Modell und nichts Großes außerhalb? */
function round(kind: string, v: number, R: number) {
  const g = propGeometry(kind, v, THEMES.hub), top = g.boundingBox!.max.y, f = footprint(g, Math.min(0.3, top * 0.4), 1.7, C); let worst = 0, far = 0;
  for (let i = 0; i < 48; i++) { const a = (i / 48) * 6.283, x = Math.sin(a) * (R + 0.45), z = Math.cos(a) * (R + 0.45); let b = 99; for (let j = 0; j < f.pts.length; j += 2) b = Math.min(b, Math.hypot(f.pts[j]! - x, f.pts[j + 1]! - z)); worst = Math.max(worst, b - 0.45); }
  const hi = footprint(g, Math.min(0.45, top * 0.6), 1.7, C).pts; for (let j = 0; j < hi.length; j += 2) if (Math.hypot(hi[j]!, hi[j + 1]!) > R + 0.25) far++; return worst < 0.15 && far * C * C < 0.08;
}
/** Von Hand festgelegt, wo die Ableitung aus dem Modell nicht das Richtige träfe. Sie stehen so in der erzeugten Tabelle. */
export const HAND: Record<string, number[][][]> = {
  /* Die Luke steht offen: Über das Loch läuft niemand */ trapdoor: [[[0,-0.55,0.95,0,0.5],[1.5,-1.1,0.18,1.5,1.2],[-2,-0.8,0.18,-2,0.8],[1.3,-1.1,0.13,1.3,1.2],[-2.1,-1.1,0.13,-2.1,1.2]]],
  /* Nur der Pfosten hält auf, unter den Armen geht man durch */ scarecrow_post: [[[-0.45,-0.05,0.26,0.45,-0.05]], [[0,0,0.52]]],
  /* Die Spindel samt Hebel ragt aus dem runden Bottich */ wine_press: [[[0,0,1.23],[0,-0.9,0.28,0,1.9]]],
  /* Stein und Kerzen in einem, damit die Wege der Zuflucht frei bleiben */ memorial_stone: [[[-0.15,-0.07,0.58,0.1,0.1],[-0.3,0.3,0.33,0.34,-0.34],[0.31,0.54,0.19,0.6,0.6]]],
};
export function table(): string {
  // Knochen, Ranken, Schnee- und Sandwehen halten nur Platz frei; flache Risse in der Asche überschreitet man
  const rows = ['  bones: [[]],', '  vines: [[]],', '  snow_drift: [[]],', '  sand_drift: [[]],']; for (const [k, R] of [...Object.entries(COLLIDE), ...Object.entries(OPENWORK), ...Object.entries(LATE_BODY)]) {
    if (ROUND.test(k) || k === 'snow_drift' || k === 'sand_drift') continue; if (!R) continue; if (HAND[k]) { rows.push(`  ${k}: ${JSON.stringify(HAND[k])/* Leerzeichen zwischen den Fassungen wie bei den übrigen */.replace(/\]\],\[\[/g, ']], [[')},`); continue; } const n = findDef(k)!.n, q = Array.from({ length: n }, (_, v) => round(k, v, R)); if (q.every(Boolean) && !(k in LATE_BODY)) continue; /* Dort setzen Szenen eigene Halbmesser: Es gilt immer die Form */
    rows.push(`  ${k}: [${Array.from({ length: n }, (_, v) => JSON.stringify(k === 'lava_vent' && v === 2 ? [] : q[v] && !(k in LATE_BODY) ? [[0, 0, R]] : fit(k, v))).join(', ')}],`);
  }
  return `/** Erzeugt von tools/colliders.ts aus den Modellen – nicht von Hand ändern. */
import type { PropKind } from '../contracts/ids';

/** Je Modellvariante (bei scale 1, ungedreht) Kreise [x, z, r] und Kapseln [x, z, r, x2, z2]. Fehlt eine Art, gilt ihr runder Radius. */
export const COLLIDERS: Partial<Record<PropKind, number[][][]>> = {
${rows.join('\n')}
};
`;
}
