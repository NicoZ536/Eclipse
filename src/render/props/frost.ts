import { SURF, type Paint } from '../geo/Geo';
import { box, ico, lathe, Part, plate, tube, type V3 } from '../geo/Part';
import { noise3 } from '../core/noise';
import { def, type Kit } from './kit';
import { gem, shard, stroke } from './magicKit';
import { beam, loft, mix, timber } from './stonework';

/** Requisiten der Frostkrone. Schnee und Eis bringen ihre Farben mit, damit sie in jedem Gebiet dieselben bleiben. Eis und Schnee stehen still. */
export const SNOW = '#e8eef5', SNOW_LO = '#8f9fc2';
const TAU = Math.PI * 2;
/** Dieselben Dinge stehen auch in den Kellern der Unterstadt: Dort liegt Staub statt Schnee, und nichts ist vereist. Setzt propGeometry vor jedem Bau. */
export const season: { dry: boolean; /** Wasser statt Eis in dieser Farbe; dann fehlen auch Eissplitter (Spielarten ab THAWED) */ dye: string | null } = { dry: false, dye: null };
/** Wasser, Indigo, Purpur, Ocker: gedämpft wie alle Stoffe in Valtheris */
export const DYES = ['#7f98a0', '#3f5488', '#6b4a86', '#a8823e'];
export const snow = (o: Partial<Paint> = {}): Paint => ({ c: season.dry ? '#a48c70' : SNOW, lo: season.dry ? '#5e4a3c' : SNOW_LO, vary: 0.04, edge: 0.14, surf: SURF.leaf, smooth: true, noAo: true, gloss: 0, ...o });
/** geschliffenes Eis in drei Tönen: fahles Licht im Inneren hält die Flächen frei von dichter Schraffur, ein Schimmer wandert über die Kanten */
export const ICE = gem('#dcecf6', '#96bdd8', '#4c7199', 0.66);
/** gewachsenes, rundes Eis */
export const ice = (o: Partial<Paint> = {}): Paint => season.dye ? { c: season.dye, lo: '#2c2840', surf: SURF.leaf, smooth: true, noAo: true, edge: 0.3 } : ({ ...ICE[1], c: '#a9cbe0', lo: '#6b93b6', smooth: true, noAo: true, edge: 0.6, ...o });
/** verschneiter Anstrich: alles, was nach oben zeigt, trägt Schnee */
export const snowy = (p: Paint, amt = 0.92): Paint => (season.dry ? p : { ...p, top: SNOW, topAmt: amt });
const pol = (a: number, r: number, y: number): V3 => [Math.sin(a) * r, y, Math.cos(a) * r];

/** Schneehaufen mit weichem Umriss; `lee` schiebt den Kamm zur windabgewandten Seite (+x), `bow` krümmt ihn zur Sichel */
export function mound(rx: number, h: number, rz: number, seed: number, o: { sides?: number; lee?: number; bow?: number } = {}): Part { return lathe([[1, -0.12], [0.93, 0.1], [0.74, 0.42], [0.47, 0.8], [0.2, 0.97], [0.001, 1]], o.sides ?? 14, 0, false).map(heap(rx, h, rz, seed, o)); }
function heap(rx: number, h: number, rz: number, seed: number, o: { lee?: number; bow?: number }): (x: number, y: number, z: number) => V3 {
  return (x, y, z) => { const a = Math.atan2(x, z), q = 0.82 + noise3(Math.sin(a) * 1.3 + 4, seed * 1.7, Math.cos(a) * 1.3 + 4, 5) * 0.36, X = x * rx * q, Z = z * rz * q; return [X + Math.max(0, y) * (o.lee ?? 0) * rx + (o.bow ?? 0) * Z * Z, y * h * (0.9 + noise3(X * 2, seed, Z * 2, 6) * 0.2), Z]; };
}
/** Seitenflächen von Stoff, Holz und Stein aufhellen, damit die Zeichnung im Schatten lesbar bleibt; Schnee und Eis sind es schon */
export function lift(k: Kit, side: number) { const { tone, nor, mat } = k.g; for (let i = 0; i < tone.length; i++) if (mat[i * 4]! < 0.25 && mat[i * 4 + 2] !== SURF.leaf) tone[i]! *= 1 + (side - 1) * Math.min(1, Math.max(0, (0.8 - Math.abs(nor[i * 3 + 1]!)) * 2.5)); }
/** Hauch Eigenlicht auf allem, was nicht schon leuchtet: hält Drinnen die Schraffur dünn, damit man Form und Farbe erkennt */
export function soften(k: Kit, g: number) { const { mat } = k.g; for (let i = 0; i < mat.length; i += 4) if (mat[i]! < g) mat[i] = g; }
/** Windrippeln auf einer Wehe: feine Bögen quer zum Wind, gleiche Maße wie bei `mound` */
function ripples(k: Kit, rx: number, h: number, rz: number, seed: number, o: { lee?: number; bow?: number }, x: number, z: number, n: number) {
  const f = heap(rx, h, rz, seed, o), P = [[0, 1], [0.2, 0.97], [0.47, 0.8], [0.74, 0.42], [0.93, 0.1], [1, -0.12]], y = (r: number) => { for (let i = 1; i < P.length; i++) if (r <= P[i]![0]!) { const [a, b] = P[i - 1]!, [c, d] = P[i]!; return b! + ((d! - b!) * (r - a!)) / (c! - a!); } return -0.12; }, p = new Part();
  for (let i = 0; i < n; i++) { const u = -0.72 + (i / (n - 1)) * 0.86, L = Math.sqrt(0.72 - u * u) * k.rnd(0.55, 0.95), w0 = k.rnd(-0.2, 0.2), S = 7, b = p.v.length / 3; for (let j = 0; j <= S; j++) { const q = (j / S) * 2 - 1, w = q * L + w0 * (1 - Math.abs(q)), U = u + 0.09 * Math.sin(w * 4 + i * 1.3), t = 0.02 * (1 - q * q) + 0.001; for (const s of [-1, 1]) { const r = Math.min(0.98, Math.hypot(U + s * t, w)), v = f(U + s * t, y(r), w); p.vert(v[0] + x, v[1] + 0.008, v[2] + z); } } for (let j = 0; j < S; j++) p.quad(b + j * 2, b + j * 2 + 2, b + j * 2 + 3, b + j * 2 + 1); }
  k.add(p.autoUV(), { c: '#a3b2d0', lo: '#a3b2d0', vary: 0, edge: 0, noAo: true, surf: SURF.leaf, y0: -9, y1: -8 });
}
/** Schneewulst auf einem runden Rand von Winkel a bis b, an den Enden auslaufend */
export function frostRim(R: number, r: number, a: number, b: number, seed: number): Part { const p: V3[] = [], q: number[] = [], n = Math.max(4, Math.round((b - a) * 3.5)); for (let i = 0; i <= n; i++) { const t = i / n; p.push(pol(a + (b - a) * t, R, 0.07 * Math.sin(Math.PI * t))); q.push(r * (0.25 + Math.sin(Math.PI * t) * 0.75) * (0.8 + noise3(i, seed, 1, 3) * 0.4)); } return tube(p, q, 6, 0.1, seed); }
/** Eiszapfen, der von (x, y, z) herabhängt */
function icicle(p: Part, x: number, y: number, z: number, l: number, r: number) { const n = 4, b = p.v.length / 3; for (let i = 0; i < n; i++) p.vert(...([x + Math.sin((i / n) * TAU) * r, y, z + Math.cos((i / n) * TAU) * r] as V3)); const t = p.vert(x, y - l, z); for (let i = 0; i < n; i++) p.tri(b + ((i + 1) % n), b + i, t); }
/** Reihe von Zapfen entlang einer Kante, ungleich lang */
export function icicles(k: Kit, a: V3, b: V3, n: number, l: number, r = 0.028) { if (season.dry) return; const p = new Part(); for (let i = 0; i < n; i++) { const t = (i + k.rnd(0.2, 0.8)) / n; icicle(p, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, l * k.rnd(0.35, 1.1), r * k.rnd(0.8, 1.3)); } k.add(p, { ...ICE[0], move: undefined }); }

