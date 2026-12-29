/** Bosse der Unterstadt. Osric, der Ratsherr: hagerer alter Mann in der Ratsrobe, Barett, Amtskette, am Gürtel der Schlüsselbund, in der Hand der Hammer des Saals. Wenzel, der Ausrufer: zweifarbiger Rock, Federhut, Stab mit großer Glocke, Schriftrolle, der Mund steht nie still. Bewegungen: bosses_e_moves.ts */
import { type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, bone, cloth, hairCap } from '../parts/body';
import { visage, type FaceOpt } from '../parts/face';
import { lively } from '../parts/character';
import { cape, capeChains, chainSkin } from '../parts/gear';
import type { Builder } from './index';
import { chainLinks, phases, pose, soft, tuck } from './bosses_b_parts';
import { CRIER_MOVES, WENZEL, crierLife } from './bosses_e_crier';
import { OSRIC_MOVES, OSRIC_STANCE } from './bosses_e_moves';
import { PI, lerp } from './enemies_a_util';
import { CORE, UND, bell, folkRig, rags } from './enemies_u';
import { CAPSULES, cap, headed } from './soldiers_kit';
import { coatCaps } from './bosses_d_kit';

const raw = { raw: true, noise: 0.24 };
const ROBE = cloth('#6a3844', '#4a2832', raw), ROBED = cloth('#4b2c34', '#341f28', raw), PELT = cloth('#cdbfa2', '#a8987a', { raw: true, noise: 0.35, stipple: true }), SPOT = cloth('#4a3c34', undefined, raw), GOLD = UND.brass, PAPER = bone('#efe2bf', '#d2be90', { raw: true, noise: 0.1, glow: 0.15 }), SEAL = cloth('#a33a32', '#7a2a28', raw);
const OCHRE = cloth('#b98a3a', '#8e682a', raw), TEAL = cloth('#3f6268', '#2d474e', raw), PLUME = cloth('#d8cdb4', '#b45a40', raw);
const OLD: FaceOpt = { tone: '#b9a88e', deep: '#6e5a50', warm: '#b28a76', iris: '#7f8c8c', nose: [1.2, 1.5, 0.5], brow: UND.hair, browW: 1.5, browTilt: 0.5, lids: 0.6, age: 1, jaw: 0.9, cheek: 1.2, gaunt: 0.6, smile: -0.35, lit: 1.4 };
const LOUD: FaceOpt = { tone: '#bda68a', deep: '#74584c', warm: '#c08468', iris: '#6f7f74', nose: [1.4, 1.2, 0.6], brow: SPOT, browW: 1.5, browTilt: -0.6, lids: 0.2, age: 0.6, jaw: 1.15, cheek: 1.1, smile: 0.1, lit: 1.4 };
const ramp = (u: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (u - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Schlüssel, Ring oben in p, Bart unten */
function key(s: Sculpt, p: V3, l: number, k: string, paint: Paint) { const o = { skin: k, noOcc: true } as const; s.tube(Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * 2 * PI; return [p[0] + Math.sin(a) * l * 0.16, p[1] - l * 0.16 + Math.cos(a) * l * 0.16, p[2]]; }), l * 0.036, paint, { ...o, seg: 5, steps: 8, caps: false }); s.tube([[p[0], p[1] - l * 0.32, p[2]], [p[0], p[1] - l, p[2]]], l * 0.045, paint, { ...o, seg: 5, steps: 1 }); for (const [y, w] of [[0.8, 0.2], [0.93, 0.26]] as const) s.loft([{ p: [p[0] + l * 0.02, p[1] - l * y, p[2]], r: [0.02, l * 0.035] }, { p: [p[0] + l * w, p[1] - l * y, p[2]], r: [l * 0.03, l * 0.035] }], paint, { ...o, seg: 4, caps: true, crease: 20 }); s.ball([p[0], p[1] - l * 0.36, p[2]], l * 0.07, paint, { ...o, seg: 6, rows: 4 }); }

