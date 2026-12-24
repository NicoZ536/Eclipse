/**
 * Dinge der Aufträge in den neuen Kapiteln, Frostkrone zuerst. Jedes hat eine Großform, die man von schräg oben auf Spielgröße erkennt, zwei bis drei Flächen in hellem Mittelton und etwas nur auf einer Seite.
 * Welches Modell zu welchem Auftrag gehört, steht in questKinds.ts.
 */
import type { Kit, PropDef } from '../../props/kit';
import { flutter, swing } from '../../core/move';
import { SURF, type Paint } from '../../geo/Geo';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../../geo/Part';
import { ExtraDefs } from '../../props';
import { iron, openBook } from '../../props/campGear';
import { ICE, mound, snow, snowy } from '../../props/frost';
import { beam, relight, rope, timber } from '../../props/stonework';

const add = (name: string, n: number, build: (k: Kit, v: number) => void, side = 1.9) => { ExtraDefs[name] = { n, build: ((k, v) => { build(k, v); relight(k, side); }) as PropDef['build'] }; };
const pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];
const HEMP: Paint = { c: '#c2ab78', lo: '#74603c', vary: 0.1, edge: 0.4, surf: SURF.cloth }, brass = (k: Kit) => k.metal({ c: '#d8ab54', lo: '#5a4020', vivid: true, edge: 0.9 }), cast = (k: Kit) => k.metal({ c: '#737c92', lo: '#2a2e3c', edge: 1, vary: 0.08 });
const wool = (c: string, lo: string): Paint => ({ c, lo, vary: 0.06, edge: 0.35, surf: SURF.cloth, vivid: true, noAo: true });
/** Linns Farben: Taubenblau, Sahne, Ocker. Kein Rot, das gehört den Angriffen */ const BLUE = wool('#7d97c8', '#435487'), CREAM = wool('#efe3c4', '#a3946c'), OCHRE = wool('#dcaa4e', '#80592a'), MOSSY = wool('#8a9a72', '#4a5840');
const star = (r: number): Part => plate(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, q = i % 2 ? r * 0.44 : r; return [Math.sin(a) * q, Math.cos(a) * q] as [number, number]; }), 0.016, 0.004).rotX(-Math.PI / 2);
/** Decke aus Flicken, über etwas gelegt: `top` gibt die Höhe an jeder Stelle */
function quilt(k: Kit, w: number, d: number, top: (x: number, z: number) => number, nx = 5, nz = 6) {
  const tones = [BLUE, CREAM, OCHRE, BLUE, MOSSY, CREAM]; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const p = new Part(), x0 = -w / 2 + (w * i) / nx, z0 = -d / 2 + (d * j) / nz, sx = w / nx, sz = d / nz, S = 2; for (let b = 0; b <= S; b++) for (let a = 0; a <= S; a++) { const x = x0 + (sx * a) / S, z = z0 + (sz * b) / S; p.vert(x, top(x, z) + (a === 1 && b === 1 ? 0.03 : 0), z); }
    for (let b = 0; b < S; b++) for (let a = 0; a < S; a++) { const q = b * (S + 1) + a; p.quad(q, q + S + 1, q + S + 2, q + 1); } k.add(p.autoUV(), tones[(i * 2 + j * 3) % 6]!);
  }
}

