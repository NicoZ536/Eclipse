/** Begleiter, erster Teil: Aldric (alter Schildträger) und Renn (Jäger); Ilvara und Seraphe in companions_b.ts. Umhangfarbe über look.tint. */
import type { Builder } from './index';
import * as THREE from 'three';
import { B, bipedRig, body, type V3 } from '../core/rig';
import { Sculpt, type Paint } from '../core/sculpt';
import type { ExtraCtx } from '../model';
import { arm, bone, boot, cloth, fist, glow, hairCap, head, leather, leg, metal, skin, strands, tinted, torso } from '../parts/body';
import { belt, cape, capeChains, cowl, cuirass, fur, gauntlet, greave, pauldron, skirtChains, strap, tassets, vambrace } from '../parts/gear';
import { gorget } from '../parts/helms';
import { TIER_GLOW, sword } from '../parts/weapons';
import { PI, banner, bannerChain, robe } from './soulcaller_parts';
import { beard, faceSkin, hat, hipPetals, longbow, quiver, roundShield, sweptHair } from './companions_parts';
import { ilvara, keyOf, seraphe } from './companions_b';

/** Metallkante je Rüstungsstufe */
const edge = (t: number) => metal(['#8d8674', '#a19880', '#b3a887', '#bda565', '#d3ab58', '#e0c98a'][t]!, undefined, { rough: 0.35, metal: 0.7 });

/** Bärenschädel mit Fell auf der linken Schulter, Schnauze nach vorn außen. */
function bearHead(s: Sculpt, pelt: Paint, tip: Paint) {
  const p = s.rig.at('armL'), sk = 'shL'; s.at([p[0] - 0.01, p[1] + 0.13, 0.05], [0.42, 0.42, -0.12], 1, () => {
    s.loft([{ p: [0, 0.0, -0.1], r: [0.06, 0.05] }, { p: [0, 0.012, -0.03], r: [0.092, 0.075] }, { p: [0, 0.008, 0.05], r: [0.084, 0.066] }, { p: [0, -0.014, 0.12], r: [0.046, 0.042] }, { p: [0, -0.022, 0.18], r: [0.036, 0.032], n: 2.6 }, { p: [0, -0.02, 0.195], r: [0.02, 0.018] }], pelt, { skin: sk, seg: 9, crease: 50, caps: true });
    s.both2(() => { s.ball([0.066, 0.07, -0.02], [0.03, 0.034, 0.016], tip, { skin: sk, seg: 7, rows: 4 }); s.ball([0.038, 0.03, 0.098], [0.011, 0.009, 0.012], { c: '#1d1620', raw: true, ao: false }, { skin: sk, seg: 5, rows: 3, noOcc: true }); s.horn([[0.024, -0.036, 0.16], [0.026, -0.062, 0.168], [0.022, -0.082, 0.16]], 0.008, bone(), { skin: sk, seg: 4, steps: 2 }); });
    s.ball([0, -0.012, 0.196], [0.018, 0.013, 0.012], { c: '#2a2028', raw: true }, { skin: sk, seg: 6, rows: 3 });
  });
}

