/**
 * Eigene Köpfe für Begleiter und Bewohner: feines Gesicht (`fineface.ts`) mit Ohren, Falten, Haarschalen, Bärten und einer Miene, die lebt.
 * Alles sitzt auf derselben Schädelfläche `skull`, darum passen Haar und Bart zu jedem `FaceBuild`.
 */
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { lock, metal } from './body';
import { blend, INK, throat } from './face';
import { blinkAt, faceBones, fineFace, setMien, skull, type FineFace } from './fineface';

const PI = Math.PI, clamp = (x: number) => Math.min(1, Math.max(0, x)), lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export interface Person extends FineFace { /** Falten 0..1 */ age?: number; /** Bartschatten 0..1 */ stubble?: number; /** Ohren zeichnen (Standard ja) */ ears?: boolean; /** Halsdicke */ throat?: number }

/** Unterteilung einer Figur um `k` gröber, ohne ihr Nieten, Nähte und Lider der Nahstufe zu nehmen */
export const eased = (detail: number, k: number) => (detail > 0.85 ? Math.max(0.86, detail * k) : detail * k);
/** Haut für Hände, Arme und Hals passend zum Gesicht */
export const fleshOf = (p: Person, own = 0.45): Paint => ({ c: p.tone, c2: blend(p.tone, p.deep, 0.35), raw: true, noise: 0.05, stipple: true, ao: false, glow: own });
/** Stoff in unverändertem Farbton: bleibt im Spielbild als klare Fläche stehen */
export const dye = (c: string, c2?: string, o: Partial<Paint> = {}): Paint => ({ c, ...(c2 ? { c2 } : {}), raw: true, noise: 0.16, ...o });
/** Metall in unverändertem Farbton */
export const plateOf = (c: string, c2?: string, o: Partial<Paint> = {}): Paint => metal(c, c2, { raw: true, metal: 0.45, noise: 0.12, ...o });
/** Haar: matt, mit etwas Eigenhelle, damit es im Gegenlicht nicht zu Schwarz zuläuft */
export const hairOf = (c: string, c2?: string): Paint => ({ c, ...(c2 ? { c2 } : {}), raw: true, noise: 0.2, ao: false, glow: 0.16 });

/** Punkt am Kopf in Modellmaßen: Azimut ab vorn Richtung +X, Höhe und Abstand in Kopfmaßen */
export function headPoint(s: Sculpt, o: FineFace) { const { around } = skull(o.child ?? 0, o.build), c = s.rig.at('head'), H = s.rig.body.head; return (az: number, y: number, g = 0): V3 => { const p = around(az, y, g); return [c[0] + p[0] * H, c[1] + p[1] * H, c[2] + p[2] * H]; }; }
/** Punkt auf der Gesichtsfläche */
export function facePoint(s: Sculpt, o: FineFace) { const f = skull(o.child ?? 0, o.build).front, c = s.rig.at('head'), H = s.rig.body.head; return (x: number, y: number, up = 0): V3 => [c[0] + x * H, c[1] + y * H, c[2] + (f(x, y) + up) * H]; }

