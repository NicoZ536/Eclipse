/**
 * Seelenrufer: hängende Gestalt. Kopf tief zwischen hochgezogenen Schultern, Arme baumeln, der Leib läuft nach unten in Fetzen aus.
 * Großform ist der ungleiche Rippenfächer am gebeugten Rücken; Knochenmaske, Kapuze und drei Seelenlichter setzen die Akzente.
 */
import type { Builder } from './index';
import * as THREE from 'three';
import type { FigureLook } from '../../../contracts/sim';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ExtraCtx, FigureModel } from '../model';
import { STUN_STAFF, type ClipSet, type Own, type StanceOverride, type StyleId } from '../anim/clips';
import { bipedCaps } from '../anim/chains';
import { STAGGERS, STAGGERS2, STATES, type Side } from '../anim/reactions';
import type { Move } from '../anim/strikes';
import { REPERTOIRE } from '../anim/repertoire';
import { arm, bone, boot, cloth, fist, glow, leather, leg, neck, tinted, torso } from '../parts/body';
import { belt, cape, capeChains, cowl, skirtChains } from '../parts/gear';
import { BUILDS, fitting, outfit, stow, wearBack, wearBoots, wearChest, wearCrest, wearGloves, wearLegs, wearShoulders, wield } from '../gear/wear';
import { FAN, boneMask, charm, fanHalf, ribPlate, soulLight, spineRidge } from './soulcaller_bone';
import { ragHood, scapula, thornRag } from './soulcaller_garb';
import { HOLLOW, PI, SOUL, banner, bannerChain, bellSleeve, lerp, robe, tatters, trimMetal } from './soulcaller_parts';
import { boneWand, cursedBook, soulGlow, soulstaff, totem } from './soulcaller_weapons';
import { gliding } from '../anim/turning';

/** Unterrobe je Stufe: Sackleinen, Grau, Grauschwarz, zuletzt blaugraue Schwere */
const ROBE: [string, string][] = [['#6a6660', '#4c4948'], ['#66666a', '#48484e'], ['#626870', '#444a54'], ['#5e6a76', '#404a58'], ['#5a6c7a', '#3c4a5a'], ['#566e7e', '#384a5c']];
const LINEN: [string, string][] = [['#ab9e84', '#807460'], ['#bbae92', '#8e826a'], ['#ccbfa0', '#9c8f74'], ['#dccfae', '#a89a7c'], ['#e8dcba', '#b2a484'], ['#f4e8c6', '#bcae8c']];
/** Ruhelage der drei Seelenlichter um den Brustkorb (Modellraum, ohne Neigung) und ihre Größe */
const SOULS: [V3, number][] = [[[0.5, 0.36, 0.3], 1.12], [[-0.56, 0.62, 0.1], 0.92], [[0.16, 0.9, -0.12], 0.76]];

