/**
 * Schattenläufer, „gespannte Feder“: tief geduckt, Schnabelkapuze und Schal in Spielerfarbe, zwei Klingen, lange flatternde Schalenden.
 * Körper fast schwarzes Leder mit Goldkante, Krähenschulter nur links. Drei Waffen, Rüstungsstufen 0–5.
 */
import { SHADE as SHADE_ARMS } from '../anim/arms_shade';
import type { FigureLook } from '../../../contracts/sim';
import type { StanceOverride, StyleId } from '../anim/clips';
import type { Key } from '../anim/pose';
import { bipedRig, body, type Rig, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { arm, boot, fist, foreFrame, glow, tinted, torso } from '../parts/body';
import { belt, strap } from '../parts/gear';
import type { Builder } from './index';
import { BUILDS, cloakDepth, fitting, outfit, stow, wearBack, wearBoots, wearChest, wearCrest, wearGloves, wearLegs, wearShoulders, wield } from '../gear/wear';
import { dagger, shadowblade, shortsword } from './shade_blades';
import { VIOLET, bandolier, bootWraps, crowShoulder, dark, foldSleeve, goldTrim, halfWing, jerkin, lamellar, scarf, shadeHood, shadeMask, softCap, thighSheath, throwKnife, trousers, wrapGreave } from './shade_gear';
import { keepUpright, panel, panelChains, type Panel } from './shade_panels';

/** Drei klar getrennte Tonwerte: Untergewand fast schwarz, gehärtetes Leder darüber heller, Wickel am hellsten */
const LEATHER: [string, string][] = [['#8f86a0', '#6a617a'], ['#968aae', '#6e6286'], ['#9c8ebc', '#726490'], ['#a292c8', '#746298'], ['#a690d0', '#7460a0'], ['#aa8ed8', '#745ca8']];
const INNER: [string, string][] = [['#544d62', '#3b3546'], ['#514a63', '#383247'], ['#4e4763', '#353046'], ['#4c4463', '#332d46'], ['#4a4163', '#312b46'], ['#483f63', '#302945']];

/** Tief geduckt, Gewicht auf dem vorderen Bein, Kopf angehoben: Das Gesicht muss der Kamera (55°) entgegensehen. Linke Klinge deckt vorn, rechte liegt ausholend seitlich. */
const CROUCH: StanceOverride = { hip: [0.03, -0.235, -0.03], hipR: [0.18, -0.42, 0], spine: [0.18, 0.14, 0.03], chest: [0.11, 0.22, 0.03], head: [-0.84, 0.1, 0], R: [-0.66, -0.42, 0.06], dR: [-0.66, 0.42, 0.7], L: [0.34, -0.36, 0.68], dL: [0.3, 0.45, 0.84], fR: [-0.08, 0, -0.34, 0.32, -0.25], fL: [0.05, 0, 0.3, 0, 0.1] };
const CROUCH_SWORD: StanceOverride = { ...CROUCH, R: [-0.6, -0.46, 0.12], dR: [-0.45, 0.5, 0.78], L: [0.34, -0.36, 0.64], dL: [0.2, 0.75, 0.62] };

const BLADE_ROLL = 1.2;
/** Deckung: Klingen flach vor der Brust gekreuzt, damit sie auch hier ihre Breitseite zeigen. */
const CROSS: Omit<Key, 'u'> = { hip: [0, -0.2, 0], spine: [0.12, 0, 0], chest: [0.06, 0, 0], head: [-0.6, 0, 0], R: [0.02, -0.28, 0.62], dR: [0.62, 0.2, 0.76], L: [-0.02, -0.2, 0.62], dL: [-0.62, 0.26, 0.74], fR: [-0.05, 0, -0.26], fL: [0.05, 0, 0.26] };
const GUARD = { guard: { k: [{ u: 0, ...CROSS }, { u: 1, ...CROSS }], o: { phased: false, dur: 1.5, loop: true, blend: 0.07 } } };

interface Tail { P: Panel; w: number; phase: number; wear: number }
/**
 * Schalenden: gebogene Bahnen vom Nacken weg nach hinten außen; schwache Rückstellung, damit Lauf und Wind sie ausstellen.
 * Sie hängen am Hilfsknochen x_nape, der Beugung und Sturz des Rumpfes nicht mitmacht: Tuch zeigt nie starr in die Luft.
 */
function tails(rig: Rig, t: number, /** so dick ist, was auf dem Rücken liegt */ over = 0): Tail[] {
  const y = rig.at('neck')[1] - 0.06; rig.bone('x_nape', 'chest', [0, y, -0.13 - over]); const k = [0.86, 0.94, 1, 1.06, 1.12, 1.18][t]!, opt = { out: [0, 0.6, -0.8] as V3, radial: null, stiff: 0.012, gravity: 2.4, drag: 3.4, pad: 0.085 + over * 0.6, lift: 1.72 /* weht waagerecht, schlägt aber nie über die Kapuze */ };
  const line = (x0: number, x1: number, len: number, drop: number): V3[] => { const pts: V3[] = []; for (let i = 0; i <= 5; i++) { const v = i / 5; pts.push([x0 + (x1 - x0) * v ** 1.2 + 0.05 * Math.sin(v * 5), y - drop * Math.sin(Math.min(1, v * 1.25) * Math.PI * 0.5) - 0.1 * v, -0.13 - over - 0.05 * Math.min(1, v * 6) - len * v ** 1.15]); } return pts; };
  const out: Tail[] = [{ P: panelChains(rig, 'ta', 'x_nape', [line(0.07, 0.5, 1.36 * k, 0.2)], 8, opt), w: 0.128, phase: 0, wear: 0.05 }, { P: panelChains(rig, 'tb', 'x_nape', [line(-0.08, -0.2, 0.94 * k, 0.42)], 6, opt), w: 0.108, phase: 2, wear: 0.06 }];
  if (t >= 5) out.push({ P: panelChains(rig, 'tc', 'x_nape', [line(0, 0.16, 1.14 * k, 0.02)], 7, opt), w: 0.085, phase: 4, wear: 0.04 });
  return out;
}

function shade(look: FigureLook, detail: number): FigureModel {
  const g = outfit(look), t = look.armorTier, wt = look.weaponTier, w = look.weapon, rig = bipedRig(body({ shW: 0.186, hipW: 0.1, neckH: 0.212, neck: 0.085, head: 0.236, armU: 0.29, armL: 0.27, legU: 0.46, legL: 0.45 }));
  const hip = rig.body.hipH, sh = rig.at('armL')[1], ends = tails(rig, t, cloakDepth(g.offhand));
  // Lederschöße: links lang, rechts kurz
  const flap = (sg: number, y: number) => panelChains(rig, sg > 0 ? 'fl' : 'fr', 'hips', [[[sg * 0.06, hip + 0.03, 0.14], [sg * 0.09, hip - 0.18, 0.2], [sg * 0.12, y, 0.18]], [[sg * 0.18, hip + 0.03, -0.02], [sg * 0.25, hip - 0.18, -0.03], [sg * 0.27, y - 0.06, -0.06]]], 4, { out: [sg * 0.7, 0, 0.7], stiff: 0.1, pad: 0.085 });
  const FL = flap(1, 0.52 - t * 0.015), FR = flap(-1, 0.7);
  const BK = panelChains(rig, 'bk', 'hips', [[[0.12, hip + 0.03, -0.11], [0.15, hip - 0.18, -0.2], [0.17, 0.56, -0.28]], [[-0.12, hip + 0.03, -0.11], [-0.14, hip - 0.18, -0.19], [-0.15, 0.62, -0.26]]], 2, { out: [0, 0, -1], stiff: 0.08, pad: 0.03 });
  // höchste Stufe: drei Schattenmesser schweben hinter der freien Schulter
  const knives = t >= 5 ? [0, 1, 2].map((i) => rig.bone('x_knife' + i, 'chest', [-0.26 - i * 0.13, sh + 0.34 - i * 0.13, -0.22])) : [];

  const s = new Sculpt(rig, detail < 0.85 ? detail * 0.95 : detail), fitted = fitting(s, BUILDS.shade), lea = dark(...LEATHER[t]!), inner = dark(...INNER[t]!), wrap = dark('#c9bfae', '#988c80'), tr = goldTrim(t), feather = t >= 3 ? dark('#8c80bc', '#5c5088') : dark('#857ba2', '#5c5474'), gl = glow(VIOLET[t]!, 0.85);
  // Kapuze hell, Halstuch deutlich dunkler: sonst verschmilzt der Kopf mit den Schultern
  const hoodPaint = tinted('#e6e6ee', '#b4b4c0'), wrapPaint = tinted('#8a8a96', '#62626e'), tailPaint = tinted('#b8b8c4', '#848490'), hem: Paint = t >= 2 ? { c: tr.c, rough: 0.6 } : dark('#8b8396'), edge: Paint = t >= 2 ? hem : dark('#6a6377');

  torso(s, inner, { chest: 0.97, waist: 0.93, depth: 0.96 });
  s.both((side) => {
    arm(s, wrap, { r: 0.96, from: 0.47 }); foldSleeve(s, inner); trousers(s, inner); fist(s, lea, { size: 1.06 });
    boot(s, lea, { sole: dark('#2c2636'), shaft: 0.62, size: 1.06, cuff: lea, toe: 0.2 }); s.fine(() => bootWraps(s, wrap)); if (!g.boots) wrapGreave(s, wrap, t >= 1 ? lea : wrap, tr, { shin: t >= 1, knee: t >= 4 || side > 0 });
    if (!g.gloves) foreFrame(s, () => { for (let i = 0; i < 3; i++) { const y = -0.045 - i * 0.062, r = 0.056 - i * 0.005; s.loft([{ p: [0.004, y - 0.024, 0], r: r * 0.94 }, { p: [0, y - 0.018, 0], r: r * 1.08 }, { p: [-0.004, y + 0.02, 0], r: r * 1.12 }, { p: [-0.004, y + 0.026, 0], r: r * 0.98 }], i === 1 ? wrap : lea, { skin: 'foreL', seg: 9, crease: 30 }); }
      // Klingenschiene außen am Unterarm
      if (t >= 1) s.plate((u, v) => { const x = (u - 0.5) * 2, w = 0.9 * (1 - 0.75 * v ** 2); return [0.063 - 0.012 * v + 0.012 * Math.cos(x * 1.2), 0.02 - v * 0.225, Math.sin(x * w) * 0.058]; }, lea, { skin: 'foreL', trimPaint: tr, nu: 3, nv: 3, trim: 0.13, from: [0, -0.1, 0], thick: 0.008, noOcc: true, studs: 2, ridge: (u) => 0.012 * Math.exp(-(((u - 0.5) / 0.16) ** 2)) }); });
  });
  jerkin(s, lea, dark(LEATHER[t]![1]), t >= 1 ? tr : wrap);
  // Bauchwinkel, Messergurt über der Brust, Scheide am rechten Schenkel
  lamellar(s, lea, wrap, t >= 1 ? tr : wrap, { n: t >= 2 ? 3 : 2, y0: t >= 2 ? 0.58 : 0.46 }); bandolier(s, wrap, dark('#d4d0e0', '#a49dba', { metal: 0.5 }), t >= 1 ? tr : wrap, [0.15, sh - 0.02, 0.1], [-0.13, hip + 0.11, 0.115], { n: Math.min(5, 2 + (t >> 1)), bulge: 0.092 }); s.right(() => thighSheath(s, lea, wrap, t >= 1 ? tr : wrap)); strap(s, wrap, [0.15, sh - 0.02, -0.09], [-0.13, hip + 0.11, -0.1], { w: 0.026, bulge: 0.05 });
  belt(s, wrap, { buckle: tr, pouch: lea, pouches: 1, r: [0.152, 0.122], h: 0.03, y: hip + 0.05 });
  s.keep(() => {
  // Beinschutz ersetzt die beiden vorderen Schöße
  for (const [P, ph, c] of g.legs ? [[BK, 4, 0.12]] as const : [[FL, 0, 0.14], [FR, 2, 0.2], [BK, 4, 0.12]] as const) panel(s, P, lea, { edge, edgeW: 0.09, hem: edge, hemW: 0.07, wear: t ? 0.03 : 0.14, nu: 5, nv: 6, folds: 0.01, foldN: 1.5, phase: ph, cut: (u) => c * Math.abs(u - 0.5) * 2 });

  // Schalenden: Schwalbenschwanz mit Goldsaum
  ends.forEach(({ P, w: half, phase, wear }) => {
    panel(s, P, tailPaint, { w: (v: number) => half * (0.5 + 0.72 * Math.sin(Math.min(1, v * 1.5) * Math.PI * 0.5) - 0.16 * v), hem, hemW: 0.05, ...(t >= 3 ? { edge: hem, edgeW: 0.06 } : {}), wear: t ? wear : 0.2, nu: 8, nv: 16, folds: 0.05, foldN: 1.6, phase, cut: (u) => 0.2 * (1 - Math.abs(u * 2 - 1.15)) + 0.07 * u });
  });
  });
  if (g.helm) wearCrest(s, g.helm, fitted, { k: 1.3, y: 0.008, tilt: -0.12 }); if (g.gloves) wearGloves(s, g.gloves, fitted, 1.02); if (g.legs) wearLegs(s, g.legs, fitted, 1.02); if (g.boots) wearBoots(s, g.boots, fitted, 1.05); if (g.offhand) stow(s, g.offhand, fitted, { hip: [0.23, hip + 0.02, 0.02], back: -0.15, head: 0.19 });
  if (g.chest) { wearShoulders(s, g.chest, fitted, 1.06); wearChest(s, g.chest, fitted, { y: 0.05, z: 0.158, k: 0.95 }); wearBack(s, g.chest, fitted, { y: 0.12, z: -0.15, k: 0.95 }); }
  else s.keep(() => {
  if (t >= 4) halfWing(s, dark('#8a80ac', '#574d78'), tr, t >= 5 ? 5 : 4, t >= 5 ? 1.2 : 1.02);
  if (t >= 1) crowShoulder(s, feather, feather, tr, { rows: t >= 3 ? 3 : t >= 2 ? 2 : 1, k: 1.08 + t * 0.045, flare: 0.3 + t * 0.06, ...(t >= 3 ? { glow: gl } : {}) }); else softCap(s, lea, wrap);
  s.right(() => { if (t >= 4) crowShoulder(s, feather, feather, tr, { rows: 1, k: 1, flare: 0.3 }); else if (t >= 2) softCap(s, lea, tr); });
  });
  scarf(s, wrapPaint, { edge: hem, k: 1.04 });
  shadeHood(s, hoodPaint, { edge: t >= 1 ? tr : wrap, seam: t >= 3 ? tr : tinted('#85858f') });
  shadeMask(s, dark('#f2eaf8', '#c4b8d4'), { trim: t >= 2 ? tr : lea, eyes: glow(VIOLET[Math.max(2, t)]!, 1, '#e2ccff') });

  s.keep(() => knives.forEach((_, i) => s.at(rig.at('x_knife' + i), [-0.5, 0, 0.35 + i * 0.45], 1.9, () => throwKnife(s, 'x_knife' + i, glow(VIOLET[t]!, 0.62), tr, 1.25, tr))));
  // Klingen um die Längsachse gedreht: Die Breitseite zeigt nach oben zur Kamera, die Schneide in Schlagrichtung nach innen bzw. außen
  const flat = (side: number, draw: () => void) => s.at([0, 0, 0], [0, BLADE_ROLL * side, 0], 1, draw);
  const broad = (draw: () => void) => s.at([0, 0, 0], [0, 0, 0], [1.42, 1, 1.5], draw); // breiter statt länger: Reichweite bleibt, die Klinge zeigt Farbe
  let style: StyleId = 'dual', len = 0.5;
  if (w === 'shortsword') { style = 'sword'; s.weapon('R', (k) => flat(1, () => broad(() => { if (g.weapon) { wield(s, k, g.weapon, g.weapon.look.main); len = 0.85; } else len = shortsword(s, k, wt); }))); s.weapon('L', (k) => flat(-1, () => broad(() => { dagger(s, k, wt, { len: 0.4, w: 0.056, parry: true }); }))); }
  else for (const h of ['R', 'L'] as const) s.weapon(h, (k) => flat(h === 'R' ? 1 : -1, () => broad(() => { if (g.weapon) { wield(s, k, g.weapon, h === 'R' ? g.weapon.look.main : g.weapon.look.side ?? g.weapon.look.main); len = w === 'shadowblades' ? 0.76 : 0.52; } else len = w === 'shadowblades' ? shadowblade(s, k, wt) : dagger(s, k, wt); })));
  const nape = rig.id('x_nape');
  const extra = ({ S, P, t: T, clip, u }: ExtraCtx) => {
    keepUpright(S, P, nape);
    knives.forEach((b, i) => { S.p[b]!.y += 0.022 * Math.sin(T * 1.8 + i * 1.3); S.s[b] = clip === 'death' ? Math.max(0, 1 - u * 1.4) : 1; });
  };
  // Rüstungsstufen am Körper aus der Datei: Leder und Goldkante wechseln den Ton
  const dye = { '#8c80a4': LEATHER[t]![0], '#62596f': LEATHER[t]![1], '#2a2236': INNER[t]![1], '#d8ac52': t >= 1 ? String(tr.c) : '#8b8396' };
  return { key: `shade|${w}|${t}|${wt}`, dye, geometry: s.finish(), rig, style, height: 1.78, size: 1.15, bound: 2.6, wind: 9, tip: [0, 0, len], extra, gait: { lean: 1.9, swing: 0.4, swingR: 0.35, stride: 1.15, bob: 0.8 }, opts: { wide: 0.04 }, clips: { ...GUARD, attack1: SHADE_ARMS.daggers_l1!, attack2: SHADE_ARMS.daggers_l2! }, /* Schnitte im Tanz der Finsternis */ stance: style === 'sword' ? CROUCH_SWORD : CROUCH };
}
export const SHADE: Record<string, Builder> = { shade };
