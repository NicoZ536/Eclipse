/**
 * Schauplatz `j_open`: Jorids Jagdbrett neben der Schmiede. Das Brett steht im Ursprung und zeigt nach +z; es kippt um die Vorderkante seiner Pfosten, Brannoc steht links davor (−x) und hält es mit der Eisenhand.
 * Das Licht verrät nicht, ob die Sonne schon frei ist: Das Gespräch mit Jorid kann vorher und nachher kommen. Weit daneben stehen die Hauptleute in eigenen kleinen Bildern (x = 200, 400, 600).
 */
import * as THREE from 'three';
import type { FilmCast } from '../../../contracts/film';
import type { CaptainId } from '../../../contracts/ids';
import { ease, line } from '../../../film/curve';
import { CATCH, HITS } from '../../../film/j_open';
import { noise3 } from '../../core/noise';
import { THEMES } from '../../environment/theme';
import { Geo, SURF, type Paint } from '../../geo/Geo';
import { box, lathe, rock, tube } from '../../geo/Part';
import { C, type Pose } from '../../figures/anim/pose';
import { B, type V3 } from '../../figures/core/rig';
import type { Steps } from '../../figures/core/tables';
import { blinkAt, type Mien } from '../../figures/parts/fineface';
import { beam } from '../../props/stonework';
import { act, breathe, sample, shift, type Act } from '../act';
import { poster, type Stage } from '../cast/posters';
import { Fingers, GRIP, mixHold, type Hold } from '../cast/fingers';
import { around, blendGrab, Touch, type Grab, type Plan } from '../cast/touch';
import { without } from '../cast/trim';
import { COURT, FIELD, GATE, THRONE } from '../moods';
import type { Puppet, Role } from '../puppet';
import type { FilmStage, Mood } from '../stage';
import { kit, named, PI, rng, SetBase, type FilmSet, type Shot } from './common';

const T = THEMES.hub;
/** Hauptleute: Lager im Wald, Tor von Valtheris, Aschestraße */ const CAMP = 200, GATEWAY = 400, ROAD = 600;
/** Vorderkante der Pfosten: um sie kippt das Brett */ const PIVOT = 0.1;
/** Vorderseite der Bretter */ const FACE = 0.0785;
/** So weit kippt es, bis Brannocs Hand es hält (Bogenmaß) */ const TIP = 0.25;

// ---------------------------------------------------------------- Steckbriefe
interface Sheet { id: CaptainId; x: number; y: number; roll: number; stage: Stage; /** liegt über anderen */ up?: number }
/** In der Reihenfolge, in der Jorid sie aufhängt. Die ersten vier sind fertig und bleiben; zu Imke, Tjark, Bodo und Selma fehlt noch die Nase, die letzten drei sind Umrisse */
const SHEETS: readonly Sheet[] = [
  { id: 'cap_houndmaster', x: -0.675, y: 1.8, roll: 0.02, stage: 'done' }, { id: 'cap_banner', x: -0.225, y: 1.79, roll: -0.025, stage: 'done' }, { id: 'cap_shield', x: 0.225, y: 1.8, roll: 0.03, stage: 'done' }, { id: 'cap_powder', x: 0.675, y: 1.79, roll: -0.02, stage: 'done' },
  { id: 'cap_drummer', x: -0.67, y: 1.31, roll: -0.04, stage: 'nose' }, { id: 'cap_ferryman', x: -0.225, y: 1.29, roll: 0.03, stage: 'nose' }, { id: 'cap_chainer', x: 0.225, y: 1.31, roll: -0.02, stage: 'nose' }, { id: 'cap_watcher', x: 0.665, y: 1.28, roll: 0.04, stage: 'nose' },
  { id: 'cap_surgeon', x: -0.5, y: 0.83, roll: 0.05, stage: 'sketch' }, { id: 'cap_quarter', x: 0.12, y: 0.82, roll: -0.04, stage: 'sketch' }, { id: 'cap_twins', x: 0.96, y: 1.52, roll: -0.09, stage: 'sketch', up: 0.03 },
];
/** Welches Blatt gerade angenagelt wird; alle davor hängen schon */ const BUSY: Record<string, number> = { j_open_nail: 1, j_open_more1: 3, j_open_more2: 6, j_open_more3: 9, j_open_tip: 10 };
/** So weit steht der Nagel vor dem ersten Schlag und nach dem letzten heraus */ const OUT = 0.055, IN = 0.018;

// ---------------------------------------------------------------- Licht
/** Abend im Hof: kein Himmelskörper, warmes Licht aus der Schmiede */
const EVENING: Mood = { ...COURT, sky: { ...COURT.sky, zen: '#2c2f5c', mid: '#6b5880', hor: '#b98a86', lit: '#c9a5b4', r: 0, halo: 0, dark: 0, stars: 0.25, clouds: 0.45, rays: 0 }, disc: [0.2, 0.05, 1], key: [0.62, 0.72, 0.75], keyC: '#ead2dc', keyI: 1.9, amb: '#9c94c8', ambG: '#7a5e58', ambI: 0.95, fog: '#806a86', near: 12, far: 60, drift: null };
const EVENING_NEAR: Mood = { ...EVENING, key: [0.95, 0.5, 0.35], keyI: 1.8, ambI: 0.8 };
/** Zum Ende der Fahrt wird es um die Blätter dunkel */ const LATE: Mood = { ...EVENING, keyC: '#aab0e8', keyI: 1.15, amb: '#7a78b8', ambG: '#4e4258', ambI: 0.62, fog: '#4c446c' };
const WOOD: Mood = { ...FIELD, sky: { ...FIELD.sky, r: 0, halo: 0, dark: 0, zen: '#0c1226', mid: '#1d2744', hor: '#35466a' }, key: [-0.8, 0.6, 0.1], keyC: '#a9bcf0', keyI: 1.5, amb: '#4e5a94', ambG: '#3a2a2c', ambI: 0.42, fog: '#1b2338', near: 2.5, far: 13, drift: { vel: [0.2, 0.7, 0.1], size: 0.011, color: '#ffb35c', box: 5, sway: 0.4, light: 1, k: 0.8, long: 1.2, n: 0.25 } };
const TOWN: Mood = { ...GATE, sky: { ...GATE.sky, r: 0, halo: 0, dark: 0 }, key: [0.9, 0.7, 0.35], keyI: 1.9, ambI: 0.6, near: 5, far: 26 };
const ASH: Mood = { ...THRONE, key: [-0.7, 0.75, 0.3], keyC: '#e0a890', keyI: 1.5, ambI: 0.6, near: 5, far: 24 };