const STANCE: StanceOverride = { hip: [0, -0.03, -0.02], hipR: [0.06, -0.1, 0], spine: [0.27, 0.04, 0.03], chest: [0.32, 0.05, 0.05], head: [-0.54, 0.02, -0.07], L: [0.26, -0.93, 0.18], dL: [0, -0.4, 1] };
/** Beschwörung: sackt zusammen, dann reißen ihn unsichtbare Fäden in die Höhe. */
const PULLED: ClipSet = {
  summon: { k: [
    { u: 0.65, hip: [0, -0.26, 0], hipR: [0.2, 0, 0], spine: [0.42, 0, 0.05], chest: [0.34, 0, 0.08], head: [0.35, 0, 0.1], L: [0.2, -0.95, 0.25], R: [-0.24, -0.6, 0.5], dR: [0, 0.8, -0.5], fR: [-0.06, 0, -0.16], fL: [0.06, 0, 0.16], root: [0, 0, 0, 0, 0] },
    { u: 1.2, hip: [0, 0.03, 0], hipR: [-0.1, 0, 0], spine: [-0.14, 0, -0.04], chest: [-0.22, 0, -0.06], head: [0.3, 0, -0.12], L: [0.7, 0.62, 0.1], dL: [0, 0.9, 0.3], R: [-0.62, 0.5, 0.3], dR: [-0.1, 1, 0.1], fR: [-0.02, 0.0, -0.1, 0.9], fL: [0.02, 0.05, 0.02, 0.8], root: [0, 0, 0, 0.12, 0] },
    { u: 2.1, hip: [0, 0.02, 0], hipR: [-0.08, 0, 0], spine: [-0.1, 0, -0.03], chest: [-0.18, 0, -0.05], head: [0.26, 0, -0.1], L: [0.72, 0.58, 0.12], dL: [0, 0.9, 0.3], R: [-0.62, 0.46, 0.32], dR: [-0.1, 1, 0.1], fR: [-0.02, 0.0, -0.1, 0.8], fL: [0.02, 0.04, 0.02, 0.7], root: [0, 0, 0, 0.09, 0] },
    { u: 2.6, root: [0, 0, 0, 0, 0] } ] },
};
PULLED.castUp = PULLED.summon!;
/** Auf dem Knie stützt er sich auf sein Gerät und hält es neben der Kapuze, statt es quer davor zu legen */
{ const m = STATES.downed![0]!; PULLED.downed = { ...m, k: m.k.map((q) => (q.R ? { ...q, R: [-0.56, -0.56, 0.4] as V3, dR: [-0.22, 0.95, 0.12] as V3 } : q)) }; }
/** Wankt er, hält er sein Gerät von sich: Die Kapuze sinkt tief, ein schwerer Kopf an Stab oder Totem steckte sonst darin */
const reel = (l: Record<Side, readonly Move[]>): Own => { const wide = (m: Move): Move => ({ ...m, k: m.k.map((q) => (q.R ? { ...q, R: [Math.min(q.R[0], -0.78), q.R[1], q.R[2] * 0.7] as V3, dR: [-0.55, 0.8, 0.2] as V3 } : q)) }), side = { front: l.front.map(wide), back: l.back.map(wide), left: l.left.map(wide), right: l.right.map(wide) }; return { ...side.front[0]!, side }; };
/** Beim Werfen steht der Stab weit neben der Kapuze */
const flung = (l: readonly Move[]): Own => { const wide = (m: Move): Move => ({ ...m, k: m.k.map((q) => (q.R ? { ...q, R: [Math.min(q.R[0], -0.66), q.R[1], q.R[2]] as V3, dR: [-0.3, 0.92, 0.2] as V3 } : q)) }); return { ...wide(l[0]!), more: l.slice(1).map(wide) }; };
/** Benommen hängt das Totem neben dem Leib, nicht darin */
const aside = (l: readonly Move[]): Own => { const wide = (m: Move): Move => ({ ...m, k: m.k.map((q) => (q.R ? { ...q, R: [-0.62, -0.72, 0.24] as V3, dR: [-0.45, -0.5, 0.75] as V3 } : q)) }); return { ...wide(l[0]!), more: l.slice(1).map(wide) }; };
const TOTEM: ClipSet = { ...PULLED, stun: aside(STATES.stun!), stagger: reel(STAGGERS) }, PROPPED: ClipSet = { ...PULLED, stun: STUN_STAFF, stagger: reel(STAGGERS2), throw: flung(REPERTOIRE.common.throw!) };
/** Das Buch liegt kniend neben dem vorderen Knie, breite Rollen reichten sonst in die Robe */
const BOOK: ClipSet = { ...PULLED, downed: { ...PULLED.downed!, k: PULLED.downed!.k.map((q) => (q.L ? { ...q, L: [0.5, -0.3, 0.6] as V3 } : q)) } };

