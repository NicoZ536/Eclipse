/** Zwei Dinge, die Hauptleute aufstellen und die man zerschlagen kann: Gerlinds Fahne im Boden und Veits Medizinflasche. Ohne Gesicht und Schritte; ein Treffer lässt sie schwanken. */
import * as THREE from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt } from '../core/sculpt';
import { C } from '../anim/pose';
import { euler } from '../anim/biped';
import type { ExtraCtx, FigureModel } from '../model';
import { cloth, stone } from '../parts/body';
import { PI, hash, lerp, tuck } from './bosses_b_parts';
import { FOOT, flagChains, flagCloth, flagPole } from './captains_a_banner';
import { IRON, BLACKL, HIDEL, raw } from './captains_a_kit';
import { GLASS, TONIC, flask } from './captains_a_surgeon';
import { fling } from './wardens_a_kit';
import { ring } from './wardens_b_kit';

const GOLDEN = cloth('#ecb04a', '#c07f2c', { ...raw, noise: 0.2 }), FOAM = { c: '#eefbd8', raw: true, noise: 0, ao: false, glow: 0.6 }, EARTH = stone('#75695a', '#94876f', raw), q0 = new THREE.Quaternion(), qx = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0);
const still = { swing: 0, swingR: 0, lean: 0, sway: 0, lift: 0, stride: 0, bob: 0, limp: 0 };
/** leere Bewegungen: Sterben zeichnet `extra` selbst */ const quiet = (dur: number) => ({ death: { k: [{ u: 0 }, { u: 1 }], o: { phased: false, dur, fix: true, hold: true } }, spawn: { k: [{ u: 0 }, { u: 1 }], o: { phased: false, dur: 0.3 } } });
/** Schwanken nach einem Treffer um den Fuß */ const shake = (c: ExtraCtx, k: number) => euler(c.P, C.chest, q0, k);

export function warBanner(detail: number): FigureModel {
  const rig = bipedRig(body({ hipH: 0.9 })), sunk = FOOT + 0.34, mast = rig.bone('x_mast', 'hips', [0, 0, 0]), names = flagChains(rig, 'x_mast', [0, -sunk, 0], true), base = rig.bone('x_boden', 'hips', [0, 0, 0]), s = new Sculpt(rig, detail);
  s.at([0, -sunk, 0], [0, PI / 2, 0], 1, () => flagPole(s, 'x_mast')); flagCloth(s, names, [0, -sunk, 0], [0, 0, 0], /* im Boden zeigt sie ihre goldene Seite: Sie ist das Ziel und darf im dunklen Kreis nicht untergehen */ GOLDEN);
  // aufgeworfene Erde um das Loch
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * PI + 0.3 * hash(i), r = 0.13 + 0.05 * hash(i + 4), l = 0.13 + 0.12 * hash(i + 9), x = Math.sin(a), z = Math.cos(a); s.loft([[-0.04, 0.09], [0.35 * l, 0.075], [l, 0.02]].map(([d, w]) => ({ p: [x * (r + d! * 0.9), d!, z * (r + d! * 0.9)] as V3, r: [w!, w! * 0.7] as [number, number] })), EARTH, { skin: 'x_boden', seg: 5, caps: true, crease: 12, noOcc: true }); }
  const extra = (c: ExtraCtx) => {
    const S = c.S, dead = c.clip === 'death', t = dead ? c.u * 1.5 : 0; S.p[base]!.set(0, 0, 0); S.q[base]!.identity(); S.s[base] = 1; S.p[mast]!.set(0, 0, 0); S.s[mast] = 1;
    // Fällt nach hinten rechts um: erst langsam, dann schwer, federt einmal nach
    const f = Math.min(1, (t / 0.85) ** 2.4), hop = t > 0.85 ? 0.07 * Math.abs(Math.sin((t - 0.85) * 11)) * Math.exp(-(t - 0.85) * 6) : 0; S.q[mast]!.setFromAxisAngle(X, -(1.5 * f - hop)).multiply(qx.setFromAxisAngle(X.set(0, 0, 1), -0.12 * f)); X.set(1, 0, 0); if (!dead) S.q[mast]!.multiply(shake(c, 0.42)).multiply(qx.setFromAxisAngle(X, 0.012 * Math.sin(c.t * 1.3)));
  };
  return { key: 'war_banner', geometry: s.finish(), rig, style: 'sword', height: 3.1, size: 1.8, bound: 4.7, gait: still, extra, clips: quiet(1.5), rest: [], decay: [1.7, 0.9], dissolve: '#ffd58a', wind: 1.6, stance: { hip: [0, 0, 0], chest: [0, 0, 0], fR: [0, 0, 0], fL: [0, 0, 0] } };
}