// ---------------------------------------------------------------- Spiel
const STAND: Pick<Parameters<typeof act>[0], 'fR' | 'fL'> = { fR: [-0.04, 0, -0.1, 0, -0.1], fL: [0.05, 0, 0.1, 0, 0.1] };
/** Jorid nagelt im Stehen; am Ende tritt sie einen halben Schritt zurück und sieht sich das Blatt an */
const NAIL = act({ hip: [0, -0.06, 0.03], hipR: [0, 0, 0], spine: [0.06, 0, 0], chest: [0.04, -0.06, 0], head: [-0.06, 0.12, 0.03], R: [-0.3, -0.35, 0.6], L: [0.2, -0.5, 0.6], dR: [0, 0.6, 1], dL: [0, 0.6, 1], ...STAND }, [
  { t: 0 }, { t: 1.75, head: [-0.02, 0.14, 0.05], chest: [0.08, -0.04, 0] }, { t: 2.15, head: [0.04, 0.12, 0.06], chest: [0.04, 0.02, 0] }, { t: 2.9, hip: [0, -0.05, -0.03], spine: [-0.03, 0, 0], chest: [-0.05, 0.05, 0], head: [-0.02, 0.24, 0.16] }, { t: 3.6, head: [-0.03, 0.26, 0.2] },
]);
const REACH = act({ hip: [0, -0.05, 0.04], spine: [0.02, 0, 0], chest: [-0.02, -0.06, 0], head: [-0.08, 0.02, 0], R: [-0.3, -0.35, 0.6], L: [0.2, -0.5, 0.6], dR: [0, 0.6, 1], dL: [0, 0.6, 1], ...STAND }, [{ t: 0 }]);
const STOOP = act({ hip: [0, -0.12, -0.03], hipR: [0.12, 0, 0], spine: [0.2, 0, 0], chest: [0.12, -0.05, 0], head: [-0.1, 0.05, 0], R: [-0.3, -0.35, 0.6], L: [0.2, -0.5, 0.6], dR: [0, 0.6, 1], dL: [0, 0.6, 1], fR: [-0.06, 0, -0.16, 0, -0.1], fL: [0.08, 0, 0.14, 0, 0.1] }, [{ t: 0 }]);
const KNEEL = act({ hip: [0, -0.46, 0], hipR: [0.05, 0, 0], spine: [0.08, 0, 0], chest: [0.06, 0, 0], head: [0.02, 0, 0], R: [-0.3, -0.35, 0.6], L: [0.2, -0.5, 0.6], dR: [0, 0.6, 1], dL: [0, 0.6, 1], fR: [0.02, 0.07, -0.56, 1.25, 0], fL: [0.03, 0, 0.3, 0, 0.1] }, [{ t: 0 }]);
/** Letzter Schlag; das Holz knarrt, sie horcht auf, dann kommt ihr das Brett entgegen */
const OOPS = act({ hip: [0, -0.05, 0.02], spine: [0.02, 0, 0], chest: [0, -0.06, 0], head: [-0.02, 0.02, 0], R: [-0.42, 0.1, 0.42], L: [0.2, -0.2, 0.7], dR: [-0.2, 0.5, 1], dL: [0.1, 0.8, 0.6], ...STAND }, [
  { t: 0 }, { t: 0.8, head: [0, 0.02, 0] }, { t: 1.15, head: [-0.08, 0.08, 0.06], chest: [-0.03, -0.02, 0], hip: [0, -0.05, 0] }, { t: 1.55, head: [-0.2, 0.0, 0], chest: [-0.12, 0, 0], spine: [-0.06, 0, 0], hip: [0, -0.1, -0.08], R: [-0.5, 0.05, 0.4], fR: [-0.05, 0.0, -0.12, 0, -0.1] },
  { t: 1.98, head: [0.14, -0.1, -0.12], chest: [-0.2, -0.08, 0], spine: [-0.16, 0, 0], hip: [0.02, -0.17, -0.22], R: [-0.72, 0.42, 0.1], dR: [-0.3, 0.9, 0.2], fR: [-0.08, 0, -0.44, 0.15, -0.2] }, { t: 2.2, head: [0.12, -0.02, -0.1], hip: [0.02, -0.16, -0.22] }, { t: 2.62, head: [-0.04, 0.62, 0.04], chest: [-0.15, 0.12, 0], hip: [0.02, -0.12, -0.2] }, { t: 4, head: [-0.03, 0.7, 0.05], R: [-0.6, 0.0, 0.3] },
]);
/** Am Ende prüft sie mit einer Hand, ob es hält, und sieht dann die Gesichter an */
const TEST = act({ hip: [0, -0.05, 0], spine: [0.02, 0, 0], chest: [0.02, -0.08, 0], head: [0.02, -0.25, 0], R: [-0.3, -0.4, 0.6], L: [0.16, -0.62, 0.3], dR: [0, 0.8, 0.6], dL: [0.1, 0.1, 1], ...STAND }, [
  { t: 0 }, { t: 0.9, hip: [-0.03, -0.06, 0.05], spine: [0.08, -0.03, 0], chest: [0.08, -0.12, 0], head: [-0.02, -0.3, 0] }, { t: 1.3, hip: [-0.02, -0.05, 0.02] }, { t: 1.7, hip: [-0.03, -0.06, 0.06], chest: [0.09, -0.12, 0] }, { t: 2.5, hip: [0, -0.05, 0], spine: [0, 0, 0], chest: [-0.02, -0.1, 0], head: [0.03, -0.36, 0.08] }, { t: 3.6, head: [-0.02, -0.42, 0.04] }, { t: 5, head: [-0.03, -0.44, 0.03] },
]);
const SMITH = act({ hip: [0, -0.05, 0], spine: [0.02, 0, 0], chest: [0, 0, 0], head: [0, 0, 0], R: [-0.2, -0.5, 0.5], L: [0.3, -0.86, 0.12], dR: [0.2, 0, 1], dL: [0, 0, 1], fR: [-0.03, 0, 0.03, 0, -0.1], fL: [0.04, 0, -0.02, 0, 0.1] }, [{ t: 0 }]);

