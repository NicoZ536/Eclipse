/** Wahrzeichen der Stadt: Druckerpresse, Weinpresse, Kesselpauken, Richterstuhl, Bühnenportal, Fallgitter, Sänfte, Gerüst des Henkers. Vorderseite +z. */
import { flutter, swing } from '../core/move';
import { SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../geo/Part';
import { def, type Kit } from './kit';
import { heavyChain } from './magicKit';
import { finish, gilt, linen, weave, wrought } from './morningKit';
import { beam, carved, mix, rope, timber, voussoirs, wall } from './stonework';

const TAU = Math.PI * 2;
const oak = (k: Kit, o: Partial<Paint> = {}): Paint => timber(k, { c: '#8a6646', lo: '#3f2c22', ...o });
const dark = (k: Kit, o: Partial<Paint> = {}): Paint => timber(k, { c: '#65493a', lo: '#2c2020', ...o });
const copper = (k: Kit, o: Partial<Paint> = {}): Paint => k.metal({ c: '#b67a4c', lo: '#5a3428', edge: 0.9, vivid: true, ...o });
const PAPER: Paint = { c: '#efe6cc', lo: '#b7a67f', surf: SURF.cloth, vary: 0.04, edge: 0.15, noAo: true, glow: 0.12 };
/** Schraubenspindel: Kern mit umlaufendem, breitem Gewinde */
function screw(k: Kit, r: number, y0: number, y1: number, turns: number, p: Paint, z = 0) {
  k.add(lathe([[r * 0.8, y0], [r * 0.8, y1]], 10).move(0, 0, z), { ...p, c: mix(p.c, '#2a1c18', 0.45) });
  const n = Math.round(turns * 9); k.add(tube(Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / 9) * TAU; return [Math.sin(a) * r * 0.86, y0 + ((y1 - y0) * i) / n, z + Math.cos(a) * r * 0.86]; }), [r * 0.3], 4), p);
}
/** Reif in der Waagrechten */
const hoop = (r: number, y: number, h: number, sides = 18): Part => lathe([[r, y], [r + 0.045, y + 0.02], [r + 0.045, y + h - 0.02], [r, y + h]], sides, 0, false);

