import { SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, tube, type Part } from '../geo/Part';
import { def, type Kit } from './kit';
import { beam } from './stonework';

/** Aschelande, dritter Satz: Sternwarte und Weinkeller. Vorderseite +z. */
const TAU = Math.PI * 2;
const brass = (k: Kit) => k.metal({ c: '#b08a4c', lo: '#4a3420', edge: 0.95, vary: 0.14 });
const iron = (k: Kit) => k.metal({ c: '#77747c', lo: '#2b2a32', edge: 0.9 });
const plank = (k: Kit, o: Partial<Paint> = {}) => k.wood({ c: '#80644c', lo: '#33261f', ...o });

/** Großes Fernrohr auf seinem Drehkranz, es zeigt schräg nach oben und zur Seite */
def('telescope', 1, (k) => {
  const M = brass(k), I = iron(k), S = k.stone(), /** Das Rohr zeigt schräg zur Seite: So sieht man von vorn, was es ist */ add = (q: Part, paint: Paint) => k.add(q.rotY(1.35), paint), at = (p: ReturnType<typeof lathe>) => p.rotX(0.86).move(0, 2.15, 0);
  add(lathe([[1.35, -0.05], [1.35, 0.26], [1.24, 0.34]], 16, 0), S); add(lathe([[1.12, 0.32], [1.12, 0.46], [0.9, 0.5]], 16, 0), I);
  for (let i = 0; i < 12; i++) add(box(0.12, 0.14, 0.16, 0.01).move(0, 0.34, 1.16).rotY((i / 12) * TAU), I);
  for (const s of [-1, 1]) { add(beam([s * 0.78, 0.45, 0.1], [s * 0.62, 2.2, 0], 0.2, 0.3, s + 2), plank(k)); add(beam([s * 0.78, 0.45, -0.7], [s * 0.64, 1.7, -0.08], 0.14, 0.16, s + 5), plank(k)); }
  add(lathe([[0.13, -0.86], [0.13, 0.86]], 8).rotZ(1.571).move(0, 2.15, 0), I);
  // drei Rohre, jedes dicker als das davor
  add(at(lathe([[0.27, -2], [0.3, -1.96], [0.3, -0.7], [0.27, -0.66]], 14, 0)), M); add(at(lathe([[0.38, -0.8], [0.42, -0.74], [0.42, 1], [0.38, 1.06]], 14, 0)), M); add(at(lathe([[0.5, 0.86], [0.55, 0.92], [0.58, 2.5], [0.68, 2.62], [0.68, 2.84], [0.56, 2.86], [0.54, 2.6]], 16, 0, false)), M);
  for (const [r, y] of [[0.46, -0.3], [0.46, 0.45], [0.61, 1.7]] as const) add(at(lathe([[r, y], [r + 0.05, y + 0.03], [r + 0.05, y + 0.15], [r, y + 0.18]], 14, 0, false)), I);
  add(at(lathe([[0.55, 2.58], [0.001, 2.7]], 14, 0, false)), { c: '#8fb4c8', lo: '#26384a', gloss: 0.95, edge: 0.9, vary: 0.05, surf: SURF.stone }); add(at(lathe([[0.17, -2.3], [0.22, -2.26], [0.16, -1.98]], 10, 0)), I);
  // Handrad zum Schwenken, Gegengewicht
  add(tube(Array.from({ length: 13 }, (_, i) => [1.02, 1.5 + Math.sin((i / 12) * TAU) * 0.42, Math.cos((i / 12) * TAU) * 0.42]), [0.05], 5), I); for (let i = 0; i < 3; i++) add(box(0.05, 0.8, 0.06, 0.01).move(0, -0.4, 0).rotX((i / 3) * Math.PI).move(1.02, 1.5, 0), I); add(box(0.4, 0.1, 0.1, 0.01).move(0.86, 1.45, 0), I);
  add(ico(0.26, 1).move(0, 1.05, -1.02), I); add(tube([[0, 1.2, -1], [0, 1.65, -0.75]], [0.05], 5), I);
}, true);

/** Riesenfass, liegend, der Boden mit dem Zapfhahn zeigt nach +z: 0 heil · 1 geplatzt, die Dauben liegen herum */
def('cask', 2, (k, v) => {
  const W = plank(k, { c: '#8a6242', lo: '#3a2618' }), D = plank(k, { c: '#6c4c36' }), I = iron(k), R = (t: number) => 1.12 + 0.3 * (1 - t * t), L = 1.45;
  for (const z of [-0.85, 0.85]) { k.add(box(2.1, 0.5, 0.4, 0.04).move(0, 0, z), D); for (const s of [-1, 1]) k.add(box(0.34, 0.5, 0.42, 0.03).rotZ(-s * 0.5).move(s * 0.98, 0.32, z), D); }
  if (v) {
    k.add(lathe([[0.001, -0.05], [1.12, -0.05], [1.12, 0.06], [0.001, 0.08]], 16, 0).rotX(1.571).move(0, 1.5, -L + 0.2), D); for (let i = 0; i < 7; i++) { const a = -1.9 + i * 0.62; k.add(box(0.5, 0.09, 2.5, 0.03).rotX(0.05 * (i % 3)).move(0, -1.32, 0).rotZ(a).move(0, 1.5, 0.05), W); }
    for (let i = 0; i < 9; i++) k.add(box(0.36, 0.08, k.rnd(1.1, 1.9), 0.02).rotY(i * 0.8).move(Math.sin(i * 2.1) * 0.9, 0.04 + (i % 3) * 0.07, 1.5 + Math.cos(i * 1.7) * 0.5), W); k.add(tube(Array.from({ length: 13 }, (_, i) => [Math.sin((i / 12) * TAU) * 1.1, 0.1 + (i % 2) * 0.03, 1.7 + Math.cos((i / 12) * TAU) * 0.8]), [0.05], 5), I); return;
  }
  const n = 18, up = (p: ReturnType<typeof lathe>) => p.rotX(1.571).move(0, 1.72, 0); k.add(up(lathe([-1, -0.6, -0.2, 0.2, 0.6, 1].map((t) => [R(t), t * L] as [number, number]), n, 0.03, false)), W);
  for (const s of [-1, 1]) k.add(up(lathe([[0.001, s * (L - 0.14)], [1.06, s * (L - 0.14)]].sort((a, b) => (s > 0 ? b[0]! - a[0]! : a[0]! - b[0]!)) as [number, number][], n, 0, false)), D);
  for (const t of [-0.86, -0.42, 0.42, 0.86]) k.add(up(lathe([[R(t) + 0.005, t * L - 0.07], [R(t) + 0.05, t * L - 0.06], [R(t) + 0.05, t * L + 0.06], [R(t) + 0.005, t * L + 0.07]], n, 0, false)), I);
  k.add(box(1.9, 0.2, 0.12, 0.02).move(0, 1.62, L - 0.12), W); k.add(box(0.2, 1.8, 0.1, 0.02).move(0, 0.82, L - 0.12), W); k.add(tube([[0, 0.98, L - 0.1], [0, 0.98, L + 0.28], [0, 0.82, L + 0.32]], [0.075, 0.07, 0.055], 7), I); k.add(box(0.28, 0.06, 0.06, 0.01).move(0, 1.08, L + 0.18), I); k.add(lathe([[0.13, 0], [0.11, 0.12]], 8).move(0, 3.08, 0), D);
}, true);
