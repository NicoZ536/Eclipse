/** Ankerträger: Hüne aus der Schleppmannschaft, Tauwerk als Geschirr über dem bloßen, aufgedunsenen Leib, links ein halbes Fass als Schulter. Der Anker liegt auf der rechten Schulter, seine Kette läuft zur linken Faust. Ist er geworfen, spannt sich nur noch die Kette nach vorn. */
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Ring, type Skin } from '../core/sculpt';
import type { ClipSet } from '../anim/clips';
import type { ExtraCtx, FigureModel } from '../model';
import { armFrame, foreFrame, stone } from '../parts/body';
import { skirt, skirtChains } from '../parts/gear';
import { limb, profile, surface } from './enemies_a_util';
import { hand } from './enemies_b_bits';
import { tuck } from './bosses_b_parts';
import { Strand, cord, jar, seen } from './wardens_b_kit';
import { sway } from './enemies_d_glacier';
import { PI, SEA, barnacle, clam, hawser, kelp, lerp, pallid, plank, ramp } from './enemies_e_bits';

const RAW = { raw: true, noise: 0.3 }, HUDE = stone('#71877f', '#93a698', RAW), HUDL = stone('#a9b8a6', '#bfc8b2', RAW), RUST = stone('#6e6153', '#857562', { raw: true, noise: 0.5 });
/** Länge des Ankers vom Ring bis zum Kreuz, Glieder der Kette und ihr Abstand in Ruhe */ const SHANK = 0.98, LINKS = 15, GAP = 0.15;
/** Der Anker ist fort: vom Loslassen des Wurfs bis zum Heranreißen. Dazwischen kann ein Atemzug ohne Handlung liegen. */
interface Load { out: number; idle: number; /** so weit liegt der Anker weg, zuletzt gemeldet */ at: number }
const loads = new WeakMap<object, Load>();
function anchorOut(c: ExtraCtx): number {
  let l = loads.get(c.S); if (!l) loads.set(c.S, (l = { out: 0, idle: 9, at: 4.2 }));
  if (c.act === 'ah_throw') { l.out = ramp(c.u, 1.0, 1.12); l.idle = 0; } else if (c.act === 'ah_drag') { /* Er fliegt so lange zurück wie sein Bild in fx/projectiles.ts (anchor_haul) */ l.out = c.u < 1.02 ? Math.min(1, l.out + c.dt * 6) : Math.max(0, l.out - c.dt / 0.42); l.idle = 0; } else if (c.sig < 20 && c.clip !== 'death') l.out = Math.min(1, l.out + c.dt * 6); else { l.idle += c.dt; if (c.act || c.clip === 'death' || c.sig === 0 || l.idle > 1.2) l.out = Math.max(0, l.out - c.dt * 5); }
  return l.out;
}
const G = { fullBody: true, blend: 0.2 } as const, REST: V3 = [-0.12, 0.62, -0.78];
const CLIPS: ClipSet = {
  // Schlag von oben: der Anker schwingt über das Haupt und reißt den Leib in die Knie
  slam: { o: { ...G, add: jar(0.06) }, k: seen([
    { u: 0.35, hip: [-0.05, -0.2, -0.04], hipR: [0.16, -0.2, 0], spine: [0.14, -0.1, 0], chest: [0.12, -0.14, 0], head: [-0.2, 0.3, 0], R: [-0.4, -0.5, 0.3], dR: [-0.3, 0.4, -0.8], L: [0.3, -0.7, 0.4], fR: [-0.1, 0, -0.14], fL: [0.1, 0, 0.16] },
    { u: 0.72, hip: [0, 0.0, -0.12], hipR: [-0.12, -0.16, 0], spine: [-0.14, -0.1, 0], chest: [-0.2, -0.12, 0], head: [0.2, 0.2, 0], R: [-0.24, 0.8, 0.1], dR: [0, 0.8, -0.6], L: [0.1, 0.66, 0.3], dL: [-0.4, 0.9, 0], fR: [-0.1, 0, -0.2, 0.3], fL: [0.1, 0.06, 0.14, -0.2] },
    { u: 0.93, hip: [0, 0.03, -0.14], hipR: [-0.16, -0.18, 0], spine: [-0.18, -0.1, 0], chest: [-0.28, -0.12, 0], head: [0.26, 0.2, 0], R: [-0.22, 0.88, -0.04], dR: [0, 0.6, -0.8], L: [0.1, 0.72, 0.2], fR: [-0.1, 0, -0.2, 0.4], fL: [0.1, 0.1, 0.2, -0.3] },
    { u: 1.06, hip: [0, -0.32, 0.12], hipR: [0.34, 0.05, 0], spine: [0.32, 0, 0], chest: [0.26, 0, 0], head: [-0.5, 0, 0], R: [-0.1, 0.06, 0.98], dR: [0, -0.42, 1], L: [0.18, 0.0, 0.9], fR: [-0.16, 0, -0.3, 0.55], fL: [0.16, 0, 0.34] },
    { u: 1.4, hip: [0, -0.4, 0.12], hipR: [0.4, 0.06, 0], spine: [0.38, 0, 0], chest: [0.3, 0, 0], head: [-0.6, 0, 0], R: [-0.1, 0.06, 0.98], dR: [0, -0.4, 1], L: [0.2, -0.04, 0.9], fR: [-0.16, 0, -0.3, 0.65], fL: [0.16, 0, 0.34] },
    { u: 2.2, hip: [0, -0.34, 0.06], hipR: [0.32, 0.04, 0], spine: [0.3, 0, 0], chest: [0.22, 0, 0], head: [-0.45, 0, 0], R: [-0.12, -0.1, 0.96], dR: [0, -0.4, 1], L: [0.26, -0.3, 0.8], fR: [-0.14, 0, -0.26, 0.4], fL: [0.14, 0, 0.3] } ]) },
  // Schwung: Anker an kurzer Kette, von rechts hinten flach herum
  sweep: { o: { ...G, strike: true, heft: 0.8, gaze: 0.6 }, k: seen([
    { u: 0.5, hip: [-0.08, -0.2, -0.04], hipR: [0.08, -0.5, 0.05], spine: [0.06, -0.36, 0], chest: [0.02, -0.4, 0.08], head: [0, 0.4, 0], R: [-0.8, -0.3, -0.3], dR: [-0.7, 0, -0.7], L: [0.1, -0.4, 0.7], fR: [-0.12, 0, -0.24, 0, -0.4], fL: [0.12, 0, 0.2] },
    { u: 0.88, hip: [-0.1, -0.24, -0.06], hipR: [0.08, -0.62, 0.06], spine: [0.06, -0.42, 0], chest: [0, -0.5, 0.1], head: [0, 0.4, 0], R: [-0.84, -0.12, -0.42], dR: [-0.5, 0.12, -0.9], L: [0.0, -0.3, 0.76] },
    { u: 1.06, hip: [0.02, -0.28, 0.08], hipR: [0.14, 0.12, 0], spine: [0.14, 0.02, 0], chest: [0.12, 0, 0], head: [-0.25, 0, 0], R: [-0.4, -0.2, 0.88], dR: [0.05, -0.1, 1], L: [0.6, -0.3, 0.2], fR: [-0.12, 0, -0.2, 0.3, -0.2], fL: [0.14, 0, 0.26] },
    { u: 1.4, hip: [0.1, -0.3, 0.1], hipR: [0.16, 0.4, -0.05], spine: [0.16, 0.26, 0], chest: [0.12, 0.34, -0.1], head: [-0.25, 0, 0], R: [0.3, -0.24, 0.84], dR: [0.9, -0.1, 0.3], L: [0.84, -0.3, -0.3], fR: [-0.1, 0, -0.1, 0.5, 0.1], fL: [0.16, 0, 0.24, 0, 0.2] },
    { u: 2.1, hip: [0.08, -0.26, 0.08], hipR: [0.14, 0.32, -0.05], spine: [0.14, 0.2, 0], chest: [0.1, 0.26, -0.08], head: [-0.2, 0, 0], R: [0.2, -0.5, 0.74], dR: [0.7, -0.3, 0.5], L: [0.74, -0.5, -0.25] } ]) },
  // Wurf: er schleudert den Anker aus der Drehung über die Schulter, stolpert nach und steht dann mit leerer Rechter an der Kette
  throw: { o: G, k: seen([
    { u: 0.35, hip: [-0.05, -0.26, -0.04], hipR: [0.2, -0.3, 0], spine: [0.2, -0.2, 0], chest: [0.12, -0.2, 0], head: [-0.2, 0.4, 0], R: [-0.6, -0.7, 0.1], dR: [-0.3, -0.5, -0.7], L: [0.2, -0.5, 0.7], fR: [-0.14, 0, -0.24], fL: [0.12, 0, 0.18] },
    { u: 0.75, hip: [-0.1, -0.16, -0.16], hipR: [-0.06, -0.6, 0.05], spine: [-0.08, -0.36, 0.05], chest: [-0.16, -0.44, 0.08], head: [0.1, 0.9, 0], R: [-0.66, 0.4, -0.4], dR: [-0.3, 0.6, -0.8], L: [-0.05, 0.1, 0.88], fR: [-0.12, 0, -0.3, 0.1], fL: [0.12, 0.1, 0.2, -0.3] },
    { u: 0.94, hip: [-0.1, -0.16, -0.18], hipR: [-0.1, -0.66, 0.05], spine: [-0.1, -0.4, 0.05], chest: [-0.2, -0.5, 0.1], head: [0.14, 1.0, 0], R: [-0.64, 0.5, -0.46], dR: [-0.2, 0.5, -0.9], L: [-0.08, 0.16, 0.9] },
    { u: 1.05, hip: [0.04, -0.24, 0.14], hipR: [0.22, 0.2, 0], spine: [0.24, 0.14, 0], chest: [0.2, 0.16, 0], head: [-0.4, -0.2, 0], R: [-0.14, 0.36, 0.92], dR: [0, 0.2, 1], L: [0.5, -0.4, 0.5], fR: [-0.12, 0, -0.34, 0.6], fL: [0.14, 0, 0.38] },
    { u: 1.5, hip: [0.04, -0.3, 0.18], hipR: [0.3, 0.3, 0], spine: [0.3, 0.2, 0], chest: [0.24, 0.24, 0], head: [-0.5, -0.4, 0], R: [0.0, -0.3, 0.94], dR: [0, -0.2, 1], L: [0.3, -0.5, 0.6] },
    { u: 2.1, hip: [0, -0.2, 0.02], hipR: [0.16, 0.1, 0], spine: [0.2, 0, 0], chest: [0.14, 0, 0], head: [-0.3, 0, 0], R: [-0.16, -0.5, 0.74], dR: [0.1, -0.2, 1], L: [0.18, -0.6, 0.62], fR: [-0.12, 0, -0.22, 0.2], fL: [0.14, 0, 0.26] },
    { u: 3, hip: [0, -0.24, -0.04], hipR: [0.06, 0, 0], spine: [0.1, 0, 0], chest: [0.06, 0, 0], head: [-0.2, 0, 0], R: [-0.14, -0.46, 0.8], dR: [0, -0.1, 1], L: [0.14, -0.52, 0.72], fR: [-0.14, 0, -0.22], fL: [0.14, 0, 0.3] } ]) },
};
CLIPS.attack1 = CLIPS.sweep!; CLIPS.heavy = CLIPS.slam!;
/** Heranreißen: Gewicht nach hinten, Hand über Hand, dann ein Ruck, und der Anker fliegt zurück auf die Schulter */
const DRAG = { o: { ...G, blend: 0.16 }, k: seen([
  { u: 0, hip: [0, -0.24, -0.04], hipR: [0.06, 0, 0], spine: [0.1, 0, 0], chest: [0.06, 0, 0], head: [-0.2, 0, 0], R: [-0.14, -0.46, 0.8], dR: [0, -0.1, 1], L: [0.14, -0.52, 0.72], fR: [-0.14, 0, -0.22], fL: [0.14, 0, 0.3] },
  { u: 0.4, hip: [0, -0.34, 0.06], hipR: [0.3, -0.1, 0], spine: [0.26, -0.1, 0], chest: [0.2, -0.1, 0], head: [-0.5, 0.2, 0], R: [-0.1, -0.24, 0.96], dR: [0, -0.1, 1], L: [0.1, -0.46, 0.7], fR: [-0.14, 0, -0.2], fL: [0.14, 0, 0.36] },
  { u: 0.88, hip: [0, -0.4, -0.2], hipR: [-0.06, 0.1, 0], spine: [-0.02, 0.1, 0], chest: [-0.1, 0.1, 0], head: [0, -0.1, 0], R: [-0.16, -0.34, 0.7], dR: [0, 0, 1], L: [0.12, -0.24, 0.86], fR: [-0.16, 0, -0.28], fL: [0.16, 0, 0.36, -0.2] },
  { u: 1.05, hip: [-0.06, -0.3, -0.34], hipR: [-0.24, -0.5, 0], spine: [-0.2, -0.36, 0], chest: [-0.24, -0.4, 0], head: [0.2, 0.7, 0], R: [-0.7, -0.1, 0.1], dR: [0.1, 0.1, 1], L: [0.3, -0.2, 0.8], fR: [-0.16, 0, -0.4], fL: [0.16, 0.06, 0.3, -0.3] },
  { u: 1.6, hip: [-0.04, -0.2, -0.22], hipR: [-0.1, -0.4, 0], spine: [-0.08, -0.24, 0], chest: [-0.12, -0.3, 0], head: [0, 0.7, 0], R: [-0.6, 0.0, 0.3], dR: [-0.3, 0.8, 0.4], L: [0.36, -0.4, 0.6] }, { u: 2.3, hip: [0, -0.12, -0.06], R: [-0.44, -0.2, 0.46], dR: [-0.16, 0.7, -0.5], fR: [-0.1, 0, -0.16], fL: [0.1, 0, 0.18] } ]) };