/** Spindelpresse: zwei Pfosten, Querhaupt, Spindel mit langem Hebel, darunter der Tiegel; ein Bogen hängt halb gezogen nach vorn */
def('printing_press', 1, (k) => {
  const W = oak(k), D = dark(k), I = wrought(k);
  for (const s of [-1, 1]) { k.add(box(0.3, 2.75, 0.42, 0.04, 2).move(s * 0.86, 0, -0.1), W); k.add(box(0.46, 0.24, 1.15, 0.05).move(s * 0.86, 0, -0.1), D); k.add(beam([s * 0.86, 0.26, 0.42], [s * 0.86, 1.0, 0.1], 0.14, 0.14, s), D); k.add(box(0.4, 0.16, 0.52, 0.03).move(s * 0.86, 2.72, -0.1), D); }
  k.add(box(2.34, 0.46, 0.5, 0.06, 3).move(0, 2.22, -0.1), W); k.add(box(1.5, 0.26, 0.44, 0.04).move(0, 1.62, -0.1), D);
  k.add(plate([[-0.5, 0], [0.5, 0], [0.34, 0.2], [0, 0.3], [-0.34, 0.2]], 0.36, 0.03).move(0, 2.68, -0.1), D); k.add(ico(0.13, 1).move(0, 2.92, 0.1), gilt(k));
  screw(k, 0.17, 1.28, 2.26, 5, W, -0.1);
  // Hebel, leicht nach vorn gezogen
  k.add(tube([[-0.1, 1.46, -0.1], [0.62, 1.48, 0.42], [1.24, 1.5, 0.82]], [0.06, 0.055, 0.05], 6), I); k.add(lathe([[0.001, -0.02], [0.09, 0], [0.1, 0.2], [0.07, 0.3], [0.001, 0.32]], 8).rotZ(-1.571).rotY(-0.57).move(1.18, 1.5, 0.78), W); k.add(lathe([[0.24, 1.36], [0.27, 1.4], [0.27, 1.54], [0.24, 1.58]], 10).move(0, 0, -0.1), I);
  k.add(box(1.0, 0.16, 0.86, 0.03).move(0, 1.12, -0.06), I); // Tiegel
  // Bett auf Schienen, der Karren ist halb herausgefahren
  for (const s of [-1, 1]) { k.add(box(0.12, 0.14, 2.3, 0.02).move(s * 0.42, 0.62, 0.32), D); for (const z of [-0.7, 1.32]) k.add(box(0.14, 0.64, 0.14, 0.02).move(s * 0.42, 0, z), D); }
  k.add(box(1.08, 0.18, 1.5, 0.03).move(0, 0.76, 0.42), W); k.add(box(0.92, 0.07, 1.2, 0.01).move(0, 0.94, 0.5), { ...I, c: '#8f8b92' });
  // Schriftsatz: Zeilen in Blei
  const lead = new Part(); for (let i = 0; i < 7; i++) lead.add(box(0.7 - (i % 3) * 0.1, 0.03, 0.07, 0).move((i % 3) * -0.05, 1.01, 0.42 + i * 0.1)); k.add(lead, { c: '#3c3844', lo: '#26222e', vary: 0, edge: 0 });
  // der Bogen: vom Tiegel über den Satz und vorn herunter
  k.add(weave(4, 7, (u, v) => { const x = (u - 0.5) * 0.84 + 0.04; return v < 0.45 ? [x, 1.14 + Math.sin(v * 7) * 0.05, 0.42 + v * 1.7] : [x, 1.13 - (v - 0.45) * 1.05, 1.19 + Math.sin((v - 0.45) * 5) * 0.13]; }), { ...PAPER, move: flutter(1.12, 0.6, 0, 0.3, 0.03) });
  const text = new Part(); for (let i = 0; i < 5; i++) text.add(box(0.6 - (i === 4 ? 0.26 : 0), 0.035, 0.012, 0).move(i === 4 ? -0.1 : 0.04, 0.98 - i * 0.085, 1.27 + Math.sin(i * 0.42 + 0.7) * 0.075)); k.add(text, { c: '#4a4250', lo: '#4a4250', vary: 0, edge: 0, noAo: true });
  // zwei Druckerballen und ein Stapel fertiger Seiten
  for (const [x, z] of [[-1.25, 0.5], [-1.5, 0.72]] as const) { k.add(lathe([[0.001, 0], [0.16, 0.04], [0.2, 0.14], [0.05, 0.24]], 9).move(x, 0, z), { c: '#6b4a42', lo: '#3a2628', surf: SURF.cloth, smooth: true }); k.add(tube([[x, 0.22, z], [x, 0.46, z]], [0.045, 0.06], 5), W); }
  k.add(box(0.62, 0.3, 0.5, 0.01).rotY(0.2).move(1.3, 0, -0.5), PAPER); k.add(box(0.6, 0.12, 0.48, 0.01).rotY(-0.1).move(1.31, 0.3, -0.5), { ...PAPER, c: '#dfd2b0' });
  finish(k, 1.7, 0.08);
}, true);

/** Korbpresse: Steinbecken mit Ausguss, Korb aus Latten in Eisenreifen, Holzschraube mit Querbaum */
def('wine_press', 1, (k) => {
  const W = oak(k), D = dark(k), I = wrought(k), S = carved(k);
  k.add(lathe([[1.16, 0], [1.24, 0.1], [1.2, 0.46], [1.1, 0.5], [1.02, 0.46], [1.0, 0.32]], 20, 0, false).rough(0.02, 2, 3), S); k.add(lathe([[1.02, 0.34], [0.001, 0.34]], 20, 0, false), { c: '#6c2f4c', lo: '#43203a', vivid: true, glow: 0.18, gloss: 0.7, vary: 0.04, edge: 0, smooth: true });
  k.add(box(0.42, 0.16, 0.6, 0.04).move(0, 0.3, 1.32), S); k.add(box(0.2, 0.05, 0.62, 0.01).move(0, 0.45, 1.34), { c: '#6c2f4c', lo: '#6c2f4c', vivid: true, glow: 0.18, vary: 0, edge: 0 }); k.add(lathe([[0.26, 0], [0.32, 0.08], [0.36, 0.34], [0.3, 0.34], [0.26, 0.2], [0.001, 0.2]], 11, 0, false).move(0, 0, 1.82), W);
  for (let i = 0; i < 18; i++) k.add(box(0.2, 1.12, 0.07, 0.015).rough(0.01, 3, i).move(0, 0.42, 0.79).rotY((i / 18) * TAU), i % 5 ? W : D); k.add(lathe([[0.74, 0.44], [0.74, 1.4]], 16, 0, false), { c: '#3a2430', lo: '#2a1a24', vary: 0, edge: 0 });
  for (const y of [0.56, 0.95, 1.36]) k.add(hoop(0.83, y, 0.1), I);
  k.add(lathe([[0.72, 1.44], [0.72, 1.56], [0.001, 1.56]], 16, 0, false), D); for (const a of [0, Math.PI / 2]) k.add(box(1.3, 0.16, 0.2, 0.03).move(0, 1.56 + a * 0.09, 0).rotY(a + 0.3), W);
  screw(k, 0.16, 1.5, 2.72, 6, W); k.add(lathe([[0.26, 1.98], [0.3, 2.03], [0.3, 2.22], [0.26, 2.27]], 10), D);
  k.add(tube([[-1.3, 2.13, 0.34], [0, 2.12, 0], [1.3, 2.13, -0.34]], [0.055, 0.075, 0.055], 6), W); k.add(lathe([[0.001, 2.7], [0.2, 2.72], [0.2, 2.82], [0.001, 2.9]], 8), D);
  // Trester quillt oben heraus, eine Kanne steht bereit
  for (let i = 0; i < 9; i++) k.add(ico(0.1 + (i % 3) * 0.03, 0).move(Math.sin(i * 2.4) * 0.58, 1.55, Math.cos(i * 2.4) * 0.58), { c: '#7d4a68', lo: '#43203a', vary: 0.2, edge: 0.3 });
  finish(k, 1.6, 0.06);
}, true);