/** Kopf samt Hals, Ohren und Falten. Vorher `faceBones(rig)` aufrufen. */
export function person(s: Sculpt, o: Person) {
  const H = s.rig.body.head, c = s.rig.at('head'), age = o.age ?? 0, at = facePoint(s, o), W = skull(o.child ?? 0, o.build).wide(0.45), P = (x: number, y: number, z: number): V3 => [c[0] + x * H, c[1] + y * H, c[2] + z * H];
  throat(s, fleshOf(o), o.throat ?? 1); fineFace(s, { lean: true, ...o });
  const line = (k: number): Paint => ({ c: blend(o.deep, INK.c as string, k), raw: true, noise: 0, ao: false, glow: 0.25 });
  const crease = (pts: [number, number][], w: number, k: number) => s.both(() => s.tube(pts.map(([x, y]) => at(x, y, 0.004)), (t) => H * w * Math.max(0.15, Math.sin(PI * (0.08 + t * 0.84))), line(k), { skin: 'head', seg: 4, steps: Math.max(2, pts.length + 1), noOcc: true, line: false }));
  if (age > 0.2) { crease([[0.072, 0.31], [0.118, 0.265], [0.142, 0.205]], 0.007 * age, 0.3); s.fine(() => { crease([[0.1, 0.425], [0.17, 0.405], [0.235, 0.43]], 0.005 * age, 0.15); crease([[0.262, 0.49], [0.292, 0.505]], 0.005 * age, 0.2); crease([[0.262, 0.47], [0.29, 0.455]], 0.005 * age, 0.2); }); }
  if (age > 0.5) { crease([[0.02, 0.57], [0.024, 0.615]], 0.006 * age, 0.35); for (const y of [0.69, 0.75]) s.tube([-0.17, -0.06, 0.05, 0.16].map((x, i) => at(x, y + (i % 2 ? 0.008 : 0), 0.003)), (t) => H * 0.006 * age * Math.max(0.15, Math.sin(PI * t)), line(0.2), { skin: 'head', seg: 4, steps: 5, noOcc: true, line: false }); }
  if (o.stubble) s.later(() => { // Bartschatten: getönte Fläche knapp über Kinn und Kiefer
    const pa: Paint = { c: blend(o.tone, o.brow, 0.42 * o.stubble!), raw: true, noise: 0.3, stipple: true, ao: false, glow: 0.4 }, part = s.begin({ skin: 'x_jaw', noOcc: true, line: false, crease: 80 }), n = 10, m = 4, id: number[][] = [];
    for (let j = 0; j <= m; j++) id.push(Array.from({ length: n + 1 }, (_, i) => { const x = (i / n) * 2 - 1, y = lerp(0.03 + 0.12 * Math.abs(x) ** 2, 0.155 + 0.16 * Math.abs(x) ** 1.5, j / m), w = skull(o.child ?? 0, o.build).wide(y) * 0.93; return s.vert(at(x * w, y, 0.004), pa, 'x_jaw', i / n, j / m); })); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) s.quad(id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!); s.end(part); });
  if (o.ears !== false) s.both(() => { const ear: Paint = { ...fleshOf(o, 0.45), c: blend(o.tone, o.warm, 0.45) };
    s.loft([{ p: P(W * 0.97, 0.3, -0.02), r: [0.02 * H, 0.03 * H] }, { p: P(W * 1.05, 0.37, -0.03), r: [0.03 * H, 0.054 * H] }, { p: P(W * 1.13, 0.47, -0.06), r: [0.026 * H, 0.07 * H] }, { p: P(W * 1.14, 0.55, -0.08), r: [0.02 * H, 0.055 * H] }, { p: P(W * 1.07, 0.59, -0.07), r: [0.01 * H, 0.02 * H] }], ear, { skin: 'head', seg: 8, caps: true, noOcc: true, crease: 70 });
    s.fine(() => s.tube([P(W * 1.09, 0.35, 0.012), P(W * 1.165, 0.44, 0.0), P(W * 1.165, 0.54, -0.045), P(W * 1.12, 0.52, -0.02), P(W * 1.12, 0.42, -0.005)], 0.007 * H, line(0.3), { skin: 'head', seg: 4, steps: 7, noOcc: true, line: false })); });
}
/** Feine Linie auf dem Gesicht: Narbe, Bemalung */
export function mark(s: Sculpt, o: FineFace, pts: [number, number][], w: number, p: Paint, up = 0.006) { const at = facePoint(s, o), H = s.rig.body.head; s.tube(pts.map(([x, y]) => at(x, y, up)), (t) => H * w * Math.max(0.2, Math.sin(PI * (0.06 + 0.88 * t))), p, { skin: 'head', seg: 4, steps: pts.length + 2, noOcc: true, line: false }); }