// ---- Kanonenofen für den Schlitten: bauchig, auf drei Füßen, vorn (+z) die Klappe, hinten das Rohr mit Hut. Fuß bei y = 0
add('q_stove', 1, (k) => {
  const c = cast(k), b = brass(k); k.add(lathe([[0.24, 0.12], [0.3, 0.15], [0.3, 0.2], [0.26, 0.23], [0.33, 0.36], [0.355, 0.5], [0.33, 0.64], [0.27, 0.74], [0.31, 0.77], [0.31, 0.82], [0.24, 0.85], [0.001, 0.86]], 12, 0, false), c);
  for (const y of [0.35, 0.65]) k.add(lathe([[0.32, y - 0.025], [0.365, y - 0.02], [0.365, y + 0.02], [0.32, y + 0.025]], 12, 0, false), b);
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; k.add(tube([pol(a, 0.2, 0.17), pol(a, 0.31, 0.1), pol(a, 0.28, 0.03), pol(a, 0.36, 0.0)], [0.05, 0.045, 0.035, 0.045], 5), c); }
  // Klappe: Rahmen mit drei Stäben, dahinter glüht es (q_stove_glow)
  const f = new Part(), ring: V3[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2; ring.push([Math.sin(a) * 0.17, 0.5 + Math.cos(a) * 0.15, 0.345]); } f.add(tube(ring, [0.032], 5)); for (const x of [-0.075, 0, 0.075]) f.add(box(0.026, 0.26, 0.03, 0).move(x, 0.37, 0.35)); f.add(box(0.05, 0.05, 0.1, 0.01).move(0.2, 0.47, 0.34)); k.add(f, b);
  // Rohr mit Knick, Schelle und Hut; Schnee liegt nur auf dem Hut
  k.add(tube([[0, 0.8, -0.1], [0, 1.02, -0.1], [0.05, 1.14, -0.12], [0.05, 1.52, -0.12]], [0.085], 8), c); k.add(lathe([[0.09, 1.2], [0.115, 1.21], [0.115, 1.26], [0.09, 1.27]], 8, 0, false).move(0.05, 0, -0.12), b); k.add(lathe([[0.17, 1.58], [0.17, 1.605], [0.001, 1.72]], 8, 0, false).move(0.05, 0, -0.12), snowy(c, 0.9)); for (let i = 0; i < 3; i++) { const a = i * 2.094; k.add(box(0.018, 0.12, 0.018, 0).move(0.05 + Math.sin(a) * 0.09, 1.49, -0.12 + Math.cos(a) * 0.09), c); }
});
/** Glut hinter der Klappe und Lichtspalt unter dem Deckel; leuchtet mit der Wärme des Ofens */
add('q_stove_glow', 1, (k) => { const g = k.glow('#ffa23a', 1.1, { flicker: true }); k.add(lathe([[0.15, 0], [0.12, 0.03], [0.001, 0.045]], 10, 0, false).rotX(Math.PI / 2).move(0, 0.5, 0.315), g); k.add(lathe([[0.275, 0.742], [0.285, 0.757], [0.275, 0.772]], 12, 0, false), g); });
/** Rauch aus dem Rohr, nur solange er heiß ist */
add('q_stove_smoke', 1, (k) => { k.smoke(0.05, 1.62, -0.12, 1.7, 0.1, '#f0ecec', '#8f93ab'); });

/** Linns Schlitten, hell geölt mit blauen Kufen: dieselbe Form wie die Requisite `sled`, aber so, dass man sie unter der Ladung erkennt. Front +z */
add('q_sled', 1, (k) => {
  const W = timber(k, { c: '#c79d68', lo: '#75522f' }), B = timber(k, { c: '#7f95bf', lo: '#415380' }), M = iron(k, { c: '#8b93a6' }), L = 1.15, w = 0.46, y = 0.42;
  for (const s of [1, -1]) { const run = (o: number): V3[] => [[s * w, 0.06 + o, -L], [s * w, 0.05 + o, 0], [s * w, 0.06 + o, L * 0.72], [s * w, 0.2 + o, L * 1.02], [s * w, 0.5 + o, L * 1.18], [s * w * 0.96, 0.74 + o, L * 1.06], [s * w * 0.94, 0.7 + o, L * 0.9]]; k.add(tube(run(0.035), [0.065, 0.065, 0.065, 0.065, 0.06, 0.055, 0.045], 7), B); k.add(tube(run(-0.03).slice(0, 5), [0.036], 5), M); for (const z of [-0.8, -0.1, 0.6]) k.add(beam([s * w, 0.08, z], [s * (w - 0.04), y, z], 0.08, 0.09, z + s), B); k.add(beam([s * (w + 0.03), y, -L * 0.98], [s * (w + 0.03), y, L * 0.88], 0.085, 0.09, s * 3), B); }
  for (const z of [-0.8, -0.1, 0.6]) k.add(box(w * 2 + 0.16, 0.07, 0.1, 0.015).move(0, y - 0.05, z), B); for (let i = 0; i < 5; i++) k.add(box(0.18, 0.05, L * 1.86, 0.015).move((i - 2) * 0.197, y + 0.035, -0.05), i % 2 ? W : { ...W, c: '#d6b07c' });
  for (const s of [1, -1]) k.add(beam([s * 0.44, y, -L * 0.96], [s * 0.42, 0.98, -L * 1.06], 0.07, 0.08, s), W); k.add(box(0.98, 0.09, 0.07, 0.02).move(0, 0.94, -L * 1.06), W); k.add(rope([-0.44, 0.72, L * 1.1], [0.44, 0.72, L * 1.1], 0.14, 0.026), HEMP); // Lehne zum Schieben, Zugschlaufe
});

