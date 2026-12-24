/** Körper der Frostkrone: Eiszapfen, Schollen, Eisnadeln, Schneehügel und -haufen, der leere Schlitten, Linns Laterne, Bolzen, Nadel und Schneekugel. */
import type * as THREE from 'three';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { box, lathe, plate, rock, tube, type Part, type V3 } from '../geo/Part';
import { dropSlivers } from '../geo/simplify';
import { mound, snow, snowy } from '../props/frost';

/** Eis der Effekte ist satter als das der Landschaft, damit es sich vom hellen Schnee löst */
const ICE: Paint = { c: '#a9dcf6', lo: '#3f70b0', vivid: true, vary: 0.2, edge: 0.9, gloss: 0.8, glow: 0.12 }, CORE: Paint = { c: '#e4f7ff', glow: 1 }, DRIFT = () => snow({ lo: '#7484b8', edge: 0.3 });
const iron: Paint = { c: '#7c8698', lo: '#2b3346', surf: SURF.metal, edge: 0.9 }, wood: Paint = { c: '#8c7458', lo: '#3c2f28', surf: SURF.wood, vary: 0.15, edge: 0.5 };
/** Eisdorn in +y mit abgekanteter Spitze */
const fang = (r: number, h: number, sides: number, lean = 0, dir = 0): Part => lathe([[r * 0.8, -0.1], [r, h * 0.1], [r * 0.7, h * 0.6], [0.004, h]], sides, 0, false).map((x, y, z) => { const t = Math.max(0, y) * lean; return [x + Math.sin(dir) * t, y, z + Math.cos(dir) * t]; });

