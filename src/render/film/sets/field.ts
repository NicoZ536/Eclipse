/** Einstellung 5: altes Schlachtfeld unter der schwarzen Sonne. Die Verlorenen stehen auf. */
import * as THREE from 'three';
import { noise3 } from '../../core/noise';
import { THEMES } from '../../environment/theme';
import { SURF } from '../../geo/Geo';
import { blade, box, ico, lathe } from '../../geo/Part';
import { Geo } from '../../geo/Geo';
import { B } from '../../figures/core/rig';
import { C } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { act, breathe, sample, tremble, type Act, type Hold } from '../act';
import { DAWN, FIELD } from '../moods';
import { acting, type Puppet } from '../puppet';
import type { FilmStage } from '../stage';
import { kit, named, PI, rng, SetBase, smooth, TAU, type Shot } from './common';

const ground = (x: number, z: number) => (noise3(x * 0.22, 1, z * 0.22, 8) - 0.5) * 0.9 * smooth(0.4, 5, Math.hypot(x, z - 1)) + (noise3(x * 1.3, 2, z * 1.3, 9) - 0.5) * 0.1;
const DEAD: Hold = { hip: [0, -0.06, 0], spine: [0.24, 0, 0.05], chest: [0.2, 0, -0.06], head: [0.12, 0.1, 0.22], R: [-0.12, -0.92, 0.18], L: [0.16, -0.86, 0.26], dR: [0, -0.8, 0.6], dL: [0, -0.8, 0.6], fR: [-0.05, 0, -0.08, 0, -0.2], fL: [0.06, 0, 0.1, 0, 0.15] };
/** Aufstehen: Hand sucht Halt, Ellbogen, Kopf bricht durch, Oberkörper stemmt sich hoch, ein Bein, Wanken, Blick hebt sich. Die Höhe trägt der Kanal root. */
const RISE: Act = act(DEAD, [
  { t: -0.1, root: [0, 0.1, 0, -2.1, 0], R: [-0.1, 0.92, 0.12], dR: [0, 0.5, 0.8], L: [0.1, 0.3, 0.4], head: [0.5, 0, 0], spine: [0.1, 0, 0], chest: [0.1, 0, 0] }, { t: 0.7, root: [0, 0.1, 0, -1.84, 0], R: [-0.05, 0.97, 0.1] }, { t: 1.2, root: [0, 0.12, 0, -1.8, 0], R: [-0.2, 0.9, 0.32], dR: [0, 0.1, 1] }, { t: 1.7, root: [0, 0.14, 0, -1.62, 0], R: [-0.22, 0.66, 0.6], dR: [0, -0.5, 0.8], L: [0.12, 0.9, 0.2] },
  { t: 2.5, root: [0, 0.2, 0.05, -1.12, 0], R: [-0.3, 0.1, 0.7], L: [0.3, 0.35, 0.66], dL: [0, -0.5, 0.8], head: [0.55, 0.1, 0.2], chest: [0.5, 0, 0], spine: [0.4, 0, 0] }, { t: 3.3, root: [0, 0.16, -0.04, -0.62, 0], R: [-0.36, -0.36, 0.62], L: [0.36, -0.3, 0.62], head: [0.5, 0, 0.1], hip: [0, -0.3, 0], fL: [0.08, 0.1, 0.35, -0.1, 0.1] },
  { t: 4.2, root: [0, 0, 0, -0.1, 0], hip: [0, -0.34, 0.02], spine: [0.5, 0, 0.06], chest: [0.36, 0, 0], R: [-0.2, -0.85, 0.42], L: [0.24, -0.72, 0.5], head: [0.4, 0, 0.1], fL: [0.08, 0, 0.3, 0, 0.1], fR: [-0.05, 0, -0.26, 0.5, -0.2] }, { t: 5.0, root: [0, 0, 0, 0, 0], hip: [0, -0.1, 0], spine: [0.34, 0.05, 0.1], chest: [0.3, 0, -0.08], R: [-0.14, -0.94, 0.12], L: [0.18, -0.9, 0.2], head: [0.62, 0.1, 0.2], fR: [-0.05, 0, -0.1, 0, -0.2], fL: [0.06, 0, 0.12, 0, 0.15] },
  { t: 5.6, spine: [0.2, 0, 0.04], chest: [0.16, 0, -0.06], head: [0.5, 0.05, 0.26] }, { t: 6.4, head: [-0.02, 0, 0.16], hip: [0, -0.05, 0] }, { t: 7, head: [0.0, 0.02, 0.2] }]);