// ---- Eisnadel: vom Wind geschliffene Spitzen auf verwehtem Fuß
def('ice_spire', 4, (k, v) => {
  const S = (h: number, r: number, x: number, z: number, tilt: number, dir: number, sh = 0.42) => shard(k, h, r, ICE, { x, y: -0.12, z, tilt, dir, sides: 7, sh, foot: 1.12 });
  if (v === 0) { S(4.1, 0.42, 0, 0, 0.05, 1.2, 0.34); S(2.5, 0.29, 0.34, 0.14, 0.17, 1.3); S(1.7, 0.24, -0.36, 0.18, 0.24, -1.1); S(1.05, 0.18, 0.04, 0.46, 0.34, 0.2); }
  if (v === 1) { S(3.4, 0.37, -0.2, -0.05, 0.1, -1.4, 0.38); S(3.0, 0.33, 0.24, 0.02, 0.13, 1.5, 0.46); S(1.4, 0.22, 0.04, 0.4, 0.26, 0.1); S(0.9, 0.17, -0.48, 0.24, 0.42, -0.9); }
  if (v === 2) for (let i = 0; i < 6; i++) S([3.6, 2.9, 2.2, 1.6, 1.15, 0.8][i]!, 0.35 - i * 0.03, -0.3 + i * 0.16, (i % 2 ? 0.2 : -0.06) + i * 0.02, 0.06 + i * 0.075, 1.45, 0.4); // alle vom Wind in eine Richtung gezogen
  if (v === 3) { // die Spitze ist abgebrochen und liegt daneben
    const st = tube([[0, -0.1, 0], [0.03, 0.8, 0], [0.07, 1.75, 0.02]], [0.52, 0.42, 0.33], 7, 0.2, 5); k.add(st.map((x, y, z) => [x, y > 1.6 ? y + x * 0.75 + (noise3(x * 6, 1, z * 6, 3) - 0.5) * 0.3 : y, z]), { ...ICE[1] }); S(1.9, 0.26, -0.36, 0.1, 0.2, -1.3); S(1.2, 0.2, 0.3, 0.34, 0.3, 0.7); k.add(tube([[0.42, 0.16, 0.62], [-0.2, 0.17, 0.78], [-0.78, 0.1, 0.82]], [0.22, 0.17, 0.01], 6, 0.12, 2), { ...ICE[0] });
  }
  k.add(mound(0.86, 0.3, 0.74, v + 3, { lee: 0.12 }).move(0.04, 0, 0.08), snow()); k.add(mound(0.42, 0.24, 0.34, v + 9, { sides: 10 }).move(v % 2 ? -0.52 : 0.5, 0, 0.42), snow());
  // Schnee, der an der Windseite hängen blieb
  for (let i = 0; i < 2; i++) k.add(mound(0.15 - i * 0.03, 0.12, 0.13, i + v, { sides: 7 }).move([[0.42, -0.42], [-0.3, 0.46], [0.02, 0.24], [0.1, -0.42]][v]![i]!, [[1.02, 0.7], [1.3, 1.2], [1.0, 0.8], [1.82, 0.78]][v]![i]!, i ? 0.2 : 0.1), snow());
}, true);

// ---- Schneewehe: flach, man läuft hindurch
def('snow_drift', 4, (k, v) => {
  const m = (rx: number, h: number, rz: number, x: number, z: number, lee: number, bow = 0, n = 0) => { k.add(mound(rx, h, rz, v * 5 + x * 3, { lee, bow, sides: 16 }).move(x, 0, z), snow()); if (n) ripples(k, rx, h, rz, v * 5 + x * 3, { lee, bow }, x, z, n); };
  if (v === 0) { m(0.72, 0.36, 1.5, -0.1, 0, 0.3, 0.16, 6); m(0.4, 0.17, 0.7, 0.62, 0.8, 0.2); }
  if (v === 1) { m(0.78, 0.3, 1.15, 0, 0, 0.34, 0.3, 6); m(0.45, 0.2, 0.6, -0.62, -0.7, 0.2); m(0.3, 0.13, 0.42, 0.85, 0.35, 0.2); }
  if (v === 2) { m(1.1, 0.26, 0.85, 0, 0, 0.22, 0, 7); m(0.6, 0.3, 0.5, 0.35, -0.25, 0.25); for (let i = 0; i < 6; i++) { const a = i * 1.1; k.add(tube([[-0.42 + Math.sin(a) * 0.07, 0.08, 0.2 + Math.cos(a) * 0.07], [-0.4 + Math.sin(a) * 0.16, 0.34, 0.2 + Math.cos(a) * 0.14], [-0.34 + Math.sin(a) * 0.3, 0.5 + (i % 3) * 0.05, 0.2 + Math.cos(a) * 0.26]], [0.014, 0.011, 0.004], 3), { c: '#a2957c', lo: '#5c5248', vary: 0.15 }); } } // dürres Gras steckt heraus
  if (v === 3) { m(0.8, 0.33, 1.25, 0, 0, 0.26, -0.18, 6); k.add(beam([0.18, -0.05, 0.75], [0.34, 0.62, 0.86], 0.09, 0.09, 3), snowy(timber(k))); k.add(mound(0.08, 0.07, 0.08, 1, { sides: 7 }).move(0.34, 0.61, 0.86), snow()); k.add(beam([0.1, 0.25, 0.55], [0.44, 0.44, 1.25], 0.05, 0.07, 5), snowy(timber(k))); } // begrabener Zaun
});

