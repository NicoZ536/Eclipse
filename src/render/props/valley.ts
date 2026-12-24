import { SURF, type Paint } from '../geo/Geo';
import { box, lathe, tube, type V3 } from '../geo/Part';
import { swing as sway } from '../core/move';
import { lift } from './frost';
import { def } from './kit';
import { beam, timber } from './stonework';

/** Zwei Dinge aus dem Tal im Morgen, die eine Geschichte erzählen: Linns Schaukel und die Bienenkörbe. Vorderseite +z. */
const STRAW: Paint = { c: '#d9b464', lo: '#8a6630', surf: SURF.cloth, vary: 0.1, edge: 0.35, smooth: true };
const CORD: Paint = { c: '#c9a873', lo: '#7d6040', surf: SURF.cloth, vary: 0.05, edge: 0.2, smooth: true };

/** Schaukel an einem Holzgestell, die Seile sind mit Blumen umwickelt; sie bewegt sich leicht im Wind */
def('swing', 1, (k) => {
  const W = timber(k, { c: '#96704e', lo: '#4a3426' }), H = 2.75, mv = sway(H, 0.05, 0.6);
  for (const s of [-1, 1]) { for (const z of [-0.55, 0.55]) k.add(beam([s * 1.38, 0, z], [s * 1.22, H, z * 0.12], 0.15, 0.15, s * 3 + z), W); k.add(beam([s * 1.32, 1.05, -0.4], [s * 1.32, 1.05, 0.4], 0.1, 0.1, s), W); }
  k.add(beam([-1.6, H, 0], [1.6, H + 0.03, 0], 0.18, 0.18, 7), W);
  for (const s of [-1, 1]) {
    k.add(tube([[s * 0.42, H - 0.08, 0], [s * 0.41, 1.6, 0.01], [s * 0.4, 0.52, 0]], [0.028], 5), { ...CORD, move: mv }); k.add(lathe([[0.001, -0.06], [0.12, -0.05], [0.13, 0.05], [0.001, 0.07]], 8).rotX(1.571).move(s * 0.42, H, 0), CORD);
    // Blumen, die jemand jeden Sommer neu ins Seil flicht
    for (let i = 0; i < 6; i++) { const y = 0.95 + i * 0.27, a = i * 2.3 + s; k.add(lathe([[0.001, -0.03], [0.062, 0], [0.04, 0.035], [0.001, 0.045]], 6).move(s * 0.41 + Math.sin(a) * 0.05, y, Math.cos(a) * 0.05), { c: ['#f3ead2', '#e8b8a4', '#e9c25a'][i % 3]!, lo: '#a08058', surf: SURF.leaf, vary: 0.05, edge: 0.1, smooth: true, move: mv }); }
  }
  k.add(box(1, 0.07, 0.34, 0.02).move(0, 0.5, 0), { ...W, c: '#b08a62', move: mv }); lift(k, 1.5);
}, true);

/** Bienenkorb aus Strohwülsten auf einem Schemel: 0 mit Flugloch und Brett · 1 mit Tonschale als Dach */
def('beehive', 2, (k, v) => {
  const W = timber(k, { c: '#96704e', lo: '#4a3426' }); k.add(box(0.92, 0.09, 0.82, 0.02).move(0, 0.42, 0), W); for (const x of [-0.34, 0.34]) for (const z of [-0.29, 0.29]) k.add(beam([x * 1.1, 0, z * 1.1], [x, 0.4, z], 0.09, 0.09, x + z), W);
  const R = [0.385, 0.41, 0.41, 0.385, 0.33, 0.25, 0.14]; R.forEach((r, i) => { const y = 0.52 + i * 0.105, ring: V3[] = Array.from({ length: 15 }, (_, n) => [Math.sin((n / 14) * 6.283) * r, y, Math.cos((n / 14) * 6.283) * r]); k.add(tube(ring, [0.068], 6), { ...STRAW, c: i % 2 ? '#cfa655' : STRAW.c }); });
  k.add(lathe([[0.4, 0.47], [0.4, 0.8], [0.3, 1.05], [0.001, 1.2]], 14, 0, false), { ...STRAW, c: '#a98142', edge: 0 }); k.add(lathe([[0.001, -0.02], [0.085, -0.02], [0.085, 0.03], [0.001, 0.03]], 9).rotX(1.571).move(0, 0.6, 0.455), { c: '#3a2618', lo: '#2a1a10', vary: 0, edge: 0 }); k.add(box(0.26, 0.03, 0.16, 0.01).move(0, 0.49, 0.5), W);
  if (v) k.add(lathe([[0.3, 1.12], [0.32, 1.16], [0.2, 1.3], [0.06, 1.36], [0.06, 1.42], [0.001, 1.43]], 12), { c: '#b9825a', lo: '#6d4632', surf: SURF.stone, vary: 0.08, edge: 0.3 }); lift(k, 1.4);
});
