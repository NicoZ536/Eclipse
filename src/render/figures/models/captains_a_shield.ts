/** Baldur, der Schildherr: ein Klotz von einem Mann im kantigen, geschwärzten Vollpanzer, der Kopf steckt in einem Topfhelm mit Sehschlitz. Vor sich her schiebt er einen Flügel des Stadttors von Valtheris: Eichenbohlen, Eisenbänder, eine zerbrochene Angel. Das Glied der Kette geht mitten durch das Tor, vorn Klopfer, hinten Griff. In der zweiten Phase brechen Bretter aus dem Tor und seine linke Schulterplatte springt ab. */
import { clamp } from '../../../core/math';
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { ExtraCtx, FigureModel } from '../model';
import { boot, cloth, fist, leather, metal } from '../parts/body';
import { gauntlet, skirt, skirtChains } from '../parts/gear';
import { gesture } from './bosses_gesture';
import { PI, jag, lerp, tuck, type Fn } from './bosses_b_parts';
import { box, sleeve, trouser } from './npcs_parts';
import { aimQ } from './wardens_a_kit';
import { bell, change, drawTrunk, ramp, ring, trunkOf, type Row } from './wardens_b_kit';
import { BLACK, BLACKL, HIDE, HIDED, IRON, OLDGOLD, STEEL, bracer, raw, scratched, shed, shinPlate, shoulder, sunLink } from './captains_a_kit';
import { SHIELD_CLIPS, SHIELD_MOVES, plankHeld } from './captains_a_shield_clips';

const OAK = leather('#a5835a', '#8b6b47', { ...raw, noise: 0.4 }), OAKD = leather('#8a6a48', '#6f5439', { ...raw, noise: 0.4 }), RUST = metal('#6d5a50', '#52433d', { ...raw, metal: 0.35 }), PAD = cloth('#8a8d86', '#6c706c', raw), SKIRT = cloth('#5f6b78', '#49535f', raw), EYE = { c: '#14101a', noise: 0, raw: true, ao: false };
/** halbe Breite des Tors, Unterkante und Scheitel (Griffhöhe = 0) */ const GW = 0.62, LOW = -1.0, HIGH = 0.82;
/** Oberkante des Torbogens */ const arch = (x: number) => HIGH - 0.42 * (1 - Math.sqrt(Math.max(0, 1 - (0.86 * (x + GW)) ** 2 / (4 * GW * GW) * 1.0)));

