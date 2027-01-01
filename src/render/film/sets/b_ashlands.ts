/** Schauplatz `b_ashlands`: Linns Zimmer. Das Fenster liegt bei z = −3, davor eine breite Bank; draußen, weit unten, brennt das Land unter der angeketteten Sonne. */
import '../../props/parts/plan_morning';
import '../../props/parts/plan_home';
import * as THREE from 'three';
import { line } from '../../../film/curve';
import { noise3 } from '../../core/noise';
import { THEMES } from '../../environment/theme';
import { SURF, type Paint } from '../../geo/Geo';
import { box, ico, lathe, plate, tube } from '../../geo/Part';
import { C, type Pose } from '../../figures/anim/pose';
import type { ExtraCtx } from '../../figures/model';
import type { Mien } from '../../figures/parts/fineface';
import type { Steps } from '../../figures/core/tables';
import { act, breathe, tremble, type Hold } from '../act';
import { B } from '../../figures/core/rig';
import { Sheet } from '../cast/cloth';
import { karhaz } from '../cast/karhaz';
import { blink, carry, setBrows } from '../cast/kit';
import { along, lay, wristFor } from '../cast/palm';
import { without } from '../cast/strip';
import { Tread, type Spot } from '../cast/tread';
import { FORGE } from '../moods';
import { acting, type Hands, type Puppet, type Role } from '../puppet';
import type { FilmStage, Mood } from '../stage';
import { linkGeo, layChain } from '../sun';
import { kit, mix, own, PI, rng, SetBase, smooth, type Shot } from './common';
import type { Make } from './index';

const T = THEMES.valtheris, ASH = THEMES.ashlands, ID = 'b_ashlands_';
/** Raum: halbe Breite, Tiefe, Höhe; Fenster: Mitte, halbe Breite, unten, oben */ const RX = 3.1, Z0 = -3, Z1 = 3.6, RY = 3.2, WX = -0.3, WW = 1.15, WLO = 0.72, WHI = 2.75, SEAT = 0.56, SCALE = 0.5, /** Vorhang vor der Bank */ HANG = 0.8, /** Türöffnung in der rechten Wand (z) */ DOOR = [1.2, 2.36] as const;
/** Sonne tief vor dem Fenster, zu groß und zu hell */
const SUN: [number, number, number] = [-0.16, 0.2, -1];
const ROOM: Mood = { ...FORGE, sky: { ...FORGE.sky, zen: '#8a3a20', mid: '#f0a050', hor: '#ffe6a8', line: '#5a2414', sun: '#fff0b8', r: 0.13, halo: 1, clouds: 0.5, lit: '#fff0c0', rays: 1 }, disc: SUN, key: [-0.2, 0.46, -1], keyC: '#ffd894', keyI: 5, amb: '#b49a98', ambG: '#b07a50', ambI: 0.85, fog: '#7a4a34', near: 8, far: 40, wind: 0.3, exposure: 1, lo: '#1c0e14', hi: '#fff0d0', sat: 1.04, drift: { vel: [0.03, 0.04, 0.05], size: 0.007, color: '#ffe4ac', box: 5, sway: 0.4, light: 1, k: 0.8, long: 1, n: 0.6 } };
const LAND: Mood = { ...ROOM, sky: { ...ROOM.sky, zen: '#4a1c1c', mid: '#c4562a', hor: '#ffbe62', line: '#3a120e', clouds: 0.75, lit: '#ffb05a', halo: 0.75 }, key: [-0.3, 0.5, 0.35], keyC: '#ffb070', keyI: 1.9, amb: '#8a5a62', ambG: '#c0501c', ambI: 0.8, fog: '#c8582a', near: 26, far: 170, wind: 1.4, drift: { vel: [0.6, 0.9, 0.4], size: 0.012, color: '#ffb050', box: 8, sway: 0.4, light: 1, k: 1, long: 1.6, n: 0.7 } };

