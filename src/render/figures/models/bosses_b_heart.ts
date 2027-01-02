/** Das Herz der Eclipse: schwarze Sonne mit goldenem Strahlenkranz, davor eine schwebende Gestalt aus schwarzem Glas mit Goldnähten, Porzellanmaske und schlagendem Kristallherz. */
import { turning } from '../anim/turning';
import { type BufferGeometry, Quaternion, Vector3 } from 'three';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import { C } from '../anim/pose';
import type { Actor } from '../../../contracts/sim';
import type { GameSession } from '../../../contracts/app';
import type { ExtraCtx, FigureModel } from '../model';
import { cloth, glow, metal } from '../parts/body';
import { chainSkin, skirt, skirtChains } from '../parts/gear';
import { floatClips } from './bosses_b_clips';
import { HEART_CLIPS, HEART_MOVES } from './bosses_b_heart_clips';
import { about } from './enemies_b_bits';
import { DEEP, EDGE, GLASS, GOLD, SEAM, VOID, blackSun, crystalHeart, facelessMask, glassArm, shard } from './bosses_b_heart_parts';
import { PI, hash, jag, lerp, onto, phases, pose, relic, soft, swell, tuck, type Fn } from './bosses_b_parts';
const angle = turning();

const ROBE = cloth('#54477c', '#33294e', { raw: true, noise: 0.2 }), VEIL = cloth('#b3a2cc', '#6c5890', { raw: true, noise: 0.2 }), RIFT: Paint = { c: '#c0b2da', raw: true, metal: 0.4, noise: 0.2 }, GILT: Paint = { c: '#dcae5c', raw: true, noise: 0.3 };

/** Lage der Nabe zur Sonnenmitte: Mitte der Öffnung in blackSun */
const HUB: V3 = [0.072, -0.096, 0], OFF = new Vector3(), FALL = new Vector3(), FLAT = new Quaternion(), AXIS = new Vector3(1, 0, 0), ANCH = new Vector3(), UPRIGHT = new Quaternion();