/** Pauke: Kupferkessel, helles Fell, Spannreif mit Schrauben */
function drum(k: Kit, x: number, z: number, r: number, y: number, tilt: number) {
  const put = (p: Part, q: Paint) => k.add(p.rotX(tilt).move(x, y, z), q);
  put(lathe([[0.001, -r * 1.02], [r * 0.42, -r * 0.94], [r * 0.78, -r * 0.66], [r * 0.97, -r * 0.26], [r, 0]], 18, 0, false), copper(k)); put(lathe([[r, -0.02], [r * 1.05, 0.02], [r * 1.05, 0.12], [r * 0.99, 0.14]], 18, 0, false), wrought(k)); put(lathe([[r * 1.0, 0.1], [r * 0.6, 0.12], [0.001, 0.12]], 18, 0, false), { c: '#ead9b4', lo: '#b89c74', surf: SURF.cloth, vary: 0.03, edge: 0.1, glow: 0.1, smooth: true, noAo: true });
  put(lathe([[r * 0.34, 0.126], [r * 0.001, 0.128]], 12, 0, false), { c: '#c9ac80', lo: '#c9ac80', vary: 0, edge: 0, noAo: true }); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; put(box(0.05, r * 0.42, 0.06, 0.01).move(0, -r * 0.3, r * 1.05).rotY(a), wrought(k)); put(ico(0.055, 0).move(Math.sin(a) * r * 1.06, 0.16, Math.cos(a) * r * 1.06), gilt(k)); }
}
/** Tjarks Pauken: eine große auf dem Gestell, zwei kleine davor, die Schlägel liegen auf dem Fell */
def('kettledrums', 1, (k) => {
  const W = oak(k); drum(k, 0, -0.42, 0.98, 1.36, 0.26);
  for (const s of [-1, 1]) { k.add(beam([s * 1.02, 0, -1.0], [s * 0.72, 1.24, -0.72], 0.16, 0.16, s), W); k.add(beam([s * 0.98, 0, 0.3], [s * 0.74, 1.02, 0.12], 0.16, 0.16, s + 4), W); k.add(beam([s * 0.94, 0.4, -0.96], [s * 0.92, 0.4, 0.28], 0.12, 0.12, s + 7), W); } k.add(beam([-0.95, 0.42, -0.98], [0.95, 0.42, -0.98], 0.12, 0.12, 5), W); k.add(beam([-0.92, 0.32, 0.26], [0.92, 0.32, 0.26], 0.12, 0.12, 9), W);
  for (const s of [-1, 1]) { drum(k, s * 0.86, 0.98, 0.52, 0.72, 0.3); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + s; k.add(beam([s * 0.86 + Math.sin(a) * 0.5, 0, 0.98 + Math.cos(a) * 0.5], [s * 0.86 + Math.sin(a) * 0.38, 0.6, 0.98 + Math.cos(a) * 0.38], 0.09, 0.09, i), W); } }
  for (const [x, z, a] of [[-0.24, -0.5, 0.5], [0.22, -0.32, -0.7]] as const) { const y = (q: number) => 1.52 - (q + 0.42) * 0.268; const e: V3 = [x + Math.sin(a) * 0.62, y(z + Math.cos(a) * 0.62) + 0.05, z + Math.cos(a) * 0.62]; k.add(tube([[x, y(z) + 0.09, z], e], [0.028, 0.034], 5), W); k.add(ico(0.12, 1).move(x, y(z) + 0.1, z), { c: '#f0e6cf', lo: '#b8a789', surf: SURF.cloth, smooth: true }); }
  finish(k, 1.6, 0.08);
}, true);

