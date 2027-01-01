/** Schauplatz `s_joren`: die große Treppe im Heiligtum. Stufen steigen nach −z an, nach +z liegt das Wasser und dahinter das runde Fenster. Joren sitzt auf Stufe 2, die Füße auf Stufe 0. */
import * as THREE from 'three';
import { line } from '../../../film/curve';
import { THEMES } from '../../environment/theme';
import { SURF } from '../../geo/Geo';
import { box, ico, lathe, tube } from '../../geo/Part';
import { B } from '../../figures/core/rig';
import { C, type Pose } from '../../figures/anim/pose';
import { NPCS } from '../../figures/models/npcs';
import type { Mien } from '../../figures/parts/fineface';
import type { ExtraCtx } from '../../figures/model';
import type { Steps } from '../../figures/core/tables';
import { act, breathe, type Hold } from '../act';
import { blink, carry } from '../cast/kit';
import { along, lay, wristFor } from '../cast/palm';
import { Motes } from '../cast/motes';
import { without, withoutPieces } from '../cast/strip';
import { Tread, type Spot, type Step } from '../cast/tread';
import { Pool } from '../cast/water';
import { FIELD } from '../moods';
import { acting, type Hands, type Puppet } from '../puppet';
import type { FilmStage, Mood } from '../stage';
import { kit, mix, own, PI, rng, SetBase, smooth, TAU, type Shot } from './common';
import { lanternGeo } from './dark';
import type { Make } from './index';

const T = THEMES.sanctum, ID = 's_joren_';
/** Stufe: Höhe und Tiefe (m) */ const RISE = 0.18, DEEP = 0.44, TOP = 24, LOW = -12, HALF = 3.2;
const treadY = (k: number) => k * RISE, treadZ = (k: number) => -k * DEEP - 0.27; /* Knöchel eines Fußes, der auf der Stufe steht */
/** Kalte, stille Halle: Mondlicht aus dem runden Fenster über dem Wasser, dazu warm nur Kerzen und Laterne */
const HALL: Mood = { ...FIELD, sky: { ...FIELD.sky, zen: '#0b1c2c', mid: '#173a4c', hor: '#2c6272', line: '#050f18', lit: '#4f8c98', r: 0, halo: 0, clouds: 0, stars: 0, rays: 0 }, disc: [0, 0.4, 1], key: [0.42, 0.72, 0.72], keyC: '#b5dcea', keyI: 1.75, amb: '#6f9db4', ambG: '#3f5a66', ambI: 0.72, fog: '#1d4656', near: 7, far: 34, wind: 0.35, exposure: 1.03, lo: '#06141f', hi: '#f2fbf6', sat: 1.02, drift: { vel: [0.03, 0.05, 0.04], size: 0.008, color: '#bfe6ee', box: 7, sway: 0.4, light: 1, k: 0.4, long: 1, n: 0.22 } };
/** gegen das Fenster gesehen: Umrisse vor hellem Wasser */
const AWAY: Mood = { ...HALL, key: [0.25, 0.75, 1], keyI: 2.2, ambI: 0.62, near: 9, far: 62 };

/** Jorens Platz und der freie daneben (x) */ const HIS = -0.28, HERS = 0.29;
const spot = (k: number, x: number, a = 0): Spot => ({ x, y: treadY(k), z: treadZ(k), a });
/** Treppab: je Schritt eine Stufe; beginnt mit dem rechten Fuß */
function descend(from: number, to: number, x: (k: number) => number, t0: number, beat: number, last = 0): { start: { R: Spot; L: Spot }; steps: Step[] } {
  const steps: Step[] = []; let t = t0, right = true; for (let k = from - 1; k >= to; k--, right = !right) { steps.push({ f: right ? 'R' : 'L', t, d: beat * 0.78, to: spot(k, x(k) + (right ? -0.1 : 0.1), right ? -0.06 : 0.06), lift: 0.035 }); t += beat * (1 + 0.04 * Math.sin(k * 2.3)); }
  if (last) steps.push({ f: right ? 'R' : 'L', t, d: beat * 0.85, to: spot(to, x(to) + (right ? -0.1 : 0.1), right ? -0.06 : 0.06), lift: 0.03 }); return { start: { R: spot(from + 1, x(from + 1) - 0.1), L: spot(from, x(from) + 0.1) }, steps };
}
/** Sitzen auf der Stufe: Becken und Beine; der Rest gehört der Rolle */
const SEAT: Hold = { hip: [0, -0.545, -0.79], hipR: [-0.06, 0, 0] };
const HIS_SIT: Hold = { ...SEAT, spine: [0.26, 0, 0], chest: [0.2, 0, 0], head: [0.24, 0.05, 0.04], R: [-0.02, -0.5, 0.66], L: [0.02, -0.5, 0.66], dR: [0.3, 0.2, 0.9], dL: [-0.3, 0.2, 0.9] };
/** Er hört sie, räumt die Laterne vom Platz und wartet, bis sie sitzt */
const ROOM = act(HIS_SIT, [
  { t: 0 }, { t: 0.7, head: [0.26, 0.03, 0.05] }, { t: 1.15, head: [0.1, 0.12, -0.02], spine: [0.22, 0, 0], chest: [0.14, 0.02, 0] }, { t: 1.7, head: [0.16, 0.5, -0.04], chest: [0.16, 0.16, 0.02], spine: [0.24, 0.08, 0] },
  { t: 2.3, spine: [0.24, 0.16, -0.04], chest: [0.18, 0.24, -0.04], head: [0.24, 0.5, 0] }, { t: 3.3, spine: [0.24, 0.04, 0], chest: [0.16, 0.04, 0], head: [0.26, 0.12, 0.02] }, { t: 4.0, head: [0.18, 0.06, 0.03] }, { t: 5.2, head: [0.02, 0.34, 0.02], chest: [0.1, 0.06, 0] }, { t: 6.2, head: [-0.02, 0.42, 0.04], spine: [0.2, 0.02, 0] }, { t: 7.4, head: [0.0, 0.5, 0.06], chest: [0.08, 0.1, 0] }]);
