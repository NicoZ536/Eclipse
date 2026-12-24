/** Körper der acht Orte hinter vereisten Türen: Mühlboden, Mühlstein, Bärenfalle, Dielen, Gegengewicht, Fallhammer, Kettenglieder, Kohle; dazu Harpune und Wurfgut der Wärter. */
import type * as THREE from 'three';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, rock, tube, type V3 } from '../geo/Part';

const TAU = Math.PI * 2, FLAT = { y0: -9, y1: -8, noAo: true } as const;
const iron: Paint = { c: '#8f8b94', lo: '#33313a', surf: SURF.metal, edge: 1, vary: 0.14 }, dark: Paint = { ...iron, c: '#5f5c68', lo: '#24222b' }, brass: Paint = { c: '#c49a4c', lo: '#5a3f1c', surf: SURF.metal, edge: 0.9, vivid: true };
const wood: Paint = { c: '#a57f55', lo: '#4a3322', surf: SURF.wood, vary: 0.24, edge: 0.6 }, rope: Paint = { c: '#b99a68', lo: '#5a4326', surf: SURF.cloth, vary: 0.12 }, stone: Paint = { c: '#b7b0a4', lo: '#4c464c', surf: SURF.stone, vary: 0.16, edge: 0.8 };
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
/** Schleife aus Punkten in der x/y-Ebene, gestreckt wie ein Kettenglied */
const link = (h: number, w: number, r: number, sides = 7, n = 18): Part => { const q: V3[] = [], s = h / 2 - w / 2; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, y = Math.cos(a); q.push([Math.sin(a) * (w / 2 - r), y * (w / 2 - r) + (y > 0.02 ? s : y < -0.02 ? -s : 0), 0]); } return tube(q, [r], sides); };