function soulcaller(look: FigureLook, detail: number): FigureModel {
  const g = outfit(look), t = look.armorTier, wt = look.weaponTier, w = look.weapon;
  const rig = bipedRig(body({ shW: 0.2, shH: 0.232, hipW: 0.092, neckH: 0.205, neck: 0.085, head: 0.232, legU: 0.475, legL: 0.465, armU: 0.3, armL: 0.29 })), hip = rig.body.hipH, sh = rig.at('armL')[1], hd = rig.at('head'), H = rig.body.head;
  // Ketten: Mantel, Robe, helle Bahn vorn; danach starre Zusatzknochen
  rig.bone('x_hang', 'chest', [0, sh, -0.13]);
  const coat = { parent: 'x_hang', y0: sh - 0.02, y1: t >= 3 ? 0.08 : 0.16, w0: 0.2, w1: 0.31, z0: -0.15, z1: -0.3, cols: 4, segs: 4 }, cn = capeChains(rig, { ...coat, pad: g.legs ? 0.115 : 0.1 /* die tiefste Falte bleibt über Robe, Gurt und Beinschutz */, stiff: 0.07, drag: 4, gravity: 10, ...(g.chest?.look.spots?.back ? { lid: BUILDS.soulcaller.drape!.lid } : {}) });
  const rs = { y1: 0.1, r0: [0.152, 0.12] as [number, number], r1: [0.24, 0.255] as [number, number], n: 7, segs: 3 }, rn = skirtChains(rig, { ...rs, pad: 0.025 });
  const out = g.legs ? 0.035 : 0, front: V3[] = [[0, hip + 0.045, 0.165 + out], [0.008, hip - 0.12, 0.225 + out], [0.016, hip - 0.31, 0.262 + out], [0.025, hip - 0.5, 0.285 + out], [0.03, hip - 0.7, 0.3 + out]]; /* Beinschutz liegt unter der Bahn */ bannerChain(rig, 'front', 'hips', front, [0, 0, 1], { pad: 0.09 + out, stiff: 0.2, drag: 5 });
  const root: V3 = [0, sh - 0.02, -0.17]; for (const S of ['L', 'R']) rig.bone('x_fan' + S, 'chest', root);
  for (let i = 0; i < 3; i++) { const p = SOULS[i]![0]; rig.bone('x_soul' + i, 'chest', [p[0], rig.at('chest')[1] + p[1], p[2]]); }
  if (w === 'cursedbook') { const p = rig.at('wpnL'); rig.bone('x_book', 'wpnL', [p[0], p[1] + 0.17, p[2] + 0.13] /* vor der Schnabelspitze, die sich darüber neigt */); }

  const s = new Sculpt(rig, detail < 0.85 ? detail * 0.9 : detail), fitted = fitting(s, BUILDS.soulcaller), bn = bone(...(t >= 4 ? ['#fff6dc', '#c8b894'] as const : ['#f2e4c2', '#b8a680'] as const)), old = bone(...(t >= 4 ? ['#ece0bc', '#b0a07c'] as const : ['#dccda8', '#a0906e'] as const)), tr = trimMetal(t), soul = glow(soulGlow(Math.max(1, t)), 0.95);
  const cl = cloth(...ROBE[t]!), linen = cloth(...LINEN[t]!), wrap = cloth('#7d7361', '#5d5447'), lth = leather('#4a3f37', '#332c28'), mantle = tinted('#8c8c98', '#5a5a66', 0.75), cap = tinted('#bcbcc8', '#80808c', 0.85), rags = tinted('#70707c', '#4c4c58', 0.8), hem: Paint = t >= 3 ? { c: ['#7f8f8c', '#a9a68c', '#c9c19c'][t - 3]!, rough: 0.7 } : tinted('#6a6a74', '#4a4a54', 0.6);
  torso(s, cl, { chest: 0.96, waist: 0.72, hip: 0.84, gaunt: 0.85, depth: 0.96 }); neck(s, wrap);
  s.both((sd) => {
    arm(s, cl, { r: 0.92, to: 0.56 }); arm(s, wrap, { r: 0.86, from: 0.5 }); leg(s, cl, { r: 0.9, from: 0.06 }); boot(s, lth, { sole: leather('#2a2421'), shaft: 0.36, cuff: wrap, size: 0.94 });
    fist(s, old, { size: 1.06, claw: bn, clawLen: 0.035, open: (w !== 'soulstaff' && w !== 'totem') || sd > 0 ? 1 : 0 });
    if (!g.gloves) s.keep(() => bellSleeve(s, mantle, { ...(t >= 2 ? { hem } : {}), r: 0.118 + t * 0.005, drop: 0.3, wear: 0.34 - t * 0.04 }));
  });
  robe(s, rn, cl, { ...rs, wear: 0.4 - t * 0.04, folds: 1.25, n: 8, nu: 22, dark: 0.68 });
  let back!: ReturnType<typeof cape>; s.keep(() => { back = cape(s, cn, mantle, { ...coat, wear: 0.42 - t * 0.045, folds: 1.5, nu: 17, nv: 8, wrap: 0.13, ...(t >= 3 ? { hem } : {}) }); });
  // zweite, kürzere Fetzenlage über der Robe; vorn offen für die helle Bahn
  tatters(s, rn, rags, { ...rs, len: 0.5 + t * 0.015, gap: 0.42, wear: 0.46 - t * 0.04, n: 7, nu: 16, ...(t >= 2 ? { hem } : {}) });
  s.keep(() => {
  banner(s, 'front', linen, front, { w0: 0.075, w1: 0.1, point: -0.12, wear: 0.3 - t * 0.04, folds: 0.8, nu: 5, nv: 9, ...(t >= 1 ? { rune: t >= 3 ? soul : cloth('#4a443e') } : {}) });
  // aufgemalte Wirbelsäule: Rauten in Knochenweiß, je Stufe eine mehr
  for (let i = 0; i < Math.min(5, t + 1); i++) { const v = 0.34 + i * 0.125, k = 1 - i * 0.13; s.patch(back.fn, [0.5, v], [[0.5, v - 0.055 * k], [0.5 + 0.17 * k, v - 0.03], [0.5, v + 0.05 * k], [0.5 - 0.17 * k, v - 0.03]], { c: '#efe4c4', c2: '#c9bb94', raw: true }, { skin: back.skin, side: 1, lift: 0.06 }); }
  });
  // Brust: offener Brustkorb als Panzer; ab Stufe 3 glimmt die gefangene Seele dahinter
  if (g.chest) { wearShoulders(s, g.chest, fitted, 1.08); wearChest(s, g.chest, fitted, { y: 0.05, z: 0.165, k: 0.9 }); wearBack(s, g.chest, fitted, { y: 0.06, z: -0.24, k: 0.85 }); } else s.keep(() => ribPlate(s, old, { y0: sh - 0.085, n: t >= 2 ? 3 : 2, w: 0.158, d: 0.142, ...(t >= 3 ? { soul: glow(soulGlow(t), 0.8) } : {}), bind: wrap }));
  // Taille: mehrfach gewickeltes Seil, daran Knochenanhänger
  belt(s, lth, { y: hip + 0.03, r: [0.155, 0.126], h: 0.03, buckle: t >= 2 ? tr : bn });
  for (const [y, k, z] of [[0.072, 0.93, 0.012], [0.098, 0.87, -0.014]] as const) s.tube(Array.from({ length: 13 }, (_, i): V3 => { const a = (i / 12) * 2 * PI; return [Math.sin(a) * 0.142 * k, hip + y + z * Math.cos(a), Math.cos(a) * 0.12 * k]; }), 0.0115, wrap, { skin: ['hips', 'spine'], seg: 5, steps: 16, noOcc: true });
  const hung = [[-0.62, 0.09, 0], [0.7, 0.07, 1], [-0.98, 0.05, 2], [1.02, 0.12, 0]] as const; s.keep(() => { for (const [a, l, kind] of hung.slice(0, 1 + Math.min(3, t))) s.at([Math.sin(a) * 0.215, hip + 0.02, Math.cos(a) * 0.205], [-0.24, a, 0], 1, () => charm(s, t >= 4 ? bn : old, lth, l, kind, 'hips')); });
  // Schultern: rechts gebrochenes Schulterblatt, links nur Tuch, ab Stufe 4 mit Fetzenlagen und einem einzelnen Dorn
  cowl(s, cap, { w: 1.12, h: 0.1, drop: 0.24, ...(t >= 2 ? { edge: hem } : {}) });
  if (g.helm) wearCrest(s, g.helm, fitted, { k: 1.38, y: 0.02, z: -0.02, tilt: -0.1 }); if (g.gloves) wearGloves(s, g.gloves, fitted, 1.05); if (g.legs) wearLegs(s, g.legs, fitted, 1.3); if (g.boots) wearBoots(s, g.boots, fitted, 1); if (g.offhand) stow(s, g.offhand, fitted, { hip: [0.27, hip + 0.03, 0.08], back: -0.2, hang: 0.75 });
  s.keep(() => {
  if (t >= 2 && !g.chest) s.right(() => scapula(s, old, t >= 3 ? tr : bn, 0.98 + t * 0.035));
  if (t >= 4 && !g.chest) thornRag(s, cap, mantle, old, wrap, { k: 0.95 + (t - 4) * 0.12, hem, second: t >= 5 });
  });
  // Kopf: Schattenkern, Kapuze, Maske
  s.ball([0, hd[1] + H * 0.44, hd[2] - 0.01], [H * 0.36, H * 0.48, H * 0.4], HOLLOW, { skin: 'head', seg: 9, rows: 6 });
  ragHood(s, cap, t >= 2 ? hem : mantle, t >= 2 ? tr : bn);
  boneMask(s, [0, hd[1] + H * 0.4, hd[2] + H * 0.47], 1.45, [-0.26, 0, 0.04], bn, 'head', { eyes: soul, broken: t < 3, ...(t >= 4 ? { veins: soul } : {}) });
  // Rücken: Wirbel und Rippenfächer
  s.keep(() => {
  spineRidge(s, old, 2 /* tiefer läge der Umhang über ihnen, nur Splitter sähen heraus */, sh - 0.02, -0.195); const fan = FAN[t]!, fo = { bind: t >= 3 ? tr : wrap, ...(t >= 5 ? { ring: soul } : {}), ...(t >= 5 ? { tip: tr } : {}), r: 0.074 + t * 0.002 };
  s.at(root, [-0.4, 0, 0], 1, () => { fanHalf(s, fan.L, 'x_fanL', bn, fo); });
  s.right(() => s.at(root, [-0.4, 0, 0], 1, () => fanHalf(s, fan.R, 'x_fanR', bn, fo)));
  for (let i = 0; i < 3; i++) soulLight(s, 'x_soul' + i, SOULS[i]![1] * (1 + t * 0.03), SOUL, [1, -1, 0.6][i]!);
  });

  let style: StyleId = 'staff', tip = 0.74;
  if (w === 'totem') { style = 'totem'; s.weapon('R', (k) => { if (g.weapon) { s.at([0, 0, 0], [0, 0, 0], [1.2, 1, 1.2], () => wield(s, k, g.weapon!, g.weapon!.look.main, [0, PI / 2, 0], 1.08)); tip = 0.66; } else s.at([0, 0, 0], [0, 0, 0], [1.25, 1, 1.25], () => { tip = totem(s, k, wt, rags); }); }); }
  else if (w === 'cursedbook') { style = 'focus'; s.at(rig.at('x_book'), [-0.62, 0, 0], 1.06 + wt * 0.02, () => (g.weapon ? wield(s, 'x_book', g.weapon, g.weapon.look.main, [-PI / 2, 0, 0]) : s.keep(() => cursedBook(s, 'x_book', wt)))); s.weapon('R', (k) => { tip = boneWand(s, k, wt); }); }
  else s.weapon('R', (k) => { if (g.weapon) { s.at([0, 0, 0], [0, 0, 0], [1.3, 1, 1.3], () => wield(s, k, g.weapon!, g.weapon!.look.main, [0, PI / 2, 0], 1.08)); tip = 0.96; } else s.at([0, 0, 0], [0, 0, 0], [1.3, 1, 1.7], () => { tip = soulstaff(s, k, wt, rags); }); });
  const id = { hang: rig.id('x_hang'), fanL: rig.id('x_fanL'), fanR: rig.id('x_fanR'), soul: rig.id('x_soul0'), book: rig.has('x_book') ? rig.id('x_book') : -1, lay: style === 'staff' ? 2.3 : 0 };
  const hand: StanceOverride = style === 'staff' ? { R: [-0.74, -0.18, 0.42], dR: [-0.2, 0.82, -0.52] } : style === 'focus' ? { L: [0.14, -0.4, 0.62], dL: [0.1, 0.05, 1], R: [-0.42, -0.78, 0.44] } : { R: [-0.66, -0.48, 0.5], dR: [-0.5, 0.84, -0.12] };
  return { key: `soulcaller|${w}|${t}|${wt}`, dye: { '#6c6a78': ROBE[t]![0], '#4a4a58': ROBE[t]![1] }, geometry: s.finish(), rig, capsules: bipedCaps(rig, 0.12), style, height: 1.95, size: 1.1, tip: [0, 0, tip], clips: w === 'soulstaff' ? PROPPED : w === 'totem' ? TOTEM : BOOK, stance: { ...STANCE, ...hand }, gait: { swing: 0.55, swingR: w === 'soulstaff' ? 0.1 : w === 'cursedbook' ? 0.2 : 0.4, sway: 1.35, bob: 0.55, lift: 0.7, stride: 0.95, lean: 0.8 }, opts: { handL: w === 'cursedbook' ? 'up' : 'grip', wide: -0.005, reach: tip + (style === 'staff' ? 0.9 : style === 'totem' ? 0.14 : 0) }, extra: (x) => haunt(x, id) };
}
const glide = gliding(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
const CASTS = new Set(['cast', 'castUp', 'castGround', 'channel', 'summon', 'shout', 'heavy', 'attack1', 'attack2', 'attack3']);
/** Fächer atmet und spreizt sich beim Zaubern, die drei Seelen treiben träge um den Leib und fahren beim Wirken nach vorn. */
function haunt(x: ExtraCtx, id: { fanL: number; fanR: number; soul: number; book: number; hang: number; /** Drehung des liegenden Stabs, damit der Käfig oben bleibt */ lay: number }) {
  const { S, t: T } = x, act = glide(x, 'act', CASTS.has(x.clip) ? Math.max(0, 1 - Math.abs(x.u - 1.3) / 0.8) : 0, 9), fold = x.clip === 'dodge' || x.clip === 'downed' || x.clip === 'death' ? Math.min(1, x.u * 6) : 0;
  const roll = glide(x, 'roll', x.clip === 'dodge' ? Math.max(0, Math.min(1, x.u * 7, (1 - x.u) * 5)) : 0, 18); // in der Rolle ziehen sich Fächer und Seelen zusammen
  S.s[id.fanL]! *= 1 - 0.55 * roll; S.s[id.fanR]! *= 1 - 0.55 * roll;
  const open = 0.03 * Math.sin(T * 1.5) + 0.16 * act - 0.3 * fold - 0.05 * x.speed, back = 0.1 * act + 0.12 * x.speed;
  S.q[id.fanL]!.multiply(q.setFromAxisAngle(Z, -open)).multiply(q.setFromAxisAngle(X, -back)); S.q[id.fanR]!.multiply(q.setFromAxisAngle(Z, open + 0.02 * Math.sin(T * 1.5 + 1))).multiply(q.setFromAxisAngle(X, -back));
  const lie = x.clip === 'dodge' ? 0 : x.clip === 'slam' ? Math.max(0, Math.min(1, (x.u - 0.6) * 3, (2.8 - x.u) * 2)) : fold; if (id.lay && lie) S.q[B.wpnR]!.multiply(q.setFromAxisAngle(Z, id.lay * lie));
  if (id.book >= 0) S.p[id.book]!.y += 0.018 * Math.sin(T * 2.1) + 0.04 * act;
  S.q[id.hang]!.slerp(S.q[B.hips]!, 0.85); // Mantel hängt lotrecht statt dem gebeugten Rücken zu folgen
  const c = S.p[B.chest]!, gone = x.clip === 'death' ? Math.max(0, 1 - x.u * 1.4) : 1, turn = q2.setFromAxisAngle(Y, x.lag);
  for (let i = 0; i < 3; i++) { const [p, k] = SOULS[i]!, b = id.soul + i, w = T * (0.8 + i * 0.17) + i * 2.1, pull = act * (0.6 - i * 0.12);
    S.p[b]!.set(lerp(p[0], p[0] * 0.55, Math.max(pull, roll)) + 0.07 * Math.sin(w), p[1] * (1 - 0.7 * roll) + 0.06 * Math.sin(w * 1.7) - 0.22 * pull + (1 - gone) * 0.8, p[2] + 0.07 * Math.cos(w * 0.9) + 0.75 * pull - 0.22 * x.speed).applyQuaternion(turn).add(c);
    S.q[b]!.copy(turn).multiply(q.setFromAxisAngle(X, -0.9 * x.speed)).multiply(q.setFromAxisAngle(Y, T * 0.7 + k)); S.s[b] = gone * (1 + 0.35 * act) * (1 - 0.6 * roll); }
}
export const SOULCALLER: Record<string, Builder> = { soulcaller };