/** Aldric: breiter, vom Alter gebeugter Block unter einem Bärenfell (Großform), großer gevierter Rundschild in Ocker, eisgrauer Bart, brünierter Stahl. */
const aldric: Builder = (look, detail) => {
  const t = look.armorTier, wt = look.weaponTier, rig = bipedRig(body({ shW: 0.232, hipW: 0.118, neckH: 0.212, head: 0.246, armU: 0.29, armL: 0.268, legU: 0.415, legL: 0.41 })), hip = rig.body.hipH;
  const shape = { y1: 0.34, w0: 0.25, w1: 0.42, z0: -0.2, z1: -0.36, cols: 3, segs: 4 }, cn = capeChains(rig, shape), front: V3[] = [[0, hip + 0.05, 0.155], [0, hip - 0.15, 0.19], [0, hip - 0.32, 0.205], [0, hip - 0.48, 0.21]]; bannerChain(rig, 'rock', 'hips', front, [0, 0, 1], { pad: 0.06, stiff: 0.08 });
  const s = new Sculpt(rig, detail), st = metal('#6e5f50', '#45392f', { metal: 0.4, noise: 0.25 }), worn = metal('#86745f', '#5b4b3c', { metal: 0.35, noise: 0.35 }), tr = edge(t), mail = metal('#5a5048', '#3d352f', { noise: 0.45, rough: 0.7 }), lth = leather('#5b4231', '#3e2d22'), tab = tinted('#a6a6b2', '#62626f'), pale: Paint = cloth('#cfc6ae', '#ab9f86'), pelt = cloth('#6a4f37', '#8d7050', { noise: 0.35, stipple: true }), tipFur = cloth('#8a6b4a', '#b99a70', { noise: 0.35, stipple: true }), flesh = skin('#bd957e', '#9c7561'), grey = cloth('#dedbd2', '#a29e9a', { noise: 0.15 });
  torso(s, mail, { chest: 1.02, waist: 1.14, depth: 1.08, belly: 0.4 });
  s.both((sd) => {
    arm(s, mail, { r: 1.14, muscle: 1.1 }); leg(s, lth, { r: 1.16 }); fist(s, lth, { size: 1.14 }); boot(s, lth, { sole: leather('#2b211b'), shaft: 0.5, size: 1.2, cuff: pale });
    if (sd < 0) gauntlet(s, st, { trim: tr, k: 1.14 }); vambrace(s, sd < 0 ? st : lth, { trim: tr, k: 1.16, elbow: sd < 0 }); greave(s, worn, { trim: tr, k: 1.16, thigh: false });
  });
  cuirass(s, st, { trim: tr, k: 1.04, depth: 1.18, belly: false, back: false }); tassets(s, worn, { trim: tr, len: 0.25, k: 1.16 });
  // breiter Gurt, daran links das Horn der alten Wache
  belt(s, lth, { buckle: tr, pouch: leather('#6b513c', '#49382b'), pouches: 1, r: [0.172, 0.15], h: 0.04 }); s.horn([[-0.2, hip + 0.02, -0.05], [-0.25, hip - 0.1, -0.03], [-0.22, hip - 0.2, 0.05], [-0.15, hip - 0.22, 0.13]], 0.042, bone(), { skin: 'hips', seg: 7, steps: 8, ribs: 0.05, tip: 0.3 });
  // Schwertseite trägt die schwere Platte, die Schildseite nur Pelz und Tuch
  s.right(() => pauldron(s, st, { trim: tr, size: 1.42 + t * 0.02, layers: 4, flare: 0.36, cap: worn })); pauldron(s, lth, { trim: tr, size: 1.04, layers: 1, flare: 0.14 }); // Rücken und linke Schulter liegen unter dem Fell: sparsam gebaut
  gorget(s, st, { trim: tr, k: 1.12 }); // Bärenfell: schwerer Zottelkranz über beiden Schultern, dahinter das Fell mit zerklüftetem Rand; der Schädel ruht auf der Schildschulter
  fur(s, tipFur, { n: 18, len: 0.23, r: 1.62, y: rig.at('neck')[1] - 0.02, rows: 3, thick: 1.5 }); bearHead(s, pelt, tipFur);
  cape(s, cn, pelt, { ...shape, hem: tipFur, wear: 0.42, folds: 1.5, nv: 8, nu: 17 }); banner(s, 'rock', tab, front, { w0: 0.12, w1: 0.13, hem: pale, edge: pale, wear: 0.1, folds: 0.5, nu: 5, nv: 6 });
  head(s, faceSkin('#bd937a', '#a07864'), { neck: flesh, age: 1, browRidge: 1.5, brow: { c: '#e4e0d6' }, nose: 1.35, jaw: 1.1, cheek: 1.2, eyes: { c: '#274a6e', ao: false, raw: true } }); hairCap(s, grey, { r: 1.03, front: -0.34, back: 0.75 }); sweptHair(s, grey, lth); beard(s, grey, 0.32);
  const c = rig.at('head'), H = rig.body.head; s.both(() => s.horn([[H * 0.03, c[1] + H * 0.585, c[2] + H * 0.47], [H * 0.12, c[1] + H * 0.62, c[2] + H * 0.46], [H * 0.25, c[1] + H * 0.57, c[2] + H * 0.37]], 0.014, grey, { skin: 'head', seg: 5, steps: 3, taper: 1.6, noOcc: true })); // buschige Brauen
  let tip = 1; s.weapon('R', (k) => { tip = sword(s, k, wt, { len: 0.84, w: 0.056 }); });
  s.held('L', (k) => roundShield(s, k, 0.4 + wt * 0.004, tinted('#a2a2b0', '#7c7c8a', 0.85), pale, metal('#8b93a2', '#666d7b', { metal: 0.7 })));
  return { key: keyOf('c_guardian', look), geometry: s.finish(), rig, style: 'shield', tint: '#b8803a', height: 1.85, size: 1.02, tip: [0, 0, tip], gait: { swingR: 0.35, swing: 0.25, sway: 1.15, bob: 1.2, lift: 0.8, stride: 0.92 }, stance: { spine: [0.13, 0.08, 0], chest: [0.12, 0.12, 0], head: [-0.16, 0, 0], L: [0.26, -0.42, 0.56], dL: [0.5, 0.5, 0.72] }, opts: { handL: 'up', wide: 0.04 } };
};