// ---- Pferdeschlitten: geschwungener Kasten auf Kufen, blau gefasst, vergoldete Leisten. Front +z
/** Kasten längs z: [z, Oberkante, Boden, halbe Breite oben, unten] */
const TUB = [[-1.02, 1.22, 0.56, 0.45, 0.34], [-0.78, 1.04, 0.44, 0.49, 0.36], [-0.36, 0.8, 0.41, 0.49, 0.37], [0.2, 0.74, 0.41, 0.48, 0.37], [0.62, 0.8, 0.44, 0.45, 0.35], [0.94, 1.0, 0.58, 0.38, 0.3], [1.16, 1.28, 0.86, 0.28, 0.24]] as const;
const tubRing = ([z, t, b, w, u]: readonly number[], s: number): V3[] => { const m = (w! + u!) / 2 + 0.045, y = (t! + b!) / 2; return [[-w! * s, t!, z!], [-m * s, y, z!], [-u! * s, b! + (1 - s), z!], [u! * s, b! + (1 - s), z!], [m * s, y, z!], [w! * s, t!, z!]]; };
def('sledge', 3, (k, v) => {
  const laden = v === 1, body: Paint = { c: '#6680ad', lo: '#3f5178', surf: SURF.wood, vary: 0.12, edge: 0.6, vivid: true }, inner = k.wood({ c: '#8c7458', lo: '#3c2f28', noAo: true }), gilt = k.metal({ c: '#b99a5a', lo: '#54422a', edge: 0.9, vivid: true }), run = snowy(k.metal({ c: '#7c8698' }), 0.6), W = snowy(timber(k), 0.75), lay = (a: Paint) => snowy(a, laden ? 0.95 : 0.55);
  k.add(loft(TUB.map((q) => tubRing(q, 1)), false), body); k.add(loft(TUB.map((q) => tubRing(q, 0.93)), false).flip(), inner);
  // Rückwand mit geschweifter Krone, Bugbrett
  k.add(plate([[-0.34, 0.54], [0.34, 0.54], [0.46, 0.92], [0.45, 1.22], [0.3, 1.27], [0.2, 1.42], [0, 1.52], [-0.2, 1.42], [-0.3, 1.27], [-0.45, 1.22], [-0.46, 0.92]], 0.07, 0.02).move(0, 0, -1.03), lay(body)); k.add(plate([[-0.24, 0.84], [0.24, 0.84], [0.29, 1.28], [0, 1.36], [-0.29, 1.28]], 0.06, 0.02).rotX(0).move(0, 0, 1.15), body);
  k.add(tube([[-0.46, 1.22, -1.03], [-0.3, 1.28, -1.03], [-0.2, 1.43, -1.03], [0, 1.53, -1.03], [0.2, 1.43, -1.03], [0.3, 1.28, -1.03], [0.46, 1.22, -1.03]], [0.035], 5), lay(gilt));
  for (const s of [-1, 1]) {
    k.add(tube(TUB.map(([z, t, , w]) => [s * w, t, z] as V3).concat([[s * 0.22, 1.46, 1.24], [s * 0.2, 1.52, 1.12], [s * 0.2, 1.44, 1.06]]), [0.034, 0.034, 0.034, 0.034, 0.034, 0.036, 0.04, 0.045, 0.04, 0.02], 5), lay(gilt));
    // Kufe mit Schnecke, Stützen und Trittbrett
    const x = s * 0.46; k.add(tube([[x, 0.12, -1.28], [x, 0.05, -1.05], [x, 0.045, 0], [x, 0.05, 0.86], [x, 0.16, 1.24], [x, 0.4, 1.5], [x, 0.66, 1.52], [x, 0.8, 1.36], [x, 0.76, 1.22], [x, 0.66, 1.22]], [0.03, 0.042, 0.042, 0.042, 0.042, 0.04, 0.036, 0.032, 0.03, 0.02], 5), run);
    for (const [z, y] of [[-0.74, 0.46], [0.02, 0.43], [0.66, 0.47]] as const) { k.add(tube([[x, 0.06, z - 0.1], [x + s * 0.03, 0.24, z], [s * 0.36, y, z + 0.02]], [0.03, 0.026, 0.036], 5), gilt); k.add(tube([[x, 0.06, z + 0.14], [x + s * 0.03, 0.24, z], [s * 0.36, y, z + 0.02]], [0.026, 0.022, 0.03], 4), gilt); }
    k.add(box(0.15, 0.035, 0.62, 0.01).move(s * 0.53, 0.25, 0.02), W);
    // Zackenkrone als Wappen, darunter eine Leiste
    k.add(plate([[-0.17, 0], [0.17, 0], [0.2, 0.17], [0.09, 0.08], [0, 0.22], [-0.09, 0.08], [-0.2, 0.17]], 0.03, 0.008).rotY(s * 1.571).move(s * 0.49, 0.53, -0.08), gilt); k.add(tube([[s * 0.44, 0.52, -0.72], [s * 0.475, 0.49, -0.3], [s * 0.475, 0.49, 0.26], [s * 0.42, 0.54, 0.66], [s * 0.34, 0.76, 0.98]], [0.012, 0.018, 0.018, 0.018, 0.01], 4), gilt);
    // erloschene Laterne am Bug
    k.add(lathe([[0.05, 0], [0.07, 0.03], [0.06, 0.05], [0.055, 0.2], [0.085, 0.22], [0.04, 0.29], [0.001, 0.33]], 6).move(s * 0.47, 0.98, 0.93), lay(k.metal({ c: '#7c8698' })));
  }
  if (laden) { // hundert Winter im Kasten
    k.add(mound(0.5, 0.52, 1.02, 4, { sides: 16 }).move(0, 0.62, -0.12), snow()); k.add(mound(0.34, 0.2, 0.3, 7, { sides: 10 }).move(0.02, 0.96, -0.62), snow()); k.add(mound(0.34, 0.14, 0.09, 2, { sides: 10 }).move(0, 1.42, -1.03), snow()); for (const s of [-1, 1]) { k.add(mound(0.24, 0.2, 0.9, 3 + s).move(s * 0.62, 0, -0.1), snow()); icicles(k, [s * 0.5, 0.72, -0.5], [s * 0.49, 0.72, 0.6], 7, 0.2); }
  } else {
    // Sitzbank mit Knopfpolster, darüber eine Decke, die niemand mehr hochzieht
    k.add(box(0.8, 0.22, 0.42, 0.03).move(0, 0.44, -0.62), inner); for (let i = 0; i < 3; i++) { k.add(box(0.255, 0.13, 0.44, 0.045).move(-0.26 + i * 0.26, 0.65, -0.6), k.cloth({ c: '#8c97ac', lo: '#4a546a', vivid: false })); k.add(box(0.255, 0.4, 0.1, 0.04).rotX(-0.14).move(-0.26 + i * 0.26, 0.76, -0.88), k.cloth({ c: '#8c97ac', lo: '#4a546a', vivid: false })); }
    const q = new Part(), nx = 5, ny = 7; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const t = j / ny, a = (i / nx - 0.5) * 0.52; q.vert(a + 0.1 + Math.sin(t * 3) * 0.03, t < 0.45 ? 0.8 + Math.sin(i * 1.9) * 0.012 : 0.8 - (t - 0.45) * 0.62 + Math.sin(i * 1.9) * 0.01, t < 0.45 ? -0.78 + t * 0.95 : -0.35 + Math.sin(i * 2.2) * 0.022 + (t - 0.45) * 0.1); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; q.quad(a, a + nx + 1, a + nx + 2, a + 1); } k.add(q.autoUV(), k.cloth({ c: '#c9b88c', lo: '#7d7052', vivid: false, smooth: true }));
    if (v === 2) { k.add(box(0.5, 0.3, 0.34, 0.03).rotY(0.12).move(0.04, 0.45, 0.3), k.wood({ c: '#7a624a' })); for (const x of [-0.13, 0.2]) k.add(box(0.05, 0.32, 0.36, 0.01).rotY(0.12).move(x, 0.445, 0.3), gilt); k.add(tube([[-0.2, 0.82, 0.3], [0.05, 0.85, 0.32], [0.28, 0.82, 0.28]], [0.085], 7), k.cloth({ c: '#7f8a72', lo: '#4a5244', vivid: false })); k.add(mound(0.2, 0.09, 0.16, 5, { sides: 9 }).move(0.03, 0.88, 0.3), snow()); } // Reisekoffer mit Deckenrolle
    k.add(mound(0.27, 0.1, 0.22, 2, { sides: 10 }).move(-0.16, 0.42, 0.02), snow()); k.add(mound(0.2, 0.09, 0.075, 5, { sides: 8 }).move(0.1, 1.45, -1.03), snow()); icicles(k, [0.5, 0.71, -0.3], [0.48, 0.71, 0.4], 4, 0.13);
  }
  // Deichsel im Schnee, die Pferde sind längst fort
  for (const s of [-1, 1]) k.add(tube([[s * 0.4, 0.24, 1.05], [s * 0.4, 0.1, 1.5], [s * 0.36, 0.03, 2.2 - (s > 0 ? 0 : 0.35)]], [0.036, 0.034, 0.024], 5), W); k.add(mound(0.42, 0.12, 0.3, v + 2, { sides: 10 }).move(0.1, 0, 2.05), snow()); lift(k, 1.7);
});

