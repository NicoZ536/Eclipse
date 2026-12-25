/**
 * Kuschel und Gizmo, die zwei Kater der Zuflucht. Gleiches Gerüst, zwei Leiber: Kuschel groß, schlank und langbeinig mit glattem, kurzem Fell, spitzen Ohren und Eckzähnchen über der Lippe;
 * Gizmo kleiner, aber massig und flauschig, mit Halskrause, buschigem Schwanz und rosa Nase. Körperform: cats_form.ts, Kopf: cats_head.ts, Fellzeichnung: cats_coat.ts, Haltung und Bewegung: cats_pose.ts.
 * Maße in wirklichen Metern, `size` bringt sie auf Spielgröße.
 */
import { HERO, Rig, type V3 } from '../core/rig';
import { Sculpt, curve, noise3, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { catFrame } from './cats_pose';
import { CAT, tailR } from './cats_rows';
import { bone, drawSkin, egg, join, skinOf, weld, type Field } from './cats_form';
import { catHead } from './cats_head';
import { GIZMO, KUSCHEL, type CatCoat, type Coat } from './cats_coat';

export interface CatBuild {
  key: string; coat: CatCoat; /** Fell oben, weißes Fell, Ohrinneres, Nase */ fur: string; white: string; ear: string; nose: string;
  /** Rumpfteile [Mitte y, Mitte z, halbe Breite, Höhe, Länge, Neigung]: Brustkorb, Vorderbrust, Lende, Becken, Bauch */ trunk: readonly (readonly [number, number, number, number, number, number?])[];
  /** Halsdicke, Beine, Schenkel, Pfoten, Schwanz, Kopfgröße */ neck: number; leg: number; thigh: number; paw: number; tail: number; head: number; /** Kopfform in Kopfmaß: halbe Breite, Höhe von Nase und Scheitel, Backen (Größe, Höhe über der Nase), wie weit das Kinn vorsteht und wie breit sie ist */ skull: { W: number; nose: number; crown: number; jowl: number; cheek: number; chin: number; broad: number; /** Breite des Schädels an den Schläfen gegen die Backen, 1 = gleich breit */ temple: number; /** Umriss von der Seite, je [y, z, …]: Stirn (Mitte, Radien), Kerbe und Nasenspitze (dazwischen der Nasenrücken), Scheitel, Kissen und Schnauze */ form: { brow: [[number, number], V3]; stop: V3; tip: V3; top: [number, number]; snout: [number, number] } }; /** wie bauchig die Ohren sind: 0 = gerade Seiten */ earRound: number; /** Ohr in der Tiefe: innere Ecke, äußere Ecke, Spitze */ earZ: [number, number, number]; /** Augen in Kopfmaß, siehe CAT.eye */ eye: Partial<typeof CAT.eye>; /** Ohr in Kopfmaß: innere Ecke x y, äußere Ecke x y, Spitze x y */ ear3: readonly [number, number, number, number, number, number];
  /** Unterwolle: Höhe der Zotteln in m, 0 = glatt */ fluff: number; fangs: boolean; /** Farbe der Maullinie, des Nasenrückens */ lip: string; bridge: string | null; iris: string; rim: string; /** Pupille: halbe Breite */ pupil: number; size: number; /** wie stark die Form im Fell hell und dunkel absetzt */ relief: number; /** Farbe der Ballen */ sole: string;
}
export const BUILD: Record<'kuschel' | 'gizmo', CatBuild> = {
  kuschel: { key: 'npc_cat_kuschel', coat: KUSCHEL, fur: '#292930', white: '#f2f0ec', ear: '#51484a', nose: '#2b2b31', trunk: [[0.197, 0.05, 0.048, 0.058, 0.082], [0.196, 0.106, 0.041, 0.05, 0.046], [0.209, -0.03, 0.042, 0.045, 0.085], [0.202, -0.1, 0.0505, 0.0475, 0.057, 0.42], [0.19, -0.01, 0.036, 0.042, 0.075]],
    neck: 1.21, leg: 1.02, thigh: 1, paw: 0.9, tail: 0.95, head: 0.92, skull: { W: 0.0467, nose: -0.0162, crown: 0.0424, jowl: 1.02, cheek: 0.0109, chin: 0.002, broad: 1.205, temple: 1.0225, form: { brow: [[0.0132, 0.0158], [0.0239, 0.0243, 0.0268]], stop: [0.0019, 0.0329, 0.009], tip: [-0.0026, 0.0474, 0.0074], top: [-0.0064, 0.0326], snout: [0.0374, 0.0256] } }, earRound: 0.62, earZ: [0.007, -0.0093, 0.0134], eye: { x: 0.0166, y: 0.002, a: 0.0081, b: 0.0058, r: 0.0091, z: 0.0251, out: 0.42 }, ear3: [0.0195, 0.0395, 0.0474, 0.0168, 0.047, 0.0644], fluff: 0, fangs: true, lip: '#262026', bridge: null, iris: '#bfc88c', rim: '#17131c', pupil: 0.0025, size: 2.25, relief: 0.45, sole: '#4c4046' },
  gizmo: { key: 'npc_cat_gizmo', coat: GIZMO, fur: '#514e52', white: '#f2efea', ear: '#8d8080', nose: '#d2a099', trunk: [[0.193, 0.042, 0.071, 0.078, 0.094], [0.195, 0.108, 0.056, 0.064, 0.055], [0.2, -0.035, 0.08, 0.072, 0.092], [0.196, -0.099, 0.076, 0.066, 0.066, 0.35], [0.17, -0.02, 0.06, 0.064, 0.094]],
    neck: 1.3, leg: 1.25, thigh: 1.3, paw: 1.18, tail: 1.4, head: 1.01, skull: { W: 0.0529, nose: -0.0229, crown: 0.0478, jowl: 1.079, cheek: 0.0182, chin: 0.0048, broad: 1.04, temple: 0.9646, form: { brow: [[0.0143, 0.0167], [0.024, 0.0265, 0.0297]], stop: [0.0045, 0.0345, 0.0104], tip: [-0.002, 0.0486, 0.008], top: [-0.0047, 0.0332], snout: [0.0408, 0.0285] } }, earRound: 0.35, earZ: [0.0072, -0.0107, 0.0145], eye: { x: 0.0156, y: 0.0022, a: 0.0091, b: 0.0066, r: 0.0106, z: 0.0239, out: 0.4 }, ear3: [0.0185, 0.042, 0.05, 0.0178, 0.0424, 0.0612], fluff: 0.0045, fangs: false, lip: '#a58480', bridge: '#efd3c8', iris: '#a9b48c', rim: '#17151b', pupil: 0.0028, size: 1.94, relief: 0.4, sole: '#dba39a' },
};
const TAU = Math.PI * 2, lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp01 = (x: number) => Math.min(1, Math.max(0, x)), smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
/** Mischfarbe: t = 0 ganz `a`, 1 ganz `b` */ export const blend = (a: string, b: string, t: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
export const shade = (c: string, f: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');

/** Mischfarben zwischen Fell und Weiß in Stufen, dazu Helligkeit nach der Form (−1 abgewandt … 1 dem Licht zu): Nur so liest man die Kopfform auch im schwarzen Fell */
export type Tone = (w: number, light?: number) => Paint;
function tones(dark: string, white: string, relief: number): Tone {
  // Gemischt wird im linearen Licht, so rechnet auch die Grafikkarte zwischen den Netzpunkten; nur dann findet sie die beiden Farben am Rand wieder
  const lin = (v: number) => (v / 255) ** 2.2, hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), a = hex(dark), b = hex(white), N = 16, L = 5, list: Paint[] = [];
  for (let l = -L; l <= L; l++) for (let i = 0; i <= N; i++) { const q = l / L, f = 1 + relief * (q > 0 ? q : q * 0.6), g = 1 + 0.12 * Math.min(0, q); list.push({ c: '#' + a.map((v, k) => Math.min(255, Math.round(255 * lerp(lin(v * f), lin(b[k]! * g), i / N) ** (1 / 2.2))).toString(16).padStart(2, '0')).join(''), raw: true, face: true, pelt: true, metal: i / N, noise: 0.12 }); }
  return (w, light = 0) => list[(Math.round(Math.min(1, Math.max(-1, light)) * L) + L) * (N + 1) + Math.round(clamp01(w) * N)]!;
}
/** Helligkeit einer Fläche nach ihrer Neigung; `f` ist das Abstandsfeld */
export function lit(f: Field, x: number, y: number, z: number, e: number): number { const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), n = Math.hypot(a, b, c) || 1; return ((b * 0.66 + c * 0.62) / n - 0.42) * 1.9; }
export type Fn = (u: number, v: number) => V3;
interface SurfOpt { nu: number; nv: number; paint: (p: V3, u: number, v: number) => Paint; skin: Skin; from: V3; line?: boolean; noOcc?: boolean; hatch?: number; crease?: number; /** Haarstrich [längs, quer] in Metern */ grain?: (u: number, v: number) => [number, number] }
/** Fläche, deren Farbe sich von Punkt zu Punkt ändert */
export function surf(s: Sculpt, fn: Fn, o: SurfOpt) {
  s.later(() => {
    const part = s.begin({ skin: o.skin, crease: o.crease ?? 75, ...(o.line !== undefined ? { line: o.line } : {}), ...(o.noOcc ? { noOcc: true } : {}) }), { nu, nv } = o, e = 0.03, P = fn(0.5, 0.5), A = fn(0.5 + e, 0.5), B = fn(0.5, 0.5 + e), a = A.map((v, i) => v - P[i]!), b = B.map((v, i) => v - P[i]!), d = P.map((v, i) => v - o.from[i]!);
    const out = (a[1]! * b[2]! - a[2]! * b[1]!) * d[0]! + (a[2]! * b[0]! - a[0]! * b[2]!) * d[1]! + (a[0]! * b[1]! - a[1]! * b[0]!) * d[2]! > 0, rows: number[][] = [];
    for (let j = 0; j <= nv; j++) { const row: number[] = []; for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = fn(u, v); const [along, across] = o.grain?.(u, v) ?? [u * 0.3, v * 0.3]; row.push(s.vert(p, o.paint(p, u, v), o.skin, u, v, 1, [along, across, o.hatch ?? 0.1])); } rows.push(row); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = rows[j]![i]!, B = rows[j]![i + 1]!, C = rows[j + 1]![i + 1]!, D = rows[j + 1]![i]!; if (out) s.quad(A, B, C, D); else s.quad(A, D, C, B); }
    s.end(part);
  });
}