/** Eisen von Brannocs linker Hand */ const IRON: V3 = [0.5, 0.51, 0.56];
/** Finger: flach an Papier oder Holz, den Nagel zwischen Daumen und Zeigefinger, ruhend */
const FLAT: Hold = { curl: 0.08, spread: 0.55, thumb: 0, out: 0.8 }, PINCH: Hold = { curl: [0.62, 0.7, 0.78, 0.84], joints: [0.95, 1.0, 0.6], thumb: 0.62, out: 0 }, LOOSE: Hold = { curl: [0.28, 0.34, 0.4, 0.46], spread: 0.1, thumb: 0.2 }, SPREAD: Hold = { curl: 0.14, spread: 0.8, out: 0.9 }, MUG: Hold = { curl: [0.9, 0.95, 0.98, 1], thumb: 0.7 };
const v = new THREE.Vector3(), m4 = new THREE.Matrix4();
/** Schritte, bis eine Haltung samt Tuch und Haar steht */ const SETTLE = 14;
/** Griff bis Hammerkopf */ const HAFT = 0.25, HALF = 0.052;
/** Becher: Halbmesser, Höhe, Abstand der Faust von seiner Mitte */ const CUP_R = 0.062, CUP_H = 0.15, CUP_GRIP = 0.112;

class BoardSet extends SetBase implements FilmSet {
  private yard = new THREE.Group(); private board = new THREE.Group(); private props = new THREE.Group(); private sheets: THREE.Mesh[] = []; private nails!: THREE.InstancedMesh; private hammer!: THREE.Mesh; private cup!: THREE.Mesh; private roll!: THREE.Mesh; private lairs: Record<string, THREE.Group> = {};
  private joridFingers!: Fingers; private smithFingers!: Fingers; private jorid!: Puppet; private smith!: Puppet; private foes: Record<string, Puppet[]> = {}; private work = new Touch((t) => this.joridPlan(t), 0.2); private mug = new Touch((t) => this.smithPlan(t), 0.1); private cut = ''; private live = 0; private tilt = 0;
  static *build(st: FilmStage, _cast: FilmCast): Steps<BoardSet> {
    const s = new BoardSet(st); s.group.add(s.yard); s.yard.add(s.board, s.props); s.board.position.z = PIVOT;
    yield* s.buildYard(); yield* s.buildBoard(); yield* s.buildTools(); yield* s.buildLairs(); yield* s.people(); return s;
  }