// ---- Reisender im Eis: ruhig stehen geblieben, das Eis wuchs von hinten und unten um ihn herum
def('frozen_traveler', 3, (k, v) => {
  const coat = k.cloth({ c: ['#5b78b4', '#7b8b5e', '#766aa4'][v]!, lo: ['#3f5686', '#566241', '#514878'][v]!, smooth: true, noAo: true, glow: 0.17 }), fur: Paint = snowy({ c: '#b4a894', lo: '#6c655c', vary: 0.2, edge: 0.3 }, 0.8), skin: Paint = { c: '#c3cdd8', lo: '#8695aa', vary: 0.03, edge: 0.3, vivid: true, smooth: true, noAo: true, glow: 0.2 }, dark = k.cloth({ c: '#4b546c', lo: '#2a3044', vivid: false }), lean = [0.16, 0.05, 0.1][v]!, P = (p: Part) => p.bend(lean, 0);
  const H = v === 2 ? 0.86 : 1; // die Mutter beugt sich über ihr Kind
  k.add(P(lathe([[0.36, 0.02], [0.35, 0.2], [0.29, 0.62], [0.25, 0.95], [0.27, 1.18], [0.24, 1.32], [0.1, 1.42]], 14, 0.11).scale(1, H, 0.86)), coat); // Mantel in Falten; ein Hauch Licht aus dem Eis hält ihn lesbar
  k.add(P(lathe([[0.3, 1.02], [0.33, 1.1], [0.27, 1.32], [0.17, 1.42], [0.1, 1.45]], 12, 0.05, false).scale(1.05, H, 0.95)), snowy(coat, 0.85)); // Schulterkragen
  k.add(P(lathe([[0.15, 1.36], [0.2, 1.4], [0.2, 1.46], [0.14, 1.5]], 11, 0.12, false).scale(1, H, 1)), fur);
  const hy = 1.6 * H, hz = 0.03; k.add(P(ico(0.125, 1).scale(0.92, 1.12, 0.98).move(0, hy, hz)), skin); k.add(P(plate([[-0.016, -0.03], [0.016, -0.03], [0.006, 0.035], [-0.006, 0.035]], 0.05, 0.01).move(0, hy, hz + 0.125)), skin); for (const s of [-1, 1]) k.add(P(box(0.045, 0.012, 0.01, 0).rotZ(-s * 0.12).move(s * 0.048, hy + 0.012, hz + 0.118)), { c: '#4a5870', lo: '#4a5870', noAo: true }); // geschlossene Lider
  if (v !== 1) k.add(P(lathe([[0.19, -0.2], [0.19, -0.04], [0.175, 0.1], [0.11, 0.21], [0.001, 0.26]], 11, 0).map((x, y, z) => [x, y + (z > 0.02 ? 0.09 * (z / 0.19) : 0), z > 0.05 ? z * 0.62 : z * 1.08]).move(0, hy, hz - 0.03)), snowy(coat, 0.9)); // Kapuze
  else { k.add(P(lathe([[0.155, 0.02], [0.17, 0.05], [0.16, 0.1], [0.14, 0.12]], 11, 0.06, false).move(0, hy, hz)), fur); k.add(P(lathe([[0.14, 0.09], [0.12, 0.19], [0.001, 0.24]], 10).move(0, hy, hz)), snowy(dark)); }
  const arm = (a: V3, b: V3, c: V3, r = 0.075) => { k.add(P(tube([a, b, c], [r * 1.15, r, r * 0.78], 7)), snowy(coat, 0.7)); k.add(P(ico(0.052, 1).move(...c)), skin); };
  if (v === 0) { // hebt die Laterne, um den Weg zu sehen; sie ist ausgegangen
    arm([0.25, 1.27, 0], [0.4, 1.22, 0.22], [0.36, 1.42, 0.46]); arm([-0.25, 1.25, 0], [-0.33, 0.98, 0.1], [-0.2, 0.9, 0.3]); const m = snowy(k.metal({ c: '#8b94a6' }), 0.8);
    const g = (p: Part) => p.move(0.36, 1.12, 0.65); k.add(g(lathe([[0.075, 0], [0.085, 0.03], [0.065, 0.045], [0.06, 0.2], [0.095, 0.215], [0.045, 0.28], [0.001, 0.31]], 6)), m); k.add(g(lathe([[0.068, 0.05], [0.068, 0.195]], 6, 0, false)), { ...ICE[0] }); const L: V3[] = []; for (let i = 0; i <= 6; i++) L.push([Math.cos((i / 6) * 3.14) * 0.055, 0.3 + Math.sin((i / 6) * 3.14) * 0.07, 0]); k.add(g(tube(L, [0.01], 3)), m);
    k.add(P(box(0.34, 0.36, 0.2, 0.05).move(0, 0.92, -0.33)), snowy(timber(k))); k.add(P(tube([[-0.24, 1.33, -0.36], [0.24, 1.33, -0.36]], [0.085], 7)), snowy(k.cloth({ c: '#a49a80', lo: '#6a6250', vivid: false }))); // Kiepe mit Decke
  } else if (v === 1) { // Bote auf seinen Stab gestützt, den Brief an der Brust
    arm([-0.25, 1.27, 0], [-0.38, 1.06, 0.18], [-0.32, 1.12, 0.36]); arm([0.25, 1.25, 0], [0.33, 1.0, 0.16], [0.06, 1.12, 0.31]); k.add(tube([[-0.36, 0, 0.5], [-0.35, 0.9, 0.42], [-0.34, 1.86, 0.38]], [0.028, 0.026, 0.03], 5, 0.1), snowy(timber(k))); k.add(ico(0.055, 0).move(-0.34, 1.89, 0.38), snowy(timber(k)));
    k.add(P(plate([[-0.1, -0.07], [0.1, -0.07], [0.1, 0.07], [-0.1, 0.07]], 0.016, 0.004).rotZ(0.24).rotX(-0.35).move(0.03, 1.18, 0.345)), { c: '#eadfbd', lo: '#b8a67c', vivid: true }); k.add(P(ico(0.022, 0).scale(1, 1, 0.5).move(0.03, 1.18, 0.362)), { c: '#4a5f92', lo: '#2b3a60', vivid: true }); k.add(P(box(0.24, 0.2, 0.1, 0.03).rotY(1.2).move(0.3, 0.74, -0.04)), snowy(k.wood({ c: '#8a6c4c' }))); k.add(P(tube([[0.29, 0.92, -0.02], [0.08, 1.2, 0.27], [-0.2, 1.4, 0.06]], [0.018], 4)), k.wood({ c: '#8a6c4c' }));
  } else { // hält ein Kind unter dem Mantel warm
    arm([0.24, 1.09, 0], [0.34, 0.86, 0.24], [0.08, 0.76, 0.42]); arm([-0.24, 1.09, 0], [-0.34, 0.9, 0.22], [-0.1, 0.9, 0.44]); const c = k.cloth({ c: '#c4b48a', lo: '#8d8062', vivid: false, smooth: true, noAo: true, glow: 0.15 });
    k.add(lathe([[0.2, 0], [0.19, 0.2], [0.15, 0.5], [0.13, 0.62], [0.05, 0.7]], 11, 0.1).move(0, 0.02, 0.36), c); k.add(ico(0.098, 1).move(0.01, 0.79, 0.4), skin); k.add(lathe([[0.145, -0.13], [0.145, 0], [0.12, 0.1], [0.05, 0.17], [0.001, 0.18]], 10).map((x, y, z) => [x, y + (z > 0.02 ? 0.06 : 0), z > 0.04 ? z * 0.55 : z * 1.05]).move(0.01, 0.79, 0.385), snowy(c, 0.85)); for (const s of [-1, 1]) k.add(box(0.034, 0.01, 0.01, 0).move(0.01 + s * 0.036, 0.8, 0.49), { c: '#4a5870', lo: '#4a5870', noAo: true });
  }
  lift(k, 1.9);
  // Eis: hinten hoch, vorn nur bis zum Knie, damit man ihn erkennt
  const back = [[-0.34, -0.3, 1.75, -0.12, 0.2], [0.02, -0.42, 2.15, 0.02, 0.24], [0.36, -0.28, 1.5, 0.14, 0.2], [0.46, 0.02, 1.0, 0.16, 0.16], [-0.46, 0.02, 1.15, -0.14, 0.17]]; for (const [x, z, h, t, r] of back) shard(k, h! * (v === 2 ? 0.9 : 1), r!, ICE, { x: x!, y: -0.08, z: z!, tilt: Math.abs(t!), dir: t! < 0 ? -1.4 : 1.4, sides: 6, sh: 0.6, foot: 1.1 });
  for (let i = 0; i < 6; i++) { const a = -1.2 + i * 0.48; shard(k, k.rnd(0.34, 0.62), 0.14, ICE, { x: Math.sin(a) * 0.4, y: -0.06, z: 0.06 + Math.cos(a) * (v === 2 ? 0.56 : 0.4), tilt: 0.2, dir: a, sides: 5, sh: 0.5, foot: 1.2 }); }
  k.add(mound(0.7, 0.2, 0.66, v + 5, { lee: 0.1 }), snow()); k.add(P(mound(0.11, 0.06, 0.1, v, { sides: 8 }).move(0, hy + (v === 1 ? 0.22 : 0.23), hz - 0.03)), snow()); icicles(k, [-0.3, 1.04 * H, 0.2], [0.3, 1.04 * H, 0.2], 5, 0.12, 0.018);
});