// ---------------------------------------------------------------- Osric
/** `free`: nach dem Kampf, ohne Hammer und Ketten, die Schultern endlich unten */
export function osric(detail: number, free = false): FigureModel {
  const f = folkRig({ shW: 0.21, hipW: 0.1, legU: 0.46, legL: 0.45, armU: 0.33, armL: 0.33, neckH: 0.185, head: 0.27 }, 0.05, 1.18), { rig, H, sh } = f, Y0 = (t: number) => H + (sh - H) * t;
  const sleeves = ([['L', 1], ['R', -1]] as const).map(([S, m]) => { const e = rig.at('foreL'); return rig.chain('aermel' + S, 'fore' + S, [[m * (e[0] + 0.1), e[1] - 0.02, -0.02], [m * (e[0] + 0.11), e[1] - 0.2, -0.05], [m * (e[0] + 0.12), e[1] - 0.42, -0.06]], { stiff: 0.06, gravity: 7, drag: 3, pad: 0.03, collide: false }), 'aermel' + S; });
  const RING: V3 = [0.23, Y0(-0.02), 0.13], ring = rig.bone('x_bund', 'hips', RING), keys = [0, 1, 2, 3, 4].map((i) => rig.bone('x_schluessel' + i, 'x_bund', [RING[0], RING[1] - 0.2, RING[2]]));
  const LOOPS: [number, number, number][] = [[Y0(0.92), 0.31, 0.28], [Y0(0.5), 0.36, -0.22], [Y0(0.05), 0.4, 0.2]], loops = LOOPS.map(([y], i) => rig.bone('x_kette' + i, i < 2 ? 'chest' : 'hips', [0, y, 0]));
  const s = new Sculpt(rig, detail), { P, Y } = rags(s, f, { coat: ROBE, hem: PELT, sleeve: ROBE });
  // offener Übermantel mit Pelzbesatz: zwei Bahnen vorn, Kragen bis zu den Ellbogen
  s.both(() => { s.plate((u, v) => { const a = lerp(0.2, 0.62, u), y = lerp(Y(0.98), 0.12, v), low = Math.max(0, (Y(-0.1) - y) / Y(-0.1)); const q = y > Y(-0.15) ? P(a, y, 0.03) : P(a, Y(-0.15), 0.03); return [q[0] * (1 + 0.6 * low), y, q[2] * (1 + 0.85 * low)]; }, ROBED, { skin: (_x, y) => [y > Y(0.55) ? 'chest' : y > Y(0.1) ? 'spine' : 'hips', 1], nu: 2, nv: 9, from: [0, Y(0.4), 0], thick: 0.02, trimPaint: PELT, trim: 0.16 }); });
  s.cloth((u, v) => { const a = u * 2 * PI + PI, k = lerp(0.46, 1, v ** 0.65), front = Math.max(0, Math.cos(a)); return [Math.sin(a) * 0.33 * k, Y(1.13) - v * (0.25 + 0.12 * front), Math.cos(a) * 0.245 * k - 0.012]; }, PELT, { skin: (x) => { const t = Math.min(1, Math.max(0, (Math.abs(x) - 0.14) / 0.18)) * 0.5; return x > 0 ? ['chest', 1 - t, 'armL', t] : ['chest', 1 - t, 'armR', t]; }, nu: 20, nv: 4, side: 1, thick: 0.03, hem: PELT, hemW: 0.1, wear: 0.05 });
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 2 * PI + 0.2, k = i % 2 ? 0.86 : 0.68, front = Math.max(0, Math.cos(a)); s.horn([[Math.sin(a) * 0.35 * k, Y(1.1) - (k - 0.3) * (0.3 + 0.1 * front), Math.cos(a) * 0.265 * k], [Math.sin(a) * 0.375 * k, Y(1.1) - (k - 0.16) * (0.32 + 0.12 * front), Math.cos(a) * 0.285 * k]], 0.016, SPOT, { skin: 'chest', seg: 4, steps: 2, flat: 0.7, noOcc: true }); }
  // Amtskette aus Schildern, vorn das Stadtwappen mit dem Schlüsselloch
  for (let i = 0; i <= 12; i++) { const a = lerp(-1.5, 1.5, i / 12), x = Math.sin(a) * 0.235, y = Y(1.02) - 0.33 * Math.cos(a) ** 1.5, z = 0.13 + 0.13 * Math.cos(a); if (i === 6) continue; s.ball([x, y, z], [0.028, 0.028, 0.012], GOLD, { skin: 'chest', seg: 6, rows: 4, noOcc: true }); }
  s.at([0, Y(1.02) - 0.38, 0.275], [0.12, 0, 0], 1, () => { const o = { skin: 'chest', noOcc: true } as const; s.loft([{ p: [0, 0, -0.012], r: 0.074 }, { p: [0, 0, 0.012], r: 0.07 }], GOLD, { ...o, seg: 10, caps: true, crease: 30 }); s.ball([0, 0.012, 0.016], [0.018, 0.02, 0.01], SPOT, { ...o, seg: 6, rows: 3 }); s.loft([{ p: [0, 0.004, 0.018], r: [0.008, 0.006] }, { p: [0, -0.036, 0.018], r: [0.016, 0.006] }], SPOT, { ...o, seg: 4, caps: true }); });
  s.both(() => { const e = rig.at('foreL'); s.loft([{ p: [e[0], e[1] + 0.09, 0], r: 0.075 }, { p: [e[0], e[1] - 0.05, -0.01], r: [0.085, 0.09] }, { p: [e[0], e[1] - 0.2, -0.02], r: [0.1, 0.12] }], ROBE, { skin: ['armL', 'foreL'], seg: 10, caps: false }); });
  for (const [i, m] of [[0, 1], [1, -1]] as const) { const e = rig.at('foreL'); s.cloth((u, v) => { const a = (u - 0.5) * 2.5 + PI, y = e[1] + 0.02 - v * 0.44; return [m * (e[0] + Math.sin(a) * 0.09), y, Math.cos(a) * (0.09 + 0.05 * v) - 0.01]; }, ROBED, { skin: chainSkin(rig, [sleeves[i]!]), nu: 5, nv: 5, side: m as 1 | -1, thick: 0.014, hem: PELT, hemW: 0.16, wear: 0.1 }); }
  headed(s, 1.18, (Q, h) => { visage(s, OLD); hairCap(s, UND.hair, { r: 1.06, front: -0.1, back: 0.95 });
    // langer, dünner Bart und Barett mit Brosche
    for (let i = 0; i < 7; i++) { const a = -0.75 + i * 0.25; s.horn([Q(Math.sin(a) * 0.28, 0.0, Math.cos(a) * 0.34), Q(Math.sin(a) * 0.26, -0.3, Math.cos(a) * 0.42), Q(Math.sin(a) * 0.1, -0.85 + 0.25 * Math.abs(a), Math.cos(a) * 0.36)], 0.062 * h, UND.hair, { skin: ['head', 'chest'], seg: 5, steps: 5, flat: 0.6 }); }
    for (const m of [-1, 1]) for (let i = 0; i < 3; i++) s.horn([Q(m * 0.4, 0.62, -0.1 - i * 0.14), Q(m * 0.46, 0.3, -0.14 - i * 0.14), Q(m * 0.44, -0.12, -0.12 - i * 0.12)], 0.07 * h, UND.hair, { skin: 'head', seg: 5, steps: 4, flat: 0.6 });
    cap(s, Q, h, [[0.66, 0.48, 0.54, -0.02], [0.82, 0.48, 0.54, -0.03], [0.86, 0.66, 0.7, -0.04], [0.98, 0.72, 0.76, -0.06], [1.1, 0.6, 0.64, -0.08], [1.16, 0.2, 0.22, -0.08], [1.17, 0.02, 0.02, -0.08]], ROBE, { seg: 16, crease: 50 }); cap(s, Q, h, [[0.64, 0.5, 0.56, -0.02], [0.8, 0.5, 0.56, -0.03]], PELT, { seg: 14 }); s.ball(Q(0.22, 0.84, 0.55), [0.05 * h * 1.4, 0.05 * h * 1.4, 0.02], GOLD, { skin: 'head', seg: 8, rows: 4 }); });
  // Schlüsselbund
  s.keep(() => { const o = { skin: 'x_bund', noOcc: true } as const, R = 0.105, x = RING[0], y = RING[1], z = RING[2]; // liegt flach an der linken Seite der Robe
    s.tube([[x - 0.05, y + 0.03, z], [x, y + 0.02, z], [x, y - 0.012, z]], 0.014, UND.hide, { ...o, seg: 5, steps: 3 }); s.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 2 * PI; return [x, y - R + Math.cos(a) * R, z + Math.sin(a) * R]; }), 0.013, UND.iron, { ...o, seg: 5, steps: 12, caps: false });
    keys.forEach((_, i) => { const k = rig.at('x_schluessel' + i); s.at([k[0] + (i % 2 ? 0.022 : -0.008), k[1] + 0.05 + 0.006 * (i - 2) ** 2, k[2] - (i - 2) * 0.028], [0, PI / 2, 0], 1, () => key(s, [0, 0, 0], 0.3 - 0.035 * (i % 3), 'x_schluessel' + i, i === 2 ? GOLD : i % 2 ? UND.edge : UND.iron)); }); });
  // Ketten, in die er sich einschließt; sonst verborgen
  if (!free) s.keep(() => { LOOPS.forEach(([y, r, tilt], i) => { chainLinks(s, (t) => { const a = t * 2 * PI; return [Math.sin(a) * r, y + Math.cos(a + i) * r * tilt, Math.cos(a) * r * 0.86 + 0.02]; }, 16, 0.036, UND.iron, 'x_kette' + i); }); s.at([0, Y0(0.5) - 0.02, 0.36], [0, 0, 0], 1, () => { const o = { skin: 'x_kette1', noOcc: true } as const; s.loft([{ p: [0, -0.13, 0], r: [0.09, 0.03], n: 4 }, { p: [0, 0.02, 0], r: [0.095, 0.034], n: 4 }], GOLD, { ...o, seg: 10, caps: true, crease: 30 }); s.tube([[-0.055, 0.01, 0], [-0.055, 0.09, 0], [0, 0.13, 0], [0.055, 0.09, 0], [0.055, 0.01, 0]], 0.016, UND.edge, { ...o, seg: 5, steps: 8 }); s.ball([0, -0.04, 0.034], [0.018, 0.022, 0.008], SPOT, { ...o, seg: 6, rows: 3 }); }); });
  if (!free) s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.34, 0], [0, 0.2, 0], [0, 0.78, 0]], (t) => 0.024 + 0.004 * Math.sin(t * 20), UND.woodD, { ...o, seg: 7, steps: 8 }); s.ball([0, -0.36, 0], 0.036, GOLD, { ...o, seg: 7, rows: 5 }); s.at([0, 0.76, 0], [PI / 2, 0, 0], 1, () => { s.loft([[-0.26, 0.105], [-0.24, 0.125], [-0.16, 0.125], [-0.14, 0.1], [0.14, 0.1], [0.16, 0.125], [0.24, 0.125], [0.26, 0.105]].map(([y, r]) => ({ p: [0, y!, 0] as V3, r: r! })), UND.wood, { ...o, seg: 12, caps: true, crease: 30 }); for (const y of [-0.2, 0.2]) s.loft([[y - 0.02, 0.128], [y - 0.015, 0.134], [y + 0.015, 0.134], [y + 0.02, 0.128]].map(([q, r]) => ({ p: [0, q!, 0] as V3, r: r! })), GOLD, { ...o, seg: 12, crease: 30 }); }); });
  rig.lidLean = 0.45; // Lidweg folgt der vorspringenden Wange der Modelldatei
  if (free) return lively({ key: 'npc_osric', geometry: s.finish(), rig, style: 'focus', height: 1.95, stance: { hip: [0, -0.02, 0], hipR: [0, 0, 0], spine: [0.14, 0, 0], chest: [0.16, 0, 0], head: [-0.1, 0.05, 0], R: [-0.16, -0.5, 0.26], dR: [0.3, 0.2, 0.9], L: [0.16, -0.5, 0.28], dL: [-0.3, 0.2, 0.9] }, gait: { sway: 0.6, bob: 0.5, lift: 0.5, swing: 0.3, swingR: 0.3 }, extra: (c: ExtraCtx) => { const S = c.S; pose(S, ring, 0, 0, 0, Math.sin(c.t * 1.6) * 0.06, 0, 0); keys.forEach((b, i) => { S.follow(b); pose(S, b, 0, 0, 0, (i - 2) * 0.3, 0, 0.05 + Math.sin(c.t * 2 + i) * 0.04); }); } }, { seed: 7.7, smile: 0.1, beam: 0.4, lids: 0.14, brows: 0.25, tilt: 0.5, gaze: 0.7 });
  const K = soft();
  return lively({ key: 'councilman', geometry: s.finish(), rig, style: 'maul', height: 1.95, bound: 3, dissolve: '#e0cf9c', wind: 0.4, capsules: CAPSULES, decay: [1.6, 1.4], tip: [0, -0.2, 0.76], opts: { grip2: -0.24, reach: 0.9, wide: 0.02 }, moves: OSRIC_MOVES,
    stance: OSRIC_STANCE, gait: { sway: 0.6, bob: 0.5, lift: 0.5, swing: 0.1, swingR: 0.1 },
    extra: (c: ExtraCtx) => { phases(c); const S = c.S, shut = c.act === 'os_shut' ? ramp(c.u * 17, 0.2, 1.1) : 0, shake = K(c, 'keys', c.act === 'os_keys' ? 1 : 0, 9), stir = lerp(0.12 + 0.5 * c.speed, 1, shake); pose(S, ring, 0, 0, 0, lerp(Math.sin(c.t * 2.7), Math.sin(c.t * 9), shake) * stir * 0.6, 0, (0.5 + 0.5 * Math.cos(c.t * 2.2)) * stir * 0.4); keys.forEach((b, i) => { S.follow(b); pose(S, b, 0, 0, 0, (i - 2) * 0.3 + Math.sin(c.t * 3.3 + i * 2) * stir * 0.35, 0, 0.05 + (0.5 + 0.5 * Math.sin(c.t * 4 + i)) * stir * 0.5); });
      loops.forEach((b, i) => { if (shut < 0.02) tuck(S, b, i < 2 ? 3 : 1); else pose(S, b, 0, 0.012 * Math.sin(c.t * 7 + i * 2) * shut, 0, 0, c.t * (i % 2 ? -0.35 : 0.35) * (i === 1 ? 0 : 1), 0, lerp(1.9, 1, shut)); }); } }, { seed: 7.7, smile: 0, beam: 0.1, lids: 0.06, brows: 0.2, tilt: 0.6, gaze: 1.3 });
}

