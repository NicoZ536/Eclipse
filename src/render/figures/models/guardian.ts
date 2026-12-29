/** Wächter: Paladin mit der schwarzen Sonne im Rücken – Elfenbeinplatte über Kette, Flügelhelm, drehender Strahlenkranz, Waffenrock und Umhang in Lapis (Spielerfarbe). */
import { aloft } from '../anim/repertoire';
import { rehanded, type ClipSet } from '../anim/clips';
import { DODGES } from '../anim/reactions';
import { bipedCaps } from '../anim/chains';
import * as THREE from 'three';
import type { FigureLook } from '../../../contracts/sim';
import { bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint, type Ring } from '../core/sculpt';
import type { FigureModel } from '../model';
import type { StyleId } from '../anim/clips';
import { arm, boot, cloth, fist, glow, leather, leg, metal, tinted, torso } from '../parts/body';
import { belt, cape, capeChains, cowl, cuirass, gauntlet, greave, pauldron, sabaton, sash, strap, sunMark, tassets, vambrace } from '../parts/gear';
import { helm, wing } from '../parts/helms';
import { TIER_GLOW, greatsword, hammer, shield, sunRelief, sword } from '../parts/weapons';
import { BUILDS, fitting, isShield, outfit, stow, wearBack, wearBoots, wearChest, wearCrest, wearGloves, wearLegs, wearShoulders, wield } from '../gear/wear';

/** Platte und Zier je Rüstungsstufe: stumpfer Stahl → gebleichtes Elfenbein, Messing → Gold */
const IVORY: [string, string][] = [['#a0968a', '#7a7066'], ['#c0b5a2', '#8f8574'], ['#d8ccb4', '#a4977f'], ['#ebdfc6', '#b5a78c'], ['#f6ecd4', '#c4b392'], ['#fff6e0', '#cfbd98']];
const GOLD = ['#806a48', '#a8854c', '#c49a52', '#deb056', '#eebc58', '#ffd474'];

/** Beidhändig geführt bleibt die Waffe beim Ausweichen vor dem Leib: Am Rücken käme die zweite Hand nicht mehr an den Griff */
const duck = (R: V3): ClipSet => ({ castUp: aloft, dodge: rehanded(DODGES.guardian!, () => ({ R, dR: [-0.62, 0.78, -0.05], L: [0.1, -0.38, 0.54] })) }), BOTH_HANDS = { hammer: duck([-0.04, -0.46, 0.46]), greatsword: duck([-0.04, -0.34, 0.56]) };
/** Strahlenkranz: flacher Reif mit Zacken um eine leere, dunkle Mitte; Stufe 0 ist ein Bruchstück, Stufe 5 ein doppelter Kranz. */
function sunWheel(s: Sculpt, c: V3, t: number, gold: Paint) {
  const n = 16, have = [7, 10, 13, 16, 16, 16][t]!, R = 0.27 + t * 0.012, sk = 'x_sun'; s.at(c, [0, 0, 0], 1, () => {
    const arc = (r: number, w: number, a0: number, a1: number, pa: Paint) => { const m = 24, rings: Ring[] = []; for (let i = 0; i <= m; i++) { const a = a0 + ((a1 - a0) * i) / m; rings.push({ p: [Math.sin(a) * r, Math.cos(a) * r, 0], r: [w * 0.5, w], n: 4 }); } s.loft(rings, pa, { skin: sk, seg: 6, crease: 30, noOcc: true, caps: true }); };
    const end = (have / n) * Math.PI * 2 - 0.12; arc(R, 0.04, 0, have === n ? Math.PI * 2 : end, gold); if (t >= 2) arc(R * 0.72, 0.022, 0, Math.PI * 2, gold); if (t >= 3) arc(R * 0.86, 0.022, 0, Math.PI * 2, glow('#ffd58a', 0.6 + t * 0.05));
    for (let i = 0; i < have; i++) { const a = (i / n) * Math.PI * 2 + 0.06, l = (i % 2 ? 0.1 : 0.19) * (1 + t * 0.05) * (i === 3 && t < 3 ? 0.45 : 1), x = Math.sin(a), y = Math.cos(a), bend = i % 2 ? 0.05 : 0; s.horn([[x * R, y * R, 0], [x * (R + l * 0.5) + y * bend * 0.4, y * (R + l * 0.5) - x * bend * 0.4, 0], [x * (R + l), y * (R + l), 0]], i % 2 ? 0.03 : 0.046, t >= 4 && i % 2 === 0 ? { ...gold, c2: '#ffe2a0' } : gold, { skin: sk, seg: 4, steps: 2, flat: 0.45, noOcc: true });
      if (i % 2 === 0) s.fine(() => s.ball([x * R, y * R, 0.018], [0.009, 0.009, 0.006], gold, { skin: sk, seg: 6, rows: 4, noOcc: true, line: false })); } // Nagel je großem Strahl
  });
}
/** Eidrolle und Siegel am Gürtel: Pergamentstreifen unter einem Wachssiegel */
function oath(s: Sculpt, at: V3, turn: number, wax: Paint) { s.at(at, [0, turn, 0], 1, () => { const paper = cloth('#d8c9a2', '#a8936a', { noise: 0.2 }); for (const [x, l, r] of [[-0.012, 0.15, 0.1], [0.014, 0.115, -0.12]] as const) s.cloth((u, v) => [x + (u - 0.5) * 0.036 + r * v * l, -v * l, 0.004 + 0.012 * Math.sin(v * 4 + x * 90)], paper, { skin: ['hips', 'legL'], nu: 2, nv: 4, side: -1, thick: 0.004, noOcc: true }); s.ball([0, 0, 0.012], [0.021, 0.021, 0.009], wax, { skin: 'hips', seg: 8, rows: 4, noOcc: true }); }); }

