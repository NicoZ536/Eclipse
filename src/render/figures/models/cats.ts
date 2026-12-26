/**
 * Kuschel und Gizmo, die zwei Kater der Zuflucht. Jeder hat seinen eigenen Leib als fertiges Netz mit eigenem Gerüst (cats_skin.ts): Kuschel groß und schlank, mit spitzen Ohren und Eckzähnchen über der Lippe; Gizmo kleiner, aber massig, mit rosa Nase.
 * Augen, Zunge und Schnurrhaare: cats_head.ts, Fellzeichnung: cats_coat.ts, Haltungen: cats_rows.ts, Bewegung: cats_pose.ts. Maße in wirklichen Metern, `size` bringt sie auf Spielgröße.
 */
import { HERO, Rig, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { FigureModel } from '../model';
import { gizmoCoat, gizmoFlush, kuschelCoat, type Coat } from './cats_coat';
import { catHead } from './cats_head';
import { GIZMO_MESH } from './cats_mesh_gizmo';
import { KUSCHEL_MESH } from './cats_mesh_kuschel';
import type { CatPose } from './cats_mood';
import { catFrame } from './cats_pose';
import { GIZMO_POSES, KUSCHEL_POSES, type Row } from './cats_rows';
import { drawHide, EAR, frameOf, GUM, LID, MOUTH, TAIL, type CatFrame, type CatMesh, type SkinPoint } from './cats_skin';

export interface CatBuild {
  key: string; mesh: CatMesh; poses: Record<CatPose, Row>; coat: Coat; /** so stark schimmert rosa Haut durchs weiße Fell, 0..1 */ flush?: Coat; /** Farbe heller Haare in der Ohrmuschel */ tuft?: string; /** Fell, weißes Fell, Ohrinneres, Lidrand, Ballen, Iris */ fur: string; white: string; ear: string; rim: string; sole: string; iris: string;
  /** Nasenspiegel: Farbe, Mitte (y, z) und halbe Ausdehnung */ nose: { c: string; y: number; z: number; r: V3; /** eigenes Teil statt gemalter Fläche: Oberkante, Höhe, halbe Breite, m */ leather?: { top: number; h: number; w: number } }; /** Pupille: halbe Breite und Höhe, m */ pupil: readonly [number, number]; /** so weit stehen die Pupillen geradeaus nach außen, rad */ splay: number; fangs: boolean;
  /** Zusätzliche Breite des Leibs gegen einen schlanken Kater, m */ full: number; /** 1 = schwerer Leib, der mehr nachfedert */ heavy: number; size: number; /** wie stark die Form im Fell hell und dunkel absetzt */ relief: number;
}
export const BUILD: Record<'kuschel' | 'gizmo', CatBuild> = {
  kuschel: { key: 'npc_cat_kuschel', mesh: KUSCHEL_MESH, poses: KUSCHEL_POSES, coat: kuschelCoat, fur: '#292930', white: '#e6ecf8', ear: '#51484a', rim: '#17131c', sole: '#4c4046', iris: '#bfc88c', nose: { c: '#2b2b31', y: 0.3105, z: 0.262, r: [0.0095, 0.0062, 0.012] }, pupil: [0.0036, 0.0074], splay: 0.2, fangs: true, full: 0, heavy: 0, size: 2.05, relief: 0.45 },
  gizmo: { key: 'npc_cat_gizmo', mesh: GIZMO_MESH, poses: GIZMO_POSES, coat: gizmoCoat, flush: gizmoFlush, fur: '#5b5b63', white: '#e6ecf8', ear: '#6d666c', tuft: '#958f98', rim: '#17151b', sole: '#dba39a', iris: '#a9bd9c', nose: { c: '#dba6a8', y: 0.2687, z: 0.253, r: [0.0098, 0.0062, 0.012], leather: { top: 0.2734, h: 0.0104, w: 0.0074 } }, pupil: [0.0047, 0.0076], splay: 0.2, fangs: false, full: 0, heavy: 1, size: 1.75, relief: 0.4 },
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp01 = (x: number) => Math.min(1, Math.max(0, x)), smooth = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
export const shade = (c: string, f: number) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('');

const blend = (a: string, b: string, t: number) => '#' + [1, 3, 5].map((i) => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), t)).toString(16).padStart(2, '0')).join('');

