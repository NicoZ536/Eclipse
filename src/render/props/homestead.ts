/** Was mit den Kapiteln in die Zuflucht einzieht (sim/world/gen/hub_life): Vorräte, Werkplätze, Leinen und Festliches. */
import { flutter, swing, taut } from '../core/move';
import { box, lathe, Part, plate, tube, type V3 } from '../geo/Part';
import { gear, iron, sack, taper } from './campGear';
import type { Kit } from './kit';
import { beam, carved, rope, timber } from './stonework';

const TAU = Math.PI * 2;
/** Dreieck oder Viereck aus Tuch, von beiden Seiten sichtbar */
const flag = (pts: V3[]): Part => { const p = new Part(); for (const q of pts) p.vert(...q); p.f.push(0, 1, 2, 2, 1, 0); if (pts.length > 3) p.f.push(0, 2, 3, 3, 2, 0); return p; };
const COLORS = ['#a4493c', '#d8b060', '#4f7480', '#e4d8ba', '#6f8f6a'];
/** Schnur zwischen zwei Pfosten entlang x; gibt den Punkt bei t zurück */
function span(k: Kit, half: number, h: number, sag: number) {
  const W = timber(k), a: V3 = [-half, h, 0], b: V3 = [half, h, 0];
  for (const s of [-1, 1]) { k.add(beam([s * half, -0.1, 0], [s * (half + 0.03), h + 0.15, 0.03], 0.1, 0.09, s + 3), W); k.add(box(0.3, 0.12, 0.3, 0.03).move(s * half, 0.02, 0), W); }
  k.add(rope(a, b, sag, 0.02), { c: '#8a7450', lo: '#4a3c28', move: taut(a, b, 0.05) }); return (t: number): V3 => [-half + t * 2 * half, h - Math.sin(t * Math.PI) * sag, 0];
}

