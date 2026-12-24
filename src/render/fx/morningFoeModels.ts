/** Körper im Land im Morgen: Leintücher, Vorhangbahnen, schwarze Kerzen und Wachs, Klangringe, Stroh, Stoff- und Teppichrollen, gespannte Fäden, Schlüssel; dazu Krähe, Weberschiffchen, Hausschlüssel und Wurfgut. */
import type * as THREE from 'three';
import { Geo, SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../geo/Part';

const TAU = Math.PI * 2, H = Math.PI / 2, sin = Math.sin, cos = Math.cos;
const linen: Paint = { c: '#efe6d2', lo: '#8c93ad', surf: SURF.cloth, vary: 0.05, edge: 0.6, smooth: true }, shaded: Paint = { ...linen, c: '#a7a0b6', lo: '#3a3a60' }, hem: Paint = { c: '#8f86a8', lo: '#4a4468', surf: SURF.cloth, vary: 0.04 };
const plum: Paint = { c: '#43284a', lo: '#0f0714', surf: SURF.cloth, vary: 0.06, edge: 0.9, smooth: true }, fringe: Paint = { c: '#d9a441', lo: '#6a4414', vivid: true, surf: SURF.cloth };
/* `glow` hält Wachs roh dunkel, sonst hellte es der Druck zu Grau auf; der Glanz liegt als eigener Zug darauf */ const wax: Paint = { c: '#1d1222', glow: 0.55 }, sheen: Paint = { c: '#a884b8', glow: 0.6 }, brass: Paint = { c: '#d6a746', lo: '#5e4018', surf: SURF.metal, edge: 1, vivid: true, vary: 0.08 };
const wood: Paint = { c: '#a9825a', lo: '#4a3322', surf: SURF.wood, vary: 0.2, edge: 0.8 }, steel: Paint = { c: '#cfd6e2', lo: '#4a5060', surf: SURF.metal, edge: 1, gloss: 0.7 }, straw: Paint = { c: '#f0cd74', lo: '#a87c34', vivid: true, vary: 0.2, edge: 0.5, noAo: true }, tie: Paint = { c: '#8a6a44', lo: '#3e2c1c', surf: SURF.cloth };
const rug: Paint = { c: '#43284a', lo: '#0f0714', surf: SURF.cloth, vary: 0.06, edge: 0.8, smooth: true };
const build = (seed: number, f: (g: Geo) => void, ao = true) => { const g = new Geo(seed); f(g); return g.build(ao); }, geo = (seed: number, f: (g: Geo) => void) => { const g = new Geo(seed); f(g); return g; };
/** Tuch als Gitter: u, v in 0..1 */
const sheet = (nu: number, nv: number, f: (u: number, v: number) => V3): Part => { const p = new Part(); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) p.vert(...f(i / nu, j / nv)); const w = nu + 1; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) p.quad(j * w + i, (j + 1) * w + i, (j + 1) * w + i + 1, j * w + i + 1); return p; };
/** Rundes Tuch in Ringen: `f` gibt Höhe und Dehnung für Winkel und Abstand 0..1 */
const disc = (n: number, rows: number, f: (a: number, r: number) => [y: number, k: number]): Part => { const p = new Part(); p.vert(0, f(0, 0)[0], 0); for (let j = 1; j <= rows; j++) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, r = j / rows, [y, k] = f(a, r); p.vert(sin(a) * r * k, y, cos(a) * r * k); } for (let i = 0; i < n; i++) p.tri(0, 1 + i, 1 + ((i + 1) % n)); for (let j = 1; j < rows; j++) for (let i = 0; i < n; i++) { const a = 1 + (j - 1) * n + i, b = 1 + (j - 1) * n + ((i + 1) % n); p.quad(a, a + n, b + n, b); } return p; };
/** Streifen entlang einer Linie von Punkten, flach gedrückt */
const ribbon = (q: V3[], w: number): Part => tube(q, [w], 3);