/** Torflügel um den Griff: +Z außen, +Y oben. `bits` = Knochen der Bretter, die ausbrechen */
function gate(s: Sculpt, k: string, bits: string[]) {
  const n = 6, w = (GW * 2) / n;
  for (let i = 0; i < n; i++) { const x = -GW + w * (i + 0.5), top = arch(x), low = LOW + [0.0, 0.03, -0.02, 0.02, -0.01, 0.05][i]!, p = i % 2 ? OAK : OAKD, part = (y0: number, y1: number, skin: string, seed: number, cutLow: boolean, cutTop: boolean) => { const jl = jag(seed, cutLow ? 0.16 : 0, 3), jt = jag(seed + 5, cutTop ? 0.14 : 0, 3); s.plate((u, v) => [x + (u - 0.5) * w * 0.965, lerp((cutTop ? y1 : arch(x + (u - 0.5) * w)) - jt(u), y0 + jl(u), v), 0.035 + 0.012 * Math.sin(i * 2.3)], p, { skin, side: -1, nu: 2, nv: 4, trim: 0.05, thick: 0.05, raise: 0.002, hatch: 0, crease: 25, noOcc: true, inner: true }); };
    if (i === 5) { part(0.18, top, bits[0]!, 3, true, false); part(low, 0.2, k, 9, false, true); } else if (i === 0) { part(low, -0.52, bits[1]!, 6, false, true); part(-0.5, top, k, 12, true, false); } else part(low, top, k, i, false, false); }
  // drei Eisenbänder mit Nägeln, außen und innen; oben rechts sitzt die zerbrochene Angel
  for (const [y, h] of [[0.4, 0.062], [-0.2, 0.068], [-0.78, 0.062]] as const) for (const m of [1, -1] as const) { s.plate((u, v) => { const x = lerp(-GW - 0.02, GW * (y > 0.3 ? 0.62 : 1.03), u); return [x, y + (0.5 - v) * 2 * h, m > 0 ? 0.105 : 0.008]; }, IRON, { skin: k, side: m > 0 ? -1 : 1, nu: 6, nv: 1, trim: 0.14, trimPaint: BLACKL, thick: 0.022, noOcc: true, crease: 25, inner: true }); if (m > 0) for (let i = 0; i < 6; i++) s.ball([-GW + w * (i + 0.5), y, 0.14], [0.03, 0.03, 0.024], STEEL, { skin: y > 0.3 && i > 4 ? bits[0]! : k, seg: 5, rows: 3, noOcc: true }); }
  s.tube([[-GW - 0.02, 0.4, 0.07], [-GW - 0.13, 0.4, 0.07]], 0.05, RUST, { skin: k, seg: 6, steps: 1, noOcc: true }); s.loft([[-0.14, 0.05], [-0.13, 0.07], [0.05, 0.07], [0.13, 0.03]].map(([y, r]) => ({ p: [-GW - 0.14, 0.4 + y!, 0.07] as V3, r: r! })), RUST, { skin: k, seg: 7, caps: true, crease: 25, noOcc: true }); s.loft([[-0.12, 0.05], [-0.11, 0.07], [0.12, 0.07], [0.13, 0.05]].map(([y, r]) => ({ p: [-GW - 0.12, -0.78 + y!, 0.07] as V3, r: r! })), RUST, { skin: k, seg: 7, caps: true, crease: 25, noOcc: true });
  // Eisenschuh, auf dem er das Tor schleift; Diagonalstrebe innen
  s.plate((u, v) => [lerp(-GW * 0.62, GW * 1.02, u), LOW + 0.12 - 0.17 * v, 0.1], IRON, { skin: k, side: -1, nu: 5, nv: 1, trim: 0.16, trimPaint: BLACKL, thick: 0.026, noOcc: true, crease: 25, inner: true }); s.at([0, -0.48, -0.03], [0, 0, 0.44], 1, () => box(s, [0, 0, 0], [0.06, 0.52, 0.03], OAKD, k, { hatch: 0 }));
  // Sonnenbeschlag in der Mitte, zerkratzt; darin das Glied: vorn Klopfer, hinten Griff
  const boss: Fn = (u, v) => { const x = (u - 0.5) * 2, y = (v - 0.5) * 2; return [x * 0.27, 0.08 - y * 0.27, 0.12 + 0.05 * (1 - Math.max(Math.abs(x), Math.abs(y)) ** 2)]; };
  s.plate(boss, BLACK, { skin: k, side: -1, nu: 4, nv: 4, trim: 0.1, trimPaint: BLACKL, thick: 0.02, crease: 18, noOcc: true, studs: 4 }); scratched(s, boss, [0.5, 0.5], [0.27, 0.27], k, [0, 0.08, 0], 0.032);
  s.at([0, 0.02, 0.03], [0, PI / 2, 0], 1, () => sunLink(s, 0.19, 0.24, 0.05, k));
}

