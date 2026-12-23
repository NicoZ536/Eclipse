/** Einstellung 3a: Schmiede der Zitadelle. Ein Glied der großen Kette auf dem Amboss. */
import * as THREE from 'three';
import { THEMES } from '../../environment/theme';
import { SURF } from '../../geo/Geo';
import { box, lathe, plate } from '../../geo/Part';
import { C } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { act, breathe } from '../act';
import { FORGE } from '../moods';
import { acting, type Puppet } from '../puppet';
import type { FilmStage } from '../stage';
import { layChain, linkGeo } from '../sun';
import { kit, named, PI, rng, SetBase, smooth, type Shot } from './common';

export const HITS = [0.72, 1.72];
const up = { R: [-0.42, 0.62, -0.12] as [number, number, number], dR: [0.1, 0.75, -0.75] as [number, number, number], chest: [-0.16, -0.34, 0.06] as [number, number, number], spine: [-0.06, -0.1, 0] as [number, number, number], head: [0.22, 0.24, 0] as [number, number, number], hip: [0, 0.0, -0.05] as [number, number, number] }, down = { R: [0.16, -0.6, 0.7] as [number, number, number], dR: [0.12, -0.16, 1] as [number, number, number], chest: [0.4, 0.2, -0.03] as [number, number, number], spine: [0.2, 0.06, 0] as [number, number, number], head: [0.12, -0.16, 0] as [number, number, number], hip: [0, -0.1, 0.05] as [number, number, number] };
const STRIKE = act({ ...up, L: [-0.1, -0.62, 0.62], dL: [-0.5, 0.2, 0.8], fR: [-0.06, 0, -0.18, 0, -0.2], fL: [0.05, 0, 0.16, 0, 0.1] }, [
  { t: -0.3, ...down }, { t: 0.3, ...up }, { t: 0.5, ...up, R: [-0.42, 0.66, -0.2], chest: [-0.2, -0.4, 0.07] }, { t: HITS[0]!, ...down }, { t: 0.8, ...down, R: [0.15, -0.5, 0.7], dR: [0.12, 0.1, 1] }, { t: 1.0, R: [0, -0.3, 0.6], dR: [0.1, 0.5, 0.8], chest: [0.2, 0, 0], spine: [0.1, 0, 0], head: [0.2, 0, 0], hip: [0, -0.04, 0] }, { t: 1.4, ...up }, { t: 1.55, ...up, R: [-0.42, 0.68, -0.2], chest: [-0.2, -0.42, 0.07] }, { t: HITS[1]!, ...down }, { t: 1.8, ...down, R: [0.15, -0.5, 0.7], dR: [0.12, 0.1, 1] }, { t: 2.4, ...up, R: [-0.36, 0.1, 0.2], chest: [0, -0.1, 0] }]);