/** Segelndes Tuch, 2 × 2 m: Mitte gebläht, Zipfel hängen und flattern */
function sail(g: Geo, k: Paint = linen) {
  const at = (u: number, v: number): V3 => { const x = u * 2 - 1, z = v * 2 - 1, d = Math.hypot(x, z), c = Math.abs(x * z); return [x * (1 - 0.12 * c), 0.42 - 0.34 * d * d - 0.34 * c + 0.07 * sin(x * 5 + z * 2) + 0.05 * sin(z * 6), z * (1 - 0.12 * c)]; };
  g.add(sheet(8, 8, at), k); const rim: V3[] = []; for (let i = 0; i <= 24; i++) { const s = Math.floor(i / 6) % 4, t = (i % 6) / 6; rim.push(s === 0 ? at(t, 0) : s === 1 ? at(1, t) : s === 2 ? at(1 - t, 1) : at(0, 1 - t)); } g.add(ribbon(rim, 0.022), hem); return g;
}
/** Vorhangbahn: steht auf z = 0, Falten längs, unten Goldfransen; schlägt nach +z über */
function curtain() {
  return build(105, (g) => { const at = (u: number, v: number): V3 => { const x = u * 2 - 1; return [x * 0.72 * (1 - 0.32 * v), v * 2.1, 0.16 * sin(u * 15.7) * (1 - 0.35 * v) + 0.5 * v * v]; }; g.add(sheet(10, 4, at), plum); const p = new Part(); for (let i = 0; i < 10; i++) { const [x, y, z] = at((i + 0.5) / 10, 1); p.add(lathe([[0.045, 0], [0.03, -0.16], [0.004, -0.24]].reverse() as [number, number][], 4, 0, false).move(x, y + 0.24, z + 0.04)); } g.add(p, fringe); const q: V3[] = []; for (let i = 0; i <= 10; i++) q.push(at(i / 10, 1)); g.add(tube(q, [0.04], 4), fringe); });
}
/** Stoffzunge, liegt flach mit einer Welle, Spitze nach +z, 1,5 m lang, Goldfransen an der Spitze */
function drape() {
  return build(103, (g) => { const at = (u: number, v: number): V3 => { const x = u * 2 - 1, w = 0.46 * (1 - v ** 1.8 * 0.86); return [x * w, 0.07 + 0.3 * sin(v * Math.PI) * (1 - x * x * 0.5) + 0.06 * sin(u * 12) * (1 - v), v * 1.45]; }; g.add(sheet(6, 6, at), plum); const p = new Part(); for (let i = 0; i < 3; i++) p.add(tube([[(i - 1) * 0.045, 0.07, 1.42], [(i - 1) * 0.12, 0.04, 1.7]], [0.028, 0.006], 3)); g.add(p, fringe); });
}
/** Stehende Leinenbahn, 1,2 m breit, schlägt nach +z über; heller Saum */
function billow() { return build(104, (g) => { const at = (u: number, v: number): V3 => { const x = u * 2 - 1; return [x * 0.62 * (1 - 0.14 * v), v * (1.1 - 0.22 * v), 0.72 * v * v + 0.07 * sin(u * 9 + v * 4)]; }; g.add(sheet(6, 5, at), linen); const q: V3[] = []; for (let i = 0; i <= 6; i++) q.push(at(i / 6, 1)); g.add(ribbon(q, 0.03), hem); }); }
/** Schwarze Kerze mit Messingteller und Wachsnasen, 0,75 m hoch; die Flamme zeichnet die Zone */
function candle() { return build(106, (g) => { g.add(lathe([[0.05, -0.05], [0.2, 0], [0.22, 0.05], [0.12, 0.05]], 8), brass); g.add(lathe([[0.115, 0.03], [0.1, 0.3], [0.105, 0.6], [0.08, 0.66]], 7), wax); for (const [a, l] of [[0.4, 0.34], [2.3, 0.2], [4.2, 0.46]] as const) g.add(tube([[sin(a) * 0.1, 0.64, cos(a) * 0.1], [sin(a) * 0.125, 0.64 - l * 0.6, cos(a) * 0.125], [sin(a) * 0.115, 0.64 - l, cos(a) * 0.115]], [0.03, 0.028, 0.036], 4), wax); g.add(tube([[-0.05, 0.62, 0.09], [-0.055, 0.3, 0.095]], [0.012, 0.018], 3), sheen); g.add(tube([[0, 0.64, 0], [0.015, 0.76, 0]], [0.012], 3), tie); }, false); }
/** Aufbrechender Wachsklumpen: gedrehte Nasen, oben verdickt, die nach +z übersteigen */
function waxclump() { return build(107, (g) => { for (const [a, h, r, l] of [[0.2, 0.95, 0.17, 0.42], [1.9, 0.62, 0.14, 0.5], [3.5, 0.72, 0.13, 0.3], [5, 0.5, 0.12, 0.55]] as const) { const s = sin(a), c = cos(a); g.add(tube([[s * 0.16, -0.12, c * 0.16], [s * 0.2, h * 0.45, c * 0.2 + l * 0.15], [s * 0.22, h * 0.85, c * 0.2 + l * 0.6], [s * 0.2, h * 0.86, c * 0.2 + l]], [r * 1.25, r * 0.72, r * 0.62, r * 0.85], 6), wax); g.add(tube([[s * 0.2 - r * 0.6, h * 0.2, c * 0.2 + 0.06], [s * 0.2 - r * 0.5, h * 0.7, c * 0.2 + l * 0.3]], [0.02, 0.045], 3), sheen); } g.add(lathe([[0.46, -0.05], [0.4, 0.09], [0.2, 0.16]], 9), wax); }, false); }
/** Fallender Tropfen, Spitze oben, Mitte im Ursprung, etwa 1,3 m */
function waxdrop() { return build(108, (g) => { g.add(lathe([[0.004, -0.5], [0.27, -0.42], [0.42, -0.14], [0.37, 0.14], [0.19, 0.42], [0.07, 0.68], [0.004, 0.95]], 10, 0, false), wax); g.add(tube([[-0.27, -0.24, 0.27], [-0.29, 0, 0.27], [-0.2, 0.26, 0.2]], [0.02, 0.07, 0.02], 4), sheen); }, false); }
/** Wachskrone, Halbmesser 1: Ring aus nach außen kippenden Zacken mit Perlen */
function waxcrown() { return build(109, (g) => { const n = 11; g.add(lathe([[0.62, -0.05], [0.72, 0.14], [0.86, 0.36], [0.8, 0.36], [0.6, 0.12]], 16, 0, false), wax); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, s = sin(a), c = cos(a), h = 0.55 + 0.16 * ((i * 3) % 4) * 0.5; g.add(tube([[s * 0.8, 0.28, c * 0.8], [s * 0.93, h, c * 0.93], [s * 1.0, h + 0.14, c * 1.0]], [0.11, 0.05, 0.035], 5), wax); g.add(ico(0.075, 0).move(s * 1.02, h + 0.24, c * 1.02), wax); if (i % 2) g.add(tube([[s * 0.74, 0.2, c * 0.74], [s * 0.88, 0.42, c * 0.88]], [0.012, 0.022], 3), sheen); } }, false); }
/** Klangring, Halbmesser 1, liegt flach */
const hoop = () => build(110, (g) => { const q: V3[] = []; for (let i = 0; i <= 28; i++) { const a = (i / 28) * TAU; q.push([sin(a), 0, cos(a)]); } g.add(tube(q, [0.03], 4), { ...brass, c: '#ffd77a', glow: 0.6 }); }, false);
/** Stück eines zersprungenen Klangrings, Bogen nach +z */
const chime = () => build(111, (g) => { const q: V3[] = []; for (let i = 0; i <= 6; i++) { const a = -0.42 + (i / 6) * 0.84; q.push([sin(a), 0, cos(a) - 1]); } g.add(tube(q, [0.012, 0.05, 0.05, 0.05, 0.05, 0.05, 0.012], 4), { ...brass, c: '#ffd77a', glow: 0.6 }); }, false);
/** Strohgarbe, liegt längs z, 1,5 m */
function sheaf(g: Geo) { g.add(lathe([[0.3, -0.72], [0.2, -0.05], [0.2, 0.05], [0.28, 0.6], [0.001, 0.72]], 9, 0.16).rotX(H), straw); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.3, f = 1.25 + 0.5 * ((i * 7) % 5) * 0.2; g.add(tube([[sin(a) * r * f, cos(a) * r * f, -0.84 + 0.06 * (i % 4)], [sin(a) * 0.2, cos(a) * 0.2, 0], [sin(a + 0.2) * r * f, cos(a + 0.2) * r * f, 0.82 + 0.06 * (i % 5)]], [0.05, 0.075, 0.03], 3), straw); } g.add(lathe([[0.26, -0.08], [0.3, 0], [0.26, 0.08]], 9, 0, false).rotX(H), tie); return g; }
/** Aufgeplatzte Garbe: Halme sternförmig, Halbmesser 1 */
const litter = () => build(113, (g) => { for (let i = 0; i < 20; i++) { const a = i * 2.4, l = 0.7 + 0.3 * ((i * 5) % 4) * 0.33, h = 0.1 + 0.32 * ((i * 3) % 5) * 0.25; g.add(tube([[sin(a) * 0.08, 0.05, cos(a) * 0.08], [sin(a + 0.1) * l * 0.5, h, cos(a + 0.1) * l * 0.5], [sin(a + 0.16) * l, 0.03 + h * 0.5, cos(a + 0.16) * l]], [0.034, 0.03, 0.01], 3), straw); } });
/** Rolle quer zur Bahn (längs x), Mitte im Ursprung, Halbmesser 0,34 */
const roll = () => build(114, (g) => { g.add(lathe([[0.001, -0.82], [0.32, -0.82], [0.35, -0.7], [0.35, 0.7], [0.32, 0.82], [0.001, 0.82]], 11, 0, false).rotZ(H), linen); for (const x of [-0.66, 0.66]) g.add(lathe([[0.352, -0.035], [0.362, 0], [0.352, 0.035]], 11, 0, false).rotZ(H).move(x, 0, 0), hem); g.add(tube([[-1.0, 0, 0], [1.0, 0, 0]], [0.07], 6), wood); });
/** Teppichrolle, 5,3 m breit, Halbmesser 0,55, Messingstange */
const carpet = () => build(115, (g) => { g.add(lathe([[0.001, -2.6], [0.5, -2.6], [0.55, -2.5], [0.55, 2.5], [0.5, 2.6], [0.001, 2.6]], 11, 0, false).rotZ(H), rug); for (const x of [-2.3, -2.05, 2.05, 2.3]) g.add(lathe([[0.552, -0.05], [0.565, 0], [0.552, 0.05]], 11, 0, false).rotZ(H).move(x, 0, 0), brass); g.add(tube([[-2.8, 0, 0], [2.8, 0, 0]], [0.09], 6), brass); for (const s of [-1, 1]) { g.add(ico(0.16, 0).move(s * 2.85, 0, 0), brass); for (const r of [0.2, 0.36]) { const q: V3[] = []; for (let i = 0; i <= 10; i++) { const a = (i / 10) * TAU; q.push([s * 2.61, sin(a) * r, cos(a) * r]); } g.add(tube(q, [0.022], 3), { ...rug, c: '#7a5a86' }); } } });
/** Buckel im Teppich, 5,3 m breit, 2,4 m lang: der Schlag läuft als Welle durch, mit Bordüre */
const hump = () => build(116, (g) => { const at = (x: number, v: number, o = 0): V3 => [x, 0.02 + o + 1.0 * sin(v * Math.PI) ** 1.6, (v - 0.5) * 2.4 + 0.5 * sin(v * Math.PI)]; g.add(sheet(6, 8, (u, v) => at((u - 0.5) * 5.2, v)), rug); for (const s of [-1, 1]) g.add(sheet(1, 8, (u, v) => at(s * 2.28 + (u - 0.5) * 0.3, v, 0.02)), fringe); });
/** Gespannter Faden, 3 m längs z, zwei Stränge */
const thread = (slack: boolean) => build(slack ? 118 : 117, (g) => { for (const s of [0, Math.PI]) { const q: V3[] = []; const n = slack ? 10 : 9; for (let i = 0; i <= n; i++) { const t = i / n, a = s + t * 10; q.push([sin(a) * 0.026 + (slack ? 0.3 * sin(t * TAU) : 0), cos(a) * 0.026 - (slack ? 0.42 * Math.min(1, sin(t * Math.PI) * 1.9) : 0), t * 3]); } g.add(tube(q, [0.036], 3), slack ? { c: '#c08d3e', lo: '#6a4418', vivid: true, surf: SURF.cloth } : { ...linen, c: '#f4ecd8', lo: '#8c7f9a', smooth: false }); } if (slack) for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6, x = 0.3 * sin(t * TAU), y = -0.42 * Math.min(1, sin(t * Math.PI) * 1.9), d = i % 2 ? 1 : -1; g.add(tube([[x, y, t * 3], [x + d * 0.12, y + 0.1, t * 3 + 0.05], [x + d * 0.26, y + 0.04, t * 3 + 0.12]], [0.018, 0.013, 0.003], 3), { c: '#d9a441', lo: '#8a5c20', vivid: true }); } }, false);
/** Haltepflock der Fäden: Garnspule aus Holz auf einem Dorn */
const spool = () => build(119, (g) => { g.add(lathe([[0.06, -0.25], [0.07, 0.1], [0.16, 0.12], [0.16, 0.18], [0.09, 0.2]], 8), wood); g.add(lathe([[0.1, 0.18], [0.14, 0.24], [0.15, 0.38], [0.14, 0.5], [0.1, 0.55]], 8, 0.06, false), linen); g.add(lathe([[0.09, 0.54], [0.16, 0.56], [0.16, 0.62], [0.05, 0.64], [0.04, 0.72], [0.001, 0.74]], 8), wood); });
/** Alter Hausschlüssel längs z, Bart vorn, 1 m lang */
/** `lite` = gröber, für den Bund */ const key = (s = 1, lite = false): Part => { const n = lite ? 7 : 12, q: V3[] = []; for (let i = 0; i <= n; i++) { const a = (i / n) * TAU; q.push([sin(a) * 0.17, 0, -0.42 + cos(a) * 0.15]); } const p = tube(q, [0.045], lite ? 3 : 5); p.add(tube([[0, 0, -0.28], [0, 0, 0.5]], [0.048, 0.042], lite ? 4 : 6)); if (!lite) p.add(lathe([[0.05, -0.04], [0.075, 0], [0.05, 0.04]], 6, 0, false).rotX(H).move(0, 0, -0.2)); for (const z of lite ? [0.16, 0.34] : []) p.add(box(0.24, 0.06, 0.11, 0).move(0.12, -0.03, z + 0.05)); if (!lite) p.add(plate([[0, 0.16], [0.24, 0.16], [0.24, 0.26], [0.15, 0.26], [0.15, 0.32], [0.24, 0.32], [0.24, 0.44], [0, 0.44]], 0.05, 0.01).rotX(H)); return p.scale(s); };
/** Aufgeschlagener Schlüsselbund: Ring und sechs Schlüssel im Kreis, flach, Halbmesser 1 */
const keys = () => build(120, (g) => { const q: V3[] = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU; q.push([sin(a) * 0.32, 0.08, cos(a) * 0.32]); } g.add(tube(q, [0.045], 5), steel); for (let i = 0; i < 6; i++) g.add(key(0.95, true).rotZ(0.4 * (i % 3) - 0.4).rotX(-0.12 - 0.1 * (i % 2)).move(0, 0.1, 0.72).rotY((i / 6) * TAU + 0.2 * (i % 2)), i % 3 === 1 ? steel : brass); }, false);