export function shieldLord(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.41, legL: 0.39, ankle: 0.12, foot: 0.22, hipW: 0.19, spine: 0.22, chest: 0.28, shW: 0.4, shH: 0.22, neckH: 0.24, neck: 0.06, armU: 0.4, armL: 0.38, head: 0.3 })); rig.pos[3 * 3 + 2] = 0.05; rig.pos[4 * 3 + 2] = 0.1;
  const H = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), h = rig.body.head, Y = (t: number) => H + (sh - H) * t, mid: V3 = [0, Y(0.5), 0], sk: Skin = ['chest', 'spine', 'hips'];
  const kilt = { y0: Y(0.08), y1: 0.34, r0: [0.32, 0.27] as [number, number], r1: [0.44, 0.42] as [number, number], n: 8, segs: 2, name: 'schurz' }, kn = skirtChains(rig, { ...kilt, stiff: 0.09, gravity: 8, drag: 4, pad: 0.09 });
  const WL = rig.at('wpnL'), WR = rig.at('wpnR'), tor = rig.bone('x_tor', 'wpnL', WL), bits = [rig.bone('x_brett0', 'x_tor', [WL[0] + GW * 0.8, WL[1] + 0.5, WL[2]]), rig.bone('x_brett1', 'x_tor', [WL[0] - GW * 0.8, WL[1] - 0.75, WL[2]])], plate = rig.bone('x_platte', 'shL', rig.at('armL')), held = rig.bone('x_wurfbrett', 'wpnR', WR);
  const s = new Sculpt(rig, detail);

  // ---- Leib: breiter als tief, Brust und Rücken aus geraden Platten
  const T: Row[] = [[-0.28, 0.24, 0.2, 0.21], [-0.08, 0.31, 0.25, 0.26], [0.16, 0.31, 0.26, 0.25], [0.4, 0.33, 0.28, 0.26], [0.68, 0.39, 0.29, 0.28], [0.86, 0.4, 0.23, 0.26], [1.0, 0.3, 0.17, 0.2], [1.1, 0.17, 0.13, 0.15]], trunk = trunkOf(Y, T, 0.72); drawTrunk(s, Y, T, PAD, 0.2);
  const front: Fn = (u, v) => { const a = lerp(-1.4, 1.4, u), q = Math.abs(a) / 1.4, p = trunk(a, lerp(0.99 - 0.14 * q ** 4, 0.4, v), 0.045); return [p[0], p[1], p[2] + 0.05 * Math.max(0, 1 - q * 1.8)]; }; s.plate(front, BLACK, { skin: sk, trimPaint: BLACKL, nu: 6, nv: 3, trim: 0.08, from: mid, thick: 0.034, crease: 18, studs: 7 }); scratched(s, front, [0.5, 0.46], [0.13, 0.22], sk, mid, 0.05);
  const rear: Fn = (u, v) => trunk(PI + lerp(-1.4, 1.4, u), lerp(0.99, 0.34, v), 0.045); s.plate(rear, BLACK, { skin: sk, trimPaint: BLACKL, nu: 6, nv: 3, trim: 0.08, from: mid, thick: 0.03, crease: 18, studs: 7 });
  for (let i = 0; i < 2; i++) s.plate((u, v) => { const a = u * 2 * PI; return trunk(a, 0.36 - i * 0.16 - v * 0.17, 0.05 + 0.012 * i + 0.012 * v); }, BLACK, { skin: ['spine', 'hips'], trimPaint: BLACKL, nu: 12, nv: 1, trim: 0.13, closedU: true, from: [0, Y(0.2), 0], thick: 0.02, crease: 18 });
  // Riemen auf dem offenen Rücken: hier trifft man ihn
  for (const m of [1, -1]) s.cloth((u, v) => { const q = trunk(PI + m * lerp(0.62, -0.3, v) + (u - 0.5) * 0.2, lerp(0.98, 0.36, v), 0.09); return q; }, HIDE, { skin: sk, nu: 2, nv: 5, from: mid, thick: 0.014, crease: 50, hatch: 0.1 });
  skirt(s, kn, SKIRT, { ...kilt, folds: 0.8, foldN: 11, hem: HIDED, nu: 26, nv: 5, wear: 0.08 }); for (const [a, b] of [[-0.42, 0.42], [0.62, 1.4], [-1.4, -0.62], [1.7, 2.6], [-2.6, -1.7]] as const) s.plate((u, v) => { const q = lerp(a, b, u), g = 1 + v * 0.3; return [Math.sin(q) * 0.4 * g, Y(0.08) - v * 0.25, Math.cos(q) * 0.36 * g]; }, BLACK, { skin: ['hips', 'legL', 'legR'], trimPaint: BLACKL, nu: 3, nv: 1, trim: 0.13, from: [0, H, 0], thick: 0.022, crease: 18, studs: 3 });
  ring(s, [0, Y(0.08), 0], [[-0.05, 0.31], [-0.042, 0.355], [0.042, 0.355], [0.05, 0.31]], HIDE, ['hips', 'spine'], { seg: 18, k: 0.86 }); s.plate((u, v) => [(u - 0.5) * 0.17, Y(0.08) + (0.5 - v) * 0.13, 0.325], OLDGOLD, { skin: ['hips', 'spine'], nu: 2, nv: 2, trim: 0.22, from: [0, H, 0], thick: 0.022, crease: 20 });

  // ---- Arme und Beine wie Säulen
  s.both((sd) => { sleeve(s, PAD, { r0: 0.14, r1: 0.105, to: 0.9, puff: 0.08, folds: 1.2 }); shoulder(s, { k: 1.42, lames: 3, mark: sd < 0, up: 0.04, ...(sd > 0 ? { bone: 'x_platte' } : {}) }); bracer(s, { k: 1.62 }); fist(s, IRON, { size: 2 }); gauntlet(s, BLACK, { trim: BLACKL, k: 2.02 });
    trouser(s, PAD, { r: 1.45, to: 0.76 }); boot(s, HIDED, { size: 2, shaft: 0.7, sole: IRON }); shinPlate(s, { k: 1.5 }); });
  s.both(() => { const f = rig.at('footL'); for (let i = 0; i < 3; i++) s.plate((u, v) => { const e = lerp(-1.5, 1.5, u), z = lerp(0.03, 0.23, (i + v * 1.1) / 3), y = 0.15 - z * 0.36; return [f[0] + Math.sin(e) * 0.115, Math.max(0.03, Math.cos(e) * y + 0.02), z]; }, BLACK, { skin: ['footL', 'toeL'], trimPaint: BLACKL, nu: 4, nv: 1, trim: 0.18, from: [f[0], 0, 0.1], thick: 0.016, crease: 22 }); });

  // ---- Kopf: Topfhelm, flach gedeckelt, Kreuzband vorn, ein Sehschlitz
  s.at([0, hd[1] + h * 0.42, hd[2]], [-0.05, 0, 0], 1.16, () => { const o = { skin: 'head' } as const, R = (y: number, r: number, f = 0): { p: V3; r: [number, number]; n: number } => ({ p: [0, y * h, f * h], r: [r * h * 0.94, r * h * 1.1], n: 2.9 });
    s.loft([R(-0.66, 0.5, 0.03), R(-0.5, 0.52, 0.03), R(0.06, 0.52), R(0.42, 0.47, -0.02), R(0.5, 0.4, -0.02), R(0.52, 0.02, -0.02)], BLACK, { ...o, seg: 12, flat: true, crease: 18, hatch: 1.4 });
    s.plate((u, v) => { const a = lerp(-1.1, 1.1, u); return [Math.sin(a) * 0.5 * h, (0.13 - 0.1 * v) * h, Math.cos(a) * 0.61 * h]; }, EYE, { ...o, nu: 6, nv: 1, trim: 0.02, from: [0, 0, 0], thick: 0.01, noOcc: true });
    for (const [y0, y1] of [[0.24, 0.12], [0.04, -0.07]] as const) s.plate((u, v) => { const a = lerp(-1.35, 1.35, u); return [Math.sin(a) * 0.51 * h, lerp(y0, y1, v) * h, Math.cos(a) * 0.615 * h]; }, BLACKL, { ...o, nu: 7, nv: 1, trim: 0.2, from: [0, 0, 0], thick: 0.022, noOcc: true, crease: 22 });
    s.plate((u, v) => { const x = (u - 0.5) * 0.15 * h; return [x, lerp(0.42, -0.66, v) * h, (0.6 - 0.09 * Math.max(0, 0.42 - v) - 0.16 * Math.abs(x / h)) * h + 0.005]; }, BLACKL, { ...o, nu: 2, nv: 4, trim: 0.18, from: [0, 0, 0], thick: 0.026, noOcc: true, crease: 22 }); // Kreuzband
    s.both(() => { for (let i = 0; i < 6; i++) { const a = 0.34 + (i % 3) * 0.2, y = -0.22 - Math.floor(i / 3) * 0.16; s.ball([Math.sin(a) * 0.52 * h, y * h, Math.cos(a) * 0.6 * h], [0.016, 0.022, 0.016], EYE, { ...o, seg: 5, rows: 3, noOcc: true, line: false }); } });
    ring(s, [0, 0.45 * h, -0.02 * h], [[-0.03, 0.44 * h], [-0.02, 0.5 * h], [0.02, 0.48 * h], [0.03, 0.42 * h]], BLACKL, 'head', { seg: 12, k: 1.14 }); });
  s.plate((u, v) => { const a = u * 2 * PI, r = lerp(0.17, 0.29, v); return [Math.sin(a) * r * 1.05, sh + 0.17 - 0.13 * v, 0.03 + Math.cos(a) * r * 0.86]; }, BLACK, { skin: ['chest', 'neck'], trimPaint: BLACKL, nu: 10, nv: 1, trim: 0.16, closedU: true, from: [0, sh, 0], thick: 0.022, crease: 18 });

  // ---- Tor und das Brett, das er wirft
  s.held('L', () => gate(s, 'x_tor', ['x_brett0', 'x_brett1'])); s.held('R', () => { const j = jag(4, 0.12, 3), q = jag(11, 0.14, 3); s.plate((u, v) => [(u - 0.5) * 0.2, lerp(0.42 - j(u), -0.42 + q(u), v), 0.03], OAK, { skin: 'x_wurfbrett', side: -1, nu: 2, nv: 3, trim: 0.06, thick: 0.05, inner: true, hatch: 0, crease: 25, noOcc: true }); for (const y of [0.18, -0.2]) s.ball([0, y, 0.09], [0.03, 0.03, 0.03], STEEL, { skin: 'x_wurfbrett', seg: 5, rows: 3, noOcc: true }); });

  const z = new THREE.Vector3(), up = new THREE.Vector3(), low = new THREE.Vector3(), chest = new THREE.Vector3();
  // Kopf, Knie und Fußspitzen bleiben hinter dem Tor: Reichen sie hindurch, rückt es vor. Genügt das nicht, schwingt die Unterkante nach vorn, aber nur so weit, wie die Oberkante den Kopf nicht trifft.
  const legs = (['shinL', 'shinR', 'toeL', 'toeR'] as const).map((n) => [rig.id(n), n[0] === 's' ? 0.2 : 0.16] as const), skull = [[0.13, 0.02], [0.13, 0.17], [0.2, 0.14], [0.03, 0.15], [0.25, 0.04]] as const, to = new THREE.Vector3(), rise = new THREE.Vector3();
  const FAR = 0.34, STEEP = 0.4;
  const clear = (S: ExtraCtx['S'], out: THREE.Vector3) => {
    // Hält er es unter Kinnhöhe, lehnt es sich höchstens wenig zurück: Sonst läge es auf ihm. Über dem Kopf darf es liegen
    const lean = lerp(1, 0.2, ramp(S.p[B.head]!.y - S.p[B.wpnL]!.y, -0.15, 0.25)); if (out.y > lean) { const k = Math.sqrt((1 - lean * lean) / Math.max(1e-4, 1 - out.y * out.y)); out.set(out.x * k, lean, out.z * k); }
    const upright = 1 - ramp(Math.abs(out.y), 0.45, 0.75); if (upright <= 0) return 0; rise.set(0, 1, 0).addScaledVector(out, -out.y).normalize(); let foot = 0, drop = 1, brow = 0, high = 0.5;
    for (const [b, room] of legs) { to.copy(S.p[b]!).sub(S.p[B.wpnL]!); const below = -to.dot(rise), over = (to.dot(out) + room - 0.1) * ramp(below, 0, 0.3); if (over > foot) { foot = over; drop = Math.max(below, 0.35); } }
    for (const [y, z0] of skull) { to.set(0, y, z0).applyQuaternion(S.q[B.head]!).add(S.p[B.head]!).sub(S.p[B.wpnL]!); const h = to.dot(rise), over = (to.dot(out) - 0.06) * (1 - ramp(h, HIGH - 0.1, HIGH + 0.1)); if (over > brow) { brow = over; high = Math.max(h, 0.3); } }
    let shift = Math.min(FAR, Math.max(foot, brow)), tilt = Math.max(0, foot - shift) / drop; const most = Math.min(STEEP, (shift - brow) / high); if (tilt > most) { tilt = clamp((foot - brow) / (drop + high), -STEEP, STEEP); shift = Math.min(0.5, brow + Math.max(0, tilt) * high); }
    const a = Math.atan(tilt) * upright; out.multiplyScalar(Math.cos(a)).addScaledVector(rise, Math.sin(a)).normalize(); return shift * upright;
  };
  const extra = (c: ExtraCtx) => {
    const S = c.S, q = S.q[tor]!, p = S.p[tor]!, t = c.act === 'phase' ? c.at : c.pt; // Das Tor weist mit der Außenseite in Waffenrichtung; seine Oberkante zeigt nach oben, umgelegt nach vorn
    z.set(0, 0, 1).applyQuaternion(S.q[B.wpnL]!).normalize(); chest.set(0, 0, 1).applyQuaternion(S.q[B.chest]!); up.set(0, 1, 0.62); const ahead = 0.1 + clear(S, z); aimQ(z, up, q); p.copy(S.p[B.wpnL]!).addScaledVector(z, ahead); const flat = ramp(-z.y, 0.45, 0.95); p.z += 0.5 * flat; // umgelegt reicht es vor seine Füße
    // Es steht auf dem Boden oder schleift darüber, nie darin
    let y = 9; for (const [x, d] of [[-GW, LOW], [GW, LOW], [-GW, HIGH - 0.3], [GW, HIGH - 0.4], [0, HIGH]] as const) { low.set(x, d, 0.05).applyQuaternion(q); y = Math.min(y, p.y + low.y); } if (y < 0.03) p.y += 0.03 - y; else p.y -= (y - 0.03) * flat;
    for (const [i, d, at] of [[0, [1.1, 1.3, 0.9], 0.95], [1, [-1.2, 0.8, 1.1], 1.1]] as const) { const b = bits[i]!; S.follow(b); shed(S, b, B.wpnL, c.phase, t, at, d as unknown as V3, 4); } shed(S, plate, B.chest, c.phase, t, 1.25, [1.4, 1.1, -0.3], 5);
    const w = plankHeld(c.act, c.u); if (w < 0.05) tuck(S, held, B.wpnR); else S.s[held] = w;
  };
  // Ruhe: lehnt schwer hinter dem Tor, rückt es zurecht oder schlägt mit der Faust dagegen
  const life = (c: ExtraCtx) => { if (c.clip) return; const p = c.P, t = c.t, w = Math.min(1, c.speed * 3), b = Math.sin(t * 1.3), up2 = change(c, 1.6, 0.5); p[C.chest]! -= 0.03 * b; p[C.head]! += 0.02 * b; p[C.R + 1]! += 0.02 * b; p[C.spine]! += 0.06 * w + 0.05 * up2; p[C.L + 1]! += 0.06 * w; const g = gesture(c, 5.4, 1.9), k = g.k; if (!k) return;
    if (g.n % 2) { const a = Math.max(bell(g.u, 0.2, 0.32, 0.34, 0.42), bell(g.u, 0.5, 0.62, 0.64, 0.72)); p[C.R]! += 0.3 * k; p[C.R + 1]! += 0.24 * k; p[C.R + 2]! += (0.0 + 0.34 * a) * k; p[C.chest + 1]! += 0.12 * a * k; } else { const a = Math.sin(g.u * PI); p[C.L + 1]! += 0.16 * a; p[C.hip + 1]! -= 0.05 * a; p[C.chest]! -= 0.1 * a; p[C.head + 1]! += 0.5 * Math.sin(g.u * PI * 2) * k; } };
  return {
    key: 'cap_shield', geometry: s.finish(), rig, style: 'shield', height: 2.2, size: 1.12, bound: 3, tip: [0, 0, 0.3], extra, life, clips: SHIELD_CLIPS, moves: SHIELD_MOVES, dissolve: '#ffd58a', wind: 0.6, opts: { handL: 'grip', reach: 0, wide: 0.06, toeOut: 0.26 },
    stance: { hip: [0, -0.14, 0], hipR: [0.1, -0.1, 0], spine: [0.14, 0.02, 0], chest: [0.1, -0.04, 0], head: [-0.24, 0.08, 0], R: [-0.5, -0.66, 0.4], dR: [0.2, 0.1, 1], L: [-0.26, -0.36, 0.72], dL: [0.06, 0.05, 1], fR: [-0.06, 0, -0.26], fL: [0.05, 0, 0.18] },
    gait: { swing: 0, swingR: 0.35, stride: 0.86, bob: 1.1, sway: 1.5, lean: 0.8 },
  };
}