const ROLL = 0.85;
const SUN: V3 = [0.03, 1.67, -0.3], tilt = new THREE.Quaternion(), euler = new THREE.Euler(), spin = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
export function guardian(look: FigureLook, detail: number): FigureModel {
  const g = outfit(look), t = look.armorTier, wt = look.weaponTier, w = look.weapon, rig = bipedRig(body({ shW: 0.238, hipW: 0.114, neckH: 0.225, neck: 0.1, head: 0.226, armU: 0.3, legU: 0.46, legL: 0.45 }));
  const capeShape = { y1: t >= 3 ? 0.2 : 0.42, w0: 0.24, w1: t >= 3 ? 0.47 : 0.41, z0: -0.185, z1: -0.36, cols: 3, segs: 4 }, cn = capeChains(rig, { ...capeShape, ...(g.chest?.look.spots?.back ? { lid: BUILDS.guardian.drape!.lid } : {}) }), hip = rig.body.hipH;
  const out = g.legs ? 0.11 : 0, front: V3[] = [[0, hip + 0.03, 0.155 + out], [0, hip - 0.16, 0.21 + out], [0, hip - 0.32, 0.215 + out], [0, hip - 0.5, 0.215 + out]]; /* Beinschutz liegt unter der Bahn */ const pack = !!g.chest?.look.spots?.back, wheel: V3 = pack ? [SUN[0], SUN[1] + 0.1, SUN[2] - 0.16] : SUN; /* Rückenstück und Kranz teilen sich den Platz: Der Kranz rückt darüber und dahinter */ rig.bone('x_sun', 'chest', wheel); rig.chain('tab', 'hips', front, { stiff: 0.08, gravity: 6, drag: 4, pad: 0.05 + out, radial: [0, 0, 1] });
  const s = new Sculpt(rig, detail * 0.86), fitted = fitting(s, BUILDS.guardian), st: Paint = metal(IVORY[t]![0], IVORY[t]![1], { metal: 0.42, noise: 0.1 }), tr: Paint = metal(GOLD[t]!, undefined, { metal: 0.8 }), gl = glow(t >= 3 ? '#ffd58a' : TIER_GLOW[t]!, 0.8), mail = metal('#5c6474', '#424856', { rough: 0.7, noise: 0.5, metal: 0.3 }), quilt = cloth('#5a4a3c', '#43362c'), lth = leather('#3b2a21', '#271b16'), tab = tinted('#bcbcc8', '#7c7c8a'), rune = t >= 3 ? gl : undefined, plate = t ? st : lth;
  // Grundkörper: Gambeson an den Beinen, Kette am Rumpf und an den Armen
  torso(s, mail, { chest: 1.02, waist: 1.0, depth: 1.05 });
  s.both(() => {
    arm(s, mail, { r: 1.12, muscle: 1.12 }); leg(s, t ? mail : quilt, { r: 1.14, muscle: 1.06 }); fist(s, lth, { size: 1.12 }); boot(s, t ? st : lth, { sole: leather('#1a1412'), shaft: 0.42, size: 1.2, ...(t ? {} : { cuff: lth }) });
    if (t >= 2) s.fine(() => sabaton(s, st, { trim: tr, size: 1.24 })); gauntlet(s, plate, { trim: tr, k: 1.16 }); if (!g.gloves) vambrace(s, plate, { trim: tr, k: 1.18, elbow: t >= 1, ...(rune ? { glow: rune } : {}) }); if (!g.boots) greave(s, st, { trim: tr, k: 1.2, thigh: t >= 1 && !g.legs, spike: t >= 4 ? 1 : 0, wing: t >= 2 });
    s.fine(() => strapsBehind(s, lth, tr));
  });
  cuirass(s, st, { trim: tr, k: 1.03, depth: 1.08, belly: t >= 1, lame: t >= 1 ? st : lth, ...(t >= 1 ? { panel: tab } : {}) }); if (!g.legs) tassets(s, plate, { trim: tr, len: 0.24 + t * 0.008, k: 1.12 }); belt(s, lth, { buckle: tr, pouch: leather('#54402f', '#3a2b21'), pouches: t < 3 ? 2 : 1, r: [0.166, 0.13] });
  oath(s, [-0.115, hip + 0.02, 0.17], -0.5, { c: '#7a3b33', noise: 0.1 });
  // ungleiche Schultern: die Schildseite trägt die größere Platte
  const big = { trim: tr, size: 1.38 + t * 0.045, layers: t >= 2 ? 4 : 3, cap: tinted('#b4b4c0', '#8c8c98', 0.9), flare: 0.28 + t * 0.03, ...(t >= 4 ? { spike: 0.8 } : {}), ...(t >= 3 ? { glow: gl } : {}) }; if (g.chest) wearShoulders(s, g.chest, fitted, 1.22); else pauldron(s, st, big); if (!g.chest) s.right(() => pauldron(s, st, { ...big, cap: st, size: 1.12 + t * 0.035, layers: 3 }));
  helm(s, st, { trim: tr, eyes: glow('#ffd58a', 0.8), k: 1.24, crest: g.helm ? 'none' : 'wings', keel: true, hornLen: 0.95 + t * 0.1, crestPaint: t >= 4 ? { ...tr, c2: '#ffe2a0' } : { ...st, c2: '#efe6d2' } });
  // Der Helm aus der Datei kommt ohne Zier: Flügel zeichnet der Bauplan, solange kein eigenes Helmstück getragen wird
  if (!g.helm) s.plug(() => s.both(() => wing(s, [0.15, rig.at('head')[1] + 0.15, rig.at('head')[2] - 0.02], 0.28 * (0.95 + t * 0.1), t >= 4 ? { ...tr, c2: '#ffe2a0' } : { ...st, c2: '#efe6d2' }, tr)));
  // Kamm in Spielerfarbe über den Scheitel
  if (g.helm) wearCrest(s, g.helm, fitted, { k: 1.18, y: 0.012 });
  const hy = rig.at('head')[1]; if (!g.helm) s.plate((u, v) => { const a = -0.95 + u * 2.6, r = 0.166 + 0.018 * Math.sin(u * Math.PI), w = (v - 0.5) * 0.045; return [w, hy + 0.13 + Math.cos(a) * r, 0.004 - Math.sin(a) * r * 0.98]; }, tinted('#c4c4d0', '#9a9aa8'), { skin: 'head', nu: 7, nv: 1, trim: 0.14, from: [0, hy + 0.1, 0], trimPaint: tr, thick: 0.014 });
  s.keep(() => sunWheel(s, wheel, t, tr));
  const gold = { c: GOLD[t]!, rough: 0.6 }; if (t >= 2) cowl(s, tab, { w: 0.68, drop: 0.12, h: 0.06, edge: gold }); // Umhangkragen
  // An der Modelldatei liegt der Umhang frei auf der Rückenplatte: gerollter Saum mit zwei Scheibenfibeln als Halt
  s.plug(() => {
    const y = rig.at('armL')[1] + 0.02, z = capeShape.z0;
    s.tube([[-0.24, y, z + 0.09], [-0.13, y + 0.018, z], [0, y + 0.024, z - 0.012], [0.13, y + 0.018, z], [0.24, y, z + 0.09]], 0.022, tab, { skin: 'chest', seg: 6, steps: 10 });
    s.both(() => s.ball([0.2, y + 0.008, z + 0.035], [0.042, 0.042, 0.022], tr, { skin: 'chest', seg: 10, rows: 5 }));
  });
  s.keep(() => {
  const back = cape(s, cn, tab, { ...capeShape, hem: t === 0 ? tinted('#5a5a64') : gold, ...(t >= 3 ? { edge: gold } : {}), wear: t < 2 ? 0.1 : 0.03, folds: 1.15 });
  if (t >= 1) sunMark(s, back, [0.5, 0.52], [0.31, 0.15], gold, { n: 8, have: [0, 5, 8, 8, 8, 8][t]!, side: 1, ray: 1.55, lift: 0.026, star: true });
  const f = sash(s, 'tab', tab, { pts: front, w0: g.legs ? 0.092 : 0.105, w1: 0.12, point: 0.16, edge: gold, hem: gold, wear: t < 2 ? 0.08 : 0, emblem: (fn, skin) => { if (t >= 2) sunMark(s, { fn, skin }, [0.5, 0.48], [0.28, 0.1], gold, { n: 8, from: [0, hip - 0.25, 0], ray: 1.7, lift: 0.026, star: true }); } }); void f;
  });
  if (t < 2) strap(s, lth, [-0.17, 1.43, 0.12], [0.12, 1.09, 0.12], { w: 0.022, bulge: 0.095, buckle: tr, at: 0.32 });
  if (g.chest) { wearChest(s, g.chest, fitted, { y: 0.09, z: 0.205, k: 1.05 }); wearBack(s, g.chest, fitted, { y: 0.1, z: -0.24, k: 1 }); }
  if (g.gloves) wearGloves(s, g.gloves, fitted, 1.2); if (g.legs) wearLegs(s, g.legs, fitted, 1.12); if (g.boots) wearBoots(s, g.boots, fitted, 1.18);
  if (g.offhand && !(isShield(g.offhand) && w === 'sword_shield')) stow(s, g.offhand, fitted, { hip: [0.26, hip + 0.02, 0.02], back: -0.24, aside: true, ...(pack ? { over: 0.19 } : {}) });
  if (t >= 1 && !g.chest) s.keep(() => s.at([0, rig.at('chest')[1] + 0.105, 0.198], [-0.1, 0, 0], 1, () => sunRelief(s, 'chest', 0.62 + t * 0.03, tr, t >= 2 ? gl : tr, 8))); // Brustzeichen
  // Klinge leicht um die Längsachse gedreht: Die Kamera sieht ihre Fläche, nicht nur die Schneide
  const rolled = (draw: () => void) => s.at([0, 0, 0], [0, ROLL, 0], 1, draw);
  let style: StyleId = 'shield', tip = 0.96; if (w === 'hammer') { s.weapon('R', (k) => { if (g.weapon) { wield(s, k, g.weapon, g.weapon.look.main); tip = 1.1; } else tip = hammer(s, k, wt); }); style = 'maul'; } else if (w === 'greatsword') { s.weapon('R', (k) => rolled(() => { if (g.weapon) { s.at([0, 0, 0], [0, 0, 0], [1.28, 1, 1.15], () => wield(s, k, g.weapon!, g.weapon!.look.main)); tip = 1.36; } else tip = greatsword(s, k, wt, { w: 0.098 }); })); style = 'great'; }
  else { const hand = isShield(g.offhand) ? g.offhand : undefined, board = hand?.look.main ?? g.weapon?.look.side; s.weapon('R', (k) => rolled(() => { if (g.weapon) { s.at([0, 0, 0], [0, 0, 0], [1.35, 1, 1.2], () => wield(s, k, g.weapon!, g.weapon!.look.main)); tip = 0.92; } else tip = sword(s, k, wt, { len: 0.84, w: 0.07 }); })); s.held('L', (k) => board ? wield(s, k, hand ?? g.weapon!, board, [0, 0, 0], 1.12) : shield(s, k, wt, tinted('#b8b8c4', '#8a8a96', 0.9, { metal: 0.3, rough: 0.5 }), { k: 1.12 })); }
  // Rüstungsstufen am Körper aus der Datei: Elfenbein und Gold hellen mit jeder Stufe auf
  const dye = { '#ebdfc6': IVORY[t]![0], '#b5a78c': IVORY[t]![1], '#deb056': GOLD[t]!, '#a98448': ['#5f4e36', '#7d6338', '#94743e', '#a98448', '#b48d42', '#c09c54'][t]! };
  return { key: `guardian|${w}|${t}|${wt}`, dye, geometry: s.finish({ ao: 0.8 }), rig, style, capsules: bipedCaps(rig, 0.1) /* mit Stiefeln: im Ausfall steht die Ferse hoch und stieße sonst durch den Umhang */, ...(w === 'greatsword' || w === 'hammer' ? { clips: BOTH_HANDS[w] } : {}), ...(w === 'greatsword' ? { stance: { R: [-0.06, -0.52, 0.58], dR: [-0.74, 0.62, -0.26] } } : {}), /* die Klinge liegt neben dem Helm, nicht an ihm */ height: 2, size: 1.07, extra: (c) => { const i = c.rig.id('x_sun'); if (c.clip === 'dodge') c.S.s[i]! *= 1 - 0.75 * Math.sin(Math.PI * c.u) ** 0.5; else if (c.clip === 'death') c.S.s[i]! *= 1 - 0.6 * c.u; // Rad klappt bei der Rolle ein
    c.S.q[i]!.multiply(tilt.setFromEuler(euler.set(-0.66 * c.view.z / Math.max(0.3, Math.hypot(c.view.x, c.view.z)), 0.3 * c.view.x, 0))).multiply(spin.setFromAxisAngle(Z, c.t * 0.35)); }, tip: [0, 0, tip], gait: { swingR: style === 'shield' ? 0.4 : 0.12, swing: style === 'shield' ? 0.35 : 0.12, sway: 0.85, bob: 1.2 }, opts: { handL: style === 'shield' ? 'up' : 'grip', grip2: style === 'maul' ? 0.36 : -0.2, wide: 0.035 },
    // über der Schulter läge die breite Klinge im Schulterstück
    ...(style === 'great' ? { carry: { R: [-0.16, -0.42, 0.54], dR: [-0.6, 0.78, 0] } } : {}) };
}
/** Riemen und Schnallen hinten an Wade und Oberschenkel, wo die Schienen offen sind (Nahstufe) */
function strapsBehind(s: Sculpt, lth: Paint, tr: Paint) {
  const a = s.rig.at('shinL'), h = s.rig.at('legL'); for (const [y, r, bone, z] of [[a[1] - 0.12, 0.082, 'shinL', -0.012], [a[1] - 0.26, 0.07, 'shinL', -0.01], [h[1] - 0.2, 0.108, 'legL', 0.004]] as const) { s.loft([{ p: [a[0], y - 0.012, z], r }, { p: [a[0], y - 0.01, z], r: r * 1.05 }, { p: [a[0], y + 0.01, z], r: r * 1.05 }, { p: [a[0], y + 0.012, z], r }], lth, { skin: bone, seg: 9, flat: true, crease: 30, noOcc: true }); s.ball([a[0] + r * 0.7, y, z - r * 0.8], [0.012, 0.014, 0.01], tr, { skin: bone, seg: 5, rows: 3, noOcc: true }); }
}