/** Ein Teil des Leibs: Abstandsfeld, Knochen mit Gewichten und seine Fellzeichnung */
interface Piece { f: Field; bones: (x: number, y: number, z: number) => (string | number)[]; coat: Coat; /** wie scharf er sich gegen die Nachbarn absetzt, m */ soft: number }
/** Übergang entlang einer Achse: Knochen der Reihe nach, `at` sind die Mitten der Übergänge */
const ramp = (names: readonly string[], at: readonly number[], w: number) => (t: number): (string | number)[] => { const out: (string | number)[] = []; let left = 1; for (let i = 0; i < names.length; i++) { const k = i < at.length ? smooth((t - at[i]!) / w + 0.5) : 0; out.push(names[i]!, left * (1 - k)); left *= k; } return out; };

function cat(b: CatBuild, detail: number): FigureModel {
  const rig = new Rig({ ...HERO, hipH: 0.235, legU: 0.1, legL: 0.1 }, 'quad'), C = CAT;
  rig.bone('hips', null, C.hips); rig.bone('spine', 'hips', C.spine); rig.bone('chest', 'spine', C.chest); rig.bone('neck', 'chest', C.neck); rig.bone('neck2', 'neck', C.neck2); rig.bone('head', 'neck2', C.head); rig.bone('jaw', 'head', C.jaw);
  for (const [nm, front, m] of [['frontL', 1, 1], ['frontR', 1, -1], ['backL', 0, 1], ['backR', 0, -1]] as const) { const L = front ? C.front : C.back; rig.bone(nm + 'U', front ? 'chest' : 'hips', [m * L.root[0], L.root[1], L.root[2]]); rig.bone(nm + 'M', nm + 'U', [m * L.mid[0], L.mid[1], L.mid[2]]); rig.bone(nm + 'F', nm + 'M', [m * L.ankle[0], L.ankle[1], L.ankle[2]]); }
  rig.bone('x_loin', 'hips', C.loin); rig.bone('x_belly', 'spine', C.belly);
  for (const [S, m] of [['L', 1], ['R', -1]] as const) { rig.bone('x_blade' + S, 'chest', [m * C.blade[0], C.blade[1], C.blade[2]]); rig.bone('x_toe' + S, 'back' + S + 'F', [m * C.back.ball[0], C.back.ball[1], C.back.ball[2]]); rig.bone('x_hand' + S, 'front' + S + 'F', [m * C.front.ball[0], C.front.ball[1], C.front.ball[2]]); }
  for (let i = 0; i < C.tail.n; i++) rig.bone('x_tail' + i, i ? 'x_tail' + (i - 1) : 'hips', [0, C.tail.y, C.tail.z - i * C.tail.len]);
  const s = new Sculpt(rig, detail), fine = detail > 0.85, d = (n: number, min = 6) => Math.max(min, Math.round(n * (fine ? 1 : 0.62))), mix = tones(b.fur, b.white, b.relief), plain = mix(0), coat = b.coat, flat = (c: string, o: Partial<Paint> = {}): Paint => ({ c, raw: true, noise: 0.04, ...o }), INK = flat('#1b1420', { ao: false });
  const head = catHead(rig, s, b, mix, d, fine);

  // ---------------------------------------------------------------- Leib: eine Haut über Rumpf, Hals, Schultern, Schenkeln und Beinen
  const F = C.front, B = C.back, g = b.leg, th = b.thigh, blade = Math.max(...b.trunk.map((t) => t[2])) - 0.048;
  const spine = ramp(['hips', 'x_loin', 'spine', 'chest'], [-0.078, -0.018, 0.045], 0.062), nape = ramp(['chest', 'neck', 'neck2', 'head'], [0.18, 0.5, 0.82], 0.34), N0: V3 = [0, 0.21, 0.096], N1: V3 = [0, 0.257, 0.143], N = b.neck;
  const trunk = b.trunk.map(([y, z, rx, ry, rz, tilt]) => egg([0, y, z], [rx, ry, rz], tilt)), body: Field = (x, y, z) => { let q = trunk[0]!(x, y, z); for (let i = 1; i < trunk.length; i++) q = join(q, trunk[i]!(x, y, z), 0.045); return q; };
  const pieces: Piece[] = [
    { f: body, bones: (_x, y, z) => { const sag = 0.75 * smooth((0.185 - y) / 0.05) * smooth((z + 0.115) / 0.05) * smooth((0.06 - z) / 0.05), l = spine(z); if (sag < 0.01) return l; for (let i = 1; i < l.length; i += 2) l[i] = (l[i] as number) * (1 - sag); return [...l, 'x_belly', sag]; }, coat: coat.body, soft: 0.009 },
    { f: bone(N0, N1, 0.048 * lerp(1, N, 0.8), 0.0445 * lerp(1, N, 0.55)), bones: (_x, y, z) => nape(((y - N0[1]) * 0.06 + (z - N0[2]) * 0.06) / 0.0059), coat: coat.body, soft: 0.008 },
  ];
  // Schwanz: Die Wurzel wächst aus dem Kreuz heraus und ist Teil derselben Haut; erst dahinter beginnt der eigentliche Schwanz
  const T = C.tail, tails = Array.from({ length: T.n }, (_, i) => 'x_tail' + i), tailBones = (_x: number, _y: number, z: number): (string | number)[] => { const f = Math.max(0, (T.z - z) / T.len - 0.5), i = Math.min(T.n - 1, Math.floor(f)), q = smooth(Math.min(1, f - i)), j = Math.min(T.n - 1, i + 1), root = smooth((z - T.z + 0.013) / 0.026); return ['hips', root, tails[i]!, (1 - q) * (1 - root), tails[j]!, q * (1 - root)]; };
  const thick = (s: number) => tailR(b.tail, b.fluff > 0, s), STUMP = 0.063, root: Piece = { f: weld(bone([0, T.y - 0.02, T.z + 0.045], [0, T.y - 0.002, T.z - 0.002], thick(0) * 1.9, thick(0) * 1.12), bone([0, T.y - 0.002, T.z - 0.002], [0, T.y, T.z - STUMP], thick(0) * 1.12, thick(STUMP) * 0.93), 0.012), bones: tailBones, coat: () => 0, soft: 0.006 };
  // Halsfell: Es wächst in Kopfbreite aus der Schulter heraus und legt sich hinter Ohren, Backen und Kiefer an den Schädel an, dort verschwindet es unter dem Gesichtsfell
  const hood: Piece = { f: (x, y, z) => { if (z < 0.08) return 0.08; const p = head.inv([x, y, z]), edge = lerp(0.01, -0.026, clamp01((p[1] + 0.032) / 0.05)); return head.solid(x, y, z) - lerp(-0.007, 0.0034, smooth((edge - p[2]) / 0.026 + 0.5)); }, bones: () => ['head', 1], coat: head.coat, soft: 0.006 };
  // Widerrist und Schulterblätter: beim Gehen schieben sie sich unter dem Fell
  const limb = (m: 1 | -1): Piece[] => {
    const S = m > 0 ? 'L' : 'R', X = (f: Field): Field => (x, y, z) => f(x * m, y, z), only = (n: string) => () => [n, 1], P = (a: V3, dx = 0): V3 => [a[0] + dx, a[1], a[2]], w = blade * 0.75;
    return [
      { f: X(egg([0.029 + w, 0.212, 0.095], [0.0175, 0.047, 0.031], -0.55)), bones: only('x_blade' + S), coat: coat.body, soft: 0.007 },
      { f: X(weld(egg([0.034 + w * 0.8, 0.172, 0.118], [0.0205 * g, 0.034, 0.027 * g], 0.5), bone(P(F.root, w * 0.6), P(F.mid, w * 0.25), 0.021 * g, 0.0165 * g), 0.02)), bones: only('front' + S + 'U'), coat: coat.front, soft: 0.01 },
      { f: X(weld(bone(P(F.mid, w * 0.25), F.ankle, 0.0168 * g, 0.0108 * g), egg([F.mid[0] + w * 0.2, F.mid[1] - 0.018, F.mid[2] + 0.002], [0.0145 * g, 0.028, 0.0175 * g]), 0.015)), bones: only('front' + S + 'M'), coat: coat.front, soft: 0.005 },
      { f: X(bone(F.ankle, [F.ball[0], F.ball[1] + 0.004, F.ball[2] - 0.004], 0.0112 * g, 0.0112 * g)), bones: only('front' + S + 'F'), coat: coat.front, soft: 0.005 },
      { f: X(weld(egg([0.034 + w * 0.85, 0.168, -0.09], [0.0245 * th, 0.044 * lerp(1, th, 0.6), 0.041 * lerp(1, th, 0.7)], 0.45), bone([lerp(B.root[0], B.mid[0], 0.35) + w * 0.65, lerp(B.root[1], B.mid[1], 0.35), lerp(B.root[2], B.mid[2], 0.35)], P(B.mid, w * 0.6), 0.029 * lerp(1, th, 0.6), 0.0215 * lerp(1, th, 0.7)), 0.02)), bones: only('back' + S + 'U'), coat: coat.back, soft: 0.01 },
      { f: X(weld(bone(P(B.mid, w * 0.6), B.ankle, 0.0205 * g, 0.0098 * g), bone(P(B.mid, w * 0.6), [B.ankle[0], B.ankle[1] + 0.012, B.ankle[2] - 0.001], 0.012 * g, 0.0085 * g), 0.012)), bones: only('back' + S + 'M'), coat: coat.back, soft: 0.005 },
      { f: X(bone([B.ankle[0], B.ankle[1], B.ankle[2] - 0.002], B.ball, 0.0104 * g, 0.0112 * g)), bones: only('back' + S + 'F'), coat: coat.back, soft: 0.005 },
    ];
  }, left = limb(1), right = limb(-1); pieces.push(...left);
  const wool = b.fluff ? (x: number, y: number, z: number) => { const low = clamp01((0.075 - y) / 0.03), a = noise3(x * 70 + 5, y * 34, z * 34) - 0.5, c = noise3(x * 150 + 9, y * 62, z * 62) - 0.5; return (a * 1.5 + c * 0.9) * b.fluff * (1 - low); } : null;
  // Das Fell legt sich über die Fugen: große Teile gehen breit ineinander über, Gelenke eng
  const K = [0.02, 0.032, 0.026, 0.032, 0.012, 0.012, 0.03, 0.014, 0.012], whole: Field = (x, y, z) => { const a = Math.abs(x); let q = pieces[0]!.f(a, y, z); for (let i = 1; i < 9; i++) q = join(q, pieces[i]!.f(a, y, z), K[i]!); if (z < T.z + 0.09) q = join(q, root.f(a, y, z), 0.034); else if (z > 0.08) q = join(q, hood.f(a, y, z), 0.03); return q; }, coated: Field = wool ? (x, y, z) => whole(x, y, z) - wool(x, y, z) : whole;
  const core = [pieces[0]!, pieces[1]!, root, hood], one = (i: number, side: Piece[]) => core[i] ?? side[i - core.length]!, near = (x: number, y: number, z: number, side: Piece[]): number[] => { const l = [...core, ...side].map((p) => p.f(x, y, z)), m = Math.min(...l); return l.map((v, i) => Math.exp((m - v) / one(i, side).soft)); };
  const hide: Skin = (x, y, z) => { const side = x < 0 ? right : left, e = near(x, y, z, side), sum = new Map<string, number>(); for (let i = 0; i < e.length; i++) if (e[i]! > 0.03) { const l = one(i, side).bones(x, y, z); for (let k = 0; k < l.length; k += 2) if ((l[k + 1] as number) > 0.01) sum.set(l[k] as string, (sum.get(l[k] as string) ?? 0) + e[i]! * (l[k + 1] as number)); } return [...sum].flat(); };
  const dye = (x: number, y: number, z: number) => { const side = x < 0 ? right : left, e = near(x, y, z, side); let a = 0, n = 0; for (let i = 0; i < e.length; i++) if (e[i]! > 0.03) { a += e[i]! * one(i, side).coat(x, y, z); n += e[i]!; } return smooth((a / n - 0.5) * 1.5 + 0.5); };
  /** Haarstrich als Lage für die Fellzeichnung [längs, quer]: am Rumpf von vorn nach hinten und rund um den Leib, an Brust und Beinen abwärts */
  const strand = (p: V3): V3 => {
    const low = smooth((0.15 - p[1]) / 0.06 + 0.5), lean = 1.35 * smooth((p[2] - 0.08) / 0.05), up = (p[1] - 0.18) * Math.cos(lean) - (p[2] - 0.075) * Math.sin(lean); // Zur Brust hin kippt die Achse, um die sich das Fell legt, vom Rücken in den Hals
    return [lerp(p[2] * Math.cos(lean) - p[1] * lerp(0.4, 1, Math.sin(lean)), -p[1], low), lerp(Math.atan2(p[0], up) * 0.065, p[2] * 0.8 + p[0] * 0.5, low), 0.1];
  };
  const net = (f: Field, lo: V3, hi: V3, h: number, skin: Skin, hue: (x: number, y: number, z: number) => number, calm = f, line = true) => s.later(function* () {
    const m = yield* skinOf(f, lo, hi, h), part = s.begin({ skin, crease: 120, line }); yield* drawSkin(m, (p) => s.vert(p, mix(hue(p[0], p[1], p[2]), lit(calm, p[0], p[1], p[2], 0.004) * 0.7), skin, 0, 0, 1, strand(p)), (p) => hue(p[0], p[1], p[2]), (a, c, e, f2) => s.quad(a, c, e, f2), 1); s.end(part);
  } as () => Generator<void, void, void>);
  net(coated, [-0.118, 0.004, T.z - STUMP - 0.03], [0.118, 0.33, 0.215], fine ? 0.0077 : 0.0112, hide, dye, whole); // Licht und Schatten ohne die Zotteln, sonst wirkt das Fell marmoriert

  // ---------------------------------------------------------------- Pfoten: Ballen, vier Zehen und die Fessel, die im Bein verschwindet
  for (const m of [1, -1] as const) for (const [nm, L, hue] of [['front', F, coat.front], ['back', B, coat.back]] as const) {
    const S = m > 0 ? 'L' : 'R', o: V3 = [m * L.ball[0], 0, L.ball[2]], k = b.paw * (nm === 'front' ? 1.04 : 0.96), up: V3 = nm === 'front' ? [0, 0.036, -0.0085] : [0, 0.03, -0.0125], pad = egg([0, 0.0125, 0.001], [0.0142, 0.0122, 0.018]), toes = [[-0.0103, 0.0115, 0.0058], [-0.0037, 0.0158, 0.0064], [0.0037, 0.0158, 0.0064], [0.0103, 0.0115, 0.0058]].map(([x, z, r]) => egg([x!, 0.0085, z!], [r!, 0.0084, 0.0088])), shin = bone([0, 0.014, -0.001], up, 0.0113, 0.0104 * g / b.paw);
    const f: Field = (x, y, z) => { const a = x / k, c = y / k, e = z / k; let q = join(pad(a, c, e), shin(a, c, e), 0.008); for (const t of toes) q = join(q, t(a, c, e), 0.0032); return Math.max(q, 0.0006 - c) * k; }, skin: Skin = (_x, y) => { const e = smooth((y - 0.011) / 0.012); return [(nm === 'front' ? 'x_hand' : 'x_toe') + S, 1 - e, nm + S + 'F', e]; };
    net((x, y, z) => f(x - o[0], y, z - o[2]), [o[0] - 0.021 * k, -0.0085, o[2] - 0.027 * k], [o[0] + 0.021 * k, 0.047 * k, o[2] + 0.029 * k], fine ? 0.0031 : 0.0046, skin, hue);
    { const sole = flat(b.sole, { ao: false }), dab = (x: number, z: number, rx: number, rz: number) => surf(s, (u, v) => { const q = u * TAU, r = Math.sin(v * Math.PI / 2); return [o[0] + (x + Math.sin(q) * r * rx) * k, (0.0004 - 0.0009 * Math.cos(v * Math.PI / 2)) * k, o[2] + (z + Math.cos(q) * r * rz) * k]; }, { nu: fine ? 9 : 7, nv: 2, paint: () => sole, skin, from: [o[0] + x * k, 0.01, o[2] + z * k], line: false, noOcc: true });
      dab(0, -0.002, 0.0072, 0.0062); for (const t of [[-0.0098, 0.0105], [-0.0036, 0.0152], [0.0036, 0.0152], [0.0098, 0.0105]] as const) dab(t[0], t[1], 0.0026, 0.0034); } // Ballen, zu sehen im Liegen
    if (fine) for (const e of [-0.007, 0, 0.007]) s.tube([[o[0] + e * k * 0.92, 0.0168 * k, o[2] + 0.0135 * k], [o[0] + e * k, 0.0125 * k, o[2] + (0.0222 - Math.abs(e) * 0.32) * k], [o[0] + e * k * 1.02, 0.0045 * k, o[2] + (0.0232 - Math.abs(e) * 0.32) * k]], 0.00095, INK, { skin, seg: 4, steps: 5, noOcc: true, line: false });
  }

  // ---------------------------------------------------------------- Schwanz
  { const L = T.n * T.len, from = 0.02, hidden = (s: number) => lerp(0.72, 1, smooth((s - from) / (STUMP - from) * 1.15));
    surf(s, (u, v) => { const a = u * TAU, at = from + v * (L - from), r = thick(at) * hidden(at) * (b.fluff ? 1 + 0.16 * (noise3(Math.sin(a) * 3 + 7, Math.cos(a) * 3, ((at + 0.028) / (L + 0.028)) * 26) - 0.5) * 2 : 1); return [Math.sin(a) * r, T.y + Math.cos(a) * r, T.z - at]; }, { nu: d(14), nv: d(46), paint: (p) => mix(0, ((p[1] - T.y) / (Math.hypot(p[0], p[1] - T.y) || 1) * 0.66 - 0.42) * 1.9 * 0.7), skin: tailBones, from: [0, T.y, T.z - L / 2] }); }
  if (fine) fringe(s, mix, b, coated, hide, dye);
  return {
    key: b.key, geometry: s.finish({ aoReach: 0.06, ao: 0.7, ground: 0 }), rig, style: 'claw', pelt: b.fur, height: 0.46, bound: 0.55, size: b.size, tip: [0, 0, 0.05], wind: 0, opts: { tuck: false },
    quad: { spec: { hipH: 0.235, shH: 0.235, len: 0.26, hipW: 0.036, shW: 0.034, front: [F.u, F.m, F.f], back: [B.u, B.m, B.f], neck: [0, 0.05, 0.05], headOff: [0, 0, 0] }, gallop: 0, heavy: 0 }, extra: catFrame({ full: blade, heavy: b.fluff ? 1 : 0, tail: b.tail }),
  };
}

