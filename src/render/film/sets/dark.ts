/** Einstellung 7: Das Kind findet den fünften Splitter; dieselbe Geste, hundert Jahre später, mit der Laterne. */
import * as THREE from 'three';
import { line } from '../../../film/curve';
import { noise3 } from '../../core/noise';
import { THEMES } from '../../environment/theme';
import { Geo, SURF } from '../../geo/Geo';
import { blade, box, ico, lathe, tube } from '../../geo/Part';
import { B } from '../../figures/core/rig';
import { C } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { act, breathe, tremble, type Hold } from '../act';
import { girl, GIRL } from '../cast/girl';
import { blink, noLamp } from '../cast/kit';
import { DARK } from '../moods';
import { acting, type Hands, type Puppet } from '../puppet';
import type { FilmStage } from '../stage';
import { kit, mix, named, own, PI, rng, SetBase, smooth, TAU, type Shot } from './common';

/** Reesas Laterne für den Film: Messingkäfig um den Splitter, Griffring oben. Ursprung = Ringmitte */
export function lanternGeo(): Geo {
  const k = kit(THEMES.hub, 5), g = k.g, m = k.metal({ c: '#b98f48', lo: '#5a3c22' }); g.add(lathe([[0.075, 0], [0.09, 0.015], [0.085, 0.035], [0.055, 0.045]], 8).move(0, -0.37, 0), m); g.add(lathe([[0.06, 0], [0.095, 0.012], [0.07, 0.05], [0.02, 0.09], [0.012, 0.11]], 8).move(0, -0.145, 0), m); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, x = Math.sin(a), z = Math.cos(a); g.add(tube([[x * 0.075, -0.33, z * 0.075], [x * 0.1, -0.24, z * 0.1], [x * 0.078, -0.14, z * 0.078]], [0.006, 0.006, 0.006], 5), m); } const ring = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * TAU; ring.push([Math.sin(a) * 0.036, Math.cos(a) * 0.036, 0] as [number, number, number]); } g.add(tube(ring, ring.map(() => 0.006), 5), m); g.add(ico(1, 0).scale(0.026, 0.07, 0.022).rough(0.006, 20, 2).move(0, -0.235, 0), k.glow('#ffd27a', 1)); return g;
}
const SQUAT: Hold = { hip: [0, -0.52, -0.08], hipR: [0.12, 0, 0], spine: [0.3, 0, 0], chest: [0.26, 0, 0], head: [0.3, 0, 0], R: [0.1, -0.4, 0.55], L: [-0.1, -0.4, 0.55], dR: [0.4, 0.3, 0.9], dL: [-0.4, 0.3, 0.9], fR: [-0.06, 0.06, -0.16, 0.8, -0.2], fL: [0.05, 0, 0.12, 0, 0.2] };
const FIND = act(SQUAT, [{ t: 0 }, { t: 0.7, spine: [0.34, 0, 0], head: [0.24, 0, 0.04] }, { t: 1.4, chest: [0.32, 0, 0], head: [0.26, 0, 0] }, { t: 2.0, spine: [0.3, 0, 0], head: [0.3, 0, -0.03] }, { t: 3.1, spine: [0.1, 0, 0], chest: [0.1, 0, 0], head: [0.3, 0.02, 0.02], hip: [0, -0.5, -0.05] }, { t: 3.6, head: [0.06, 0.4, 0] }, { t: 4.1, head: [0.0, 0.42, 0.03], chest: [0.06, 0.08, 0] }, { t: 4.5, head: [0.02, -0.3, 0] }, { t: 5.1, head: [0.34, 0, 0.02], chest: [0.12, 0, 0] }, { t: 6, head: [0.36, 0, 0] }]);
/** Reesa heute: Kopf geneigt über dem Licht, ein Atemzug, dann hebt sie den Blick */
const LOOK = act({ hip: [0, 0, 0], hipR: [0, 0, 0], spine: [0.08, 0, 0], chest: [0.14, 0, 0], head: [0.42, 0, 0.02], R: [0.2, -0.5, 0.6], L: [-0.2, -0.5, 0.6], dR: [0.5, 0.4, 0.8], dL: [-0.5, 0.4, 0.8] }, [{ t: 0 }, { t: 1.6, head: [0.46, 0.02, 0.03], chest: [0.1, 0, 0] }, { t: 2.3, head: [0.4, 0, 0.02], chest: [0.04, 0, 0] }, { t: 3.4, head: [-0.02, -0.16, 0], chest: [0.0, -0.04, 0], spine: [0.02, 0, 0] }, { t: 4.2, head: [0.01, -0.2, 0.05] }, { t: 6, head: [0.0, -0.24, 0.06] }]);
/** Verlorener: tastet sich heran, das Licht trifft ihn, Arme vors Gesicht, zurück */
const SHY = act({ hip: [0, -0.1, 0], spine: [0.34, 0, 0], chest: [0.24, 0, 0], head: [0.05, 0, 0.15], R: [-0.12, -0.2, 0.9], L: [0.14, -0.34, 0.8], dR: [0, 0, 1], dL: [0, 0, 1] }, [{ t: 0 }, { t: 1.3, R: [-0.05, -0.1, 0.95] }, { t: 1.75, R: [-0.1, -0.15, 0.85] }, { t: 2.2, R: [0.4, 0.42, 0.55], L: [-0.36, 0.3, 0.6], dR: [0.6, 0.6, 0], dL: [-0.6, 0.6, 0], head: [0.3, 0.45, 0.2], spine: [-0.1, -0.2, 0], chest: [-0.1, -0.3, 0], hip: [0, -0.16, -0.12] }, { t: 3.4, spine: [0.1, -0.3, 0], head: [0.4, 0.6, 0.1] }, { t: 5.8, R: [0.42, 0.36, 0.5], head: [0.45, 0.65, 0.1], hip: [0, -0.24, -0.1] }]);
const GROUND = (x: number, z: number) => (noise3(x * 0.5, 1, z * 0.5, 2) - 0.5) * 0.3 * smooth(0.8, 3, Math.hypot(x, z)) + (noise3(x * 2.2, 2, z * 2.2, 3) - 0.5) * 0.05;
export class DarkSet extends SetBase {
  private kid!: Puppet; private old!: Puppet; private lost: Puppet[] = []; private shard!: THREE.Mesh; private lamp!: THREE.Mesh; private a = new THREE.Vector3(); private b = new THREE.Vector3(); private e = new THREE.Vector3();
  private constructor(st: FilmStage, private aged: boolean) { super(st); }
  static *build(st: FilmStage, aged: boolean): Steps<DarkSet> {
    const s = new DarkSet(st, aged), T = THEMES.woods, r = rng(aged ? 5 : 4); s.st.mesh(st.land(GROUND, -10, 10, -12, 6, 50, 46, { c: '#6f6880', lo: '#332e48', vary: 0.1, surf: SURF.stone }), s.group, false); yield;
    const grass = new Geo(9); for (let i = 0; i < 6; i++) { const a = i * 1.9; grass.add(blade(0.2 + (i % 3) * 0.08, 0.02, 0.8, 2).rotY(a).move(Math.sin(a) * 0.08, 0, Math.cos(a) * 0.08), { c: '#8c88a0', lo: '#3a3650', surf: SURF.leaf, noAo: true, sway: 0.06, y0: 0, y1: 0.3 }); } const at: { x: number; y: number; z: number; r: number; s: number }[] = []; for (let i = 0; i < 260; i++) { const x = r.range(-7, 7), z = r.range(-8, 2); if (Math.hypot(x, z - 0.4) > 0.75) at.push({ x, y: GROUND(x, z) - 0.03, z, r: i, s: r.range(0.6, 1.3) }); } st.spread(grass, s.group, at); const d = kit(T, 8); d.debris(26, 3, d.rock({ topAmt: 0 }), 0.04, 0.13, 0, -0.6); st.mesh(d.g, s.group); yield;
    for (const [k, v, x, z, a, q] of [['tree_dead', 0, -4.2, -5, 0, 1.5], ['tree_dead', 1, 4.4, -6, 1, 1.6], ['tree_twisted', 0, -7, -8, 2, 1.7], ['gravestone', 0, -1.6, -2.4, 0.3, 1], ['gravestone', 1, ...(aged ? [2.3, -3.2] : [4, -3.6]) as [number, number], -0.2, 1.1], ['fence', 0, 3.4, -1.6, 0.6, 1]] as const) { s.prop(k, v, x, GROUND(x, z) - 0.06, z, a, q, T); yield; }
    const lost = yield* named('lost', 0.65), lay: [number, number, number][] = aged ? [[-2.6, -4.6, 0.4], [2.2, -5.2, -0.3], [0.5, -6.4, 0]] : /* Sie weichen rückwärts: neben den Grabsteinen vorbei, nicht hindurch */ [[-0.6, -1.65, 0.2], [1.05, -1.75, -0.55], [0.35, -2.9, -0.1], [2.2, -3.3, -0.5]]; lay.forEach(([x, z, yaw], i) => { const p = s.puppet(lost, { soft: 0.8, play: aged ? acting(SHY, (P, t) => breathe(P, t + i, 1.2)) : acting(SHY, (P, t) => { breathe(P, t + i, 1.3, 0.4); tremble(P, t + i, 1 + 1.5 * smooth(2, 2.4, t)); }), pace: aged ? undefined : line([1.9 + i * 0.12, 0], [2.3 + i * 0.12, -0.85], [3.4, -0.55], [5, -0.25]) } as never); p.at(x, 0, z, yaw); s.lost.push(p); });
    if (aged) {
      s.lamp = new THREE.Mesh(st.own(lanternGeo().build()), st.mat); s.lamp.castShadow = false; s.lamp.scale.setScalar(1.15); s.group.add(s.lamp);
      s.old = s.puppet(yield* named('npc_veyra', 1), { soft: 0.7, play: acting(LOOK, (P, t) => { breathe(P, t, 1.3, 0.24); tremble(P, t, 0.25); }), hands: (t: number, o: Hands) => { const y = s.level(t), x = s.aside(t); o.R = s.a.set(x - 0.075, y - 0.02, 0.44); o.L = s.b.set(x + 0.085, y - 0.36, 0.46); }, after: noLamp, mien: (t) => ({ lids: blink(t, [1.1, 3.15, 5.0], 0.34 * smooth(3.4, 2.6, t) + 0.04), smile: 0.2 + 0.32 * smooth(3.4, 5, t), look: [0, -0.7 * smooth(3.4, 2.7, t)], brows: 0.3 + 0.2 * smooth(3, 4, t), tilt: 0.7 }) });
    } else {
      const g = kit(T, 3); g.g.add(ico(1, 0).scale(0.032, 0.085, 0.026).rough(0.012, 20, 3), g.glow('#ffd27a', 1)); s.shard = new THREE.Mesh(st.own(g.g.build()), st.mat); s.group.add(s.shard); void box; void B;
      s.kid = s.puppet(yield* own(() => girl('awe', 1)), { scale: GIRL, soft: 0.6, play: acting(FIND, (P, t) => { breathe(P, t, 1.4, 0.42); tremble(P, t, 0.9 * smooth(3, 2, t)); }), hands: (t: number, o: Hands) => { const root = s.kid.root, k = smooth(0.3, 1.25, t); s.spot(t, s.e); const near = 0.035; o.R = root.worldToLocal(s.a.set(s.e.x - near - 0.02 - 0.2 * (1 - k), s.e.y - 0.035 + 0.22 * (1 - k), s.e.z - 0.07)); o.L = root.worldToLocal(s.b.set(s.e.x + near + 0.02 + 0.22 * (1 - smooth(1.3, 2, t)), s.e.y - 0.05 + 0.12 * (1 - smooth(1.3, 2, t)), s.e.z - 0.06)); o.kR = o.kL = 1; }, mien: (t) => ({ lids: blink(t, [2.4, 4.35], 0.1), smile: 0.18 * smooth(2.6, 4, t), talk: 0.22 * smooth(0.6, 1.6, t) * smooth(4.4, 3.2, t), look: [0, t < 3.4 ? -0.6 : 0], brows: 0.5 * smooth(0.8, 1.8, t), tilt: 1 }) });
    } return s;
  }
  /** Lage des Splitters: am Boden, dann in beiden Händen vor dem Gesicht */
  private spot(t: number, o: THREE.Vector3) { const k = smooth(1.75, 3.3, t); return o.set(0, mix(0.075, 0.56, k) + 0.006 * Math.sin(t * 2), mix(0.5, 0.33, k) + 0.05 * Math.sin(k * PI)); }
  /** beim Aufblick rückt die Laterne zur Seite und gibt das Gesicht frei */ private aside(t: number) { return -0.2 * smooth(2.2, 3.8, t); }
  private level(t: number) { return 1.27 + 0.1 * smooth(2.2, 3.6, t) + 0.006 * Math.sin(t * 1.5); }
  enter() { this.st.reach(0, 0.8, 0, 3.4); for (const p of this.cast) p.reset(); if (this.aged) this.old.at(0, 0, 0, 0); else { this.kid.at(0, 0, 0, 0); this.lost.forEach((p, i) => { const l = /* Sie weichen rückwärts: neben den Grabsteinen vorbei, nicht hindurch */ [[-0.6, -1.65, 0.2], [1.05, -1.75, -0.55], [0.35, -2.9, -0.1], [2.2, -3.3, -0.5]][i]!; p.at(l[0]!, 0, l[1]!, l[2]!); }); } }
  update({ t, dt, live }: Shot) {
    const { st, e } = this; st.mood(DARK); for (const p of this.lost) p.tick(this.aged ? 4 + t * 0.3 : t, dt); const puls = 0.92 + 0.08 * Math.sin(live * 2.3) * Math.sin(live * 5.1); st.lampA.color.set('#ffc46a'); st.lampB.color.set('#ffb050'); st.lampB.distance = 14;
    if (this.aged) { const y = this.level(t); this.old.tick(t, dt); this.old.fig.boneWorld(B.handR, e, 0, -0.06, 0.02); this.lamp.position.set(e.x + 0.02, y + 0.0, 0.47); this.lamp.rotation.set(0.05 * Math.sin(live * 1.7), 0, 0.06 * Math.sin(live * 1.3)); e.set(this.lamp.position.x, y - 0.25, 0.5); st.lights.set(0, e.x, e.y, e.z, 0.5, '#ffc860', puls); st.lampA.position.set(e.x, e.y + 0.05, e.z + 0.14); st.lampA.distance = 5; st.lampA.intensity = 3.4 * puls; st.lampB.position.set(-0.6, 2.2, 1.6); st.lampB.intensity = 5; }
    else { const k = smooth(1.05, 1.9, t), glow = 0.3 + 0.7 * k; this.spot(t, e); this.kid.tick(t, dt); this.shard.position.copy(e); this.shard.rotation.set(0.15, live * 0.25 * k, 0.5 * (1 - k) + 0.1); const last = smooth(5.1, 6, t); st.lights.set(0, e.x, e.y, e.z, mix(0.22, 0.42, k) * (1 + 2.5 * last), '#ffc860', mix(0.6, 1, k) * puls); st.lampA.position.set(e.x, e.y + 0.09, e.z + 0.12); st.lampA.distance = 4.5; st.lampA.intensity = mix(0.7, 2.4, k) * puls * glow * (1 + 1.5 * last); st.lampB.position.set(0, 0.9, 0.7); st.lampB.intensity = 9 * smooth(1.5, 2.3, t); }
  }
}
