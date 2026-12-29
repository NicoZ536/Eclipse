/**
 * Schauplatz `n_close`: das Deck der „Morgenstern“ im Nebel. Der Bug zeigt nach −z, dorthin, wo die Küste liegt und die Sonne steht; die Boote fahren an Steuerbord (+x) vorbei.
 * Weit daneben (x = 300) brennen die drei Signalfeuer. Dass die Boote anlegen, zeigt danach die Zuflucht selbst (sim/world/sea/homecoming).
 */
import '../../props/parts/plan_sea';
import * as THREE from 'three';
import type { FilmCast } from '../../../contracts/film';
import { ease, line } from '../../../film/curve';
import { noise3 } from '../../core/noise';
import { THEMES } from '../../environment/theme';
import { Geo, SURF } from '../../geo/Geo';
import { box, ico, lathe, Part, tube } from '../../geo/Part';
import { C, type Pose } from '../../figures/anim/pose';
import { B, type V3 } from '../../figures/core/rig';
import type { Steps } from '../../figures/core/tables';
import type { ExtraCtx } from '../../figures/model';
import { blinkAt, type Mien } from '../../figures/parts/fineface';
import { act, breathe, sample, shift, type Act } from '../act';
import { HAT_BONE, runa } from '../cast/runa';
import { EASY, Fingers, GRIP as FIST, mixHold, OPEN, type Hold } from '../cast/fingers';
import { filmOnly, without } from '../cast/trim';
import { around, blendGrab, Touch, way, type Grab, type Plan } from '../cast/touch';
import { DAWN, FIELD, MORNING } from '../moods';
import type { Puppet, Role } from '../puppet';
import type { FilmStage, Mood } from '../stage';
import { kit, mix, named, PI, rng, SetBase, smooth, TAU, type FilmSet, type Shot } from './common';
import { lanternGeo } from './dark';

const T = THEMES.mistsea;
/** Höhe des Decks über dem Wasser */ const D = 2.8;
/** Signalfeuer liegen weit neben dem Schiff */ const ISLES = 300;
/** Nabe des Steuerrads, Halbmesser bis zu den Griffen */ const HUB: V3 = [0, D + 1.16, 0.44], GRIP = 0.53;
const HELM = [0, 1.06] as const, RAIL = [2.6, -2.5] as const;

// ---------------------------------------------------------------- Licht
const MIST: Mood = { ...FIELD, sky: { ...FIELD.sky, zen: '#2b3f5e', mid: '#5f7896', hor: '#93a6b4', line: '#16283c', sun: '#ffd9a0', r: 0, halo: 0.1, dark: 0, clouds: 0.15, lit: '#b8c6d0', stars: 0, rays: 0 }, disc: [0.24, 0.0, -1], key: [-0.5, 0.7, 0.45], keyC: '#b9d2ea', keyI: 1.9, amb: '#8fa8c4', ambG: '#5f6f80', ambI: 1.0, fog: '#8499ab', near: 7, far: 60, wind: 0.7, exposure: 1.02, lo: '#0f1f30', hi: '#eef6fb', sat: 0.98, drift: { vel: [0.5, 0.02, 0.35], size: 0.02, color: '#d4e2ea', box: 8, sway: 0.4, light: 0, k: 0.28, long: 1.6, n: 0.35 } };
const CLEAR: Mood = { ...MORNING, sky: { ...MORNING.sky, zen: '#7db0d4', mid: '#f2d3a2', hor: '#ffe0a6', line: '#5b4a4a', r: 0.066, clouds: 0.4, rays: 0.75 }, disc: [0.24, 0.1, -1], key: [0.42, 0.42, -0.9], keyC: '#ffd99c', keyI: 3, amb: '#cfdcec', ambG: '#a99d8c', ambI: 1.15, fog: '#f1dcb4', near: 70, far: 480, wind: 1, drift: null };
/** nah am Gesicht kommt die Sonne von der Seite und lässt ihm seine Form */ const CLEAR_NEAR: Mood = { ...CLEAR, key: [-0.34, 0.4, -1], keyI: 2.4, ambI: 0.82 }, CLEAR_HAT: Mood = { ...CLEAR_NEAR, key: [0.34, 0.42, -1] };

// ---------------------------------------------------------------- Spiel
/** Runa am Steuer: seit hundert Jahren dieselbe Haltung */
const STEER = act({ hip: [0, -0.06, 0], hipR: [0, 0, 0], spine: [0.03, 0, 0], chest: [0, 0, 0], head: [0.04, 0, 0], R: [-0.3, -0.5, 0.6], L: [0.3, -0.5, 0.6], dR: [0, 1, 0], dL: [0, 1, 0], fR: [-0.03, 0, -0.08, 0, 0], fL: [0.04, 0, 0.08, 0, 0] }, [{ t: 0 }]);
/** Etwas Helles: erst die Augen, dann der Kopf, dann richtet sie sich auf */
const SEES = act({ hip: [0, -0.07, 0], spine: [0.05, 0, 0], chest: [0.03, 0, 0], head: [0.1, 0.03, 0], fR: [-0.03, 0, -0.08, 0, 0], fL: [0.04, 0, 0.08, 0, 0] }, [
  { t: 0 }, { t: 1.4, head: [0.12, 0.05, 0.02] }, { t: 2.1, head: [0.0, -0.16, 0], chest: [0, -0.04, 0] }, { t: 2.9, hip: [0, -0.05, 0.01], spine: [0, 0, 0], chest: [-0.05, -0.07, 0], head: [-0.05, -0.26, 0.01] }, { t: 5, chest: [-0.06, -0.08, 0], head: [-0.07, -0.3, 0.03] },
]);
/** Hut ab: Sie sieht dem letzten Boot nach, hebt die Hand zum Hut, nimmt ihn vor die Brust, neigt den Kopf und sieht wieder auf */
const SALUTE = act({ hip: [0, -0.05, 0], hipR: [0, -0.05, 0], spine: [0, 0, 0], chest: [-0.03, -0.08, 0], head: [0, -0.4, 0.03], R: [-0.3, -0.5, 0.6], L: [0.3, -0.5, 0.6], dR: [0, 1, 0], dL: [0, 1, 0], fR: [-0.03, 0, -0.08, 0, 0], fL: [0.04, 0, 0.08, 0, 0] }, [
  { t: 0 }, { t: 1.3, head: [0.02, -0.34, 0.02] }, { t: 2.3, head: [0.14, -0.2, -0.03], chest: [0.02, -0.02, 0.03], hip: [-0.01, -0.06, 0] }, { t: 2.9, head: [0.12, -0.16, -0.02], chest: [0, 0, 0.03] },
  { t: 3.7, head: [-0.02, -0.14, 0.05], chest: [-0.13, -0.04, 0], spine: [-0.08, 0, 0], hip: [0.02, -0.05, -0.03] }, { t: 4.4, head: [0.12, -0.18, 0], chest: [0.0, -0.06, 0], spine: [-0.02, 0, 0] }, { t: 5.2, head: [0.42, -0.14, 0.02], chest: [0.1, -0.05, 0], spine: [0.05, 0, 0] }, { t: 5.9, head: [0.4, -0.14, 0.02] }, { t: 6.8, head: [-0.04, -0.3, 0.05], chest: [-0.05, -0.08, 0], spine: [0, 0, 0] }, { t: 7.6, head: [-0.05, -0.34, 0.06] },
]);
const WATCH = act({ hip: [0.02, -0.05, 0], spine: [0, 0, 0], chest: [-0.02, 0, 0], head: [-0.03, 0, 0], L: [0.24, -0.62, 0.5], dL: [0, 0.4, 1], fR: [-0.02, 0, -0.06, 0, 0], fL: [0.03, 0, 0.05, 0, 0] }, [{ t: 0 }, { t: 3, head: [-0.05, 0.06, 0.03] }, { t: 6, head: [-0.04, 0.02, 0.05], hip: [-0.02, -0.05, 0] }]);
/** Ruderzug: 0 = Blatt taucht ein, bis STROKE zieht sie durch, dann schwingt sie zurück */ const BEAT = 2.5, STROKE = 0.44;
const SIT: Pick<Parameters<typeof act>[0], 'fR' | 'fL'> = { fR: [-0.06, 0.03, 0.62, 0, 0], fL: [0.06, 0.03, 0.62, 0, 0] };
const ROW = act({ hip: [0, -0.43, 0], hipR: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], R: [-0.2, -0.3, 0.7], L: [0.2, -0.3, 0.7], dR: [1, 0, 0], dL: [1, 0, 0], ...SIT }, [{ t: 0 }]);
const KID = act({ hip: [0, -0.36, 0], spine: [0.02, 0, 0], chest: [0, 0, 0], head: [-0.2, 0, 0], R: [-0.3, 0.5, 0.3], L: [0.26, -0.72, 0.32], dR: [0, 1, 0.2], dL: [0, 0, 1], fR: [-0.05, 0.08, 0.5, 0, 0], fL: [0.05, 0.08, 0.5, 0, 0] }, [{ t: 0 }]);
const COOK = act({ hip: [0, -0.34, 0], spine: [0.06, 0, 0], chest: [0.02, 0, 0], head: [-0.02, 0, 0], R: [-0.3, -0.56, 0.46], L: [0.2, 0.32, 0.5], dR: [0.1, 1, 0.2], dL: [0, 0.4, 1], fR: [-0.06, 0.06, 0.5, 0, 0], fL: [0.06, 0.06, 0.5, 0, 0] }, [{ t: 0 }]);