export interface HairShellOpt {
  /** Haaransatz je Azimut (Betrag, 0 = Stirnmitte, π = Nacken) */ line: (az: number) => number;
  /** Auftrag in Kopfmaßen */ grow?: number; /** zusätzliches Volumen */ vol?: (az: number, y: number) => number;
  /** Zahl der Strähnen rundum, Tiefe der Riefen */ n?: number; rib?: number; nu?: number; nv?: number; /** Scheitel seitlich versetzt (Azimut) */ part?: number; skin?: Skin;
}
/** Haarschale vom Wirbel bis zum Haaransatz: Strähnen als Riefen, dunkle Täler, am Rand anliegend. */
export function hairShell(s: Sculpt, o: FineFace, p: Paint, h: HairShellOpt) {
  const at = headPoint(s, o), g = h.grow ?? 0.05, n = h.n ?? 11, rib = h.rib ?? 0.02, c = s.rig.at('head'), H = s.rig.body.head, top = c[2] - 0.03 * H;
  const wave = (a: number, v: number) => 0.62 * Math.sin(a * n + v * 1.6) + 0.38 * Math.sin(a * n * 1.9 + 1.3 - v * 2);
  s.cloth((u, v) => { const a = u * 2 * PI - PI, b = Math.abs(a), y = lerp(1, h.line(b), v ** 0.85), up = Math.min(1, v * 4), k = g * (1 - 0.72 * v ** 7) + (h.vol?.(a, y) ?? 0) + rib * wave(a, v) * up * (1 - 0.6 * v ** 6); const q = at(a, Math.min(0.995, y), k), f = Math.min(1, v * 14); return [c[0] + (q[0] - c[0]) * f, q[1], top + (q[2] - top) * f]; }, p,
    { skin: h.skin ?? 'head', nu: h.nu ?? 30, nv: h.nv ?? 9, from: [0, c[1] + H * 0.5, c[2]], thick: 0.004, crease: 66, hatch: 0.04, shade: (u, v) => 1 + 0.5 * wave(u * 2 * PI - PI, v) * Math.min(1, v * 3) * (rib / 0.02) ** 0.5 - 0.2 * v ** 5 });
}
/** Strähnen über Punkte am Kopf: [Azimut, Höhe, Abstand] */
export function tress(s: Sculpt, o: FineFace, p: Paint, pts: [number, number, number][], r: number, k: { flat?: number; skin?: Skin; steps?: number; root?: number; end?: V3[] } = {}) { const at = headPoint(s, o), H = s.rig.body.head; lock(s, p, [...pts.map(([a, y, g]) => { const q = at(a, Math.max(0.3, y), g); return (y < 0.3 ? [q[0], q[1] + (y - 0.3) * H, q[2]] : q) as V3; }), ...(k.end ?? [])], r * H, { flat: k.flat ?? 0.5, skin: k.skin ?? 'head', steps: k.steps ?? pts.length + (k.end?.length ?? 0) + 3, root: k.root ?? 0.45 }); }