const KERNEL = glow('#b8581c', 0.6, '#ffe2a0'), CRUST = metal('#5a4f7c', '#3a3258', { raw: true, metal: 0.8, noise: 0.1 });
/** Radius der Sonnenöffnung in blackSun (HOLE · R) und Sprungversatz dort, damit die Risse der Nabe die Goldnähte der Scheibe fortsetzen */
const HOLE = 0.23, seamAt = (cuts: number[], e: number, R: number, h: V3) => { const i = e % (cuts.length - 1), a = cuts[e]! + (hash(i * 5.3 + HOLE * 9) - 0.5) * (0.12 / HOLE), t = Math.atan2(Math.sin(a) * R - h[0], Math.cos(a) * R - h[1]); return e && t < 0.8 ? t + 2 * PI : t; };
/** Vorderseite der Nabe: glühende Kernsonne mit eigenem Flammenkranz unter einer geborstenen Glaskruste. Die Krustenstücke hängen an den Sonnenstücken: Phase 1 fast geschlossen, danach reißt sie auf und gibt den Kern frei. */
function hub(s: Sculpt, c: V3, h: V3, R: number, cuts: number[], pieces: string[], core: string) {
  const o: V3 = [c[0] + h[0], c[1] + h[1], c[2]], at = (a: number, k: number, z: number): V3 => [o[0] + Math.sin(a) * k, o[1] + Math.cos(a) * k, o[2] + z];
  // Kernsonne: flach geschliffen, Spitze außermittig
  onto(s, at(0, 0, 0.1), [0, 0, 1], 0.4, () => s.loft([{ p: [0, -0.02, 0], r: 0.172, v: 0 }, { p: [0, 0.004, 0], r: 0.155, v: 0.15 }, { p: [0.008, 0.018, 0.006], r: 0.082, v: 0.7 }, { p: [0.02, 0.026, 0.012], r: 0.004, v: 1 }], KERNEL, { skin: core, seg: 9, flat: true, crease: 8, noOcc: true }));
  // kleine schwarze Sonne auf dem Kern: Fleck mit ungleichen Strahlen, ein zusammenhängendes Teil, damit die Netzvereinfachung es behält
  const star = s.begin({ skin: core, crease: 60, noOcc: true, line: false }), dark = (a: number, k: number) => s.vert(at(a, k, 0.118 + 0.018 * (1 - k / 0.17)), VOID, core), mid = dark(0, 0.001), foot = Array.from({ length: 8 }, (_, i) => dark((i / 8) * 2 * PI, 0.026));
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5 + 0.35 * (hash(i + 30) - 0.5)) / 8) * 2 * PI, l = i % 2 ? 0.105 : 0.16, p = foot[i]!, q = foot[(i + 1) % 8]!, x = dark(a - 0.13, l * 0.55), y = dark(a + 0.13, l * 0.55), e = dark(a + 0.16 * (hash(i + 5) - 0.5), l); s.tri(mid, q, p); s.quad(p, q, y, x); s.tri(x, y, e); }
  s.end(star);
  // Flammenkranz: lange Zungen unter der Kruste hervor, dazwischen Glutrippen die schwarze Flanke hinauf; von schräg oben bliebe sie sonst ein leerer dunkler Rand
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI + 0.25 * (hash(i + 20) - 0.5), l = 0.085 + 0.03 * hash(i + 7); if (i % 2) s.horn([at(a, 0.198, -0.03), at(a + 0.1, 0.2, 0.03), at(a - 0.06, 0.172, 0.095)], 0.034, SEAM, { skin: core, seg: 3, steps: 2, flat: 0.5, taper: 1.1, noOcc: true }); else s.horn([at(a, 0.145, 0.088), at(a + 0.06, 0.165 + l * 0.5, 0.092), at(a + 0.2, 0.17 + l, 0.082)], 0.036, SEAM, { skin: core, seg: 3, steps: 2, flat: 0.5, taper: 1.3, noOcc: true }); }
  s.tube(Array.from({ length: 13 }, (_, i) => at((i / 12) * 2 * PI + 0.2, 0.192 + 0.012 * hash((i % 12) + 40), -0.03)), (t) => 0.017 * (0.75 + 0.5 * Math.abs(Math.sin(t * 9.42))), GOLD, { skin: core, seg: 3, steps: 12, noOcc: true });
  pieces.forEach((skin, q) => {
    const a0 = seamAt(cuts, q, R, h), a1 = seamAt(cuts, q + 1, R, h), out = 0.172 + 0.014 * hash(q + 2);
    relic(s, (u, v) => { const k = lerp(0.022, out - 0.02 * Math.abs(u - 0.4), v), g = 0.011 / k, a = lerp(a0 + g, a1 - g, u); return at(a, k, 0.118 + 0.05 * Math.sqrt(Math.max(0, 1 - (k / 0.2) ** 2)) + 0.01 * hash(q)); }, CRUST, { skin, from: [o[0], o[1], o[2] - 0.2], nu: 2, nv: 2, edge: GOLD, thick: 0.014, inner: true, hatch: q % 2 ? 0.1 : 1.4 });
  });
}
/** Nachbarstücke der Sonne teilen sich exakt dieselben Bruchkanten; die Netzvereinfachung (core/lod.ts) verschweißt solche Punkte und spannt beim Auseinanderdriften schwarze Bahnen. Ein Millimeter Abstand trennt sie. */
function part(g: BufferGeometry, bones: number[], cuts: number[]) {
  const P = g.getAttribute('position'), B = g.getAttribute('skinIndex'); for (let i = 0; i < P.count; i++) { const q = bones.indexOf(B.getX(i)); if (q < 0) continue; const a = (cuts[q]! + cuts[q + 1]!) / 2; P.setX(i, P.getX(i) + Math.sin(a) * 0.001); P.setY(i, P.getY(i) + Math.cos(a) * 0.001); }
}

interface Turn { roll: number; yaw: number; on: number; at: number; spin: number }
const turns = new WeakMap<object, Turn>();
/** Drehung von Scheibe und Leib, einmal je Bild fortgeschrieben */
function turnOf(c: ExtraCtx): Turn {
  let m = turns.get(c.S); if (!m) turns.set(c.S, (m = { roll: 0, yaw: 0, on: 0, at: -1, spin: 0.15 })); if (m.at === c.t) return m; m.at = c.t; const live = Number.isFinite(c.sig), k = 1 - Math.exp(-7 * c.dt);
  const want = c.clip === 'stagger' ? 0.03 : c.clip ? 0.9 : live ? 1.4 : 0.16; m.spin += (want - m.spin) * k; if (live) { const d = Math.atan2(Math.sin(c.sig - m.yaw), Math.cos(c.sig - m.yaw)); if (m.on < 0.02) m.yaw = c.sig; else { const e = d * (1 - Math.exp(-14 * c.dt)); m.yaw += e; m.roll += e; } }
  m.on += ((live ? 1 : 0) - m.on) * k; m.roll += m.spin * c.dt; return m;
}
/** Zusammenfalten vor dem Sprung, Aufklappen danach */
const foldAt = (u: number) => (u < 0.55 ? 0 : u < 1 ? ((u - 0.55) / 0.45) ** 2 : u < 2 ? 1 : Math.max(0, 1 - (u - 2) * 3.6));