/** Richterstuhl: Pult auf zwei Stufen, dahinter drei hohe Lehnen; die mittlere ist gespalten */
def('judge_seat', 1, (k) => {
  const W = dark(k, { c: '#7a5642' }), D = dark(k), G = gilt(k), S = carved(k);
  k.add(box(3.7, 0.24, 2.3, 0.05, 3).rough(0.012, 2), S); k.add(box(3.2, 0.22, 1.7, 0.05, 3).rough(0.012, 2, 4).move(0, 0.24, -0.24), S);
  k.add(box(2.9, 1.02, 0.6, 0.05, 2).move(0, 0.46, 0.2), W); k.add(box(3.14, 0.14, 0.82, 0.04, 2).move(0, 1.46, 0.2), D); k.add(box(3.04, 0.16, 0.7, 0.03, 2).move(0, 0.46, 0.22), D);
  for (const x of [-0.97, 0, 0.97]) { k.add(plate([[-0.38, 0], [0.38, 0], [0.38, 0.62], [-0.38, 0.62]], 0.06, 0.03).move(x, 0.7, 0.52), D); } for (const x of [-1.4, -0.485, 0.485, 1.4]) k.add(box(0.13, 0.82, 0.1, 0.03).move(x, 0.62, 0.52), W);
  // Waage in der Mitte
  k.add(box(0.05, 0.42, 0.05, 0.01).move(0, 0.8, 0.58), G); k.add(box(0.54, 0.05, 0.05, 0.01).rotZ(0.12).move(0, 1.16, 0.58), G); for (const s of [-1, 1]) { k.add(lathe([[0.001, 0], [0.09, 0.02], [0.12, 0.07]], 8, 0, false).move(s * 0.24, 0.9 + s * 0.03, 0.59), G); k.add(tube([[s * 0.24, 0.95 + s * 0.03, 0.59], [s * 0.24, 1.18 + s * 0.03, 0.59]], [0.014], 3), G); }
  // Lehnen: außen zwei, in der Mitte die höchste, durch einen klaffenden Riss gespalten
  const back = (x: number, w: number, h: number) => { k.add(plate([[-w / 2, 0], [w / 2, 0], [w / 2, h - 0.35], [w * 0.28, h - 0.08], [0, h], [-w * 0.28, h - 0.08], [-w / 2, h - 0.35]], 0.2, 0.04).move(x, 0.46, -0.82), W); k.add(plate([[-w * 0.33, 0], [w * 0.33, 0], [w * 0.33, h - 1.5], [0, h - 1.24], [-w * 0.33, h - 1.5]], 0.06, 0.02).move(x, 1.5, -0.7), { ...linen({ c: '#6d5a86', lo: '#3f3458', glow: 0.06 }) }); for (const s of [-1, 1]) k.add(ico(0.1, 1).move(x + s * w * 0.46, 0.46 + h - 0.22, -0.82), G); };
  back(-1.02, 0.84, 2.2); back(1.02, 0.84, 2.2);
  for (const s of [-1, 1]) { const e: [number, number][] = [[0.02, 0], [0.5, 0], [0.5, 2.55], [0.3, 2.86], [0.14, 2.98], [0.16, 2.6], [0.05, 2.3], [0.12, 1.95], [0.03, 1.6], [0.07, 1.2]], q = s > 0 ? e : e.map(([x, y]): [number, number] => [-x, y]).reverse(); k.add(plate(q, 0.22, 0.03).rotZ(-s * 0.055).move(s * 0.03, 0.46, -0.82), W); k.add(ico(0.12, 1).move(s * 0.68, 3.02, -0.82), G); }
  // Hammer, Schuldbuch und Kerze auf dem Pult
  k.add(box(0.5, 0.12, 0.38, 0.02).rotY(0.2).move(-0.9, 1.6, 0.2), { c: '#5d4a66', lo: '#32283e', surf: SURF.cloth }); k.add(box(0.46, 0.07, 0.34, 0.01).rotY(0.2).move(-0.9, 1.7, 0.2), PAPER); k.add(lathe([[0.08, -0.15], [0.1, -0.12], [0.1, 0.12], [0.08, 0.15]], 8).rotZ(1.571).move(0.66, 1.7, 0.24), W); k.add(tube([[0.66, 1.7, 0.24], [0.9, 1.64, 0.5]], [0.03], 5), W); k.candle(1.26, 1.6, 0.12, 0.22);
  finish(k, 1.75, 0.09);
}, true);