/** angehängt an die Körper der Zonen, Reihenfolge wie in ZONE_SOLID */
export const morningFoeSolids = (): THREE.BufferGeometry[] => [
  /* sail */ build(100, sail),
  /* spread: rundes Tuch am Boden, Halbmesser 1, Falten laufen zum Rand */ build(101, (g) => { const f = (a: number, r: number): [number, number] => [0.05 + 0.14 * (1 - r) * (0.6 + 0.4 * sin(a * 3 + 1)) + 0.075 * r * Math.abs(sin(a * 6.5 + 0.8 * sin(a * 2))) - 0.03 * r * r, 1 + 0.07 * sin(a * 5 + 1) * r]; g.add(disc(30, 5, f), shaded); const q: V3[] = []; for (let i = 0; i <= 30; i++) { const a = (i / 30) * TAU, [y, k] = f(a, 1); q.push([sin(a) * k, y + 0.01, cos(a) * k]); } g.add(ribbon(q, 0.02), { ...hem, c: '#6f6890' }); }),
  /* pall: Tuch vor einem Laden, 4 m quer, 2,4 m nach +z */ build(102, (g) => { const at = (u: number, v: number): V3 => { const x = (u * 2 - 1) * 1.96; return [x + 0.06 * sin(v * 9), 0.05 + 0.12 * Math.abs(sin(u * 14 + 0.7 * sin(v * 5))) + 0.16 * (1 - v) ** 3, v * 2.36 + 0.07 * sin(u * 13)]; }; g.add(sheet(18, 5, at), shaded); const q: V3[] = []; for (let i = 0; i <= 18; i++) q.push(at(i / 18, 1)); g.add(ribbon(q, 0.03), { ...hem, c: '#6f6890' }); }),
  drape(), billow(), curtain(), candle(), waxclump(), waxdrop(), waxcrown(), hoop(), chime(), sheaf(new Geo(112)).build(), litter(), roll(), carpet(), hump(), thread(false), thread(true), spool(), keys(),
];