/** Schattenkörper: Umriss ab dem Boden, Spitze als ein Punkt, ohne Innenleben und Schneefuß */
const fangShade = (r: number, h: number, sides: number, lean = 0, dir = 0): Part => lathe([[r * 0.98, 0], [r * 0.7, h * 0.6]], sides).map((x, y, z) => { const Y = Math.abs(x) + Math.abs(z) < 1e-6 ? h : y, t = Y * lean; return [x + Math.sin(dir) * t, Y, z + Math.cos(dir) * t]; });
/** hängender Zapfen, Spitze unten bei y = 0, 2,4 m hoch: gerillter Schaft, abgebrochene Krone mit Schneerest */
function icicle() {
  const g = new Geo(21); g.add(lathe([[0.004, 0], [0.07, 0.42], [0.11, 0.8], [0.19, 1.34], [0.24, 1.7], [0.36, 2.12], [0.3, 2.3], [0.001, 2.22]], 8, 0.16, false).twist(0.35), ICE);
  for (const [a, h, r] of [[0.5, 1.15, 0.09], [2.7, 0.9, 0.075], [4.4, 1.3, 0.1]] as const) g.add(lathe([[0.003, 0], [r, h * 0.7], [r * 1.25, h]], 5, 0, false).move(Math.sin(a) * 0.27, 2.2 - h, Math.cos(a) * 0.27), ICE);
  g.add(tube([[0.07, 0.6, 0.09], [0.1, 1.3, 0.16], [0.14, 1.9, 0.24]], [0.008, 0.02, 0.012], 4), CORE); g.add(mound(0.36, 0.2, 0.33, 4, { sides: 9 }).move(0, 2.2, 0), DRIFT()); return g.build();
}
export function icicleShade() { const g = new Geo(21); g.add(lathe([[0.004, 0], [0.105, 0.8], [0.22, 1.7], [0.33, 2.12], [0.28, 2.32]], 8), ICE); for (const [a, h, r] of [[0.5, 1.15, 0.09], [2.7, 0.9, 0.075], [4.4, 1.3, 0.1]] as const) g.add(lathe([[0.003, 0], [r, h * 0.7], [r * 1.25, h]], 5, 0, false).move(Math.sin(a) * 0.27, 2.2 - h, Math.cos(a) * 0.27), ICE); return dropSlivers(g.build()); }
/** Eisscholle: kippt um die Kante bei z = 0 auf */
function floe() { const g = new Geo(22); g.add(plate([[-0.5, 0], [0.42, 0.03], [0.6, 0.46], [0.24, 0.95], [-0.16, 0.84], [-0.58, 0.55]], 0.2, 0.05).rotX(Math.PI / 2).move(0, 0.05, 0), ICE); g.add(mound(0.4, 0.08, 0.34, 6, { sides: 8 }).move(0.02, 0.12, 0.42), DRIFT()); return g.build(); }
const SPIRE = [[0.4, 1.1, 0.13, 0.42], [1.9, 0.8, 0.12, 0.6], [3.4, 1.2, 0.14, 0.36], [5, 0.72, 0.11, 0.7]] as const;
/** Büschel aus klaren Eisnadeln, eine Hauptspitze, vier schräge */
function spire() { const g = new Geo(23); g.add(fang(0.2, 1.7, 6, 0.06, 0.6), ICE); for (const [a, h, r, l] of SPIRE) g.add(fang(r, h, 5, l, a).move(Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17), ICE); g.add(tube([[0.1, 0.15, 0.13], [0.12, 1.25, 0.14]], [0.018, 0.006], 4), CORE); g.add(mound(0.42, 0.12, 0.4, 3, { sides: 10 }), DRIFT()); return g.build(); }
export function spireShade() { const g = new Geo(23); g.add(fangShade(0.2, 1.7, 6, 0.06, 0.6), ICE); for (const [a, h, r, l] of SPIRE) g.add(fangShade(r, h, 5, l, a).move(Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17), ICE); g.add(lathe([[0.42, 0], [0.26, 0.1]], 8), ICE); return g.build(); }
/** wandernder Hügel: aufgeworfener Rücken mit Rissen, Schollen und Klumpen auf dem Kamm; läuft nach +z */
function burrow() {
  const g = new Geo(24), gap: Paint = { c: '#56649c', lo: '#2c3560', vary: 0.1, edge: 0.2 }; g.add(mound(0.92, 0.72, 1.16, 7, { sides: 16 }), DRIFT()); g.add(mound(0.62, 0.36, 0.7, 2, { sides: 11 }).move(0.06, 0, -1.06), DRIFT());
  for (const [x, z, s, a] of [[-0.36, 0.32, 0.3, 0.7], [0.34, 0.1, 0.34, -0.8], [-0.1, -0.42, 0.28, 2.3], [0.12, 0.66, 0.26, 0.1]] as const) g.add(rock(s, s * 0.46, s * 0.85, x * 9 + 4, 1, 5).rotX(0.5).rotY(a).move(x, 0.62 - Math.hypot(x, z) * 0.34, z), DRIFT());
  g.add(tube([[-0.06, 0.6, 0.82], [0.1, 0.76, 0.38], [-0.08, 0.77, -0.02], [0.08, 0.66, -0.5]], [0.03, 0.062, 0.055, 0.02], 4), gap); g.add(tube([[0.1, 0.75, 0.32], [0.38, 0.6, 0.16], [0.66, 0.36, 0.2]], [0.05, 0.034, 0.01], 4), gap); g.add(tube([[-0.06, 0.76, 0.02], [-0.36, 0.6, -0.14], [-0.68, 0.32, -0.02]], [0.045, 0.03, 0.01], 4), gap); return g.build();
}
/** liegen gebliebener Haufen, Halbmesser 1, 0,8 hoch */
function heap() { const g = new Geo(25); g.add(mound(0.92, 0.72, 0.86, 9, { sides: 14, lee: 0.12 }), DRIFT()); g.add(mound(0.46, 0.36, 0.4, 3, { sides: 10 }).move(0.5, 0, 0.46), DRIFT()); g.add(mound(0.4, 0.3, 0.42, 5, { sides: 9 }).move(-0.58, 0, 0.36), DRIFT()); for (const [x, y, z, s] of [[-0.2, 0.66, 0.24, 0.2], [0.34, 0.46, 0.4, 0.17], [0.86, 0.06, -0.2, 0.15], [-0.72, 0.1, -0.44, 0.17]] as const) g.add(rock(s, s * 0.8, s, x * 7 + 3, 1, 5).move(x, y, z), DRIFT()); return g.build(); }
/** Schneebrocken */
function clod() { const g = new Geo(26), k = snow({ lo: '#b9c6e4', edge: 0.4 }); /* taumelt: kein dunkler Fuß */ g.add(rock(0.5, 0.42, 0.46, 3, 1, 6), k); g.add(rock(0.26, 0.24, 0.26, 8, 1, 5).move(0.34, 0.12, 0.1), k); return g.build(); }
/** Der leere Schlitten, Bug nach +z: dieselbe Gestalt und dieselben Farben wie die Requisite, nur gröber. Schnee liegt auf der leeren Bank. */
function sledge() {
  const g = new Geo(27), body: Paint = snowy({ c: '#a6bbe2', lo: '#5f76ac', surf: SURF.wood, vary: 0.12, edge: 0.8, vivid: true, noAo: true }, 0.5), gilt: Paint = { c: '#e0bd6c', lo: '#7a5c30', surf: SURF.metal, edge: 0.9, vivid: true, noAo: true };
  for (const s of [-1, 1]) {
    const x = s * 0.46; g.add(plate([[-1.02, 0.56], [-0.3, 0.41], [0.55, 0.43], [1.16, 0.88], [1.14, 1.3], [0.7, 0.86], [0.1, 0.74], [-0.45, 0.82], [-1.02, 1.24]], 0.07, 0.02).map((a, b, c) => [c + s * (0.44 - Math.max(0, a - 0.5) * 0.1), b, a]), body);
    g.add(tube([[x, 0.12, -1.28], [x, 0.045, -0.9], [x, 0.045, 0.86], [x, 0.14, 1.08], [x, 0.36, 1.26], [x, 0.62, 1.3], [x * 0.94, 0.8, 1.2], [x * 0.88, 0.84, 1.06]], [0.04, 0.06, 0.06, 0.06, 0.054, 0.046, 0.04, 0.034], 5), snowy({ ...iron, c: '#9aa6be', lo: '#4a5674' }, 0.6)); g.add(tube([[x, 0.1, 1.0], [s * 0.33, 0.62, 0.86]], [0.03, 0.034], 5), gilt); for (const z of [-0.7, 0.62]) g.add(tube([[x, 0.06, z - 0.1], [s * 0.4, 0.46, z + 0.04]], [0.032, 0.036], 5), gilt);
    g.add(tube([[s * 0.45, 1.26, -1.03], [s * 0.49, 0.84, -0.45], [s * 0.48, 0.76, 0.1], [s * 0.42, 0.88, 0.7], [s * 0.28, 1.32, 1.16], [s * 0.2, 1.5, 1.08]], [0.036, 0.034, 0.034, 0.036, 0.044, 0.02], 5), gilt);
    g.add(lathe([[0.06, 0], [0.08, 0.04], [0.065, 0.22], [0.1, 0.25], [0.001, 0.36]], 6, 0, false).move(s * 0.47, 0.98, 0.93), iron);
  }
  g.add(plate([[-0.34, 0.54], [0.34, 0.54], [0.46, 1.22], [0.2, 1.42], [0, 1.52], [-0.2, 1.42], [-0.46, 1.22]], 0.08, 0.02).move(0, 0, -1.03), body); g.add(plate([[-0.36, 0.84], [0.36, 0.84], [0.4, 1.26], [0, 1.36], [-0.4, 1.26]], 0.07, 0.02).move(0, 0, 1.14), body); g.add(box(0.74, 0.08, 1.9, 0.02).move(0, 0.44, 0), wood);
  g.add(box(0.78, 0.3, 0.42, 0.05).move(0, 0.48, -0.66), { c: '#8c97ac', lo: '#4a546a', surf: SURF.cloth }); g.add(mound(0.36, 0.14, 0.24, 4, { sides: 9 }).move(0.04, 0.76, -0.64), DRIFT()); g.add(plate([[-0.3, 0], [0.24, 0.02], [0.28, 0.6], [-0.22, 0.56]], 0.04, 0.012).rotX(-1.2).move(0.1, 0.8, -0.3), { c: '#c9b88c', lo: '#7d7052', surf: SURF.cloth }); return g.build();
}
/** Linns Laterne: Kinderlaterne auf dem Boden, vier Pfosten, Kegeldach, Henkel; die Flamme zeichnet die Zone. 0,75 m hoch */
function lantern() {
  const g = new Geo(28), brass: Paint = { c: '#c89a4a', lo: '#5a3a18', surf: SURF.metal, edge: 0.9, vivid: true }, dark: Paint = { c: '#5a5468', lo: '#241f30', surf: SURF.metal, edge: 0.8 }; g.add(lathe([[0.25, 0], [0.26, 0.05], [0.19, 0.08], [0.18, 0.12]], 8), brass); g.add(lathe([[0.26, 0.46], [0.2, 0.54], [0.09, 0.64], [0.05, 0.66], [0.06, 0.7], [0.001, 0.73]], 8), snowy(dark, 0.4)); g.add(lathe([[0.2, 0.44], [0.27, 0.45], [0.27, 0.48]], 8), brass);
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785, p = (r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]; g.add(tube([p(0.18, 0.1), p(0.2, 0.28), p(0.18, 0.46)], [0.02, 0.016, 0.02], 5), brass); } g.add(tube([[-0.16, 0.56, 0], [-0.2, 0.78, 0], [0, 0.92, 0], [0.2, 0.78, 0], [0.16, 0.56, 0]], [0.016], 5), dark);
  g.add(lathe([[0.05, 0.12], [0.055, 0.2], [0.02, 0.22]], 7), { c: '#e4d8ba', lo: '#a08a60' }); g.add(lathe([[0.03, 0.2], [0.07, 0.27], [0.045, 0.35], [0.003, 0.43]], 7, 0, false), { c: '#ffb648', glow: 1 }); return g.build();
}
/** angehängt an die Körper der Zonen, Reihenfolge wie ZONE_SOLID */
export const frostSolids = (): THREE.BufferGeometry[] => [icicle(), floe(), spire(), burrow(), heap(), clod(), sledge(), lantern()];

