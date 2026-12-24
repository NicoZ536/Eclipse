/** Wände der Unterstadt: gemauerte Keller mit Blendbögen, Nischen voll Fässern und Krügen, notdürftig abgestützte Stellen; dahinter Erdreich mit Wurzeln und den Fundamenten der Stadt. */
import { SURF, type Paint } from '../../geo/Geo';
import { box, ico, lathe, rock, tube, type V3 } from '../../geo/Part';
import type { Kit } from '../../props/kit';
import { shade } from './shapes';
import { archFrame, ashlar } from './wallModels';

const brick = (k: Kit, d = 0, o: Partial<Paint> = {}): Paint => k.stone({ c: shade('#ab8468', d), lo: '#4a322c', topAmt: 0.12, vary: 0.26, ...o }), soil = (k: Kit, o: Partial<Paint> = {}): Paint => k.rock({ c: '#7e5c44', lo: '#3c2820', topAmt: 0.15, vary: 0.2, ...o }), dark = (k: Kit): Paint => ({ c: '#33242a', lo: '#1e1519', vary: 0.05, edge: 0, noAo: true, surf: SURF.stone, ...(k ? {} : {}) });
const H = 2.75;
/** Fass auf der Seite, Boden nach vorn */
const cask = (k: Kit, x: number, y: number, r: number) => { k.add(lathe([[r * 0.86, -0.18], [r, 0], [r * 0.9, 0.2]], 10, 0, false).rotX(Math.PI / 2).move(x, y, 0.16), k.wood()); k.add(lathe([[0.001, 0], [r * 0.84, 0]], 10).rotX(-Math.PI / 2).move(x, y, 0.32), k.wood({ c: shade(k.t.wood, 0.14) })); k.add(lathe([[r * 0.96, -0.02], [r * 1.02, 0], [r * 0.96, 0.03]], 10, 0, false).rotX(Math.PI / 2).move(x, y, 0.3), k.metal({ c: '#6e6660' })); };
const jug = (k: Kit, x: number, y: number, s: number, i: number) => k.add(lathe([[0.07, 0], [0.13, 0.08], [0.14, 0.18], [0.06, 0.3], [0.08, 0.35]], 8).scale(s).move(x, y, 0.1), { c: i % 2 ? '#a06a48' : '#8c8478', lo: '#4a3228', vary: 0.15, edge: 0.4 });
/** Mauerabschnitt, 2 m breit, Front +Z. v: 0/1 Blendbogen, 2 Fassnische, 3 Regalnische, 4 Lüftungsschacht, 5 abgestützt, 6 eingestürzt */
export function cellarSeg(k: Kit, v: number) {
  const low = v === 6, hole = v === 2 || v === 3 ? { w: 0.62, y0: 0.35, y1: 1.75 } : undefined;
  ashlar(k, 2.06, H + 0.35, 0.74, -0.35, brick(k), { row: 0.36, ...(hole ? { hole } : {}), ...(low ? { top: (x: number) => 0.9 + 0.7 * Math.abs(x) } : v === 5 ? { top: (x: number) => H - 0.75 * Math.max(0, x) } : {}) });
  k.add(box(1.96, low ? 0.6 : v === 5 ? H * 0.68 : H - 0.1, 0.5, 0).move(0, -0.1, hole ? -0.3 : 0), dark(k));
  k.block(2.06, 0.26, 0.9, 0, -0.06, 0.02, k.stone({ c: shade(k.t.stone, 0.08), topAmt: 0.25 }), { bevel: 0.05 }); // Sockel, feucht und bemoost
  if (v < 5) { k.block(2.08, 0.16, 0.86, 0, H - 0.05, 0.02, brick(k, 0.16), { bevel: 0.04 }); for (let i = 0; i < 4; i++) k.add(rock(0.5, 0.2, 0.44, i + v * 5, 1, 4).move(-0.75 + i * 0.5, H + 0.06, -0.08), soil(k)); } // auf der Krone liegt schon das Erdreich
  if (v < 2) archFrame(k, 0.74, 0.22, 1.35, 0.39, false, 0.085);
  if (v === 1) { for (let i = 0; i < 3; i++) k.add(tube([[-0.8 + i * 0.7, H + 0.1, 0.4], [-0.74 + i * 0.7, H - 0.5, 0.47], [-0.84 + i * 0.72, H - 1 - i * 0.12, 0.44]], [0.05, 0.03, 0.01], 4, 0.1, i), k.bark({ topAmt: 0 })); }
  if (v === 2) { archFrame(k, 0.64, 0.36, 1.12, 0.38, false, 0.09); cask(k, -0.26, 0.64, 0.25); cask(k, 0.27, 0.64, 0.25); cask(k, 0, 1.08, 0.25); }
  if (v === 3) { archFrame(k, 0.64, 0.36, 1.12, 0.38, false, 0.09); for (const y of [0.42, 0.88, 1.32]) k.add(box(1.2, 0.05, 0.34, 0).move(0, y, 0.12), k.wood()); for (let i = 0; i < 7; i++) jug(k, -0.46 + (i % 4) * 0.3, i < 4 ? 0.47 : 0.93, 0.95, i); k.add(lathe([[0.035, 0], [0.03, 0.14]], 6).move(0.3, 1.37, 0.16), k.bone()); k.add(ico(0.05, 0).scale(0.7, 1.9, 0.7).move(0.3, 1.6, 0.16), k.glow(k.t.warm, 0.8, { flicker: true })); }
  if (v === 4) { k.block(0.66, 0.66, 0.1, 0, 1.55, 0.36, k.stone({ c: shade(k.t.stone, 0.14) }), { bevel: 0.03 }); k.add(box(0.46, 0.46, 0.06, 0).move(0, 1.65, 0.4), dark(k)); for (let i = 0; i < 4; i++) k.add(box(0.035, 0.5, 0.05, 0).move(-0.17 + i * 0.113, 1.63, 0.43), k.metal({ c: '#6e6660' })); k.add(tube([[0.05, 1.6, 0.4], [0.06, 1.1, 0.42], [0.02, 0.3, 0.4]], [0.05, 0.04, 0.09], 5), { c: shade(k.t.stoneLo, 0.25), lo: k.t.stoneLo, noAo: true }); } // Schacht mit Rinnsal
  if (v === 5) { for (const x of [-0.7, 0.55]) k.add(tube([[x, -0.05, 0.62], [x + 0.03, 1.2, 0.56], [x + 0.02, 2.1, 0.46]], [0.12, 0.11, 0.11], 6, 0.1, x > 0 ? 1 : 2), k.wood()); k.add(box(1.8, 0.22, 0.24, 0.03).rotZ(-0.05).move(-0.05, 1.98, 0.5), k.wood({ c: shade(k.t.wood, 0.12) })); k.debris(5, 0.7, brick(k), 0.12, 0.26, 0.5, 0.75); }
  if (low) { for (let i = 0; i < 7; i++) k.add(rock(0.66 - i * 0.03, 0.44, 0.6, i + 31, 1, 5).move(((i * 0.61) % 1.6) - 0.8, 0.1 + (i % 3) * 0.36, 0.45 - (i % 3) * 0.32), i % 3 ? soil(k) : k.rock()); k.debris(8, 0.9, brick(k), 0.12, 0.28, 0, 0.85); k.add(tube([[-0.7, 1.4, -0.1], [-0.3, 1.1, 0.35], [-0.35, 0.6, 0.66]], [0.06, 0.04, 0.012], 5, 0.12, 4), k.bark({ topAmt: 0 })); }
}
/** Gurtpfeiler, von dem das Gewölbe ansetzt. v 1 mit Öllampe, 2 gebrochen */
export function cellarPost(k: Kit, v: number) {
  const h = v === 2 ? 1.6 : H; k.block(1.12, 0.36, 1.12, 0, -0.06, 0, k.stone({ c: shade(k.t.stone, 0.1), topAmt: 0.3 }), { bevel: 0.07 }); for (let i = 0, y = 0.28; y < h - 0.1; i++, y += 0.41) k.block(i % 2 ? 0.86 : 0.78, 0.4, i % 2 ? 0.86 : 0.78, 0, y, 0, i % 3 ? brick(k, k.rnd(-0.06, 0.08)) : k.stone({ topAmt: 0 }), { bevel: 0.035, ry: k.rnd(-0.03, 0.03) });
  if (v === 2) { k.debris(7, 0.9, brick(k), 0.14, 0.32); return; } k.block(1.0, 0.2, 1.0, 0, h, 0, k.stone({ c: shade(k.t.stone, 0.18) }), { bevel: 0.05 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.add(box(0.34, 0.3, 0.52, 0.03).rotZ(s * -(0.25 + i * 0.22)).move(s * (0.24 + i * 0.2), h + 0.2 + i * 0.22, 0), brick(k, 0.1)); // Ansatz der Gurtbögen
  if (v === 1) { k.add(tube([[0, 2.1, 0.4], [0, 2.2, 0.62], [0, 2.05, 0.74]], [0.03, 0.028, 0.02], 5), k.metal({ c: '#6e6660' })); k.add(lathe([[0.03, 0], [0.13, 0.05], [0.15, 0.12], [0.04, 0.13]], 8).move(0, 1.9, 0.76), k.metal()); k.flame(0, 2.0, 0.76, 0.16); }
}
/** Hinter der Mauer: 0 Erdrücken mit Wurzeln, 1 Hausfundament mit Kellerfenster, 2 gebrochenes Gewölbe, 3 Findlinge */
export function cellarBack(k: Kit, v: number) {
  const bank = (h: number, w: number, s: number) => { for (let i = 0; i < 5; i++) k.add(rock(w * (0.62 - i * 0.05), h * 0.62, 1.7 - i * 0.12, i * 3 + s, 1, 5).move((i - 2) * w * 0.24, h * 0.24 + (i % 2) * h * 0.22, (i % 2) * -0.5), soil(k)); };
  if (v === 1) { bank(1.6, 3.4, 5); ashlar(k, 3.1, 2.9, 0.8, 0.3, k.stone({ c: shade(k.t.stone, -0.12) }), { row: 0.58, hole: { w: 0.5, y0: 1.6, y1: 2.2 } }); k.add(box(2.9, 2.5, 0.5, 0).move(0, 0.4, -0.2), dark(k)); for (let i = 0; i < 4; i++) k.add(box(0.05, 0.62, 0.06, 0).move(-0.33 + i * 0.22, 1.64, 0.36), k.metal({ c: '#6e6660' })); return; }
  if (v === 2) { bank(1.5, 3.2, 9); for (let i = 0; i < 9; i++) { const a = (i / 11) * Math.PI; k.add(box(0.48, 0.42, 0.95, 0.04).rotZ(a - Math.PI / 2).move(Math.cos(a) * 1.55, 1.1 + Math.sin(a) * 1.7, 0), i % 2 ? brick(k, 0.05) : k.stone()); } return; }
  bank(v ? 2 : 2.7, 3.6, v * 7 + 1); if (v === 3) for (let i = 0; i < 3; i++) k.add(rock(1.1 - i * 0.2, 0.9, 0.9, i + 60, 1, 6).move(i - 1.1, 1.2 + (i % 2) * 0.5, 0.2), k.rock());
  else for (let i = 0; i < 6; i++) { const x = -1.4 + i * 0.55, p: V3[] = [[x, 2.6, 0.2], [x + 0.2 * Math.sin(i * 2), 1.8, 0.85], [x + 0.3 * Math.sin(i * 3), 0.9, 0.9], [x + 0.1, 0.2, 1.1]]; k.add(tube(p, [0.11, 0.08, 0.05, 0.015], 5, 0.14, i), k.bark({ topAmt: 0 })); }
}
