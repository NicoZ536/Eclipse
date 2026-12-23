/** Einstellung 8 und „Die Laterne“: die alte Straße aus den Requisiten der Missionskarte. Der Weg führt nach −z; bei (0, 0) steht der Held, wenn das Spiel beginnt. */
import * as THREE from 'three';
import type { FilmCast, FilmId } from '../../../contracts/film';
import { line } from '../../../film/curve';
import { noise3 } from '../../core/noise';
import { THEMES } from '../../environment/theme';
import { Geo, SURF } from '../../geo/Geo';
import { blade, box } from '../../geo/Part';
import { B } from '../../figures/core/rig';
import { C } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { propGeometry } from '../../props';
import { act, breathe, tremble, type Hold } from '../act';
import { ROAD } from '../moods';
import { acting, type Hands, type Puppet } from '../puppet';
import type { FilmStage, Mood } from '../stage';
import { kit, mix, named, PI, rng, SetBase, smooth, TAU, type Shot } from './common';
import { lanternGeo } from './dark';

/** Wegmitte zur Strecke u nach vorn, wie in der Karte */
const bend = line([-30, -3], [-9, -1], [0, 0], [8, 0.6], [15, 3.6], [21, 4.4], [28, 0.6], [44, -3]), HALF = 3.2;
const ROADY = (x: number, z: number) => { const d = Math.abs(x - bend(-z)), out = smooth(HALF - 0.3, HALF + 3, d); return -0.28 * smooth(HALF - 0.6, HALF + 0.5, d) * smooth(HALF + 1.7, HALF + 0.7, d) + out * (0.25 + 0.9 * noise3(x * 0.16, 1, z * 0.16, 5)) + (noise3(x * 1.1, 2, z * 1.1, 6) - 0.5) * 0.09 * smooth(0.8, 2.4, Math.hypot(x, z)); };
const CREEP: Hold = { hip: [0, -0.12, 0], spine: [0.32, 0, 0], chest: [0.22, 0, 0], head: [0.0, 0, 0.12], R: [-0.14, -0.3, 0.86], L: [0.18, -0.5, 0.7], dR: [0, 0, 1], dL: [0, 0, 1], fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.12] };
/** Licht trifft sie: Arm vors Gesicht, Abwenden, Zusammensinken */
const BURN = act(CREEP, [{ t: 0 }, { t: 0.5, R: [-0.1, -0.2, 0.9] }, { t: 0.95, R: [0.42, 0.44, 0.5], L: [-0.36, 0.3, 0.6], dR: [0.6, 0.6, 0], dL: [-0.6, 0.6, 0], head: [0.2, 0.5, 0.2], spine: [-0.12, -0.2, 0], chest: [-0.14, -0.35, 0], hip: [0, -0.14, 0.1] }, { t: 2, spine: [0.2, -0.3, 0], hip: [0, -0.34, 0.05], head: [0.5, 0.5, 0.1] }, { t: 3, hip: [0, -0.5, 0], spine: [0.5, -0.2, 0] }]);
/** Der Held kniet: ein Knie am Boden, Waffe stützt, er hebt mühsam den Kopf */
const DOWN = act({ hip: [0, -0.46, 0], hipR: [0.12, 0, 0], spine: [0.3, 0, 0.04], chest: [0.3, 0, 0], head: [0.4, 0, 0.06], R: [-0.12, -0.55, 0.62], dR: [0.05, -0.9, 0.5], L: [0.24, -0.86, 0.4], dL: [0, -0.8, 0.5], fR: [0.02, 0.07, -0.54, 1.25, 0], fL: [0.03, 0, 0.3, 0, 0.1] }, [{ t: 0 }, { t: 1.2, head: [0.1, -0.3, 0] }, { t: 2.2, head: [0.05, 0.35, 0], chest: [0.24, 0.1, 0] }, { t: 3.4, head: [0.36, 0.1, 0.08], chest: [0.36, 0, 0], hip: [0, -0.48, 0] }, { t: 4.8, head: [0.34, 0, 0.05] }, { t: 5.6, head: [-0.16, 0, 0], chest: [0.16, 0, 0], spine: [0.22, 0, 0] }, { t: 9, head: [-0.24, 0, 0] }, { t: 16, head: [-0.3, 0, 0] }]);
/** Veyra schreitet, die Laterne hoch, bleibt stehen, beugt sich und sieht einen an */
const COME = act({ hip: [0, 0, 0], spine: [0.02, 0, 0], chest: [0.02, -0.1, 0], head: [0.04, 0, 0], R: [-0.24, 0.1, 0.74], dR: [0, 0, 1], L: [0.2, -0.86, 0.2], dL: [0, -0.4, 0.9] }, [{ t: 0 }, { t: 6, R: [-0.24, 0.12, 0.74] }, { t: 8.8, R: [-0.26, 0.06, 0.72], head: [0.1, 0, 0] }, { t: 10, R: [-0.34, 0.34, 0.66], chest: [0.12, -0.08, 0], spine: [0.12, 0, 0], head: [0.24, 0, 0.03] }, { t: 11.6, head: [0.2, 0.02, 0.07], L: [0.12, -0.5, 0.72], dL: [0, 0.2, 1] }, { t: 13.2, L: [0.06, -0.34, 0.86], chest: [0.18, -0.02, 0] }, { t: 16.4, L: [0.05, -0.32, 0.88], head: [0.2, 0, 0.05] }]);
/** letzter Schritt vor dem Stand: Tempo nach vorn über die Zeit */
const WALK = line([0, 1.55], [3.9, 1.55], [4.9, 0.5], [5.35, 0]);
const RING: [number, number, number][] = [[-1.9, -2.9, 0.1], [-0.3, -3.3, 0.5], [1.5, -3.0, 0.3], [2.9, -1.5, 0.7], [-3.1, -1.1, 0.6], [2.6, 1.5, 0.9], [-2.6, 1.7, 1], [0.6, 3, 1.2], [-1.0, -5, 0], [1.9, -5.3, 0.2]];
export class RoadSet extends SetBase {
  private hero!: Puppet; private mate: Puppet | null = null; private lurk!: Puppet; private veyra: Puppet | null = null; private ring: Puppet[] = []; private lamp: THREE.Mesh | null = null; private e = new THREE.Vector3(); private o = new THREE.Vector3(); private seen = { x: 0, z: 0 };
  static *build(st: FilmStage, cast: FilmCast, film: FilmId): Steps<RoadSet> {
    const s = new RoadSet(st), T = THEMES.woods, r = rng(19); st.mesh(st.land(ROADY, -26, 26, -56, 18, 78, 100, { c: '#7f7a58', lo: '#3d3f34', top: '#767a4e', topAmt: 0.5, vary: 0.12, surf: SURF.leaf }), s.group, false); yield;
    const k = kit(T, 7), g = k.g; for (let u = -16; u < 50; u += 0.5) for (let q = 0; q < 7; q++) { const v = bend(u) + (q - 3) * 0.62 + r.range(-0.12, 0.12), z = -u + r.range(-0.14, 0.14), edge = Math.abs(q - 3) / 3; if (r.next() < 0.2 + edge * 0.5) continue; g.add(box(r.range(0.42, 0.6), 0.12, r.range(0.36, 0.48), 0.05).rough(0.02, 4, u + q).rotY(r.range(-0.2, 0.2)).move(v, ROADY(v, z) - 0.075 + r.range(0, 0.02), z), k.stone({ c: q % 2 ? '#a89c86' : '#94897a', topAmt: 0.15 })); } st.mesh(g, s.group, false); yield;
    // Wald: dieselben Modelle wie am Kartenrand, je Modell ein Aufruf
    const kinds: [string, number, number][] = [['tree_pine', 0, 1.15], ['tree_pine', 1, 1.2], ['tree_dead', 0, 1.2], ['tree_twisted', 0, 1.2], ['bush', 0, 1.2], ['fern', 0, 1.1], ['fern', 1, 1.1], ['rock', 0, 1]], o = new THREE.Object3D(), spots: THREE.Matrix4[][] = kinds.map(() => []);
    for (let i = 0; i < 176; i++) { const u = r.range(-14, 52), side = i % 2 ? 1 : -1, low = i % 5 < 2, d = low ? HALF + r.range(0.5, 4.5) : HALF + 2.6 + r.next() ** 1.4 * 13, n = low ? 4 + (i % 4) : [0, 1, 0, 2, 1, 3][i % 6]!; const x = bend(u) + side * d, z = -u; if (z > 1 && z < 14 && Math.abs(x) < 6.5 && !low) continue; o.position.set(x, ROADY(x, z) - 0.1, z); o.rotation.y = r.range(0, TAU); o.scale.setScalar(kinds[n]![2] * r.range(0.75, 1.35)); o.updateMatrix(); spots[n]!.push(o.matrix.clone()); }
    // nur was nah am Geschehen steht, wirft Schatten
    kinds.forEach(([kd, v], i) => { for (const near of [true, false]) { const own = spots[i]!.filter((q) => (Math.hypot(q.elements[12]!, q.elements[14]!) < 17) === near); if (!own.length) continue; const m = new THREE.InstancedMesh(propGeometry(kd, v, T), st.mat, own.length); own.forEach((q, j) => m.setMatrixAt(j, q)); m.castShadow = near; m.receiveShadow = true; m.frustumCulled = false; s.group.add(m); } }); yield;
    for (const [kd, v, u, x, a, q] of [['gravestone', 0, 12, 7.4, -0.3, 1.2], ['candles', 0, 11.8, 8.2, 0, 1], ['fence', 0, 5, -5, 1.5, 1], ['fence', 0, 8.4, -4.6, 1.45, 1], ['fence', 0, -3.4, 4.8, 1.6, 1], ['fence', 0, 0, 5, 1.55, 1], ['lantern', 0, 10.6, -4.1, 0, 1], ['log', 0, 17, -0.6, 0.5, 1], ['banner_torn', 0, 18.4, 8.6, -0.2, 1], ['bones', 0, 16.6, 0.8, 0, 1], ['cart', 1, 28.2, 0.1, 1.25, 1], ['lantern', 0, 31.8, 7.6, -0.4, 1]] as const) s.prop(kd, v, x, ROADY(x, -u) - 0.02, -u, a, q, T); yield;
    const grass = new Geo(9); for (let i = 0; i < 6; i++) { const a = i * 1.9; grass.add(blade(0.24 + (i % 3) * 0.09, 0.022, 0.75, 2).rotY(a).move(Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09), { c: '#7d8258', lo: '#33382a', surf: SURF.leaf, noAo: true, sway: 0.07, y0: 0, y1: 0.34 }); } const at: { x: number; y: number; z: number; r: number; s: number }[] = []; for (let i = 0; i < 900; i++) { const u = r.range(-14, 30), x = bend(u) + (i % 2 ? 1 : -1) * (HALF - 0.4 + r.next() ** 1.6 * 6); at.push({ x, y: ROADY(x, -u) - 0.03, z: -u, r: i, s: r.range(0.6, 1.5) }); } st.spread(grass, s.group, at); yield;
    const lantern = film === 'laterne';
    s.hero = s.puppet(yield* named(cast.hero.classId, 1, cast.hero.look), { tint: cast.hero.look.tint, soft: lantern ? 0.7 : 0, play: lantern ? acting(DOWN, (P, t) => { breathe(P, t, 2.4, 0.55); tremble(P, t, 0.8); }) : (P, t) => { const k = smooth(4.9, 5.7, t) * s.wake; P[C.head + 1]! += -0.55 * k; P[C.chest + 1]! += -0.16 * k; P[C.head]! += 0.06 * k; } });
    if (cast.mate) s.mate = s.puppet(yield* named(cast.mate.defId, 1, cast.mate.look), { soft: 0, ...(lantern ? {} : { play: (P: Float32Array, t: number) => { const g2 = smooth(1.2, 1.9, t) * smooth(3.4, 2.7, t), k = smooth(5.1, 5.9, t) * s.wake; P[C.head + 1]! += 0.5 * g2 - 0.62 * k; P[C.chest + 1]! += 0.1 * g2 - 0.2 * k; } }) });
    const lost = yield* named('lost', 0.65); s.lurk = s.puppet(lost, { soft: 0.8, play: acting(act(CREEP, [{ t: 0 }]), (P, t) => { breathe(P, t, 1.4, 0.4); P[C.head + 1]! += 0.5 * Math.sin(t * 1.1); }) });
    if (lantern) {
      RING.forEach((_, i) => s.ring.push(s.puppet(lost, { soft: 0.8, play: acting(BURN, (P, t) => { breathe(P, t + i, 1.3, 0.4); tremble(P, t + i, 0.8); P[C.head + 2]! += 0.08 * Math.sin(t * 1.3 + i * 2); }) })));
      s.lamp = new THREE.Mesh(st.own(lanternGeo().build()), st.mat); s.lamp.scale.setScalar(1.25); s.group.add(s.lamp); s.veyra = s.puppet(yield* named('npc_veyra', 1), { soft: 0.7, gait: { sway: 0.6, bob: 0.6, swing: 0.25, swingR: 0.02, stride: 0.75, lift: 0.6 }, play: acting(COME, (P, t) => breathe(P, t, 1.2, 0.25)), hands: (_t: number, _o: Hands) => {}, pace: line([0, 0], [4.3, 0], [4.5, 1.15], [8.6, 1.15], [9.3, 0]) });
    } return s;
  }
  private wake = 1;
  enter(cut: string) {
    const { hero, mate, lurk } = this; for (const p of this.cast) { p.reset(); p.root.visible = true; } lurk.root.visible = false;
    if (cut === '8') { let len = 0; for (let t = 0; t < 5.4; t += 1 / 60) len += WALK(t) / 60; this.seen = { x: 0, z: len }; this.wake = 1; hero.at(-0.05, 0, len, PI); mate?.at(0.99, 0, 0.99 + len + 0.12, PI); lurk.root.visible = true; lurk.at(-4.6, -1.8, -6.2, 0.7); this.st.reach(0, 1, 0, 9); }
    else { hero.at(0, 0, 0, PI); mate?.at(1.5, 0, 0.7, 1.9); this.st.reach(0, 1, -1, 6); this.ring.forEach((p, i) => { const [x, z] = RING[i]!; p.at(x, 0, z, Math.atan2(-x, -z)); }); if (this.veyra) { this.veyra.at(0.1, 0, cut === 'L3' ? -1.75 : -7.2, 0); this.veyra.root.visible = cut !== 'L1'; } if (this.lamp) this.lamp.visible = cut !== 'L1'; if (cut === 'L3') { /* mit den Augen des Helden */ for (const p of this.ring) p.root.visible = false; hero.root.visible = false; if (mate) mate.root.visible = false; } }
  }
  private wet: Mood = ROAD;
  update({ cut, t, dt, live, lift }: Shot) {
    const { st, hero, mate, lurk, e } = this; st.mood(this.wet); st.lampA.color.set('#ffb35c'); st.lampA.position.set(-4.0, 1.5, -10.4); st.lampA.distance = 13; st.lampA.intensity = 30 * (0.94 + 0.06 * Math.sin(live * 9)); st.lampB.intensity = 0; st.lights.set(5, -4.1, 1.45, -10.5, 1.5, '#ffb35c', 0.9); st.lights.set(6, 7.6, 1.5, -31.8, 2, '#ffb35c', 0.8);
    if (cut === '8') {
      let z = 0; for (let q = t; q < 5.4; q += 1 / 30) z += WALK(q) / 30; const lag = (d: number) => { let y = 0; for (let q = t - d; q < 5.4; q += 1 / 30) y += WALK(Math.max(0, q)) / 30; return y; };
      this.wake = 1 - smooth(lift + 0.4, lift + 1.6, t); hero.root.position.set(-0.35 * smooth(0, 5, z), 0, z); hero.tick(t, dt); if (mate) { mate.root.position.set(0.99 + 0.15 * smooth(0, 5, z), 0, 0.99 + lag(0.35)); mate.tick(t, dt); }
      // Im Graben links richtet sich etwas halb auf, wittert und duckt sich wieder weg
      const up = smooth(4.4, 5.6, t) * (1 - smooth(lift - 0.2, lift + 1, t)); lurk.root.position.set(-4.5, ROADY(-4.5, -5.4) - 1.75 + 1.05 * up, -5.4); lurk.tick(live, dt); for (const g of [0, 1]) { lurk.fig.boneWorld(B.head, e, (g ? 1 : -1) * 0.035, 0.1, 0.1); st.lights.set(g, e.x, e.y, e.z, 0.22, '#8dffe6', smooth(0.5, 0.9, up)); }
      return;
    }
    const T = cut === 'L1' ? t : cut === 'L2' ? t + 4.2 : t + 8.8; hero.tick(T, dt); mate?.tick(T, dt, { downed: true });
    this.ring.forEach((p, i) => { if (!p.root.visible) return; const [x, z, d] = RING[i]!; if (cut === 'L1') { const k = 1 - 0.26 * smooth(0, 4.2, t); p.root.position.set(x * k, 0, z * k); p.tick(0.2 * Math.sin(t + i), dt); } else { const q = t - d * 0.9 - 0.2, k = 0.74 + 0.1 * smooth(0.6, 1.6, q); p.root.position.set(x * k, 0, z * k); p.tick(Math.max(0, q), dt, q > 0.9 ? { dead: true, deadT: 0.95 + (q - 0.9) * 0.75, kind: 'enemy', team: 'foes' } as never : undefined); if (q > 2.8) p.root.visible = false; } });
    if (this.veyra && this.lamp && cut !== 'L1') { const v = this.veyra; v.tick(T, dt); v.fig.boneWorld(B.handR, e, 0, -0.07, 0.02); this.lamp.position.copy(e); this.lamp.position.y += 0.03; this.lamp.rotation.set(0.1 * Math.sin(live * 1.9), 0, 0.12 * Math.sin(live * 1.5 + 1)); this.o.copy(e).y -= 0.27; const on = cut === 'L2' ? smooth(0, 0.7, t) : 1, w = 0.94 + 0.06 * Math.sin(live * 2.7); st.lights.set(8, this.o.x, this.o.y, this.o.z, mix(3.2, 0.75, cut === 'L3' ? 1 : smooth(1.5, 4.6, t)), '#ffd07a', on * w); st.lampB.color.set('#ffc76e'); st.lampB.distance = 16; st.lampB.position.copy(this.o); st.lampB.position.z += cut === 'L3' ? 0.25 : 0.1; st.lampB.intensity = cut === 'L3' ? 5 * w : 60 * on * w; }
    st.lampA.intensity *= cut === 'L3' ? 0.4 : 1; void B;
  }
}