export function eclipseHeart(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.5, legL: 0.5, ankle: 0.1, hipW: 0.1, spine: 0.2, chest: 0.3, neckH: 0.36, neck: 0.1, shH: 0.27, shW: 0.34, armU: 0.5, armL: 0.5, head: 0.36, foot: 0.14 }));
  rig.pos[3 * 3 + 2] = 0.03; rig.pos[4 * 3 + 2] = 0.07;
  const hip = rig.body.hipH, sh = rig.at('armL')[1], ch = rig.at('chest')[1], HC: V3 = [0.015, ch + 0.07, 0.2];
  // Unterleib: Glocke aus Schatten, darüber lange Bahnen; Schleier hängen von den Unterarmen
  const robe = { y0: hip + 0.16, y1: 0.02, r0: [0.17, 0.14] as [number, number], r1: [0.5, 0.46] as [number, number], n: 8, segs: 4 }, rn = skirtChains(rig, { ...robe, stiff: 0.1, gravity: 2.4, drag: 2.6, collide: false });
  const bands = [[0.0, 1.0, 0.13], [0.95, 0.84, 0.12], [2.1, 1.05, 0.14], [3.3, 1.16, 0.16], [4.35, 0.98, 0.14], [5.45, 0.88, 0.12]].map(([a, l, w], i) => { const pts: V3[] = [0, 1, 2, 3, 4].map((k) => { const t = k / 4, r = 0.17 + 0.4 * t ** 0.75; return [Math.sin(a! + t * 0.12) * r * 1.06, hip + 0.18 - t * l! * 1.12, Math.cos(a! + t * 0.12) * r - t * t * 0.08]; }), n = 'bahn' + 'abcdef'[i]!; rig.chain(n, 'hips', pts, { stiff: 0.07, gravity: 1.6, drag: 2.4, collide: false }); return { n, a: a!, w: w!, pts }; });
  const f0 = rig.at('foreL'), h0 = rig.at('handL'), sleeve: V3[] = [0, 1, 2, 3].map((k) => [lerp(f0[0], h0[0], 0.45) + k * 0.02, lerp(f0[1], h0[1], 0.45) - k * 0.2, -0.05 - k * 0.07]); for (const [n, m] of [['schleierL', 1], ['schleierR', -1]] as const) rig.chain(n, m > 0 ? 'foreL' : 'foreR', sleeve.map(([x, y, z]): V3 => [m * x, y, z]), { stiff: 0.06, gravity: 3, drag: 2.2, collide: false });
  // Zusatzknochen
  const SC: V3 = [0, sh + 0.2, -0.56], cuts = [0.35, 1.5, 2.75, 3.75, 5.1, 0.35 + 2 * PI], pieces = cuts.slice(0, 5).map((_, i) => 'x_sonne' + i), sun = pieces.map((n) => rig.bone(n, 'chest', SC)), back = rig.bone('x_sonnenherz', 'chest', [SC[0] + HUB[0], SC[1] + HUB[1], SC[2]]), heart = rig.bone('x_herz', 'chest', HC), halo = rig.bone('x_glut', 'chest', HC);
  const doorL = rig.bone('x_rippenL', 'chest', [0.25, HC[1], 0.0]), doorR = rig.bone('x_rippenR', 'chest', [-0.25, HC[1], 0.0]), hd = rig.at('head'), mk = (['x_maskeL', 'x_maskeR', 'x_maskeM'] as const).map((n, i) => rig.bone(n, 'head', [[0.08, -0.08, -0.05][i]!, hd[1] + [0.16, 0.12, 0.34][i]!, 0.12]));
  const orbit = Array.from({ length: 7 }, (_, i) => rig.bone('x_splitter' + i, 'chest', [0, HC[1] - 0.15 + (i % 3) * 0.16, 0]));
  const s = new Sculpt(rig, detail), from: V3 = [0, ch + 0.1, 0], trunk: Skin = ['hips', 'spine', 'chest'];

  // ---- Rumpf: schlanke Taille, breite Brust; Glasplatten mit Goldnaht rahmen die Herzkammer
  s.loft(([[hip - 0.1, 0.1, 0.09, 0], [hip + 0.08, 0.15, 0.12, 0], [hip + 0.24, 0.125, 0.1, 0], [ch, 0.18, 0.12, -0.02], [ch + 0.14, 0.235, 0.13, -0.03], [sh - 0.02, 0.26, 0.12, -0.02], [sh + 0.05, 0.16, 0.09, 0], [sh + 0.12, 0.075, 0.07, 0.03]] as const).map(([y, x, z, d]) => ({ p: [0, y, d] as V3, r: [x, z] as [number, number] })), DEEP, { skin: trunk, seg: 12, flat: true, crease: 26, caps: true });
  s.ball([HC[0], HC[1], HC[2] - 0.13], [0.19, 0.24, 0.11], VOID, { skin: 'chest', seg: 10, rows: 6, noOcc: true });
  const torsoFn = (a0: number, a1: number, y0: number, y1: number): Fn => (u, v) => { const a = lerp(a0, a1, u), y = lerp(y0, y1, v), t = (y - hip) / (sh - hip), k = lerp(0.15, 0.29, Math.min(1, Math.max(0, (t - 0.2) / 0.6))) * (t > 0.88 ? 1 - (t - 0.88) * 1.4 : 1); return [Math.sin(a) * k, y, Math.cos(a) * (0.13 + 0.07 * Math.exp(-(((t - 0.7) / 0.3) ** 2)))]; };
  s.both((sd) => {
    const bay = (v: number) => 0.4 * Math.sqrt(Math.max(0, 1 - ((v - 0.44) / 0.5) ** 2));
    const g = relic(s, torsoFn(0.06, 1.55, sh + 0.05, ch - 0.18), GLASS, { skin: ['chest', 'spine'], from, nu: 5, nv: 6, edge: EDGE, thick: 0.022, hatch: 1.2, cut: { u0: (v) => bay(v) + jag(sd > 0 ? 3 : 8, 0.07, 6)(v) } }); s.crack(g, sd > 0 ? [[0.03, 0.2], [0.3, 0.16], [0.55, 0.28], [0.98, 0.2]] : [[0.03, 0.7], [0.4, 0.74], [0.6, 0.6], [0.98, 0.66]], 0.026, SEAM, { skin: ['chest', 'spine'], from, lift: 0.026 });
    relic(s, torsoFn(0.04, 1.5, ch - 0.14, hip + 0.02), GLASS, { skin: trunk, from: [0, hip + 0.15, 0], nu: 4, nv: 3, edge: EDGE, thick: 0.02, cut: { v1: (u) => 0.45 * u } });
    // Rippen aus Gold: greifen um das Herz und öffnen sich je Phase
    s.keep(() => { for (let i = 0; i < 3; i++) { const y = HC[1] + 0.13 - i * 0.12, q = [0.09, 0.11, 0.1][i]!; s.tube([[0.27, y + 0.04, 0.02], [0.255, y + 0.02, 0.15], [0.19, y - 0.01, 0.265], [q, y - 0.045, 0.32]], (t) => 0.044 * (1 - 0.7 * t ** 2.4), GOLD, { skin: 'x_rippenL', seg: 5, steps: 7, crease: 20, flat: 0.8 }); } });
    // Schultern: drei übereinandergreifende Glasschwingen, links höher gezogen
    const up = sd > 0 ? 1.18 : 0.92; for (let i = 2; i >= 0; i--) { const wing = relic(s, (u, v) => { const z = (u - 0.5) * (0.42 - i * 0.03) * (1 - v * 0.45), x = 0.1 + i * 0.075 + v * (0.4 + i * 0.045) * up; return [x, sh + 0.1 - i * 0.055 + (0.12 * v - 0.16 * v * v) * up + (v ** 3) * 0.16 * up - Math.abs(z) * (0.5 - 0.2 * v), z - 0.02 - v * 0.06]; }, i === 1 ? DEEP : GLASS, { skin: () => ['shL', 0.62, 'chest', 0.38], from: [0.1, sh - 0.3, 0], nu: 5, nv: 4, edge: i ? RIFT : EDGE, trim: GOLD, trimW: 0.1, sides: i ? [] : ['v1'], thick: 0.03, inner: true, cut: { v1: (u) => 0.42 * Math.abs(u - 0.4) * 1.6 }, ridge: (u) => 0.03 * Math.exp(-(((u - 0.45) / 0.09) ** 2)) }); if (i === 0) s.crack(wing, [[0.44, 0.02], [0.36, 0.3], [0.5, 0.52], [0.42, 0.9]], 0.028, SEAM, { skin: () => ['shL', 0.62, 'chest', 0.38], from: [0.1, sh - 0.3, 0], lift: 0.06 }); }
    glassArm(s, sd);
    // Schleier vom Unterarm
    const sk = chainSkin(rig, ['schleierL']); s.cloth((u, v) => { const f = Math.min(2.999, v * 3), k = Math.floor(f), q = f - k, a = sleeve[k]!, b = sleeve[k + 1]!, x = (u - 0.5) * 2, w = 0.13 + 0.05 * Math.sin(v * PI); return [lerp(a[0], b[0], q) + x * w * 0.3 * (1 - v * 0.4), lerp(a[1], b[1], q) - x * w * 0.92 * (1 - v * 0.35), lerp(a[2], b[2], q) + 0.05 * Math.sin(x * 4 + v * 3) * (0.3 + v)]; }, VEIL, { skin: sk, nu: 6, nv: 8, side: 1, wear: 0.34, thick: 0.012, edge: GILT, edgeW: 0.12, shade: (u, v) => 0.8 + 0.32 * Math.cos(u * 14 + v * 2) });
  });
  // Rückenplatte und Kragen aus Splittern
  relic(s, (u, v) => { const q = torsoFn(-1.5, 1.5, sh + 0.06, hip + 0.12)(u, v); return [q[0], q[1], -q[2] * 0.95 - 0.02]; }, GLASS, { skin: trunk, from, nu: 7, nv: 4, edge: EDGE, thick: 0.022, cut: { v1: (u) => 0.4 * Math.abs(u - 0.5) * 2 } });
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.44, l = [0.3, 0.44, 0.56, 0.38, 0.62, 0.5, 0.34][i]!, x = Math.sin(a), z = -Math.cos(a); shard(s, [[x * 0.14, sh + 0.04, z * 0.09], [x * 0.24, sh + 0.12 + l * 0.35, z * 0.19 - 0.02], [x * (0.27 + l * 0.12), sh + 0.1 + l, z * 0.24 - 0.04]], 0.08, i % 2 ? GLASS : DEEP, 'chest', 0.35); s.tube([[x * 0.17, sh + 0.12, z * 0.12 + 0.03], [x * 0.24, sh + 0.12 + l * 0.35, z * 0.17 + 0.015], [x * (0.262 + l * 0.1), sh + 0.1 + l * 0.8, z * 0.22 - 0.01]], (t) => 0.024 * (1 - t * 0.6), GOLD, { skin: 'chest', seg: 4, steps: 3, noOcc: true }); }

  s.keep(() => about(s, HC, 0.8, () => crystalHeart(s, HC, 'x_herz', 'x_glut', 'chest'))); about(s, hd, 1.32, () => facelessMask(s, ['x_maskeL', 'x_maskeR', 'x_maskeM'])); // helle Maske als ruhender Punkt vor der schwarzen Sonne

  // ---- Unterleib aus Schattenbahnen
  skirt(s, rn, ROBE, { ...robe, wear: 0.42, folds: 1.5, foldN: 7, nu: 26, nv: 8, bulge: 0.22 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI + 0.5, l = 0.34 + 0.16 * hash(i + 1), c = Math.cos(a), d = Math.sin(a); shard(s, [[d * 0.12, hip + 0.2, c * 0.1], [d * 0.22, hip + 0.06, c * 0.19], [d * 0.27, hip - l, c * 0.25]], 0.1, i % 2 ? DEEP : GLASS, ['hips', 'spine'], 0.35); }
  bands.forEach((b, i) => { const sk = chainSkin(rig, [b.n]), tx = Math.cos(b.a), tz = -Math.sin(b.a), P = b.pts; s.cloth((u, v) => { const f = Math.min(3.999, v * 4), k = Math.floor(f), q = f - k, a = P[k]!, c = P[k + 1]!, w = b.w * (0.55 + 0.95 * v ** 0.8), x = (u - 0.5) * 2, bow = 0.035 * Math.cos(x * 1.6) + 0.02 * Math.sin(x * 5 + v * 5 + i); return [lerp(a[0], c[0], q) + tx * w * x + Math.sin(b.a) * bow, lerp(a[1], c[1], q), lerp(a[2], c[2], q) + tz * w * x + Math.cos(b.a) * bow]; }, VEIL, { skin: sk, nu: 7, nv: 9, from: [0, hip - 0.3, 0], wear: 0.42, thick: 0.012, edge: GILT, edgeW: 0.11, shade: (u, v) => 0.85 + 0.3 * Math.cos(u * 9 + v * 4) - 0.12 * v }); });
  s.loft([{ p: [0, hip + 0.14, 0], r: [0.17, 0.145] }, { p: [0, hip + 0.15, 0], r: [0.195, 0.165] }, { p: [0, hip + 0.2, 0], r: [0.19, 0.16] }, { p: [0, hip + 0.21, 0], r: [0.16, 0.13] }], GOLD, { skin: ['hips', 'spine'], seg: 14, flat: true, crease: 25 });

  // ---- Sonne und kreisende Splitter
  s.keep(() => { blackSun(s, SC, 0.8, cuts, pieces, 'x_sonnenherz'); hub(s, SC, HUB, 0.8, cuts, pieces, 'x_sonnenherz'); });
  s.keep(() => orbit.forEach((_, i) => { const n = 'x_splitter' + i, l = 0.14 + 0.09 * hash(i); s.at(rig.at(n), [0.4 * hash(i), i, 0.5], 1.35, () => { s.loft([{ p: [0, -l, 0], r: [0.005, 0.005] }, { p: [0.01, -l * 0.2, 0], r: [0.07, 0.03] }, { p: [0, l * 0.4, 0], r: [0.055, 0.028] }, { p: [-0.01, l * 1.3, 0], r: [0.004, 0.004] }], GLASS, { skin: n, seg: 5, crease: 10 }); s.tube([[0.03, -l * 0.6, 0.026], [0.015, l * 0.2, 0.034], [0, l * 0.9, 0.012]], 0.018, GOLD, { skin: n, seg: 4, noOcc: true }); }); }));

  const restC = rig.at('chest'), glow = soft();
  const extra = (c: ExtraCtx) => {
    const p = phases(c), S = c.S, t = c.t, b_ = turnOf(c), hot = glow(c, 'hot', c.clip && c.clip !== 'hit' && c.clip !== 'death' && c.clip !== 'stagger' ? 1 : 0, 9), rate = 0.85 + (c.phase >= 2 ? 0.3 : 0) + (c.phase >= 3 ? 0.45 : 0), q = (c.clock * rate) % 1, beat = (c.clip === 'stagger' ? 0.5 : 1) * (Math.exp(-(((q - 0.08) / 0.06) ** 2)) + 0.65 * Math.exp(-(((q - 0.3) / 0.07) ** 2))), dead = c.clip === 'death' ? Math.max(0, 1 - c.u * 1.2) : 1;
    S.s[heart] = (0.94 + 0.3 * beat + 0.08 * p.a + 0.1 * p.b) * (0.6 + 0.4 * dead); S.s[halo] = (0.92 + 0.5 * beat + 0.1 * p.a + 0.14 * p.b) * (0.4 + 0.6 * dead);
    const seal = c.act === 'eh_sealed' && c.u < 1 ? Math.min(1, c.u * 1.15) : 0, burst = c.pt < 9 ? Math.exp(-(((c.pt - 1.6) / 0.35) ** 2)) : 0, fold = c.act === 'eh_fold' ? foldAt(c.u) : 0, o = (0.16 * beat + 0.5 * p.a + 0.5 * p.b + 0.2 * hot + 0.6 * burst + (c.clip === 'stagger' ? 0.7 : 0)) * (1 - 0.9 * seal); pose(S, doorL, 0.02 * o, 0, 0, 0, o * 0.95, 0.1 * p.b); pose(S, doorR, -0.02 * o, 0, 0, 0, -o * 0.95, -0.1 * p.b);
    // Maske: feiner Sprung, dann klafft sie, zuletzt treiben die Stücke
    const m = p.a * 0.4 + p.b * 1.0 + (1 - dead) * 1.2; pose(S, mk[0]!, 0.05 * m, 0.012 * m * swell(t, 1.3), 0.01 * m, 0, 0.42 * m, -0.14 * m); pose(S, mk[1]!, -0.055 * m, -0.03 * m + 0.012 * m * swell(t, 1.3, 1), 0.01 * m, 0, -0.5 * m, 0.2 * m); pose(S, mk[2]!, -0.03 * m, 0.1 * m, 0.03 * m, -0.4 * m, -0.2 * m, 0.25 * m);
    // Sonne neigt sich zum Betrachter und sinkt von hinten gesehen, damit Kopf und Schultern sichtbar bleiben; ihre Stücke lösen sich in späteren Phasen
    const edge = Math.atan2(c.view.x, c.view.z) + 1.5, h = Math.max(0.3, Math.hypot(c.view.x, c.view.z)), tilt = (-0.6 * c.view.z) / h, turn = 0.3 * c.view.x, low = 0.14 * Math.max(0, -c.view.z / h), gap = (0.05 * p.a + 0.17 * p.b + 0.05 * hot + 0.42 * burst + (c.clip === 'stagger' ? 0.16 : 0)) * (1 - seal) + (c.act === 'eh_sealed' && c.u >= 1 ? 0.4 * Math.exp(-(c.u - 1) * 1.4) : 0) + 0.5 * (1 - dead), roll = b_.roll * dead;
    // Die Scheibe hängt am Rumpf, kippt aber kaum mit: sonst läge sie beim Vorbeugen als Deckel über der Gestalt
    ANCH.set(SC[0] - restC[0], SC[1] - restC[1], SC[2] - restC[2]).add(S.p[2]!); const free = 0.86 * dead; for (const b of sun) { S.q[b]!.slerp(UPRIGHT, free); S.p[b]!.lerp(ANCH, free); } S.q[back]!.slerp(UPRIGHT, free); S.p[back]!.lerp(OFF.set(...HUB).add(ANCH), free);
    for (let i = 0; i < sun.length; i++) {
      const b = sun[i]!, a = (cuts[i]! + cuts[i + 1]!) / 2, g = gap * (0.8 + 0.4 * hash(i)) + 0.012 * p.b * swell(t, 0.9, i * 1.7); pose(S, b, 0, 0.02 * swell(t, 0.9) - low, 0, tilt * (1 - fold), turn * (1 - fold) + edge * fold, roll, (1 + 0.035 * beat) * (1 + 0.1 * seal)); pose(S, b, Math.sin(a) * g, Math.cos(a) * g, 0.05 * p.b * swell(t, 0.7, i * 2), (0.34 * p.b + 0.5 * burst) * (1 - seal) * swell(t, 0.9, i), (0.34 * p.b + 0.5 * burst) * (1 - seal) * swell(t, 0.8, i * 3), (p.a * 0.02 + p.b * 0.09) * (1 - seal) * (i % 2 ? 1 : -1), S.s[b]!);
      if (dead < 1) { // Tod: jedes Stück fällt für sich und liegt am Ende flach um den Leib
        const f = Math.min(1, Math.max(0, (c.u - 0.42 - 0.05 * ((i * 2) % 5)) / 0.24)), e = f * f; S.p[b]!.lerp(FALL.set(Math.sin(a) * 0.3, 0.05 + 0.022 * i, -0.3 - Math.cos(a) * 0.3), e); S.q[b]!.slerp(FLAT.setFromAxisAngle(AXIS, -PI / 2 + 0.05 * (i % 3 ? 1 : -1)), e); S.s[b] = lerp(S.s[b]!, 1, e);
      }
    }
    // Herzschein in der Sonnenmitte: leuchtet nach hinten, wo Leib und Sonne das Herz selbst verdecken; wächst je Phase
    if (dead < 0.02) tuck(S, back, 2); else { // dreht um die Sonnenmitte wie die Stücke, sonst rutscht die Nabe beim Neigen aus ihrer Öffnung
      S.p[back]!.sub(OFF.set(...HUB).applyQuaternion(S.q[back]!)); pose(S, back, 0, 0.02 * swell(t, 0.9) - low, 0, tilt * (1 - fold), turn * (1 - fold) + edge * fold, roll, dead * (0.92 + 0.3 * beat + 0.3 * seal + 0.2 * p.a + 0.3 * p.b)); S.p[back]!.add(OFF.set(...HUB).applyQuaternion(S.q[back]!));
    }
    for (let i = 0; i < orbit.length; i++) { const b = orbit[i]!, on = (i < 2 ? 1 : i < 5 ? p.a : p.b) * dead; if (on < 0.02) { tuck(S, b, 0); continue; } const w = b_.roll * 1.6 + t * (0.2 + 0.1 * (i % 3)) + (i * 2 * PI) / (i < 2 ? 2 : 5) + i, r = (0.8 + 0.1 * (i % 3) + 0.12 * p.b + 0.16 * hot + 0.7 * burst) * (1 - 0.55 * seal) * (1 - 0.8 * fold); pose(S, b, Math.sin(w) * r * on, swell(t, 1.1, i * 2) * 0.09, Math.cos(w) * r * on, t * 0.4 + i, t * 0.7, 0.4 * swell(t, 1, i), on); }
  };
  // Schweben lebt: tiefes Heben und Senken, treibende Arme; bei Salve und Strahlen dreht der ganze Leib mit
  const life = (c: ExtraCtx) => {
    const P = c.P, t = c.t, d = turnOf(c); if (c.clip === 'death') return; if (d.on > 0.01) P[C.root]! += d.yaw * d.on;
    if (c.clip) return; const br = Math.sin(t * 1.5), w = Math.min(1, c.speed * 2.2); P[C.root + 3]! += 0.09 * br; P[C.root + 2]! += 0.05 * Math.sin(t * 0.7); P[C.hipR]! += 0.3 * w; /* an der Hüfte statt an der Wurzel: So bleibt die Vorlage beim Umdrehen am Leib */ P[C.root + 3]! += 0.07 * w * Math.sin(t * 4.2); P[C.hipR + 2]! += 0.15 * w * Math.sin(t * 2.1); P[C.chest + 1]! += 0.22 * w * Math.sin(t * 2.1 + 0.5); P[C.head]! -= 0.22 * w; P[C.chest]! -= 0.08 * br; P[C.head]! += 0.06 * Math.sin(t * 1.5 - 0.9); P[C.head + 2]! += 0.1 * Math.sin(t * 0.6);
    if (c.phase > 1) { const f = 1 - 0.7 * w, late = c.phase > 2, a = Math.sin(angle(c, 'zug', late ? 1.7 : 0.9)), jerk = Math.max(0, Math.sin(t * 2.3)) ** 24; // Phase 2: die Linke hält die Rechte fest, die Kette ruckt; Phase 3: beide zerren nach außen
      if (late) { P[C.R]! -= (0.24 + 0.1 * a) * f; P[C.L]! += (0.26 - 0.1 * a) * f; P[C.R + 1]! += (0.6 - 0.35 * a) * f; P[C.L + 1]! += (0.66 + 0.35 * a) * f; P[C.R + 2]! -= 0.3 * f; P[C.L + 2]! -= 0.3 * f; P[C.root + 2]! += 0.18 * a * f; P[C.chest + 2]! -= 0.14 * Math.sin(t * 1.7 - 0.7) * f; P[C.head + 2]! += 0.26 * Math.sin(t * 1.7 - 1.1) * f; P[C.root + 3]! += 0.1; }
      else { P[C.L]! -= 0.92 * f; P[C.L + 1]! += 0.4 * f; P[C.L + 2]! += 0.24 * f; P[C.R + 1]! += 0.26 * f; P[C.chest + 1]! -= 0.24 * f; P[C.head + 1]! += 0.3 * f; P[C.root + 2]! += (0.06 * a - 0.2 * jerk) * f; P[C.chest + 1]! += 0.2 * jerk * f; } }
    P[C.R + 1]! += 0.16 * Math.sin(t * 1.5 - 0.8); P[C.L + 1]! += 0.16 * Math.sin(t * 1.5 - 1.3); P[C.R]! -= 0.08 * br; P[C.L]! += 0.08 * br; P[C.R + 2]! -= w * (0.55 + 0.3 * Math.sin(t * 2.1)); P[C.L + 2]! -= w * (0.55 - 0.3 * Math.sin(t * 2.1));
    if (d.on > 0.01) { const k = d.on; P[C.R]! += (-0.4 - P[C.R]!) * k; P[C.R + 1]! += (0.1 - P[C.R + 1]!) * k; P[C.R + 2]! += (0.9 - P[C.R + 2]!) * k; P[C.L]! += (0.45 - P[C.L]!) * k; P[C.L + 1]! += (0.1 - P[C.L + 1]!) * k; P[C.L + 2]! += (-0.88 - P[C.L + 2]!) * k; P[C.root + 3]! += 0.2 * k; P[C.chest + 1]! += 0.5 * k; P[C.head + 1]! -= 0.7 * k; }
  };
  /** Drehwinkel, den Salve oder Strahlen gerade vorgeben, gegen die Blickrichtung; ohne beides unendlich */
  const sense = (a: Actor, s: GameSession): number => {
    if (a.action?.id === 'eh_spiral' && a.action.phase === 'active') { let best: number | null = null, id = -1; for (const q of s.state.projectiles) if (q.look === 'heart_orb' && q.id > id) { id = q.id; best = q.dir; } return best === null ? Infinity : best - a.facing; }
    for (const z of s.state.zones) if (z.look === 'void_beam' && z.tags.includes('beam') && z.t < z.arm + z.life - 0.2) return z.rot - a.facing; return Infinity;
  };
  return { key: 'eclipse_heart', geometry: s.finish({ then: (g) => part(g, sun, cuts) }), rig, style: 'float', height: 2.6, size: 0.95, bound: 3.4, tip: [0, 0, 0.3], extra, life, sense, moves: HEART_MOVES, clips: { ...floatClips(), ...HEART_CLIPS }, dissolve: '#c56bff', wind: 1.6, opts: { hover: 0.3, reach: 0 }, stance: { R: [-0.66, -0.55, 0.36], L: [0.62, -0.62, 0.3], dR: [-0.2, 0.1, 1], dL: [0.3, -0.1, 1], spine: [0.0, 0, 0], chest: [-0.06, 0.06, 0], head: [0.14, 0.02, 0.05] } };
}