/** Bühnenportal: 0 geschlossener Rahmen mit gerafftem, zerschlissenem Vorhang, 6 m breit · 1 weites, offenes Portal; bei Größe 1,2 ist es zwölf Meter breit */
def('stage_arch', 2, (k, v) => {
  const wide = v === 1, w = wide ? 4.6 : 2.62, h = wide ? 4.5 : 4.0, W = oak(k), D = dark(k), G = gilt(k), cloth = linen({ c: '#7d4d70', lo: '#46284a', glow: 0.12, vivid: true }), trim = linen({ c: '#d9b565', lo: '#8a6a34', glow: 0.14 });
  for (const s of [-1, 1]) {
    k.add(box(0.76, 0.42, 0.76, 0.06).move(s * w, 0, 0), carved(k)); k.add(lathe([[0.27, 0.42], [0.31, 0.5], [0.25, 0.62], [0.24, h - 0.5], [0.3, h - 0.38], [0.34, h - 0.2]], 14, 0.1).move(s * w, 0, 0), W);
    for (const y of [0.98, h - 0.82]) k.add(hoop(0.25, y, 0.12, 12).move(s * w, 0, 0), G); k.add(box(0.8, 0.2, 0.8, 0.05).move(s * w, h - 0.2, 0), D);
    k.add(lathe([[0.001, 0], [0.16, 0.05], [0.24, 0.24], [0.16, 0.44], [0.05, 0.54], [0.001, 0.7]], 10).move(s * w, h + 0.62, 0), G);
  }
  // Gebälk mit flachem Giebel, in der Mitte die schwarze Sonne
  k.add(box(w * 2 + 0.9, 0.42, 0.56, 0.05, 4).move(0, h, 0), W); k.add(box(w * 2 + 1.16, 0.16, 0.74, 0.04, 4).move(0, h + 0.42, 0), D); const top = wide ? 1.1 : 0.9;
  k.add(plate([[-w * 0.62, 0], [w * 0.62, 0], [w * 0.36, top * 0.66], [0, top], [-w * 0.36, top * 0.66]], 0.34, 0.05).move(0, h + 0.56, 0), W); const sun = new Part(); for (let i = 0; i < 12; i++) sun.add(plate([[-0.07, 0.32], [0.07, 0.32], [0, i % 2 ? 0.5 : 0.62]], 0.05, 0).rotZ(-(i / 12) * TAU)); k.add(sun.move(0, h + 0.94, 0.2), G); k.add(lathe([[0.3, 0], [0.3, 0.06], [0.001, 0.08]], 16, 0, false).rotX(1.571).move(0, h + 0.94, 0.17), { c: '#231a30', lo: '#231a30', vary: 0, edge: 0 }); k.add(lathe([[0.3, 0], [0.35, 0.05], [0.3, 0.1]], 16, 0, false).rotX(1.571).move(0, h + 0.94, 0.15), G);
  // Volant: Bögen aus Stoff unter dem Gebälk
  const n = wide ? 8 : 5, step = ((w - 0.3) * 2) / n; for (let i = 0; i < n; i++) { const x0 = -w + 0.3 + i * step, torn = i === n - 2; k.add(weave(5, 4, (u, q) => [x0 + u * step, h - q * (0.42 + Math.sin(u * Math.PI) * (torn ? 0.12 : 0.36)), 0.3 + Math.sin(u * Math.PI) * 0.08 * q]), { ...cloth, move: flutter(h, 0.8, 0, i * 0.3, 0.04) }); k.add(weave(5, 1, (u, q) => [x0 + u * step, h - (0.42 + Math.sin(u * Math.PI) * (torn ? 0.12 : 0.36)) - q * 0.09 + 0.02, 0.315 + Math.sin(u * Math.PI) * 0.08]), { ...trim, move: flutter(h, 0.8, 0, i * 0.3, 0.04) }); }
  // geraffte Schals an beiden Seiten: oben breit, auf Hüfthöhe gebunden, unten wieder weit; einer ist ausgefranst
  for (const s of [-1, 1]) {
    const reach = wide ? 1.15 : 1.55, tie = 1.55, tatter = s > 0, wide0 = (y: number) => (y > tie ? 0.3 + (reach - 0.3) * ((y - tie) / (h - tie)) ** 1.5 : 0.3 + (0.72 - 0.3) * ((tie - y) / tie) ** 0.7);
    k.add(weave(12, 12, (u, q) => { const low = tatter ? 0.3 + Math.abs(Math.sin(u * 9)) * 0.32 : 0.06, y = h - q * (h - low), r = wide0(y); return [s * (w - 0.28 - u * r), y, 0.06 + Math.sin(u * 20 + s) * 0.1 * (0.4 + Math.min(1, r))]; }), { ...cloth, move: flutter(tie, 1.4, 0, s * 0.4, 0.05) });
    k.add(tube([[s * (w - 0.24), tie, 0.18], [s * (w - 0.42), tie - 0.05, 0.27], [s * (w - 0.62), tie, 0.18]], [0.065], 5), trim); k.add(lathe([[0.001, -0.34], [0.09, -0.3], [0.05, -0.05], [0.001, 0]], 7).move(s * (w - 0.42), tie - 0.06, 0.3), trim);
  }
  if (!wide) { // hinter der Bühne: nachtblauer Prospekt mit Mond und Sternen, davor das Zugseil
    k.add(weave(6, 5, (u, q) => [(u - 0.5) * 4.9, h - q * (h - 0.14), -0.24 + Math.sin(u * 14) * 0.03]), linen({ c: '#4c5a86', lo: '#2c3258', glow: 0.1, vivid: true })); k.add(lathe([[0.42, 0], [0.42, 0.02], [0.001, 0.03]], 18, 0, false).rotX(1.571).move(-0.62, 2.62, -0.19), linen({ c: '#f0e2b8', lo: '#cdb888', glow: 0.35 })); const st = new Part(); for (const [x, y, q] of [[0.5, 3.0, 0.1], [1.1, 2.4, 0.07], [0.3, 2.1, 0.06], [-1.3, 1.9, 0.07], [0.85, 1.7, 0.05], [-0.3, 3.35, 0.06]] as const) st.add(plate([[0, q], [-q * 0.3, q * 0.3], [-q, 0], [-q * 0.3, -q * 0.3], [0, -q], [q * 0.3, -q * 0.3], [q, 0], [q * 0.3, q * 0.3]], 0.02, 0).move(x, y, -0.18)); k.add(st, linen({ c: '#f0e2b8', lo: '#f0e2b8', glow: 0.4, vary: 0 }));
    k.add(tube([[w - 0.05, h, 0.42], [w + 0.02, 2, 0.44], [w, 0.9, 0.4]], [0.028], 4), { c: '#cdb98a', lo: '#75643f' });
  }
  finish(k, 1.65, 0.09);
}, true);