const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), o3 = new THREE.Object3D();
/** halbe Breite des Schiffs über seine Länge */
const beam = (z: number) => (z > -7 ? 3.05 - 0.018 * (z - 0) ** 2 * (z > 0 ? 1 : 0.35) : (3.05 - 0.31) * Math.sqrt(Math.max(0, 1 - ((-7 - z) / 8.2) ** 2)));
const BOW = -15.1, STERN = 5.4;

class ShipSet extends SetBase implements FilmSet {
  private ship = new THREE.Group(); private isles = new THREE.Group(); private open = new THREE.Group(); private wheel = new THREE.Group(); private lead = new THREE.Group(); private rest: { g: THREE.Group; oars: THREE.Mesh[]; x: number; z: number; ph: number }[] = [];
  private oars: THREE.Group[] = []; private fires: THREE.Mesh[] = []; private walls!: THREE.InstancedMesh; private glints!: THREE.InstancedMesh; private sea!: THREE.Mesh; private lamp!: THREE.Mesh; private bowLamp!: THREE.Mesh;
  private fingers!: Fingers; private captain!: Puppet; private rower!: Puppet; private kid!: Puppet; private cook!: Puppet; private hands = new Touch((t) => this.captainPlan(t), 0.16); private pull = new Touch((t) => this.oarPlan(t), 0.1); private cut = ''; private live = 0; private turn = 0; private taken = false;
  static *build(st: FilmStage, _cast: FilmCast): Steps<ShipSet> {
    const s = new ShipSet(st); s.group.add(s.ship, s.isles, s.open); s.ship.add(s.wheel); s.open.add(s.lead);
    yield* s.buildShip(); yield* s.buildSea(); yield* s.buildIsles(); yield* s.buildBoats(); yield* s.people(); return s;
  }

