/** Einstellung 6: vier Mächte, vier kurze Bilder. In jedem glimmt ein Splitter. */
import * as THREE from 'three';
import { noise3 } from '../../core/noise';
import { THEMES, type Theme } from '../../environment/theme';
import { SURF } from '../../geo/Geo';
import { box, ico, lathe, tube } from '../../geo/Part';
import { B } from '../../figures/core/rig';
import { C } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { act, breathe, sample, tremble } from '../act';
import { DEEP, GATE, GLADE, THRONE } from '../moods';
import { around, Touch } from '../cast/touch';
import type { Puppet, Role } from '../puppet';
import type { FilmStage, Mood } from '../stage';
import { kit, mix, named, PI, rng, SetBase, smooth, TAU, type Shot } from './common';
import { newPose, type Pose } from '../../figures/anim/pose';

type Kind = 'glade' | 'gate' | 'deep' | 'throne';
const tmp = newPose();
/** Wächter: Schwert ruht vor ihm, er hebt es vors Gesicht */
const SALUTE = act({ hip: [0, -0.04, 0], hipR: [0, -0.1, 0], spine: [0.08, 0, 0], chest: [0.1, 0.05, 0], head: [0.3, 0, 0], R: [0.3, -0.56, 0.6], dR: [0.02, -1, 0.1], L: [-0.28, -0.5, 0.62], dL: [0, -1, 0.1], two: 1, fR: [-0.1, 0, -0.08, 0, -0.2], fL: [0.12, 0, 0.12, 0, 0.2] }, [
  { t: 0 }, { t: 0.5, head: [0.34, 0, 0], spine: [0.12, 0, 0], hip: [0, -0.07, 0] }, { t: 1.15, R: [0.22, -0.3, 0.72], dR: [0.1, -0.35, 0.95], head: [0.12, 0, 0] }, { t: 1.7, R: [-0.16, -0.4, 0.66], dR: [-0.42, 0.84, 0.35], chest: [-0.06, -0.06, 0], spine: [-0.02, 0, 0], head: [-0.04, 0.04, 0], hip: [0, 0, 0] }, { t: 1.95, R: [-0.2, -0.38, 0.6], dR: [-0.5, 0.86, 0.16] }, { t: 2.9, R: [-0.2, -0.4, 0.6], dR: [-0.5, 0.86, 0.18], head: [-0.06, 0.05, 0] }]);
/** Karhaz auf dem Thron: Die Linke hält den aufgestellten Hammer, die Rechte hebt den Splitter vor die Brust und schließt sich */
const SEAT = act({ hip: [0, -0.36, -0.02], hipR: [-0.06, 0, 0], spine: [0.1, 0, 0], chest: [0.12, 0.05, 0.03], head: [0.24, 0.05, 0.03], R: [-0.2, -0.62, 0.5], dR: [0, -0.1, 1], L: [0.5, -0.3, 0.62], dL: [0, -1, 0], fR: [-0.12, 0, 0.42, 0, -0.2], fL: [0.12, 0, 0.36, 0, 0.2] }, [
  { t: 0 }, { t: 0.8, R: [-0.08, -0.5, 0.62], dR: [0.3, 0.3, 0.9] }, { t: 1.4, R: [0.2, -0.22, 0.72], dR: [0.6, 0.6, 0.4], head: [0.16, -0.12, 0.02], chest: [0.08, 0.1, 0.02] }, { t: 1.68, R: [0.2, -0.19, 0.72] }, { t: 1.8, R: [0.2, -0.27, 0.66], dR: [0.7, 0.6, 0.2], chest: [0.12, 0.12, 0.03] }, { t: 2.4, head: [-0.02, 0, 0], R: [0.2, -0.29, 0.64] }, { t: 3.3, head: [-0.06, 0.03, 0] }]);