// ---- Ladung. 0 = Linns Sachen: Truhe unter ihrer Decke, Bilderbuch, Handschuhe an der Schnur; 1 = Suppe: Kupferkessel, Schalen, Brot
add('q_load', 2, (k, v) => {
  const W = timber(k, { c: '#a98a62', lo: '#5a4430' });
  if (v === 0) {
    k.add(box(0.72, 0.36, 0.74, 0.03), W); const top = (x: number, z: number) => { const ox = Math.max(0, Math.abs(x) - 0.38), oz = Math.max(0, Math.abs(z) - 0.38); return 0.4 - ox * 1.9 - oz * 1.7 + Math.sin(x * 9 + z * 5) * 0.012; }; quilt(k, 1.02, 1.0, top); k.add(star(0.13).move(-0.13, 0.425, -0.14), CREAM); k.add(star(0.09).rotY(0.5).move(0.2, 0.42, -0.24), OCHRE);
    // Bilderbuch: dick, Sonne auf dem Deckel
    const book = (p: Part) => p.rotZ(0.06).rotY(0.5).move(0.06, 0.43, 0.13); k.add(book(box(0.4, 0.035, 0.32, 0.01).move(0, 0, 0)), OCHRE); k.add(book(box(0.37, 0.06, 0.29, 0).move(0.01, 0.035, 0)), CREAM); k.add(book(box(0.4, 0.03, 0.32, 0.01).move(0, 0.095, 0)), wool('#5f7f86', '#2f4650')); k.add(book(star(0.1).move(0, 0.127, 0)), OCHRE);
    for (const [x, z, r] of [[-0.5, 0.2, 0.3], [-0.54, -0.02, -0.2]] as const) { const p = new Part(); p.add(lathe([[0.001, 0], [0.075, 0.02], [0.09, 0.1], [0.07, 0.2], [0.085, 0.24], [0.08, 0.27]], 8, 0, false).scale(1, 1, 0.6)); p.add(ico(0.045, 0).scale(0.8, 1.3, 0.7).move(0.09, 0.13, 0)); k.add(p.rotX(Math.PI).rotY(r).move(x, 0.27, z), { ...CREAM, move: swing(0.3, 0.1, x + z) }); }
    k.add(tube([[-0.5, 0.26, 0.2], [-0.3, 0.42, 0.14], [-0.36, 0.41, 0.0], [-0.54, 0.26, -0.02]], [0.014], 4), HEMP);
  } else {
    const cu = k.metal({ c: '#d58f58', lo: '#5e3420', vivid: true, edge: 1, vary: 0.1 }); k.add(lathe([[0.001, 0.02], [0.24, 0.03], [0.37, 0.16], [0.4, 0.34], [0.37, 0.48], [0.41, 0.52], [0.4, 0.56], [0.36, 0.55], [0.34, 0.46]], 14, 0, false), cu); for (const s of [-1, 1]) k.add(tube([[s * 0.38, 0.42, -0.1], [s * 0.52, 0.45, -0.07], [s * 0.52, 0.45, 0.07], [s * 0.38, 0.42, 0.1]], [0.03], 5), iron(k));
    k.add(lathe([[0.36, 0.47], [0.001, 0.49]], 14, 0, false), { c: '#d79a45', lo: '#8a5a24', vivid: true, vary: 0.25, edge: 0, noAo: true }); for (let i = 0; i < 6; i++) k.add(ico(0.05, 0).scale(1, 0.5, 1).move(...pol(i * 2.4, 0.09 + i * 0.03, 0.49)), i % 2 ? MOSSY : OCHRE);
    k.add(lathe([[0.37, 0], [0.36, 0.03], [0.12, 0.1], [0.001, 0.11]], 12, 0, false).rotZ(-1.15).move(0.5, 0.33, -0.16), cu); k.add(tube([[-0.05, 0.4, 0.05], [-0.18, 0.72, 0.12], [-0.26, 0.98, 0.16]], [0.03, 0.026, 0.034], 5), W); // Deckel zur Seite, Kelle ragt heraus
    for (let i = 0; i < 4; i++) k.add(lathe([[0.05, i * 0.055], [0.13, i * 0.055 + 0.05], [0.14, i * 0.055 + 0.085], [0.12, i * 0.055 + 0.08]], 9, 0, false).move(-0.3, 0.02, 0.5), W); for (const [x, z, a] of [[0.12, 0.52, 0.4], [0.32, 0.44, 1.2]] as const) k.add(ico(0.13, 1).scale(1.5, 0.75, 0.95).rotY(a).move(x, 0.1, z), { c: '#cf9a55', lo: '#7a4c22', vary: 0.2, edge: 0.3, vivid: true });
  }
});
/** Dampf über dem Kessel */ add('q_steam', 1, (k) => { k.smoke(0, 0.52, 0, 0.9, 0.07, '#ffffff', '#c9d2e4'); });
/** Scheit: gespalten, die Schnittflächen hell. Liegt quer (x), Unterkante y = 0 */
add('q_billet', 2, (k, v) => { const b = k.bark({ c: '#8c6c50', lo: '#40302a', topAmt: 0 }), cut: Paint = { c: '#ecd2a0', lo: '#a5804c', vary: 0.1, edge: 0.5, surf: SURF.wood, vivid: true, noAo: true }, half = lathe([[0.1, -0.36], [0.105, 0], [0.1, 0.36]], 9, 0.04, false).map((x, y, z) => [x, y, Math.min(z, 0.02)]).rotZ(Math.PI / 2).rotX(v ? 0.5 : -1.2).move(0, 0.1, 0); k.add(half, b); const face = box(0.7, 0.19, 0.012, 0).move(0, -0.095, 0.025).rotX(v ? 0.5 : -1.2).move(0, 0.1, 0); k.add(face, cut); for (const s of [-1, 1]) k.add(lathe([[0.098, 0], [0.001, 0.008]], 9, 0, false).map((x, y, z) => [x, y, Math.min(z, 0.02)]).rotZ(-s * Math.PI / 2).rotX(v ? 0.5 : -1.2).move(s * 0.362, 0.1, 0), cut); });
/** Schellenriemen quer über den Hörnern: Er schwingt beim Ziehen */
const jingle = (k: Kit, x: number, y: number, z: number, s: number, ph: number) => { const g = brass(k); k.moving(swing(y + 0.05, 0.16, ph, 1.6), () => { k.add(lathe([[0.001, -0.13], [0.06, -0.11], [0.082, -0.05], [0.07, 0.005], [0.03, 0.03], [0.001, 0.035]], 9, 0, false).scale(s).move(x, y, z), g); k.add(box(0.1 * s, 0.016, 0.018, 0).move(x, y - 0.098 * s, z + 0.055 * s), { c: '#2c2230', lo: '#160f24', vary: 0, edge: 0 }); }); };
add('q_bellstrap', 1, (k) => { const p: V3[] = Array.from({ length: 7 }, (_, i) => { const t = i / 6; return [-0.44 + 0.88 * t, 0.8 - Math.sin(t * Math.PI) * 0.17, 1.24 - Math.sin(t * Math.PI) * 0.03]; }); k.add(tube(p, [0.032], 5).scale(1, 1, 1), { c: '#8a5f3e', lo: '#3e2a20', vary: 0.1, edge: 0.6, surf: SURF.cloth, vivid: true }); for (let i = 1; i < 6; i++) jingle(k, p[i]![0], p[i]![1] - 0.05, p[i]![2] + 0.03, 1.15, i * 0.17); });
/** Schnee, den die Kufen aufwerfen; nur in Fahrt zu sehen */
add('q_spray', 1, (k) => { for (const s of [-1, 1]) for (const z of [1.05, 0.3, -0.7]) k.sparks(5, s * 0.5, 0.04, z, { r: 0.24, h: 0.42, s: 0.12, c: '#f4f8ff', seed: z * 3 + s }); });