/** Halbmesser des Mühlbodens: derselbe Wert wie DISC in sim/world/doors/mill */ export const DISC_R = 10.4;
/** Drehende Scheibe, Oberkante bei y = 0: Dielen auf dunklem Grund, eiserner Kranz mit hellen Marken, in der Mitte der Bodenstein mit Furchen */
function millFloor() {
  const g = new Geo(41), quad = (p: Part, a: V3, b: V3, c: V3, d: V3) => p.quad(p.vert(...a), p.vert(...b), p.vert(...c), p.vert(...d)), R = DISC_R - 0.5, W = 0.86; g.add(lathe([[DISC_R - 0.1, -0.012], [0.001, -0.012]], 40, 0, false), { c: '#3f3038', lo: '#3f3038', vary: 0, edge: 0, ...FLAT });
  /* ruhig und hell wie jeder begehbare Boden: keine Maserung, nur Fugen */ const tones = ['#c9a87c', '#bf9d71', '#d2b489', '#b99569'], P = tones.map(() => new Part()); let n = 0;
  for (let i = -12; i < 12; i++) { const x0 = i * W + 0.025, x1 = (i + 1) * W - 0.025; if (Math.abs(x0) > R || Math.abs(x1) > R) continue; const z0 = Math.sqrt(R * R - x0 * x0), z1 = Math.sqrt(R * R - x1 * x1), cuts = [-1, -0.5 + 0.22 * (hash(i) - 0.5), 0.02 + 0.3 * (hash(i + 40) - 0.5), 0.52 + 0.2 * (hash(i + 80) - 0.5), 1]; for (let k = 0; k < 4; k++) { const a = cuts[k]!, b = cuts[k + 1]!, t = 0.02; quad(P[n++ * 7 % 4]!, [x0, 0, a * z0 + t], [x0, 0, b * z0 - t], [x1, 0, b * z1 - t], [x1, 0, a * z1 + t]); } }
  P.forEach((p, i) => g.add(p, { c: tones[i]!, lo: tones[i]!, vary: 0.03, edge: 0, ...FLAT }));
  for (let i = 0; i < 8; i++) { g.add(box(0.17, 0.035, R - 3.5, 0).move(0, -0.012, 3.4 + (R - 3.5) / 2).rotY((i / 8) * TAU), { ...dark, ...FLAT }); for (let k = 0; k < 3; k++) g.add(lathe([[0.1, 0.02], [0.05, 0.05], [0.001, 0.05]], 6, 0, false).move(0, 0, 4.4 + k * 2.3).rotY((i / 8) * TAU), { ...iron, ...FLAT }); }
  g.add(lathe([[DISC_R, -0.1], [DISC_R, 0.03], [DISC_R - 0.55, 0.03], [DISC_R - 0.6, 0]], 48, 0, false), { ...dark, ...FLAT }); const m = new Part(); for (let i = 0; i < 24; i++) m.add(box(i % 6 ? 0.16 : 0.6, 0.02, i % 6 ? 0.3 : 0.4, 0).move(0, 0.028, DISC_R - 0.29).rotY((i / 24) * TAU)); g.add(m, { c: '#e4d8ba', lo: '#e4d8ba', vary: 0.1, edge: 0, ...FLAT });
  g.add(lathe([[3.36, 0.03], [3.05, 0.03]], 30, 0, false), { ...iron, ...FLAT }); g.add(lathe([[3.06, 0.014], [0.001, 0.014]], 30, 0, false), { ...stone, ...FLAT, vary: 0.06 }); const f = new Part(); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; for (const [s, l] of [[0, 2.1], [0.26, 1.3]] as const) f.add(box(0.07, 0.012, l, 0).move(0, 0.012, 0.75 + l / 2 + (s ? 0.75 : 0)).rotY(0.45).move(0, 0, 0).rotY(a + s)); } g.add(f, { c: '#6d665f', lo: '#6d665f', vary: 0, edge: 0, ...FLAT });
  return g.build(false);
}
/** Mühlstein als Rad, Halbmesser 1,2, rollt nach +z um die x-Achse; Mitte im Ursprung */
function wheel(g: Geo) {
  const W = 0.27, turn = (p: Part) => p.rotZ(Math.PI / 2); g.add(turn(lathe([[0.2, -W], [1.12, -W], [1.2, -W + 0.09], [1.2, W - 0.09], [1.12, W], [0.2, W], [0.2, -W]], 20, 0, false).rough(0.014, 4, 3)), stone); g.add(turn(lathe([[1.2, -0.08], [1.235, -0.06], [1.235, 0.06], [1.2, 0.08]], 20, 0, false)), iron);
  const p = new Part(); for (const s of [-1, 1]) for (let i = 0; i < 9; i++) p.add(box(0.075, 0.02, 0.72, 0).move(0, 0, 0.68).rotY(0.4).rotY((i / 9) * TAU).move(0, s > 0 ? W - 0.004 : -W - 0.016, 0)); g.add(turn(p), { c: '#6d665f', lo: '#6d665f', vary: 0, edge: 0, noAo: true }); for (const s of [-1, 1]) g.add(turn(lathe([[0.32, -0.03], [0.28, 0.04], [0.12, 0.05], [0.12, -0.03]], 10, 0, false).move(0, s > 0 ? W : -W - 0.02, 0)), dark); return g;
}
/** Bärenfalle, Halbmesser 0,9: Teller, Feder, Kette mit Pflock. Die Bügel sind eigene Körper */
function trapBase(g: Geo) {
  g.add(lathe([[0.34, 0], [0.34, 0.06], [0.28, 0.09], [0.001, 0.09]], 10), brass); for (const s of [-1, 1]) { g.add(plate([[0.3, -0.13], [0.98, -0.05], [1.02, 0], [0.98, 0.05], [0.3, 0.13]], 0.06, 0.015).rotX(Math.PI / 2).rotY(s > 0 ? 0 : Math.PI).move(0, 0.05, 0), dark); g.add(lathe([[0.075, 0], [0.075, 0.15], [0.03, 0.18]], 7).move(s * 0.86, 0, 0), iron); }
  g.add(box(1.7, 0.05, 0.14, 0.015), dark); for (let i = 0; i < 3; i++) g.add(link(0.26, 0.17, 0.028, 4, 8).rotX(i % 2 ? 0.3 : 1.4).rotY(0.6).move(1.0 + i * 0.12, 0.06, 0.14 + i * 0.12), iron); return g;
}
/** Ein Bügel in der Ebene des Bodens (aufgeklappt, nach +z), Zähne nach oben; Drehachse x */
function jaw() {
  const g = new Geo(44), q: V3[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI; q.push([Math.cos(a) * 0.86, 0.07, Math.sin(a) * 0.84]); } g.add(tube(q, [0.055], 6), iron); const t = new Part(); for (let i = 1; i < 10; i++) { const p = q[i]!; t.add(lathe([[0.062, 0], [0.002, 0.27]], 4, 0, false).move(p[0], 0.09, p[2])); } g.add(t, { ...iron, c: '#c9cdd8', lo: '#5a5a68' }); return g.build();
}
/** Diele: kippt um die Kante bei z = 0 auf, vorn gesplittert */
function plank() { const g = new Geo(45); g.add(plate([[-0.3, 0], [0.28, 0], [0.3, 1.15], [0.16, 1.02], [0.08, 1.34], [-0.04, 1.1], [-0.14, 1.42], [-0.29, 1.12]], 0.1, 0.02).rotX(Math.PI / 2).move(0, 0.05, 0), wood); g.add(box(0.66, 0.07, 0.12, 0.01).move(0, 0.09, 0.3), dark); return g.build(); }
/** Gegengewicht der Glocke: gegossener Klotz mit Ring und abgerissenem Seil, Fuß bei y = 0 */
function weight() {
  const g = new Geo(46); g.add(lathe([[0.62, 0], [0.78, 0.12], [0.8, 0.9], [0.66, 1.12], [0.3, 1.2], [0.001, 1.2]], 8), { ...iron, c: '#7d7a86' }); for (const y of [0.2, 0.82]) g.add(lathe([[0.8, y - 0.05], [0.87, y], [0.8, y + 0.06]], 8, 0, false), brass);
  g.add(link(0.5, 0.42, 0.06, 6, 12).move(0, 1.4, 0), dark); g.add(tube([[0, 1.62, 0], [0.05, 2.1, 0.03], [-0.03, 2.6, 0], [0.12, 3.0, 0.1]], [0.07, 0.065, 0.06, 0.03], 6), rope); for (let i = 0; i < 4; i++) { const a = i * 1.6; g.add(tube([[0.12, 2.95, 0.1], [0.12 + Math.sin(a) * 0.12, 3.2, 0.1 + Math.cos(a) * 0.12]], [0.03, 0.005], 4), rope); } return g.build();
}
/** Fallhammer: Block mit Schlagfläche bei y = 0, Führung und Öse */
function hammer() {
  const g = new Geo(47), B = { ...iron, c: '#7a7680' }; g.add(box(2.5, 0.42, 2.0, 0.08), dark); g.add(box(2.9, 1.35, 2.3, 0.14).move(0, 0.4, 0), B); g.add(box(3.06, 0.24, 2.46, 0.04).move(0, 1.15, 0), brass); for (const x of [-1, 0, 1]) for (const z of [-1, 1]) g.add(ico(0.13, 0).move(x, 1.27, z * 1.24), brass); g.add(box(1.3, 0.9, 1.1, 0.08).move(0, 1.7, 0), dark); g.add(link(1.1, 0.8, 0.12, 6, 14).move(0, 2.95, 0), iron);
  const p = new Part(); for (const s of [-1, 1]) p.add(plate([[-0.7, 0.62], [0, 1.02], [0.7, 0.62], [0.7, 0.8], [0, 1.2], [-0.7, 0.8]], 0.05, 0.01).move(0, 0, s * 1.17)); g.add(p, { ...brass, vary: 0 }); return g.build();
}
/** Großes Kettenglied, rollt nach +z um die x-Achse; Mitte im Ursprung, fast rund, damit es läuft */
function chainLink() { const g = new Geo(48); g.add(link(3.0, 2.5, 0.27, 8, 22).rotY(Math.PI / 2), iron); g.add(lathe([[0.3, -0.2], [0.35, -0.12], [0.35, 0.12], [0.3, 0.2]], 9, 0, false).rotX(Math.PI / 2).rotY(0).move(0, 0, 0).rotX(Math.PI / 2).move(0, 0, 0.98), dark); return g.build(); }
/** Kleines Glied der Wurfketten, liegt längs z, 0,55 m lang */
function chainBit() { const g = new Geo(49); g.add(link(0.62, 0.36, 0.055, 5, 10).rotX(Math.PI / 2), iron); return g.build(); }
/** Glühende Kohle: drei Brocken mit offener Glut */
function coal(g: Geo) { const c: Paint = { c: '#5c4a4a', lo: '#1c1418', vary: 0.3, edge: 0.8, surf: SURF.stone }; g.add(rock(0.34, 0.28, 0.3, 4, 1, 6), c); g.add(rock(0.24, 0.2, 0.22, 7, 1, 5).move(0.36, -0.02, 0.14), c); g.add(rock(0.2, 0.18, 0.2, 9, 1, 5).move(-0.24, 0, 0.28), c); for (const [x, y, z, s] of [[0.06, 0.1, 0.2, 0.13], [0.3, 0.1, 0.02, 0.1], [-0.16, 0.12, 0.1, 0.1]] as const) g.add(ico(s, 0).move(x, y, z), { c: '#ff7a1e', glow: 1 }); return g; }
/** angehängt an die Körper der Zonen, Reihenfolge wie ZONE_SOLID */
export const doorSolids = (): THREE.BufferGeometry[] => [millFloor(), wheel(new Geo(42)).build(), trapBase(new Geo(43)).build(), jaw(), plank(), weight(), hammer(), chainLink(), chainBit(), coal(new Geo(50)).build()];