  // ---------------------------------------------------------------- Bauten
  private *buildYard(): Steps {
    const { st, yard } = this, r = rng(41), k = kit(T, 17), g = k.g, floor = (x: number, z: number) => { const d = Math.hypot(x, z); return (noise3(x * 0.3, 1, z * 0.3, 3) - 0.5) * 0.4 * ease(5, 12, d) + (noise3(x * 1.4, 2, z * 1.4, 4) - 0.5) * 0.03; };
    st.mesh(st.land(floor, -24, 24, -26, 12, 44, 36, { c: '#8b7f6c', lo: '#4a4048', top: '#8f8a58', topAmt: 0.3, vary: 0.12, surf: SURF.leaf }), yard, false); yield;
    for (let i = 0; i < 84; i++) { const x = ((i % 12) - 5.5) * 0.92 + r.range(-0.05, 0.05) + ((i / 12) | 0) % 2 * 0.4, z = 3.4 - ((i / 12) | 0) * 0.86 + r.range(-0.04, 0.04); if (Math.hypot(x * 0.8, z - 0.6) > 4 + r.range(-0.5, 0.5)) continue; g.add(box(0.86, 0.08, 0.8, 0.03).rough(0.025, 2, i).rotY(r.range(-0.07, 0.07)).move(x, floor(x, z) - 0.066 + r.range(0, 0.012), z), k.stone({ c: ['#b39a80', '#a68f7a', '#bca58a'][i % 3]!, topAmt: 0, vary: 0.16 })); } st.mesh(g, yard, false); yield;
    this.prop('b_smithy', 1, -4.7, 0, -3.1, 0.42, 1, T, yard); yield;
    for (const [kd, vv, x, z, a, s] of [['anvil', 1, -3.1, 0.2, 0.5, 1], ['barrel', 0, 2.5, -0.9, 0, 0.95], ['crate', 0, 3.3, -1.3, 0.4, 1], ['tent', 1, 5.8, -5.4, -0.6, 1.1], ['lantern', 0, 2.5, -2.4, 2.8, 1], ['tent', 0, 8.6, -1.2, -1.2, 1.15], ['tent', 2, 11.5, 3.6, -1.7, 1.1], ['lantern', 0, 5.6, 1.2, 3.4, 1], ['barrel', 1, 6.4, 0.3, 0, 0.95], ['crate', 1, 6.3, -0.6, 0.7, 1], ['tree_pine', 0, 14.5, -5.5, 0, 1.5], ['tree_pine', 1, 16, 1, 1, 1.6], ['tree_pine', 0, 14, -10.5, 2, 1.5], ['tree_pine', 0, 1.2, -9.5, 0, 1.3], ['tree_pine', 1, 8.8, -9.5, 1, 1.4], ['tree_pine', 0, -1.6, -12.5, 2, 1.5], ['tree_pine', 1, 4.6, -13, 0, 1.6], ['tree_pine', 1, -9.5, -9, 0, 1.4]] as const) { this.prop(kd, vv, x, floor(x, z), z, a, s, T, yard); yield; }
  }
  private *buildBoard(): Steps {
    const { st, board, props } = this, W = 1.95, k = kit(T, 23), g = k.g, post = k.wood({ c: '#84694f', lo: '#3f3029', vary: 0.2, edge: 0.6 }), plank = k.wood({ c: '#9c7a56', lo: '#4a3626', vary: 0.3, edge: 0.6 });
    for (const s of [-1, 1]) g.add(beam([s * (W / 2 + 0.02), 0, 0], [s * (W / 2 - 0.01), 2.32 + s * 0.03, 0], 0.17, 0.19, s + 2), post);
    for (let i = 0; i < 6; i++) { const o = [0.03, -0.05, 0.02, 0.06, -0.03, 0.01][i]!; g.add(box(W + 0.1 - Math.abs(o), 0.225, 0.075, 0.018, 3).rough(0.01, 3, i * 7).rotZ((i % 2 ? 1 : -1) * 0.006).move(o * 0.6, 0.66 + i * 0.245, 0.04), plank); }
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { if (s > 0 && r === 0 && i === 5) continue; g.add(box((W + 0.24) / 7 - 0.02, 0.05, 0.34, 0.015).rotX(s * 0.5 + 0.03 * Math.sin(i * 5 + r)).rotY(0.03 * Math.sin(i * 3)).move(-W / 2 - 0.12 + ((W + 0.24) * (i + 0.5)) / 7, 2.52 - r * 0.145, 0.02 + s * (0.13 + r * 0.24)), k.wood({ c: i % 3 ? '#6f6258' : '#83756a', lo: '#352c30', vary: 0.3, edge: 0.6 })); }
    g.add(beam([-W / 2 - 0.2, 2.6, 0.02], [W / 2 + 0.2, 2.62, 0.02], 0.11, 0.1, 8), post); st.mesh(g, board).position.z = -PIVOT; yield;
    const iron = k.metal({ c: '#77747c', lo: '#2b2a32' });
    for (const s of SHEETS) { const p = new Geo(5); poster(p, s.id, s.stage); const m = st.mesh(p, board, false); m.position.set(s.x, s.y, FACE + (s.up ?? 0) - PIVOT); m.rotation.z = s.roll; this.sheets.push(m); yield; }
    const n = kit(T, 3); n.g.add(lathe([[0.004, -0.075], [0.005, -0.004], [0.013, -0.002], [0.013, 0.003], [0, 0.004]], 7).rotX(PI / 2), iron); this.nails = st.own(new THREE.InstancedMesh(st.own(n.g.build()), st.mat, SHEETS.length)); this.nails.frustumCulled = false; board.add(this.nails);
    // Was das Brett seither hält: Streben und Steine, wie im Spiel
    const f = kit(T, 29); for (const s of [-1, 1]) { const x = s * (W / 2 + 0.02); f.g.add(beam([x, 0.0, 0.42], [x - s * 0.01, 0.62, 0.06], 0.1, 0.1, s + 5), post); f.g.add(rock(0.24, 0.17, 0.2, s + 3, 1, 6).move(x + s * 0.03, 0.04, 0.24), f.rock({ topAmt: 0.2 })); f.g.add(rock(0.17, 0.13, 0.16, s + 8, 1, 6).move(x - s * 0.24, 0.03, 0.16), f.rock({ topAmt: 0.2 })); } st.mesh(f.g, props); yield;
  }
  private *buildTools(): Steps {
    const { st } = this, k = kit(T, 31), steel = k.metal({ c: '#8b8794', lo: '#403c4c' }), wood = k.wood({ c: '#a5764a', lo: '#4d3322' });
    // Hammer: Griff im Ursprung, Stiel zum Daumen (+z), Bahn nach −y
    k.g.add(tube([[0, 0, -0.07], [0.001, 0, 0.09], [0, 0, HAFT + 0.03]], [0.0165, 0.014, 0.0135], 7), wood); k.g.add(box(0.034, 0.066, 0.036, 0.006).move(0, -0.035, HAFT), steel); k.g.add(lathe([[0, -HALF], [0.02, -HALF], [0.022, -HALF + 0.006], [0.021, -HALF + 0.02], [0.016, -HALF + 0.026]], 9).move(0, 0, HAFT), k.metal({ c: '#c4c0c8', lo: '#77727f' })); k.g.add(box(0.03, 0.05, 0.02, 0.004, 2).taper(0, 0.05, 1, 0.45).move(0, 0.03, HAFT), steel); this.hammer = st.mesh(k.g, this.group); yield;
    // Becher aus Steinzeug mit Henkel, Hand am Henkel im Ursprung, Öffnung nach +z, Becher zur Handfläche hin (+x)
    const c = kit(T, 37), clay: Paint = { c: '#d79a70', lo: '#8a5640', vary: 0.06, vivid: true, smooth: true, noAo: true }, h = CUP_H / 2, up = (p: ReturnType<typeof lathe>) => p.rotX(PI / 2).move(CUP_GRIP, 0, 0);
    c.g.add(up(lathe([[0, -h], [CUP_R * 0.86, -h], [CUP_R * 0.98, -h + 0.02], [CUP_R * 1.04, 0], [CUP_R * 0.98, h - 0.008], [CUP_R * 0.95, h], [CUP_R * 0.84, h - 0.004], [CUP_R * 0.82, -h + 0.03]], 16)), clay); c.g.add(up(lathe([[CUP_R * 1.05, h - 0.04], [CUP_R * 1.045, h - 0.022]], 16, 0, false)), { ...clay, c: '#6f9cc0', lo: '#3f5f80' }); c.g.add(up(lathe([[CUP_R * 0.84, h - 0.034], [0, h - 0.034]], 14, 0, false)), { c: '#6b4a2e', lo: '#3a2618', vivid: true });
    c.g.add(tube([[CUP_GRIP - CUP_R * 0.95, 0, 0.048], [0.016, 0, 0.056], [-0.004, 0, 0.03], [-0.006, 0, -0.02], [0.014, 0, -0.05], [CUP_GRIP - CUP_R * 0.95, 0, -0.046]], [0.011, 0.012, 0.012, 0.012, 0.012, 0.011], 7), clay); this.cup = st.mesh(c.g, this.group); yield;
    // die übrigen Blätter, zusammengerollt
    const p = kit(T, 39); p.g.add(lathe([[0.034, -0.21], [0.037, 0], [0.034, 0.24], [0.026, 0.24], [0.024, 0.2]], 12, 0, false).rotX(PI / 2), { c: '#cdbd92', lo: '#8d7c58', vary: 0.04 }); p.g.add(lathe([[0.0385, -0.012], [0.0385, 0.012]], 12, 0, false).rotX(PI / 2).move(0, 0, 0.09), p.cloth({ c: '#7a4a3a', lo: '#3f2626' })); this.roll = st.mesh(p.g, this.group); yield;
  }
  private *buildLairs(): Steps {
    const { st } = this, r = rng(77), at = (x: number) => { const g = new THREE.Group(); g.position.x = x; this.group.add(g); return g; };
    const ground = (g: THREE.Group, c: string, lo: string, top?: string) => st.mesh(st.land((x, z) => (noise3(x * 0.5, 7, z * 0.5, 2) - 0.5) * 0.3 * ease(1.5, 5, Math.hypot(x, z)), -12, 12, -14, 5, 22, 20, { c, lo, vary: 0.14, ...(top ? { top, topAmt: 0.5 } : {}), surf: SURF.leaf }), g, false);
    const camp = at(CAMP); ground(camp, '#5d5648', '#2b2a34', '#5c6640'); for (const [kd, vv, x, z, a, s] of [['tree_pine', 0, -2.6, -4.2, 0, 1.5], ['tree_pine', 1, 2.9, -4.8, 1, 1.6], ['tree_pine', 0, 0.4, -7.5, 2, 1.8], ['tree_dead', 0, -4.8, -7, 1, 1.4], ['tree_pine', 1, 5.6, -8, 0, 1.7]] as const) { this.prop(kd, vv, x, 0, z, a, s, THEMES.woods, camp); yield; }
    const gate = at(GATEWAY), k = kit(THEMES.valtheris, 13); ground(gate, '#77727c', '#3a3648'); k.masonry(13, 5.4, 0.9, k.stone({ topAmt: 0.2 }), { z: -3.4, bh: 0.5, bw: 0.95, hole: (x, y) => Math.abs(x - 1.2) < 1.35 && y < 3.3 }); for (let i = 0; i < 12; i++) k.g.add(rock(r.range(0.15, 0.42), r.range(0.12, 0.3), r.range(0.15, 0.4), i, 1, 6).move(r.range(-3.6, 3.8), 0.02, r.range(-2.8, -1.2)), k.stone()); st.mesh(k.g, gate); this.prop('banner_torn', 0, -2.7, 0, -2.5, 0.2, 1.2, THEMES.valtheris, gate); yield;
    const road = at(ROAD); ground(road, '#5a4a4c', '#2a1e26'); for (const [kd, vv, x, z, a, s] of [['charred_tree', 0, -2.5, -3.6, 0, 1.4], ['charred_tree', 1, 3.2, -5, 1, 1.5], ['rock_large', 1, 2.6, -4.6, 0.6, 1], ['rock_large', 0, -4.6, -6, 2, 1.2], ['cask', 0, 1.35, -1.2, 0.5, 1]] as const) { this.prop(kd, vv, x, 0, z, a, s, THEMES.ashlands, road); yield; }
    this.lairs = { j_open_camp: camp, j_open_gate: gate, j_open_fuse: road };
  }
  private *people(): Steps {
    const { st } = this;
    this.jorid = this.work.bind(this.puppet((this.joridFingers = new Fingers(st, without(st, yield* named('npc_guest_lodge', 1), /^wpn[RL]$/, 'film_jorid'), ['R', 'L'], 1.02)).model, this.work.role({ soft: 0.5, play: (P, t, dt) => this.playJorid(P, t, dt), mien: (t) => this.joridFace(t) }))); yield;
    this.smith = this.mug.bind(this.puppet((this.smithFingers = new Fingers(st, without(st, yield* named('npc_brannoc', 1), /^wpnR$/, 'film_brannoc'), ['R', 'L'], 1.36, { sizeL: 1.72, colorL: IRON })).model, this.mug.role({ soft: 0.45, play: (P, t, dt) => this.playSmith(P, t, dt), mien: (t) => this.smithFace(t) }))); yield;
    this.jorid.hold(this.hammer, 'wpnR').hold(this.roll, 'wpnL', [0, 0, 0.04]); this.smith.hold(this.cup, 'wpnR');
    // Die Hauptleute stehen wie im Spiel. Der Film hält ihre Grundhaltung nach den ersten Schritten fest, sonst mischen sich Leerlaufgesten ein, und führt nur Kopf und Brust
    const foe = (cut: string, over: (P: Pose, t: number) => void): Role => { let still = new Float32Array(0), n = 0; return { soft: 0, play: (P, t) => { if (n < SETTLE) { n++; still = Float32Array.from(P); return; } P.set(still); if (this.cut !== cut) return; breathe(P, this.live, 1, 0.2); over(P, t); } }; };
    this.foes.j_open_camp = [this.puppet(yield* named('cap_houndmaster', 1), foe('j_open_camp', (P, t) => this.stare(P, t, 0.5, 0.1, 0.15, -0.8)))]; yield; this.foes.j_open_camp.push(this.puppet(yield* named('cap_banner', 1), foe('j_open_camp', (P, t) => this.stare(P, t, 1.0, -0.4, -0.05)))); yield;
    this.foes.j_open_gate = [this.puppet(yield* named('cap_shield', 1), foe('j_open_gate', (P, t) => { this.stare(P, t, 0.25, 0.1, 0.25, -0.75); /* der Schild sinkt, er kommt dahinter hoch */ const k = ease(0.2, 1.3, t); P[C.L + 1]! -= 0.055 * k; P[C.L]! += 0.02 * k; P[C.hip + 1]! -= 0.07 * (1 - k); }))]; yield; this.foes.j_open_fuse = [this.puppet(yield* named('cap_powder', 1), foe('j_open_fuse', (P, t) => this.stare(P, t, 0.4, -0.35, 0.3)))]; yield;
    for (const p of Object.values(this.foes).flat()) { for (let n = 0; n < SETTLE; n++) p.tick(0, 1 / 30); yield; }
  }
  /** Erst sieht er weg und nach unten, dann hebt sich der Kopf langsam zur Kamera */
  private stare(P: Pose, t: number, from: number, side: number, down: number, to = 0) { const k = 1 - ease(from, from + 1.1, t); P[C.head + 1]! += side * k + to * (1 - k); P[C.head]! += down * k; P[C.chest + 1]! += 0.3 * side * k; }