/** Mischfarben zwischen Fell und Weiß in Stufen, dazu Helligkeit nach der Form (−1 abgewandt … 1 dem Licht zu): Nur so liest man die Kopfform auch im schwarzen Fell */
export type Tone = (w: number, light?: number) => Paint;
function tones(dark: string, white: string, relief: number): Tone {
  // Gemischt wird im linearen Licht, so rechnet auch die Grafikkarte zwischen den Netzpunkten; nur dann findet sie die beiden Farben am Rand wieder
  const lin = (v: number) => (v / 255) ** 2.2, hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), a = hex(dark), b = hex(white), N = 16, L = 5, list: Paint[] = [];
  for (let l = -L; l <= L; l++) for (let i = 0; i <= N; i++) { const q = l / L, f = 1 + relief * (q > 0 ? q : q * 0.6), g = 1 + 0.12 * Math.min(0, q); list.push({ c: '#' + a.map((v, k) => Math.min(255, Math.round(255 * lerp(lin(v * f), lin(b[k]! * g), i / N) ** (1 / 2.2))).toString(16).padStart(2, '0')).join(''), raw: true, face: true, pelt: true, metal: i / N, noise: 0.12 }); }
  return (w, light = 0) => list[(Math.round(Math.min(1, Math.max(-1, light)) * L) + L) * (N + 1) + Math.round(clamp01(w) * N)]!;
}
export type Fn = (u: number, v: number) => V3;
interface SurfOpt { nu: number; nv: number; paint: (p: V3, u: number, v: number) => Paint; skin: Skin; from: V3; line?: boolean; noOcc?: boolean }
/** Fläche, deren Farbe sich von Punkt zu Punkt ändert */
export function surf(s: Sculpt, fn: Fn, o: SurfOpt) {
  s.later(() => {
    const part = s.begin({ skin: o.skin, crease: 75, ...(o.line !== undefined ? { line: o.line } : {}), ...(o.noOcc ? { noOcc: true } : {}) }), { nu, nv } = o, e = 0.03, P = fn(0.5, 0.5), A = fn(0.5 + e, 0.5), B = fn(0.5, 0.5 + e), a = A.map((v, i) => v - P[i]!), b = B.map((v, i) => v - P[i]!), d = P.map((v, i) => v - o.from[i]!);
    const out = (a[1]! * b[2]! - a[2]! * b[1]!) * d[0]! + (a[2]! * b[0]! - a[0]! * b[2]!) * d[1]! + (a[0]! * b[1]! - a[1]! * b[0]!) * d[2]! > 0, rows: number[][] = [];
    for (let j = 0; j <= nv; j++) { const row: number[] = []; for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = fn(u, v); row.push(s.vert(p, o.paint(p, u, v), o.skin, u, v, 1, [u * 0.3, v * 0.3, 0.1])); } rows.push(row); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = rows[j]![i]!, B = rows[j]![i + 1]!, C = rows[j + 1]![i + 1]!, D = rows[j + 1]![i]!; if (out) s.quad(A, B, C, D); else s.quad(A, D, C, B); }
    s.end(part);
  });
}

function skeleton(C: CatFrame): Rig {
  const rig = new Rig({ ...HERO, hipH: 0.235, legU: 0.1, legL: 0.1 }, 'quad'), side = (p: V3, m: number): V3 => [m * p[0], p[1], p[2]];
  rig.bone('hips', null, C.hips); rig.bone('spine', 'hips', C.spine); rig.bone('chest', 'spine', C.chest); rig.bone('neck', 'chest', C.neck); rig.bone('neck2', 'neck', C.neck2); rig.bone('head', 'neck2', C.head); rig.bone('jaw', 'head', C.jaw);
  for (const [nm, front, m] of [['frontL', 1, 1], ['frontR', 1, -1], ['backL', 0, 1], ['backR', 0, -1]] as const) { const L = front ? C.front : C.back; rig.bone(nm + 'U', front ? 'chest' : 'hips', side(L.root, m)); rig.bone(nm + 'M', nm + 'U', side(L.mid, m)); rig.bone(nm + 'F', nm + 'M', side(L.ankle, m)); }
  rig.bone('x_loin', 'hips', C.loin); rig.bone('x_belly', 'spine', C.belly);
  for (const [S, m] of [['L', 1], ['R', -1]] as const) { rig.bone('x_blade' + S, 'chest', side(C.blade, m)); rig.bone('x_toe' + S, 'back' + S + 'F', side(C.back.ball, m)); rig.bone('x_hand' + S, 'front' + S + 'F', side(C.front.ball, m)); }
  for (let i = 0; i < TAIL; i++) rig.bone('x_tail' + i, i ? 'x_tail' + (i - 1) : 'hips', C.tail.at[i]!);
  return rig;
}

