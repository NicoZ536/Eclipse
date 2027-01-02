/**
 * Arkanistin (Klasse „Arkanist“): schlanke Säule in Mitternachtsblau mit hohem, ungleichem Flügelkragen, silbernem Haar bis zur Hüfte,
 * Schleppe in Spielerfarbe und schwebenden Runentafeln. Drei Fokusse, Rüstungsstufen 0–5.
 */
import * as THREE from 'three';
import type { FigureLook } from '../../../contracts/sim';
import { DEATHS } from '../anim/reactions';
import { STUN_STAFF, rehanded, type ClipSet, type StyleId } from '../anim/clips';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Ring } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, boot, fist, glow, leg, skin, tinted, torso } from '../parts/body';
import { belt, cape, capeChains, skirt, skirtChains, starMark, sunMark } from '../parts/gear';
import { type Fitted, BUILDS, draw, fitting, outfit, stow, wearBack, wearBoots, wearChest, wearCrest, wearGloves, wearLegs, wearShoulders, wield } from '../gear/wear';
import { MOON, arcStaff, bellSleeve, moonCradle, pelerine, runeDisc, runeSlab, shardCrystal, sleeveChains } from './arcanist_gear';
import { hairChains, moonHead, wingCollar } from './arcanist_head';
import { gliding } from '../anim/turning';
import { live } from '../parts/character';
import { faceBones } from '../parts/fineface';
import type { Builder } from './index';
import { dark, goldTrim, jerkin } from './shade_gear';
import { keepUpright, panel, panelChains, rune } from './shade_panels';
/** Miene der Heldin: gelassen und wach, kaum ein Lächeln */ const CALM = { seed: 4.6, smile: 0.08, beam: 0.3, lids: 0.1, brows: 0.1, gaze: 0.9 };

const PI = Math.PI;
/** Im Sturz fällt der Stab neben sie, nicht unter sie */
const PROPPED: ClipSet = { stun: STUN_STAFF, death: rehanded(DEATHS, (q) => ({ R: [Math.min(q.R![0], -0.9), q.R![1], q.R![2]], dR: [-0.05, 1, 0.05] })) };
/** Mitternachtsblau je Stufe: ausgewaschen → tief */
const ROBE: [string, string][] = [['#6f7496', '#525774'], ['#6a74a2', '#4c5480'], ['#6473ae', '#465090'], ['#6072b8', '#424e96'], ['#5c6cbc', '#3e4898'], ['#5866c0', '#3a429a']];
const VIOLET_IN: [string, string][] = [['#a79db8', '#7c7092'], ['#b3a5cc', '#8474a4'], ['#c0aedd', '#8c78b4'], ['#ccb8ea', '#947cc2'], ['#d6c2f2', '#9c82cc'], ['#e0cdfa', '#a48ad6']];
const glide = gliding(), qa = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(1, 0, 0), vx = new THREE.Vector3(), vy = new THREE.Vector3(), vz = new THREE.Vector3(), basis = new THREE.Matrix4();

