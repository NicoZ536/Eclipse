/** Modelle des fahrenden Wagens der Bergung */
import { box, ico, lathe, tube } from '../../geo/Part';
import { ExtraDefs } from '../../props';
import { wheel } from '../../props/camp';
import { iron } from '../../props/campGear';
import type { PropDef } from '../../props/kit';
import { Bag, beam, relight, rope, timber } from '../../props/stonework';

const extra = (name: string, n: number, build: PropDef['build']) => { ExtraDefs[name] = { n, build: (k, v) => { build(k, v); relight(k, 2.2); } }; };

/** Der fahrende Wagen (world/quests/wagon): 0 Karren ohne Räder, waagerecht, leere Ladefläche, Deichseln zu beiden Seiten des Zugtiers · 1 Zugseile vom Schlitten zum Zugtier. Nach vorn (+z) */
extra('i_wagon', 2, (k, v) => {
  if (v) { for (const s of [1, -1]) k.add(rope([s * 0.36, 0.66, 1.2], [s * 0.3, 0.98, 2.4], 0.06, 0.022), { c: '#b8a478', lo: '#6a5838' }); return; }
  const W = timber(k), M = iron(k), L = 2.2, w = 1.15, y = 0.72; for (let i = 0; i < 5; i++) k.add(box(w / 5 - 0.015, 0.06, L, 0.015).move(-w / 2 + (w * (i + 0.5)) / 5, y, 0), W); for (const z of [-0.8, 0, 0.8]) k.add(box(w, 0.1, 0.1, 0.015).move(0, y - 0.1, z), W);
  for (const s of [1, -1]) {
    k.add(tube([[s * 0.46, y - 0.12, -L / 2], [s * 0.47, y - 0.1, L / 2], [s * 0.42, y + 0.1, L / 2 + 0.7], [s * 0.38, y + 0.2, L / 2 + 1.55]], [0.05, 0.05, 0.045, 0.036], 7), W); k.add(tube([[s * 0.4, y + 0.16, L / 2 + 1.2], [s * 0.385, y + 0.185, L / 2 + 1.38]], [0.052], 7), M);
    for (const z of [-1.0, -0.35, 0.35, 1.0]) k.add(beam([s * w / 2, y, z], [s * (w / 2 + 0.1), y + 0.5, z], 0.06, 0.06, z), W); for (const q of [0.2, 0.42]) k.add(beam([s * (w / 2 + 0.03 + q * 0.16), y + q, -L / 2 - 0.05], [s * (w / 2 + 0.03 + q * 0.16), y + q, L / 2 + 0.05], 0.05, 0.13, q * 9), W);
  }
  k.add(beam([-w / 2, y + 0.2, L / 2], [w / 2, y + 0.2, L / 2], 0.05, 0.16, 7), W); k.add(tube([[-0.86, 0.6, -0.1], [0.86, 0.6, -0.1]], [0.055], 6), W); for (const s of [1, -1]) k.add(box(0.1, 0.16, 0.18, 0.02).move(s * 0.46, 0.6, -0.1), M);
  // Laterne am Heck: So findet man ihn auch in dunklen Gebieten
  k.add(beam([w / 2 + 0.02, y, -L / 2], [w / 2 + 0.06, y + 1.05, -L / 2 - 0.02], 0.05, 0.05, 2), W); k.add(lathe([[0.001, -0.02], [0.08, 0], [0.07, 0.03], [0.07, 0.17], [0.09, 0.19], [0.001, 0.27]], 8, 0, false).move(w / 2 + 0.06, y + 1.02, -L / 2 - 0.02), M); k.add(ico(0.062, 1).move(w / 2 + 0.06, y + 1.12, -L / 2 - 0.02), k.glow('#ffc873', 1, { flicker: true }));
});
/** Rad dazu, dreht sich um die eigene x-Achse */
extra('i_wagon_wheel', 1, (k) => { const q = new Bag(); wheel(q, k, 0.6); q.each((p) => p.rotY(Math.PI / 2)); q.into(k); });