export function tonicFlask(detail: number): FigureModel {
  const rig = bipedRig(body({ hipH: 0.9 })), foot = rig.bone('x_dreifuss', 'hips', [0, 0, 0]), glass = rig.bone('x_flasche', 'hips', [0, 0.2, 0]), N = 9, R = 0.33, L = 0.98, at = Array.from({ length: N }, (_, i): V3 => { const a = (i / N) * 2 * PI * 2.1, y = 0.28 + 0.52 * hash(i * 3); return [Math.sin(a) * R * 0.8, y, Math.cos(a) * R * 0.8]; }), bits = at.map((p, i) => rig.bone('x_scherbe' + i, 'hips', p)), pool = rig.bone('x_lache', 'hips', [0, 0.02, 0]), s = new Sculpt(rig, detail);
  // Dreifuß
  ring(s, [0, 0.26, 0], [[-0.022, R * 0.93], [-0.016, R * 1.08], [0.016, R * 1.08], [0.022, R * 0.95]], IRON, 'x_dreifuss', { seg: 14, inner: true }); for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.5, x = Math.sin(a), z = Math.cos(a); s.tube([[x * R * 1.02, 0.32, z * R * 1.02], [x * R * 1.12, 0.16, z * R * 1.12], [x * R * 1.3, 0.02, z * R * 1.3]], 0.034, i ? IRON : BLACKL, { skin: 'x_dreifuss', seg: 5, steps: 4, crease: 25, noOcc: true }); }
  s.at([0, 0.2, 0], [0, 0.3, 0], 1, () => { flask(s, R, L, 'x_flasche', 'x_flasche', { label: true, seg: 16 }); for (const [y, r] of [[0.75 * L, 0.15], [0.79 * L, 0.15]] as const) ring(s, [0, y, 0], [[-0.018, r * 0.85], [0, r], [0.018, r * 0.85]], HIDEL, 'x_flasche', { seg: 9 }); for (const [a, y, r] of [[-0.2, 0.6, 0.03], [0.35, 0.68, 0.022], [-0.5, 0.42, 0.036], [2.6, 0.55, 0.034], [3.3, 0.35, 0.03], [1.7, 0.5, 0.026]] as const) s.ball([Math.sin(a) * R * 1.0, y * L * 0.8, Math.cos(a) * R * 1.0], r, FOAM, { skin: 'x_flasche', seg: 7, rows: 4, noOcc: true }); s.tube([0, 1, 2, 3].map((i): V3 => { const a = -0.95 + 0.04 * i; return [Math.sin(a) * R * 1.04, L * (0.12 + i * 0.12), Math.cos(a) * R * 1.04]; }), (k) => 0.026 * Math.sin((0.1 + 0.8 * k) * PI), FOAM, { skin: 'x_flasche', seg: 5, steps: 5, noOcc: true, line: false }); });
  // Scherben und Lache der zerschlagenen Flasche
  at.forEach((p, i) => { const l = 0.12 + 0.1 * hash(i + 2), w = 0.09 + 0.05 * hash(i + 7); s.at(p, [hash(i) * 3, i * 1.7, hash(i + 5) * 3], 1, () => s.loft([[-l, 0.01], [-l * 0.3, w], [l * 0.4, w * 0.7], [l, 0.008]].map(([y, r]) => ({ p: [0, y!, 0.03 * Math.cos((y! / l) * 1.4)] as V3, r: [r!, 0.016] as [number, number] })), i % 3 ? GLASS : TONIC, { skin: 'x_scherbe' + i, seg: 5, caps: true, crease: 12, noOcc: true })); });
  s.loft([[0.03, 1], [0.045, 0.86], [0.05, 0.02]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: 0.46 * r!, f: (a: number) => 1 + 0.16 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 5) })), TONIC, { skin: 'x_lache', seg: 18, flat: true, caps: 'end', noOcc: true, crease: 50 });
  const DIR = at.map((p, i): V3 => [p[0] * 4.2 + hash(i) - 0.5, 0.9 + 0.8 * hash(i + 3), p[2] * 4.2 + hash(i + 8) - 0.5]);
  const extra = (c: ExtraCtx) => {
    const S = c.S, dead = c.clip === 'death', t = dead ? c.u * 1.4 : 0; for (const i of [foot, glass, pool, ...bits]) { S.p[i]!.copy(S.rest[i]!); S.q[i]!.identity(); S.s[i] = 1; }
    if (!dead) { S.q[glass]!.copy(shake(c, 0.3)); S.p[glass]!.y += 0.006 * Math.sin(c.t * 2.4); tuck(S, pool, foot); for (const b of bits) tuck(S, b, glass); return; }
    if (t > 0.02) tuck(S, glass, foot); bits.forEach((b, i) => { if (!fling(S, b, DIR[i]!, t, 6)) tuck(S, b, foot); else if (S.p[b]!.y < 0.05) S.p[b]!.y = 0.05; }); const g = Math.min(1, t / 0.35); if (g < 0.05) tuck(S, pool, foot); else S.s[pool] = lerp(0.3, 1.15, 1 - (1 - g) ** 3);
  };
  return { key: 'tonic_flask', geometry: s.finish(), rig, style: 'sword', height: 1.2, bound: 1.5, gait: still, extra, clips: quiet(1.4), rest: [], decay: [0.9, 0.6], dissolve: '#8be05a', stance: { hip: [0, 0, 0], chest: [0, 0, 0], fR: [0, 0, 0], fL: [0, 0, 0] } };
}