/** Punkt und Umgebung, an denen eine Strähne ihre Farbe abliest */
const NEAR: readonly V3[] = [[0, 0, 0], [0, 0.008, 0], [0, -0.008, 0], [0.007, 0, 0], [-0.007, 0, 0], [0, 0, 0.007], [0, 0, -0.007]];
/** Abstehende Haarbüschel: an Hals, Brust, Rücken und Keulen lösen sie den glatten Umriss auf und zerfransen die Ränder der Flecken. Gizmo trägt sie länger und dichter */
function fringe(s: Sculpt, mix: Tone, b: CatBuild, f: Field, skin: (x: number, y: number, z: number, u: number, v: number) => (string | number)[], hue: (x: number, y: number, z: number) => number) {
  const rnd = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); }, long = b.fluff ? 1.35 : 1;
  /** Haut von der Achse `o` aus in Richtung `d` */ const out = (o: V3, d: V3): V3 => { let r = 0.004; for (let i = 0; i < 40; i++) { const q = f(o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r); if (q > -0.0003) break; r += Math.max(0.0008, -q * 0.7); } return [o[0] + d[0] * r, o[1] + d[1] * r, o[2] + d[2] * r]; };
  const lock = (o: V3, d: V3, flow: V3, l: number, w: number) => {
    /** Punkt der Strähne: der Haut entlang, zur Spitze hin leicht abgehoben */
    const p = out(o, d), whites = NEAR.filter(([x, y, z]) => hue(p[0] + x, p[1] + y, p[2] + z) > 0.5).length; if (whites && whites < NEAR.length) return; // am Rand eines Flecks sähe eine einzelne Strähne wie ein Splitter oder ein Loch aus
    const along = (t: number, up: number): V3 => { const q = p.map((v, k) => v + flow[k]! * l * t - o[k]!), n = Math.hypot(...q), e = q.map((v) => v / n) as V3, r = out(o, e); return r.map((v, k) => v + e[k]! * l * up) as V3; }, bones = skin(...p, 0, 0);
    s.horn([along(-0.15, -0.12), along(0.5, 0.05), along(1, 0.085)], w, { ...mix(whites ? 1 : 0, -0.1), hair: true, metal: 0 }, { skin: () => bones, seg: 3, steps: 3, flat: 0.4, crease: 90, line: false }); // ganz hell oder ganz dunkel: Mischfarben stünden als graue Splitter im Fell
  };
  // Hals: rundum, vom Kiefer hinab zur Brust und zu den Schultern
  for (let i = 0; i < 110; i++) { const t = rnd(i + 1), a = (rnd(i + 50) * 2 - 1) * 2.7, c = Math.cos(a) * Math.SQRT1_2, y = lerp(0.2, 0.262, t), z = lerp(0.098, 0.146, t); lock([0, y, z], [Math.sin(a), -c, c], [Math.sin(a) * 0.15, -0.86, -0.42 * (1 - Math.max(0, c))], (0.011 + 0.009 * rnd(i + 90)) * long, 0.0026 * long); }
  // Rücken, Flanken und Keulen: Das Fell liegt nach hinten
  for (let i = 0; i < 84; i++) { const z = lerp(-0.14, 0.07, rnd(i + 200)), a = (rnd(i + 250) * 2 - 1) * 2.4; lock([0, 0.2, z], [Math.sin(a), Math.cos(a), 0], [0, -0.32, -0.94], (0.008 + 0.005 * rnd(i + 290)) * long, 0.0019 * long); }
}
/** Bauplan nach Kennung; `detail` 1 = Nahansicht */
export const kuschel = (detail: number) => cat(BUILD.kuschel, detail);
export const gizmo = (detail: number) => cat(BUILD.gizmo, detail);