export class ForgeSet extends SetBase {
  private smith!: Puppet; private links!: THREE.InstancedMesh; private a = new THREE.Vector3(); private b = new THREE.Vector3();
  static *build(st: FilmStage): Steps<ForgeSet> {
    const s = new ForgeSet(st), k = kit(THEMES.ashlands, 14), g = k.g, r = rng(5), stone = k.stone({ c: '#7c6a6c', lo: '#33262e', topAmt: 0 });
    g.add(box(18, 0.2, 14, 0.02, 1).move(0, -0.2, -2), stone); for (let i = 0; i < 40; i++) g.add(box(r.range(0.8, 1.3), 0.05, r.range(0.7, 1), 0.03).rotY(r.range(-0.1, 0.1)).move(r.range(-5, 5), -0.02, r.range(-5, 3)), stone);
    k.masonry(15, 6, 0.8, stone, { z: -5, bh: 0.6, bw: 1.2, hole: (x, y) => Math.hypot(x + 1.6, Math.max(0, y - 1.3)) < 1.15 && y > 0.6 }); yield;
    // Esse: glühendes Loch, Kohlen, Haube
    g.add(plate([[-1.02, 0.55], [1.02, 0.55], [1.02, 1.5], [0.86, 2.0], [0.5, 2.36], [0, 2.5], [-0.5, 2.36], [-0.86, 2.0], [-1.02, 1.5]], 0.1).move(-1.6, 0, -5.25), k.glow('#e0561c', 0.7, { flicker: true })); for (let i = 0; i < 9; i++) { const a = (i / 8) * PI; g.add(box(0.5, 0.52, 1.3, 0.06).rotZ(a - PI / 2).move(-1.6 + Math.cos(a) * 1.22, 1.45 + Math.sin(a) * 1.22, -4.55), stone); } g.add(box(3.4, 0.7, 1.6, 0.08).move(-1.6, 0, -4.4), stone); for (let i = 0; i < 46; i++) g.add(box(0.2, 0.16, 0.2, 0.05).rotY(i).move(-1.6 + r.range(-1.3, 1.3), 0.66 + r.range(0, 0.18), -4.5 + r.range(-0.6, 0.6)), i % 3 ? k.glow(i % 2 ? '#ff6a1c' : '#ffa23c', 1, { flicker: true }) : { c: '#3a2a2a', surf: SURF.stone }); for (let i = 0; i < 7; i++) k.flame(-1.6 + (i - 3) * 0.34, 0.8, -4.7 + (i % 2) * 0.3, 0.42 + (i % 3) * 0.16, '#ff9a34'); k.sparks(26, -1.6, 1, -4.4, { r: 0.8, h: 3.4, s: 0.02 });
    g.add(lathe([[0.42, 0], [0.36, 0.2], [0.24, 0.32], [0.26, 0.5]], 10).move(0, 0.0, 0.92), k.wood({ c: '#5c4636' })); g.add(box(0.36, 0.3, 0.7, 0.05).move(0, 0.46, 0.92), k.metal({ c: '#5b5a66' })); g.add(box(0.98, 0.15, 0.42, 0.04).move(0.04, 0.72, 0.92), k.metal({ c: '#74727e' })); for (const x of [-3.4, 3.6]) g.add(box(0.7, 6, 0.7, 0.08).move(x, 0, -2.6), stone); s.st.mesh(g, s.group); yield;
    s.prop('weapon_rack', 0, 3.4, 0, -3.9, -0.4, 1, THEMES.ashlands); s.prop('barrel', 0, -3, 0, -1.6, 0, 0.9, THEMES.ashlands); s.prop('crate', 0, 3.2, 0, -1.2, 0.5, 0.9, THEMES.ashlands); yield;
    const hot = s.st.mesh(linkGeo(0.42), s.group); hot.scale.setScalar(0.62); hot.position.set(0.02, 0.95, 0.92); hot.rotation.set(0, 1.1, 0); s.links = new THREE.InstancedMesh(st.own(linkGeo(0.12).build()), st.mat, 40); s.links.frustumCulled = false; s.links.castShadow = true; s.group.add(s.links);
    s.smith = s.puppet(yield* named('npc_brannoc', 1), { soft: 0.35, play: acting(STRIKE, (P, t) => { breathe(P, t, 1, 0.5); for (const h of HITS) if (t > h) { const q = Math.exp(-(t - h) * 14); P[C.head]! += 0.05 * q * Math.sin((t - h) * 60); P[C.chest]! += 0.02 * q; } }) }); return s;
  }
  enter() { this.smith.reset(); this.smith.at(0, 0, 0, 0); this.st.reach(0, 1.2, 0, 3.6); }
  update({ t, dt, live }: Shot) {
    const { st } = this; st.mood(FORGE); this.smith.tick(t, dt); let f = 0; for (const h of HITS) if (t >= h) f += Math.exp(-(t - h) * 7); st.lampA.color.set('#ff9a44'); st.lampA.position.set(0.05, 1.15, 0.95); st.lampA.distance = 6; st.lampA.intensity = 2.2 + 9 * f + 0.6 * Math.sin(live * 13); st.lampB.color.set('#ff6a24'); st.lampB.position.set(-1.6, 1.6, -3.5); st.lampB.distance = 9; st.lampB.intensity = 17 + 2 * Math.sin(live * 9) * Math.sin(live * 5.3);
    st.lights.set(0, 0.03, 1.02, 1.0, 0.5 + 1.1 * f, '#ffb35c', Math.min(1, 0.25 + f)); for (let i = 0; i < 8; i++) { const h = t >= HITS[1]! ? HITS[1]! : HITS[0]!, q = t - h, on = q >= 0 && q < 0.42; const a = i * 2.4 + h * 7, v = 2.6 + (i % 3) * 0.9; if (on) { const at = (x: number, o: THREE.Vector3) => o.set(Math.sin(a) * v * x * 0.7, 1.02 + (1.4 + (i % 4) * 0.7) * x - 5 * x * x, 0.95 + Math.cos(a) * v * x * 0.6); at(q, this.a); at(Math.max(0, q - 0.06), this.b); } st.streaks.set(i, this.a, this.b, 0.014, '#ffb45a', on ? 1 - q / 0.42 : 0); }
    // zwei Kettenstränge laufen nach oben: das Werk ist fast fertig
    let n = 0; void n; layChain(this.links, (s, o) => { if (s < 9) o.set(2.1, s - 0.6, -2.2); else o.set(-3.0, s - 9.6, -2.9); }, 0, 17.6, 0.62, (t * 0.5) % 1.24); n = smooth(0, 1, t);
  }
}