// ---- Gefrorener Brunnen: Königskrone über zwei Schalen, das Wasser blieb im Fallen stehen
def('frozen_fountain', 2, (k, v) => {
  const st = snowy(k.stone({ c: mix(k.t.stone, '#dfe6ee', 0.35), lo: mix(k.t.stoneLo, '#53627c', 0.5), edge: 0.8, smooth: false }), 0.95), pal = k.metal({ c: '#aab4c4', lo: '#4c566a', edge: 1 }), water = ice({ c: '#c3dcec' }), deep = ice({ c: '#8fb3cd', smooth: false, noAo: true });
  k.add(lathe([[2.0, -0.05], [2.0, 0.12], [1.88, 0.17], [1.8, 0.2], [1.76, 0.44], [1.92, 0.52], [1.95, 0.64], [1.9, 0.68], [1.62, 0.68], [1.58, 0.42]], 15, 0, false).rough(0.012, 3, v), st);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; k.add(box(0.26, 0.5, 0.2, 0).move(0, 0.1, 1.79).rotY(a), st); k.add(box(0.34, 0.1, 0.42, 0).move(0, 0.63, 1.77).rotY(a), st); }
  // Eisfläche mit Rissen
  k.add(lathe([[1.62, 0.5], [1.1, 0.53], [0.001, 0.54]], 16, 0, false), deep); const cr = new Part(); for (let i = 0; i < 7; i++) { let a = i * 0.9 + 0.3, r = 0.5, x = Math.sin(a) * r, z = Math.cos(a) * r; for (let j = 0; j < 3; j++) { a += k.rnd(-0.28, 0.28); r += 0.35; const X = Math.sin(a) * r, Z = Math.cos(a) * r; stroke(cr, x, z, X, Z, 0.03 - j * 0.007, 0); if (j === 1) stroke(cr, X, Z, Math.sin(a + 0.3) * (r + 0.22), Math.cos(a + 0.3) * (r + 0.22), 0.014, 0); x = X; z = Z; } } k.add(cr.rotX(-1.571).scale(1, 1, -1).move(0, 0.552, 0), { c: '#f0f7fc', lo: '#f0f7fc', vivid: true, noAo: true, vary: 0, edge: 0 });
  // Säule, obere Schale, Krone
  k.add(lathe([[0.5, 0.5], [0.46, 0.64], [0.3, 0.74], [0.22, 1.0], [0.24, 1.3], [0.36, 1.46], [0.4, 1.52]], 10, 0.1, false), st);
  const bowl = lathe([[0.3, 1.5], [0.66, 1.58], [0.92, 1.72], [1.0, 1.86], [0.98, 1.92], [0.86, 1.92], [0.8, 1.82]], 14, 0, false); k.add(v ? bowl.map((x, y, z) => { const a = Math.atan2(x, z), q = Math.max(0, 1 - Math.abs(a - 0.8) / 0.5); return [x * (1 - q * 0.2), y > 1.7 ? y - q * 0.22 : y, z * (1 - q * 0.2)]; }) : bowl, st); k.add(lathe([[0.84, 1.84], [0.001, 1.88]], 14, 0, false), water);
  k.add(lathe([[0.2, 1.84], [0.16, 1.98], [0.1, 2.12], [0.11, 2.34], [0.2, 2.44], [0.2, 2.5]], 10, 0.08), st); k.add(lathe([[0.25, 2.48], [0.27, 2.52], [0.27, 2.62], [0.25, 2.65]], 9, 0, false), pal); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; if (v && i === 2) continue; k.add(plate([[-0.1, 0], [0.1, 0], [0, 0.34 - (i % 2) * 0.08]], 0.04, 0.012).rotX(0.16).move(0, 2.63, 0.255).rotY(a), pal); }
  lift(k, 1.7);
  // Strahlen aus der Krone in die Schale, dann über deren Rand ins Becken
  const fall = (p: V3[], r: number[], seed: number, q: Paint) => k.add(tube(p, r, 5, 0.3, seed), q), zap = new Part();
  k.add(lathe([[0.2, 2.6], [0.15, 2.78], [0.07, 2.98], [0.001, 3.06]], 7, 0.12).rough(0.02, 6), water);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.26; fall([pol(a, 0.12, 2.76), pol(a, 0.3, 2.86), pol(a, 0.48, 2.7), pol(a + 0.03, 0.6, 2.3), pol(a + 0.03, 0.64, 1.86)], [0.04, 0.05, 0.05, 0.06, 0.11], i, i % 2 ? water : { ...ICE[0], smooth: true }); for (let j = 0; j < 2; j++) { const q = pol(a + 0.01, 0.4 + j * 0.09, 2.78 - j * 0.12); icicle(zap, q[0], q[1], q[2], k.rnd(0.18, 0.36), 0.026); } }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39, big = i % 2 === 0; if (v && Math.abs(a - 0.8) < 0.5) { // hier brach die Schale, das Wasser schoss in breitem Schwall heraus
      for (let j = 0; j < 3; j++) { const b = 0.64 + j * 0.16; fall([pol(b, 0.7, 1.74), pol(b, 0.98, 1.62), pol(b, 1.16, 1.2), pol(b, 1.24, 0.5)], [0.08, 0.11, 0.12, 0.2], i + j, j % 2 ? water : { ...ICE[0], smooth: true }); } continue; }
    fall([pol(a, 0.86, 1.92), pol(a, 1.03, 1.9), pol(a, 1.12, 1.62), pol(a + 0.02, 1.16, 1.1), pol(a + 0.02, 1.18, 0.5)], big ? [0.06, 0.09, 0.08, 0.09, 0.19] : [0.03, 0.055, 0.045, 0.035, 0.09], i + 9, big ? water : { ...ICE[0], smooth: true }); if (big) for (const s of [i % 4 ? 1 : -1]) fall([pol(a + s * 0.09, 1.0, 1.86), pol(a + s * 0.09, 1.08, 1.5), pol(a + s * 0.08, 1.12, 0.52)], [0.045, 0.045, 0.09], i * 3 + s, ICE[2]); }
  for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU, q = pol(a, 0.96, 1.76); if (!v || Math.abs(a - 0.8) > 0.4) icicle(zap, q[0], q[1], q[2], k.rnd(0.16, 0.48), 0.034); } for (let i = 0; i < 14; i++) { const q = pol((i / 14) * TAU, 1.9, 0.53); icicle(zap, q[0], q[1], q[2], k.rnd(0.06, 0.24), 0.024); } k.add(zap, { ...ICE[0] });
  // Schnee auf dem Rand und im Windschatten
  for (let i = 0; i < 4; i++) { const a = i * 1.6 + v; k.add(mound(0.15, 0.1, k.rnd(0.34, 0.5), i, { sides: 7 }).rotY(a + 1.571).move(...pol(a, 1.78, 0.67)), snow()); } k.add(mound(0.5, 0.2, 0.34, 4, { sides: 9 }).move(0.55, 0.52, -1.05), snow()); k.add(mound(0.42, 0.13, 0.4, 8, { sides: 8 }).move(-0.3, 1.86, -0.28), snow());
}, true);