/** Brannocs Amboss auf dem Eichenklotz, Horn nach +x; die Bahn liegt bei y = 0,64, dort trifft sein Hammer (figures/anim/trades.ts). Mit dem Ausbau kommen Reifen, Zange und blanker Stahl. */
gear('anvil', 4, (k, v) => {
  const W = k.wood({ c: '#8a6242', lo: '#3f2a1c' }), M = k.metal({ c: ['#6c7380', '#757d8b', '#808a99', '#97a3b6'][v]!, lo: '#2b2d37', edge: 1 }), band = v > 2 ? k.metal({ c: '#c9a45a', lo: '#5a4220' }) : iron(k), S = 1.14;
  k.add(lathe([[0.37, -0.05], [0.33, 0.06], [0.31, 0.28], [0.3, 0.29]], 9, v ? 0.04 : 0.09), W); if (!v) k.add(box(0.05, 0.2, 0.02, 0.005).rotZ(0.15).move(0.08, 0.04, 0.32), iron(k)); // gesprungener Klotz, notdürftig geklammert
  for (const y of v > 1 ? [0.07, 0.21] : v ? [0.18] : []) k.add(lathe([[0.335, y - 0.025], [0.345, y], [0.335, y + 0.025]], 9, 0, false), band);
  k.add(plate([[-0.25, 0], [0.25, 0], [0.18, 0.07], [0.12, 0.12], [0.15, 0.18], [0.28, 0.2], [0.55, 0.27], [0.58, 0.3], [0.28, 0.32], [-0.34, 0.32], [-0.36, 0.2], [-0.15, 0.18], [-0.12, 0.12], [-0.18, 0.07]], 0.27, 0.025).map((x, y, z) => [x * S, y * 1.09, x > 0.27 ? z * Math.max(0.16, 1 - (x - 0.27) * 2.7) : y > 0.19 ? z * 1.1 : z]).move(0, 0.29, 0), M);
  // Glühendes Stück: liegt quer zur Bahn unter dem Hammer, das dunkle Ende zeigt zum Schmied
  const bar = (len: number, z: number, h: number) => box(0.075, h, len, 0.012).move(0, 0.638, z).rotY(1.05); k.add(bar(0.3, -0.02, 0.045), k.glow('#ff9a35', 1, { flicker: true })); k.add(bar(0.16, -0.24, 0.042), k.glow('#c2401a', 0.8)); k.add(bar(0.25, -0.44, 0.04), iron(k));
  if (v > 1) for (const s of [-1, 1]) k.add(tube([[-0.33, 0.02, 0.2 + s * 0.05], [-0.37, 0.24, 0.12 + s * 0.02], [-0.35, 0.42, 0.06 - s * 0.05], [-0.33, 0.5, 0.05 - s * 0.02]], [0.017], 5), iron(k)); // Zange lehnt am Klotz
});
/** Gespaltenes Holz, ordentlich unter einem kleinen Dach */
gear('woodpile', 2, (k, v) => {
  const W = timber(k), n = 7, cut = k.wood({ c: '#c79a62', lo: '#7a5634' }), bark = k.bark();
  for (let r = 0; r < 4; r++) for (let i = 0; i < n - (r % 2); i++) { const x = (i - (n - 1 - (r % 2)) / 2) * 0.27, y = 0.14 + r * 0.235, q = 0.12 + k.rnd(-0.015, 0.015); k.add(lathe([[q, -0.42], [q, 0.42]], 7, 0.08, false).rotX(Math.PI / 2).move(x, y, k.rnd(-0.03, 0.03)), bark); for (const s of [-1, 1]) k.add(lathe([[0.001, 0], [q * 0.94, 0]], 7).rotX(s * Math.PI / 2).move(x, y, s * 0.425), cut); }
  for (const s of [-1, 1]) for (const z of [-0.36, 0.36]) k.add(beam([s * 1.02, 0, z], [s * 1.02, z < 0 ? 1.55 : 1.3, z], 0.08, 0.08, s), W);
  for (let i = 0; i < 5; i++) k.add(box(0.46, 0.05, 1.15, 0.015).rotX(0.32).move(-0.92 + i * 0.46, 1.42, 0), k.wood({ c: i % 2 ? '#8a6a48' : '#7c5e40' }));
  if (v) { k.add(lathe([[0.26, 0], [0.24, 0.42]], 9, 0.1).move(1.6, 0, 0.35), bark); k.add(beam([1.6, 0.42, 0.35], [1.95, 1.0, 0.2], 0.05, 0.05, 2), W); k.add(box(0.26, 0.16, 0.05, 0.02).rotZ(-0.5).move(1.62, 0.42, 0.35), iron(k)); }
});
/** Mehlsäcke auf einem Lattenrost, davor ein Korb Brote */
gear('sacks', 1, (k) => {
  const W = timber(k); for (const z of [-0.45, 0, 0.45]) k.add(box(1.7, 0.09, 0.14, 0.02).move(0, 0.05, z), W);
  for (const [x, z, s, y] of [[-0.55, -0.25, 1, 0.1], [0.05, -0.3, 1.05, 0.1], [0.6, -0.2, 0.95, 0.1], [-0.3, 0.2, 0.9, 0.1], [-0.25, -0.28, 0.85, 0.72]] as const) sack(k, x, y, z, s, x * 0.1);
  k.add(lathe([[0.2, 0], [0.3, 0.2], [0.31, 0.24], [0.26, 0.22], [0.001, 0.1]], 10, 0.05).move(0.5, 0.1, 0.38), k.wood({ c: '#a8824e' })); for (let i = 0; i < 3; i++) k.add(lathe([[0.001, -0.15], [0.07, -0.1], [0.085, 0], [0.07, 0.1], [0.001, 0.15]], 7).rotZ(1.571).rotY(i * 1.1).move(0.5 + (i - 1) * 0.1, 0.33, 0.38), { c: '#c98f4a', lo: '#7a4c22' });
});
/** Behauene Quader, Mörtelkübel und Winkel der Maurer */
gear('blocks', 1, (k) => {
  const S = carved(k), W = timber(k); for (const [x, y, z, r] of [[-0.5, 0, 0, 0], [0.22, 0, 0.02, 0.04], [-0.45, 0, -0.5, 0.02], [0.28, 0, -0.5, -0.03], [-0.12, 0.38, -0.25, 0.03], [0.55, 0.38, -0.2, 0.3]] as const) k.block(0.66, 0.36, 0.44, x, y, z, S, { ry: r, rough: 0.012, bevel: 0.03 });
  k.add(lathe([[0.2, 0], [0.26, 0.3], [0.22, 0.3], [0.2, 0.2], [0.001, 0.2]], 10).move(0.95, 0, 0.32), W); k.add(lathe([[0.001, 0.22], [0.2, 0.2]], 10).move(0.95, 0.02, 0.32), { c: '#c8c0b0', lo: '#8a8478' }); k.add(beam([1.05, 0.15, 0.3], [1.2, 0.95, 0.1], 0.04, 0.04, 1), W);
});
/** Fischerboot mit Rudern */
gear('boat', 1, (k) => {
  const W = timber(k), n = 8, ribs: V3[][] = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 - 1, w = 0.62 * Math.sqrt(Math.max(0, 1 - t ** 4)) + 0.02, up = 0.5 + 0.22 * t * t; ribs.push([[-w, up, t * 1.75], [-w * 0.72, 0.12, t * 1.6], [0, 0.02, t * 1.55], [w * 0.72, 0.12, t * 1.6], [w, up, t * 1.75]]); }
  const hull = new Part(); for (const r of ribs) for (const q of r) hull.vert(...q); for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j, b = a + 5; hull.f.push(a, b, a + 1, a + 1, b, b + 1, a, a + 1, b, a + 1, b + 1, b); } k.add(hull, W);
  for (const s of [0, 4]) k.add(tube(ribs.map((r) => r[s]!), [0.045], 5), k.wood({ c: '#a4794c' })); for (const z of [-0.7, 0.35]) k.add(box(1.05, 0.05, 0.26, 0.015).move(0, 0.36, z), k.wood({ c: '#a4794c' }));
  for (const s of [-1, 1]) { k.add(beam([s * 0.25, 0.46, -1.1], [s * 0.5, 0.56, 1.3], 0.045, 0.045, s), W); k.add(box(0.15, 0.03, 0.5, 0.01).move(s * 0.52, 0.57, 1.5), W); }
});
/** Huhn, das mit den Familien umzieht (Nebelmeer): läuft als Requisite umher */
gear('hen', 3, (k, v) => {
  const F = { c: ['#efe6d2', '#b0713f', '#d9b26a'][v]!, lo: ['#a89a84', '#5c3420', '#8a6430'][v]!, vary: 0.05 }, R = { c: '#c2392e', lo: '#7a1f1c' }, Y = { c: '#d89a3a', lo: '#8a5a1c' };
  k.add(lathe([[0.001, -0.3], [0.13, -0.24], [0.2, -0.06], [0.19, 0.08], [0.1, 0.22], [0.001, 0.26]], 9).rotX(Math.PI / 2).rotX(-0.25).move(0, 0.34, 0), F); k.add(lathe([[0.1, 0], [0.075, 0.12], [0.085, 0.2], [0.05, 0.28], [0.001, 0.3]], 8).rotX(0.25).move(0, 0.42, 0.17), F);
  for (const s of [-1, 0, 1]) k.add(flag([[s * 0.05, 0.4, -0.2], [s * 0.1, 0.46, -0.24], [s * 0.12, 0.68 - Math.abs(s) * 0.07, -0.42], [s * 0.04, 0.6, -0.44]]), { ...F, surf: 5 }); for (const s of [-1, 1]) { k.add(box(0.05, 0.17, 0.28, 0.02).rotZ(s * 0.2).move(s * 0.18, 0.28, -0.03), F); k.add(tube([[s * 0.07, 0.18, 0], [s * 0.075, 0.02, 0.02]], [0.013], 4), Y); k.add(box(0.07, 0.015, 0.13, 0.005).move(s * 0.075, 0.005, 0.05), Y); }
  k.add(box(0.02, 0.09, 0.13, 0.008).move(0, 0.72, 0.24), R); k.add(box(0.03, 0.07, 0.03, 0.01).move(0, 0.55, 0.33), R); k.add(lathe([[0.03, 0], [0.001, 0.09]], 5).rotX(Math.PI / 2).move(0, 0.63, 0.32), Y);
});
/** Netz zum Trocknen auf einem Gestell, Fische an der Leine */
gear('nets', 1, (k) => {
  const W = timber(k), N = { c: '#c9b483', lo: '#7d6b46' }; for (const s of [-1, 1]) { k.add(beam([s * 0.95, 0, -0.3], [s * 0.85, 1.75, 0], 0.07, 0.07, s), W); k.add(beam([s * 0.95, 0, 0.35], [s * 0.85, 1.75, 0], 0.07, 0.07, s + 4), W); } k.add(beam([-1.05, 1.72, 0], [1.05, 1.76, 0], 0.07, 0.07, 9), W);
  const at = (u: number, v: number): V3 => [-0.8 + u * 1.6, 1.7 - v * 1.35 - Math.sin(u * Math.PI) * 0.12 * v, 0.06 + v * 0.42]; for (let i = 0; i <= 6; i++) { k.add(tube([at(i / 6, 0), at(Math.min(1, i / 6 + 0.12), 0.5), at(i / 6, 1)], [0.013], 3), N); k.add(tube([at(0, i / 6), at(0.5, i / 6 + 0.03), at(1, i / 6)], [0.013], 3), N); }
  for (let i = 0; i < 4; i++) { const x = -0.6 + i * 0.4; k.add(lathe([[0.001, 0], [0.05, 0.06], [0.06, 0.16], [0.02, 0.3], [0.06, 0.36]], 6).rotX(Math.PI).move(x, 1.68, -0.16), { c: '#9fb4bc', lo: '#4c6068', move: swing(1.68, 0.14, x) }); }
});
/** Staffelei mit begonnenem Bild: die Sonne über dem Wasser */
gear('easel', 1, (k) => {
  const W = timber(k); k.add(beam([-0.42, 0, 0.22], [-0.06, 1.85, -0.08], 0.05, 0.05, 1), W); k.add(beam([0.42, 0, 0.22], [0.06, 1.85, -0.08], 0.05, 0.05, 2), W); k.add(beam([0, 0, -0.55], [0, 1.7, -0.1], 0.05, 0.05, 3), W); k.add(box(0.95, 0.05, 0.12, 0.01).move(0, 0.78, 0.14), W);
  const tilt = (p: Part) => p.rotX(-0.17).move(0, 0.82, 0.12); k.add(tilt(box(0.98, 0.72, 0.04, 0.01)), k.wood({ c: '#9a744a' })); k.add(tilt(box(0.88, 0.62, 0.02, 0.004).move(0, 0.05, 0.022)), { c: '#e8dcbc', lo: '#c8b890', vary: 0.03 });
  k.add(tilt(box(0.86, 0.24, 0.012, 0.002).move(0, 0.06, 0.034)), { c: '#4f7480', lo: '#36525c', vary: 0.05 }); k.add(tilt(lathe([[0.001, 0], [0.13, 0]], 16).rotX(Math.PI / 2).move(0, 0.42, 0.038)), { c: '#d8a040', lo: '#a86a20', vary: 0 });
  for (let i = 0; i < 3; i++) k.add(lathe([[0.07, 0], [0.08, 0.12], [0.001, 0.1]], 7).move(0.5 + i * 0.19, 0, 0.35 - i * 0.14), { c: COLORS[i]!, lo: '#3a2c20' });
});
/** Wäscheleine: Hemden und Tücher */
gear('laundry', 1, (k) => {
  const at = span(k, 2.1, 2.35, 0.22); for (let i = 0; i < 6; i++) { const [x, y] = at((i + 0.8) / 6.6), w = i % 3 === 1 ? 0.24 : 0.3, h = i % 3 === 1 ? 0.95 : 0.62, c = ['#e4d8ba', '#a4493c', '#d6cdb6', '#4f7480', '#e4d8ba', '#c98f3c'][i]!; k.add(flag([[x - w, y, 0], [x + w, y, 0], [x + w * 0.95, y - h, 0.02], [x - w * 0.95, y - h, 0.02]]), { c, lo: c, vary: 0.06, surf: 5, move: flutter(y, h, 0, i * 0.17) }); }
}, true);
/** Leine mit Laternen aus Glutglas */
gear('lamp_line', 1, (k) => {
  const at = span(k, 3.4, 3.1, 0.42), M = iron(k); for (let i = 0; i < 6; i++) { const [x, y] = at((i + 0.7) / 6.4), m = swing(y, 0.07, i * 0.21); k.add(tube([[x, y, 0], [x, y - 0.12, 0]], [0.01], 3), { ...M, move: m }); k.add(lathe([[0.03, 0.27], [0.11, 0.24], [0.12, 0.22]], 7).move(x, y - 0.38, 0), { ...M, move: m }); k.add(lathe([[0.06, 0], [0.115, 0.07], [0.115, 0.15], [0.07, 0.22]], 7).move(x, y - 0.38, 0), k.glow('#ffb45e', 0.85, { move: m })); }
}, true);
/** Wimpelkette */
gear('bunting', 1, (k) => {
  const at = span(k, 3.4, 3.3, 0.5); for (let i = 0; i < 13; i++) { const [x, y] = at((i + 0.7) / 13.4), c = COLORS[i % COLORS.length]!; k.add(flag([[x - 0.17, y, 0], [x + 0.17, y, 0], [x, y - 0.42, 0.01]]), { c, lo: c, vary: 0.05, surf: 5, move: flutter(y, 0.42, 0, i * 0.13) }); }
}, true);
/** Gedeckter Tisch für das Fest: Tuch, Brot, Krüge, Kerzen */
gear('feast', 1, (k) => {
  const W = timber(k); for (const [x, z] of [[-0.95, -0.35], [0.95, -0.35], [-0.95, 0.35], [0.95, 0.35]] as const) k.add(beam([x, 0, z], [x * 0.95, 0.74, z * 0.9], 0.08, 0.08, x + z), W); k.add(box(2.2, 0.07, 0.95, 0.02).move(0, 0.74, 0), W);
  const c = { c: '#e4d8ba', lo: '#b8a880', vary: 0.04, surf: 5 as const }; k.add(box(2.0, 0.015, 0.99, 0.003).move(0, 0.812, 0), c); for (const s of [-1, 1]) k.add(flag([[-1, 0.82, s * 0.495], [1, 0.82, s * 0.495], [0.97, 0.5, s * 0.53], [-0.97, 0.52, s * 0.53]]), { ...c, move: flutter(0.82, 0.32, 0, s) }); k.add(box(2.0, 0.02, 0.2, 0.003).move(0, 0.82, 0), { c: '#a4493c', lo: '#7a3028', vary: 0.04 });
  for (const [x, z] of [[-0.7, 0.24], [0.1, -0.27], [0.75, 0.22]] as const) { k.add(lathe([[0.17, 0], [0.19, 0.03], [0.001, 0.02]], 10).move(x, 0.83, z), k.wood({ c: '#a4794c' })); k.add(lathe([[0.001, -0.14], [0.075, -0.08], [0.085, 0.03], [0.001, 0.14]], 7).rotZ(1.571).rotY(x * 3).move(x, 0.92, z), { c: '#c98f4a', lo: '#7a4c22' }); }
  for (const x of [-0.35, 0.45]) { k.add(lathe([[0.09, 0], [0.12, 0.1], [0.07, 0.22], [0.085, 0.27]], 9).move(x, 0.83, 0.2), { c: '#8f4f36', lo: '#5a2e1e' }); taper(k, x + 0.1, 0.83, -0.05, 0.2, 0.03); k.flame(x + 0.1, 1.05, -0.05, 0.06); }
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; k.add(lathe([[0.001, -0.045], [0.045, 0], [0.001, 0.045]], 6).move(0.12 + Math.sin(a) * 0.08, 0.88, 0.2 + Math.cos(a) * 0.08), { c: i % 2 ? '#a4493c' : '#8f9a4e', lo: '#4a2a1a' }); }
});