  // ---------------------------------------------------------------- Brett, Hammer, Becher
  /** Punkt auf dem Brett (aufrecht gemessen) in der Szene, mitsamt der Neigung */
  private on(x: number, y: number, z: number): V3 { const a = this.tilt, u = z - PIVOT; return [x, y * Math.cos(a) - u * Math.sin(a), PIVOT + y * Math.sin(a) + u * Math.cos(a)]; }
  private tiltAt(t: number) {
    if (this.cut === 'j_open_hold') return TIP; if (this.cut === 'j_open_end') return 0; if (this.cut !== 'j_open_tip') return 0; const hit = HITS.j_open_tip![0]!, f = t - hit; if (f < 0) return 0;
    const knock = -0.012 * Math.exp(-f * 5) * Math.sin(f * 16), go = Math.max(0, (t - 0.95) / (CATCH - 0.95)); if (t < CATCH) return knock + TIP * (0.12 * Math.min(1, go * 2.2) * (1 - go) + go ** 2.6); const g = t - CATCH; return TIP + 0.02 * Math.exp(-g * 7) * Math.sin(g * 22);
  }
  /** Jedes hängende Blatt hat seinen Nagel; nur der am Blatt, das sie gerade annagelt, steht noch heraus */
  private setNails(t: number) { let n = 0; SHEETS.forEach((s, i) => { if (this.sheets[i]!.visible) this.nails.setMatrixAt(n++, m4.makeTranslation(s.x, s.y, FACE + (s.up ?? 0) + (i === BUSY[this.cut] ? this.proud(t) : IN) - PIVOT)); }); this.nails.count = n; this.nails.instanceMatrix.needsUpdate = true; }
  private hits() { return HITS[this.cut] ?? []; }
  /** So weit steht der Nagelkopf vor dem Holz */
  private proud(t: number) { const h = this.hits(), n = h.filter((x) => t >= x).length; return this.cut === 'j_open_tip' && !n ? OUT : OUT - ((OUT - IN) * n) / Math.max(1, h.length); }
  /** Ausholen: 0 = Hammer liegt am Nagel, 1 = oben */
  private swing(t: number) { let a = 0.62; for (const h of this.hits()) { if (t < h - 0.32) break; if (t < h) { const u = (t - h + 0.32) / 0.32; a = u < 0.45 ? 0.62 + 0.38 * ease(0, 0.45, u) : 1 - ((u - 0.45) / 0.55) ** 1.8; } else a = 0.62 * ease(0.02, 0.24, t - h); } return a; }
  private hammerGrab(t: number, s: Sheet): Grab {
    const [x, y, z] = this.on(s.x, s.y, FACE + (s.up ?? 0) + this.proud(t)), a = this.swing(t) * 0.95, lean = 0.3, c = Math.cos(a), rod: V3 = [-lean, Math.sqrt(1 - lean * lean) * c, Math.sin(a)], f: V3 = [0.05 * a, Math.sin(a), -c], n = Math.hypot(...rod), back = this.swing(t);
    return around('R', [x - (HAFT * rod[0]) / n - HALF * f[0] + 0.02 * back, y - (HAFT * rod[1]) / n * 1 - HALF * f[1] * 1 + 0.05 * back, z - (HAFT * rod[2]) / n - HALF * f[2] + 0.26 * back], rod, f, 1, 0);
  }
  private joridPlan(t: number): ReturnType<Plan> {
    const { cut } = this; if (cut === 'j_open_end') { const k = ease(0.1, 0.75, t) * (1 - ease(1.95, 2.6, t)), push = 0.012 * (ease(0.85, 1.1, t) - ease(1.25, 1.45, t) + ease(1.5, 1.75, t) - ease(1.9, 2.1, t)); return { R: { at: [0.985, 1.2, 0.1 + 0.02 * (1 - k) - push * 0], fingers: [-0.25, 0.95, -0.15], palm: [-0.1, -0.1, -1], hollow: 0.035, k } }; }
    const i = BUSY[cut]; if (i === undefined) return {}; const s = SHEETS[i]!, h = this.hits(), last = h[h.length - 1]!, R = this.hammerGrab(t, s), n = this.on(s.x, s.y, FACE + (s.up ?? 0) + 0.03), pinch: Grab = { at: [n[0] - 0.038, n[1] - 0.044, n[2] + 0.014], fingers: [0.42, 0.62, -0.62], palm: [0.72, -0.35, -0.35], hollow: 0.018 };
    if (cut === 'j_open_nail') { // Blatt glatt streichen, dann den Hammer sinken lassen
      const k = ease(1.92, 2.2, t), down = ease(2.2, 2.75, t), p = this.on(s.x - 0.07 + 0.02 * down, s.y - 0.1 - 0.17 * down, FACE + 0.02), flat: Grab = { at: p, fingers: [0.25, 0.95, -0.2], palm: [0.05, -0.1, -1], hollow: 0.03 }, g = blendGrab(pinch, flat, k); g.at = [g.at[0], g.at[1], g.at[2] + 0.05 * Math.sin(k * PI)]; return { R: { ...R, k: 1 - ease(2.05, 2.7, t) }, L: { ...g, k: 1 - ease(2.85, 3.4, t) } };
    }
    if (cut === 'j_open_tip') { // Erst hält sie den Nagel, dann stemmt sie die Hand gegen das Blatt, das auf sie zukommt
      const k = ease(0.62, 0.95, t), p = this.on(s.x - 0.12, 1.3, FACE + (s.up ?? 0) + 0.02), flat: Grab = { at: p, fingers: [0.1, 0.97, -0.1], palm: [0, 0.05, -1], hollow: 0.035 }, g = blendGrab(pinch, flat, k); g.at = [g.at[0], g.at[1], g.at[2] + 0.05 * Math.sin(k * PI)]; return { R: { ...R, k: 1 - ease(last + 0.12, last + 0.6, t) }, L: g };
    }
    return { R, L: { ...pinch, at: [pinch.at[0], pinch.at[1], pinch.at[2]] } };
  }
  /** Wie weit der Becher gehoben ist: 0 = vor der Brust, 1 = am Mund */
  private sip = { tip: line([0, 0], [0.75, 0], [1.45, 1], [6, 1]), hold: line([0, 1], [1.75, 1], [2.45, 0.05], [9, 0]), more3: line([0, 0.25], [0.6, 1]), end: line([0, 0.05], [2.5, 0.05], [3.3, 1], [9, 1]) };
  private lifted(t: number) { switch (this.cut) { case 'j_open_tip': return this.sip.tip(t); case 'j_open_hold': return this.sip.hold(t); case 'j_open_more3': return 0.05; case 'j_open_more2': return 1; case 'j_open_end': return this.sip.end(t); default: return 0; } }
  private smithPlan(t: number): ReturnType<Plan> {
    const S = this.smith.fig.S, k = this.lifted(t), gulp = k > 0.98 ? 0.05 * Math.sin(this.live * 6.2) : 0, a = 0.08 + (1.12 + gulp) * ease(0.35, 1, k), u: V3 = [0, Math.cos(a), -Math.sin(a)], down: V3 = [0, -Math.sin(a), -Math.cos(a)], head = S.q[B.head]!; v.set(0, 0.045, 0.165).applyQuaternion(head).add(S.p[B.head]!);
    const lip: V3 = [v.x - (u[0] * CUP_H) / 2 - down[0] * CUP_R, v.y - (u[1] * CUP_H) / 2 - down[1] * CUP_R, v.z - (u[2] * CUP_H) / 2 - down[2] * CUP_R], rest: V3 = [-0.12, 1.02, 0.4], c: V3 = [rest[0] + (lip[0] - rest[0]) * k, rest[1] + (lip[1] - rest[1]) * k, rest[2] + (lip[2] - rest[2]) * k + 0.05 * Math.sin(k * PI)];
    const R: Grab = { ...around('R', [c[0] - CUP_GRIP, c[1], c[2]], u, [0, Math.sin(a), Math.cos(a)]), own: true }; let L: Grab | null = null;
    if (this.cut === 'j_open_tip' || this.cut === 'j_open_hold') { const p = this.on(-0.93, 1.24, 0.1); L = { at: p, fingers: [0.93, 0.34, -0.12], palm: [-0.12, 0.05, -1], hollow: 0.05, along: 0, k: this.cut === 'j_open_hold' ? 1 : ease(CATCH - 0.42, CATCH - 0.06, t) }; }
    return { R, L };
  }