/** Fallgitter im Mauerrahmen, halb herabgelassen und verkantet; eine der beiden Ketten ist gerissen */
def('portcullis', 1, (k) => {
  const I = wrought(k, { c: '#7c7a86' }), W = dark(k), w = 1.72;
  for (const s of [-1, 1]) wall(k, 1.1, 4.1, 0.92, { bh: 0.44, bw: 0.74, xf: (p) => p.move(s * (w + 0.55), 0, 0) });
  k.add(voussoirs(k, w, w + 0.62, 0.98, 9, { cy: 2.86, point: 0.06 }), carved(k)); wall(k, w * 2 + 2.2, 1.5, 0.86, { bh: 0.44, bw: 0.8, hole: (x, y) => Math.hypot(x, y + 1.24) < w + 0.4, xf: (p) => p.move(0, 4.1, 0) }); for (let i = 0; i < 4; i++) k.add(box(0.78, 0.56, 0.96, 0.05).rough(0.02, 2, i).move(-1.98 + i * 1.32, 5.58, 0), k.stone());
  // Das Gitter hängt schief in seiner Nut
  const t = 0.055, put = (p: Part, q: Paint) => k.add(p.rotZ(t).move(0.04, 1.42, 0.12), q); for (let i = 0; i < 6; i++) { const x = -1.42 + i * 0.568; put(box(0.15, 3.1, 0.13, 0.02).move(x, 0, 0), I); put(lathe([[0.001, -0.36], [0.12, 0], [0.09, 0.08]], 5).move(x, 0, 0), I); } for (let i = 0; i < 5; i++) put(box(3.2, 0.14, 0.1, 0.02).move(0, 0.24 + i * 0.6, 0.07), i ? I : W); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) put(ico(0.05, 0).move(-1.42 + i * 0.568, 0.31 + j * 0.6, 0.15), I);
  // links trägt die Kette noch, rechts liegt sie in Ringen vor dem Pfeiler
  const C = k.metal({ c: '#9a96a2', lo: '#34313e' }); heavyChain(k, [[-1.5, 4.66, 0.52], [-1.46, 4.0, 0.52]], 0.15, C); heavyChain(k, [[1.5, 5.2, 0.56], [1.52, 4.0, 0.58], [1.5, 3.2, 0.56]], 0.15, C, swing(5.2, 0.05, 0.2)); heavyChain(k, [[1.1, 0.08, 0.8], [1.5, 0.1, 1.24], [2.05, 0.08, 1.02], [2.2, 0.1, 0.72]], 0.15, C); k.debris(6, 0.7, k.stone(), 0.12, 0.26, -1.5, 0.9);
  finish(k, 1.6, 0.06);
}, true);