export interface BeardOpt { /** Länge in m an der Kinnmitte */ len: number; /** Strähnen je Reihe */ n?: number; rows?: number; /** Dicke in Kopfmaßen */ r?: number; /** Zusammenlauf zur Spitze 0..1 */ taper?: number; /** Wölbung nach vorn */ belly?: number; /** Backenbart bis zu dieser Höhe */ up?: number; /** Knochen der Spitzen, sonst Kiefer */ skin?: Skin; /** Wellen der Strähnen */ curl?: number }
/** Voller Bart: Grundform am Kiefer und gestaffelte Strähnen, die am Kieferrand entspringen und zur Mitte zusammenlaufen. */
export function fullBeard(s: Sculpt, o: FineFace, p: Paint, b: BeardOpt) {
  const H = s.rig.body.head, at = facePoint(s, o), { wide } = skull(o.child ?? 0, o.build), rows = b.rows ?? 2, r = (b.r ?? 0.115) * H, tp = b.taper ?? 0.5, top = b.up ?? 0.4, bl = b.belly ?? 0.05, sk = b.skin ?? 'x_jaw', cu = b.curl ?? 0.012, pale: Paint = { ...p, c: p.c2 ?? p.c };
  // Ansatz: x −1..1 am Kieferrand entlang, Reihe 0 außen und tief, letzte Reihe unter der Lippe
  const root = (x: number, t: number): V3 => { const X = Math.abs(x), y = lerp(0.05, 0.135, t) + (top - 0.05) * X ** 2.6 * (1 - t * 0.5); return at(Math.sign(x) * Math.min(wide(y) * 0.97, X ** 0.8 * wide(Math.max(0.16, y)) * (1 - t * 0.14)), y, 0.02 + 0.02 * t); };
  s.later(() => { // Grundform schließt die Lücken zwischen den Strähnen
    const part = s.begin({ skin: 'x_jaw', crease: 70 }), n = 10, m = 5, id: number[][] = []; for (let j = 0; j <= m; j++) { const v = j / m; id.push(Array.from({ length: n + 1 }, (_, i) => { const x = (i / n) * 2 - 1, X = Math.abs(x), a = root(x, 1), e = root(x, 0), q: V3 = v < 0.5 ? [lerp(a[0], e[0], v * 2), lerp(a[1], e[1], v * 2), lerp(a[2], e[2], v * 2) + 0.012] : [e[0] * lerp(1, 0.62, v * 2 - 1), e[1] - (v * 2 - 1) * b.len * 0.45 * (1 - X * 0.8), e[2] - (v * 2 - 1) * 0.02 + 0.008]; return s.vert(q, p, 'x_jaw', i / n, v, 0.8); })); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) s.quad(id[j]![i]!, id[j + 1]![i]!, id[j + 1]![i + 1]!, id[j]![i + 1]!); s.end(part); });
  for (let j = 0; j < rows; j++) { const t = rows > 1 ? j / (rows - 1) : 0.5, n = (b.n ?? 9) - (j % 2); for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, X = Math.abs(x), q = root(x, t), z = Math.sin(i * 7.3 + j * 3.1), l = b.len * (1 - 0.62 * X ** 1.5) * (1 - 0.3 * t) * (1 + 0.1 * z), fw = bl * (1 - X * 0.8) + 0.012 * t;
    lock(s, (i + j) % 2 ? p : pale, [q, [q[0] * (1 - tp * 0.15) + cu * z, q[1] - l * 0.35, q[2] + fw * 0.8], [q[0] * (1 - tp * 0.55) - cu * z, q[1] - l * 0.72, q[2] + fw], [q[0] * (1 - tp) + cu * 0.6 * z, q[1] - l, q[2] + fw * 0.6]], r * (1 - X * 0.3), { skin: sk, flat: 0.62, steps: 5, root: 0.6 }); } }
}
/** Schnurrbart: zwei geschwungene Hälften, die den Mundwinkeln folgen. `droop` + = hängend, − = aufgezwirbelt. */
export function moustache(s: Sculpt, o: FineFace, p: Paint, k: { len?: number; r?: number; droop?: number } = {}) {
  const at = facePoint(s, o), H = s.rig.body.head, l = k.len ?? 1, d = k.droop ?? 1, r = k.r ?? 0.05; s.both(() => { const e = at(Math.min(0.2, 0.15 * l), 0.225 - 0.05 * Math.max(0, d), 0.03);
    lock(s, p, [at(0.0, 0.262, 0.012), at(0.05, 0.262, 0.036), at(0.105, 0.243, 0.034), e, [e[0] + 0.05 * H * l, e[1] - 0.11 * H * d * l, e[2] - 0.02 * H]], r * H, { skin: 'x_mouthL', flat: 0.75, steps: 7, root: 0.7 }); });
}
/** Geflochtener Zopf mit klaren Gliedern entlang einer Linie; jedes Glied greift über das nächste. */
export function plait(s: Sculpt, p: Paint, at: (t: number) => V3, r: number, sk: Skin, o: { n?: number; tie?: Paint; tuft?: number } = {}) {
  const n = o.n ?? 9; for (let i = 0; i < n; i++) { const q = r * (1 - (i / n) * 0.35); for (const g of [1, -1]) { const a = at((i + (g > 0 ? 0 : 0.5)) / (n + 1)), b = at(Math.min(1, (i + 1.35 + (g > 0 ? 0 : 0.5)) / (n + 1))); lock(s, p, [[a[0] + g * q * 0.72, a[1], a[2] + q * 0.1], [(a[0] + b[0]) / 2 + g * q * 0.5, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2 + q * 0.32 * Math.sign(a[2] || 1)], [b[0] - g * q * 0.2, b[1], b[2]]], q * 0.86, { skin: sk, flat: 0.75, steps: 4, root: 0.7 }); } }
  const a = at(n / (n + 1)), b = at(1); if (o.tie) s.loft([[0, 0.5], [0.15, 0.75], [0.85, 0.75], [1, 0.5]].map(([k, e]) => ({ p: [lerp(a[0], b[0], k! * 0.5), lerp(a[1], b[1], k! * 0.5), lerp(a[2], b[2], k! * 0.5)] as V3, r: r * e! })), o.tie, { skin: sk, seg: 7, crease: 30, caps: true, noOcc: true });
  for (const x of [-0.5, 0, 0.5]) lock(s, p, [b, [b[0] + x * r * 0.9, b[1] - (o.tuft ?? 0.06) * 0.5, b[2]], [b[0] + x * r * 0.5, b[1] - (o.tuft ?? 0.06), b[2]]], r * 0.5, { skin: sk, steps: 3 });
}