export function anchorHauler(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.36, legL: 0.33, ankle: 0.11, foot: 0.2, hipW: 0.2, spine: 0.2, chest: 0.27, shW: 0.44, shH: 0.27, neckH: 0.2, neck: 0.04, armU: 0.42, armL: 0.4, head: 0.27 })), H = rig.body.hipH, sh = rig.at('armL')[1];
  rig.pos[3 * 3 + 2] = 0.14; rig.pos[4 * 3 + 2] = 0.2; const W = rig.at('wpnR'), anker = rig.bone('x_anker', 'wpnR', W), L0: V3 = [0, 1.4, 1.2], ids = Array.from({ length: LINKS }, (_, i) => rig.bone('x_kette' + i, 'chest', [L0[0], L0[1], L0[2] + i * GAP]));
  const apron = { y0: H + 0.02, y1: 0.24, r0: [0.36, 0.31] as [number, number], r1: [0.44, 0.44] as [number, number], n: 4, segs: 2, name: 'schurz', az: [-0.75, 1.5] as [number, number] }, cn = skirtChains(rig, { ...apron, stiff: 0.08, gravity: 8, drag: 4 });
  const s = new Sculpt(rig, detail), T: Skin = ['hips', 'spine', 'chest'];
  // Leib: Fass aus aufgedunsenem Fleisch, Rücken hoch gewölbt
  const P = profile([[H - 0.2, 0.18, 0.16, 0.18, 0], [H - 0.02, 0.32, 0.28, 0.25, 0], [H + 0.16, 0.36, 0.34, 0.28, 0.01], [H + 0.36, 0.42, 0.31, 0.36, 0], [sh - 0.02, 0.47, 0.26, 0.4, -0.02], [sh + 0.14, 0.36, 0.18, 0.33, -0.04], [sh + 0.22, 0.17, 0.12, 0.2, -0.04], [sh + 0.28, 0.02, 0.02, 0.02, -0.04]], 2.3);
  surface(s, (u, v) => { const a = u * 2 * PI + PI; return P(a, lerp(H - 0.2, sh + 0.28, v)); }, HUDE, { skin: T, nu: 16, nv: 11, from: [0, H + 0.3, 0], crease: 60, hatch: 0.9, shade: (u, v) => { const a = u * 2 * PI + PI; return 1 - 0.35 * Math.exp(-((Math.sin(a) / 0.16) ** 2)) * (v > 0.3 ? 1 : 0.4) + 0.12 * Math.sin(v * 24) * Math.max(0, Math.cos(a)); } });
  s.loft([[H - 0.24, 0.2, 0.18], [H - 0.16, 0.31, 0.27], [H + 0.0, 0.35, 0.31]].map(([y, x, z]) => ({ p: [0, y!, 0] as V3, r: [x!, z!] as [number, number] })), SEA.sail, { skin: ['hips'], seg: 12, flat: true, caps: 'start' }); skirt(s, cn, SEA.sail, { ...apron, hem: SEA.oilL, hemRows: 2, wear: 0.3, foldN: 3, nu: 8, nv: 4, bulge: 0.06 });
  // Tauwerk: Gürtel aus zwei Lagen, Trossen kreuz über Brust und Rücken
  for (const [y, g] of [[0.02, 0.06], [0.105, 0.05]] as const) hawser(s, Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 2 * PI; return P(a, H + y + 0.02 * Math.sin(a * 2), g); }), 0.046, SEA.rope, ['hips', 'spine'], 12, 5);
  for (const [k, g] of [[1, 0.04], [1.16, 0.045]] as const) hawser(s, Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 2 * PI; return P(a, Math.min(sh + 0.18, lerp(H + 0.18, sh + 0.14, 0.5 + 0.56 * k * Math.sin(a) * (k > 1 ? 0.92 : 1)) + (k - 1) * 0.5), g); }), 0.05, SEA.rope, ['chest', 'spine'], 13, 5);
  s.at(P(0.05, H + 0.4, 0.06), [0.1, 0, 0.2], 1, () => { s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [Math.sin(a) * 0.09, Math.cos(a) * 0.09, 0]; }), 0.03, SEA.ironL, { skin: 'chest', seg: 6, steps: 9, caps: false }); });
  // Rücken: Muschelbank und Tang
  for (const [a, y, r, p] of [[PI - 0.35, sh + 0.02, 0.2, SEA.shell], [PI + 0.2, sh - 0.12, 0.15, SEA.mussel]] as const) { const q = P(a, y, 0.0); clam(s, [q[0], q[1] - 0.05, q[2]], [0.9, PI - a, 0.3], r, 'chest', p); } for (const [a, y, r] of [[PI - 0.7, sh - 0.1, 0.07], [PI + 0.4, sh - 0.26, 0.06], [0.9, sh + 0.02, 0.06], [PI + 0.05, sh + 0.12, 0.06]] as const) { const q = P(a, y); barnacle(s, q, [Math.sin(a), 0.7, Math.cos(a)], r, 'chest'); }
  for (const [a, l, p] of [[PI - 0.5, 0.75, SEA.kelp], [PI + 0.35, 0.62, SEA.kelpD], [PI + 0.9, 0.5, SEA.kelp], [1.3, 0.55, SEA.kelpD]] as const) { const q = P(a, sh + 0.08, 0.03), m = P(a, sh - l * 0.4, 0.07), e = P(a, sh - l, 0.12); kelp(s, [q, m, e], 0.07, p, T); }
  // Tauwicklung in beiden Händen: Daran erkennt tools/modelle/haende.mjs, dass sie Schaft und Kette umfassen, und schließt sie zu Fäusten
  s.plug(() => { for (const k of ['wpnL', 'wpnR']) { const w = rig.at(k); s.tube([[w[0], w[1], w[2] - 0.06], [w[0], w[1], w[2] + 0.07]], 0.034, SEA.rope, { skin: k, seg: 6, steps: 1, noOcc: true }); } });
  s.both((sd) => limbs(s, sd)); barrel(s, sh); head(s); s.weapon('R', () => s.at([0, 0, 0], [0, 1.05, 0], 1, () => anchor(s, 'x_anker')));
  s.keep(() => {
    cord(s, ids.map((_, i) => 'x_kette' + i), L0, GAP, 0.016, SEA.iron); for (let i = 0; i < LINKS; i++) s.at([L0[0], L0[1], L0[2] + i * GAP], [0, 0, i % 2 ? PI / 2 : 0], 1, () => s.tube(Array.from({ length: 7 }, (_, k): V3 => { const a = (k / 6) * 2 * PI; return [Math.sin(a) * 0.055, 0, Math.cos(a) * 0.105]; }), 0.022, i % 2 ? SEA.ironL : SEA.iron, { skin: 'x_kette' + i, seg: 4, steps: 6, caps: false, noOcc: true, crease: 30 }));
  });
  const line = new Strand(ids, GAP, 0.05), z = new THREE.Vector3(), end = new THREE.Vector3(), mid = new THREE.Vector3(), lag = sway(22, 3, 0.2), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
  const extra = (c: ExtraCtx) => {
    const S = c.S, wp = S.p[B.wpnR]!, wl = S.p[B.wpnL]!, Q = line.P, far = anchorOut(c), an = S.p[anker]!; z.set(0, 0, 1).applyQuaternion(S.q[B.wpnR]!);
    // Beim Schwung läuft der Anker an kurzer Kette aus, beim Wurf fliegt er ganz davon
    const reach = c.clip === 'sweep' && c.act !== 'ah_drag' ? 0.5 * ramp(c.u, 0.7, 1.0) * (1 - ramp(c.u, 1.7, 2.3)) : 0; an.addScaledVector(z, reach + far * 2.4); if (!c.clip) { const w = lag(c); S.q[anker]!.multiply(q.setFromAxisAngle(X, 0.5 * w.x)); }
    if (far > 0.08) tuck(S, anker, B.wpnR); /* fliegt er, zeigt ihn das Geschoss */ else S.s[anker] = 1; const taut = Math.min(1, far * 1.4);
    { // lose: von der linken Faust im Bogen zum Ring am Schaftende
      Q[0]!.copy(wl); Q[3]!.copy(an).addScaledVector(z, -0.2); const g = Q[3]!.distanceTo(wl), sag = Math.max(0.05, 1.5 - g) * 0.7; Q[2]!.copy(Q[3]!).lerp(wl, 0.25); Q[2]!.y -= sag; Q[2]!.z += 0.34; Q[1]!.copy(Q[3]!).lerp(wl, 0.8); Q[1]!.y -= sag; Q[1]!.z += 0.22;
    }
    if (taut > 0) { // gespannt: aus der Linken durch die Rechte nach vorn zum Boden, wo der Anker steckt. Der Bogen geht darin auf, statt umzuspringen
      const load = loads.get(S)!, k = ramp(taut, 0, 0.45); if (c.sig > 0 && c.sig < 20) load.at = c.sig; const d = load.at;
      end.set(wp.x * 0.3, lerp(wp.y, 0.06, ramp(c.act === 'ah_throw' ? c.u : 3, 1.1, 1.5)), Math.max(wp.z + 0.4, lerp(wp.z, d, taut))); mid.copy(wp).lerp(end, 0.55); mid.y -= 0.2 * (c.act === 'ah_drag' && c.u > 0.5 ? 0.1 : 1); Q[1]!.lerp(wp, k); Q[2]!.lerp(mid, k); Q[3]!.lerp(end, k);
    }
    line.lay(S, true);
  };
  return {
    key: 'anchor_hauler', geometry: s.finish(), rig, style: 'claw', height: 2.05, clips: CLIPS, moves: { ah_drag: DRAG }, dissolve: '#9fc9b8', bound: 4.2, tip: [0, 0, SHANK - 0.05], extra,
    sense: (a, w) => { const f = w.state.zones.find((k) => k.look === 'anchor_fall' && k.ownerId === a.id) ?? (a.mem.anchor as { x: number; z: number } | null | undefined); /* nach dem Wurf steckt er, wo er einschlug: Bis er zurückgerissen wird, bleibt die Kette dort */ return f ? Math.hypot(f.x - a.x, f.z - a.z) / (a.scale || 1) : Infinity; },
    stance: { hip: [0, -0.07, -0.02], hipR: [0.04, 0.08, 0.02], spine: [0.1, 0.03, 0.03], chest: [0.1, 0, 0.04], head: [-0.16, 0.02, -0.06], R: [-0.4, -0.2, 0.5], dR: REST, L: [0.3, -0.74, 0.36], dL: [-0.2, 0, 1], fR: [-0.06, 0, -0.08], fL: [0.05, 0, 0.12] },
    gait: { swing: 0.35, swingR: 0.06, sway: 2, bob: 1.7, stride: 0.88, lift: 0.85, lean: 0.6 }, opts: { wide: 0.06, toeOut: 0.24, reach: 0, hang: ['x_anker'] },
  };
}
/** Stockanker im Waffenrahmen: Ring hinter der Faust, Stock quer, unten die beiden Flunken */
function anchor(s: Sculpt, k: string) {
  const o = { skin: k, noOcc: true } as const, S = SHANK;
  s.loft([[-0.16, 0.036], [0.1, 0.044], [S - 0.1, 0.062], [S + 0.03, 0.07]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: [r! * 1.2, r!] as [number, number], n: 3 })), RUST, { ...o, seg: 8, caps: true, crease: 30 });
  s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [0, -0.24 + Math.cos(a) * 0.09, Math.sin(a) * 0.09]; }), 0.026, SEA.ironL, { ...o, seg: 6, steps: 9, caps: false });
  s.at([0, -0.05, 0], [0, 0, 0], 1, () => { s.loft([[-0.36, 0.035], [-0.33, 0.045], [0, 0.055], [0.33, 0.045], [0.36, 0.035]].map(([z, r]) => ({ p: [0, 0, z!] as V3, r: r! })), SEA.wood, { ...o, seg: 7, caps: true, crease: 30, hatch: 0 }); for (const z of [-0.2, 0.2]) s.loft([[-0.02, 0.05], [-0.018, 0.064], [0.018, 0.064], [0.02, 0.05]].map(([d, r]) => ({ p: [0, 0, z + d!] as V3, r: r! })), SEA.iron, { ...o, seg: 7, crease: 30 }); });
  const arc = (t: number): V3 => { const a = t * 1.12; return [Math.sin(a) * 0.52, S - 0.52 + Math.cos(a) * 0.54, 0]; }; s.loft([-1, -0.75, -0.5, -0.2, 0, 0.2, 0.5, 0.75, 1].map((t): Ring => ({ p: arc(t), r: [0.085 - 0.05 * Math.abs(t), 0.07 - 0.035 * Math.abs(t)], n: 3 })), RUST, { ...o, seg: 8, caps: true, crease: 35 });
  for (const m of [1, -1]) { const e = arc(m * 0.86), d: V3 = [m * 0.42, -0.9, 0]; s.loft([[-0.14, 0.006], [-0.06, 0.13], [0.04, 0.12], [0.2, 0.008]].map(([t, w]) => ({ p: [e[0] - m * 0.05 + d[0] * t! * 0.6, e[1] + d[1] * t!, 0] as V3, r: [0.03, w!] as [number, number] })), SEA.iron, { ...o, seg: 6, caps: true, crease: 20 }); }
  barnacle(s, [0.05, S - 0.02, 0.07], [0.2, 0.2, 1], 0.07, k); barnacle(s, [-0.16, S - 0.03, 0.05], [-0.2, 0.3, 1], 0.055, k); s.ball([0.05, S - 0.22, 0.07], [0.05, 0.09, 0.035], SEA.mussel, { ...o, seg: 6, rows: 4 });
  kelp(s, [[0.06, S - 0.06, 0], [0.2, S - 0.14, 0.05], [0.24, S - 0.36, 0.06], [0.2, S - 0.56, 0.03]], 0.055, SEA.kelp, k);
}
function limbs(s: Sculpt, sd: 1 | -1) {
  const U = s.rig.body.armU, F = s.rig.body.armL, r = sd < 0 ? 1.12 : 1; armFrame(s, () => limb(s, [[0.07, 0.12, -0.08], [-0.02, 0.17 * r], [-U * 0.45, 0.145 * r], [-U * 0.95, 0.105 * r], [-U - F * 0.3, 0.135 * r], [-U - F * 0.7, 0.115 * r], [-U - F * 1.02, 0.075 * r]], HUDE, { skin: ['shL', 'armL', 'foreL'], seg: 9, caps: true, cord: 0.25 }));
  // Unterarme: rechts mit Tau umwickelt, links eine eiserne Schelle der Kette
  foreFrame(s, () => { if (sd < 0) for (let i = 0; i < 3; i++) s.loft([[-0.036, 0.12], [0, 0.155], [0.036, 0.12]].map(([d, q]) => ({ p: [0, -F * 0.2 - i * 0.075 + d!, 0] as V3, r: [q!, q! * 1.06] as [number, number] })), SEA.rope, { skin: 'foreL', seg: 9, crease: 60, hatch: 0.9 }); else { s.loft([[-F * 0.86, 0.1], [-F * 0.85, 0.13], [-F * 0.62, 0.15], [-F * 0.6, 0.12]].map(([y, q]) => ({ p: [0, y!, 0] as V3, r: q! })), SEA.iron, { skin: 'foreL', seg: 9, crease: 30 }); } }); hand(s, HUDL, { k: 2.05, fat: 1.35 });
  const l = s.rig.at('legL'), k = s.rig.at('shinL'), f = s.rig.at('footL');
  s.loft([{ p: [l[0] * 0.8, l[1] + 0.06, 0], r: [0.17, 0.18] }, { p: [l[0], l[1] - 0.14, 0], r: [0.175, 0.185] }, { p: [l[0], k[1], 0], r: [0.13, 0.14] }, { p: [l[0], k[1] - 0.08, -0.01], r: [0.15, 0.155], f: (a) => 1 + 0.1 * Math.sin(a * 5) }], SEA.wool, { skin: ['legL', 'shinL'], seg: 9, flat: true, crease: 60, caps: 'end', hatch: 0.1 });
  s.loft([{ p: [f[0], k[1] - 0.04, -0.01], r: [0.12, 0.125] }, { p: [f[0], k[1] - 0.06, -0.01], r: [0.145, 0.15] }, { p: [f[0], f[1] + 0.05, 0], r: [0.115, 0.125] }, { p: [f[0], 0.12, 0.04], r: [0.12, 0.18] }, { p: [f[0], 0.04, 0.07], r: [0.135, 0.23], n: 2.8 }, { p: [f[0], 0, 0.07], r: [0.13, 0.225], n: 2.8 }], SEA.hide, { skin: ['shinL', 'footL'], seg: 9, flat: true, crease: 45 });
}
/** Schulter links: halbes Fass, zwei Reifen, eine Daube steht ab */
function barrel(s: Sculpt, sh: number) {
  const sk: Skin = (_x, _y, _z) => ['shL', 0.65, 'armL', 0.35], c: V3 = [0.46, sh + 0.02, -0.02], at = (a: number, z: number, g = 0): V3 => { const r = 0.235 - 0.9 * z * z + g; return [c[0] + Math.sin(a) * r * 1.05, c[1] + Math.cos(a) * r, c[2] + z]; };
  const n = 5; for (const i of [1, 3]) { const a = lerp(-1.0, 1.75, i / (n - 1)), up = i === 3 ? 0.06 : 0; s.loft([-0.26, -0.13, 0, 0.13, i % 3 === 1 ? 0.31 : 0.26].map((z) => ({ p: at(a, Math.max(-0.26, Math.min(0.27, z)), up * (z > 0 ? 1.3 : 0.3)), r: [0.058, 0.026] as [number, number], n: 4 })), i % 3 === 2 ? SEA.woodD : i % 2 ? SEA.wood : SEA.woodL, { skin: sk, seg: 6, caps: true, crease: 30, hatch: 0, twist: 0 }); }
  surface(s, (u, v) => at(lerp(-1.15, 1.9, u), lerp(-0.25, 0.25, v), 0.012), SEA.wood, { skin: sk, nu: 12, nv: 3, from: c, crease: 12, hatch: 0, shade: (u) => 0.85 + 0.35 * Math.abs(Math.sin(u * 21)) }); surface(s, (u, v) => at(lerp(-1.15, 1.9, u), lerp(-0.25, 0.25, v), -0.03), SEA.woodD, { skin: sk, nu: 10, nv: 3, from: c, flip: true, noOcc: true, line: false });
  for (const z of [-0.17, 0.17]) s.cloth((u, v) => at(lerp(-1.2, 1.95, u), z + (v - 0.5) * 0.065, 0.05), SEA.iron, { skin: sk, nu: 12, nv: 1, from: c, thick: 0.03, crease: 40 }); barnacle(s, at(0.5, 0.03, 0.03), [0.5, 0.9, 0.1], 0.085, sk as never); barnacle(s, at(0.15, -0.08, 0.03), [0.1, 1, 0], 0.065, sk as never); plank(s, [0.62, sh + 0.16, 0.05], [0.9, sh + 0.36, -0.02], 0.05, 0.026, SEA.woodL, sk);
}
/** Haupt: klein, tief zwischen den Schultern; auf dem Schädel ein umgestülpter Eimer, darunter das bleiche Gesicht mit einem Bart aus Tang */
function head(s: Sculpt) {
  const { P, H } = pallid(s, { k: 1.08, jaw: 0.04 }), sk = 'head'; for (const [x, l, p] of [[-0.36, 0.85, SEA.kelpD], [-0.18, 1.15, SEA.kelp], [0.02, 0.95, SEA.kelpD], [0.24, 1.25, SEA.kelp]] as [number, number, Paint][]) kelp(s, [P(x * 0.8, 0.1, 0.5 - Math.abs(x) * 0.4), P(x, -0.2, 0.68 - Math.abs(x) * 0.4), P(x * 1.1, -l, 0.62 - Math.abs(x) * 0.3)], 0.062, p, sk, { flat: 0.35 });
  const ax = (y: number, r: number): Ring => ({ p: P(0.03 + 0.1 * (y - 0.7), y, -0.06 - 0.06 * (y - 0.7)), r: r * H }); s.loft([ax(0.7, 0.55), ax(0.68, 0.63), ax(1.0, 0.59), ax(1.36, 0.5), ax(1.4, 0.47), ax(1.41, 0.02)], SEA.wood, { skin: sk, seg: 11, flat: true, crease: 28, hatch: 0, shade: (a) => 0.85 + 0.3 * Math.abs(Math.sin(a * 4)) }); for (const [y, r] of [[0.8, 0.645], [1.22, 0.565]] as const) s.loft([ax(y - 0.06, r - 0.04), ax(y - 0.05, r), ax(y + 0.05, r - 0.01), ax(y + 0.06, r - 0.05)], SEA.ironL, { skin: sk, seg: 11, flat: true, crease: 30, noOcc: true });
  s.tube([P(-0.6, 0.98, -0.06), P(-0.72, 0.56, 0.24), P(-0.3, 0.02, 0.6)], 0.018, SEA.iron, { skin: sk, seg: 5, steps: 5, noOcc: true }); barnacle(s, P(0.36, 1.3, 0.24), [0.6, 0.6, 0.5], 0.17 * H, sk);
}