/** Sie kommt herunter, bleibt neben ihm stehen, stützt sich auf seine Schulter und setzt sich */
const DOWN = act({ hip: [0, -0.02, 0], spine: [0.06, 0, 0], chest: [0.06, 0, 0], head: [0.34, 0, 0], R: [0.1, -0.66, 0.44], L: [-0.14, -0.62, 0.46], dR: [0.4, -0.2, 0.9], dL: [-0.4, -0.2, 0.9] }, [
  { t: 0 }, { t: 2.6, head: [0.36, -0.12, 0] }, { t: 3.6, head: [0.42, -0.5, 0.02], chest: [0.08, -0.08, 0], hip: [0, -0.02, 0] }, { t: 4.3, head: [0.4, -0.6, 0.06], R: [-0.5, -0.56, 0.42], hip: [0, -0.04, 0] },
  { t: 4.75, spine: [0.34, -0.06, 0], chest: [0.18, -0.1, 0], hip: [0, -0.1, -0.16], head: [0.2, -0.4, 0.04], hipR: [0.12, 0, 0] }, { t: 5.35, spine: [0.44, -0.04, 0], chest: [0.16, -0.08, 0], hip: [0, -0.38, -0.6], hipR: [0.1, 0, 0] }, { t: 5.8, hip: [0, -0.555, -0.8], hipR: [-0.02, 0, 0], spine: [0.36, 0, 0], chest: [0.14, 0, 0], head: [0.2, -0.3, 0.02] },
  { t: 6.3, hip: [0, -0.54, -0.79], hipR: [-0.06, 0, 0], spine: [0.14, 0, 0], chest: [0.08, -0.04, 0], head: [0.1, -0.36, 0.03], R: [0.06, -0.62, 0.52], L: [-0.1, -0.6, 0.54] }, { t: 7.4, spine: [0.12, 0, 0.02], chest: [0.04, -0.08, 0], head: [0.04, -0.52, 0.06] }]);