// ---- Schneewehe, die den Weg versperrt: hoher Kamm mit Überhang, vorn (+z) hat schon jemand Blöcke herausgestochen. 0 = verweht über einem Zaun, 1 = Halvars Wall aus gestochenen Blöcken
/* Hauch Eigenlicht: Die Schnittflächen blicken von der Sonne weg und liefen sonst mit Schraffur zu */ const PACK: Paint = { c: '#dbe6f4', lo: '#8ea6cf', vary: 0.1, edge: 0.5, surf: SURF.leaf, noAo: true, glow: 0.2 }, FACE: Paint = { c: '#b4c8e6', lo: '#7690bf', vary: 0.12, edge: 0.4, surf: SURF.leaf, noAo: true, glow: 0.18 };
/** Holzschaufel mit Eisenkante, Blatt nach unten */ const spade = (k: Kit, f: (p: Part) => Part) => { const W = timber(k, { c: '#b08d60', lo: '#5e4630' }); k.add(f(tube([[0, 0.3, 0], [0.012, 0.85, 0.01], [0, 1.42, 0]], [0.036, 0.034, 0.038], 6)), W); k.add(f(box(0.3, 0.07, 0.06, 0.02).move(0, 1.4, 0)), W); k.add(f(plate([[-0.2, 0.0], [0.2, 0.0], [0.23, 0.42], [0.08, 0.5], [-0.08, 0.5], [-0.23, 0.42]], 0.045, 0.012)), W); k.add(f(box(0.42, 0.08, 0.06, 0.012).move(0, -0.04, 0)), iron(k)); };
add('q_drift', 2, (k, v) => {
  if (v === 0) {
    k.add(mound(1.95, 1.18, 0.95, 3, { sides: 22, lee: 0.14 }).move(-0.1, 0, -0.35), snow({ glow: 0.1 })); k.add(mound(1.05, 0.86, 0.85, 8, { sides: 16, lee: 0.2 }).move(1.35, 0, -0.1), snow()); k.add(mound(0.95, 0.66, 0.8, 11, { sides: 16 }).move(-1.65, 0, 0.0), snow());
    // Windlippe: heller Kamm, darunter eine blaue Kehle
    k.add(tube([[-1.5, 0.7, -0.05], [-0.8, 1.08, 0.02], [0, 1.24, 0.06], [0.8, 1.06, 0.06], [1.6, 0.72, 0.18]], [0.07, 0.15, 0.17, 0.14, 0.05], 8), snow({ c: '#f6f9fd' })); k.add(tube([[-1.2, 0.72, 0.16], [-0.6, 0.92, 0.26], [0.1, 1.0, 0.28], [0.9, 0.84, 0.28]], [0.03, 0.07, 0.075, 0.03], 6), FACE);
    // angestochen: zwei Stufen mit glatten Schnittflächen
    for (const [x, y, z, w, h, d, r] of [[-0.42, 0, 0.42, 0.62, 0.5, 0.5, 0.05], [0.24, 0, 0.5, 0.56, 0.32, 0.46, -0.06], [-0.36, 0.46, 0.2, 0.5, 0.3, 0.4, 0.1]] as const) k.add(box(w, h, d, 0.035).rotY(r).move(x, y, z), k.t.id === 'frostcrown' ? PACK : snow());
    for (const [x, z, r] of [[0.75, 0.95, 0.4], [-0.95, 0.85, 1.1], [1.15, 0.75, 0.2]] as const) k.add(box(0.34, 0.2, 0.28, 0.04).rotY(r).move(x, -0.02, z), PACK);
    const W = snowy(timber(k), 0.8); k.add(beam([-1.75, 0.1, -0.25], [-1.9, 1.35, -0.32], 0.13, 0.13, 3), W); k.add(beam([1.7, 0.1, -0.4], [1.86, 1.12, -0.35], 0.13, 0.13, 5), W); k.add(beam([-1.98, 1.12, -0.28], [-0.85, 0.86, -0.12], 0.07, 0.13, 7), W); k.add(beam([1.95, 0.86, -0.3], [1.0, 0.98, -0.2], 0.07, 0.12, 8), W); // der Zaun darunter
    spade(k, (p) => p.rotZ(0.2).rotX(-0.22).move(0.72, 0.32, 0.62));
  } else {
    // gestochene Blöcke, zwei bis drei Lagen, Fugen als Tusche, oben eine Haube
    const rows = [[-1.65, -0.98, -0.32, 0.36, 1.02, 1.66], [-1.32, -0.66, 0, 0.68, 1.34], [-0.98, -0.32, 0.34, 0.95]]; rows.forEach((l, j) => l.forEach((x, i) => { const w = 0.62 - (i % 3) * 0.03; k.add(box(w, 0.42, 0.62 - j * 0.06, 0.05).rotY(k.rnd(-0.07, 0.07)).move(x, j * 0.42, k.rnd(-0.05, 0.05) - j * 0.03), (i + j) % 3 ? PACK : { ...PACK, c: '#dfe8f4' }); }));
    k.add(mound(1.15, 0.24, 0.42, 5, { sides: 16 }).move(0, 1.24, -0.05), snow()); for (const s of [-1, 1]) k.add(mound(0.7, 0.34, 0.6, 6 + s, { sides: 12 }).move(s * 1.75, 0, 0.1), snow()); for (const [x, z, r] of [[0.9, 0.72, 0.6], [-0.7, 0.75, 0.2]] as const) k.add(box(0.4, 0.26, 0.34, 0.05).rotY(r).move(x, -0.02, z), PACK);
    spade(k, (p) => p.rotX(-0.3).rotY(-0.3).move(-1.05, 0.26, 0.72));
  }
}, 1.3);
/** was nach dem Schaufeln bleibt: zwei Haufen am Wegrand und Klumpen, die Mitte ist frei */
add('q_drift_dug', 1, (k) => { for (const s of [-1, 1]) { k.add(mound(0.75, 0.62, 0.95, 4 + s, { sides: 16 }).move(s * 1.75, 0, -0.15), snow()); k.add(mound(0.45, 0.32, 0.5, 9 + s, { sides: 12 }).move(s * 1.5, 0, 0.72), snow()); for (let i = 0; i < 4; i++) k.add(box(0.3 - i * 0.03, 0.18, 0.24, 0.04).rotY(i * 1.3 + s).move(s * (1.12 + (i % 2) * 0.35), -0.02, -0.75 + i * 0.5), PACK); } spade(k, (p) => p.rotZ(-0.12).move(1.78, 0.5, 0.05)); }, 1.3);
/** Schnee, der beim Schaufeln fliegt */ add('q_drift_fly', 1, (k) => { k.sparks(16, 0, 0.35, 0.7, { r: 0.8, h: 1.1, s: 0.17, c: '#f6f9ff' }); });