/** Schlussfilm: Das Licht erreicht sie. Kopf hoch, ein Atemzug, auf die Knie, dann legen sie sich auf den Rücken und falten die Hände. */
const SLEEP: Act = act(DEAD, [
  { t: 0, head: [0.3, 0.1, 0.24] }, { t: 1.1, head: [-0.1, 0, 0.12], chest: [0.08, 0, -0.04], spine: [0.12, 0, 0.03], hip: [0, -0.04, 0] }, { t: 2.0, head: [-0.16, 0, 0.06], R: [-0.2, -0.88, 0.2], L: [0.2, -0.88, 0.2] },
  { t: 2.9, hip: [0, -0.34, 0.02], spine: [0.4, 0, 0.04], chest: [0.24, 0, 0], head: [0.2, 0, 0.08], fL: [0.08, 0, 0.3, 0, 0.1], fR: [-0.05, 0, -0.26, 0.5, -0.2], root: [0, 0, 0, 0, 0] }, { t: 3.7, root: [0, -0.3, 0, -0.04, 0], hip: [0, -0.3, 0], spine: [0.4, 0, 0], chest: [0.3, 0, 0], head: [0.36, 0, 0.06], R: [-0.36, -0.4, 0.5], L: [0.36, -0.36, 0.5], fL: [0.08, 0.06, 0.3, 0, 0.1] },
  { t: 4.7, root: [0, -1.0, 0.03, 0, 0], spine: [0.24, 0, 0], chest: [0.2, 0, 0], head: [0.3, 0, 0.04], R: [-0.3, -0.5, 0.4], L: [0.3, -0.46, 0.42], hip: [0, -0.1, 0], fR: [-0.05, 0.03, -0.1, 0.2, -0.2], fL: [0.06, 0.06, 0.2, 0, 0.1] }, { t: 5.7, root: [0, -1.52, 0, 0.09, 0], spine: [0.04, 0, 0], chest: [0.02, 0, 0], head: [0.06, 0.08, 0], hip: [0, 0, 0], R: [0.22, -0.56, 0.36], dR: [0.9, 0.2, 0.2], L: [-0.2, -0.6, 0.38], dL: [-0.9, 0.2, 0.2], fR: [-0.03, 0, 0, 0.3, -0.2], fL: [0.03, 0, 0, 0.3, 0.2] }, { t: 8, head: [0.04, 0.12, 0] }]);