  // ---------------------------------------------------------------- Bauten
  private *buildShip(): Steps {
    const { st, ship } = this, k = kit(T, 71), g = k.g, plank = k.wood({ c: '#a58a68', lo: '#5a4a40', vary: 0.16, edge: 0.5 }), dark = k.wood({ c: '#6f5a4a', lo: '#33292c', vary: 0.12 }), teal = k.wood({ c: '#4f8a86', lo: '#2a4d52', vary: 0.08, vivid: true }), brass = k.metal({ c: '#d8b05a', lo: '#7a5a2a', vivid: true }), rope = k.cloth({ c: '#c9b58c', lo: '#83704e', vivid: false });
    for (let i = -7; i <= 7; i++) { const x = i * 0.42; let z0 = STERN; const z1 = (() => { let z = BOW; while (beam(z) < Math.abs(x) + 0.2 && z < -7) z += 0.1; return z; })(); if (Math.abs(x) > 2.75) z0 = 3.6; let z = z0; while (z > z1 + 0.2) { const l = Math.min(z - z1, 2.6 + ((i * 7 + Math.round(z * 3)) % 5) * 0.35); g.add(box(0.4, 0.09, l - 0.02, 0.018).move(x, D - 0.09 + ((i + Math.round(z)) % 3) * 0.004, z - l / 2), plank); z -= l; } }
    // Rumpf: zwei Seiten aus Planken, ein farbiger Streifen, Heckspiegel
    for (const s of [1, -1]) { const p = new Part(), n = 26, m = 7, band = new Part(); for (let i = 0; i <= n; i++) { const z = STERN + ((BOW - STERN) * i) / n, b = Math.max(0.03, beam(z)) + 0.1; for (let j = 0; j <= m; j++) { const y = D + 0.16 - (j / m) * (D + 0.9), k2 = 1 - 0.22 * (j / m) ** 2.2; p.vert(s * b * k2, y + 0.012 * Math.sin(j * 9), z - (z < -12 ? 0.5 * (1 - j / m) : 0)); } for (const y of [D - 0.62, D - 0.34]) band.vert(s * (b * (1 - 0.22 * ((D + 0.16 - y) / (D + 0.9)) ** 2.2) + 0.03), y, z - (z < -12 ? 0.35 : 0)); }
      for (let i = 0; i < n; i++) { for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; s > 0 ? p.quad(a, a + 1, a + m + 2, a + m + 1) : p.quad(a, a + m + 1, a + m + 2, a + 1); } const a = i * 2; s > 0 ? band.quad(a, a + 2, a + 3, a + 1) : band.quad(a, a + 1, a + 3, a + 2); } g.add(p, { ...dark, c: '#8a705a', lo: '#3d2f30' }); g.add(band, teal);
      // Reling: Handlauf, Pfosten, zwei Taue
      const run = Array.from({ length: 22 }, (_, i): V3 => { const z = STERN + ((BOW + 0.5 - STERN) * i) / 21; return [s * Math.max(0.05, beam(z) - 0.05), D + 0.98, z]; }); g.add(tube(run, [0.062], 6), k.wood({ c: '#b0906a', lo: '#5c4636' })); for (const y of [0.36, 0.68]) g.add(tube(run.map(([x, , z], i): V3 => [x, D + y - 0.03 * (i % 2), z]), [0.02], 4), rope); run.forEach(([x, , z]) => g.add(lathe([[0.065, 0], [0.04, 0.12], [0.055, 0.5], [0.04, 0.86], [0.06, 0.94]], 7).move(x, D, z), dark)); yield; }
    g.add(box(5.0, D + 0.5, 0.16, 0.03).move(0, -0.4, STERN), { ...dark, c: '#8a705a' }); g.add(tube([[-2.55, D + 0.98, STERN], [2.55, D + 0.98, STERN]], [0.062], 6), dark); for (let i = -3; i <= 3; i++) g.add(lathe([[0.065, 0], [0.04, 0.12], [0.055, 0.5], [0.04, 0.86], [0.06, 0.94]], 7).move(i * 0.78, D, STERN), dark);
    // Mast mit gerefftem Segel, Wanten, Bugspriet
    g.add(tube([[-0.0, D - 0.1, -6.2], [0.02, D + 5, -6.25], [0, D + 11, -6.3]], [0.21, 0.17, 0.09], 9), dark); g.add(tube([[-3.4, D + 6.6, -6.0], [3.4, D + 6.6, -6.0]], [0.09], 6), dark); { const roll = Array.from({ length: 15 }, (_, i): V3 => [-3.1 + i * 0.443, D + 6.42 - 0.05 * Math.sin(i * 1.7) - 0.04 * (i % 2), -5.92]); g.add(tube(roll, roll.map((_, i) => 0.17 + 0.04 * Math.sin(i * 2.3)), 8, 0.12, 3), k.cloth({ c: '#e4dcc4', lo: '#a89c80', vivid: false })); for (const p of roll.filter((_, i) => i % 2)) g.add(lathe([[0.2, -0.02], [0.2, 0.02]], 9).rotZ(PI / 2).move(...p), rope); }
    for (const s of [1, -1]) { for (const z of [-5, -6.2, -7.4]) g.add(tube([[s * (beam(z) - 0.05), D + 0.98, z], [s * 0.12, D + 8.2, -6.26]], [0.02], 4), rope); for (let i = 1; i < 6; i++) { const f = i / 8.2, a = beam(-5) - 0.05, x = s * (a + (0.12 - a) * f), y = D + 0.98 + 7.2 * f; g.add(tube([[x, y, -5 - 1.26 * f], [x, y, -7.4 + 1.14 * f]], [0.014], 3), rope); } } g.add(tube([[0, D + 0.5, -13.6], [0, D + 1.7, -19]], [0.14, 0.06], 7), dark); g.add(tube([[0, D + 1.65, -18.8], [0, D + 9.6, -6.35]], [0.016], 3), rope); yield;
    // Steuersäule und Rad
    g.add(box(0.36, 0.08, 0.6, 0.02).move(0, D, HUB[2] - 0.22), dark); g.add(lathe([[0.15, 0], [0.11, 0.2], [0.12, 0.9], [0.12, 0.98], [0.1, 1.1], [0.04, 1.16]], 8).move(0, D, HUB[2] - 0.22), dark); g.add(lathe([[0.126, 0.92], [0.132, 0.96], [0.126, 1.0]], 12, 0, false).move(0, D, HUB[2] - 0.22), brass); st.mesh(g, ship); yield;
    const h = kit(T, 72), wood = h.wood({ c: '#b58a58', lo: '#5f4230', vary: 0.08 }), ring = (r: number, t: number) => tube(Array.from({ length: 25 }, (_, i): V3 => [Math.cos((i / 24) * TAU) * r, Math.sin((i / 24) * TAU) * r, 0]), [t], 7); h.g.add(ring(0.38, 0.034).scale(1, 1, 1.15), wood); h.g.add(ring(0.38, 0.012).move(0, 0, 0.034), h.metal({ c: '#d8b05a', lo: '#7a5a2a', vivid: true })); h.g.add(lathe([[0.02, -0.09], [0.075, -0.07], [0.09, 0], [0.075, 0.07], [0.03, 0.1], [0, 0.11]], 10).rotX(PI / 2), h.metal({ c: '#d8b05a', lo: '#7a5a2a', vivid: true }));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + PI / 8; h.g.add(lathe([[0.018, 0.06], [0.024, 0.2], [0.017, 0.34], [0.024, 0.41], [0.016, 0.45], [0.027, 0.52], [0.024, 0.59], [0.008, 0.62]], 7).rotZ(a - PI / 2), wood); } this.wheel.add(st.mesh(h.g, this.wheel)); this.wheel.position.set(...HUB);
    this.lamp = new THREE.Mesh(st.own(lanternGeo().build()), st.mat); this.lamp.scale.setScalar(1.5); this.lamp.position.set(-2.1, D + 1.72, STERN - 0.35); ship.add(this.lamp); { const a = kit(T, 73); a.g.add(tube([[-2.1, D, STERN - 0.1], [-2.1, D + 1.9, STERN - 0.1], [-2.1, D + 2.05, STERN - 0.35]], [0.045, 0.04, 0.026], 6), a.metal({ c: '#8a7a58', lo: '#3f3828' })); st.mesh(a.g, ship); } yield;
    for (const [n, x, z, a] of [['barrel', -2.4, -1.6, 0], ['crate', -2.3, -2.9, 0.3]] as const) this.prop(n, 0, x, D, z, a, 0.8, T, ship); yield;
  }
  private *buildSea(): Steps {
    const { st } = this, wave = (x: number, z: number) => 0.13 * Math.sin(x * 0.34 + 1.3 * Math.sin(z * 0.11)) * Math.sin(z * 0.41) + 0.2 * (noise3(x * 0.09, 1, z * 0.13, 3) - 0.5); this.sea = st.mesh(st.land(wave, -170, 170, -190, 70, 110, 100, { c: '#6f98a6', lo: '#3d6476', top: '#8fb2b8', topAmt: 0.25, vary: 0.05, surf: SURF.leaf, smooth: true }), this.group, false); yield;
    const c = new Geo(4), lens = new Part(); for (let i = 0; i <= 8; i++) { const x = (i / 8) * 2 - 1, h = 0.055 * (1 - x * x); lens.vert(x, 0.07 * (1 - x * x), h); lens.vert(x, 0.05 * (1 - x * x), -h); } for (let i = 0; i < 8; i++) lens.quad(i * 2, i * 2 + 2, i * 2 + 3, i * 2 + 1); c.add(lens, { c: '#fff1cf', glow: 0.6, noAo: true, vary: 0, edge: 0, surf: SURF.air }); this.glints = st.own(new THREE.InstancedMesh(st.own(c.build()), st.mat, 190)); this.glints.frustumCulled = false; this.group.add(this.glints);
    // Nebelwand vor dem Bug: bauschige Bänke, die auseinandergleiten
    this.walls = st.own(new THREE.InstancedMesh(st.own(bank()), st.mat, BANKS.length)); this.walls.frustumCulled = false; this.group.add(this.walls); yield;
    // Küste: heller Strand, Dünen, dahinter Hügel und ein paar Dächer
    const shore = kit(THEMES.woods, 74), sand = (x: number, z: number) => -0.7 + 1.5 * smooth(-104, -112, z + 4 * Math.sin(x * 0.05)) + 1.6 * noise3(x * 0.06, 2, z * 0.09, 5) * smooth(-108, -122, z) + 7 * smooth(-128, -165, z) * (0.6 + noise3(x * 0.02, 3, 0, 8)); shore.g.merge(st.land(sand, -150, 190, -186, -98, 80, 22, { c: '#f0dba6', lo: '#c7a56c', top: '#b7b878', topAmt: 0.0, vary: 0.05, surf: SURF.leaf, smooth: true })); this.village(shore, sand); st.mesh(shore.g, this.open, false); yield;
    this.prop('sea_stack', 0, -26, -0.5, -58, 0, 2.6, T, this.open); this.prop('sea_stack', 2, -36, -0.5, -74, 1, 3.2, T, this.open); yield;
  }
  /** Fischerdorf in drei Gruppen, dazwischen Kiefern und die Masten der Boote am Strand */
  private village(k: ReturnType<typeof kit>, ground: (x: number, z: number) => number) {
    const r = rng(58), house = (x: number, z: number, ry: number, w0: number, h: number, d: number, top: number, c: string, smoke: boolean) => {
      const y = ground(x, z) - 0.5, put = (p: Part) => p.rotY(ry).move(x, y, z), a = w0 / 2 + 0.35, b = d / 2 + 0.4, roof = new Part(); for (const [u, t, q] of [[-a, h - 0.1, b], [a, h - 0.1, b], [a, h - 0.1, -b], [-a, h - 0.1, -b], [-a + 0.2, h + top, 0], [a - 0.2, h + top, 0]] as const) roof.vert(u, t, q); roof.quad(0, 1, 5, 4).quad(2, 3, 4, 5).tri(1, 2, 5).tri(3, 0, 4).quad(3, 2, 1, 0);
      k.g.add(put(box(w0, h, d, 0.08)), k.wood({ c: '#e2cfab', lo: '#a08a70' })); k.g.add(put(roof), k.wood({ c, lo: '#6a4238' })); k.g.add(put(box(0.8, 1.5, 0.12, 0.02).move(-w0 * 0.2, 0.3, d / 2)), k.wood({ c: '#5f4a42' })); k.g.add(put(box(0.7, 0.65, 0.12, 0.02).move(w0 * 0.24, h * 0.5, d / 2)), k.glow('#ffd58a', 0.7)); k.g.add(put(box(0.55, 1.5, 0.55, 0.04).move(w0 * 0.28, h + top * 0.4, -0.2)), k.stone({ topAmt: 0 })); if (smoke) k.smoke(x + 1, y + h + top + 0.6, z, 7, 0.3);
    };
    const RED = '#b8644c', BROWN = '#9a7458', STRAW = '#c09a60', SLATE = '#7d7f92';
    ([[-39, -121, 0.5, 5.2, 3.2, 4, 2.3, RED, 1], [-32.5, -117, -0.35, 3.6, 2.5, 3.2, 1.8, STRAW, 0], [-28, -124, 0.15, 6.4, 4.4, 4.2, 2.8, SLATE, 0], [-22, -118, 0.9, 3.8, 2.6, 3.2, 2, BROWN, 0], [6, -119, -0.6, 4.4, 2.8, 3.6, 2.1, BROWN, 0], [11.5, -125, 0.2, 5.6, 5.4, 4.4, 2.6, RED, 1], [18, -121, 0.75, 4, 2.6, 3.2, 1.9, STRAW, 0], [24, -128, -0.2, 6.2, 3.4, 4.4, 2.6, SLATE, 1], [28.5, -119, -0.9, 3.4, 2.3, 3, 1.7, RED, 0], [60, -120, 0.4, 5, 3, 4, 2.2, STRAW, 0], [67, -126, -0.3, 6, 4.2, 4.2, 2.7, BROWN, 1], [73, -119, 0.8, 3.8, 2.4, 3.2, 1.8, RED, 0]] as const).forEach(([x, z, a, w0, h, d, t, c, s]) => house(x, z, a, w0, h, d, t, c, !!s));
    for (const [x, z, s] of [[-45, -124, 1.2], [-36, -130, 1.5], [-17, -122, 1], [-14.5, -127, 1.35], [1.5, -127, 1.3], [14.5, -133, 1.6], [33.5, -124, 1.1], [37, -130, 1.45], [47, -126, 1.2], [50, -132, 1.5], [55.5, -128, 1.05], [79, -125, 1.3]] as const) { const y = ground(x, z) - 0.4; k.g.add(lathe([[0.32 * s, 0], [0.22 * s, 2.4 * s]], 6).move(x, y, z), k.wood({ c: '#7a5f4a', lo: '#4a3a34' })); for (let i = 0; i < 4; i++) k.g.add(lathe([[(2.3 - i * 0.5) * s, 0], [(1.2 - i * 0.3) * s, 1.1 * s], [0.05, 2.2 * s]], 8).rough(0.16 * s, 1.2, i + x).move(x, y + (1.5 + i * 1.25) * s, z), { c: '#8c9a6c', lo: '#566449', vary: 0.08, surf: SURF.leaf }); }
    for (const [x, z, h] of [[-25, -108.5, 6.4], [-3, -109, 5.4], [2.5, -108, 7.4], [33, -108.5, 6], [41, -109, 5.2], [57, -108, 6.6]] as const) { const tilt = r.range(-0.1, 0.1), y = 0.1; k.g.add(tube([[x, y, z], [x + tilt * h, y + h, z]], [0.13, 0.07], 5), k.wood({ c: '#7d6450' })); k.g.add(tube([[x - 1.3 + tilt * h * 0.75, y + h * 0.75, z], [x + 1.3 + tilt * h * 0.75, y + h * 0.78, z]], [0.07], 4), k.wood({ c: '#7d6450' })); k.g.add(lathe([[0.1, 0], [1.1, 0.5], [1.35, 1]], 9).scale(1, 1, 2.2).rotY(PI / 2 + tilt * 3).move(x, y - 0.3, z), k.wood({ c: '#8a6a50', lo: '#4c3a34' })); }
  }
  private *buildIsles(): Steps {
    const { st, isles } = this; isles.position.x = ISLES;
    for (const [i, [x, z, s]] of FIRES.entries()) {
      this.prop('sea_stack', 1, x, -0.4, z, i * 1.3, s, T, isles); this.prop('rock_large', i % 2, x + 1.7 * s, -0.5, z + 0.5 * s, i, s * 0.9, T, isles); this.prop('rock_large', (i + 1) % 2, x - 1.5 * s, -0.7, z + 0.8 * s, i * 2, s * 0.8, T, isles); if (!i) { this.prop('stilt_hut', 0, x - 9.5, -0.5, z - 7.5, 0.5, 1, T, isles); this.prop('jetty', 0, x - 5.2, 0, z - 3.6, 0.5, 1, T, isles); }
      const top = 2.62 * s - 0.4, k = kit(T, 80 + i), log = k.wood({ c: '#7a5a42', lo: '#2f2224' }); for (let j = 0; j < 9; j++) { const a = (j / 9) * TAU; k.g.add(tube([[Math.sin(a) * 0.72, 0, Math.cos(a) * 0.72], [Math.sin(a + 0.4) * 0.12, 1.5, Math.cos(a + 0.4) * 0.12]], [0.095, 0.06], 5), log); } const pile = st.mesh(k.g, isles); pile.position.set(x, top, z); pile.scale.setScalar(s * 0.85);
      const f = kit(T, 84 + i); for (let j = 0; j < 11; j++) { const a = j * 2.4, d = j ? 0.2 + (j % 3) * 0.17 : 0; f.flame(Math.sin(a) * d, 0.1, Math.cos(a) * d, j ? 0.34 + ((j * 5) % 7) * 0.09 : 1.15, ['#ff8f2e', '#ffb545', '#ffd36a'][j % 3]!); } f.sparks(22, 0, 0.8, 0, { r: 0.6, h: 5, s: 0.055 }); f.smoke(0.1, 2.2, 0, 6.5, 0.16, '#c9ced6', '#7f8a9c'); const m = st.mesh(f.g, isles, false); m.position.set(x, top + 0.1, z); m.scale.setScalar(s * 0.85); this.fires.push(m); yield;
    }
  }
  private *buildBoats(): Steps {
    const { st } = this, hull = st.own(rowboat().build()), crew = [0, 1, 2].map((i) => st.own(passengers(i).build())), oar = st.own(oarGeo().build());
    const add = (g: THREE.Group, side: number) => { const p = new THREE.Group(), m = new THREE.Mesh(oar, st.mat); m.castShadow = true; m.scale.x = side; p.add(m); p.position.set(side * PIVOT[0], PIVOT[1], PIVOT[2]); g.add(p); return p; };
    { const m = new THREE.Mesh(hull, st.mat); m.castShadow = m.receiveShadow = true; this.lead.add(m); this.oars = [add(this.lead, 1), add(this.lead, -1)]; this.bowLamp = new THREE.Mesh(st.own(lanternGeo().build()), st.mat); this.bowLamp.scale.setScalar(1.1); this.lead.add(this.bowLamp); const p = kit(T, 78); p.g.add(tube([[0, 0.5, -1.95], [0, 1.5, -2.02], [0, 1.62, -1.86]], [0.03, 0.026, 0.018], 5), p.wood({ c: '#8a6a4a', lo: '#3f2f28' })); st.mesh(p.g, this.lead); this.bowLamp.position.set(0, 1.58, -1.86); }
    for (const [i, [x, z]] of FLEET.entries()) { const g = new THREE.Group(); for (const geo of [hull, crew[i % 3]!]) { const m = new THREE.Mesh(geo, st.mat); m.castShadow = m.receiveShadow = true; g.add(m); } const oars = [add(g, 1), add(g, -1)] as unknown as THREE.Mesh[]; this.open.add(g); this.rest.push({ g, oars, x, z, ph: i * 0.83 }); } yield;
  }
  private *people(): Steps {
    const { st } = this;
    const cap = this.hands.role({ soft: 0.6, play: (P, t, dt) => this.playCaptain(P, t, dt), mien: (t) => this.captainFace(t) }), after = cap.after!; cap.after = (c, t) => { after(c, t); this.wearHat(c, t); };
    this.captain = this.hands.bind(this.puppet((this.fingers = new Fingers(st, filmOnly(st, yield* runa()), ['R', 'L'], 1.05)).model, cap, this.ship)); yield;
    this.rower = this.pull.bind(this.puppet(without(st, yield* named('npc_swantje', 1), /^wpnR$/, 'film_swantje'), this.pull.role({ soft: 0.5, play: (P, t, dt) => this.playRower(P, t, dt), mien: (t) => ({ lids: blinkAt(this.live, 1.4), smile: 0.45 + 0.35 * ease(1.4, 2.4, t), brows: 0.25, tilt: 0.3, talk: 0.12 * Math.max(0, Math.sin(TAU * this.beat())), look: [0.35, 0.25] }) }), this.lead)); yield;
    this.kid = this.puppet(yield* named('npc_kid', 0.85), { soft: 0.5, play: (P, t) => { sample(KID, t, P); breathe(P, this.live, 1.2, 0.4); const s = Math.sin(this.live * 8.4), on = ease(0.2, 0.9, t); P[C.R]! += 0.2 * s * on; P[C.R + 1]! += 0.18 * on; P[C.chest + 2]! += 0.05 * s * on; P[C.hipR + 1]! += 0.04 * s; P[C.head + 2]! += 0.05 * Math.sin(this.live * 4.2); }, mien: () => ({ lids: blinkAt(this.live, 3), smile: 0.95, talk: 0.35 + 0.25 * Math.sin(this.live * 6), brows: 0.6, look: [0, 0.3] }) }, this.lead); yield;
    this.cook = this.puppet(yield* named('npc_onno', 0.85), { soft: 0.4, play: (P, t) => { sample(COOK, t, P); breathe(P, this.live, 1.3, 0.24); P[C.head + 1]! += 0.18 * Math.sin(this.live * 0.7); P[C.R + 1]! += 0.05 * Math.sin(this.live * 2.5); } }, this.lead); yield;
  }

  // ---------------------------------------------------------------- Rad, Hut und Ruder
  private spoke(i: number): V3 { const a = this.turn + (i / 8) * TAU + PI / 8; return [HUB[0] + Math.cos(a) * GRIP, HUB[1] + Math.sin(a) * GRIP, HUB[2]]; }
  private hold(side: 'R' | 'L', i: number): Grab { const p = this.spoke(i), a = this.turn + (i / 8) * TAU + PI / 8; return around(side, p, [-Math.cos(a), -Math.sin(a) + 0.1, 0.12], [side === 'R' ? 0.12 : -0.12, -0.1, -1], 1, side === 'R' ? 0.005 : 0.03); }
  private captainPlan(t: number): ReturnType<Plan> {
    const R = this.hold('R', 0), L = this.hold('L', 3); if (this.cut === 'n_close_end') return { R: HAT_HELD, L: { at: [2.94, D + 1.04, RAIL[1] - 0.5], fingers: [0.9, -0.3, -0.3], palm: [-0.3, -1, 0], hollow: 0.03 } };
    if (this.cut === 'n_close_hands') { const k = ease(0.7, 1.15, t), off: Grab = { at: [L.at[0] - 0.05 * ease(0.7, 1, t) + 0.0, L.at[1] + 0.05 * k - 0.62 * ease(1.25, 2.4, t), L.at[2] + 0.1 * k + 0.5 * ease(1.2, 2.4, t)], fingers: [0.05, 0.1 - 0.95 * ease(1.2, 2.2, t), -0.95 + 0.7 * ease(1.2, 2.2, t)], palm: [0.85, -0.4 * k, 0], hollow: 0.02 }; return { R: HAT_HELD, L: { ...blendGrab(L, off, k), k: 1 - ease(2.2, 3, t) } }; }
    if (this.cut !== 'n_close_hat') return { R, L };
    const reach = ease(1.45, TAKE, t), lift = ease(TAKE + 0.15, TAKE + 1.8, t); if (lift <= 0) { const b = this.brim(), g = blendGrab({ ...R, at: this.toOwn(R.at), fingers: this.dirOwn(R.fingers), palm: this.dirOwn(R.palm), own: true }, b, reach); g.at = [g.at[0] - 0.2 * Math.sin(reach * PI), g.at[1] + 0.03 * Math.sin(reach * PI), g.at[2] + 0.12 * Math.sin(reach * PI)]; g.own = true; return { R: g, L }; }
    const g = blendGrab(this.brim(), HAT_HELD, lift); /* seitlich am Gesicht vorbei */ g.at = [g.at[0] - 0.4 * Math.sin(Math.min(1, lift * 1.1) * PI), g.at[1] + 0.22 * Math.sin(Math.min(1, lift * 1.6) * PI), g.at[2] + 0.2 * Math.sin(lift * PI)]; g.own = true; return { R: g, L };
  }
  private toOwn(p: V3): V3 { const r = this.captain.root; v.set(...p).sub(r.position).applyQuaternion(q.copy(r.quaternion).invert()).divideScalar(r.scale.x); return [v.x, v.y, v.z]; }
  private dirOwn(p: V3): V3 { v.set(...p).applyQuaternion(q.copy(this.captain.root.quaternion).invert()); return [v.x, v.y, v.z]; }
  /** Krempe rechts vorn, dort fasst sie den Hut an; folgt dem Kopf */
  private brim(): Grab { const S = this.captain.fig.S, h = S.q[B.head]!; v.set(...BRIM).applyQuaternion(h).add(S.p[B.head]!); w.set(0.4, 0.86, -0.12).applyQuaternion(h); const at: V3 = [v.x, v.y, v.z], f: V3 = [w.x, w.y, w.z]; w.set(0, -0.15, -1).applyQuaternion(h); return { ...around('R', at, [w.x, w.y, w.z], f), own: true }; }
  /** Hut sitzt auf dem Kopf, bis die Hand ihn hat; dann dreht er sich um ihren Griff vor die Brust */
  private wearHat(c: ExtraCtx, t: number) {
    const i = c.rig.id(HAT_BONE), S = c.S, off = this.cut === 'n_close_end' || this.cut === 'n_close_hands', on = off || (this.cut === 'n_close_hat' && t > TAKE + 0.12); this.taken = on; S.s[i] = 1; S.p[i]!.copy(S.rest[i]!).sub(S.rest[B.head]!).applyQuaternion(S.q[B.head]!).add(S.p[B.head]!); S.q[i]!.copy(S.q[B.head]!); if (!on) return;
    const k = off ? 1 : ease(TAKE + 0.4, TAKE + 1.35, t); q.copy(S.q[B.chest]!).multiply(AT_CHEST); S.q[i]!.slerp(q, k); // Griffpunkt des Huts liegt in der Faust
    v.set(...BRIM).add(S.rest[B.head]!).sub(S.rest[i]!).applyQuaternion(S.q[i]!); S.p[i]!.copy(S.p[B.wpnR]!).sub(v);
  }
  /** Finger: am Rad geschlossen, an der Krempe zwischen Daumen und Fingern, sonst locker */
  private pose(t: number) {
    const { cut } = this; let R = AT_SPOKE, L = AT_SPOKE; if (cut === 'n_close_hat') R = mixHold(mixHold(AT_SPOKE, { ...OPEN, spread: 0.35 }, ease(1.45, 1.8, t)), AT_BRIM, ease(TAKE - 0.3, TAKE + 0.05, t));
    if (cut === 'n_close_hands') { R = AT_BRIM; L = mixHold(mixHold(AT_SPOKE, { ...OPEN, spread: 0.6 }, ease(0.5, 1.0, t)), EASY, ease(1.6, 2.6, t)); } if (cut === 'n_close_end') { R = AT_BRIM; L = { curl: 0.4, joints: [0.5, 0.9, 0.7], thumb: 0.2, out: 0.3 }; } this.fingers.set('R', R); this.fingers.set('L', L);
  }
  /** Stand im Ruderzug 0..1 */ private beat() { return (((this.live / BEAT) % 1) + 1) % 1; }
  private sweep(u: number) { const pull = u < STROKE ? ease(0, STROKE, u) : 1 - ease(STROKE, 1, u); return { angle: mix(0.62, -0.42, pull), dip: u < STROKE ? 0.36 + 0.02 * Math.sin((u / STROKE) * PI) : 0.36 - 0.42 * Math.sin(((u - STROKE) / (1 - STROKE)) * PI) ** 0.75, pull }; }
  private oarPlan(_t: number): ReturnType<Plan> {
    const { angle, dip } = this.sweep(this.beat()), at = (s: 1 | -1): V3 => { v.set(-s * INNER * Math.cos(angle) * Math.cos(dip), INNER * Math.sin(dip), INNER * Math.sin(angle)); return [s * PIVOT[0] + v.x, PIVOT[1] + v.y, PIVOT[2] + v.z]; };
    // Swantje sitzt mit dem Gesicht zum Heck (+z): Ihre Rechte liegt bei −x
    return { R: around('R', at(-1), [1, 0.08, 0.1], [0.05, 0.05, 1]), L: around('L', at(1), [-1, 0.08, 0.1], [-0.05, 0.05, 1], 1, 0.012) };
  }

  // ---------------------------------------------------------------- Haltung und Miene
  private playCaptain(P: Pose, t: number, dt: number) {
    const a: Act = this.cut === 'n_close_wheel' ? SEES : this.cut === 'n_close_hat' ? SALUTE : this.cut === 'n_close_end' ? WATCH : this.cut === 'n_close_hands' ? SALUTE : STEER; sample(a, this.cut === 'n_close_hands' ? 7.6 : t, P); breathe(P, this.live, 1, 0.2); shift(P, this.live + 2, this.cut === 'n_close_end' ? 0.7 : 0.35);
    if (this.cut === 'n_close_hat') P[C.chest]! -= 0.06 * ease(6.0, 6.6, t) * (1 - ease(6.8, 7.4, t)); this.hands.lean(P, dt);
  }
  private playRower(P: Pose, t: number, dt: number) {
    const u = this.beat(), { pull } = this.sweep(u); sample(ROW, t, P); P[C.hipR]! += mix(0.2, -0.16, pull); P[C.spine]! += mix(0.2, -0.12, pull); P[C.chest]! += mix(0.12, -0.1, pull); P[C.head]! += mix(-0.4, 0.2, pull) * 0.8; breathe(P, this.live, 0.6, 1 / BEAT);
    // Zwischen zwei Zügen sieht sie zum Schiff hinauf
    const up = ease(1.3, 2.0, t); P[C.head + 1]! -= 0.55 * up; P[C.head]! -= 0.2 * up; this.pull.lean(P, dt);
  }
  private captainFace(t: number): Mien {
    const lids = blinkAt(this.live, 4.9); switch (this.cut) {
      case 'n_close_wheel': { const glare = ease(2.2, 2.7, t) * (1 - 0.55 * ease(3.4, 4.6, t)); return { lids: Math.max(lids, 0.06 + 0.42 * glare), brows: -0.1 + 0.75 * ease(1.8, 2.4, t), tilt: 0.7 * ease(2, 3.2, t), smile: -0.12 + 0.14 * ease(3.4, 5, t), talk: 0.2 * ease(2.5, 3.2, t), look: [-0.7 * ease(1.5, 1.8, t) * (1 - ease(2.4, 3, t)), 0.05] }; }
      case 'n_close_hat': return { lids: Math.max(lids, 0.96 * ease(4.6, 5.1, t) * (1 - ease(6.0, 6.5, t)), 0.12), brows: 0.25 + 0.35 * ease(0.3, 1.2, t), tilt: 0.55 + 0.35 * ease(4, 5, t), smile: 0.05 + 0.2 * ease(1, 2, t) + 0.55 * ease(6.2, 7.2, t), /* zählt still mit */ talk: 0.14 * Math.max(0, Math.sin(t * 7.5)) * (1 - ease(1.2, 1.5, t)), look: [-0.35 + 0.1 * Math.sin(t * 2.4) * (1 - ease(1.2, 1.6, t)), 0] };
      case 'n_close_end': return { lids, smile: 0.7, brows: 0.3, tilt: 0.5 };
      default: return { lids: Math.max(lids, 0.08), brows: -0.1 };
    }
  }

  // ---------------------------------------------------------------- Bild
  enter(cut: string) {
    const { st, captain } = this; this.cut = cut; for (const p of this.cast) { p.reset(); p.fig.rest(); } this.hands.reset(); this.pull.reset(); const fire = cut === 'n_close_fire', row = cut === 'n_close_row'; this.ship.visible = !fire; this.isles.visible = fire; this.open.visible = !fire && cut !== 'n_close_wheel'; captain.root.visible = !row; this.lead.visible = cut === 'n_close_row' || cut === 'n_close_boats' || cut === 'n_close_end'; for (const p of [this.rower, this.kid, this.cook]) p.root.visible = this.lead.visible; this.turn = 0;
    if (cut === 'n_close_end') captain.at(RAIL[0], D, RAIL[1], 2.15); else captain.at(HELM[0], D, HELM[1], PI); this.rower.at(0, 0.14, 0, 0); this.kid.at(-0.05, 0.2, 1.28, -PI / 2 + 0.25); this.cook.at(0, 0.18, -1.02, PI);
    if (fire) st.reach(ISLES, 2, 0, 7); else if (row) st.reach(6.2, 0.8, -4, 4.4); else if (cut === 'n_close_boats' || cut === 'n_close_end') st.reach(0.8, D, -1.5, 7); else st.reach(0, D + 1.1, 0.8, 2.6);
    if (!fire && !row) for (let i = 0; i < 16; i++) captain.tick(0, 1 / 30); if (this.lead.visible) for (let i = 0; i < 10; i++) for (const p of [this.rower, this.kid, this.cook]) p.tick(0, 1 / 30);
  }
  update({ cut, t, dt, live }: Shot) {
    const { st, lead } = this; this.live = live; const fire = cut === 'n_close_fire', torn = fire || cut === 'n_close_wheel' ? 0 : cut === 'n_close_boats' ? ease(0.3, 4.2, t) : 1;
    // Das Rad arbeitet in der Dünung mit; losgelassen dreht es sich von allein weiter
    const free = Math.max(0, t - 0.95); this.turn = 0.035 * Math.sin(live * 0.8) + (cut === 'n_close_hands' ? 0.5 * (1 - Math.exp(-free * 0.7)) - 0.16 * Math.exp(-free * 0.5) * Math.sin(free * 2.6) : 0); if (cut === 'n_close_end') this.turn = 0.35 + 0.22 * Math.sin(live * 0.62); this.wheel.rotation.z = this.turn;
    if (fire) this.signal(t, live); else this.daylight(cut, t, live);
    if (lead.visible) { const go = BEAT * 0.5; const z = cut === 'n_close_row' ? -1.6 - go * t : cut === 'n_close_boats' ? -9 - go * t : -34 - go * t, x = cut === 'n_close_row' ? 6.4 : cut === 'n_close_boats' ? 6.2 : 13; this.float(lead, x, z, 0.4); lead.scale.setScalar(1); this.swing(this.oars, this.beat()); }
    for (const b of this.rest) { const z = cut === 'n_close_row' ? b.z - 6 - 1.2 * t : cut === 'n_close_end' ? b.z - 24 - 1.2 * t : b.z - 1.2 * t; this.float(b.g, b.x, z, b.ph); this.swing(b.oars, (((live + b.ph * 1.7) / BEAT) % 1 + 1) % 1); }
    this.pose(t); for (const p of this.cast) if (p.root.visible && p.root.parent?.visible) p.tick(t, dt);
    this.water(cut, live); this.curtain(torn, live, fire);
  }
  private float(g: THREE.Object3D, x: number, z: number, ph: number) { const l = this.live; g.position.set(x, -0.16 + 0.05 * Math.sin(l * 1.3 + ph) + 0.03 * Math.sin(l * 2.1 + ph * 2), z); g.rotation.set(0.016 * Math.sin(l * 1.5 + ph), 0.02 * Math.sin(l * 0.6 + ph) + (x > 8 ? -0.12 : -0.05), 0.018 * Math.sin(l * 1.15 + ph * 3), 'YXZ'); }
  private swing(oars: THREE.Object3D[], u: number) { const { angle, dip } = this.sweep(u); oars.forEach((o, i) => { const s = i ? -1 : 1; o.rotation.set(0, s * angle, -s * dip, 'YXZ'); }); }
  private water(cut: string, live: number) {
    const cam = this.st.camera.position, n = this.glints.instanceMatrix.count, sun = cut === 'n_close_fire' || cut === 'n_close_wheel' ? 0 : 1; this.sea.position.set((cut === 'n_close_fire' ? ISLES : 0) + 1.4 * Math.sin(live * 0.21), -0.12 + 0.05 * Math.sin(live * 0.7), cut === 'n_close_fire' ? 40 : 0);
    for (let i = 0; i < n; i++) { // Lichtstriche kommen und gehen; bei Sonne sammeln sie sich auf ihrer Bahn
      const life = ((live * (0.22 + (i % 7) * 0.02) + i * 0.618) % 1), cycle = Math.floor(live * (0.22 + (i % 7) * 0.02) + i * 0.618), h = (m: number) => { const x = Math.sin((i * 12.9898 + cycle * 78.233) * m) * 43758.5453; return x - Math.floor(x); }, d = 5 + 95 * h(1.1) ** 1.7, path = sun && i % 3 !== 0, a = path ? 0.236 + (h(1.7) - 0.5) * 0.12 : (h(1.7) - 0.5) * 2.2; o3.position.set(cam.x + Math.sin(a) * d, 0.02, cam.z - Math.cos(a) * d); if (cut !== 'n_close_fire' && Math.abs(o3.position.x) < beam(Math.max(BOW, Math.min(0, o3.position.z))) + 0.4 && o3.position.z > BOW) o3.scale.setScalar(0.0001); else { const s = Math.sin(life * PI) * (0.25 + d * 0.012) * (path ? 1.3 : 0.8); o3.scale.set(s * (1.2 + h(2.3)), 1, s * 1.1); } o3.rotation.set(0, (h(3.1) - 0.5) * 0.3, 0); o3.updateMatrix(); this.glints.setMatrixAt(i, o3.matrix); } this.glints.instanceMatrix.needsUpdate = true;
  }
  private curtain(k: number, live: number, fire: boolean) {
    BANKS.forEach(([x, y, z, s, a], i) => { const g = Math.sign(x) || 1, away = k * (26 + 14 * ((i * 0.37) % 1)); o3.position.set((fire ? ISLES : 0) + x + g * away + 0.9 * Math.sin(live * 0.16 + i), y - 1.2 * k, (fire ? z * 1.5 - 22 : z) + 0.5 * Math.sin(live * 0.13 + i * 2)); o3.rotation.set(0, a, 0); const q2 = s * (1 - 0.55 * k); o3.scale.set(q2 * 2.1, q2 * 0.62, q2); if (k > 0.98 || (this.cut === 'n_close_wheel' && Math.abs(x) < 3)) o3.scale.setScalar(0.0001); o3.updateMatrix(); this.walls.setMatrixAt(i, o3.matrix); }); this.walls.instanceMatrix.needsUpdate = true; this.walls.visible = k < 0.99;
  }
  private signal(t: number, live: number) {
    const { st } = this; st.mood(MIST); this.fires.forEach((f, i) => { const at = [-9, 1.5, 2.9][i]!, k = ease(at, at + 0.8, t), puff = 1 + 0.35 * Math.exp(-Math.max(0, t - at - 0.5) * 2.2) * (t > at ? 1 : 0), [x, z, s] = FIRES[i]!, y = 2.62 * s + 0.9; f.visible = k > 0.01; f.scale.set(s * 0.85 * (0.4 + 0.6 * k), s * 0.85 * k * puff, s * 0.85 * (0.4 + 0.6 * k)); const flick = 0.92 + 0.08 * Math.sin(live * 9 + i * 2) * Math.sin(live * 3.7 + i); st.lights.set(i, ISLES + x, y, z, [3.4, 8, 12][i]! * puff, '#ff9a3c', 0.4 * k * flick); });
    st.lampA.color.set('#ff9f4a'); st.lampA.position.set(ISLES + FIRES[0]![0], 4.6, FIRES[0]![1] + 1.2); st.lampA.distance = 17; st.lampA.intensity = 85 * (0.92 + 0.08 * Math.sin(live * 9) * Math.sin(live * 3.7)); st.lampB.intensity = 0;
  }
  private daylight(cut: string, t: number, live: number) {
    const { st } = this, near = cut === 'n_close_hat' || cut === 'n_close_hands' || cut === 'n_close_wheel', day = cut === 'n_close_wheel' ? 0.34 * ease(1.6, 3.4, t) : cut === 'n_close_boats' ? 0.18 + 0.72 * ease(0.4, 4.6, t) : cut === 'n_close_row' ? 0.9 : cut === 'n_close_end' ? 0.94 + 0.06 * ease(0, 6, t) : 0.92; st.mood(MIST, cut === 'n_close_hat' ? CLEAR_HAT : near ? CLEAR_NEAR : CLEAR, day);
    const f = 0.93 + 0.07 * Math.sin(live * 6.1) * Math.sin(live * 2.7), L = this.lamp.position; this.lamp.rotation.z = 0.05 * Math.sin(live * 1.1); st.lights.set(0, L.x, L.y - 0.4, L.z, 0.9, '#ffc860', 0.85 * f); st.lampA.color.set('#ffb45c'); st.lampA.position.set(L.x, L.y - 0.3, L.z - 0.4); st.lampA.distance = 9; st.lampA.intensity = 16 * f * (1 - 0.7 * day);
    // Das erste Licht der Sonne wandert über ihr Gesicht
    st.lampB.color.set('#ffd9a0'); if (cut === 'n_close_wheel') { st.lampB.position.set(2.4, D + 2.6, -2.2); st.lampB.distance = 8; st.lampB.intensity = 34 * ease(1.7, 3.2, t); } else st.lampB.intensity = 0;
    if (this.lead.visible) { this.lead.updateMatrixWorld(true); v.set(0, 1.3, -1.86).applyMatrix4(this.lead.matrixWorld); st.lights.set(1, v.x, v.y, v.z, 0.55, '#ffc860', 0.75 * f); } if (this.open.visible) this.rest.forEach((b, i) => st.lights.set(2 + i, b.g.position.x, b.g.position.y + 1.45, b.g.position.z - 1.9, 0.7, '#ffc860', 0.7 * f));
  }
}
const AT_SPOKE: Hold = { ...FIST, curl: 0.98, thumb: 0.9 }, AT_BRIM: Hold = { curl: [0.6, 0.62, 0.66, 0.72], joints: [1.35, 0.7, 0.5], thumb: 0.35, out: 0 };
/** Zeitpunkt, zu dem die Hand den Hut hat */ const TAKE = 2.55;
/** Griffstelle an der Krempe, vom Kopfgelenk aus */ const BRIM: V3 = [-0.245, 0.235, 0.11];
/** Hut rechts vor dem Leib: Krone nach vorn, er hängt an der Krempe aus ihrer Hand */ const AT_CHEST = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -1.62).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 1.3));
const HAT_HELD: Grab = { at: [-0.43, 1.45, 0.47], fingers: [0.66, -0.3, 0.68], palm: [0.05, -0.88, -0.4], hollow: 0.015, own: true };
/** Drehpunkt der Ruder im Boot, Länge innen */ const PIVOT: V3 = [0.78, 0.8, 0.5], INNER = 0.62;
/** Feuer: Ort und Größe */ const FIRES: [number, number, number][] = [[2.2, -2, 1], [16, -30, 1.35], [-11, -54, 1.7]];
/** übrige Boote */ const FLEET: [number, number][] = [[11.5, -17], [7.2, -27], [16.5, -34], [11, -46], [21, -52]];
/** Nebelbänke: Ort, Größe, Drehung */
const BANKS: [number, number, number, number, number][] = (() => { const r = rng(37); return Array.from({ length: 44 }, (_, i) => { const row = i % 4, z = -17 - row * 6 - r.range(0, 4), x = (((i / 44) * 2 - 1) * (16 + row * 7) + r.range(-2, 2)) || 1; return [x, r.range(-0.2, 2.6) + row * 0.7, z, r.range(3.2, 4.8) + row * 0.8, r.range(-0.4, 0.4)] as [number, number, number, number, number]; }); })();
function bank() { const g = new Geo(12), r = rng(6); for (const [x, y, z, k] of [[0, 0, 0, 0.8], [0.8, -0.05, 0.1, 0.6], [-0.85, 0, -0.08, 0.62], [0.35, 0.32, -0.1, 0.5], [-0.35, 0.3, 0.1, 0.5], [1.4, -0.16, -0.05, 0.4], [-1.45, -0.14, 0.06, 0.42]] as const) g.add(ico(k, 2).scale(1.15, 0.8, 1).rough(0.03, 1.4, r.range(0, 99) | 0).move(x, y, z), { c: '#dfe8ee', lo: '#a9bac8', y0: -0.9, y1: 0.8, vary: 0.02, noAo: true, smooth: true, surf: SURF.air }); return g.build(); }
/** Ruderboot, Bug nach −z, Boden bei y = 0,1 */
function rowboat() {
  const k = kit(T, 76), g = k.g, wood = k.wood({ c: '#9c7a54', lo: '#4c382e', vary: 0.12 }), rim = k.wood({ c: '#c59a64', lo: '#6d4c34' }), wide = (u: number) => 0.8 * Math.sin(Math.min(1, u * 1.18 + 0.06) * PI * 0.5) ** 0.62 * (1 - 0.26 * Math.max(0, u - 0.62) / 0.38), z = (u: number) => -2.2 + 4.3 * u, sheer = (u: number) => 0.74 + 0.2 * (1 - u) ** 3 + 0.05 * u * u;
  for (const [out, flip] of [[1, 1], [0.93, -1]] as const) { const p = new Part(), n = 14, m = 10; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const u = i / n, a = (j / m) * PI, b = Math.max(0.02, wide(u)) * out, x = -Math.cos(a) * b, d = Math.sin(a) ** 0.55; p.vert(x, sheer(u) - (sheer(u) - 0.02 - (1 - out) * 1.1) * d * (1 - 0.25 * (1 - u) ** 6), z(u) * (0.985 + 0.015 * out)); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j; flip > 0 ? p.quad(a, a + m + 1, a + m + 2, a + 1) : p.quad(a, a + 1, a + m + 2, a + m + 1); } g.add(p, wood); }
  for (const s of [1, -1]) { g.add(tube(Array.from({ length: 13 }, (_, i): V3 => { const u = i / 12; return [s * Math.max(0.02, wide(u)) * 0.98, sheer(u) + 0.015, z(u)]; }), [0.045], 6), rim); g.add(lathe([[0.03, 0], [0.024, 0.12]], 6).move(s * PIVOT[0], PIVOT[1] - 0.06, PIVOT[2] - 0.05), rim); g.add(lathe([[0.03, 0], [0.024, 0.12]], 6).move(s * PIVOT[0], PIVOT[1] - 0.06, PIVOT[2] + 0.06), rim); }
  g.add(box(wide(1) * 1.86, 0.62, 0.07, 0.02).move(0, 0.16, z(1) - 0.02), wood); for (const [u, w0] of [[0.27, 0.92], [0.5, 1.12], [0.81, 1.1]] as const) g.add(box(w0, 0.06, 0.3, 0.02).move(0, 0.44, z(u)), rim); g.add(box(0.62, 0.05, 2.7, 0.02).move(0, 0.1, 0.2), wood); return g;
}
/** Ruder nach +x, Griff bei −INNER; `side` spiegelt es */
function oarGeo() { const k = kit(T, 77), wood = k.wood({ c: '#c9a26c', lo: '#6d4c34' }); k.g.add(tube([[-INNER - 0.07, 0, 0], [-INNER + 0.1, 0, 0], [0, 0, 0], [1.45, 0, 0]], [0.02, 0.026, 0.032, 0.026], 7), wood); k.g.add(box(0.62, 0.17, 0.028, 0.012).move(1.72, -0.085, 0), wood); k.g.add(lathe([[0.042, -0.07], [0.042, 0.07]], 7, 0, false).rotZ(PI / 2), k.wood({ c: '#5f4636', lo: '#2f2320' })); return k.g; }
/** Leute in den hinteren Booten: vermummt, einer rudert, die anderen sitzen */
function passengers(v0: number) {
  const k = kit(T, 90 + v0), tone = ['#7b8f6a', '#a8604a', '#6f7fa6', '#c2a05a', '#8a6a8c', '#5f9390'], one = (x: number, z: number, s: number, i: number, lean: number) => { const cloth = k.cloth({ c: tone[(i + v0 * 2) % 6]!, lo: '#3f3a4a' }); k.g.add(lathe([[0.27, 0], [0.25, 0.16], [0.19, 0.42], [0.13, 0.56], [0.06, 0.62]], 9).scale(s, s, s * 0.9).rotX(lean).move(x, 0.46, z), cloth); k.g.add(ico(0.125, 1).scale(s, s * 1.12, s).move(x, 0.46 + 0.74 * s, z + lean * 0.6), { ...k.wood({ c: '#e0b48c', lo: '#9c6f54' }), smooth: true, surf: 0 }); k.g.add(i % 2 ? lathe([[0.24, -0.01], [0.13, 0.02], [0.12, 0.12], [0, 0.15]], 10).scale(s).move(x, 0.46 + 0.8 * s, z + lean * 0.6) : ico(0.14, 1).scale(s, s * 0.8, s).move(x, 0.46 + 0.8 * s, z - 0.02 + lean * 0.6), k.cloth({ c: tone[(i * 2 + 1 + v0) % 6]!, lo: '#3f3a4a' })); };
  one(0, 0.0, 1, 0, 0.12); one(-0.24, 1.3, 0.92, 1, 0); one(0.26, 1.25, 0.7, 2, 0); one(0, -1.0, 0.96, 3, 0); k.g.add(tube([[0, 0.5, -1.95], [0, 1.5, -2.02]], [0.03, 0.024], 5), k.wood()); k.g.add(lathe([[0.02, -0.14], [0.08, -0.1], [0.08, 0.08], [0.02, 0.14]], 7).move(0, 1.42, -1.9), k.glow('#ffd27a', 1)); return k.g;
}
export const build = (st: FilmStage, cast: FilmCast): Steps<FilmSet> => ShipSet.build(st, cast);