// ---------------------------------------------------------------- Wenzel
export function wenzel(detail: number): FigureModel {
  const f = folkRig({ shW: 0.215, hipW: 0.108, legU: 0.44, legL: 0.43, armU: 0.32, armL: 0.32, neckH: 0.18, head: 0.265 }, 0.5, 1.22), { rig, H, sh } = f, Y0 = (t: number) => H + (sh - H) * t;
  const CS = { w0: 0.24, w1: 0.44, y0: sh - 0.03, y1: 0.32, z0: -0.15, z1: -0.34, cols: 3, segs: 3, name: 'mantel' }, cn = capeChains(rig, { ...CS, stiff: 0.05, gravity: 7, drag: 3, pad: 0.05 }); const swing = rig.bone('x_glocke', 'wpnR', [rig.at('wpnR')[0], rig.at('wpnR')[1], rig.at('wpnR')[2]]);
  const s = new Sculpt(rig, detail), { P, Y } = rags(s, f, { coat: OCHRE, hem: TEAL, sleeve: OCHRE, belly: 0.04 });
  // halb gelb, halb grün: der Rock der Stadt
  s.plate((u, v) => P(lerp(0.02, PI - 0.02, u), lerp(Y(1.0), Y(0.04), v), 0.012), TEAL, { skin: CORE, nu: 8, nv: 6, from: [0, Y(0.5), 0], thick: 0.012, trimPaint: GOLD, trim: 0.035 }); arm(s, TEAL, { r: 1.05, sleeve: 0.46 });
  s.at([0, Y(0.62), 0], [0, 0, 0], 1, () => { const q = P(-0.02, Y(0.62), 0.022); s.at([0, 0, q[2]], [-0.08, 0, 0], 1, () => { const o = { skin: 'chest', noOcc: true } as const; s.loft([{ p: [0, -0.115, 0], r: [0.01, 0.01] }, { p: [0, -0.05, 0.004], r: [0.07, 0.014] }, { p: [0, 0.07, 0.004], r: [0.08, 0.014] }], GOLD, { ...o, seg: 6, caps: true, crease: 20 }); bell(s, [0, 0.06, 0.028], 0.42, 'chest'); }); }); // Stadtschild mit Glocke
  s.cloth((u, v) => { const a = u * 2 * PI + PI, k = lerp(0.46, 1, v ** 0.7), z = Math.abs(((u * 9) % 1) * 2 - 1); return [Math.sin(a) * 0.28 * k, Y(1.13) - v * (0.13 + 0.1 * z), Math.cos(a) * (Math.cos(a) < 0 ? 0.25 : 0.205) * k - 0.012]; }, SEAL, { skin: 'chest', nu: 27, nv: 3, side: 1, thick: 0.016, hem: GOLD, hemW: 0.14, wear: 0.02 }); // Zackenkragen
  s.keep(() => { cape(s, cn, TEAL, { ...CS, hem: OCHRE, wear: 0.25, folds: 1, nu: 9, nv: 7 }); });
  headed(s, 1.2, (Q, h) => { visage(s, LOUD); hairCap(s, SPOT, { r: 1.06, front: -0.08, back: 0.95 });
    s.both(() => { s.horn([Q(0.03, 0.2, 0.47), Q(0.2, 0.2, 0.46), Q(0.34, 0.32, 0.36)], 0.05 * h, SPOT, { skin: 'head', seg: 5, steps: 5, flat: 0.6 }); for (let i = 0; i < 3; i++) s.horn([Q(0.4, 0.66, -0.08 - i * 0.16), Q(0.47, 0.34, -0.12 - i * 0.16), Q(0.42, 0.06, -0.1 - i * 0.14)], 0.085 * h, SPOT, { skin: 'head', seg: 5, steps: 4, flat: 0.7 }); });
    cap(s, Q, h, [[0.7, 0.5, 0.56, -0.02], [0.9, 0.47, 0.53, -0.04], [1.12, 0.36, 0.4, -0.08], [1.24, 0.1, 0.12, -0.1], [1.25, 0.01, 0.01, -0.1]], OCHRE, { seg: 14, crease: 50 });
    s.cloth((u, v) => { const a = u * 2 * PI, c = Math.cos(a); return Q(Math.sin(a) * lerp(0.48, 0.92, v), 0.72 + 0.26 * v * v * Math.abs(Math.sin(a)) ** 2 - 0.1 * v * c, c * lerp(0.54, 0.98, v) - 0.02); }, TEAL, { skin: 'head', nu: 18, nv: 2, side: 1, from: Q(0, 1.3, 0), thick: 0.02, hem: GOLD, hemW: 0.2 });
    s.cloth((u, v) => { const w = 0.16 * Math.sin((0.15 + 0.8 * v) * PI), q = Q(0.46 + 0.12 * v, 0.86 + 0.75 * Math.sin(v * 2.1), 0.1 - 1.25 * v * v); return [q[0] + (u - 0.5) * w * h, q[1] + Math.abs(u - 0.5) * 0.05, q[2]]; }, PLUME, { skin: 'head', nu: 2, nv: 8, side: 1, thick: 0.012, wear: 0.15, noOcc: true, hem: SEAL, hemW: 0.1 }); });
  // Schriftrolle in der Linken, eine zweite am Gürtel
  const scroll = (k: string | string[]) => { const o = { skin: k as never, noOcc: true } as const; s.tube([[0, -0.2, 0.02], [0, 0.2, 0.02]], 0.026, PAPER, { ...o, seg: 8, steps: 1 }); s.plate((u, v) => [0.03 * Math.sin(v * 3) + 0.012, lerp(-0.17, 0.17, u), 0.03 + v * 0.36], PAPER, { ...o, nu: 2, nv: 5, from: [-1, 0, 0.2], thick: 0.008, trimPaint: UND.linen, trim: 0.06, inner: true, innerShade: () => 0.8 }); for (let i = 0; i < 5; i++) s.plate((u, v) => [0.024 + 0.03 * Math.sin((0.2 + i * 0.15) * 3), lerp(-0.12, 0.12 - (i % 2) * 0.05, u), 0.09 + i * 0.052 + v * 0.013], SPOT, { ...o, nu: 1, nv: 1, from: [-1, 0, 0.2], thick: 0.003, trimPaint: SPOT, trim: 0.1, line: false }); s.ball([0.03, 0.1, 0.375], [0.012, 0.03, 0.03], SEAL, { ...o, seg: 7, rows: 4 }); };
  s.held('L', scroll); s.keep(() => { s.at([-0.21, Y(-0.06), 0.08], [0.5, 0, 0.5], 1, () => s.tube([[0, -0.16, 0], [0, 0.16, 0]], 0.036, PAPER, { skin: 'hips', seg: 8, steps: 1, noOcc: true })); });
  // Ausruferstab: oben das Joch mit der großen Glocke
  s.weapon('R', (k) => { const o = { skin: k, noOcc: true } as const; s.tube([[0, -0.72, 0], [0, 0.2, 0], [0, 0.98, 0]], 0.026, UND.wood, { ...o, seg: 7, steps: 4 }); s.ball([0, -0.74, 0], 0.036, GOLD, { ...o, seg: 7, rows: 5 }); for (const y of [0.34, 0.9]) s.loft([[y - 0.03, 0.03], [y - 0.02, 0.04], [y + 0.02, 0.04], [y + 0.03, 0.03]].map(([q, r]) => ({ p: [0, q!, 0] as V3, r: r! })), GOLD, { ...o, seg: 8, crease: 30 }); s.tube([[0, 0.94, 0], [0.02, 1.12, 0], [0, 1.24, 0], [0, 1.2, 0.16], [0, 1.1, 0.22]], 0.02, UND.iron, { ...o, seg: 6, steps: 10 }); });
  s.weapon('R', () => bell(s, [0, 1.08, 0.22], 1.5, 'x_glocke'));
  return { key: 'town_crier', geometry: s.finish(), rig, style: 'staff', height: 1.95, bound: 3, dissolve: '#e0cf9c', wind: 0.6, capsules: coatCaps(rig, 0.19), decay: [2.7, 1.3], tip: [0, -0.22, 1.0], opts: { grip2: -0.4, reach: 1.1, wide: 0.05 }, moves: CRIER_MOVES,
    life: crierLife, stance: WENZEL, gait: { sway: 1.1, bob: 1, lift: 1, swing: 0.1, swingR: 0.1 },
    extra: (c: ExtraCtx) => { phases(c); void swing; void Y0; } };
}
export const BOSSES_E: Record<string, Builder> = { councilman: (_l, d) => osric(d), town_crier: (_l, d) => wenzel(d), npc_osric: (_l, d) => osric(d, true) };