/** Taille: Mieder mit Schnürung, breite Schärpe mit Knoten, daran drei Mondphasen an einer Kette */
function waist(s: Sculpt, y: number, coat: Paint, tr: Paint, gl: Paint) {
  const sk = ['hips', 'spine'], R = (a: number, r: number): V3 => [Math.sin(a) * 0.128 * r, 0, Math.cos(a) * 0.108 * r];
  s.loft([[-0.03, 1.02], [-0.022, 1.1], [0.02, 1.07], [0.055, 1.0], [0.06, 0.94]].map(([d, r]): Ring => ({ p: [0, y + d!, 0], r: [0.124 * r!, 0.104 * r!], f: (a) => 1 + 0.025 * Math.sin(a * 5 + d! * 60) })), coat, { skin: sk, seg: 16, flat: true, crease: 60, hatch: 1.25, shade: (a, v) => 1 + 0.22 * Math.sin(v * 16 + a * 2) });
  belt(s, tr, { r: [0.13, 0.109], h: 0.011, y: y - 0.004 });
  s.at([0.066, y + 0.002, 0.103], [0, 0.55, 0], 1, () => { s.ball([0, 0, 0.012], [0.034, 0.026, 0.02], coat, { skin: 'hips', seg: 8, rows: 4 }); s.gem([0, 0, 0.034], 0.015, 0.018, gl, { skin: 'hips', rot: [PI / 2, 0, 0], noOcc: true });
    for (const [x, l, r] of [[-0.012, 0.3, -0.1], [0.018, 0.22, 0.12]] as const) s.cloth((u, v) => { const q = (u - 0.5) * (0.05 + 0.03 * v); return [x + q + r * v * l, -0.012 - v * l + 0.03 * Math.abs(u - 0.5) * v, 0.016 + 0.05 * v + 0.006 * Math.cos(q * 90)]; }, coat, { skin: (_x, _y, _z, _u, v) => ['hips', 1 - v * 0.35, 'legL', v * 0.35], nu: 3, nv: 4, from: [0, 0, -1], thick: 0.006, hem: tr, hemW: 0.1 }); });
  // Mondphasen: Sichel, Halbmond, Scheibe
  for (let i = 0; i < 3; i++) { const a = -0.55 - i * 0.3, p = R(a, 1.24), d = -0.05 - 0.035 * Math.sin((i + 0.7) * 1.2); s.at([p[0], y + d, p[2]], [0, a, 0], 1, () => s.ball([0, 0, 0], [0.018 + i * 0.002, 0.018 + i * 0.002, 0.006], tr, { skin: 'hips', seg: 8, rows: 4, noOcc: true })); }
  s.fine(() => { s.tube([0, 1, 2, 3, 4].map((i) => { const a = -0.3 - i * 0.24, p = R(a, 1.2); return [p[0], y - 0.012 - 0.022 * Math.sin((i / 4) * PI), p[2]] as V3; }), 0.0035, tr, { skin: 'hips', seg: 4, steps: 8, noOcc: true, line: false }); });
}
/** Schwebender Fokus aus einem Bauplan: Kern und Kreisendes hängen an denselben Knochen wie beim ersten Bestand. */
function floating(s: Sculpt, g: Fitted, w: string, bits: string[]) {
  const { main, side = [] } = g.look; if (w === 'runefocus') for (const [b, l] of [['x_core', main], ['x_ring', side]] as const) s.at(s.rig.at(b), [-PI / 2, 0, 0], 1.08, () => draw(s, b, g, l));
  else { s.at(s.rig.at('x_core'), [0, 0, 0], 1.3, () => draw(s, 'x_core', g, main)); for (const b of bits) s.at(s.rig.at(b), [0, 0, 0], 1.25, () => draw(s, b, g, side)); }
}
function arcanist(look: FigureLook, detail: number): FigureModel {
  const g = outfit(look), t = look.armorTier, wt = look.weaponTier, w = look.weapon === 'runefocus' || look.weapon === 'crystal' ? look.weapon : 'staff', rig = bipedRig(body({ shW: 0.168, hipW: 0.095, legU: 0.475, legL: 0.465, neckH: 0.235, neck: 0.105, head: 0.236, armU: 0.285, armL: 0.27 }));
  const hip = rig.body.hipH, sh = rig.at('armL')[1], ny = rig.at('neck')[1];
  // Tuch: Schleppe, enge Robe mit ausgestelltem Saum, Vorderbahn, ungleiche Ärmel, Haar
  const train = { y0: ny - 0.13, y1: 0.05, w0: 0.15, w1: [0.2, 0.23, 0.26, 0.29, 0.33, 0.37][t]!, z0: -0.13, z1: [-0.34, -0.42, -0.5, -0.56, -0.64, -0.74][t]!, cols: 3, segs: 5 }, back = rig.bone('x_back', 'chest', [0, train.y0, train.z0]), lids = g.chest?.look.spots?.back ? BUILDS.arcanist.drape! : null, cn = capeChains(rig, { ...train, parent: 'x_back', stiff: 0.05, pad: 0.15, ...(lids ? { lid: { ...lids.lid, at: lids.lid.at - lids.under!, down: 0.6 } } : {}) });
  const robeShape = { y0: hip + 0.13, y1: 0.05, r0: [0.114, 0.096] as [number, number], r1: [0.325, 0.335] as [number, number], n: 8, segs: 4, az: [0.36, 2 * PI - 0.36] as [number, number] }, rn = skirtChains(rig, { ...robeShape, stiff: 0.13 });
  const front = panelChains(rig, 'fp', 'hips', [[[0, hip + 0.13, 0.104], [0, hip - 0.2, 0.128], [0, hip - 0.55, 0.19], [0, 0.12, 0.275]]], 4, { out: [0, 0, 1], stiff: 0.13 });
  faceBones(rig); /* vor der Anprobe der Ausrüstung: Augen und Mund der Modelldatei hängen daran */ sleeveChains(rig, 1.25 + t * 0.07, 0.6); const hair = hairChains(rig, 0.9 + t * 0.06, lids?.lid, g.chest ? 0.04 : 0, (y) => train.z0 + (train.z1 - train.z0) * Math.min(1, Math.max(0, (train.y0 - y) / (train.y0 - train.y1))) ** 0.8);
  // schwebende Teile
  const nRunes = [2, 3, 3, 4, 5, 6][t]!, runes = Array.from({ length: nRunes }, (_, i) => rig.bone('x_rune' + i, 'chest', [0.6 * Math.cos((i / nRunes) * 2 * PI), sh + 0.1, 0.6 * Math.sin((i / nRunes) * 2 * PI)]));
  const moon = t >= 4 ? rig.bone('x_moon', 'chest', [0, sh + 0.1, -0.06]) : -1, wl = rig.at('wpnL'), foc: number[] = [];
  if (w === 'runefocus') foc.push(rig.bone('x_core', 'wpnL', [wl[0], wl[1] + 0.22, wl[2] + 0.04]), rig.bone('x_ring', 'wpnL', [wl[0], wl[1] + 0.22, wl[2] + 0.04]));
  if (w === 'crystal') { foc.push(rig.bone('x_core', 'wpnL', [wl[0], wl[1] + 0.3, wl[2] + 0.03])); for (let i = 0; i < 3 + (wt >= 3 ? 2 : 0); i++) foc.push(rig.bone('x_bit' + i, 'wpnL', [wl[0], wl[1] + 0.3, wl[2] + 0.03])); }

  const s = new Sculpt(rig, detail < 0.85 ? detail * 0.88 : detail), fitted = fitting(s, BUILDS.arcanist), robe = dark(...ROBE[t]!), lining = dark(...VIOLET_IN[t]!), coat = tinted('#c4c4d0', '#8e8e9c'), gold = goldTrim(t), tr: Paint = t ? gold : dark('#8b88a0'), band: Paint = t ? { c: gold.c, rough: 0.6 } : dark('#8b88a0'), gl = glow(MOON[t]!, 0.85), flesh = skin('#f0d9c8', '#e2c6b4', { stipple: false, raw: true, noise: 0.03, glow: 0.36 }), silver: Paint = { c: '#eceffa', c2: '#b0b8d8', raw: true, noise: 0.08 };

  torso(s, robe, { chest: 0.97, waist: 0.78, hip: 1.04, depth: 0.95, bust: 0.75 }); jerkin(s, robe, lining, tr, { top: 0.72 });
  s.both((side) => { arm(s, robe, { r: 0.86, from: 0.1, to: 0.56 }); arm(s, side > 0 ? lining : robe, { r: 0.9, from: 0.5 }); fist(s, flesh, { size: 0.9, open: w === 'staff' && side < 0 ? 0 : 1 }); leg(s, robe, { r: 0.78 }); boot(s, dark('#4a4668'), { sole: dark('#2c2840'), shaft: 0.16, size: 0.92, toe: 0.25 }); bellSleeve(s, robe, { hem: band, len: side > 0 ? 1.25 + t * 0.07 : 0.6 }); });
  // Robe klafft vorn: außen Mitternachtsblau mit Goldborte und Sternzug, darunter der gefältelte violette Rock
  const outer = skirt(s, rn, robe, { ...robeShape, hem: band, edge: band, folds: 1.25, foldN: 8, nu: 21, nv: 7, wear: t ? 0.02 : 0.09, bulge: -0.3 }), mid: V3 = [0, hip - 0.4, 0];
  const fp = panel(s, front, lining, { w: (v) => 0.062 + 0.125 * v ** 1.3, bow: (v) => 0.012 + 0.1 * v, nu: 9, nv: 8, folds: 0.016, foldN: 3.2, hem: band, hemW: 0.05, wear: t ? 0 : 0.08 });
  const thread: Paint = { c: gold.c, rough: 0.5 }; if (t >= 2) for (let i = 0; i < 3; i++) rune(s, fp.f, i + 1, 0.5, 0.42 + i * 0.17, 0.17, 0.045, thread, { skin: fp.skin, from: fp.from, w: 0.022 });
  if (t >= 1) for (const m of [1, -1]) { const U = (u: number) => (m > 0 ? u : 1 - u), n = t >= 3 ? 4 : 3; starMark(s, outer, ([[0.115, 0.86], [0.15, 0.7], [0.11, 0.55], [0.15, 0.42]] as [number, number][]).slice(0, n).map(([u, v]): [number, number] => [U(u), v]), [0.034, 0.06], thread, { from: mid }); }
  waist(s, hip + 0.125, coat, tr, gl);
  s.keep(() => {
  const trainCloth = cape(s, cn, coat, { ...train, hem: band, edge: band, folds: 1.35, wear: t ? 0.02 : 0.13, nu: 11, nv: 9, wrap: 0.06 });
  if (t >= 1) sunMark(s, trainCloth, [0.5, 0.75], [0.2 + t * 0.012, 0.075 + t * 0.004], { c: '#ece2ff', c2: '#c4b2ec', raw: true }, { n: 4, side: 1, ray: 1.9, lift: 0.062, star: true }); // großer Stern unter dem Haar
  });
  // Schultern: knapper Mantel in Spielerfarbe, links mit ausgezogener Spitze; darüber der Flügelkragen
  if (g.helm) wearCrest(s, g.helm, fitted, { k: 1.05, y: 0.012 }); if (g.gloves) wearGloves(s, g.gloves, fitted, 1.08); if (g.legs) wearLegs(s, g.legs, fitted, 1.25); if (g.boots) wearBoots(s, g.boots, fitted, 0.95); if (g.offhand) stow(s, g.offhand, fitted, { hip: [-0.2, hip + 0.09, 0.02], back: -0.18, float: w === 'staff' ? 1 : -1 });
  if (g.chest) { wearShoulders(s, g.chest, fitted, 1.2); wearChest(s, g.chest, fitted, { y: 0.03, z: 0.145, k: 0.85 }); wearBack(s, g.chest, fitted, { y: 0.1, z: -0.27, k: 0.9 }); }
  const mantle = pelerine(s, coat, { y0: ny + 0.015, drop: g.chest ? 0.13 : 0.2 + t * 0.008, w: g.chest ? 0.98 : 1.2, wing: 0.02 + t * 0.02, hem: band, ph: 0.4, ...(t >= 3 && !g.chest ? { over: { paint: robe, hem: band, to: 0.5 } } : {}) });
  if (t >= 2) starMark(s, { fn: mantle.f, skin: mantle.skin }, [[0.04, 0.72], [0.09, 0.62], [0.14, 0.74], [0.86, 0.74], [0.91, 0.62], [0.96, 0.72]], [0.014, 0.13], thread, { from: mantle.from, w: 0.006 });
  s.keep(() => {
    wingCollar(s, robe, coat, tr, { h: [0.48, 0.5, 0.54, 0.57, 0.61, 0.66][t]!, ...(t >= 4 ? { tips: tr } : {}) });
    s.gem([0, ny - 0.06, 0.135], 0.028 + t * 0.002, 0.04, t ? gl : tr, { skin: 'chest', noOcc: true });
  });
  moonHead(s, hair, { skin: flesh, hair: silver, eyes: glow(MOON[Math.max(2, t)]!, 0.9), circlet: tr, stone: t ? gl : tr, tier: t, bare: !!g.helm });

  s.keep(() => { runes.forEach((_, i) => runeSlab(s, 'x_rune' + i, i, tr, { ...gl, glow: 0.95 }, 1.42 + t * 0.05)); if (moon >= 0) moonCradle(s, 'x_moon', tr, gl, t >= 5 ? 0.6 : 0.52, t >= 5 ? 9 : 5); });
  let style: StyleId = 'focus', tip = 0.12; if (w === 'staff') { style = 'staff'; s.weapon('R', (k) => { if (g.weapon) { s.at([0, 0, 0], [0, 0, 0], [1.3, 1, 1.3], () => wield(s, k, g.weapon!, g.weapon!.look.main, [0, Math.PI / 2, 0], 1.08)); tip = 1.06; } else s.at([0, 0, 0], [0, 0, 0], [1.6, 1, 1.45], () => { tip = arcStaff(s, k, wt); }); }); } else if (g.weapon) floating(s, g.weapon, w, foc.slice(1).map((_, i) => 'x_bit' + i)); else s.keep(() => { if (w === 'runefocus') runeDisc(s, 'x_core', 'x_ring', wt); else shardCrystal(s, 'x_core', foc.slice(1).map((_, i) => 'x_bit' + i), wt); });
  /* Nebenhand schwebt auf der freien Seite: Tafeln machen ihr Platz */ const beside = !!g.offhand, disc = w === 'runefocus', free = style === 'staff' ? 1 : -1;

  const crown = rig.id('x_crown');
  const extra = (x: ExtraCtx) => {
    const { S, P, t: T, clip, u, view } = x; live(x, CALM);
    keepUpright(S, P, back, false); keepUpright(S, P, crown);
    const c = S.p[2]!, off = clip === 'death' ? Math.max(0, 1 - u * 1.3) : 1, cast = glide(x, 'cast', clip.startsWith('cast') || clip === 'channel' || clip === 'summon' || clip.startsWith('attack') || clip === 'heavy' ? Math.max(0, 1 - Math.abs(u - 1.2) / 0.9) : 0, 9);
    // Tafeln schweben im Bogen über Rücken und freier Seite (gegenüber der Fokushand) und wenden ihr Zeichen dem Betrachter zu
    vz.copy(view); vx.crossVectors(UP, vz).normalize(); vy.crossVectors(vz, vx); basis.makeBasis(vx, vy, vz);
    const cl = Math.cos(x.lag), sl = Math.sin(x.lag);
    runes.forEach((b, i) => {
      const a = (beside ? -1.55 : free < 0 ? -1.35 : -0.9) + (i / (nRunes - 1) - 0.5) * (beside ? 2.5 : 3.1) + 0.22 * Math.sin(T * 0.45 + i * 0.4), r = 0.64 - 0.08 * cast + (moon >= 0 ? 0.08 : 0);
      { const rx = free * Math.cos(a) * r, rz = Math.sin(a) * r - 0.02; /* mit dem Leib, nicht mit der Blickrichtung */ S.p[b]!.set(c.x + rx * cl + rz * sl, c.y + 0.2 + 0.12 * Math.sin(i * 2.4) + 0.05 * Math.sin(T * 1.5 + i * 2.1) + 0.22 * cast, c.z + rz * cl - rx * sl); } S.q[b]!.setFromRotationMatrix(basis).multiply(qa.setFromAxisAngle(UP, 0.4 * Math.sin(T * 0.8 + i * 1.9))); S.s[b] = off * (1 + 0.25 * cast);
    });
    if (moon >= 0) { S.p[moon]!.y += 0.014 * Math.sin(T * 1.1); S.q[moon]!.multiply(qa.setFromAxisAngle(AX, 0.42 + 0.03 * Math.sin(T * 0.9))).multiply(qa.setFromAxisAngle(UP, 0.08 * Math.sin(T * 0.6))); S.s[moon] = off; }
    foc.forEach((b, i) => {
      const p = S.p[b]!, q = S.q[b]!; p.y += 0.018 * Math.sin(T * 1.9) + 0.05 * cast; S.s[b] = off * (1 + 0.18 * cast);
      if (disc) q.multiply(qa.setFromAxisAngle(AX, 0.36)).multiply(qa.setFromAxisAngle(UP, (i ? -0.7 : 1.1) * T));
      else if (!i) q.multiply(qa.setFromAxisAngle(UP, T * 0.9));
      else { const a = T * 1.5 + (i / (foc.length - 1)) * 2 * PI, r = 0.15 + 0.05 * cast; p.x += Math.cos(a) * r; p.z += Math.sin(a) * r; p.y += 0.05 * Math.sin(T * 2.3 + i * 1.7); q.multiply(qa.setFromAxisAngle(UP, -T * 2 + i)); }
    });
  };
  // Rüstungsstufen am Körper aus der Datei: Robe, Rockbahn und Borten hellen mit jeder Stufe auf
  const dye = { '#5866a8': ROBE[t]![0], '#434f8a': ROBE[t]![1], '#c0aedd': VIOLET_IN[t]![0], '#9c88c4': VIOLET_IN[t]![1], '#d8ac52': String(tr.c) };
  return { key: `arcanist|${w}|${t}|${wt}`, dye, geometry: s.finish(), rig, style, height: 1.9, size: 1.1, wind: 3, tip: [0, 0, tip], ...(foc.length ? { core: foc[0]! } : {}), extra, gait: { swing: 0.35, swingR: style === 'staff' ? 0.1 : 0.3, stride: 0.8, lift: 0.6, sway: 0.8, lean: 1.3 }, opts: { handL: 'up' }, ...(style === 'staff' ? { clips: PROPPED } : {}),
    stance: { hip: [0.03, -0.02, 0], hipR: [0, -0.14, 0.05], spine: [-0.02, 0.05, -0.05], chest: [-0.05, 0.05, -0.03], head: [-0.3, -0.1, 0.05], ...(style === 'staff' ? { R: [-0.66, -0.4, 0.3] as V3, dR: [0.02, 1, 0.08] as V3, L: [0.3, -0.5, 0.5] as V3, dL: [0.3, 0.1, 1] as V3 } : w === 'crystal' ? /* der Kristall zieht: Die Hüfte hält dagegen */ { hip: [-0.05, -0.03, 0] as V3, hipR: [0, -0.1, -0.05] as V3, chest: [-0.05, 0.05, 0.06] as V3, R: [-0.42, -0.66, 0.16] as V3, L: [0.24, -0.54, 0.56] as V3 } : { R: [-0.3, -0.72, 0.3] as V3 }) } };
}
export const ARCANIST: Record<string, Builder> = { arcanist };