  private pose(t: number) {
    const { cut } = this, i = BUSY[cut]; let R = GRIP, L = i === undefined ? LOOSE : PINCH, iron = LOOSE;
    if (cut === 'j_open_nail') L = mixHold(mixHold(PINCH, FLAT, ease(1.85, 2.15, t)), LOOSE, ease(2.85, 3.4, t));
    if (cut === 'j_open_tip') { L = mixHold(PINCH, FLAT, ease(0.55, 0.9, t)); iron = mixHold(LOOSE, SPREAD, ease(CATCH - 0.5, CATCH - 0.15, t)); } if (cut === 'j_open_hold') { L = FLAT; iron = SPREAD; }
    if (cut === 'j_open_end') { R = mixHold(FLAT, LOOSE, ease(1.95, 2.6, t)); L = GRIP; } this.joridFingers.set('R', R); this.joridFingers.set('L', L); this.smithFingers.set('R', MUG); this.smithFingers.set('L', iron);
  }

  // ---------------------------------------------------------------- Haltung und Miene
  private playJorid(P: Pose, t: number, dt: number) {
    const { cut } = this, a: Act = cut === 'j_open_nail' ? NAIL : cut === 'j_open_more1' ? REACH : cut === 'j_open_more2' ? STOOP : cut === 'j_open_more3' ? KNEEL : cut === 'j_open_end' ? TEST : OOPS; sample(a, cut === 'j_open_hold' ? t + 3 : t, P); breathe(P, this.live, cut === 'j_open_hold' || (cut === 'j_open_tip' && t > CATCH) ? 1.6 : 0.9, 0.3); shift(P, this.live + 1, 0.3);
    for (const h of this.hits()) { const f = t - h; if (f > 0 && f < 0.5) { P[C.head]! += 0.035 * Math.exp(-f * 12); P[C.chest]! += 0.03 * Math.exp(-f * 9); } if (f > -0.3 && f < 0) P[C.chest + 1]! -= 0.12 * Math.sin(((f + 0.3) / 0.3) * PI) * 0.7; } this.work.lean(P, dt);
  }
  private playSmith(P: Pose, t: number, dt: number) {
    const { cut } = this, k = this.lifted(t); sample(SMITH, t, P); breathe(P, this.live, 1, 0.22); shift(P, this.live + 4, 0.45); P[C.head]! -= 0.2 * ease(0.4, 1, k); P[C.chest]! -= 0.05 * k; if (k > 0.98) P[C.head]! += 0.018 * Math.sin(this.live * 6.2);
    if (cut === 'j_open_tip') { const b = ease(CATCH - 0.4, CATCH, t); P[C.chest + 1]! += 0.1 * b; P[C.hip]! += 0.05 * b; const j = t - CATCH; if (j > 0) { P[C.hip + 2]! += 0.02 * Math.exp(-j * 6) * Math.sin(j * 14); P[C.hip + 1]! -= 0.02 * Math.exp(-j * 5); } }
    if (cut === 'j_open_hold') { P[C.chest + 1]! += 0.1; P[C.hip]! += 0.05; const s = ease(2.45, 2.95, t); P[C.head + 1]! += 0.5 * s; P[C.head + 2]! -= 0.06 * s; P[C.chest]! -= 0.05 * ease(2.1, 2.5, t) * (1 - ease(2.6, 3.2, t)); }
    if (cut === 'j_open_end') { const s = 1 - ease(2.5, 3.1, t); P[C.head + 1]! += 0.42 * s; } this.mug.lean(P, dt);
  }
  private joridFace(t: number): Mien {
    const lids = blinkAt(this.live, 2.3); switch (this.cut) {
      case 'j_open_nail': return { lids: Math.max(lids, 0.14 * (1 - ease(1.8, 2.4, t))), brows: -0.35 + 0.65 * ease(2, 2.7, t), tilt: 0.3 * ease(2.2, 3, t), smile: -0.05 + 0.7 * ease(2.3, 3.1, t), smirk: 0.3 * ease(2.4, 3.2, t), look: [0, 0.12 * (1 - ease(1.9, 2.3, t))] };
      case 'j_open_tip': { const s = ease(1.1, 1.35, t), shut = ease(1.7, 1.86, t) * (1 - ease(2.2, 2.4, t)); return { lids: Math.max(lids * (1 - s), 0.95 * shut), brows: 0.1 + 0.85 * s, tilt: 0.7 * s, talk: 0.4 * s * (1 - ease(2.6, 3, t)), smile: 0.2 - 0.5 * s, look: [0.4 * ease(2.5, 2.8, t), 0] }; }
      case 'j_open_hold': return { lids, brows: 0.55, tilt: 0.6, smile: 0.1 + 0.5 * ease(1.6, 2.6, t), look: [0.5, 0] };
      case 'j_open_end': { const e = ease(2.4, 3.4, t); return { lids: Math.max(lids, 0.12 * e), smile: 0.45 * ease(1.2, 1.9, t) * (1 - e) - 0.12 * e, brows: 0.3 * (1 - e) - 0.4 * e, tilt: 0.2 - 0.3 * e, look: [-0.35, 0] }; }
      default: return { lids, brows: -0.2, smile: 0.1 };
    }
  }
  private smithFace(t: number): Mien {
    const lids = blinkAt(this.live, 5.1), k = this.lifted(t); if (this.cut === 'j_open_hold') { const s = ease(2.3, 2.7, t); return { lids: Math.max(lids, 0.78 * (1 - ease(1.8, 2.2, t))), arch: 0.8 * ease(2.6, 3, t), smile: 0.35 * ease(2.3, 3, t), look: [0.55 * s, 0], brows: 0.15 * ease(1.8, 2.4, t) }; }
    return { lids: Math.max(lids, 0.75 * ease(0.8, 1, k)), smile: 0.2, look: [this.cut === 'j_open_end' ? 0.3 * (1 - k) : 0, 0] };
  }

