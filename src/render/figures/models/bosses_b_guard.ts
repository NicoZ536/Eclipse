/** Der Gefallene Wächter: schwarzer Keil aus Blaustahl mit Riesenhörnern auf den Schultern, Fellkragen, halb zerbrochenem Helm und dem Eclipse-Kern in der aufgebrochenen Brust. */
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Skin } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, boot, cloth, fist, foreFrame, leather, leg, metal, torso } from '../parts/body';
import { belt, capeChains, chainSkin, gauntlet, greave, sash, tassets, vambrace } from '../parts/gear';
import { PI, eclipseRing, hash, jag, lerp, pelt, phases, pose, relic, swell, tatters, tuck, type Fn } from './bosses_b_parts';
import { heavyClips } from './bosses_b_clips';
import { GUARD_DEATH, GUARD_MOVES, guardLife } from './bosses_b_guard_moves';
import { BRASS, DARK, EDGE, EMBER, FIRE, HORN, KEEN, STEEL, VOID, brokenHelm, ruinBlade, wedgeShoulder } from './bosses_b_guard_parts';
import { grip } from './grip';

/** matte Kanten der unteren Rüstung, damit die Schultern vorn bleiben */
const DULL = metal('#9aa8c2', '#6f7f9f', { raw: true, noise: 0.25 });
const SHADOW: Paint = { c: '#5a4a86', c2: '#3c3064', raw: true, noise: 0.3 }, CLOTH = cloth('#86688f', '#574573', { raw: true, noise: 0.2 }), FUR = cloth('#8d8290', '#b9adaf', { raw: true, stipple: true }), TIPS = cloth('#b3a8a8', '#f0e6d6', { raw: true, stipple: true }), WING: Paint = { c: '#a48bdc', c2: '#5f4aa6', raw: true, noise: 0.25 }, QUILL: Paint = { c: '#eee4ff', c2: '#b8a6e4', raw: true, noise: 0.15 };

/** Aktionen, bei denen der Kern aufflammt */
const HOT = new Set(['fg_pools', 'fg_rings', 'fg_crescent', 'fg_judgement', 'intro', 'phase']);
/** Bricht zum Zeitpunkt `at` mit einem Schlag heraus und schwingt über */
const pop = (t: number, at: number, d = 0.3) => { const k = Math.min(1, Math.max(0, (t - at) / d)); return k <= 0 ? 0 : 1 + (1.7 + 1) * (k - 1) ** 3 + 1.7 * (k - 1) ** 2; };