/** Krähe aus Stroh und Federn, Flug nach +z; `lift` = Stellung der Schwingen */
function crow(lift: number) {
  return geo(130, (g) => {
    const k: Paint = { c: '#3a3448', lo: '#100d18', vary: 0.2, edge: 1 }, tip: Paint = { ...straw, vary: 0.3 }; g.add(tube([[0, 0, -0.34], [0, 0.03, -0.1], [0, 0.03, 0.16], [0, 0, 0.32]], [0.06, 0.15, 0.13, 0.06], 7), k); g.add(ico(0.12, 1).move(0, 0.06, 0.34), k); g.add(lathe([[0.05, 0], [0.002, 0.26]], 4, 0, false).rotX(H).move(0, 0.04, 0.42), straw); for (const s of [-1, 1]) g.add(ico(0.03, 0).move(s * 0.08, 0.1, 0.42), { c: '#f4ecd8', glow: 1 });
    for (const s of [-1, 1]) { const w: [number, number][] = [[0.04, 0.16], [0.36, 0.22], [0.78, 0], [0.68, -0.14], [0.58, -0.32], [0.42, -0.24], [0.3, -0.4], [0.06, -0.22]], q = w.map(([x, y]) => [x * s, y] as [number, number]); g.add(plate(s > 0 ? q.reverse() : q, 0.03, 0.006).rotX(H).rotZ(s * lift), k); for (let i = 0; i < 4; i++) g.add(tube([[s * (0.24 + i * 0.13), 0.02, -0.2 + i * 0.03], [s * (0.3 + i * 0.15), 0.02, -0.52 + i * 0.09]], [0.022, 0.006], 3).rotZ(s * lift), tip); }
    for (let i = 0; i < 5; i++) g.add(tube([[(i - 2) * 0.03, 0, -0.3], [(i - 2) * 0.1, 0.02 * (i % 2), -0.66 + 0.04 * Math.abs(i - 2)]], [0.026, 0.008], 3), i % 2 ? tip : k); g.add(lathe([[0.13, -0.03], [0.15, 0], [0.13, 0.03]], 7, 0, false).rotX(H).move(0, 0.03, -0.02), tie);
  });
}
/** Drei Flügelstellungen der Krähe, Weberschiffchen, Hausschlüssel, Schlüsselbund, abgerissenes Tuch; Flug nach +z */
export function morningFoeShots(): Geo[] {
  return [crow(-0.5), crow(0.1), crow(0.7),
    geo(131, (g) => { // armlang: Holzleib mit offenem Bauch, darin die Spule, Metallspitzen
      for (const s of [-1, 1]) g.add(tube([[0, 0, -0.62], [s * 0.15, 0.01, -0.3], [s * 0.19, 0.01, 0], [s * 0.15, 0.01, 0.3], [0, 0, 0.62]], [0.05, 0.075, 0.08, 0.075, 0.05], 6), wood); g.add(box(0.3, 0.05, 0.8, 0.02).move(0, -0.1, 0), { ...wood, c: '#8a6442' }); g.add(lathe([[0.03, -0.26], [0.1, -0.18], [0.11, 0], [0.1, 0.18], [0.03, 0.26]], 8, 0.08, false).rotX(H), linen); for (const s of [-1, 1]) g.add(lathe([[0.085, 0], [0.07, 0.1], [0.003, 0.4]], 6, 0, false).rotX(s * H).move(0, 0, s * 0.56), steel); g.add(tube([[0.05, 0.08, 0.1], [0.22, 0.1, -0.12], [0.1, 0.05, -0.5]], [0.014], 3), linen); }),
    geo(132, (g) => { g.add(key(1), brass); g.add(tube([[0, 0.05, -0.16], [0, 0.05, 0.4]], [0.01], 3), { c: '#fff0c0', glow: 1 }); }),
    geo(133, (g) => { const q: V3[] = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU; q.push([sin(a) * 0.4, cos(a) * 0.4, 0.2]); } g.add(tube(q, [0.05], 6), steel); for (let i = 0; i < 7; i++) { const a = 2.1 + i * 0.35; g.add(key(0.8, true).rotX(H + 0.2 * (i % 3) - 0.2).move(0, 0.44, 0).rotZ(a).move(sin(a) * -0.4 * 0, 0, 0.2 + 0.06 * (i % 2)), i % 3 === 1 ? steel : brass); } }),
    sail(new Geo(134))];
}