function cat(b: CatBuild, detail: number): FigureModel {
  const C = frameOf(b.mesh, b.poses, b.splay), rig = skeleton(C), s = new Sculpt(rig, detail), fine = detail > 0.85, d = (n: number, min = 6) => Math.max(min, Math.round(n * (fine ? 1 : 0.62))), mix = tones(b.fur, b.white, b.relief), blush = b.flush ? [0.2, 0.4, 0.6, 0.8, 1].map((q) => tones(b.fur, blend(b.white, '#e3a6a6', q * 0.52), b.relief)) : [], flat = (c: string, o: Partial<Paint> = {}): Paint => ({ c, raw: true, noise: 0.04, ...o });
  catHead(rig, s, b, C, mix, d, fine);
  const RIM = flat(b.rim), GUMS = flat('#8e4b50', { ao: false }), THROAT = flat('#4a1d26', { ao: false }), SHELL = Array.from({ length: 9 }, (_, i) => flat(shade(b.ear, lerp(0.5, 1.2, i / 8)), { face: true, noise: 0.08 })), SOLE = flat(b.sole, { ao: false }), NOSE = flat(b.nose.c, { noise: 0.05 }), NOSTRIL = flat(shade(b.nose.c, 0.55), { noise: 0.05 });
  const paint = ({ p, normal: n, mark }: SkinPoint): Paint => {
    const [x, y, z] = p, light = ((n[1] * 0.66 + n[2] * 0.62) - 0.42) * 1.33;
    if (mark === LID) return RIM; if (mark === GUM) return GUMS; if (mark === MOUTH) return THROAT; if (mark === EAR) return SHELL[Math.round(clamp01(0.5 + 0.5 * light) * 8)]!;
    if (y < 0.005 && n[1] < -0.8) return SOLE;
    const N = b.nose, q = Math.hypot(x / N.r[0], (y - N.y) / N.r[1], (z - N.z) / N.r[2]); if (q < 1 && !N.leather) return n[1] < -0.35 ? NOSTRIL : NOSE;
    const w = b.coat(x, y, z), rosy = w > 0.99 && b.flush ? Math.round(b.flush(x, y, z) * blush.length) : 0; return (rosy ? blush[rosy - 1]! : mix)(w, light);
  };
  const eyes = C.eye.at[1], muzzle = b.mesh.lip[0]!;
  /** Haarstrich als Lage für die Fellzeichnung [längs, quer]: Am Kopf strahlt er vom Maul nach hinten, am Rumpf läuft er von vorn nach hinten und rund um den Leib, an Brust und Beinen abwärts. Wo zwei Bereiche ineinander übergehen, zählen beide gleich, sonst wirbelt das Fell */
  const onHead = (p: V3): [number, number] => { const dy = p[1] - muzzle[1]! + 0.012, dz = muzzle[2]! + 0.02 - p[2], back = Math.sqrt(p[0] * p[0] + dy * dy + dz * dz); /* zum Hals hin so breit wie am Rumpf, sonst heben sich beide Lagen im Übergang auf */ return [back, Math.atan2(p[0], dy + 0.02 * smooth((eyes - p[1]) / 0.03 + 0.5)) * lerp(0.036, 0.065, smooth((back - 0.06) / 0.06))]; };
  const onBody = (p: V3): [number, number] => { // Zur Brust hin kippt die Achse, um die sich das Fell legt, vom Rücken in den Hals
    const lean = 0.8 * smooth((p[2] - 0.06) / 0.07), up = (p[1] - 0.18) * Math.cos(lean) - (p[2] - 0.075) * Math.sin(lean); return [p[2] * Math.cos(lean) - p[1] * lerp(0.4, 1, Math.min(1, lean / 0.8)), Math.atan2(p[0], up) * 0.065];
  };
  /** Quer um das Bein; vorn schließt es an die Brust an, wo die Lage von der Mitte nach außen abnimmt */
  const onLeg = (p: V3): [number, number] => { const front = smooth(p[2] / 0.06), out = Math.abs(p[0]); return [-p[1], Math.sign(p[0]) * (lerp(0.13 + out * 0.5, Math.PI * 0.065 - out, front) + (p[2] - lerp(-0.08, 0.13, front)) * 0.8)]; };
  const nape: V3 = [0.045, C.head[1], C.head[2]], joint = onBody(nape)[0] - onHead(nape)[0];
  const strand = (p: V3): V3 => {
    const face = smooth((p[2] - C.head[2]) / 0.04 + 0.5) * smooth((p[1] - C.head[1]) / 0.03 + 1.6), low = smooth((0.15 - p[1]) / 0.06 + 0.5), h = onHead(p), b = onBody(p), l = onLeg(p);
    return [lerp(lerp(b[0], l[0], low), h[0] + joint, face), lerp(lerp(b[1], l[1], low), h[1], face), 0.1];
  };
  s.later(() => drawHide(s, b.mesh, fine, paint, strand));
  const F = C.front, B = C.back;
  return {
    key: b.key, geometry: s.finish({ aoReach: 0.06, ao: 0.7, ground: 0 }), rig, style: 'claw', pelt: b.fur, height: 0.46, bound: 0.55, size: b.size, tip: [0, 0, 0.05], wind: 0, opts: { tuck: false },
    quad: { spec: { hipH: 0.235, shH: 0.235, len: 0.26, hipW: 0.036, shW: 0.034, front: [F.u, F.m, F.f], back: [B.u, B.m, B.f], neck: [0, 0.05, 0.05], headOff: [0, 0, 0] }, gallop: 0, heavy: 0 }, extra: catFrame({ frame: C, full: b.full, heavy: b.heavy }),
  };
}
/** Bauplan nach Kennung; `detail` 1 = Nahansicht */
export const kuschel = (detail: number) => cat(BUILD.kuschel, detail);
export const gizmo = (detail: number) => cat(BUILD.gizmo, detail);