/** Renn: drahtiger Waldläufer; spitzer Hut mit hochgeschlagener Krempe, Köcher über der rechten Schulter, mannshoher Bogen. */
const renn: Builder = (look, detail) => {
  const t = look.armorTier, wt = look.weaponTier, rig = bipedRig(body({ shW: 0.192, hipW: 0.1, head: 0.23, armU: 0.292, armL: 0.27, legU: 0.46, legL: 0.45 })), hip = rig.body.hipH;
  const shape = { y1: 0.6, w0: 0.17, w1: 0.28, z0: -0.15, z1: -0.27, cols: 3, segs: 3 }, cn = capeChains(rig, shape), sk = { y1: hip - 0.27, r0: [0.15, 0.12] as [number, number], r1: [0.215, 0.195] as [number, number], n: 6, segs: 2, name: 'tun' }, tn = skirtChains(rig, { ...sk, pad: 0.05, stiff: 0.12 });
  { const p = rig.at('wpnL'), r = rig.at('wpnR'); rig.bone('x_nock', 'wpnL', [p[0], p[1] + 0.12, p[2]]); rig.bone('x_arrow', 'wpnR', r); }
  const s = new Sculpt(rig, detail), tr = edge(Math.min(t, 3)), green = cloth('#50593f', '#69724f'), jerkin = leather('#6e4e35', '#4c3524'), dark = leather('#5a4333', '#3f2f25'), trous = cloth('#7f7460', '#5f5648'), shirt = cloth('#d6caa8', '#a89b7c'), tab = tinted('#a6a49c', '#63615c', 0.8), flesh = skin('#c99b7d', '#a5785c'), hair = cloth('#7a5638', '#56402b'), f1 = cloth('#efe6cd', '#c9b98f', { noise: 0.05 }), f2 = cloth('#c39a4e', '#8b7a45', { noise: 0.05 });
  torso(s, green, { chest: 0.98, waist: 0.92 });
  s.both((sd) => { arm(s, shirt, { r: 1.04, sleeve: 0.35, to: 0.58 }); arm(s, shirt, { r: 0.94, from: 0.5 }); leg(s, trous, { r: 1.02, baggy: 0.08 }); fist(s, sd > 0 ? flesh : dark, { size: 1.02 }); boot(s, dark, { sole: leather('#2c221b'), shaft: 0.74, cuff: jerkin, size: 1.04 }); vambrace(s, sd > 0 ? jerkin : dark, { trim: tr, k: sd > 0 ? 1.18 : 0.95, elbow: false }); });
  robe(s, tn, green, { ...sk, hem: jerkin, wear: 0.16, folds: 1.1, n: 8, nu: 24, dark: 0.7 }); hipPetals(s, [jerkin, leather('#8f6f4c', '#6a4d35')], tn, { n: 7, len: 0.2, w: 0.062, r: [0.16, 0.13] });
  cuirass(s, jerkin, { trim: leather('#a98a62'), k: 0.99, depth: 1.02, belly: true, ridge: 0.3 });
  belt(s, dark, { buckle: tr, pouch: leather('#7a5f43', '#57422f'), pouches: 2, r: [0.164, 0.134] }); strap(s, dark, [0.16, 1.41, 0.125], [-0.14, 1.03, 0.13], { w: 0.026, bulge: 0.075 }); strap(s, dark, [0.16, 1.41, -0.12], [-0.15, 1.03, -0.13], { w: 0.026, bulge: 0.05 });
  // Jagdmesser am Gürtel
  s.at([-0.19, hip + 0.03, 0.03], [0.25, 0, -0.12], 1, () => { s.loft([{ p: [0, -0.24, 0], r: [0.006, 0.012] }, { p: [0, -0.18, 0], r: [0.015, 0.028] }, { p: [0, 0, 0], r: [0.018, 0.034] }], dark, { skin: 'hips', seg: 6, caps: true }); s.tube([[0, 0.01, 0], [0, 0.11, 0.006]], 0.017, bone(), { skin: 'hips', seg: 6, steps: 2 }); s.gem([0, 0.0, 0], 0.028, 0.018, tr, { skin: 'hips' }); });
  // Umhang, Kapuzenkragen; die Bogenschulter bleibt frei, rechts Lederkappe
  s.right(() => pauldron(s, jerkin, { trim: leather('#a98a62'), size: 0.94 + t * 0.02, layers: 2, flare: 0.2 }));
  cape(s, cn, tab, { ...shape, hem: { c: '#8f8463', rough: 0.9 }, wear: 0.2, folds: 1.25, nv: 7, nu: 12 }); quiver(s, leather('#8a6a4a', '#5f4731'), dark, [f1, f1, f2]); cowl(s, tab, { w: 1.02, h: 0.085, drop: 0.2, edge: { c: '#8f8463' } });
  const nk = rig.at('neck'), scarf: V3[] = []; for (let k = 0; k <= 8; k++) { const a = (k / 8) * 2 * PI; scarf.push([Math.sin(a) * 0.09, nk[1] + 0.065 + 0.014 * Math.cos(a), nk[2] + Math.cos(a) * 0.088]); } s.tube(scarf, (v) => 0.034 - 0.006 * Math.sin(v * 9), f2, { skin: ['neck', 'chest'], seg: 6, steps: 12, caps: false });
  // Kopf: offenes Gesicht unter der hochgeschlagenen Krempe, Schnurr- und Kinnbart
  head(s, faceSkin('#c49672', '#a87c5c'), { neck: flesh, brow: { c: '#4a3524' }, eyes: { c: '#33502e', ao: false, raw: true }, jaw: 1.05, nose: 1.15, browRidge: 1.1 }); hairCap(s, hair, { r: 1.05, front: -0.05, back: 1.05 }); const c = rig.at('head'), H = rig.body.head;
  s.both(() => { strands(s, hair, [{ pts: [[H * 0.36, c[1] + H * 0.62, c[2] + H * 0.14], [H * 0.42, c[1] + H * 0.35, c[2] + H * 0.16], [H * 0.38, c[1] + H * 0.08, c[2] + H * 0.2]], r: 0.024 }, { pts: [[H * 0.3, c[1] + H * 0.5, c[2] - H * 0.32], [H * 0.36, c[1] + H * 0.12, c[2] - H * 0.42], [H * 0.3, c[1] - H * 0.12, c[2] - H * 0.5]], r: 0.034 }]); s.horn([[0.004, c[1] + H * 0.265, c[2] + H * 0.45], [0.03, c[1] + H * 0.245, c[2] + H * 0.43], [0.056, c[1] + H * 0.18, c[2] + H * 0.36]], 0.013, hair, { skin: 'head', seg: 4, steps: 3 }); });
  s.horn([[0, c[1] + H * 0.06, c[2] + H * 0.36], [0, c[1] - H * 0.1, c[2] + H * 0.41], [0, c[1] - H * 0.26, c[2] + H * 0.36]], 0.03, hair, { skin: 'head', seg: 5, steps: 3 });
  hat(s, leather('#65654f', '#484838'), dark, leather('#a98a62'), f1);
  s.weapon('L', (k) => longbow(s, k, wt, 'x_nock', tab));
  // Pfeil in der Zughand: nur beim Spannen sichtbar
  s.at(rig.at('x_arrow'), [PI / 2, 0, 0], 1, () => { const o = { skin: 'x_arrow', noOcc: true }; s.tube([[0, 0, 0], [0, 0.72, 0]], 0.009, bone('#c9b48a'), { ...o, seg: 4, steps: 1 }); s.blade([{ y: 0.7, w: 0.004 }, { y: 0.72, w: 0.028 }, { y: 0.84, w: 0.001 }], metal('#9aa4b4'), wt >= 2 ? glow(TIER_GLOW[wt]!, 0.7) : metal('#dfe6f2'), o); s.both2(() => s.blade([{ y: 0.02, w: 0.004, x: 0.004 }, { y: 0.05, w: 0.018, x: 0.018 }, { y: 0.14, w: 0.003, x: 0.004 }], f1, f1, { ...o, line: false })); });
  const nock = rig.id('x_nock'), arrow = rig.id('x_arrow');
  return { key: keyOf('c_hunter', look), geometry: s.finish(), rig, style: 'bow', tint: '#6a864a', height: 1.95, gait: { swing: 0.25, swingR: 0.9, sway: 0.9, bob: 1 }, stance: { spine: [0.08, 0.1, 0], head: [-0.08, 0, 0], L: [0.42, -0.6, 0.42], dL: [0.2, 0.9, 0.36] }, opts: { wide: 0.02 }, extra: (x) => drawBow(x, nock, arrow) };
};
const va = new THREE.Vector3(), vb = new THREE.Vector3(), FWD = new THREE.Vector3(0, 0, 1), BOWS = new Set(['bow', 'attack1', 'attack2', 'attack3', 'heavy', 'cast']);
/** Sehne und Pfeil folgen der Zughand, beim Lösen schnellt die Sehne zurück. */
function drawBow(x: ExtraCtx, nock: number, arrow: number) {
  const S = x.S, on = BOWS.has(x.clip) && x.u > 0.27 && x.u < 1.03; S.s[arrow] = on ? S.s[B.wpnR]! : 0.0001;
  if (!on) { if (BOWS.has(x.clip) && x.u >= 1.03 && x.u < 1.5) S.p[nock]!.add(va.set(0, 0.02 * Math.sin(x.u * 90) * (1.5 - x.u), 0).applyQuaternion(S.q[B.wpnL]!)); return; }
  va.copy(S.p[B.wpnR]!); S.p[nock]!.lerp(va, Math.min(1, (x.u - 0.27) * 8)); va.copy(S.p[nock]!); S.p[arrow]!.copy(va); vb.copy(S.p[B.wpnL]!).sub(va).normalize(); S.q[arrow]!.setFromUnitVectors(FWD, vb);
}
export const COMPANIONS: Record<string, Builder> = { c_guardian: aldric, c_arcanist: ilvara, c_hunter: renn, c_healer: seraphe };