/** Harpune, Mühlstein, Falle, Rußkugel, Wasserschwall, Netzballen, Kohle, Klöppel; Flug nach +z */
export function doorShots(): Geo[] {
  const har = new Geo(51), steel: Paint = { ...iron, c: '#c3cbd8', lo: '#3a4150' }; har.add(tube([[0, 0, -1.3], [0, 0, 0.55]], [0.05, 0.06], 7), wood); har.add(lathe([[0.075, -0.1], [0.085, 0.16], [0.05, 0.4]], 7, 0, false).rotX(Math.PI / 2).move(0, 0, 0.42), dark); har.add(plate([[0, 0.72], [0.1, 0.3], [0.32, 0.02], [0.14, 0.12], [0.06, 0], [-0.06, 0], [-0.14, 0.12], [-0.32, 0.02], [-0.1, 0.3]], 0.07, 0.025).rotX(Math.PI / 2).move(0, 0, 0.72), steel); har.add(link(0.3, 0.24, 0.035, 5, 10).move(0, 0, -1.36), iron); har.add(tube([[0, 0.06, -0.62], [0.02, 0.07, -0.3], [-0.02, 0.06, 0.1]], [0.085, 0.09, 0.085], 6), rope);
  const trap = new Geo(53); trapBase(trap); for (const s of [-1, 1]) { const q: V3[] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI; q.push([Math.cos(a) * 0.86, 0.07 + Math.sin(a) * 0.8, s * 0.07]); } trap.add(tube(q, [0.055], 5), iron); }
  const soot = new Geo(54); soot.add(rock(0.44, 0.4, 0.44, 3, 1, 7), { c: '#4a4454', lo: '#17131f', vary: 0.3, edge: 0.6 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; soot.add(rock(0.2, 0.18, 0.2, i + 2, 1, 5).move(Math.sin(a) * 0.36, (i % 3) * 0.14 - 0.1, Math.cos(a) * 0.36), { c: '#3a3446', lo: '#120f1a', vary: 0.3, edge: 0.6 }); }
  const glob = new Geo(55), wk: Paint = { c: '#a4dcf2', lo: '#3a78ac', vivid: true, vary: 0.18, edge: 0.7, gloss: 1, glow: 0.25 }; glob.add(lathe([[0.004, -0.9], [0.14, -0.5], [0.34, 0], [0.36, 0.26], [0.2, 0.5], [0.004, 0.6]], 9, 0.06, false).rotX(Math.PI / 2), wk); for (let i = 0; i < 5; i++) { const a = i * 1.26; glob.add(ico(0.1 - i * 0.008, 1).move(Math.sin(a) * 0.4, Math.cos(a) * 0.36, -0.2 - i * 0.14), wk); }
  const net = new Geo(56), nk: Paint = { ...rope, c: '#c2ab7c' }; for (let i = 0; i < 5; i++) { const q: V3[] = []; for (let k = 0; k <= 10; k++) { const a = (k / 10) * TAU, r = 0.42 - Math.abs(i - 2) * 0.08; q.push([Math.sin(a) * r, Math.cos(a) * r, (i - 2) * 0.16 + 0.07 * Math.sin(a * 3 + i)]); } net.add(tube(q, [0.03], 4), nk); } for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; net.add(tube([[Math.sin(a) * 0.24, Math.cos(a) * 0.24, -0.34], [Math.sin(a + 0.4) * 0.43, Math.cos(a + 0.4) * 0.43, 0], [Math.sin(a) * 0.24, Math.cos(a) * 0.24, 0.34]], [0.028], 4), nk); net.add(ico(0.085, 0).move(Math.sin(a) * 0.46, Math.cos(a) * 0.46, 0.1 * (i % 2)), { c: '#d8793a', lo: '#6a3518', vivid: true }); }
  const clap = new Geo(58); clap.add(tube([[0, 0, -1.1], [0, 0, 0.5]], [0.09, 0.13], 8), iron); clap.add(lathe([[0.16, -0.36], [0.36, -0.12], [0.38, 0.1], [0.24, 0.34], [0.12, 0.42], [0.001, 0.44]], 10, 0, true).rotX(Math.PI / 2).move(0, 0, 0.6), { ...iron, c: '#a8a2a8' }); clap.add(lathe([[0.37, -0.03], [0.41, 0], [0.37, 0.04]], 10, 0, false).rotX(Math.PI / 2).move(0, 0, 0.6), brass); clap.add(link(0.34, 0.28, 0.045, 5, 10).move(0, 0, -1.2), dark);
  return [har, wheel(new Geo(52)), trap, soot, glob, net, coal(new Geo(57)), clap];
}