/** Sänfte: Kasten mit Vorhang und geschwungenem Dach, abgesetzt, eine Tragstange ist gebrochen */
def('palanquin', 1, (k) => {
  const W = dark(k, { c: '#74506a', lo: '#38253a' }), D = dark(k), G = gilt(k), C = linen({ c: '#e4d6b4', lo: '#a08c6c' });
  for (const x of [-0.72, 0.72]) for (const z of [-0.56, 0.56]) { k.add(box(0.14, 2.0, 0.14, 0.03).move(x, 0.08, z), D); k.add(ico(0.1, 1).move(x, 0.08, z), G); }
  k.add(box(1.62, 0.16, 1.3, 0.03).move(0, 0.2, 0), D); k.add(box(1.42, 0.62, 1.08, 0.03).move(0, 0.34, 0), W); for (const s of [-1, 1]) for (const x of [-0.36, 0.36]) k.add(plate([[-0.27, 0], [0.27, 0], [0.27, 0.4], [-0.27, 0.4]], 0.04, 0.02).move(x, 0.44, s * 0.56), G);
  k.add(box(1.62, 0.12, 1.28, 0.03).move(0, 1.98, 0), D);
  k.add(box(1.1, 0.24, 0.86, 0.08).move(0, 0.94, 0), linen({ c: '#7d4d70', lo: '#46284a', glow: 0.12, vivid: true })); // Polster
  // Dach: vier geschweifte Flächen mit goldener Spitze
  const ring = (r: number, y: number): V3[] => Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * TAU, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.85; return [c * q * r * 1.08, y + (q - 1) * 0.16, s * q * r * 0.88]; });
  const roof = new Part(), rs = [ring(0.98, 2.06), ring(0.9, 2.16), ring(0.56, 2.32), ring(0.26, 2.56), ring(0.1, 2.72)]; for (const r of rs) for (const q of r) roof.vert(...q); for (let j = 0; j < 4; j++) for (let i = 0; i < 16; i++) { const n = (i + 1) % 16; roof.quad(j * 16 + n, j * 16 + i, (j + 1) * 16 + i, (j + 1) * 16 + n); } k.add(roof.autoUV(), W); k.add(lathe([[0.12, 2.68], [0.16, 2.74], [0.08, 2.82], [0.12, 2.94], [0.001, 3.12]], 9), G);
  for (let i = 0; i < 16; i += 2) { const [x, y, z] = rs[0]![i]!; k.add(lathe([[0.001, -0.17], [0.05, -0.12], [0.02, 0]], 5).move(x, y, z), G); }
  // Vorhänge: vorn halb offen, zu den Seiten geschlossen
  for (const s of [-1, 1]) { k.add(weave(6, 6, (u, q) => [s * (0.66 - u * (0.36 + (q > 0.6 ? 0.06 : 0) - Math.sin(q * 3.1) * 0.16)), 1.98 - q * 1.08, 0.58 + Math.sin(u * 14) * 0.045]), { ...C, move: flutter(1.98, 1.1, 0, s * 0.3, 0.05) }); k.add(weave(7, 5, (u, q) => [s * (0.74 + Math.sin(u * 18) * 0.035), 1.98 - q * 1.04, (u - 0.5) * 1.02]), { ...C, move: flutter(1.98, 1.1, s * 1.571, 0.2, 0.04) }); }
  k.add(weave(8, 5, (u, q) => [(u - 0.5) * 1.34, 1.98 - q * 1.04, -0.58 - Math.sin(u * 20) * 0.03]), C);
  // Tragstangen laufen von links nach rechts; die vordere ist rechts abgebrochen
  k.add(tube([[-2.3, 0.72, -0.72], [0, 0.76, -0.72], [2.3, 0.72, -0.72]], [0.06, 0.075, 0.06], 7), G); k.add(tube([[-2.3, 0.72, 0.72], [0, 0.76, 0.72], [1.1, 0.76, 0.72]], [0.06, 0.075, 0.075], 7), G); k.add(tube([[1.3, 0.62, 0.8], [1.9, 0.34, 0.94], [2.36, 0.06, 1.06]], [0.07, 0.065, 0.055], 7), G); for (const x of [-0.72, 0.72]) for (const z of [-0.68, 0.68]) k.add(box(0.2, 0.24, 0.14, 0.02).move(x, 0.64, z), k.metal());
  finish(k, 1.75, 0.09);
}, true);