// ---- Linns Bett: geschnitztes Himmelbett, nur über dem Kopfende bespannt. Kopf -z, Fußende +z
def('child_bed', 2, (k, v) => {
  const W = snowy(k.wood({ c: '#a88a6a', lo: '#5a463a' }), 0.55), body: Paint = { c: '#7d98c0', lo: '#4c6288', surf: SURF.wood, vary: 0.1, edge: 0.6, vivid: true }, gilt = k.metal({ c: '#b99a5a', lo: '#54422a', edge: 0.9, vivid: true }), linen = k.cloth({ c: '#dfe5ec', lo: '#9aa8bf', vivid: false, smooth: true, noAo: true }), quilt = k.cloth({ c: '#5f80b8', lo: '#3f5686', smooth: true, noAo: true, glow: 0.12 }), veil = k.cloth({ c: '#a9b7d0', lo: '#6d7d9e', vivid: false, smooth: true, noAo: true });
  // Pfosten, Rahmen, Kopf- und Fußbrett mit Zackenkrone
  for (const s of [-1, 1]) for (const [z, h] of [[-0.86, 2.0], [0.86, 0.98]] as const) { k.add(lathe([[0.055, 0], [0.065, 0.06], [0.045, 0.14], [0.05, 0.5], [0.066, 0.56], [0.04, 0.64], [0.036, h - 0.16], [0.056, h - 0.1], [0.05, h + 0.02], [0.001, h + 0.08]], 5).move(s * 0.5, 0, z), W); k.add(mound(0.06, 0.05, 0.06, z + s, { sides: 5 }).move(s * 0.5, h + 0.06, z), snow()); }
  for (const s of [-1, 1]) { k.add(box(0.06, 0.24, 1.66, 0.015).move(s * 0.5, 0.28, 0), body); k.add(tube([[s * 0.535, 0.4, -0.7], [s * 0.535, 0.36, -0.35], [s * 0.535, 0.42, 0], [s * 0.535, 0.36, 0.35], [s * 0.535, 0.4, 0.7]], [0.008, 0.016, 0.016, 0.016, 0.008], 4), gilt); }
  k.add(plate([[-0.47, 0.26], [0.47, 0.26], [0.47, 0.98], [0.3, 1.06], [0.16, 1.26], [0, 1.32], [-0.16, 1.26], [-0.3, 1.06], [-0.47, 0.98]], 0.06, 0.015).move(0, 0, -0.86), body); k.add(plate([[-0.47, 0.26], [0.47, 0.26], [0.47, 0.66], [0.2, 0.72], [0, 0.82], [-0.2, 0.72], [-0.47, 0.66]], 0.06, 0.015).move(0, 0, 0.86), body);
  for (const [y, z] of [[1.0, -0.82], [0.46, 0.9]] as const) k.add(plate([[-0.13, 0], [0.13, 0], [0.16, 0.14], [0.07, 0.06], [0, 0.18], [-0.07, 0.06], [-0.16, 0.14]], 0.03, 0.008).move(0, y, z), gilt);
  // Matratze, Kissen mit Kuhle, zurückgeschlagene Decke
  k.add(box(0.92, 0.2, 1.64, 0.05).move(0, 0.4, 0), linen); k.add(box(0.66, 0.15, 0.36, 0.065, 3).map((x, y, z) => [x, y - 0.05 * Math.exp(-(x * x + z * z) * 22) * (y > 0.08 ? 1 : 0), z]).rotX(0.18).move(-0.05, 0.6, -0.6), linen);
  const q = new Part(), nx = 7, nz = 8; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const a = (i / nx - 0.5) * 1.1, side = Math.max(0, Math.abs(a) - 0.46), b = j / nz; q.vert(a - Math.sign(a) * side * 0.7, 0.632 - side * 1.7 + Math.sin(a * 9 + b * 5) * 0.012 + Math.sin(b * 8 + a * 3) * 0.012, 0.8 - b * (0.86 + a * 0.42)); } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i; q.quad(a, a + 1, a + nx + 2, a + nx + 1); } k.add(q.autoUV(), quilt);
  const edge: V3[] = [], turn: V3[] = []; for (let i = 0; i <= 6; i++) { const a = (i / 6 - 0.5) * 0.98; edge.push([a, 0.67 - Math.max(0, Math.abs(a) - 0.44) * 1.2, -0.05 - a * 0.42]); turn.push([a, 0.655 - Math.max(0, Math.abs(a) - 0.44) * 1.2, 0.05 - a * 0.42]); } k.add(tube(edge, [0.05, 0.065, 0.058, 0.066, 0.06, 0.066, 0.05], 6), linen); k.add(tube(turn, [0.045, 0.055], 6), linen);
  for (let i = 0; i < 3; i++) k.add(plate([[0, 0.075], [-0.02, 0.02], [-0.075, 0], [-0.02, -0.02], [0, -0.075], [0.02, -0.02], [0.075, 0], [0.02, 0.02]], 0.012, 0.003).rotX(-1.571).move([-0.28, 0.02, 0.3, -0.14, 0.18][i]!, 0.652, [0.32, 0.52, 0.3, 0.66, 0.68][i]!), { c: '#e6d6a4', lo: '#a8986a', vary: 0, noAo: true }); // aufgenähte Sterne
  // Himmel über dem Kopfende, seitlich geraffte Bahnen: steif gefroren, sie wehen nicht
  k.add(plate([[-0.56, 0], [0.56, 0], [0.4, 0.2], [0, 0.34], [-0.4, 0.2]], 0.62, 0.03).move(0, 1.98, -0.6), veil); const val = new Part(); for (let i = 0; i < 5; i++) val.add(plate([[-0.115, 0], [0, -0.14 - (i % 2) * 0.03], [0.115, 0]], 0.02, 0.005).move(-0.46 + i * 0.23, 2.0, -0.28)); k.add(val, gilt);
  for (const s of [-1, 1]) k.add(tube([[s * 0.5, 1.99, -0.5], [s * 0.49, 1.6, -0.56], [s * 0.52, 1.14, -0.74], [s * 0.53, 0.98, -0.78], [s * 0.54, 0.7, -0.74], [s * 0.55, 0.36, -0.7]], [0.15, 0.13, 0.075, 0.045, 0.1, 0.13], 8, 0.35, 4 + s), veil);
  // Stofftier: ein Bär, einmal im Kissen, einmal wartet er am Fußende
  const bear = k.cloth({ c: '#b08a5c', lo: '#6e5236', vivid: false, smooth: true, noAo: true, glow: 0.12 }), B = (p: Part) => (v ? p.rotY(2.7).move(0.24, 0.66, 0.42) : p.rotX(-0.3).rotY(0.35).move(0.2, 0.68, -0.44)); k.add(B(ico(0.1, 1).scale(1, 1.15, 0.9).move(0, 0.1, 0)), bear); k.add(B(ico(0.085, 1).move(0, 0.26, 0.01)), bear); k.add(B(ico(0.04, 0).scale(1, 0.8, 1).move(0, 0.24, 0.085)), { ...bear, c: '#dcc79c' }); for (const s of [-1, 1]) { k.add(B(ico(0.034, 0).move(s * 0.062, 0.335, 0)), bear); k.add(B(ico(0.042, 0).scale(1, 1, 1.7).move(s * 0.075, 0.03, 0.1)), bear); k.add(B(ico(0.036, 0).scale(1, 1.7, 1).rotZ(s * 0.7).move(s * 0.115, 0.13, 0.03)), bear); k.add(B(ico(0.012, 0).move(s * 0.032, 0.28, 0.083)), { c: '#2a2438', lo: '#2a2438', noAo: true }); } k.add(B(box(0.13, 0.035, 0.12, 0.01).move(0, 0.175, 0.01)), quilt);
  lift(k, 1.6);
  // Reif und ein wenig Schnee
  k.add(mound(0.5, 0.12, 0.3, 3, { sides: 9 }).move(-0.03, 2.26, -0.6), snow()); k.add(mound(0.2, 0.05, 0.07, 5, { sides: 8 }).move(0.02, 0.8, 0.86), snow()); k.add(mound(0.25, 0.035, 0.15, 7, { sides: 9 }).move(-0.24, 0.642, 0.62), snow()); icicles(k, [-0.52, 1.99, -0.29], [0.52, 1.99, -0.29], 7, 0.17, 0.018); for (const s of [-1, 1]) { icicles(k, [s * 0.53, 0.28, -0.6], [s * 0.53, 0.28, 0.7], 5, 0.13, 0.016); k.add(mound(0.24, 0.12, 0.34, 8 + s, { sides: 7 }).move(s * 0.54, 0, s * 0.45), snow()); }
}, true);