/** Knien vor dem Schlitten, rechtes Knie am Boden */
const KNEEL: Hold = { hip: [0, -0.47, 0], hipR: [0.2, 0, 0], spine: [0.42, 0, 0], chest: [0.3, 0, 0], head: [0.3, 0, 0], R: [0.05, -0.5, 0.62], L: [-0.05, -0.5, 0.62], dR: [0.6, 0, 0.8], dL: [-0.6, 0, 0.8], fR: [0.02, 0.07, -0.56, 1.25, 0], fL: [0.03, 0, 0.3, 0, 0.1] };
/** Hand fährt über das Holz, der Blick folgt; dann greifen beide zu, und er hebt an */
const FIND = act(KNEEL, [{ t: 0 }, { t: 1, chest: [0.28, -0.14, 0.02], head: [0.14, -0.28, 0.04] }, { t: 2, chest: [0.3, -0.08, 0], head: [0.16, -0.36, 0.05] }, { t: 2.9, head: [0.16, -0.4, 0.05], chest: [0.28, -0.06, 0] }, { t: 3.7, head: [-0.12, -0.42, 0.02], chest: [0.34, 0, 0], spine: [0.5, 0, 0], hipR: [0.34, 0, 0] }, { t: 4.4, chest: [0.42, 0, 0], spine: [0.6, 0, 0], head: [-0.34, -0.36, 0], hipR: [0.4, 0, 0], hip: [0, -0.5, 0.02] }, { t: 6.05, chest: [0.06, 0, 0], spine: [0.1, 0, 0], head: [0.4, 0, 0.02], hip: [0, -0.42, 0.02], hipR: [0.04, 0, 0] }, { t: 6.2, head: [0.38, 0, 0.04], chest: [0.02, 0, 0], hip: [0, -0.4, 0.03] }]);
const STAND: Hold = { hip: [0, -0.02, 0], spine: [0.04, 0, 0], chest: [0.02, 0, 0], head: [0.16, 0, 0], R: [-0.16, -0.9, 0.14], L: [0.16, -0.9, 0.14], dR: [0.2, -0.3, 0.9], dL: [-0.2, -0.3, 0.9] };
/** Er kommt herein und bleibt stehen */
const ENTER = act(STAND, [{ t: 0 }, { t: 3.6, head: [0.18, 0.1, 0] }, { t: 4.5, head: [0.26, 0.24, 0.03], chest: [0.08, 0.04, 0] }, { t: 5.2, head: [0.3, 0.26, 0.04], chest: [0.1, 0.05, 0] }]);
/** Am Ofen: Er kniet davor, sieht hinein und drückt die kleine Tür zu */
const STOVE = act({ ...KNEEL, spine: [0.26, 0, 0], chest: [0.2, -0.05, 0], head: [0.2, 0.1, 0] }, [{ t: 0 }, { t: 1.3, chest: [0.24, -0.02, 0], head: [0.26, 0.16, 0.05] }, { t: 2.6, spine: [0.32, 0, 0], chest: [0.26, 0.1, 0], head: [0.16, 0.12, 0.02] }, { t: 3.4, spine: [0.28, 0, 0], chest: [0.2, 0.08, 0], head: [0.32, 0.1, 0.06] }]);
/** Er trägt ihn ans Fenster und setzt ihn ab, ganz behutsam */
const PLACE = act({ ...STAND, spine: [-0.06, 0, 0], chest: [-0.06, 0, 0], head: [0.3, 0, 0] }, [{ t: 0 }, { t: 1.8, head: [0.24, 0, 0] }, { t: 2.5, spine: [0.08, 0, 0], chest: [0.06, 0, 0] }, { t: 3.4, spine: [0.46, 0, 0], chest: [0.36, 0, 0], head: [0.04, 0, 0], hip: [0, -0.12, -0.12], hipR: [0.16, 0, 0] }, { t: 4, spine: [0.46, 0, 0], chest: [0.34, 0, 0], hip: [0, -0.12, -0.12], hipR: [0.16, 0, 0] }, { t: 5.2, spine: [0.02, 0, 0], chest: [0.02, 0, 0], head: [0.02, -0.06, 0], hip: [0, -0.02, 0], hipR: [0, 0, 0] }]);
/** Am Vorhang: Das Licht tut weh, er greift zu, zieht ein Stück, sieht noch einmal hin und lässt los */
const LOOK = act({ ...STAND, head: [0.06, 0, 0] }, [{ t: 0 }, { t: 0.7, head: [0.1, 0.12, 0.03], chest: [0.02, 0.06, 0] }, { t: 1.5, head: [0.04, -0.1, 0], chest: [0.02, -0.12, 0] }, { t: 2.3, head: [0.14, -0.16, 0.03], chest: [0.08, -0.06, 0] }, { t: 3.1, head: [0.02, 0.04, 0] }, { t: 4.1, head: [-0.04, 0.06, 0], chest: [-0.04, -0.02, 0] }, { t: 5.2, head: [-0.08, 0.04, -0.02], chest: [-0.06, 0.02, 0] }, { t: 6.4, head: [-0.09, 0.03, -0.02] }]);
/** So weit ist der rechte Vorhang vorgezogen (Anteil seiner Breite) */
const DRAWN = line([0, 0.42], [1.5, 0.42], [2.5, 0.74], [3.3, 0.76], [4.6, 0.46], [6.4, 0.44]);
/** Vorhang: Zahl der Falten und Länge (m) */ const FOLDS = 7, DROP = 2.84, GRIP = 1.42, /** Lage in der Falte (Bogenmaß) an der Stelle u quer, v längs */ folds = (u: number, v: number) => u * FOLDS * 2 * PI + 0.7 * Math.sin(v * 2.2 + u * 6);
/** So weit steht die Ofentür offen (Bogenmaß) */ const AJAR = 1.05;
const at = (x: number, z: number, a = PI): Spot => ({ x, y: 0, z, a });
/** gemütliche Schritte: Fersen rollen ab, der letzte schließt auf */
const strideTo = (from: [number, number], to: [number, number], a: number, n: number, t0: number, beat: number) => {
  const p = (k: number, g: number): Spot => at(mix(from[0], to[0], k) + Math.cos(a) * 0.12 * g, mix(from[1], to[1], k) - Math.sin(a) * 0.12 * g, a), list = []; let t = t0;
  for (let i = 1; i <= n; i++) { const R = i % 2 === 1; list.push({ f: R ? 'R' as const : 'L' as const, t, d: beat * 0.74, to: p(Math.min(1, i / (n - 1)), R ? -1 : 1), lift: 0.07 }); t += beat; }
  return { start: { R: p(0, -1), L: p(0, 1) }, steps: list };
};