interface Riser { p: Puppet; x: number; z: number; yaw: number; at: number; tilt: number; s: number }
export class FieldSet extends SetBase {
  private risen: Riser[] = []; private e = new THREE.Vector3(); private crumbs!: THREE.InstancedMesh; private o = new THREE.Object3D();
  static *build(st: FilmStage): Steps<FieldSet> {
    const s = new FieldSet(st), T = THEMES.valtheris, k = kit(T, 23), g = k.g, r = rng(41); st.mesh(st.land(ground, -22, 22, -34, 14, 70, 72, { c: '#77708a', lo: '#3c3650', top: '#8b8698', topAmt: 0.4, vary: 0.1, surf: SURF.stone }), s.group, false); yield;
    // Waffen stecken im Boden, Schilde, Helme, zerbrochene Speere
    const free = (x: number, z: number, d = 0.9) => !(Math.abs(x) < 1.1 && z > -1 && z < 12) && Math.hypot(x, z) > d;
    for (let i = 0; i < 46; i++) { const x = r.range(-13, 13), z = r.range(-20, 9), y = ground(x, z), a = r.range(0, TAU), l = r.range(-0.4, 0.4); if (!free(x, z)) continue; const m = k.metal({ c: '#8d8aa2' }), w = k.wood();
      if (i % 3 === 0) { g.add(box(0.06, 1.0, 0.02).taper(0, 1, 0.3, 1).rotZ(l).rotY(a).move(x, y - 0.25, z), m); g.add(box(0.3, 0.05, 0.06).move(0, 0.95, 0).rotZ(l).rotY(a).move(x, y - 0.25, z), m); g.add(box(0.05, 0.24, 0.05).move(0, 0.99, 0).rotZ(l).rotY(a).move(x, y - 0.25, z), w); }
      else if (i % 3 === 1) { g.add(box(0.05, 2.1, 0.05).rotZ(l * 0.8).rotY(a).move(x, y - 0.3, z), w); g.add(lathe([[0.05, 1.75], [0.08, 1.85], [0.0, 2.15]], 5).rotZ(l * 0.8).rotY(a).move(x, y - 0.3, z), m); } else { g.add(lathe([[0.42, 0], [0.36, 0.07], [0.12, 0.13], [0, 0.15]], 10).rotX(0.9 + l).rotY(a).move(x, y + 0.16, z), k.metal({ c: '#7c6a5a' })); g.add(ico(0.15, 1).scale(1, 1.1, 1.1).rotY(a).move(x + 0.6, ground(x + 0.6, z + 0.2) + 0.06, z + 0.2), m); } }
    k.debris(90, 11, k.rock({ topAmt: 0 }), 0.05, 0.2, 0, -3); s.st.mesh(g, s.group); yield;
    for (const [kind, v, x, z, a, q] of [['banner_torn', 0, -3.6, -4.5, 0.3, 1.2], ['banner_torn', 1, 4.2, -9.5, -0.4, 1.3], ['skull_pile', 0, 2.4, 3.2, 0.4, 0.9], ['bones', 0, -1.9, 5.2, 1, 1], ['bones', 1, 1.7, 7.4, 2, 1], ['tree_dead', 0, -8, -10, 0, 1.4], ['tree_dead', 1, 9, -14, 1, 1.5], ['cart', 0, 6.5, -4.5, 0.8, 1], ['rock_large', 0, -9.5, -2, 0.4, 0.8], ['skull_pile', 1, -2.6, 0.6, 2, 0.8]] as const) s.prop(kind, v, x, ground(x, z) - 0.06, z, a, q, T); yield;
    const grass = new Geo(9); for (let i = 0; i < 6; i++) { const a = i * 1.9; grass.add(blade(0.22 + (i % 3) * 0.08, 0.022, 0.8, 2).rotY(a).move(Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09), { c: '#8a86a0', lo: '#3a3650', surf: SURF.leaf, noAo: true, sway: 0.07, y0: 0, y1: 0.3 }); } const at: { x: number; y: number; z: number; r: number; s: number }[] = []; for (let i = 0; i < 700; i++) { const x = r.range(-12, 12), z = r.range(-18, 11); if (Math.hypot(x, z) > 0.5) at.push({ x, y: ground(x, z) - 0.03, z, r: i, s: r.range(0.6, 1.4) }); } st.spread(grass, s.group, at); yield;
    // Erdkrumen, die beim Durchbruch hochkommen
    const c = new Geo(4); c.add(ico(0.045, 0).rough(0.02, 9, 1), { c: '#5d566e', lo: '#2c2740', surf: SURF.stone }); s.crumbs = new THREE.InstancedMesh(st.own(c.build()), st.mat, 60); s.crumbs.frustumCulled = false; s.group.add(s.crumbs); st.own(s.crumbs);
    const near = yield* named('lost', 1), far = yield* named('lost', 0.65), lay: [number, number, number, number, number][] = [[0, 0, 0, 0, 1], [-1.5, -3.2, 0.3, 2.6, 1.05], [1.6, -4.2, -0.3, 3.4, 1.1], [-3.0, -7.2, 0.35, 2.2, 1.05], [0.3, -8.4, 0, 3.9, 1.15], [3.6, -7.6, -0.4, 2.9, 1], [-5.2, -10.5, 0.4, 3.2, 1.1], [5.6, -11.5, -0.4, 3.7, 1.1], [-1.4, -13, 0.1, 2.4, 1.1]];
    lay.forEach(([x, z, yaw, t0, q], i) => { const n = i * 1.7, p = s.puppet(i < 3 ? near : far, { soft: 0.9, scale: q, play: acting(RISE, (P, t) => { if (s.rest) return s.lieDown(P, t + n); const up = smooth(4.4, 5.4, t); breathe(P, t + n, 1.6 * up, 0.35); tremble(P, t + n, 1.6 * (1 - up) + 0.5); P[C.spine + 2]! += 0.07 * up * Math.sin(t * 1.3 + n); P[C.hip]! += 0.03 * up * Math.sin(t * 1.3 + n - 0.5); P[C.head + 2]! += 0.05 * up * Math.sin(t * 1.1 + n * 2); }) }); s.risen.push({ p, x, z, yaw, at: t0, tilt: 0, s: q }); }); return s;
  }
  /** Schlussfilm läuft */ private rest = false; private lieDown(P: Float32Array, t: number) { const me = t % 100; sample(SLEEP, this.sleepAt, P); breathe(P, me, 1 - 0.6 * smooth(4, 6, this.sleepAt), 0.25); tremble(P, me, 0.5 * smooth(2.4, 0.8, this.sleepAt)); } private sleepAt = 0;
  enter(cut: string) { this.rest = cut === 's4'; if (this.rest) { this.st.reach(0, 0, -2, 9); this.risen.forEach((r) => { r.p.root.visible = true; r.p.reset(); const x = r.x === 0 && r.z === 0 ? -1.5 : r.x, z = r.x === 0 && r.z === 0 ? 2.2 : r.z; r.p.at(x, ground(x, z), z, r.yaw + PI * 0.12); }); this.crumbs.visible = false; return; } this.crumbs.visible = true; this.st.reach(0, 0, cut === '5a' ? 0 : -4, cut === '5a' ? 2.6 : 11); this.risen.forEach((r, i) => { r.p.root.visible = cut === '5b' || i === 0; r.p.reset(); r.p.at(r.x, ground(r.x, r.z), r.z, r.yaw); if (cut === '5b' && i === 0) r.p.at(-1.35, ground(-1.35, 3.6), 3.6, 0.35); }); }
  update({ cut, t, dt }: Shot) {
    const { st } = this; if (this.rest) {
      const k = smooth(0.2, 3.2, t); st.mood(FIELD, DAWN, k); st.sky.uA.value.z = 0; st.front.value.set(-0.1, -1, -(-34 + 52 * smooth(0, 2.6, t)), 3);
      this.risen.forEach((r, i) => { this.sleepAt = Math.max(0, t - 1.5 + r.p.root.position.z * -0.05 - (i % 3) * 0.35); r.p.tick(this.sleepAt, dt); for (const g of [0, 1]) { r.p.fig.boneWorld(B.head, this.e, (g ? 1 : -1) * 0.034, 0.1, 0.1); st.lights.set(i * 2 + g, this.e.x, this.e.y, this.e.z, 0.15 * r.s, '#8dffe6', smooth(2.6, 1, this.sleepAt)); } }); return;
    }
    st.mood(FIELD); const a = cut === '5a'; this.risen.forEach((r, i) => { if (!r.p.root.visible) return; const T = a ? t + 0.1 : i === 0 ? t + 1.9 : t - r.at + 4; r.p.tick(T, dt);
      // Augen: glimmen auf, wenn der Kopf sich hebt
      const k = smooth(5.7, 6.5, T) * (a ? 0 : 1), f = r.p.fig, h = 0.2; for (const g of [0, 1]) { f.boneWorld(B.head, this.e, (g ? 1 : -1) * h * 0.17, h * 0.5, h * 0.5); st.lights.set(i * 2 + g, this.e.x, this.e.y, this.e.z, 0.15 * r.s * (0.7 + 0.5 * Math.exp(-Math.max(0, T - 6.4) * 3)), '#8dffe6', k); } });
    for (let i = 0; i < 60; i++) { const w = a ? 0 : i % 9, r = this.risen[w]!, T = a ? t - 0.02 : (w === 0 ? t + 1.9 : t - r.at + 4) - 1.6, q = T - (i % 7) * 0.12, n = i * 2.4, v = 0.5 + (i % 5) * 0.18, on = q > 0, rad = 0.07 + (i % 4) * 0.05, x = r.p.root.position.x + Math.sin(n) * (rad + v * Math.min(q, 0.7) * 0.6), z = r.p.root.position.z + Math.cos(n) * (rad + v * Math.min(q, 0.7) * 0.6), y0 = ground(x, z), y = y0 + Math.max(0.01, 1.5 * v * q * 1.6 - 4.9 * q * q); this.o.position.set(x, y, z); this.o.rotation.set(n + q * 5, n, 0); this.o.scale.setScalar(on ? 0.6 + (i % 4) * 0.35 : 0); this.o.updateMatrix(); this.crumbs.setMatrixAt(i, this.o.matrix); } this.crumbs.instanceMatrix.needsUpdate = true; void PI;
  }
}