// ---- Truhe zum Tragen, offen, der Inhalt schaut heraus. 0 Decke, 1 Bilderbuch, 2 Handschuhe, 3 Eis im Stroh, 4 warme Steine
add('q_trunk', 5, (k, v) => {
  const kid = v < 3, W = timber(k, kid ? { c: '#7f93b8', lo: '#3f4f74' } : { c: '#a98a62', lo: '#574230' }), F = timber(k, { c: '#c8a878', lo: '#6c5236' }), w = 0.92, h = 0.5, d = 0.68, t = 0.06;
  for (const s of [-1, 1]) { k.add(box(w, h, t, 0.015).move(0, 0.05, s * (d / 2 - t / 2)), W); k.add(box(t, h, d - t * 2, 0.015).move(s * (w / 2 - t / 2), 0.05, 0), W); for (const x of [-1, 1]) k.add(box(0.11, h + 0.08, 0.1, 0.02).move(x * (w / 2 - 0.02), 0.02, s * (d / 2 - 0.01)), F); k.add(box(w + 0.02, 0.07, 0.09, 0.015).move(0, h - 0.02, s * (d / 2 - 0.01)), F); k.add(tube([[s * (w / 2 + 0.03), 0.38, -0.12], [s * (w / 2 + 0.1), 0.3, 0], [s * (w / 2 + 0.03), 0.38, 0.12]], [0.022], 5), HEMP); }
  k.add(box(w - 0.1, 0.05, d - 0.1, 0).move(0, 0.05, 0), F); if (kid) k.add(star(0.11).rotX(Math.PI / 2).move(0, 0.29, d / 2 + 0.012), OCHRE);
  if (v === 0) { for (let i = 0; i < 3; i++) k.add(box(0.72 - i * 0.03, 0.12, 0.48, 0.05, 2).rough(0.012, 4, i).move(0.01 * i, 0.3 + i * 0.1, 0), [BLUE, CREAM, BLUE][i]!); for (const [x, z] of [[-0.2, -0.1], [0.12, 0.08], [0.24, -0.14]] as const) k.add(star(0.08).move(x, 0.625, z), OCHRE); k.add(plate([[-0.2, 0], [0.2, 0], [0.18, -0.26], [-0.2, -0.22]], 0.02, 0.004).move(-0.12, 0.52, d / 2 + 0.05), BLUE); }
  if (v === 1) { k.add(box(0.74, 0.26, 0.48, 0.04, 2).rough(0.02, 4).move(0, 0.2, 0), CREAM); openBook(k, 0, 0.56, 0.0, 1.15, 0.12, 0.28); k.add(star(0.07).rotX(0.28).move(0.16, 0.655, 0.02), OCHRE); k.add(star(0.05).rotX(0.28).move(-0.18, 0.65, -0.04), wool('#5f7f86', '#2f4650')); }
  if (v === 2) { k.add(box(0.74, 0.28, 0.48, 0.05, 2).rough(0.02, 5).move(0, 0.2, 0), BLUE); for (const [x, z, a] of [[-0.17, 0.02, 0.5], [0.2, 0.04, -0.4]] as const) { const p = new Part(); p.add(lathe([[0.1, 0], [0.105, 0.05], [0.09, 0.09], [0.13, 0.2], [0.12, 0.32], [0.05, 0.4], [0.001, 0.41]], 9, 0, false).scale(1, 1, 0.55)); p.add(ico(0.065, 1).scale(0.8, 1.4, 0.7).rotZ(-0.6).move(0.15, 0.18, 0)); k.add(p.rotX(-1.25).rotY(a).move(x, 0.52, z + 0.16), OCHRE); k.add(lathe([[0.11, 0], [0.125, 0.03], [0.11, 0.06]], 9, 0, false).scale(1, 1, 0.6).rotX(-1.25).rotY(a).move(x, 0.52, z + 0.16), CREAM); } k.add(tube([[-0.17, 0.52, 0.2], [0, 0.46, 0.3], [0.2, 0.52, 0.22]], [0.016], 4), HEMP); }
  if (v === 3 || v === 4) { const straw: Paint = { c: '#e2c67e', lo: '#93743a', vary: 0.25, edge: 0.4, surf: SURF.wood, vivid: true }; k.add(box(w - 0.12, 0.24, d - 0.12, 0.05, 2).rough(0.05, 6).move(0, 0.2, 0), straw); for (let i = 0; i < 12; i++) { const a = i * 2.4; k.add(tube([[Math.sin(a) * 0.2, 0.42, Math.cos(a) * 0.14], [Math.sin(a) * 0.36, 0.5 + (i % 3) * 0.03, Math.cos(a) * 0.27], [Math.sin(a) * 0.5, 0.43 + (i % 2) * 0.06, Math.cos(a) * 0.4]], [0.014, 0.012, 0.004], 3), straw); } }
  if (v === 3) for (const [x, y, z, s, r] of [[-0.2, 0.36, -0.04, 0.32, 0.2], [0.18, 0.36, 0.06, 0.34, -0.3], [0.0, 0.62, -0.02, 0.26, 0.6]] as const) k.add(box(s, s * 0.8, s * 0.95, 0.045).rotY(r).move(x, y, z), ICE[(Math.round(s * 100)) % 3]!);
  if (v === 4) for (let i = 0; i < 6; i++) { const a = i * 1.05, m = i === 5; k.add(ico(0.12, 1).scale(1.15, 0.8, 1).rough(0.03, 4, i).move(m ? 0 : Math.sin(a) * 0.24, m ? 0.56 : 0.45, m ? 0 : Math.cos(a) * 0.14), i % 2 ? { c: '#6f6672', lo: '#2e2834', vary: 0.2, edge: 0.8, surf: SURF.stone } : k.glow('#f08a34', 0.8, { surf: SURF.stone, lo: '#7a3a20', vary: 0.4, flicker: true })); }
});