/** Sein Hammer steht aufrecht neben ihm, das Stielende FOOT auf dem Podest, der Kopf oben (TOP); die Linke greift den Stiel in der Höhe des Punktes GRIP. 0,555 m sind es vom Stielende bis zur Mitte des Griffleders */
const FOOT = new THREE.Vector3(0.74, 0.5, 0.26), TOP = new THREE.Vector3(1.1, 2.33, 0.02), UP = TOP.clone().sub(FOOT).normalize(), GRIP = FOOT.clone().addScaledVector(UP, 0.72), MIDDLE = FOOT.clone().addScaledVector(UP, 0.555);
/** Die Schlagfläche weist zu ihm und halb nach vorn, der Dorn nach außen */
const SIDE = new THREE.Vector3(0.8, 0, -0.6).cross(UP).normalize(), STAND = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(SIDE, UP.clone().cross(SIDE), UP));
const HOLD = around('L', GRIP.toArray(), UP.toArray(), [0.35, -0.2, 0.9]);

export class LairSet extends SetBase {
  private hammer = new Touch(() => (this.kind === 'throne' ? { L: HOLD } : {}));
  private boss!: Puppet; private e = new THREE.Vector3(); constructor(st: FilmStage, private kind: Kind, private look: Mood) { super(st); }
  static *build(st: FilmStage, kind: Kind): Steps<LairSet> { const s = new LairSet(st, kind, { glade: GLADE, gate: GATE, deep: DEEP, throne: THRONE }[kind]); yield* s[kind](); return s; }
  private floor(t: Theme, c: string, lo: string, amp = 0.35) { this.st.mesh(this.st.land((x, z) => (noise3(x * 0.3, 1, z * 0.3, 3) - 0.5) * amp * smooth(1.5, 4, Math.hypot(x, z)) + (noise3(x * 1.4, 2, z * 1.4, 4) - 0.5) * 0.06, -16, 16, -20, 10, 46, 42, { c, lo, vary: 0.1, surf: SURF.stone }), this.group, false); void t; }
  private *glade(): Steps {
    const { st } = this, T = THEMES.woods, r = rng(3); this.floor(T, '#6f7a5c', '#2c3a34', 0.5); yield;
    for (const [k, v, x, z, a, q] of [['tree_twisted', 0, -3.6, -3.2, 0.4, 1.7], ['tree_twisted', 1, 4.6, -4.4, 2, 1.8], ['tree_dead', 0, -6.5, -6.5, 1, 1.9], ['tree_dead', 1, 1.6, -8.5, 2, 2.1], ['tree_pine', 0, 7.6, -9, 0, 1.7], ['tree_pine', 1, -10, -9, 1, 1.8], ['tree_dead', 0, 10, -5, 3, 1.8], ['fern', 0, 2.4, 1.8, 0, 1.2], ['fern', 1, -1.8, 1.6, 1, 1.2], ['fern', 0, 3.6, -0.6, 2, 1.4], ['log', 0, -3.4, 0.6, 0.6, 1.1], ['rock_large', 0, 5.6, -1.4, 0, 0.7], ['mushroom_glow', 0, -2.6, -0.8, 0, 1], ['roots', 0, 1.6, -2.6, 1, 1.3]] as const) { this.prop(k, v, x, -0.08, z, a, q, T); yield; } void r;
    this.boss = this.puppet(yield* named('hollow_stag', 1), { soft: 0, play: (P, t) => { const k = smooth(0.35, 1.5, t), b = Math.sin(t * 1.9); P[C.chest + 1]! += mix(-0.5, 0.42, k); P[C.head + 1]! += mix(-0.45, 0.55, k); P[C.chest]! += mix(0.55, -0.12, smooth(0.1, 1.2, t)) + 0.03 * b; P[C.head]! += mix(0.3, 0.02, k); P[C.head + 2]! += 0.12 * Math.sin(k * PI); P[C.hip + 1]! += 0.01 * b; } }); this.boss.at(-0.2, 0, -0.4, 0.62); st.reach(0, 1, 0, 6);
  }
  private *gate(): Steps {
    const T = THEMES.valtheris, k = kit(T, 9), g = k.g, stone = k.stone({ topAmt: 0.4 }); this.floor(T, '#8a8496', '#3c364c', 0.12); yield;
    // Torbogen mit Fallgitter, violetter Himmel dahinter
    for (const x of [-3.1, 3.1]) { k.masonry(2.2, 7.4, 1.6, stone, { x, z: -4, bh: 0.6, bw: 1.0 }); g.add(box(2.6, 0.5, 2, 0.1).move(x, 4.4, -4), stone); } for (let i = 0; i < 13; i++) { const a = (i / 12) * PI; g.add(box(0.62, 0.66, 1.5, 0.06).rotZ(a - PI / 2).move(Math.cos(a) * 2.1, 4.8 + Math.sin(a) * 2.1, -4), stone); } k.masonry(9, 1.6, 1.4, stone, { y: 7.1, z: -4, bh: 0.55, bw: 1.0, top: (x) => 1.2 + 0.5 * Math.sin(x * 2.3) }); yield;
    for (let i = 0; i < 6; i++) g.add(box(0.09, 3.0, 0.09).move(-1.6 + i * 0.64, 4.2 - (i % 3) * 0.12, -4.1), k.metal()); g.add(box(3.6, 0.1, 0.1).move(0, 4.8, -4.1), k.metal()); for (const x of [-7, 7.4]) k.masonry(6, 5, 1.2, stone, { x, z: -4.4, bh: 0.6, bw: 1.0, top: (q) => 4 + Math.sin(q * 1.3 + x) * 0.8 }); this.st.mesh(g, this.group); yield;
    for (const [kd, v, x, z, a, q] of [['banner_torn', 0, -2.9, -2.8, 0, 1.3], ['banner_torn', 1, 2.9, -2.8, 0, 1.3], ['brazier', 0, 2.7, -1.6, 0, 1], ['skull_pile', 0, -2.4, 0.4, 0, 1], ['bones', 0, 1.8, 1.4, 1, 1], ['statue_broken', 0, -4.6, -1.6, 0.5, 1.2]] as const) this.prop(kd, v, x, 0, z, a, q, T); yield;
    this.boss = this.puppet(yield* named('fallen_guardian', 1), { soft: 0.5, play: (P, t) => { sample(SALUTE, t, tmp); P.set(tmp); breathe(P, t, 1.3, 0.3); tremble(P, t, 0.3); } }); this.boss.at(0, 0, 0, -0.12);
  }
  private *deep(): Steps {
    const T = THEMES.sanctum, k = kit(T, 9), g = k.g, r = rng(7), stone = k.stone({ topAmt: 0.7 }); this.floor(T, '#6c8f88', '#1e4048', 0.5); yield;
    for (const [x, z, h] of [[-3.4, -2.8, 7], [3.5, -3.2, 7], [-4.8, -7, 5], [4.9, -7.4, 7], [-2.2, -10, 7], [2.4, -10.5, 7]] as const) { const p = lathe([[0.72, 0], [0.56, 0.3], [0.44, 0.5], [0.38, h * 0.95], [0.6, h]], 12, 0.05).rotZ(Math.sin(x) * 0.05).move(x, 0, z); g.add(p, stone); } yield;
    // Tang, der in der Strömung steht, Korallen
    for (let i = 0; i < 26; i++) { const a = r.range(0, TAU), d = r.range(2, 6), x = Math.sin(a) * d, z = -Math.abs(Math.cos(a) * d) - 0.4, h = r.range(1.2, 3.2); g.add(tube([[x, 0, z], [x + 0.12, h * 0.4, z], [x - 0.1, h * 0.75, z], [x + 0.08, h, z]], [0.05, 0.08, 0.06, 0.01], 4), { ...k.leaf({ c: '#4a9a84', lo: '#184a48', sway: 0.35 }), y0: 0, y1: h }); } for (let i = 0; i < 16; i++) { const a = r.range(0, TAU), d = r.range(1.8, 5); g.add(ico(r.range(0.15, 0.4), 1).rough(0.08, 4, i).move(Math.sin(a) * d, 0.05, Math.cos(a) * d - 2), { c: i % 2 ? '#d07a6a' : '#5e9a94', lo: '#3a3a4a', surf: SURF.stone, vivid: true }); } this.st.mesh(g, this.group); yield;
    // Lichtbahnen von oben
    const b = kit(T, 2); for (let i = 0; i < 7; i++) { const x = -4 + i * 1.35 + Math.sin(i * 3) * 0.4; b.g.add(box(0.28 + (i % 3) * 0.16, 11, 0.02).taper(0, 11, 1.8, 0.5).rotZ(0.2 - i * 0.03).move(x, -0.5, -3.4 - (i % 3) * 1.4), { c: '#5fb6d0', glow: 0.16, surf: SURF.air, noAo: true }); } this.shafts = this.st.mesh(b.g, this.group, false); this.shafts.visible = false;
    this.boss = this.puppet(yield* named('drowned_oracle', 1), { soft: 0, play: (P, t) => { const k = smooth(0.5, 1.6, t); P[C.head]! += mix(0.55, -0.12, k); P[C.head + 2]! += mix(0.18, 0, k); P[C.chest]! += mix(0.2, -0.08, k); P[C.R + 1]! += 0.35 * k; P[C.L + 1]! += 0.35 * k; P[C.R]! -= 0.2 * k; P[C.L]! += 0.2 * k; }, after: (c, t) => { for (let i = 0; i < 12; i++) { const n = 'x_eye' + i; if (!c.rig.names.includes(n)) continue; const k = smooth(0.7 + i * 0.13, 0.95 + i * 0.13, t); c.S.s[c.rig.id(n)] = Math.max(0.04, k * (1 + 0.25 * Math.sin(Math.min(1, k) * PI))); } } }); this.boss.at(0, 0.25, 0, 0.05);
  }
  private shafts!: THREE.Mesh;
  private *throne(): Steps {
    const T = THEMES.ashlands, k = kit(T, 9), g = k.g, r = rng(17), stone = k.stone({ c: '#6e5e60', lo: '#2a2024', topAmt: 0.5 }), ash = k.stone({ c: '#8a7c7a', lo: '#3a2e30', topAmt: 0.8 }); this.floor(T, '#7c6c68', '#33262a', 0.5); yield;
    // Thron aus Asche und verschmolzenen Waffen
    g.add(box(2.1, 0.5, 2.0, 0.12, 2).rough(0.06, 3, 1).move(0, 0, -0.45), ash); g.add(box(1.35, 0.62, 1.0, 0.1, 2).rough(0.05, 3, 2).move(0, 0.0, -0.55), ash); g.add(box(1.5, 3.1, 0.42, 0.12, 3).taper(0, 3.1, 1, 0.62).rough(0.08, 2, 3).move(0, 0.4, -1.12), ash); for (const x of [-0.72, 0.72]) g.add(box(0.26, 0.5, 1.05, 0.08, 2).rough(0.04, 3, 4).move(x, 0.62, -0.45), ash);
    for (let i = 0; i < 19; i++) { const a = -1.25 + (i / 18) * 2.5, l = 1.5 + (i % 3) * 0.55; g.add(box(0.09, l, 0.035).taper(0, l, 1, 0.2).rotZ(-a * 0.8).rotX(-0.12 - (i % 2) * 0.1).move(Math.sin(a) * 0.7, 2.0 + Math.cos(a) * 0.6, -1.2 - (i % 2) * 0.12), k.metal({ c: i % 3 ? '#7a6e72' : '#a08048' })); } yield;
    for (const x of [-4.2, 4.2]) for (const z of [-1.5, -5, -8.5]) g.add(lathe([[0.7, 0], [0.55, 0.4], [0.48, 5.5], [0.75, 6]], 8).move(x, 0, z), stone); k.masonry(16, 8, 0.8, stone, { z: -10, bh: 0.7, bw: 1.4 }); for (let i = 0; i < 26; i++) { const x = r.range(-4, 4), z = r.range(-8, 3); if (Math.abs(x) < 1.4 && z > -2) continue; g.add(box(r.range(0.5, 1.6), 0.03, 0.07).rotY(r.range(0, 3)).move(x, 0.03, z), k.glow('#ff6a1c', 1, { flicker: true })); } k.sparks(40, 0, 0.1, -1.6, { r: 3, h: 4, s: 0.022 }); this.st.mesh(g, this.group); yield;
    for (const [kd, v, x, z, a, q] of [['brazier', 0, -2.2, -0.6, 0, 1.2], ['brazier', 1, 2.3, -0.6, 0, 1.2], ['skull_pile', 0, 1.5, 0.9, 0, 0.9], ['banner_torn', 0, -4, -3.2, 0.3, 1.4], ['banner_torn', 1, 4, -3.2, -0.3, 1.4]] as const) this.prop(kd, v, x, 0, z, a, q, T); yield;
    const tyrant: Role = { soft: 0.5, play: (P: Pose, t) => { sample(SEAT, t, tmp); P.set(tmp); breathe(P, t, 1.5, 0.26); tremble(P, t, 1.2 * smooth(1.75, 1.85, t) * smooth(3.2, 2.2, t)); },
      after: ({ S }) => { const { root } = this.boss; S.p[B.wpnR]!.copy(MIDDLE).sub(root.position).divideScalar(root.scale.x); S.q[B.wpnR]!.copy(STAND); } };
    this.boss = this.hammer.bind(this.puppet({ ...(yield* named('ash_tyrant', 1)), key: 'film_ash_tyrant' }, this.hammer.role(tyrant))); this.boss.at(0, 0.3, -0.42, 0);
  }
  enter() { this.hammer.reset(); this.boss.reset(); this.st.reach(0, 1.4, 0, 6); }
  update({ t, dt, live }: Shot) {
    const { st, e, boss, kind } = this, l = st.lampA; st.mood(this.look); boss.tick(t, dt); const f = boss.fig, puls = 0.85 + 0.15 * Math.sin(live * 2.6); let c = '#ffc75e', size = 0.8, k = 1; l.distance = 7; l.color.set('#ffc060'); l.intensity = 7 * puls; st.lampB.intensity = 0;
    // Splitter: im Geweih, in der Brust, über der Hand, in der Faust
    if (kind === 'glade') f.boneWorld(f.model.rig.id('head'), e, 0, 0.72, -0.12); else if (kind === 'gate') f.boneWorld(B.chest, e, 0, 0.12, 0.3); else if (kind === 'deep') { f.boneWorld(B.chest, e, 0, 0.02, 0.34); size = 1; } else { const q = smooth(1.55, 1.78, t); f.boneWorld(B.handR, e, 0, mix(-0.24, -0.16, q), 0.03); size = mix(0.8, 1.15, Math.exp(-Math.abs(t - 1.8) * 5)) * mix(1, 0.7, q); k = mix(1, 0.75, q); l.intensity = 14 * mix(1, 0.7, q) * puls + 14 * Math.exp(-Math.max(0, t - 1.75) * 5) * (t > 1.7 ? 1 : 0); st.lampB.color.set('#ff7a2c'); st.lampB.position.set(-1.9, 1.7, 0.5); st.lampB.distance = 9; st.lampB.intensity = 12; }
    if (kind === 'deep') { st.lampB.color.set('#8fe6ff'); st.lampB.position.set(1.6, 3.4, 2.2); st.lampB.distance = 10; st.lampB.intensity = 10; boss.root.position.y = 0.25 + 0.08 * Math.sin(live * 0.9); } if (kind === 'glade') { st.lampB.color.set('#ffd9a0'); st.lampB.position.set(2.6, 1.4, 3); st.lampB.distance = 7; st.lampB.intensity = 4; }
    l.position.copy(e); l.position.z += 0.15; st.lights.set(0, e.x, e.y, e.z, size * (0.95 + 0.05 * puls), c, k); c = '';
  }
}