class LinnSet extends SetBase {
  private lord!: Puppet; private front!: Puppet; private behind!: Puppet; private room = new THREE.Group(); private land = new THREE.Group(); private sled!: THREE.Mesh; private door = new THREE.Group(); private hatch = new THREE.Group(); private curtain: Sheet[] = []; private glare!: THREE.Mesh; private links!: THREE.InstancedMesh; private cut = ''; private walk: Record<string, Tread> = {}; private a = new THREE.Vector3(); private b = new THREE.Vector3(); private e = new THREE.Vector3(); private last = -1; private more = 0; /** Brandherde für den Lichtschein */ private hot: [number, number, number, number][] = [];
  static *build(st: FilmStage): Steps<LinnSet> { const s = new LinnSet(st); s.group.add(s.room, s.land); yield* s.chamber(); yield* s.outside(); yield* s.people(); return s; }
  private *chamber(): Steps {
    const { st, room } = this, k = kit(T, 21), g = k.g, r = rng(5), plaster: Paint = { c: '#e2d0b4', lo: '#9a8070', vary: 0.05, surf: SURF.stone, glow: 0.1 }, plank = k.wood({ c: '#9a7350', lo: '#4a3226' }), dark = k.wood({ c: '#6a4a36', lo: '#30201a' }), stone = k.stone({ c: '#b8aca4', topAmt: 0 }), blue: Paint = { c: '#6f8fc0', lo: '#3f5680', surf: SURF.wood, vary: 0.08, edge: 0.5, vivid: true };
    for (let i = 0; i < 15; i++) { const x = -RX + 0.21 + i * 0.42; let z = Z0; while (z < Z1) { const l = Math.min(Z1 - z, r.range(1.3, 2.6)); g.add(box(0.41, 0.1, l - 0.012, 0.012).move(x, -0.1 + r.range(0, 0.006), z + l / 2), plank); z += l; } }
    // Fensterwand mit tiefer Leibung, Seitenwände mit Täfelung, Balkendecke; der Kamera im Rücken fehlt die vierte Wand nicht
    const wall = (w: number, h: number, x: number, y: number) => g.add(box(w, h, 0.7, 0.02).move(x, y, Z0 - 0.35), plaster); wall(WX - WW + RX, RY, (WX - WW - RX) / 2, 0); wall(RX - WX - WW, RY, (RX + WX + WW) / 2, 0); wall(WW * 2, WLO, WX, 0); wall(WW * 2, RY - WHI, WX, WHI);
    for (const x of [-1, 1]) { /* rechts bleibt die Türöffnung frei, auch von Täfelung und Leiste */ const open = (a: number, b: number): [number, number][] => x < 0 ? [[a, b]] : ([[a, Math.min(b, DOOR[0])], [Math.max(a, DOOR[1]), b]] as [number, number][]).filter(([c, d]) => d - c > 0.03), side = (a: number, b: number, w: number, h: number, c: number, y: number, paint: Paint) => { for (const [f, e] of open(a, b)) g.add(box(w, h, e - f, 0.02).move(x * (RX + c), y, (f + e) / 2), paint); };
      side(Z0, Z1, 0.3, RY, 0.15, 0, plaster); if (x > 0) g.add(box(0.3, RY - 2.25, DOOR[1] - DOOR[0], 0.02).move(RX + 0.15, 2.25, (DOOR[0] + DOOR[1]) / 2), plaster); for (let i = 0; i < 9; i++) { const z = Z0 + 0.4 + i * 0.72; side(z - 0.33, z + 0.33, 0.05, 0.92, -0.02, 0.06, blue); } side(Z0, Z1, 0.09, 0.08, -0.03, 1, dark); } g.add(box(RX * 2, RY, 0.3).move(0, 0, Z1 + 0.15), plaster); yield;
    g.add(box(RX * 2 + 0.6, 0.2, Z1 - Z0 + 1).move(0, RY, (Z0 + Z1) / 2), dark); for (let i = 0; i < 5; i++) g.add(box(0.22, 0.24, Z1 - Z0, 0.03).move(-2.5 + i * 1.25, RY - 0.24, (Z0 + Z1) / 2), dark);
    // Gemalte Sterne über der Täfelung, eine Messlatte mit Kerben: so groß war sie
    for (let i = 0; i < 13; i++) { const z = Z0 + 0.5 + i * 0.5; if (z > DOOR[0] && z < DOOR[1]) continue; g.add(plate([[0, 0.07], [-0.02, 0.02], [-0.07, 0], [-0.02, -0.02], [0, -0.07], [0.02, -0.02], [0.07, 0], [0.02, 0.02]], 0.01, 0.002).rotY(-PI / 2).move(RX - 0.005, 1.28 + 0.12 * Math.sin(i * 1.7), z), { c: '#e8cf8a', lo: '#b08f4c', vary: 0, noAo: true }); }
    // Fenster: Rahmen, Mittelpfosten, Sprossen, davor die Bank mit Kissen
    const fz = Z0 - 0.52; for (const x of [-WW, 0, WW]) g.add(box(0.1, WHI - WLO, 0.1, 0.015).move(WX + x, WLO, fz), dark); for (const y of [WLO, 1.42, 2.08, WHI - 0.08]) g.add(box(WW * 2, 0.07, 0.08, 0.012).move(WX, y, fz), dark); for (const x of [-0.58, 0.58]) g.add(box(0.035, WHI - WLO, 0.05, 0.008).move(WX + x, WLO, fz), dark);
    g.add(box(WW * 2 + 0.3, SEAT - 0.07, 0.72, 0.02).move(WX, 0, Z0 + 0.3), blue); g.add(box(WW * 2 + 0.42, 0.07, 1.36, 0.02).move(WX, SEAT - 0.07, Z0 + 0.02), dark); yield;
    // Kleiner Kachelofen mit offener Tür, darin nur Asche
    { const o = kit(T, 8), G = o.g, tile: Paint = { c: '#7fa0a0', lo: '#3f5a62', surf: SURF.stone, vary: 0.12, edge: 0.6, vivid: true }, iron = o.metal({ c: '#5c5a60', lo: '#26242a' }); G.add(box(0.95, 0.24, 0.95, 0.03), stone); G.add(box(0.78, 1.55, 0.78, 0.02).move(0, 0.24, 0), { ...tile, c: '#4f6a70' }); for (let y = 0; y < 5; y++) for (let i = 0; i < 3; i++) { const p = -0.26 + i * 0.26, h = 0.3 + y * 0.295; if (!(i === 1 && y < 2)) G.add(box(0.24, 0.275, 0.05, 0.022).move(p, h, 0.4), tile); G.add(box(0.05, 0.275, 0.24, 0.022).move(0.4, h, p), tile); } G.add(box(0.92, 0.12, 0.92, 0.03).move(0, 1.79, 0), tile); G.add(lathe([[0.36, 1.9], [0.32, 2.02], [0.12, 2.16], [0.1, 3.3]], 10), iron);
      G.add(box(0.3, 0.42, 0.06, 0.01).move(0, 0.4, 0.375), { c: '#0b0f16', lo: '#05070b', noAo: true, vary: 0, vivid: true }); for (const [x, y, w, h] of [[-0.17, 0.38, 0.04, 0.48], [0.17, 0.38, 0.04, 0.48], [0, 0.83, 0.38, 0.04], [0, 0.36, 0.38, 0.04]] as const) G.add(box(w, h, 0.09, 0.01).move(x, y, 0.4), iron); G.add(box(0.26, 0.05, 0.1, 0.02).rough(0.02, 6, 1).move(0, 0.4, 0.37), { c: '#a39a94', lo: '#5c5450', vary: 0.2 });
      const m = st.mesh(G, room); m.position.set(-2.52, 0, -0.35); m.rotation.y = PI / 2; const d = kit(T, 9); d.g.add(box(0.33, 0.43, 0.035, 0.01).move(0.165, 0, 0), iron); d.g.add(ico(1, 1).scale(0.075, 0.075, 0.012).move(0.165, 0.22, -0.034), d.metal({ c: '#c09a50', vivid: true })); d.g.add(tube([[0.27, 0.16, -0.03], [0.27, 0.16, -0.07], [0.27, 0.27, -0.07], [0.27, 0.27, -0.03]], [0.012], 5), iron); st.mesh(d.g, this.hatch); this.hatch.position.set(-2.095, 0.39, -0.515); room.add(this.hatch); } yield;
    st.mesh(g, room); yield; this.prop('child_bed', 0, 2.35, 0, -1.92, 0, 0.92, { ...T, moss: '#d6c3a8', mossAmt: 0 }, room); yield; this.prop('toy_dog', 0, 2.2, 0, -0.35, -2.2, 0.8, T, room); yield;
    // Tür rechts, schwingt ins Zimmer; dahinter ein dunkler Flur, in dem Karhaz wartet
    { const d = kit(T, 4), f = kit(T, 6); for (let i = 0; i < 4; i++) d.g.add(box(0.05, 2.22, 0.25, 0.012).move(0, 0, -0.13 - i * 0.255), d.wood({ c: '#7a5438', lo: '#38241a' })); for (const y of [0.35, 1.7]) d.g.add(box(0.075, 0.1, 0.96, 0.01).move(0, y, -0.5), d.metal()); st.mesh(d.g, this.door); this.door.position.set(RX - 0.02, 0, 2.3); room.add(this.door); { const hall: Paint = { c: '#140e12', lo: '#0c080a', noAo: true }; f.g.add(box(0.06, RY, 6).move(RX + 1.7, 0, 0.6), hall); f.g.add(box(1.7, 0.1, 6).move(RX + 0.9, -0.1, 0.6), hall); } for (const z of [1.16, 2.4]) f.g.add(box(0.14, 2.32, 0.14, 0.02).move(RX - 0.03, 0, z), dark); f.g.add(box(0.14, 0.14, 1.4, 0.02).move(RX - 0.03, 2.25, 1.78), dark); st.mesh(f.g, room); } yield;
    // Vorhänge: hängen an einer Stange, falten sich beim Zusammenschieben
    { const c = kit(T, 3); c.g.add(tube([[WX - WW - 0.35, 2.92, Z0 + HANG], [WX + WW + 0.35, 2.92, Z0 + HANG]], [0.025], 6), c.metal({ c: '#c09a50' })); st.mesh(c.g, room); const blue2: Paint = { c: '#4a69a8', lo: '#22335e', surf: SURF.cloth, smooth: true, vivid: true }, hem: Paint = { ...blue2, c: '#d8b868', lo: '#93763a' };
      for (let i = 0; i < 2; i++) { const q = new Sheet(st, room, FOLDS * 12, 16, 1.5, DROP, (v) => (v > 0.96 ? hem : blue2)), g2 = q.mesh.geometry, P = g2.getAttribute('position'), K = g2.getAttribute('aCol'); /* jede Falte hat eine helle und eine dunkle Flanke */ for (let j = 0; j < P.count; j++) { const f = Math.sin(folds(P.getX(j) / 1.5, P.getZ(j) / DROP)), m = 0.52 + 0.5 * smooth(-0.75, 0.55, f); K.setXYZ(j, K.getX(j) * m, K.getY(j) * m, K.getZ(j) * (0.25 + 0.75 * m)); } q.mesh.receiveShadow = false; this.curtain.push(q); } } yield;
    this.sled = this.prop('sled', 0, 0, 0, 0, 0, SCALE, { ...T, wood: '#a4764c', woodLo: '#553522' }, this.group); { const w = kit(T, 2); w.g.add(box(WW * 2, WHI - WLO, 0.02).move(WX, WLO, Z0 - 0.62), { ...w.glow('#ffe09a', 0.42), surf: SURF.air }); this.glare = st.mesh(w.g, room, false); } yield;
  }
  /** Verbranntes Land unter dem Turm: Felder in Flammen, ein Dorf, dahinter die Zitadelle mit der Kette zur Sonne */
  private *outside(): Steps {
    const { st, land } = this, k = kit(ASH, 7), g = k.g, r = rng(12), h = (x: number, z: number) => -9 + 5 * noise3(x * 0.03, 1, z * 0.03, 4) + 1.4 * noise3(x * 0.12, 2, z * 0.12, 5) + 7 * smooth(-90, -160, z);
    st.mesh(st.land(h, -110, 110, -190, -5, 70, 74, { c: '#6a4234', lo: '#2a1a1c', top: '#43302e', topAmt: 0.7, vary: 0.25, surf: SURF.leaf }), land, false); yield;
    const fire = (x: number, z: number, s: number) => { const y = h(x, z) - 0.2; if (z > -62) this.hot.push([x, y + s * 0.9, z, s]); for (let i = 0; i < 5; i++) { const a = i * 2.4, d = i ? s * 0.42 : 0; k.flame(x + Math.sin(a) * d, y, z + Math.cos(a) * d, s * (i ? 0.4 + (i % 3) * 0.13 : 0.85), i % 2 ? '#ff5a14' : '#ff9a30'); } };
    for (let i = 0; i < 46; i++) { const z = -16 - r.next() ** 1.3 * 95, x = r.range(-0.62, 0.62) * (-z + 8); fire(x, z, r.range(1.1, 2.3) * (1 - z / 90)); } for (const [x, z, q] of [[-8.5, -25, 1.5], [-10.6, -24.2, 1.1], [4.5, -33, 1.7], [6.8, -32, 1.2], [-14, -33, 1.6], [13, -40, 1.8]] as const) { const y = h(x, z) + 3.4; for (let i = 0; i < 6; i++) k.flame(x + Math.sin(i * 2.4) * q * 0.8, y - (i % 3) * 0.7, z + Math.cos(i * 2.4) * q * 0.6, q * (0.5 + (i % 3) * 0.22), i % 2 ? '#ff5a14' : '#ffa63a'); } yield; for (const [x, z, q] of [[-9, -24, 9], [11, -31, 11], [-22, -48, 16], [20, -62, 18], [2, -74, 18], [-40, -86, 24], [44, -92, 24]] as const) k.smoke(x, h(x, z) + 1, z, q, q * 0.055, '#5c4448', '#251a20'); yield;
    for (let i = 0; i < 10; i++) { const x = -52 + i * 11.5, z = -118 - 9 * Math.sin(i * 1.7), H = 12 + (i * 7) % 11; g.add(lathe([[2.6, 0], [2, H * 0.3], [1.7, H * 0.8], [2.3, H * 0.86], [1.2, H * 0.94], [0.05, H * 1.2]], 7).move(x + 34, h(x + 34, z) - 1, z), k.stone({ c: '#6a4a48', lo: '#30202a', topAmt: 0 })); } st.mesh(g, land, false); yield;
    for (const [kd, v, x, z, a, q] of [['farmhouse', 0, -8.5, -25, 0.5, 1.2], ['farmhouse', 1, 4.5, -33, -0.6, 1.2], ['house_ruin', 0, -14, -33, 0.3, 1.5], ['house_ruin', 1, 13, -40, -0.4, 1.6], ['tree_dead', 0, 6.5, -20, 0, 1.3], ['tree_dead', 1, -11, -27, 1, 1.5], ['tree_dead', 0, 13, -30, 2, 1.6]] as const) { this.prop(kd, v, x, h(x, z) - 0.2, z, a, q, ASH, land); yield; }
    this.links = new THREE.InstancedMesh(st.own(linkGeo(0.2).build()), st.mat, 46); this.links.frustumCulled = false; land.add(this.links); st.own(this.links); const from = new THREE.Vector3(26, 10, -120), to = new THREE.Vector3(...SUN).normalize().multiplyScalar(170), n = from.distanceTo(to); layChain(this.links, (s, o) => { const u = s / n; o.lerpVectors(from, to, u); o.y -= Math.sin(Math.min(1, u) * PI) * 5; }, 0, n, 4.6, 0); yield;
  }
  private *people(): Steps {
    const whole = yield* own(() => karhaz(false, 1), 'film_karhaz'), role: Role = { soft: 0.55, play: (P, t, dt, me) => this.pose(P, t, dt, me), hands: (t, o) => this.hands(t, o), after: (c, t) => this.palms(c, t), mien: (t) => this.face(t) };
    // Von hinten gesehen stieß die Hose beim Gehen durch den Rock: Dort fehlt dieses verdeckte Stück
    this.front = this.puppet(whole, role); this.behind = this.puppet(without(whole, (v) => v.y > 0.42 && v.y < 0.95 && v.z < 0 && v.r < 0.22 && v.g > v.r * 0.4), role); this.lord = this.front; const b = this.lord.fig.model.rig.body;
    const e = strideTo([RX + 0.8, 1.8], [1.75, 1.35], -PI / 2 - 0.3, 5, 1.25, 0.72), w = strideTo([0.35, 0.35], [WX + 0.05, Z0 + 1.12], PI, 5, 0, 0.66); this.walk[ID + 'zimmer'] = new Tread(e.start, e.steps, b, 1, 0.035, 0.36); this.walk[ID + 'fenster'] = new Tread(w.start, w.steps, b, 1, 0.035, 0.34);
    const still = (x: number, z: number, a: number, wide = 0.13) => new Tread({ R: { x: x - Math.cos(a) * wide, y: 0, z: z + Math.sin(a) * wide, a: a - 0.18 }, L: { x: x + Math.cos(a) * wide, y: 0, z: z - Math.sin(a) * wide + 0.04, a: a + 0.18 } }, [], b, 1, 0.035); this.walk[ID + 'vorhang'] = still(WX + 0.28, Z0 + 1.28, PI + 0.1); yield;
  }
  private get n() { return this.cut.slice(ID.length); }
  private pose(P: Pose, t: number, dt: number, me: Puppet) {
    const n = this.n; acting({ zimmer: ENTER, ofen: STOVE, schlitten: FIND, fenster: PLACE, vorhang: LOOK }[n] ?? ENTER)!(P, t, dt, me); breathe(P, t, n === 'vorhang' ? 1.5 : 1.1, 0.24); if (n === 'schlitten') tremble(P, t, 0.35 * smooth(2, 3, t)); this.walk[this.cut]?.plant(P, me.root, t, 1);
  }
  /** Lage des Schlittens: vor ihm am Boden, dann in seinen Händen, dann auf der Bank */
  private carryAt(t: number) {
    const s = this.sled, n = this.n, r = this.lord.root; s.rotation.set(0, -PI / 2, 0);
    if (n === 'zimmer' || n === 'ofen') { s.position.set(1.05, 0.0, -1.85); s.rotation.y = 0.08; } else if (n === 'schlitten') { const k = smooth(4.4, 5.95, t); s.position.set(0.5, 0.55 * k, -0.9 + 0.2 * k); s.rotation.z = 0.05 * Math.sin(k * PI); } else if (n === 'fenster') { const k = smooth(2.3, 3.6, t); s.position.set(mix(r.position.x, WX, k), mix(0.86, SEAT, k) + 0.03 * Math.sin(k * PI) + 0.012 * Math.sin(t * 9.5) * smooth(2.4, 2, t), mix(r.position.z - 0.42, Z0 + 0.32, k)); } else { s.position.set(WX - 0.05, SEAT, Z0 + 0.32); }
  }
  /** Griff unter dem Holm, `g` = −1 links, 1 rechts von ihm aus gesehen */
  private grip(g: number, out: THREE.Vector3) { return out.set(0.45, 0.42, g * 0.62).applyEuler(this.sled.rotation).multiplyScalar(SCALE).add(this.sled.position); }
  private hands(t: number, o: Hands) {
    const n = this.n, root = this.lord.root, fig = this.lord.fig; o.kR = o.kL = 0; const to = (v: THREE.Vector3) => root.worldToLocal(v);
    if (n === 'ofen') { // Finger um die freie Kante der Tür, die Linke ruht auf dem Knie
      this.hatch.updateMatrixWorld(true); this.e.set(0.325, 0.27, -0.01).applyMatrix4(this.hatch.matrixWorld); o.R = to(wristFor(fig, 'R', this.e, this.a, 0.085, 0.01)); o.kR = 1; o.L = to(fig.boneWorld(B.shinL, this.b, -0.01, 0.055, 0.03)); o.kL = 1; }
    else if (n === 'schlitten') { // erst streicht die Rechte über die Lehne, dann fassen beide die Holme
      const wipe = smooth(0.3, 0.9, t) * smooth(3.3, 2.7, t), sweep = 0.17 * Math.sin((t - 0.9) * 2.6) * smooth(0.8, 1.1, t); this.sled.updateMatrixWorld(true); this.e.set(sweep * 1.6, 0.93, -1.1).applyMatrix4(this.sled.matrixWorld); const hold = smooth(3.4, 4.2, t); this.grip(-1, this.b); this.e.lerp(this.b, hold); o.R = to(wristFor(fig, 'R', this.e, this.a, 0.07, 0.005)); o.kR = Math.max(wipe, hold, smooth(0.3, 0.9, t)); this.grip(1, this.b); wristFor(fig, 'L', this.b, this.b, 0.09, 0); o.L = to(fig.boneWorld(B.shinL, this.e, 0.02, 0.09, 0.05)).lerp(to(this.b), smooth(3.2, 4.1, t)); o.kL = 1; }
    else if (n === 'fenster') { const k = smooth(4.5, 3.95, t); this.grip(-1, this.e); o.R = to(wristFor(fig, 'R', this.e, this.a, 0.09, 0)); this.grip(1, this.e); o.L = to(wristFor(fig, 'L', this.e, this.b, 0.09, 0)); o.kR = o.kL = k; }
    else if (n === 'vorhang') { const k = smooth(0.8, 1.5, t) * smooth(5.2, 4.6, t); this.e.set(this.edge(t) - 0.045, GRIP, Z0 + HANG - 0.02); /* die Kante liegt in der Faust; weiter innen stäche sie durch den Stoff */ o.L = to(wristFor(fig, 'L', this.e, this.b, 0.09, 0)); o.kL = 0; o.R = to(wristFor(fig, 'R', this.e, this.a, 0.09, 0)); o.kR = 0; if (this.e.x > root.position.x) { o.L = to(wristFor(fig, 'L', this.e, this.b, 0.09, 0)); } o.kR = k; }
  }
  /** Breite des rechten Vorhangs in der Höhe `v` (0 = Stange): Der Saum kommt später nach und schwingt aus */
  private wide(t: number, v: number) { const at = DRAWN(t - 0.34 * v * v), pull = DRAWN(t) - DRAWN(t - 0.3); return at + 0.012 * v * Math.sin(t * 5 - v * 2.6) * smooth(1.4, 2.4, t) * smooth(6.6, 4.8, t) - 0.12 * pull * v * v; }
  /** Kante des rechten Vorhangs auf Griffhöhe (Welt-x) */ private edge(t: number) { return WX + WW + 0.32 - 1.5 * this.wide(t, (2.92 - GRIP) / DROP); }
  /** Stoff legen: `s` Seite, `k` Anteil der Breite je Höhe, `hold` = Hand rafft die Kante */
  private hang(s: number, k: (v: number) => number, live: number, hold: number) {
    this.curtain[s < 0 ? 0 : 1]!.shape((u, v, o) => {
      const w = k(v), f = folds(u, v), y = 2.92 - v * DROP, near = hold * Math.exp(-(((y - GRIP) / 0.3) ** 2)) * smooth(0.62, 1, u), deep = (0.03 + 0.085 * Math.min(1, v * 5)) * (1.25 - w * 0.55) * (1 - 0.8 * near);
      o.set(WX + s * (WW + 0.32) - s * (u * 1.5 * w + deep * 0.14 * Math.sin(f * 2) + 0.035 * v * u * (1 - near) * Math.sin(v * 7 + live * 1.1)), y + 0.022 * v * Math.cos(f), Z0 + HANG + deep * Math.cos(f) + 0.025 * v * Math.sin(live * 0.9 + u * 4 + s)); });
  }
  private palms(c: ExtraCtx, t: number) {
    const n = this.n; if (n === 'ofen') { lay(c, 'R', along(c, 'R', 0.7), 1, [1, 0, 0.2]); lay(c, 'L', [-0.85, -0.45, 0.5]); } else if (n === 'schlitten') { lay(c, 'R', [-1, -0.2, 0.12], smooth(0, 0.7, t) * smooth(4, 3.4, t)); lay(c, 'L', [-0.5, -0.45, 0.7], smooth(3.9, 3.3, t)); const k = smooth(3.4, 4.1, t); carry(c, 'R', [0.5, 0.05, 0.85], k); carry(c, 'L', [-0.5, 0.05, 0.85], k); } else if (n === 'fenster') { const k = smooth(4.5, 3.95, t); carry(c, 'R', [0.5, 0.05, 0.85], k); carry(c, 'L', [-0.5, 0.05, 0.85], k); }
    if (n === 'vorhang') lay(c, 'R', along(c, 'R', 0.5), smooth(0.7, 1.4, t) * smooth(5.2, 4.7, t), [0, 0.1, -1]);
    setBrows(c, n === 'vorhang' ? mix(0.3, 0.02, smooth(3.4, 5, t)) : 0.32);
  }
  private face(t: number): Mien {
    switch (this.n) {
      case 'schlitten': return { lids: Math.max(0.42, blink(t, [1.4, 3.3, 3.55]), 0.9 * smooth(5.2, 5.5, t) * smooth(6.1, 5.8, t)), smile: -0.2 + 0.2 * smooth(1.2, 2.2, t) * smooth(3.6, 3, t), talk: 0.1 * smooth(2.8, 3.2, t) * smooth(4.2, 3.8, t), look: [0, -0.5] };
      case 'vorhang': { const hurt = smooth(0.1, 0.5, t) * smooth(3.6, 2.6, t); return { lids: Math.max(0.16 + 0.4 * hurt, blink(t, [0.9, 2.5, 4.2])), smile: -0.3 - 0.15 * smooth(3.6, 5, t), talk: 0.14 * smooth(1.4, 2, t) * smooth(3.4, 3, t), look: [0.1 * Math.sin(t), -0.35 * smooth(4, 3, t)] }; }
      default: return { lids: Math.max(0.36, blink(t, [1.3, 3.9])), smile: -0.3, look: [0, -0.3] };
    }
  }
  enter(cut: string) {
    this.cut = cut; const n = this.n, { st } = this, out = n === 'land'; this.front.root.visible = this.behind.root.visible = false; const lord = (this.lord = n === 'fenster' ? this.behind : this.front); lord.reset(); lord.root.visible = !out; this.land.visible = out; this.glare.visible = !out && n !== 'vorhang'; if (n === 'vorhang') this.land.visible = false; this.last = -1;
    if (n === 'schlitten') lord.at(0.5, 0, -0.2, PI); this.hatch.rotation.y = -PI / 2 + (n === 'zimmer' || n === 'ofen' ? AJAR : 0); if (n === 'ofen') lord.at(-1.5, 0, -1.0, -0.72); st.reach(0, 1.2, 0, 4.4);
  }
  update({ cut, t: now, dt, live }: Shot) {
    this.more = now === this.last ? this.more + dt : 0; this.last = now; const t = now + this.more, { st, lord } = this, n = cut.slice(ID.length), heat = 0.95 + 0.05 * Math.sin(live * 3.7) * Math.sin(live * 1.9); st.mood(n === 'land' ? LAND : ROOM); st.sun.intensity *= heat;
    if (n === 'land') this.hot.slice(0, 22).forEach(([x, y, z, q], i) => st.lights.set(i, x, y, z, q * 2.6, '#ff8a34', 0.42 + 0.14 * Math.sin(live * (6 + (i % 5)) + i * 2)));
    this.walk[cut]?.place(lord.root, t); this.carryAt(t); if (lord.root.visible) lord.tick(t, dt);
    this.door.rotation.y = n === 'zimmer' ? 1.85 * smooth(0.45, 1.5, t) : 0; if (n === 'ofen') this.hatch.rotation.y = -PI / 2 + AJAR * smooth(2.7, 1.6, t); if (n !== 'land') { this.hang(-1, () => 0.4 + 0.01 * Math.sin(live * 0.9), live, 0); this.hang(1, n === 'vorhang' ? (v) => this.wide(t, v) : () => 0.42 + 0.012 * Math.sin(live * 0.8 + 1), live, n === 'vorhang' ? smooth(1.2, 1.6, t) * smooth(4.9, 4.5, t) : 0); }
    st.lampA.color.set('#ffd48a'); st.lampA.distance = 10; st.lampA.position.set(WX, 1.7, Z0 + 0.7); st.lampA.intensity = n === 'land' ? 0 : (n === 'vorhang' ? 34 * (1 - 1.9 * Math.max(0, DRAWN(t) - 0.44)) : 26) * heat; if (n === 'vorhang') { st.lampB.color.set('#ff9a4a'); st.lampB.distance = 5; st.lampB.position.set(WX - 0.2, 1.1, Z0 + 0.3); } else { /* die Sonne auf den Dielen wirft Licht zurück an die Wände */ st.lampB.color.set('#ffc890'); st.lampB.distance = 9; st.lampB.position.set(0.2, 0.7, 0.2); } st.lampB.intensity = n === 'land' ? 0 : 17 * heat; if (n === 'vorhang') st.lampB.intensity = 15 * (1 - 1.6 * Math.max(0, DRAWN(t) - 0.44)) * (0.85 + 0.15 * Math.sin(live * 7.3) * Math.sin(live * 4.1));
  }
}
export const build: Make = (st) => LinnSet.build(st);