// ---- Schellen im Schnee: Geschirr mit drei großen Schellen, halb begraben. 0 = im Schnee, 1 = ausgegraben (nur noch die Kuhle)
add('q_bells', 2, (k, v) => {
  if (v === 0) { k.add(mound(0.85, 0.36, 0.66, 6, { sides: 16, lee: 0.15 }).move(-0.05, 0, -0.15), snow()); const p: V3[] = [[-0.72, 0.1, 0.2], [-0.5, 0.42, 0.18], [-0.12, 0.52, 0.26], [0.28, 0.46, 0.28], [0.62, 0.2, 0.34], [0.86, 0.02, 0.46]]; k.add(tube(p, [0.05], 6), { c: '#96683f', lo: '#432d1e', vary: 0.1, edge: 0.7, surf: SURF.cloth, vivid: true }); k.add(box(0.16, 0.14, 0.05, 0.02).move(0.46, 0.27, 0.32), brass(k)); jingle(k, -0.42, 0.42, 0.32, 1.9, 0.1); jingle(k, -0.02, 0.5, 0.4, 2.1, 0.4); jingle(k, 0.36, 0.4, 0.42, 1.9, 0.7); k.add(mound(0.4, 0.17, 0.3, 9, { sides: 10 }).move(0.55, 0, 0.55), snow()); }
  else { for (let i = 0; i < 7; i++) { const a = i * 0.9; k.add(mound(0.3, 0.2, 0.26, i, { sides: 9 }).move(Math.sin(a) * 0.6, 0, Math.cos(a) * 0.5 - 0.05), snow()); } for (let i = 0; i < 4; i++) k.add(box(0.18, 0.12, 0.15, 0.03).rotY(i).move(Math.sin(i * 1.7) * 0.95, -0.01, Math.cos(i * 1.7) * 0.8), PACK); }
}, 1.6);