const HER_SIT: Hold = { ...SEAT, spine: [0.12, 0, 0.02], chest: [0.05, -0.1, 0], head: [0.04, -0.52, 0.06], R: [0.06, -0.6, 0.52], L: [-0.1, -0.6, 0.54], dR: [0.4, 0, 0.9], dL: [-0.4, 0, 0.9] };
/** Der Schal: sie sehen sich an, er sagt etwas, sie lacht und zieht die Wolle an seinem Hals zurecht */
const SCARF_HER = act(HER_SIT, [{ t: 0 }, { t: 0.8, head: [0.08, -0.56, 0.05] }, { t: 1.5, chest: [0.1, -0.26, 0.03], spine: [0.16, -0.1, 0.03], head: [0.16, -0.5, 0.03] }, { t: 2.6, head: [0.18, -0.52, 0.02] }, { t: 3.05, head: [-0.06, -0.36, -0.04], chest: [0.0, -0.18, 0.02] }, { t: 3.5, head: [0.06, -0.4, 0], chest: [0.08, -0.16, 0.02] }, { t: 4.2, head: [0.1, -0.5, 0.06], chest: [0.06, -0.14, 0.03], spine: [0.13, -0.05, 0.03] }, { t: 5, head: [0.08, -0.48, 0.08] }]);
const SCARF_HIM = act({ ...HIS_SIT, spine: [0.2, 0.02, 0], chest: [0.08, 0.1, 0], head: [0.0, 0.5, 0.06] }, [{ t: 0 }, { t: 1.1, head: [0.02, 0.52, 0.04] }, { t: 1.7, head: [-0.06, 0.46, 0.02], chest: [0.05, 0.12, 0] }, { t: 2.3, head: [-0.02, 0.5, -0.04] }, { t: 2.9, head: [0.06, 0.46, -0.06] }, { t: 3.8, head: [0.12, 0.4, -0.03], chest: [0.1, 0.08, 0] }, { t: 5, head: [0.16, 0.34, -0.05] }]);
/** Hände auf dem Ring; die Köpfe senken sich zu ihnen */
const HANDS_HER = act({ ...HER_SIT, spine: [0.2, -0.06, 0.05], chest: [0.12, -0.16, 0.05], head: [0.3, -0.3, 0.1] }, [{ t: 0 }, { t: 1.6, spine: [0.22, -0.08, 0.06] }, { t: 3.2, head: [0.32, -0.3, 0.14] }]);
const HANDS_HIM = act({ ...HIS_SIT, head: [0.34, 0.2, -0.06], chest: [0.16, 0.05, 0] }, [{ t: 0 }, { t: 3.2, head: [0.3, 0.16, -0.08] }]);
/** Ihr Kopf auf seiner Schulter; er lehnt sich an sie, richtet den Blick auf und wird leicht */
const LEAN_HER = act({ ...HER_SIT, spine: [0.18, 0, 0.1], chest: [0.12, -0.05, 0.12], head: [0.16, -0.1, 0.12] }, [{ t: 0 }, { t: 1.7, spine: [0.18, 0, 0.16], chest: [0.12, -0.04, 0.2], head: [0.14, -0.06, 0.5] }, { t: 3, spine: [0.18, 0, 0.17], chest: [0.12, -0.04, 0.21], head: [0.13, -0.06, 0.52] }, { t: 3.8, head: [0.13, -0.06, 0.44] }, { t: 4.9, head: [0.06, -0.06, 0.34], chest: [0.1, -0.03, 0.13] }, { t: 6.6, head: [-0.16, 0, 0.1], chest: [0.02, 0, 0.05], spine: [0.12, 0, 0.05] }]);
const LEAN_HIM = act({ ...HIS_SIT, spine: [0.2, 0, -0.04], chest: [0.12, 0, -0.04], head: [0.2, 0.06, -0.06] }, [{ t: 0 }, { t: 2.2, head: [0.14, 0.04, -0.3], chest: [0.12, 0, -0.07] }, { t: 3.2, head: [-0.06, 0.02, -0.16], chest: [0.04, 0, -0.03] }, { t: 6.6, head: [-0.18, 0, -0.12] }]);
/** Allein: Sie sieht dem Licht nach, dann auf die Laterne */
const ALONE = act({ ...HER_SIT, spine: [0.1, 0, 0.03], chest: [0.02, 0, 0.03], head: [-0.18, -0.12, 0.08] }, [{ t: 0 }, { t: 1.7, head: [-0.22, -0.06, 0.05], chest: [-0.02, 0, 0.02] }, { t: 2.7, chest: [-0.06, 0, 0.02], head: [-0.2, -0.04, 0.05] }, { t: 3.6, chest: [0.06, 0, 0.02], spine: [0.14, 0, 0.02], head: [0.12, -0.06, 0.04] }, { t: 4.6, head: [0.34, -0.1, 0.07], chest: [0.1, -0.02, 0.02] }, { t: 6, head: [0.36, -0.1, 0.09] }]);

