/** Einstellung 3d: Turmplattform. Karhaz zieht die Sonne mit beiden Armen herunter. */
import * as THREE from 'three';
import { line } from '../../../film/curve';
import { THEMES } from '../../environment/theme';
import { box, lathe } from '../../geo/Part';
import { C } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { act, breathe, tremble, type Hold } from '../act';
import { karhaz } from '../cast/karhaz';
import { blink, setBrows } from '../cast/kit';
import { TOWER } from '../moods';
import { acting, type Hands, type Puppet } from '../puppet';
import type { FilmStage } from '../stage';
import { layChain, linkGeo } from '../sun';
import { kit, own, PI, SetBase, smooth, TAU, type Shot } from './common';

/** Kette: läuft an ihm vorbei nach hinten, vorn steil hinauf zur Sonne */
const FROM = new THREE.Vector3(-0.12, 0.72, -0.5), TO = new THREE.Vector3(-3.4, 11, 9), DIR = TO.clone().sub(FROM).normalize();
/** Zug 1 mit dem ganzen Rücken, Nachgreifen, Zug 2 bis fast in die Knie */
const REACH: Hold = { hip: [0, -0.1, 0.1], hipR: [0.1, 0, 0], spine: [0.14, -0.06, 0], chest: [0.12, -0.12, 0], head: [-0.2, 0.14, 0], R: [0.05, 0.3, 0.85], L: [-0.1, 0.4, 0.85], dR: DIR.toArray() as [number, number, number], dL: DIR.toArray() as [number, number, number], fR: [-0.12, 0, -0.34, 0.25, -0.35], fL: [0.07, 0, 0.15, 0, 0.1] };
const HAUL: Hold = { hip: [0, -0.2, -0.16], hipR: [-0.16, 0.05, 0], spine: [-0.26, 0.1, 0], chest: [-0.22, 0.26, 0.04], head: [0.12, 0.1, 0.05] };
const PULL = act(REACH, [{ t: 0 }, { t: 0.35, hip: [0, -0.04, 0.14], chest: [0.16, -0.16, 0], head: [-0.24, 0.16, 0] }, { t: 1.05, ...HAUL }, { t: 1.2, ...HAUL, hip: [0, -0.22, -0.18] }, { t: 1.62, hip: [0, -0.1, 0.06], hipR: [0.04, 0, 0], spine: [0.06, -0.08, 0], chest: [0.06, -0.18, 0], head: [-0.2, 0.14, 0] }, { t: 2.25, hip: [0, -0.3, -0.18], hipR: [-0.2, 0.08, 0], spine: [-0.34, 0.14, 0], chest: [-0.28, 0.3, 0.06], head: [0.2, 0.1, 0.07] }, { t: 2.6, hip: [0, -0.32, -0.18] }]);
const slide = line([0, 0], [0.35, -0.02], [1.05, 0.62], [1.2, 0.64], [1.62, 0.6], [2.25, 1.36], [2.6, 1.4]);
export class TowerSet extends SetBase {
  private lord!: Puppet; private links!: THREE.InstancedMesh; private p = new THREE.Vector3(); private q = new THREE.Vector3();
  static *build(st: FilmStage): Steps<TowerSet> {
    const s = new TowerSet(st), T = THEMES.citadel, k = kit(T, 17), g = k.g, stone = k.stone({ c: '#8a7684', lo: '#3c2c44', topAmt: 0 });
    g.add(lathe([[6.4, -8], [5.6, -1], [6.2, -0.5], [6.2, 0], [0, 0]], 24), stone); for (let i = 0; i < 3; i++) for (let j = 0; j < 6 + i * 6; j++) { const a = (j / (6 + i * 6)) * TAU, d = 1.1 + i * 1.5; g.add(box(1.0, 0.05, 1.25, 0.03).rotY(a).move(Math.sin(a) * d, -0.01 + (j % 3) * 0.008, Math.cos(a) * d), stone); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + 0.2; if (Math.cos(a) > 0.55) continue; g.add(box(1.4, 1.0 + (i % 2) * 0.75, 0.7, 0.08, 2).rough(0.05, 2, i).rotY(a).move(Math.sin(a) * 5.7, 0, Math.cos(a) * 5.7), stone); } yield;
    // Joch hinter ihm: zwei Pfeiler mit Umlenkrolle, die Kette verschwindet im Schacht
    for (const x of [-1.5, 1.3]) { g.add(box(0.6, 4.4, 0.7, 0.08).move(x, 0, -2.6), stone); g.add(box(0.8, 0.5, 0.9, 0.1).move(x, 4.4, -2.6), k.metal({ c: '#a8803c' })); } g.add(lathe([[0.9, -0.3], [0.7, -0.12], [0.7, 0.12], [0.9, 0.3]], 14).rotZ(PI / 2).move(-0.1, 0.95, -2.6), k.metal({ c: '#8a6a4a' })); g.add(box(3.4, 0.4, 0.5, 0.08).move(-0.1, 4.0, -2.6), k.wood());
    for (const [x, z, w, h] of [[-9, -13, 1.8, 15], [7, -11, 1.5, 9], [12, -18, 2.2, 20], [-15, -22, 2.4, 22], [1.5, -19, 1.8, 13]] as const) g.add(lathe([[w * 1.4, 0], [w, h * 0.3], [w * 0.85, h * 0.75], [w * 1.15, h * 0.8], [w * 0.6, h * 0.88], [0.04, h * 1.1]], 7).move(x, -8, z), k.stone({ c: '#5e4a64', lo: '#2e2238', topAmt: 0 })); s.st.mesh(g, s.group); yield;
    s.prop('brazier', 0, 3.4, 0, -2.4, 0, 1.15, T); s.prop('brazier', 1, -3.7, 0, -1.6, 0, 1.15, T); s.prop('banner', 0, 3.6, 0, -4, -0.5, 1.2, T); yield;
    s.links = new THREE.InstancedMesh(st.own(linkGeo(0.1).build()), st.mat, 60); s.links.frustumCulled = false; s.links.castShadow = true; s.group.add(s.links); st.own(s.links);
    s.lord = s.puppet(yield* own(() => karhaz(true, 1), 'film_karhaz'), { soft: 0.45, play: acting(PULL, (P, t) => { const load = smooth(0.4, 0.9, t) * smooth(1.35, 1.2, t) + smooth(1.7, 2.1, t); breathe(P, t, 0.8 + load, 0.7); tremble(P, t, 0.6 + 2.6 * load); P[C.head]! += 0.03 * load * Math.sin(t * 38); }),
      hands: (t: number, o: Hands) => { const a = slide(t); // rechte Hand zieht zuerst, die linke greift beim Umsetzen nach
        const r = 0.98 - a + 0.62 * smooth(1.25, 1.55, t), l = 1.22 - a + 0.66 * smooth(1.35, 1.68, t); o.R = s.p.copy(FROM).addScaledVector(DIR, r); o.L = s.q.copy(FROM).addScaledVector(DIR, l); o.kR = 1 - 0.0 * a; }, mien: (t) => ({ lids: blink(t, [], 0.35 * (smooth(0.7, 1, t) - smooth(1.25, 1.5, t) + smooth(1.9, 2.2, t))), smile: -0.3, brows: -0.4 }), after: (c) => setBrows(c, -0.12) }); return s;
  }
  enter() { this.lord.reset(); this.lord.at(0, 0, 0, 0); this.st.reach(0, 1, 0, 4.5); }
  update({ t, dt, live }: Shot) {
    const { st } = this; st.mood(TOWER); this.lord.tick(t, dt); const a = slide(t), len = FROM.distanceTo(TO), jerk = 0.05 * Math.sin(t * 40) * (Math.exp(-Math.max(0, t - 1.05) * 6) * (t > 1.05 ? 1 : 0));
    layChain(this.links, (s, o) => { if (s < 2.4) { const k = s / 2.4; o.set(-0.1 + (FROM.x + 0.1) * k, 0.42 + (FROM.y - 0.42) * k * k, -2.6 + (FROM.z + 2.6) * k); return; } o.copy(FROM).addScaledVector(DIR, s - 2.4); const u = (s - 2.4) / len; o.y -= Math.sin(Math.min(1, u) * PI) * 0.12 * (1 - smooth(0.6, 1, t)) - jerk * Math.sin(u * 9); }, 0, 2.4 + len, 0.3, 0.6 - (a % 0.6));
    st.lampA.color.set('#ff8a3a'); st.lampA.distance = 12; st.lampA.position.set(3.2, 1.6, -2.2); st.lampA.intensity = 20 + 2 * Math.sin(live * 11); st.lampB.color.set('#ff8a3a'); st.lampB.distance = 12; st.lampB.position.set(-3.4, 1.6, -1.5); st.lampB.intensity = 20 + 2 * Math.sin(live * 9 + 2);
  }
}