export interface Temper { /** Zeitversatz, damit nicht alle zugleich blinzeln */ seed: number; /** Grundlächeln und wie weit es aufhellt */ smile?: number; beam?: number; lids?: number; brows?: number; tilt?: number; /** Lebhaftigkeit des Blicks */ gaze?: number; /** ein Mundwinkel höher, 0,2 = wie bisher */ smirk?: number; /** So viel rückt das Lid je Meter Weg nach vorn, wo das Gesicht nach unten vortritt; nur für `lively` */ lean?: number }
const wave = (x: number) => 0.5 + 0.5 * Math.sin(x * PI * 2);
/** Lebendige Miene ohne eigenen Zustand: Lidschlag, wandernder Blick, Sprechen im Gespräch. In `extra` aufrufen. */
export function live(c: ExtraCtx, m: Temper) {
  if (c.mien) { setMien(c, c.mien); return; } const t = c.t + m.seed * 3.7, talk = c.clip === 'interact', dead = c.clip === 'death' || c.clip === 'downed', g = wave(t * 0.27 + m.seed) - 0.5, joy = c.clip === 'victory' ? 1 : wave(t * 0.19 + m.seed * 0.3) ** 4, face = NOW; face.smirk = m.smirk ?? 0.2;
  if (dead) { face.lids = 1; face.smile = face.talk = face.brows = face.tilt = face.look[0] = face.look[1] = 0; setMien(c, face); return; } const strain = c.act ? 0.5 : 0, cry = c.clip === 'roar' || c.clip === 'shout' ? Math.max(0, Math.sin(Math.min(1, c.u > 1 ? c.u / 3 : c.u) * PI)) : 0;
  face.lids = Math.max(m.lids ?? 0.07, blinkAt(t, 1.3 + m.seed)); face.smile = clamp(talk ? (m.smile ?? 0.2) + 0.2 : lerp(m.smile ?? 0.2, m.beam ?? 0.6, joy) - strain); face.talk = cry ? cry : talk ? Math.max(0, Math.sin(t * 13) * 0.5 + Math.sin(t * 8.3 + 1) * 0.5) * (0.5 + 0.5 * Math.sin(t * 2.1)) : 0;
  face.look[0] = Math.sign(g) * Math.max(0, Math.abs(g) - 0.22) * 1.8 * (m.gaze ?? 1); face.look[1] = 0.15 * Math.sin(t * 0.7); face.brows = (m.brows ?? 0) + (talk ? 0.5 * Math.sin(t * 3.1) : 0.2 * Math.sin(t * 0.6)) - strain; face.tilt = (m.tilt ?? 0) - strain; setMien(c, face);
}
/** Gibt einer fertigen Figur Mimikknochen und eine lebendige Miene, für Gesichter, die in der Modelldatei gezeichnet sind (tools/modelle/gesicht.mjs). Hat sie schon eine, bleibt alles, wie es ist. */
export const lively = (m: FigureModel, o: Temper): FigureModel => (m.rig.has('x_lid') ? m : enliven(m, o));
/** Hängt die Miene an, auch wenn der Kopf seine Mimikknochen beim Zeichnen schon bekam (parts/livevisage.ts) */
function enliven(m: FigureModel, o: Temper): FigureModel {
  if (!m.rig.has('x_lid')) faceBones(m.rig); if (o.lean) m.rig.lidLean = o.lean; const own = m.extra; m.extra = (c) => { own?.(c); live(c, o); }; return m;
}
/** Ganzer Bauplan mit Miene */
export const tempered = <A extends unknown[]>(build: (...a: A) => FigureModel, o: Temper) => (...a: A): FigureModel => enliven(build(...a), o);
/** wird je Bild überschrieben, damit nichts angelegt wird */
const NOW = { smirk: 0.2, lids: 0, smile: 0, talk: 0, brows: 0, tilt: 0, look: [0, 0] as [number, number] };