// ---- Brennholz
const BARK = '#7c6a5a';
/** Scheit längs z mit hellen Schnittflächen; half = gespalten */
function billet(bark: Part, cut: Part, len: number, r: number, seed: number, half: boolean, xf: (p: Part) => Part) {
  const n = half ? 5 : 7, a0 = half ? -1.571 : 0, a1 = half ? 1.571 : TAU, ring = (z: number): V3[] => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (half ? n - 1 : n), q = r * (0.9 + noise3(i * 1.7, seed, 2, seed) * 0.22); return [Math.sin(a) * q, Math.cos(a) * q, z]; });
  const A = ring(-len / 2), B = ring(len / 2); bark.add(xf(loft([A, B], !half))); if (half) { const f = new Part(), e = n - 1; f.quad(f.vert(...A[0]!), f.vert(...A[e]!), f.vert(...B[e]!), f.vert(...B[0]!)); cut.add(xf(f.autoUV())); }
  for (const [R, s] of [[A, -1], [B, 1]] as const) { const f = new Part(), c = f.vert(0, half ? r * 0.35 : 0, s * (len / 2 + 0.005)), ids = R.map((q) => f.vert(...q)); for (let i = 0; i < (half ? n - 1 : n); i++) { const m = (i + 1) % n; s > 0 ? f.tri(ids[m]!, ids[i]!, c) : f.tri(ids[i]!, ids[m]!, c); } if (half) s > 0 ? f.tri(ids[0]!, ids[n - 1]!, c) : f.tri(ids[n - 1]!, ids[0]!, c); cut.add(xf(f.autoUV())); }
}
def('firewood', 3, (k, v) => {
  const bark = new Part(), cut = new Part(), W = snowy(timber(k)), lay = (x: number, y: number, z: number, r: number, i: number, ry = 0) => billet(bark, cut, 0.62 * k.rnd(0.92, 1.06), r, i, i % 3 === 1, (p) => p.rotZ(k.rnd(0, 6)).rotY(ry + k.rnd(-0.05, 0.05)).move(x, y, z + k.rnd(-0.03, 0.03)));
  const pile = (n: number, rows: number, x0: number, z: number, gap = -1) => { let i = 0; for (let j = 0; j < rows; j++) for (let q = 0; q < n - (j % 2); q++, i++) if (!(j === rows - 1 && q > gap && gap >= 0)) lay(x0 + (q + (j % 2) * 0.5) * 0.205, 0.17 + j * 0.175, z, 0.098, i + v * 40); };
  if (v === 0) { // Stapel zwischen Pfosten unter einem kleinen Brett
    pile(7, 5, -0.615, 0, 3); for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) k.add(beam([s * 0.76, -0.05, z], [s * 0.8, 1.14, z], 0.075, 0.075, s + z), W); for (const z of [-0.2, 0.2]) k.add(beam([-0.8, 0.05, z], [0.8, 0.05, z], 0.07, 0.07, 6), W);
    k.add(mound(0.38, 0.11, 0.3, 3, { sides: 12 }).move(-0.34, 0.96, 0), snow()); k.add(mound(0.42, 0.09, 0.27, 6, { sides: 12 }).move(0.36, 0.8, 0), snow()); for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) k.add(mound(0.07, 0.07, 0.07, z, { sides: 6 }).move(s * 0.8, 1.12, z), snow()); icicles(k, [-0.7, 0.96, 0.31], [0, 0.96, 0.31], 6, 0.16, 0.022);
  } else if (v === 1) { // Hackklotz, die Axt steckt noch
    k.add(lathe([[0.36, -0.05], [0.3, 0.1], [0.29, 0.5], [0.27, 0.52]], 11, 0.07, false).move(-0.38, 0, 0.12), { c: BARK, lo: '#40342e', surf: SURF.wood, vary: 0.2, edge: 0.5 }); k.add(lathe([[0.3, 0.34], [0.33, 0.36], [0.325, 0.43], [0.295, 0.45]], 11, 0.07, false).move(-0.38, 0, 0.12), k.metal({ c: '#7d8290' })); /* Eisenreif */ k.add(lathe([[0.275, 0.515], [0.001, 0.53]], 11, 0.07, false).move(-0.38, 0, 0.12), { c: '#cdb48c', lo: '#94795a', surf: SURF.wood, vary: 0.1 }); k.add(mound(0.17, 0.08, 0.14, 2, { sides: 8 }).move(-0.5, 0.51, 0.02), snow());
    const ax = (p: Part) => p.rotZ(0.62).rotY(0.5).move(-0.36, 0.56, 0.16); k.add(ax(tube([[0, 0.05, 0], [0.02, 0.4, 0], [0, 0.82, 0]], [0.026, 0.022, 0.028], 5)), W); k.add(ax(plate([[-0.06, 0], [0.09, -0.06], [0.2, -0.1], [0.2, 0.13], [0.09, 0.09], [-0.06, 0.08]], 0.045, 0.014).rotZ(-1.3)), snowy(k.metal({ c: '#a4adbb' }), 0.4));
    for (let i = 0; i < 9; i++) lay(0.32 + ((i % 3) - 1) * 0.21 + (i > 5 ? 0.1 : 0), 0.09 + Math.floor(i / 3) * 0.16, -0.16 + (i % 2) * 0.06, 0.1, i, 0.5 + (i > 5 ? 0.7 : 0)); lay(-0.1, 0.08, 0.62, 0.09, 13, 1.1); lay(0.42, 0.08, 0.56, 0.085, 16, -0.5); k.add(mound(0.26, 0.1, 0.22, 5, { sides: 11 }).move(0.34, 0.5, -0.16), snow()); for (let i = 0; i < 5; i++) k.add(box(0.09, 0.015, 0.045, 0).rotY(i * 1.4).move(-0.2 + Math.sin(i * 2) * 0.3, 0.035, 0.6 + Math.cos(i * 2) * 0.16), { c: '#cdb48c', lo: '#94795a' });
  } else { // Bündel, für jemanden zurechtgelegt
    const b = (x: number, z: number, ry: number, y = 0) => { for (let i = 0; i < 7; i++) { const a = i * 1.047, d = i < 6 ? 0.165 : 0, X = Math.sin(a) * d, Y = 0.25 + y + Math.cos(a) * d; billet(bark, cut, 0.7 * k.rnd(0.92, 1.06), 0.085, i + 60, i % 2 === 1, (p) => p.rotZ(a).move(X, Y, 0).rotY(ry).move(x, 0, z)); } for (const e of [-0.2, 0.2]) { const o: V3[] = []; for (let i = 0; i <= 9; i++) o.push([Math.sin(i * 0.698) * 0.262, 0.25 + y + Math.cos(i * 0.698) * 0.262, e]); k.add(tube(o, [0.032], 4).rotY(ry).move(x, 0, z), { c: '#c9b58a', lo: '#7d6a4a' }); } };
    b(-0.33, 0, 0.2); b(0.32, 0.06, -0.12); b(0.0, 0.0, 0.05, 0.42); k.add(mound(0.24, 0.11, 0.36, 3, { sides: 10 }).move(0.0, 0.9, 0), snow()); k.add(mound(0.14, 0.09, 0.3, 4, { sides: 9 }).rotY(-0.12).move(0.42, 0.45, 0.06), snow()); k.add(mound(0.14, 0.09, 0.3, 6, { sides: 9 }).rotY(0.2).move(-0.44, 0.45, 0), snow());
  }
  k.add(bark.autoUV(), snowy({ c: BARK, lo: '#40342e', surf: SURF.wood, vary: 0.24, edge: 0.6 }, 0.35)); k.add(cut, { c: '#d6bc92', lo: '#a4886a', surf: SURF.wood, vary: 0.14, edge: 0.3, noAo: true, glow: 0.2 }); k.add(mound(0.98, 0.1, 0.52, v + 1, { sides: 14 }), snow()); lift(k, 1.9);
});
/** gewachsenes Silber: Mittelrippe mit paarigen, spitzen Blättern unter 60°, wie eine Eisblume. Fuß im Ursprung, wächst nach +y, Vorderseite +z */
export function frostFern(h: number, w: number, pairs: number, wide = 0.12): Part {
  const p = new Part(), leaf = (y: number, a: number, l: number, b: number) => p.add(plate([[0, 0], [b * 0.5, l * 0.36], [0, l], [-b * 0.5, l * 0.36]], b * 0.4, b * 0.17).rotZ(-a).move(0, y, 0)); leaf(0, 0, h, wide);
  for (let i = 0; i < pairs; i++) { const t = (i + 0.7) / (pairs + 0.6), l = w * Math.sin(Math.PI * (0.24 + t * 0.6)) * (1 - t * 0.3); for (const s of [-1, 1]) leaf(h * t * 0.86, s * 0.98, l, wide * (0.92 - t * 0.25)); } return p;
}