/** Armbrustbolzen aus Eis mit Stahlzwinge, lange Nadel mit Fadenrest, Schneekugel (Halbmesser 1) mit Klumpen, Ästen und Stein */
export function frostShots(): Geo[] {
  const bolt = new Geo(31), needle = new Geo(32), ball = new Geo(33), K: Paint = { ...ICE, c: '#8fd0f2', lo: '#2f5f9c' }; bolt.add(lathe([[0.004, -0.72], [0.05, -0.6], [0.06, 0.2], [0.13, 0.3], [0.1, 0.42], [0.003, 0.85]], 6, 0, false).rotX(Math.PI / 2), K); bolt.add(lathe([[0.075, 0.02], [0.085, 0.06], [0.075, 0.14]], 7).rotX(Math.PI / 2), iron); for (let i = 0; i < 3; i++) bolt.add(plate([[0, -0.7], [0.17, -0.82], [0.15, -0.52], [0, -0.36]], 0.016, 0.004).rotX(Math.PI / 2).rotZ(i * 2.094), K); bolt.add(tube([[0, 0.06, -0.4], [0, 0.07, 0.24]], [0.014, 0.02], 4), CORE);
  needle.add(lathe([[0.003, -0.55], [0.03, -0.5], [0.055, -0.36], [0.036, 0], [0.002, 0.8]], 6, 0, false).rotX(Math.PI / 2), K); const eye: V3[] = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * 6.283; eye.push([Math.sin(a) * 0.06, 0, -0.62 + Math.cos(a) * 0.1]); } needle.add(tube(eye, [0.02], 4), K); needle.add(tube([[0.02, 0, -0.68], [0.1, 0.05, -0.86], [-0.05, 0.02, -1.05], [0.04, -0.03, -1.25]], [0.014, 0.012, 0.01, 0.004], 4), CORE);
  ball.add(rock(0.97, 0.95, 0.97, 4, 2, 9), DRIFT()); for (let i = 0; i < 9; i++) { const a = i * 2.4, y = ((i + 0.5) / 9) * 1.7 - 0.85, r = Math.sqrt(Math.max(0, 1 - y * y)), s = 0.24 + 0.1 * (i % 3); ball.add(rock(s, s * 0.7, s, i + 2, 1, 5).move(Math.sin(a) * r * 0.86, y * 0.86, Math.cos(a) * r * 0.86), DRIFT()); } ball.add(tube([[0.5, 0.6, 0.3], [0.85, 0.8, 0.5], [1.05, 0.72, 0.72]], [0.05, 0.04, 0.012], 5), wood); ball.add(tube([[-0.3, -0.7, 0.5], [-0.5, -0.96, 0.7], [-0.72, -1.0, 0.72]], [0.05, 0.036, 0.01], 5), wood); ball.add(rock(0.2, 0.17, 0.2, 6, 1, 5).move(-0.7, 0.5, -0.42), { c: '#8a8490', lo: '#2a2732', surf: SURF.stone, edge: 0.7 }); return [bolt, needle, ball];
}