  // ---------------------------------------------------------------- Bild
  enter(cut: string) {
    const { st, jorid, smith } = this; this.cut = cut; const lair = this.lairs[cut], yard = !lair, i = BUSY[cut]; for (const p of this.cast) { p.reset(); p.fig.rest(); p.root.visible = false; } this.work.reset(); this.mug.reset(); this.tilt = this.tiltAt(0);
    this.yard.visible = yard; for (const g of Object.values(this.lairs)) g.visible = g === lair; const people = yard && cut !== 'j_open_row', end = cut === 'j_open_end'; jorid.root.visible = people; smith.root.visible = people && cut !== 'j_open_nail' && cut !== 'j_open_more1'; this.cup.visible = smith.root.visible; this.hammer.visible = people && !end; this.roll.visible = end; this.props.visible = end; 
    this.sheets.forEach((m, n) => { m.visible = end ? n < 4 : i === undefined || n <= i; });
    if (lair) {
      const who = this.foes[cut]!; for (const p of who) p.root.visible = true; if (cut === 'j_open_camp') { who[0]!.at(CAMP - 0.5, 0, 0, 0.5); who[1]!.at(CAMP + 0.85, 0, -0.75, -0.2); st.reach(CAMP, 1, -0.4, 3); } else if (cut === 'j_open_gate') { who[0]!.at(GATEWAY, 0, 0, 0.1); st.reach(GATEWAY, 1, -0.4, 3); } else { who[0]!.at(ROAD, 0, 0, -0.15); st.reach(ROAD, 1, -0.4, 3); }
    } else {
      const s = SHEETS[i ?? 10]!; if (end) jorid.at(1.44, 0, 0.66, -0.8); else jorid.at(s.x + 0.1, 0, cut === 'j_open_more3' ? 0.66 : 0.6, PI); smith.at(end ? -1.62 : -1.68, 0, end ? 0.7 : 0.42, end ? 0.5 : 0.12); st.reach(0, 1, 0, 3.6);
    }
    for (let n = 0; n < SETTLE; n++) for (const p of this.cast) if (p.root.visible) p.tick(0, 1 / 30);
  }
  update({ cut, t, dt, live }: Shot) {
    const { st, board } = this; this.live = live; this.tilt = this.tiltAt(t); board.rotation.x = this.tilt; this.setNails(t);
    // Papier: jeder Schlag und das Kippen lassen die Blätter unten flattern
    const jolt = this.hits().reduce((a, h) => a + (t > h ? Math.exp(-(t - h) * 7) : 0), 0) * 0.5 + (cut === 'j_open_tip' && t > CATCH ? Math.exp(-(t - CATCH) * 3) : 0); this.sheets.forEach((m, n) => { m.rotation.x = -Math.max(0, this.tilt * 0.55 + 0.016 * Math.sin(live * 1.3 + n * 1.7) + 0.07 * jolt * (0.6 + 0.4 * Math.sin(t * 26 + n * 2.1))); });
    this.pose(t); for (const p of this.cast) if (p.root.visible) p.tick(t, dt); st.lights.clear(); const f = 0.92 + 0.08 * Math.sin(live * 8.3) * Math.sin(live * 3.1), lamp = (l: THREE.PointLight, c: string, x: number, y: number, z: number, d: number, k: number) => { l.color.set(c); l.position.set(x, y, z); l.distance = d; l.intensity = k; };
    if (cut === 'j_open_camp') { st.mood(WOOD); lamp(st.lampA, '#ff9a44', CAMP + 0.3, 0.7, 1.35, 7, 9 * f); lamp(st.lampB, '#ff9a44', CAMP, 1, 0, 1, 0); }
    else if (cut === 'j_open_gate') { st.mood(TOWN); lamp(st.lampA, '#ffb366', GATEWAY - 1.6, 1.6, 1.4, 7, 7 * f); lamp(st.lampB, '#ffb366', GATEWAY, 1, 0, 1, 0); }
    else if (cut === 'j_open_fuse') { st.mood(ASH); lamp(st.lampA, '#ff7a34', ROAD + 1.8, 1.2, -2.2, 8, 14 * f); lamp(st.lampB, '#ffb45c', ROAD + 0.2, 1.2, 0.8, 4, 4 * f * (0.8 + 0.2 * Math.sin(live * 31))); }
    else { const near = cut === 'j_open_nail' || cut === 'j_open_hold', dark = cut === 'j_open_row' ? ease(1.6, 3.6, t) : 0; st.mood(near ? EVENING_NEAR : EVENING, LATE, dark); lamp(st.lampA, '#ff9a44', -3.6, 1.5, 0.9, 9, 20 * f * (1 - 0.7 * dark)); lamp(st.lampB, '#ffb866', 2.5, 2.1, -1.6, 7, 9 * f * (1 - 0.7 * dark)); }
  }
}
export const build = (st: FilmStage, cast: FilmCast): Steps<FilmSet> => BoardSet.build(st, cast);