export function fallenGuardian(detail: number): FigureModel {
  const rig = bipedRig(body({ legU: 0.5, legL: 0.48, ankle: 0.1, hipW: 0.135, spine: 0.17, chest: 0.24, neckH: 0.27, neck: 0.075, shH: 0.23, shW: 0.335, armU: 0.36, armL: 0.33, head: 0.235, foot: 0.21 }));
  rig.pos[3 * 3 + 2] = 0.03; rig.pos[4 * 3 + 2] = 0.075; // Kopf sitzt vor dem Fellkragen
  const hip = rig.body.hipH, sh = rig.at('armL')[1], Y = (t: number) => hip + (sh - hip) * t, KC: V3 = [0.0, Y(0.76), 0.262];
  const capeS = { w0: 0.35, w1: 0.6, y0: sh + 0.03, y1: 0.06, z0: -0.2, z1: -0.56 }, cn = capeChains(rig, { ...capeS, cols: 4, segs: 5, stiff: 0.05, lift: 0.8 });
  const tab: V3[] = [0, 1, 2, 3].map((i) => [-0.02, hip + 0.03 - i * 0.24, 0.2 + i * 0.015]); rig.chain('tab', 'hips', tab, { stiff: 0.08, gravity: 6, drag: 4, pad: 0.06 });
  // Zusatzknochen: Kern, wachsende Risse, aufklappende Brustplatte, Splitter, Sonnenring, Schwingen
  const xCore = rig.bone('x_kern', 'chest', KC), xCrack = rig.bone('x_risse', 'chest', [0, Y(0.6), 0]), xPlate = rig.bone('x_brust', 'chest', [0.27, Y(0.7), 0.05]), xRing = rig.bone('x_ring', 'chest', [0, sh + 0.32, -0.36]);
  const bits: V3[] = [[0.62, 1.86, 0.2], [-0.72, 1.7, 0.26], [0.34, 2.12, -0.3], [-0.4, 2.2, -0.2], [0.78, 1.36, 0.1], [-0.68, 1.2, 0.34]], X = bits.map((p, i) => rig.bone('x_split' + i, 'chest', p));
  const wing: number[] = []; for (const [S, m] of [['L', 1], ['R', -1]] as const) for (let i = 0; i < 5; i++) wing.push(rig.bone(`x_wing${i}${S}`, 'chest', [m * 0.16, sh - 0.03 - i * 0.055, -0.2]));
  const s = new Sculpt(rig, detail), from: V3 = [0, Y(0.6), 0], sk: Skin = ['chest', 'spine'], lth = leather('#8a5c4c', '#5c3e40', { raw: true });

  // ---- Leib aus Schatten, Beine in Blaustahl
  torso(s, SHADOW, { chest: 0.98, waist: 1.25, depth: 1.38 });
  s.both(() => { leg(s, DARK, { r: 1.36, muscle: 1.1 }); boot(s, STEEL, { sole: leather('#2c2830', '#2c2830', { raw: true }), size: 1.55, shaft: 0.36, toe: 0.14 }); greave(s, STEEL, { trim: DULL, k: 1.55, thigh: true, spike: 1.5 }); });
  // ---- Harnisch: rechts heil, links von innen aufgesprengt
  const form = (sg: number, a0: number, a1: number, t0 = 1, t1 = 0.34): Fn => (u, v) => {
    const a = lerp(a0, a1, u), t = lerp(t0 - 0.12 * Math.exp(-((a / 0.5) ** 2)), t1 - 0.08 * Math.exp(-((a / 0.45) ** 2)), v), k = lerp(0.19, 0.305, Math.min(1, Math.max(0, (t - 0.22) / 0.5))) * (t > 0.82 ? 1 - (t - 0.82) * 0.7 : 1), bu = Math.exp(-(((t - 0.68) / 0.27) ** 2));
    return [Math.sin(a) * k, Y(t), sg * (Math.cos(a) ** 0.8 * (0.155 + 0.075 * bu) * (t > 0.85 ? 1 - (t - 0.85) * 1.5 : 1) + (sg > 0 ? 0.045 * Math.exp(-((a / 0.2) ** 2)) * (0.3 + v) : 0))];
  };
  const bay = (v: number, c: number, h: number) => Math.sqrt(Math.max(0, 1 - ((v - c) / h) ** 2)), rag = jag(3, 0.07, 6), rag2 = jag(8, 0.09, 6);
  const front = relic(s, form(1, -1.45, 0.16), STEEL, { skin: sk, from, nu: 7, nv: 6, edge: EDGE, trim: KEEN, sides: ['v0', 'v1'], thick: 0.024, cut: { u1: (v) => 0.3 * bay(v, 0.38, 0.36) + rag(v) } });
  relic(s, form(1, 0.16, 1.45), STEEL, { skin: 'x_brust', from, nu: 6, nv: 6, edge: EDGE, trim: KEEN, sides: ['v1'], thick: 0.024, inner: true, cut: { u0: (v) => 0.36 * bay(v, 0.34, 0.42) + rag2(v), v0: (u) => 0.12 * hash(Math.round(u * 6) + 4) } });
  const back = relic(s, form(-1, -1.45, 1.45), STEEL, { skin: sk, from, nu: 7, nv: 3, edge: EDGE, trim: KEEN, sides: ['v1'], thick: 0.018 });
  for (let i = 0; i < 3; i++) relic(s, (u, v) => { const a = lerp(-1.55, 1.55, u), t = 0.4 - i * 0.13 - v * 0.17, r = 1 + v * 0.05 + (2 - i) * 0.012; return [Math.sin(a) * 0.205 * r * (1 + i * 0.05), Y(t) - 0.03 * Math.cos(a), Math.cos(a) * 0.16 * r * (1 + i * 0.03)]; }, i % 2 ? DARK : STEEL, { skin: ['spine', 'hips'], from: [0, Y(0.3), 0], nu: 7, nv: 1, edge: EDGE, trim: DULL, trimW: 0.2, sides: ['v1'], thick: 0.014, cut: i === 1 ? { u1: jag(4, 0.34, 2) } : {} });
  // Kern: schwarze Scheibe vor violettem Strahlenkranz – die eine Lichtquelle; Bruchzähne ringsum
  s.ball([KC[0], KC[1], KC[2] - 0.12], [0.17, 0.18, 0.1], VOID, { skin: 'chest', seg: 10, rows: 6, noOcc: true });
  s.at(KC, [-0.6, 0, 0.2], 1.3, () => {
    // zwei Strahlenkränze hintereinander, außen dunkler: Tiefe statt flachem Stern
    for (const [n, r0, r1, z, pa, ph] of [[22, 0.12, 0.2, -0.03, EMBER, 0.1], [18, 0.098, 0.14, 0.012, FIRE, 0]] as const) {
      const star = s.begin({ skin: 'x_kern', noOcc: true, crease: 10 }), hub = s.vert([0, 0, z + 0.035], { ...pa, c: '#e2c8ff' }, 'x_kern', 0, 0), rim: number[] = [];
      for (let i = 0; i < n * 2; i++) { const a = (i / n) * PI + ph, r = i % 2 ? r0 : r1 * (0.86 + 0.4 * hash(i + 2)); rim.push(s.vert([Math.sin(a) * r, Math.cos(a) * r, i % 2 ? z + 0.012 : z - 0.02], pa, 'x_kern', 0, i % 2 ? 0.7 : 0)); }
      for (let i = 0; i < n * 2; i++) { const k = (i + 1) % (n * 2); s.tri(hub, rim[k]!, rim[i]!); s.tri(hub, rim[i]!, rim[k]!); } s.end(star);
    }
    s.ball([0.01, 0.008, 0.066], [0.074, 0.074, 0.045], VOID, { skin: 'x_kern', seg: 10, rows: 5, noOcc: true });
  });
  for (let i = 0; i < 8; i++) { const a = -2.5 + i * 0.7, c = Math.cos(a), d = Math.sin(a), l = 0.09 + 0.07 * hash(i + 11); if (c > 0.75) continue; const q = (r: number, z: number): V3 => [KC[0] + d * r, KC[1] + c * r * 1.05, KC[2] + z]; s.horn([q(0.19, -0.09), q(0.2 + l * 0.35, -0.02), q(0.21 + l, 0.02 + l * 0.35)], 0.05, i % 2 ? KEEN : STEEL, { skin: d > 0.3 ? 'x_brust' : sk, seg: 4, steps: 2, flat: 0.4, crease: 15 }); }
  const web: [number, number][][] = [[[0.7, 0.44], [0.56, 0.4], [0.42, 0.5], [0.24, 0.46]], [[0.7, 0.6], [0.6, 0.74], [0.62, 0.92]], [[0.74, 0.2], [0.6, 0.16], [0.5, 0.04]]];
  for (const w of web) { s.crack(front, w, 0.02, FIRE, { skin: sk, from, lift: 0.03 }); s.crack(front, w.map(([u, v]) => [u - 0.01, v + 0.012]), 0.062, FIRE, { skin: 'x_risse', from, lift: 0.04 }); }
  for (const w of [[[0.5, 0.05], [0.46, 0.3], [0.56, 0.5], [0.48, 0.75], [0.52, 0.96]], [[0.56, 0.5], [0.72, 0.42], [0.84, 0.5]]] as [number, number][][]) s.crack(back, w, 0.05, FIRE, { skin: 'x_risse', from, lift: 0.03 });
  // ---- Hüfte
  tassets(s, STEEL, { trim: DULL, len: 0.36, k: 1.5 }); belt(s, lth, { r: [0.225, 0.185], h: 0.036 });
  s.gem([-0.02, hip + 0.045, 0.2], 0.075, 0.03, BRASS, { skin: 'hips', rot: [PI / 2, 0, 0], seg: 8, waist: 0.4 }); sash(s, 'tab', CLOTH, { pts: tab, w0: 0.13, w1: 0.16, nu: 7, nv: 9, wear: 0.36, edge: cloth('#8d7e64', '#5f5446', { raw: true }) });

  // ---- Arme: rechts Eisen, links greift der Schatten nach dem Schwert
  s.right(() => { arm(s, DARK, { r: 1.5, muscle: 1.15 }); vambrace(s, STEEL, { trim: DULL, k: 1.65 }); fist(s, lth, { size: 1.5 }); gauntlet(s, STEEL, { trim: KEEN, k: 1.55 }); });
  arm(s, SHADOW, { r: 1.45, muscle: 1.2 }); fist(s, SHADOW, { size: 1.5, claw: HORN, clawLen: 0.06 }); const L = rig.body.armL;
  foreFrame(s, () => {
    relic(s, (u, v) => { const a = lerp(-2.6, 2.6, u), r = lerp(0.105, 0.078, v); return [Math.cos(a) * r, -L * lerp(-0.04, 0.6, v), Math.sin(a) * r]; }, STEEL, { skin: 'foreL', from: [0, -L * 0.4, 0], nu: 7, nv: 2, edge: EDGE, trim: KEEN, sides: ['v0'], cut: { v1: jag(21, 0.55, 6) } });
    const vein: Fn = (u, v) => { const a = lerp(-1.5, 1.5, u), r = lerp(0.076, 0.056, v); return [Math.cos(a) * r, -L * lerp(0.2, 1.05, v), Math.sin(a) * r]; }; s.crack(vein, [[0.5, 0.2], [0.4, 0.45], [0.55, 0.65], [0.46, 0.98]], 0.026, FIRE, { skin: 'foreL', from: [0, -L * 0.6, 0], lift: 0.006 });
  });
  // ---- Keilschultern: rechts ein Horn wie ein Turm, links nach vorn gerissen und abgebrochen
  s.right(() => wedgeShoulder(s, { k: 1.08, layers: 3, hornR: 0.1, horn: [[0.02, 0.1, -0.02], [0.25, 0.2, -0.08], [0.5, 0.42, -0.1], [0.58, 0.72, 0.0], [0.48, 0.98, 0.16]], small: [[-0.8, 0.13]] }));
  wedgeShoulder(s, { k: 1.0, layers: 2, broken: true, hornR: 0.092, tip: 0.42, horn: [[0.02, 0.1, 0.0], [0.25, 0.18, 0.02], [0.46, 0.33, 0.08], [0.58, 0.55, 0.18]], small: [[-0.7, 0.16]] });

  // ---- Helm, Fell, Umhang, Schwert
  s.right(() => brokenHelm(s)); pelt(s, FUR, TIPS, { a0: 0.78, a1: 2 * PI - 0.95, r: [0.15, 0.13], y: rig.at('neck')[1] + 0.05, z: -0.04, rows: 4, n: 13, len: 0.23, w: 0.078, step: [0.062, 0.034], rise: 0.07, skin: ['chest', 'shL', 'shR'] });
  tatters(s, cn, CLOTH, { ...capeS, strips: [[0, 0.24, 0.72], [0.24, 0.5, 1], [0.5, 0.74, 0.86], [0.74, 1, 0.96]], gap: 0.06, wear: 0.24, folds: 1.25, wrap: 0.2 });
  // verblichenes Ordenszeichen: die zerbrochene Sonne der Torwächter
  const sheet: Fn = (u, v) => { const x = u * 2 - 1; return [x * lerp(capeS.w0, capeS.w1, v), lerp(capeS.y0, capeS.y1, v), lerp(capeS.z0, capeS.z1, v ** 0.8) + Math.abs(x) ** 2.4 * 0.2 * (1 - v * 0.5)]; }, mark: Paint = { c: '#ecd9a4', raw: true, noise: 0.5, ao: false }, em = (r: number, a: number): [number, number] => [0.5 + Math.sin(a) * r * 1.35, 0.42 + Math.cos(a) * r], hang = chainSkin(rig, cn) as (x: number, y: number, z: number, u: number, v: number) => (string | number)[], cs: Skin = (x, y, z) => { const v = Math.min(1, Math.max(0, (capeS.y0 - y) / (capeS.y0 - capeS.y1))); return hang(x, y, z, Math.min(1, Math.max(0, x / lerp(capeS.w0, capeS.w1, v) / 2 + 0.5)), v); };
  for (const [a, b] of [[-0.4, 1.9], [2.3, 5.2]] as const) s.crack(sheet, [0, 1, 2, 3, 4, 5, 6, 7].map((i) => em(0.12, lerp(a, b, i / 7))), 0.032, mark, { skin: cs, side: 1, lift: 0.05 });
  for (let i = 0; i < 9; i++) if (i !== 6) s.crack(sheet, [em(0.15, i * 0.7), em(0.175, i * 0.7), em(i % 2 ? 0.2 : 0.235, i * 0.7 + 0.06)], 0.036, mark, { skin: cs, side: 1, lift: 0.05 });
  grip(s, 'R', '#444c68', { size: 2.2, wrist: 0.108 });
  let tip = 0; s.weapon('R', (k) => { tip = ruinBlade(s, k); });

  // ---- ab Phase 2: Panzersplitter schweben um die Schultern
  s.keep(() => {
    bits.forEach((p, i) => { const n = 'x_split' + i, r = 0.14 + 0.07 * hash(i + 2); s.at(p, [hash(i) * 2, hash(i + 5) * 6, hash(i + 9) * 2], 1, () => { const f: Fn = (u, v) => { const x = (u - 0.5) * 2, y = (v - 0.5) * 2; return [x * r * (1 - 0.45 * hash(i) * y), y * r * 1.5, 0.04 - 0.05 * x * x]; }; relic(s, f, i % 3 ? STEEL : DARK, { skin: n, from: [0, 0, -0.2], nu: 3, nv: 3, edge: EDGE, trim: KEEN, trimW: 0.16, sides: i % 2 ? ['v0'] : ['u0'], thick: 0.022, inner: true, cut: { v1: jag(i * 7, 0.45, 3), u1: jag(i * 5 + 1, 0.4, 3) } }); if (i % 2) s.crack(f, [[0.2, 0.2], [0.5, 0.45], [0.45, 0.8]], 0.03, FIRE, { skin: n, from: [0, 0, -0.2], lift: 0.026 }); }); });
    // ---- Phase 3: zerbrochener schwarzer Sonnenring und Schattenflügel
    eclipseRing(s, rig.at('x_ring'), 0.52, { skin: 'x_ring', body: metal('#8493b8', '#5c6c92', { raw: true, metal: 0.45, noise: 0.25 }), rays: [KEEN, STEEL], arcs: [[0.25, 2.3], [2.6, 4.35], [4.65, 6.1]], w: 0.11, ray: 0.36, n: 26, seam: FIRE });
  });
  s.keep(() => wing.forEach((_, j) => {
    const i = j % 5, m = j < 5 ? 1 : -1, n = `x_wing${i}${m > 0 ? 'L' : 'R'}`, o = rig.at(n), a = 0.98 - i * 0.4, l = [1.05, 1.3, 1.22, 0.98, 0.7][i]!;
    // Mittellinie der Feder, x quer dazu; die Fahne ist beidseits bis zum Kiel eingerissen
    const vane = (v: number, x: number, h = 0): V3 => { const d = v * l, b = a - v * v * 0.6; return [o[0] + m * (Math.cos(b) * d - Math.sin(b) * x), o[1] + Math.sin(a) * d - v * v * l * 0.32 + Math.cos(b) * x, o[2] - d * 0.36 - i * 0.02 - h]; };
    s.later(() => {
      const part = s.begin({ skin: n, crease: 20, noOcc: true }), N = 9, wide = (v: number) => (0.07 + 0.2 * Math.sin(Math.min(1, v * 1.2) * PI * 0.74)) * (1 - v ** 4);
      for (const sd of [1, -1]) for (let k = 0; k < N; k++) { // Äste: jeder steht am Ende über den nächsten hinaus, einzelne sind ausgerissen
        const v0 = k / N, v1 = (k + 1) / N, torn = hash(j * 11 + k * 3 + sd) > 0.78 ? 0.45 : 1, w0 = sd * wide(v0) * 0.66 * torn, w1 = sd * wide(v1 * 0.98) * (0.9 + 0.3 * hash(j + k * 7 + sd)) * torn, tip = Math.min(1.04, v1 + 0.045);
        const P = [vane(v0, 0, 0.05), vane(v1, 0, 0.05), vane(tip, w1), vane(v0, w0)];
        for (const back of [true, false]) { const sh = (back ? 1.12 : 0.95) * (0.9 + 0.2 * hash(j * 5 + k * 13)), q = P.map((p, c) => s.vert([p[0], p[1], p[2] + (back ? 0 : 0.012)], WING, n, c > 1 ? 1 : 0, c === 1 || c === 2 ? v1 : v0, sh, [c > 1 ? Math.abs(w1) : 0, (c === 1 || c === 2 ? v1 : v0) * l, 0.75])) as [number, number, number, number]; if ((sd * m > 0) === back) s.quad(q[0], q[3], q[2], q[1]); else s.quad(...q); }
      }
      s.end(part);
    });
    for (const h of [0.062, -0.016]) s.horn([vane(0, 0, h), vane(0.35, 0, h), vane(0.7, 0, h), vane(1.03, 0, h * 0.4)], 0.032, QUILL, { skin: n, seg: 3, steps: 4, taper: 1.5, noOcc: true }); // heller Kiel auf beiden Seiten
  }));

  const chest = rig.id('chest'), extra = (c: ExtraCtx) => {
    const p0 = phases(c), S = c.S, t = c.t, hot = HOT.has(c.act) ? 1 : 0, live = c.act === 'phase', p = live ? { a: c.phase > 2 ? 1 : pop(c.at, 0.86), b: c.phase > 2 ? pop(c.at, 1.45, 0.55) : 0 } : p0, sw = swell(t, 1.3), dead = c.clip === 'death' ? Math.max(0, 1 - c.u * 1.3) : 1;
    pose(S, xCore, 0, 0, 0.02 * p.a, 0, 0, t * 0.25, (0.86 + 0.16 * p.a + 0.2 * p.b + 0.14 * hot + 0.05 * swell(t, 2.6)) * (0.25 + 0.75 * dead));
    pose(S, xPlate, 0.03 * p.a, 0, 0.02 * p.a, 0, 0.35 * p.a + 0.15 * p.b + 0.03 * sw * p.a, 0); S.s[xCrack] = lerp(0.7, 1.0, p.a);
    for (let i = 0; i < X.length; i++) { const b = X[i]!, o = bits[i]!; if (p.a < 0.02) { tuck(S, b, chest); continue; } const w = 0.12 + 0.06 * p.b + hot * 0.08; pose(S, b, swell(t, 0.8, i * 1.9) * w * 0.5 + o[0] * (0.05 + 0.2 * p.b) - o[0] * (1 - p.a), swell(t, 1.15, i * 2.4) * w * 0.6 - (1 - p.a) * 0.3, Math.cos(t * 0.7 + i) * w * 0.5, t * (0.2 + hash(i) * 0.3), t * 0.25 + i, swell(t, 1, i) * 0.5, p.a * dead); }
    const fade = p.b * dead; if (fade < 0.02) { tuck(S, xRing, chest); for (const b of wing) tuck(S, b, chest); return; }
    // Ring neigt sich zur Kamera, damit er von oben rund bleibt
    const h = Math.max(0.3, Math.hypot(c.view.x, c.view.z)); pose(S, xRing, 0, 0.02 * sw, 0, (-0.62 * c.view.z) / h, 0.3 * c.view.x, 0, fade * (1 + 0.03 * swell(t, 3))); pose(S, xRing, 0, 0, 0, 0, 0, t * 0.2, S.s[xRing]!);
    for (let j = 0; j < 10; j++) { const i = j % 5, m = j < 5 ? 1 : -1, fl = swell(t, 2.1, -i * 0.5) * (0.1 + 0.12 * c.speed) + hot * 0.2; pose(S, wing[j]!, 0, 0, 0, 0, m * (0.55 * (1 - p.b) - fl * 0.5), m * (fl - 0.7 * (1 - fade)), fade); }
  };
  return { key: 'fallen_guardian', geometry: s.finish(), rig, style: 'great', height: 2.3, size: 1.05, bound: 2.9, tip: [0, 0, tip], extra, veil: (act, u) => (act === 'fg_fade' ? (u < 1 ? Math.min(1, Math.max(0, (0.97 - u) * 6)) : Math.min(1, Math.max(0, (u - 1.5) * 1.1))) : 1), clips: { ...heavyClips({ roarR: [-0.72, -0.42, 0.1], roarD: [-0.75, 0.55, -0.1], roarL: [0.78, -0.2, 0.25] }), death: { k: GUARD_DEATH, o: { phased: false, dur: 3, fix: true, hold: true, fullBody: true, blend: 0.05 } } }, moves: GUARD_MOVES, life: guardLife, decay: [2.3, 1.6], dissolve: '#a35cff', wind: 1.2, gait: { swing: 0.08, swingR: 0.06, sway: 1.25, bob: 1.5, stride: 0.9, lean: 0.8, lift: 0.9 }, opts: { grip2: -0.3, wide: 0.07, toeOut: 0.26 },
    // Nebenhut: das Schwert schleift hinter dem aufrechten Leib
    stance: { hip: [0, -0.03, 0], hipR: [0.0, -0.3, 0], spine: [-0.02, 0.1, 0], chest: [-0.05, 0.14, 0], head: [0.1, 0.1, 0], R: [-0.42, -0.84, 0.05], dR: [-0.5, -0.3, -0.8], L: [0.46, -0.78, 0.22], dL: [0, 0.2, 1], two: 0, fR: [-0.05, 0, -0.18], fL: [0.05, 0, 0.2] } };
}
