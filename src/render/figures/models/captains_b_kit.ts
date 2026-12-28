/** Werkzeug der Hauptleute aus Aschelande, Zitadelle und Frostkrone: Glied der Sonnenkette, Reste des Dienstpanzers mit zerkratztem Sonnenzeichen, Fässer, Ketten um Arme, Fahrten einzelner Zusatzknochen. */
import * as THREE from 'three';
import type { V3 } from '../core/rig';
import type { Paint, Sculpt, Skin } from '../core/sculpt';
import type { BoneState } from '../anim/biped';
import { sunMark } from '../parts/gear';
import { PI, lerp, type Fn } from './bosses_b_parts';
import { BLACK, BLACKL, OLDGOLD, SCAR, SUN, SUNHOT, sunLink as linkOf } from './captains_a_kit';

export { SUN, SUNHOT };

export { HIT, Strand, bell, change, coil, cord, drawTrunk, hanging, jar, link, pant, ramp, raw, ring, rollWeapon, seen, size, store, tremble, trunkOf, wisp, type Row } from './wardens_b_kit';

/** Dienstpanzer von Karhaz: geschwärzt, kantig, Rand blank gescheuert */
export const DUTY = BLACK, DUTYL = BLACKL, WORN = OLDGOLD;

/** Dienstplatte: Rechteck mit scharfen Kanten, darauf die Sonne, quer darüber Kratzer */
export function duty(s: Sculpt, fn: Fn, skin: Skin, from: V3, o: { nu?: number; nv?: number; trim?: number; thick?: number; c?: [number, number]; r?: [number, number]; mark?: boolean; inner?: boolean; ridge?: (u: number, v: number) => number; paint?: Paint } = {}) {
  s.plate(fn, o.paint ?? DUTY, { skin, trimPaint: DUTYL, nu: o.nu ?? 6, nv: o.nv ?? 4, trim: o.trim ?? 0.09, from, thick: o.thick ?? 0.024, raise: 0.006, crease: 22, inner: !!o.inner, studs: 4, studPaint: WORN, ...(o.ridge ? { ridge: o.ridge } : {}) });
  if (o.mark === false) return; const c = o.c ?? [0.5, 0.46], r = o.r ?? [0.15, 0.2], lift = (o.thick ?? 0.024) + 0.006;
  const on: Fn = (u, v) => fn(Math.min(1, Math.max(0, u)), Math.min(1, Math.max(0, v))); // Zeichen tasten über den Rand hinaus
  sunMark(s, { fn: on, skin }, c, r, WORN, { n: 10, have: 10, star: true, from, lift });
  for (const [x, y, a] of [[-0.9, -1.5, 0.35], [-0.1, -1.7, 0.2], [0.7, -1.3, 0.5]] as const) s.crack(on, [0, 0.34, 0.7, 1].map((t): [number, number] => [c[0] + r[0] * (x + t * (1.5 + a) + 0.12 * Math.sin(t * 9)), c[1] + r[1] * (y + t * 3)]), 0.0135, SCAR, { skin, from, lift: lift + 0.009 });
}
/** Glied der Sonnenkette um p: `r` halbe Breite, `l` halbe Länge entlang Y, Fläche in XY */
export const sunLink = (s: Sculpt, p: V3, rot: V3, r: number, l: number, w: number, skin: Skin) => s.at(p, rot, 1, () => linkOf(s, r, l, w, skin));
/** Hälfte eines Glieds: Bogen nach +X, an beiden Enden aufgebogen; die Bruchflächen glühen */
export function halfLink(s: Sculpt, r: number, l: number, w: number, skin: Skin, curl = 0.05) {
  const pts: V3[] = [[-curl * 0.4, -l - curl * 0.6, 0], ...Array.from({ length: 9 }, (_, i): V3 => { const a = lerp(0.08, PI - 0.08, i / 8), ca = Math.cos(a); return [Math.sin(a) ** 0.75 * r, -Math.sign(ca) * Math.abs(ca) ** 0.86 * l, 0]; }), [-curl * 0.4, l + curl * 0.6, 0]];
  s.tube(pts, w, SUN, { skin, seg: 6, steps: 16, crease: 28, noOcc: true, hatch: 1.4 }); for (const e of [pts[0]!, pts[10]!]) s.ball(e, w * 1.15, SUNHOT, { skin, seg: 6, rows: 4, noOcc: true, line: false }); s.tube([[r - 0.004, -0.022, 0], [r - 0.004, 0.022, 0]], w * 1.4, BLACKL, { skin, seg: 6, steps: 1, noOcc: true });
}
/** Dauben, zwei Reifenpaare, Deckel und Boden; stehend um p, Höhe h, Halbmesser r. `mark`: gemaltes Warnband */
export function keg(s: Sculpt, p: V3, rot: V3, r: number, h: number, skin: Skin, c: { wood: Paint; hoop: Paint; lid: Paint; mark?: Paint }, seg = 13) {
  const o = { skin, noOcc: true } as const, b = (t: number) => r * (0.84 + 0.18 * Math.sin(t * PI));
  s.at(p, rot, 1, () => {
    s.loft([0, 0.06, 0.28, 0.5, 0.72, 0.94, 1].map((t) => ({ p: [0, (t - 0.5) * h, 0] as V3, r: b(t), f: (a: number) => 1 + 0.018 * Math.cos(a * 11) })), c.wood, { ...o, seg, flat: true, crease: 45, hatch: 0, shade: (a) => 0.93 + 0.13 * Math.cos(a * 11) });
    for (const m of [1, -1]) s.loft([[0.5, 0.86], [0.46, 0.84], [0.458, 0.02]].map(([y, q]) => ({ p: [0, m * y! * h, 0] as V3, r: r * q! })), c.lid, { ...o, seg, flat: true, inner: 'only', caps: 'end', crease: 40 });
    for (const t of [0.12, 0.3, 0.7, 0.88]) s.loft([[-0.03, -0.012], [-0.026, 0.014], [0.026, 0.014], [0.03, -0.012]].map(([d, g]) => ({ p: [0, (t - 0.5) * h + d! * h * 1.1, 0] as V3, r: b(t) + g! })), c.hoop, { ...o, seg, flat: true, crease: 30 });
    if (c.mark) s.loft([[-0.075, 0.004], [-0.07, 0.012], [0.07, 0.012], [0.075, 0.004]].map(([d, g]) => ({ p: [0, d! * h, 0] as V3, r: b(0.5) + g! })), c.mark, { ...o, seg, flat: true, crease: 30, line: false });
  });
}
/** Kette in Windungen um einen Schlauch: Mitte und Halbmesser je t, `turns` Umläufe */
export function wound(s: Sculpt, axis: (t: number) => V3, r: (t: number) => number, turns: number, n: number, k: { r: number; l: number; w: number }, paint: [Paint, Paint], skin: Skin | ((t: number) => Skin), start = 0) {
  const at = (t: number): V3 => { const c = axis(t), a = start + t * turns * 2 * PI, q = r(t); return [c[0] + Math.sin(a) * q, c[1], c[2] + Math.cos(a) * q]; }, z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = at(t), a = at(t - 0.02), b = at(t + 0.02), c = axis(t), d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), out = new THREE.Vector3(p[0] - c[0], 0, p[2] - c[2]).normalize(), x = new THREE.Vector3().crossVectors(out, d).normalize(), y = new THREE.Vector3().crossVectors(d, x), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, d)).multiply(new THREE.Quaternion().setFromAxisAngle(z, i % 2 ? 0.62 : -0.62));
    s.at(p, q, 1, () => s.tube([0, 1, 2, 3, 4, 5, 6].map((j): V3 => { const w = (j / 6) * 2 * PI; return [Math.sin(w) * k.r, 0, Math.cos(w) * k.l]; }), k.w, paint[i % 2]!, { skin: typeof skin === 'function' && skin.length === 1 ? (skin as (t: number) => Skin)(t) : (skin as Skin), seg: 4, steps: 6, caps: false, noOcc: true, crease: 32 })); }
}
const v = new THREE.Vector3(), w = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), m4 = new THREE.Matrix4(), x3 = new THREE.Vector3(), y3 = new THREE.Vector3();
/** Richtet einen Zusatzknochen, dessen Netz ab seinem Ursprung nach −Y hängt, auf einen Punkt im Modellraum */
export function pointAt(S: BoneState, id: number, to: V3 | THREE.Vector3, front: THREE.Vector3 = up) { const p = S.p[id]!; if (Array.isArray(to)) v.set(...to); else v.copy(to); v.sub(p).negate(); if (v.lengthSq() < 1e-6) return; y3.copy(v).normalize(); w.copy(front); if (Math.abs(w.dot(y3)) > 0.95) w.set(0, 0, 1); x3.crossVectors(y3, w).normalize(); w.crossVectors(x3, y3); S.q[id]!.setFromRotationMatrix(m4.makeBasis(x3, y3, w)); }
const e = new THREE.Euler(0, 0, 0, 'YXZ'), q0 = new THREE.Quaternion();
/** Abgeworfenes Stück im Modellraum: Wurfbahn ab seiner jetzigen Lage, bleibt am Boden liegen und vergeht dort. t in s seit dem Loslassen; falsch, sobald es fort ist */
export function shed(S: BoneState, id: number, t: number, go: V3, spin: V3, lie = 0.12, gone = 1.6): boolean {
  if (t <= 0) return true; if (t > gone) return false; const p = S.p[id]!, y0 = p.y, fall = Math.max(0.05, (go[1] + Math.sqrt(go[1] * go[1] + 2 * 7 * Math.max(0, y0 - lie))) / 7), f = Math.min(t, fall), slide = f + 0.16 * (1 - Math.exp(-(t - f) * 6));
  p.x += go[0] * slide; p.z += go[2] * slide; p.y = t < fall ? y0 + go[1] * t - 3.5 * t * t : lie; S.q[id]!.premultiply(q0.setFromEuler(e.set(spin[0] * f, spin[1] * f, spin[2] * f))); S.s[id] = 1 - 0.985 * Math.max(0, (t - gone + 0.35) / 0.35) ** 2; return true;
}