/** Gerüst des Henkers, leer: Bohlenboden auf Pfosten, Treppe, Galgenarm mit abgeschnittenem Seil */
def('gallows', 1, (k) => {
  const W = oak(k, { c: '#7c6450' }), D = dark(k), H = 1.06;
  for (const x of [-1.5, 1.5]) for (const z of [-1.1, 1.1]) k.add(box(0.24, H, 0.24, 0.04).move(x, 0, z), D); for (const s of [-1, 1]) { k.add(beam([-1.5, 0.16, s * 1.1], [1.5, H - 0.12, s * 1.1], 0.13, 0.13, s + 2), D); k.add(box(3.4, 0.16, 0.18, 0.03).move(0, H - 0.1, s * 1.1), D); }
  for (let i = 0; i < 9; i++) k.add(box(0.36, 0.1, 2.56 - (i % 4) * 0.05, 0.02).rough(0.012, 3, i).move(-1.52 + i * 0.38, H, (i % 3) * 0.02), i % 4 === 2 ? D : W); k.add(box(0.84, 0.03, 0.84, 0).move(0.5, H + 0.1, 0.1), { c: '#33272f', lo: '#33272f', vary: 0, edge: 0 }); k.add(box(0.76, 0.06, 0.76, 0.01).move(0.5, H + 0.1, 0.1), D); // Klappe
  // Galgen
  k.add(beam([-0.92, 0, -0.3], [-0.92, 4.3, -0.3], 0.27, 0.27, 3), W); k.add(beam([-1.36, 4.18, -0.33], [1.0, 4.24, 0.12], 0.24, 0.24, 6), W); k.add(beam([-0.9, 3.2, -0.29], [-0.06, 4.12, -0.08], 0.17, 0.17, 8), W); for (const a of [-1, 1]) k.add(beam([-0.92 + a * 0.6, H + 0.08, -0.3], [-0.92, 1.9, -0.3], 0.14, 0.14, a), D); k.add(box(0.36, 0.16, 0.36, 0.02).move(-0.92, 3.94, -0.3), wrought(k));
  const R: Paint = { c: '#cdb98a', lo: '#75643f', surf: SURF.cloth, move: swing(4.2, 0.05, 0.3) }; k.add(lathe([[0.14, -0.1], [0.16, 0], [0.14, 0.1]], 8, 0, false).rotZ(1.571).rotY(-0.19).move(0.52, 4.23, 0.03), { ...R, move: undefined }); k.add(tube([[0.52, 4.1, 0.06], [0.53, 3.6, 0.06], [0.51, 3.18, 0.06]], [0.04, 0.036, 0.034], 5), R); for (const a of [0, 2.1, 4.2]) k.add(tube([[0.51, 3.2, 0.06], [0.51 + Math.sin(a) * 0.07, 3.04, 0.06 + Math.cos(a) * 0.07]], [0.022, 0.014], 4), R);
  // Treppe von vorn und ein niedriges Geländer an den Seiten
  for (let i = 0; i < 4; i++) k.add(box(1.0, 0.1, 0.34, 0.02).move(-0.62, 0.16 + i * 0.24, 2.28 - i * 0.28), W); for (const s of [-1, 1]) k.add(beam([-0.62 + s * 0.54, 0, 2.46], [-0.62 + s * 0.54, H, 1.26], 0.1, 0.22, s), D); for (const s of [-1, 1]) { for (const z of [-1.1, 0.95]) k.add(box(0.12, 0.8, 0.12, 0.02).move(s * 1.56, H + 0.08, z), D); k.add(box(0.1, 0.1, 2.3, 0.02).move(s * 1.56, H + 0.82, -0.08), W); }
  k.add(rope([-1.56, H + 0.8, 0.95], [-1.3, 0.2, 1.7], 0.2, 0.024), { ...R, move: undefined }); finish(k, 1.6, 0.06);
}, true);