// ---- Fahne der Boten: Stange mit Wimpel, Sonne darauf. Steht in +y; das Umfallen macht die Darstellung. q_flag_hole = Schneehügel am Fuß
add('q_flag', 1, (k) => {
  const W = timber(k, { c: '#b9966a', lo: '#5e4630' }); k.add(tube([[0, -0.2, 0], [0.015, 1.4, 0.01], [0, 3.0, 0]], [0.06, 0.055, 0.045], 7), W); k.add(lathe([[0.001, 3.0], [0.08, 3.05], [0.09, 3.12], [0.05, 3.2], [0.001, 3.3]], 8, 0, false), brass(k)); k.add(beam([-0.06, 2.86, 0], [1.02, 2.78, 0], 0.06, 0.06, 2), W);
  // Schwalbenschwanz, oben am Querholz fest: Ocker mit heller Sonnenscheibe
  const n = 7, m = 8, p = new Part(); for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const u = i / n, q = j / m, tail = 1 - Math.max(0, 0.34 - Math.abs(u - 0.5) * 0.9) * (q > 0.6 ? (q - 0.6) / 0.4 : 0); p.vert(0.04 + u * 0.94, 2.78 - q * 1.5 * tail, Math.sin(u * 6 + q * 3) * 0.05 * (0.3 + q)); } for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; p.quad(a, a + n + 1, a + n + 2, a + 1); }
  const wave = flutter(2.78, 1.5, 0, 0.2, 0.15); k.add(p.autoUV(), { ...OCHRE, smooth: true, glow: 0.3, move: wave }); for (const s of [-1, 1]) { k.add(lathe([[0.2, 0], [0.2, 0.012], [0.001, 0.014]], 14, 0, false).rotX((s * Math.PI) / 2).move(0.51, 2.26, s * 0.075), { ...CREAM, glow: 0.4, move: wave }); for (let i = 0; i < 8; i++) { const a = i * 0.785; k.add(plate([[-0.035, 0.24], [0.035, 0.24], [0, 0.36]], 0.012, 0).rotZ(a).move(0.51, 2.26, s * 0.075), { ...CREAM, glow: 0.4, move: wave }); } }
  k.add(rope([0.02, 1.5, 0.05], [0.02, 1.62, 0.05], 0.02), HEMP); k.add(sackRing(), HEMP);
});
function sackRing(): Part { const p = new Part(); for (const y of [1.46, 1.53, 1.6]) p.add(lathe([[0.056, y], [0.08, y + 0.025], [0.056, y + 0.05]], 7, 0, false)); return p; }
add('q_flag_hole', 1, (k) => { k.add(mound(0.62, 0.3, 0.52, 7, { sides: 14, lee: 0.1 }), snow()); for (let i = 0; i < 4; i++) k.add(box(0.2, 0.13, 0.16, 0.03).rotY(i * 1.2).move(Math.sin(i * 1.7 + 0.4) * 0.66, -0.01, Math.cos(i * 1.7 + 0.4) * 0.56), PACK); }, 1.3);