class StairSet extends SetBase {
  private crowned!: Puppet; private maera!: Puppet; private joren!: Puppet; private pool!: Pool; private lamp!: THREE.Mesh; private crown!: THREE.Mesh; private motes!: Motes; private shafts!: THREE.Mesh; private sown = false; private cut = '';
  private walk: Record<string, Tread> = {}; private seat!: { him: Tread; her: Tread }; private e = new THREE.Vector3(); private f = new THREE.Vector3(); private ring = new THREE.Vector3(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private now = 0;
  static *build(st: FilmStage): Steps<StairSet> {
    const s = new StairSet(st), r = rng(29), k = kit(T, 13), g = k.g; yield* s.hall(k, r); st.mesh(g, s.group); yield;
    // Laterne, abgelegte Kerzenkrone, Wasser, Funken
    s.lamp = new THREE.Mesh(st.own(lanternGeo().build()), st.mat); s.lamp.scale.setScalar(1.1); s.lamp.castShadow = false; s.group.add(s.lamp);
    { const c = kit(THEMES.hub, 6), gold = c.metal({ c: '#d6a849', lo: '#7a5526' }), loop = (R: number, y: number, w: number) => { const p: [number, number, number][] = []; for (let i = 0; i <= 20; i++) { const a = (i / 20) * TAU; p.push([Math.sin(a) * R, y, Math.cos(a) * R * 1.12]); } c.g.add(tube(p, p.map(() => w), 5), gold); }; loop(0.142, 0.02, 0.016); loop(0.142, 0.052, 0.007);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.3, x = Math.sin(a) * 0.145, z = Math.cos(a) * 0.162, l = [0.085, 0.05, 0.105, 0.065, 0.115, 0.055, 0.09, 0.07][i]!; c.g.add(lathe([[0.024, 0.02], [0.0215, 0.02 + l * 0.6], [0.0225, 0.02 + l]], 7).move(x, 0.02, z), { c: '#f2e6c4', lo: '#b9a67c', vary: 0.05 }); c.flame(x, 0.045 + l, z, 0.05, '#ffd98a'); } s.crown = st.mesh(c.g, s.group); s.crown.scale.setScalar(1.05); }
    s.pool = st.own(new Pool(40, LOW * -DEEP - 40, 46)); s.group.add(s.pool.mesh); s.motes = st.own(new Motes(Math.round(260 + 260 * st.d.q.particles))); s.group.add(s.motes.mesh); yield;
    yield* s.people(); return s;
  }
  /** Treppe zwischen Wangen, Pfeiler im Wasser, oben das Tor, gegenüber das runde Fenster */
  private *hall(k: ReturnType<typeof kit>, r: ReturnType<typeof rng>): Steps {
    const g = k.g, stone = k.stone({ topAmt: 0.12, c: '#a9b3ac', lo: '#34494f' }), smoothStone = k.stone({ topAmt: 0.25, c: '#9caba6', lo: '#2f454c' }), moss = k.stone({ topAmt: 0.7 });
    for (let i = LOW; i < TOP; i++) { let x = -HALF; const y = treadY(i), z = -(i + 0.5) * DEEP; while (x < HALF - 0.05) { let l = r.range(0.95, 1.5); if (HALF - x - l < 0.5) l = HALF - x; g.add(box(l - 0.012, 0.5, DEEP + 0.05, 0.026).rough(0.007, 3, i * 7 + x * 10).move(x + l / 2, y - 0.5, z - 0.02), stone); x += l; } if (i % 6 === 0) yield; }
    const slope = Math.atan2(RISE, DEEP), len = Math.hypot((TOP - LOW) * DEEP, (TOP - LOW) * RISE), mz = -((TOP + LOW) / 2) * DEEP, my = ((TOP + LOW) / 2) * RISE;
    for (const x of [-1, 1]) { // Wangen: Mauer, darauf eine glatte Deckplatte, in Abständen Pfosten mit Kugel
      for (let i = 0; i < 17; i++) { const l = len / 17, u = -len / 2 + (i + 0.5) * l; g.add(box(0.44, 1.7, l - 0.015, 0.03).rough(0.012, 2, i + 40 * x).move(0, -1.02, u).rotX(slope).move(x * (HALF + 0.24), my, mz), smoothStone); g.add(box(0.58, 0.13, l + 0.004, 0.035).move(0, 0.7, u).rotX(slope).move(x * (HALF + 0.24), my, mz), moss); }
      for (const q of [-5, 3, 13, 23]) { const z = -q * DEEP, y = q * RISE; g.add(box(0.74, 2.3, 0.74, 0.05).rough(0.014, 2, q).move(x * (HALF + 0.24), y - 1.1, z), smoothStone); g.add(box(0.9, 0.14, 0.9, 0.04).move(x * (HALF + 0.24), y + 1.2, z), moss); g.add(ico(0.27, 2).move(x * (HALF + 0.24), y + 1.56, z), smoothStone); } }
    yield; const pillar = (x: number, z: number, h: number, y = -2.4) => g.add(lathe([[0.95, 0], [0.95, 0.5], [0.72, 0.8], [0.58, 1.2], [0.52, h * 0.9], [0.7, h * 0.96], [0.98, h]], 12, 0.05).move(x, y, z), moss);
    for (const x of [-6.6, 6.6]) { for (const z of [-11, -6.5, -2, 2.8, 8, 13.5, 19]) pillar(x, z, 14); } for (const z of [8, 13.5, 19]) for (const x of [-3.5, 3.5]) pillar(x * 1.02, z + 1.4, 14); yield;
    // Oben: Absatz und Torbogen, aus dem Maera kommt
    const Y = treadY(TOP), Z = -TOP * DEEP; g.add(box(15, 0.5, 6, 0.05).move(0, Y - 0.5, Z - 3), stone); for (const x of [-1, 1]) { k.masonry(6, 8, 1.2, stone, { x: x * 5, y: Y, z: Z - 5, bh: 0.62, bw: 1.15 }); g.add(box(0.7, 4.2, 1.5, 0.06).move(x * 2.05, Y, Z - 4.9), smoothStone); } for (let i = 0; i < 13; i++) { const a = (i / 12) * PI; g.add(box(0.62, 0.7, 1.5, 0.05).rotZ(a - PI / 2).move(Math.cos(a) * 2.05, Y + 4.1 + Math.sin(a) * 2.05, Z - 4.9), smoothStone); } k.masonry(5.2, 2.6, 1.2, stone, { x: 0, y: Y + 6.3, z: Z - 5, bh: 0.62, bw: 1.15 }); g.add(box(5, 7, 0.2).move(0, Y - 0.3, Z - 6.4), k.glow('#5f95a4', 0.42)); yield;
    // Fensterwand über dem Wasser: ein Rund aus Maßwerk, dahinter Mondlicht
    const wz = 25, wy = 5.6, R = 3.4; k.masonry(30, 15, 1, stone, { x: 0, y: -2.5, z: wz, bh: 0.9, bw: 1.7, hole: (x, y) => Math.hypot(x, y - 2.5 - wy) < R + 0.35 }); yield;
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU; g.add(box(0.86, 0.5, 1.3, 0.05).move(0, R - 0.1, 0).rotZ(a).move(0, wy, wz), smoothStone); } for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.add(box(0.16, R - 0.7, 0.3, 0.03).move(0, 0.75, 0).rotZ(a).move(0, wy, wz), smoothStone); g.add(box(0.13, 1.1, 0.26, 0.03).move(0, R - 1.3, 0).rotZ(a + PI / 8).move(0, wy, wz), smoothStone); } for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; g.add(box(0.3, 0.16, 0.36, 0.03).move(0, 0.72, 0).rotZ(a).move(0, wy, wz), smoothStone); } g.add(box(R * 2.3, R * 2.3, 0.1).move(0, wy - R * 1.15, wz + 0.9), k.glow('#c4eef2', 1)); yield;
    { const b = kit(T, 2); for (let i = 0; i < 5; i++) b.g.add(box(0.7 + (i % 3) * 0.35, 20, 0.02).taper(0, 20, 1.5, 0.5).rotX(1.16).rotZ((i - 2) * 0.03).move((i - 2) * 1.35, -0.6, 6.5 + (i % 2) * 1.4), { c: '#8fd0dc', glow: 0.1, surf: SURF.air, noAo: true }); this.shafts = this.st.mesh(b.g, this.group, false); } yield;
    for (const [kd, v, x, y, z, a, q] of [['statue', 0, -4.7, treadY(4), -2.4, 0.5, 1.5], ['statue', 0, 4.7, treadY(4), -2.4, -0.5, 1.5], ['statue_broken', 0, 4.9, -1.7, 6.4, 2.6, 1.6], ['reeds', 0, -4.6, -1, 1.8, 0, 1.2], ['reeds', 1, 4.5, -1, 2.4, 1, 1.2]] as const) { this.prop(kd, v, x, y - 0.4, z, a, q, T); yield; }
  }
  private *people(): Steps {
    const base = yield* own(() => NPCS.npc_maera!(null as never, 1), 'npc_maera'), bowl = base.rig.id('wpnL'), head = base.rig.at('head'), H = base.rig.body.head;
    const bare = without(base, (v) => v.on(bowl)), plain = withoutPieces(bare, (x, _y, z) => Math.hypot(x / 0.62, (z - head[2]) / 0.7 + H * 0.17) / H, (p) => p.far > 0.95 && p.low > head[1] + H * 0.3); // die Kerzenkrone
    const look = (m: Puppet['fig']['model'], first: boolean) => this.puppet(m, { soft: 0.55, play: (P, t, dt, me) => this.sister(P, t, dt, me), hands: (t, o) => this.herHands(t, o, first), after: (c, t) => this.herPalms(c, t), mien: (t) => this.herFace(t) });
    this.crowned = look(bare, true); this.maera = look(plain, false); yield;
    this.joren = this.puppet(yield* own(() => NPCS.npc_joren!(null as never, 1), 'npc_joren'), { soft: 0.5, play: (P, t, dt, me) => this.brother(P, t, dt, me), hands: (t, o) => this.hisHands(t, o), after: (c, t) => this.hisPalms(c, t), mien: (t) => this.hisFace(t) }); yield;
    const b = base.rig.body, a = descend(13, 8, () => 2.76, 0.35, 0.92), c = descend(9, 7, () => 1.2, 0.1, 0.95, 1), d = descend(6, 0, (k) => mix(HERS, 1.05, Math.min(1, k / 5)), 0.05, 0.6, 1);
    this.walk[ID + 'treppe'] = new Tread(a.start, a.steps, b); this.walk[ID + 'unten'] = new Tread(c.start, c.steps, b); this.walk[ID + 'maera'] = new Tread({ R: spot(7, 1.1), L: spot(7, 1.3) }, [], b); this.walk[ID + 'platz'] = new Tread(d.start, d.steps, b, 1, 0.02, 0.3);
    this.seat = { her: new Tread({ R: spot(0, HERS - 0.1, -0.06), L: spot(0, HERS + 0.1, 0.06) }, [], b), him: new Tread({ R: { ...spot(0, HIS - 0.15, -0.1), z: treadZ(0) + 0.06 }, L: spot(0, HIS + 0.13, 0.08) }, [], this.joren.fig.model.rig.body) };
  }
  // ---- Maera
  private sister(P: Pose, t: number, dt: number, me: Puppet) {
    const c = this.cut, w = this.walk[c] ?? this.seat.her, a = { [ID + 'platz']: DOWN, [ID + 'schal']: SCARF_HER, [ID + 'hand']: HANDS_HER, [ID + 'licht']: LEAN_HER, [ID + 'laterne']: ALONE }[c];
    if (a) acting(a)!(P, t, dt, me); else acting(WALKING)!(P, 0, dt, me);
    if (c === ID + 'treppe') { const u = t * 1.05; P[C.head]! = 0.3 + 0.03 * Math.sin(u * 3); P[C.head + 1]! = -0.12 * smooth(2.5, 4, t); } else if (c === ID + 'unten') { P[C.head]! = mix(0.34, 0.24, smooth(1.6, 2.6, t)); P[C.head + 1]! = -0.16 * smooth(1.4, 2.4, t); } else if (c === ID + 'maera') { P[C.head]! = mix(0.26, 0.17, smooth(0.5, 1.4, t)); P[C.head + 1]! = -0.14; P[C.head + 2]! = 0.06 * smooth(1.2, 2.4, t); P[C.chest]! = mix(0.08, -0.02, smooth(0.35, 1.1, t)) + 0.05 * smooth(1.3, 2.2, t); }
    breathe(P, t + 0.6, c === ID + 'maera' ? 1.6 : 1.1, 0.27); w.plant(P, me.root, t);
  }
  /** Maß für die Knöchel der Hand über dem, was sie hält */
  private herHands(t: number, o: Hands, _first: boolean) {
    const c = this.cut, root = (c === ID + 'treppe' || c === ID + 'unten' || c === ID + 'maera' || c === ID + 'platz' ? this.crowned : this.maera).root; o.kR = o.kL = 0;
    if (c === ID + 'treppe') { const z = root.position.z + 0.24, y = -z * (RISE / DEEP) + 0.945; o.L = root.worldToLocal(this.a.set(HALF + 0.09, y, z)); o.kL = smooth(-5.45, -5, z); } // erst hinter dem Pfosten
    else if (c === ID + 'platz') { const on = smooth(3.7, 4.4, t) * smooth(6.5, 5.9, t); if (on > 0) { this.joren.fig.boneWorld(B.armL, this.a, 0.0, 0.1, 0.02); o.R = root.worldToLocal(this.a); o.kR = on; } }
    else if (c === ID + 'schal') { const on = smooth(0.8, 1.6, t) * smooth(3.7, 3.0, t), tug = 0.03 * Math.sin(smooth(1.7, 2.6, t) * TAU); this.joren.fig.boneWorld(B.neck, this.a, 0.1, -0.05 - tug, 0.24); this.b.copy(this.a); o.R = root.worldToLocal(this.a); o.kR = on; this.joren.fig.boneWorld(B.neck, this.b, 0.21, -0.03 + tug, 0.17); o.L = root.worldToLocal(this.b); o.kL = on; }
    else if (c === ID + 'hand' || c === ID + 'licht' || c === ID + 'laterne') { // erst auf seiner Hand, dann am Ring
      const k = c === ID + 'hand' ? smooth(0.2, 1.5, t) : 1, held = c === ID + 'laterne' ? 1 : c === ID + 'licht' ? smooth(4.4, 5.6, t) : 0, r = this.ring; o.R = root.worldToLocal(wristFor(this.maera.fig, 'R', this.a.set(r.x + 0.01, r.y + mix(0.078 /* über dem Ring, sonst sticht er durch ihre Hand */, 0.035, held), r.z), this.a, 0.09, 0.04)); o.kR = k; if (c === ID + 'laterne') { o.L = root.worldToLocal(this.b.set(r.x + 0.09, r.y - 0.445, r.z - 0.03)); o.kL = 1; } }
  }
  private herPalms(c: ExtraCtx, t: number) {
    const n = this.cut.slice(ID.length); if (n === 'treppe') lay(c, 'L', [0.3, -0.4, 1], smooth(1.2, 2.2, t)); else if (n === 'platz') lay(c, 'R', [-0.75, -0.25, 0.4], smooth(3.8, 4.4, t) * smooth(6.5, 5.9, t)); else if (n === 'schal') { const k = smooth(1, 1.6, t) * smooth(3.7, 3, t); lay(c, 'R', [-0.8, 0.05, 0.1], k, [0, 0.1, -1]); lay(c, 'L', [-0.85, 0.05, -0.1], k, [-0.2, 0.1, -1]); }
    else if (n === 'hand' || n === 'licht') lay(c, 'R', along(c, 'R', 0.5), n === 'hand' ? smooth(0.4, 1.4, t) : 1); else if (n === 'laterne') { lay(c, 'R', along(c, 'R', 0.6)); carry(c, 'L', [-0.9, 0.02, 0.3]); }
  }
  private herFace(t: number): Mien {
    switch (this.cut.slice(ID.length)) {
      case 'treppe': return { lids: Math.max(0.42, blink(t, [1.6, 4.1])), smile: 0.02, look: [0, -0.5], brows: 0.1, tilt: 0.6 };
      case 'unten': return { lids: 0.3, smile: 0, look: [0, -0.6] };
      case 'maera': { const see = smooth(0.35, 0.8, t), warm = smooth(1.3, 2.7, t); return { lids: Math.max(mix(0.34, 0.02, see) + 0.16 * warm, blink(t, [0.28, 1.75])), smile: 0.62 * warm, talk: 0.3 * see * (1 - 0.75 * warm), look: [-0.12, mix(-0.5, -0.28, see)], brows: 0.15 + 0.6 * see - 0.25 * warm, tilt: mix(0.5, 1, see) }; }
      case 'platz': return { lids: Math.max(0.3 * smooth(6.6, 5.4, t) + 0.06, blink(t, [2.2, 4.1, 6.3])), smile: 0.3 + 0.35 * smooth(5.6, 7, t), look: [-0.5 * smooth(5.8, 6.6, t), -0.3], brows: 0.3, tilt: 0.8 };
      case 'schal': { const laugh = smooth(2.75, 3.1, t) * smooth(4.7, 3.7, t); return { lids: Math.max(0.12 + 0.42 * laugh, blink(t, [0.7, 2.2, 4.4])), smile: 0.4 + 0.6 * laugh, talk: laugh * (0.35 + 0.25 * Math.abs(Math.sin(t * 11))), look: [-0.45, mix(0.05, -0.55, smooth(0.8, 1.4, t) * smooth(2.7, 2.2, t))], brows: 0.3 + 0.3 * laugh, tilt: 0.75 }; }
      case 'laterne': { const down = smooth(3, 3.9, t); return { lids: Math.max(mix(0.06, 0.5, down), blink(t, [1.2, 2.55, 2.75]) , smooth(2.5, 2.9, t) * smooth(3.7, 3.3, t)), smile: 0.24 + 0.36 * smooth(3.2, 5, t), look: [-0.1, mix(0.6, -0.6, down)], brows: 0.45 - 0.2 * down, tilt: 1 - 0.3 * down }; }
      default: return { lids: 0.55, smile: 0.3, look: [0, -0.5], tilt: 0.8 };
    }
  }
  // ---- Joren
  private brother(P: Pose, t: number, dt: number, me: Puppet) {
    const a = { [ID + 'platz']: ROOM, [ID + 'schal']: SCARF_HIM, [ID + 'hand']: HANDS_HIM, [ID + 'licht']: LEAN_HIM }[this.cut] ?? ROOM; acting(a)!(P, this.cut === ID + 'unten' ? 0 : t, dt, me); breathe(P, t * 0.8 + 2, 0.6, 0.2); this.seat.him.plant(P, me.root, 0, 0);
  }
  private hisHands(t: number, o: Hands) {
    const root = this.joren.root, c = this.cut, r = this.ring; o.L = root.worldToLocal(wristFor(this.joren.fig, 'L', this.a.copy(r), this.a, 0.085, 0.035)); o.kL = c === ID + 'platz' ? smooth(1.5, 2.15, t) : c === ID + 'unten' ? 0 : 1; this.joren.fig.boneWorld(B.shinR, this.b, 0.02, 0.1, 0.05); o.R = root.worldToLocal(this.b); o.kR = c === ID + 'platz' ? smooth(3, 3.8, t) : c === ID + 'unten' ? 0 : 1;
  }
  private hisPalms(c: ExtraCtx, t: number) {
    const n = this.cut.slice(ID.length), k = n === 'unten' ? 0 : n === 'platz' ? smooth(1.4, 2, t) : 1, r = n === 'platz' ? smooth(3, 3.8, t) : n === 'unten' ? 0 : 1; lay(c, 'L', along(c, 'L', 0.5), k); lay(c, 'R', [0.12, -0.55, 0.8], r);
  }
  private hisFace(t: number): Mien {
    switch (this.cut.slice(ID.length)) {
      case 'platz': return { lids: Math.max(mix(0.4, 0.12, smooth(1, 1.4, t)), blink(t, [0.8, 3, 5])), smile: 0.15 + 0.6 * smooth(1.2, 2, t), look: [0.3 * smooth(1, 1.3, t) * smooth(3.4, 2.8, t) + 0.5 * smooth(5, 5.6, t), -0.3 * smooth(5.4, 4.8, t)], brows: 0.2 * smooth(1, 1.4, t), tilt: 0.8 };
      case 'schal': { const say = smooth(1.75, 1.9, t) * smooth(2.8, 2.65, t); return { lids: Math.max(0.12, blink(t, [1.3, 3.2, 4.5])), smile: 0.62 + 0.38 * smooth(2.5, 3.1, t), talk: say * (0.12 + 0.45 * Math.abs(Math.sin(t * 8.6) * Math.sin(t * 5.3 + 0.8))), look: [0.45, 0.1], brows: 0.3 + 0.4 * say, tilt: 0.35, arch: 0.4 * say }; }
      default: return { lids: 0.5, smile: 0.7, look: [0, 0], tilt: 0.5 };
    }
  }
  enter(cut: string) {
    this.cut = cut; const n = cut.slice(ID.length), { st } = this, up = n === 'treppe' || n === 'unten' || n === 'maera' || n === 'platz'; for (const p of this.cast) p.reset();
    this.crowned.root.visible = up; this.maera.root.visible = !up; this.joren.root.visible = n !== 'treppe' && n !== 'maera' && n !== 'laterne'; this.lamp.visible = n !== 'treppe'; this.crown.visible = !up; this.motes.mesh.visible = n === 'licht' || n === 'laterne';
    this.joren.fig.mat.u.uFade.value = 1; this.joren.fig.mat.cut(false); this.shafts.visible = false; if (n === 'licht') this.sown = false; this.joren.root.position.set(HIS, 0, treadZ(0)); this.joren.root.rotation.set(0, 0, 0); this.maera.root.position.set(HERS, 0, treadZ(0)); this.maera.root.rotation.set(0, 0, 0); this.crown.position.set(0.86, treadY(2), -1.12); this.crown.rotation.y = 0.5;
    if (n === 'treppe') st.reach(2.2, 2.4, -4.4, 3.6); else if (n === 'unten') st.reach(0.7, 1.4, -2.2, 3.8); else if (n === 'maera') st.reach(1.2, 2.2, -3.3, 1.8); else st.reach(0, 0.8, -0.9, 2.4);
  }
  /** Ringmitte der Laterne: steht neben ihm, wandert auf seine Knie, bleibt in ihrer Hand */
  private hang(t: number) {
    const n = this.cut.slice(ID.length), r = this.ring, k = n === 'unten' ? 0 : n === 'platz' ? smooth(2.2, 3.5, t) : 1, lay = treadY(2) + 0.415; r.set(mix(HERS + 0.02, HIS + 0.16, k), mix(lay, 0.67, k) + 0.16 * Math.sin(PI * k), mix(-1.04, -0.33, k) + 0.1 * Math.sin(PI * k)); if (n === 'laterne') r.set(mix(HIS + 0.16, HERS - 0.03, smooth(-0.6, 1.8, t)), mix(0.67, 1.02, smooth(-0.4, 2, t)), mix(-0.33, -0.34, smooth(-0.4, 2, t))); return r;
  }
  /** Joren wird zu Licht: erst ein warmer Schein von innen, dann lösen sich Funken und ziehen zum Fenster */
  private fade(t: number) {
    const { joren, motes, a } = this, warm = smooth(1.6, 2.9, t), go = smooth(3, 5.3, t), u = joren.fig.mat.u;
    if (!this.sown && t > 1.5) { this.sown = true; joren.root.updateMatrixWorld(true); const r = rng(8), part: [number, number][] = [[B.hips, 0.13], [B.spine, 0.13], [B.chest, 0.15], [B.chest, 0.15], [B.head, 0.12], [B.head, 0.12], [B.armL, 0.07], [B.armR, 0.07], [B.foreL, 0.05], [B.foreR, 0.05], [B.legL, 0.08], [B.legR, 0.08], [B.shinL, 0.07], [B.shinR, 0.07]]; motes.seed((i, o) => { const [b, q] = part[i % part.length]!; joren.fig.boneWorld(b, a, r.range(-q, q), r.range(-0.06, 0.18), r.range(-q, q)); o.copy(a); return 2.2 + r.next() ** 0.8 * 3.1; }); }
    motes.u.uT.value = this.sown ? t : 0; motes.u.uTo.value.set(0, 6.4, 20); motes.u.uLife.value = 6.5; joren.fig.mat.cut(true); u.uDissolveCol.value.set('#ffd890'); u.uFlash.value.set(2.6, 2, 1.15, 0.85 * warm); u.uFade.value = 1 - go; joren.root.visible = go < 0.995;
  }
  /** Hält der Film an, weil etwas noch lädt, atmet das Bild weiter */ private last = -1; private more = 0;
  update({ cut, t: at, dt, live }: Shot) {
    this.more = at === this.last ? this.more + dt : 0; this.last = at; const t = at + this.more, { st, pool, lamp } = this, n = cut.slice(ID.length), puls = 0.93 + 0.07 * Math.sin(live * 5.3) * Math.sin(live * 2.1), away = n === 'unten' || n === 'licht'; this.now = t; st.mood(away ? AWAY : HALL); this.hang(t);
    const w = this.walk[cut] ?? this.seat.her, her = this.crowned.root.visible ? this.crowned : this.maera; w.place(her.root, t, this.walk[cut] ? undefined : 0);
    if (this.joren.root.visible) this.joren.tick(t, dt); her.tick(t, dt);
    if (n === 'licht') this.fade(t); else if (n === 'laterne') { this.motes.u.uT.value = 4.6 + t; this.motes.u.uK.value = 0.6; } if (n === 'licht') this.motes.u.uK.value = 1;
    lamp.position.copy(this.ring); lamp.rotation.set(0.03 * Math.sin(live * 1.3), 0.4, 0.03 * Math.sin(live * 1.7));
    // Wasser: weicht beim Abstieg Stufe um Stufe, unten sinkt es nur noch langsam
    const level = n === 'treppe' ? mix(8.55, 5.3, smooth(0, 6.4, t)) : -0.55 - Math.min(0.8, 0.02 * live), f = Math.floor(level), u = level - f; pool.mesh.position.y = level * RISE; pool.u.uEdge.value = -(f + 1) * DEEP + DEEP * smooth(0.16, 0, u); pool.u.uTime.value = live; pool.u.uStir.value = n === 'treppe' ? 0.6 : 0.25; st.front.value.set(0, -1, n === 'treppe' ? 8.75 * DEEP : away ? -1e5 : 0.02, 0.1);
    // Licht: Kerzenkrone und Laterne
    her.fig.boneWorld(B.head, this.e, 0, 0.42, 0); if (!this.crowned.root.visible) this.e.copy(this.crown.position).y += 0.18; st.lampA.color.set('#ffc46a'); st.lampB.color.set('#ffb867');
    const L = this.f.copy(this.ring); L.y -= 0.26; st.lampA.position.set(L.x, L.y + 0.05, L.z + 0.12); st.lampA.distance = 6; st.lampA.intensity = this.lamp.visible ? 9 * puls : 0; st.lampB.position.copy(this.e).y += 0.12; st.lampB.position.z += 0.25; st.lampB.distance = 5; st.lampB.intensity = (n === 'treppe' ? 10 : n === 'maera' ? 5 : 4) * puls; if (this.lamp.visible) st.lights.set(0, L.x, L.y, L.z, 0.42, '#ffc860', 0.8 * puls);
    pool.light(0, st.lampB.position, '#ffb45a', 0.9); pool.light(1, L, '#ffb45a', this.lamp.visible ? 1 : 0); pool.light(2, this.b.set(0, 5.6, 24), '#9fdcea', 0.8); void ico; void SURF; void line;
  }
}
const WALKING = act({ hip: [0, -0.02, 0], spine: [0.05, 0, 0], chest: [0.05, 0, 0], head: [0.32, 0, 0], R: [0.14, -0.66, 0.42], L: [-0.14, -0.64, 0.42], dR: [0.4, -0.2, 0.9], dL: [-0.4, -0.2, 0.9] }, [{ t: 0 }]);
export const build: Make = (st) => StairSet.build(st);
