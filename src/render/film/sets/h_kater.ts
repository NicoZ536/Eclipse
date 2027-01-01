/** Schauplatz `h_kater`: der Hof bei Nacht mit Corvins Theke, Ysoldes Tisch und der Decke am Feuer. Ohne Worte; Kuschel und Gizmo spielen die Hauptrollen. Feuer im Ursprung, Blick meist nach −z. */
import '../../environment/objects/catModels';
import * as THREE from 'three';
import { noise3 } from '../../core/noise';
import { bedTop } from '../../environment/objects/catModels';
import { THEMES } from '../../environment/theme';
import { Geo, SURF, type Paint } from '../../geo/Geo';
import { box, ico, lathe, tube, type V3 } from '../../geo/Part';
import type { Steps } from '../../figures/core/tables';
import type { ExtraCtx } from '../../figures/model';
import { act, breathe } from '../act';
import { filmCats, type FilmCat } from '../cast/cats';
import { Drape, Sheet } from '../cast/cloth';
import { asActor, blink, press, wake } from '../cast/kit';
import { COURT } from '../moods';
import { acting, type Hands, type Puppet, type Role } from '../puppet';
import type { FilmStage } from '../stage';
import { wake as wakeNets } from '../../core/rest';
import { kit, mix, named, PI, rng, SetBase, smooth, TAU, type Shot } from './common';
import type { Make } from './index';

/** volles Netz, an dem die Decke misst */ const bodyOf = (c: FilmCat) => (c.fig as unknown as { model: { geometry: THREE.BufferGeometry; solid?: THREE.BufferGeometry } }).model.solid ?? (c.fig as unknown as { model: { geometry: THREE.BufferGeometry } }).model.geometry;

const T = THEMES.hub, floor = (x: number, z: number) => { const d = Math.hypot(x, z); return (noise3(x * 0.3, 1, z * 0.3, 3) - 0.5) * 0.5 * smooth(8, 15, d) + (noise3(x * 1.3, 2, z * 1.3, 4) - 0.5) * 0.04; };
/** Corvins Theke: Mitte, Höhe der Platte, halbe Länge und Tiefe; Fußschale mit der Wurst; wo er steht */
const UP = new THREE.Vector3(0, 1, 0), STALL = { x: 5.4, z: -3.4, y: 0.94, w: 1.75, d: 0.38 }, DISH: V3 = [5.55, STALL.y, -3.4], CORVIN: V3 = [5.02, 0, -4.12];
/** Ysoldes Tisch, das Buch darauf, wo sie steht */
const DESK = { x: -5.4, z: -3.2, y: 0.8, w: 0.95, d: 0.5 }, BOOK: V3 = [-5.22, DESK.y, -3.12], YSOLDE: V3 = [-5.8, 0, -3.9];
/** Decke der Kater: Mitte; gut fünf Meter vom Feuer, und im Bild steht es nie hinter ihnen */
const BED: [number, number] = [4.2, 3.6], MAT = (x: number, z: number) => bedTop(x - BED[0], z - BED[1]);
/** Tuch: Breite, und wo Corvin es links und rechts der Mitte greift */ const WIDE = 1.7, GRIP = 0.44;

/** Corvin schnippt seine Münze, tastet mit der Linken nach der Wurst und sieht erst dann hin */
const TRADE = act({ hip: [0.03, -0.02, 0], hipR: [0, 0.05, -0.05], spine: [0, -0.06, 0.03], chest: [0, -0.12, 0.04], head: [0.04, -0.5, 0.06], R: [-0.4, -0.32, 0.58], dR: [0, 0, 1], L: [0.16, -0.62, 0.3], dL: [0.2, -0.3, 1], fR: [-0.06, 0, 0.04, 0, 0.1], fL: [0.05, 0, -0.03] }, [
  { t: 0 }, { t: 2, head: [0, -0.56, 0.08], chest: [0, -0.14, 0.05] }, { t: 4.6, head: [0.04, -0.48, 0.05], spine: [0, -0.06, 0.03], chest: [0, -0.12, 0.04] },
  { t: 5.4, spine: [0.16, 0.02, -0.04], chest: [0.14, -0.06, -0.05], head: [-0.08, -0.5, 0.1] }, { t: 6.5, head: [-0.08, -0.46, 0.12] }, { t: 6.95, head: [0.3, 0.42, -0.02], chest: [0.12, 0.06, -0.04] }, { t: 7.5, head: [0.28, 0.44, 0], spine: [0.12, 0.04, -0.03] }, { t: 8, head: [0.06, 0.95, -0.05], chest: [0.02, 0.16, -0.02], spine: [0.04, 0.08, 0] }, { t: 9, head: [0.04, 0.9, -0.14], chest: [-0.04, 0.14, 0] }]);
/** Corvin kniet hinter den beiden, zieht das Tuch hoch, streicht Kuschel über den Nacken und setzt sich zurück */
const KNEES = { fR: [-0.03, 0.07, -0.5, 1.3, -0.1], fL: [0.03, 0.07, -0.5, 1.3, 0.1] };
const TUCK = act({ hip: [0, -0.52, -0.04], hipR: [0.1, 0, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [-0.06, 0.05, 0.04], R: [-0.1, -0.5, 0.7], L: [0.1, -0.5, 0.7], dR: [0, 0, 1], dL: [0, 0, 1], ...KNEES }, [
  { t: 0 }, { t: 0.7, spine: [0.02, 0, 0], chest: [-0.08, 0, 0], head: [-0.1, 0.1, 0.16] }, { t: 1.5, spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [-0.12, 0, 0] }, { t: 3.4, hip: [0, -0.5, 0.14], hipR: [0.2, 0, 0], spine: [0.46, 0, 0], chest: [0.42, 0, 0], head: [-0.5, 0.06, 0.05] }, { t: 4.1, spine: [0.48, 0, 0], chest: [0.42, 0, 0] }, { t: 4.9, hip: [0, -0.5, 0.14], hipR: [0.2, 0, 0], spine: [0.5, -0.08, -0.04], chest: [0.48, 0.18, -0.05], head: [-0.44, -0.3, 0.12] }, { t: 7.2, hip: [0, -0.5, 0.14], hipR: [0.2, 0, 0], spine: [0.48, -0.08, -0.04], chest: [0.46, 0.16, -0.05], head: [-0.42, -0.32, 0.16] },
  { t: 8.5, hip: [0, -0.52, 0], hipR: [0.12, 0, 0], spine: [0.16, 0, 0], chest: [0.12, 0, 0], head: [-0.04, 0.02, 0.1] }, { t: 10, head: [-0.02, 0.1, 0.17] }]);
/** Ysolde schreibt, stößt an Gizmo, sieht links und rechts an ihm vorbei, seufzt, gibt auf und lächelt */
const WRITE = act({ hip: [0, -0.05, 0.02], hipR: [0.1, 0, 0], spine: [0.16, 0, 0], chest: [0.16, 0.05, 0], head: [0.3, 0, 0.04], R: [-0.1, -0.6, 0.62], dR: [-0.75, 0.55, -0.35], L: [0.1, -0.7, 0.5], dL: [0, 0, 1], fR: [-0.02, 0, -0.05], fL: [0.02, 0, 0.05] }, [
  { t: 0 }, { t: 1.6, head: [0.32, 0.1, 0.02], chest: [0.17, 0.1, 0] }, { t: 2.1, head: [0.06, 0.34, 0.02], chest: [0.08, 0.12, 0], spine: [0.12, 0, 0] }, { t: 2.6, head: [0.06, 0.36, 0.03] }, { t: 3.1, head: [0.2, 0.3, -0.3], chest: [0.18, 0.12, -0.14], spine: [0.16, 0, -0.08], hip: [0.07, -0.06, 0.02] }, { t: 3.5, head: [0.2, 0.3, -0.3] }, { t: 4.1, head: [0.18, 0.42, 0.34], chest: [0.18, 0.06, 0.14], spine: [0.16, 0, 0.08], hip: [-0.05, -0.06, 0.02] },
  { t: 4.6, head: [0.16, 0.42, 0.34] }, { t: 5.2, head: [-0.06, 0.34, 0.04], chest: [0.02, 0.08, 0], spine: [0.08, 0, 0], hip: [0, -0.04, 0] }, { t: 5.7, head: [0.14, 0.34, 0.02], chest: [0.12, 0.08, 0] }, { t: 6.6, head: [0.08, 0.34, 0.2], chest: [0.24, 0.02, 0.05], spine: [0.24, 0, 0.04], hip: [0.02, -0.07, 0.03] }, { t: 9, head: [0.1, 0.34, 0.24] }]);

export class CatNightSet extends SetBase {
  private kuschel!: FilmCat; private gizmo!: FilmCat; private corvin!: Puppet; private ysolde!: Puppet; private wurst!: THREE.Mesh; private flame!: THREE.Mesh; private stall = new THREE.Group(); private desk = new THREE.Group(); private bed = new THREE.Group(); private quilt!: Sheet; private drape: Drape | null = null; private a = new THREE.Vector3(); private b = new THREE.Vector3(); private e = new THREE.Vector3(); private c = new THREE.Vector3(); private cut = ''; /** läuft auch weiter, wenn der Film am Ende wartet */ private air = 0;
  static *build(st: FilmStage): Steps<CatNightSet> {
    const s = new CatNightSet(st), r = rng(23); s.group.add(s.stall, s.desk, s.bed);
    st.mesh(st.land(floor, -26, 26, -26, 14, 50, 44, { c: '#8b7f6c', lo: '#4a4048', top: '#8f8a58', topAmt: 0.3, vary: 0.12, surf: SURF.leaf }), s.group, false); yield;
    const k = kit(T, 11), g = k.g; for (let ring = 0; ring < 8; ring++) { const R = 1.6 + ring * 0.92, n = Math.round((TAU * R) / 1.02); for (let i = 0; i < n; i++) { if (ring > 5 && r.next() < 0.3 * (ring - 4)) continue; const a = (i / n) * TAU + ring * 0.7 + r.range(-0.04, 0.04), x = Math.sin(a) * R, z = Math.cos(a) * R; g.add(box(0.92, 0.09, 0.84, 0.03).rough(0.03, 2, i + ring * 40).rotY(a + r.range(-0.08, 0.08)).move(x, floor(x, z) - 0.078 + r.range(0, 0.008), z), k.stone({ c: ['#b39a80', '#a68f7a', '#bca58a'][i % 3]!, topAmt: 0, vary: 0.16 })); } }
    k.masonry(30, 1.02, 0.62, k.stone({ topAmt: 0.35 }), { z: -11, y: -0.05, bh: 0.34, bw: 0.72 }); for (let i = 0; i < 25; i++) g.add(box(1.2, 0.13, 0.78, 0.04).rough(0.02, 2, i).move(-14.4 + i * 1.2, 0.96, -11), k.stone({ topAmt: 0.5 })); st.mesh(g, s.group); yield;
    s.prop('campfire', 0, 0, 0, 0, -0.85, 1.7, T); yield; const f = kit(T, 3); for (let i = 0; i < 8; i++) { const a = i * 2.4, d = i ? 0.34 : 0; f.flame(Math.sin(a) * d, 0, Math.cos(a) * d, i ? 0.24 + (i % 3) * 0.07 : 0.5, i % 2 ? '#ff9a34' : '#ffc258'); } f.sparks(18, 0, 0.4, 0, { r: 0.4, h: 3.4, s: 0.02 }); s.flame = st.mesh(f.g, s.group, false); s.flame.position.y = 0.3; yield;
    for (const [kd, v, x, z, a, q] of [['tent', 0, 9.4, -7.4, -0.7, 1.15], ['tent', 1, -9.6, -6.6, 0.6, 1.1], ['tent', 2, -8.6, 2.6, 1.5, 1.1], ['banner', 0, -2.6, -9.6, 0.2, 1.2], ['banner', 1, 2.6, -9.6, -0.2, 1.2], ['lantern', 0, 2.9, -5.6, 0, 1], ['lantern', 0, -3.3, -5.4, 0, 1], ['log', 0, 8.8, 0.2, 0.5, 0.75], ['lantern', 0, 7.6, -0.6, 0, 1], ['tree_pine', 0, -13, -13, 0, 1.3], ['tree_pine', 1, 11, -14, 1, 1.35], ['tree_pine', 0, 3, -15, 2, 1.4], ['tree_pine', 1, -5, -15, 0, 1.4]] as const) { s.prop(kd, v, x, floor(x, z) - 0.04, z, a, q, T); yield; }
    yield* s.furnish(); yield* s.people(); return s;
  }
  /** Theke, Tisch, Decke und was darauf liegt */
  private *furnish(): Steps {
    const { st } = this, { x: X, y: Y, z: Z, w: W, d: D } = STALL, k = kit(T, 5), g = k.g, wood = k.wood({ c: '#a9825a', lo: '#5a4030' }), dark = k.wood({ c: '#7d5c40', lo: '#3d2b22' }), cloth = (c: string, lo: string): Paint => ({ c, lo, surf: SURF.cloth, vivid: true, vary: 0.06, smooth: true });
    for (let i = 0; i < 3; i++) g.add(box(W * 2, 0.07, 0.25, 0.015).move(X, Y - 0.07, Z + (i - 1) * 0.255), i % 2 ? dark : wood); for (const x of [-W + 0.12, 0, W - 0.12]) for (const z of [-0.28, 0.28]) g.add(box(0.1, Y - 0.07, 0.1, 0.02).move(X + x, 0, Z + z), dark); for (let i = 0; i < 7; i++) g.add(box(0.47, 0.74, 0.035, 0.01).move(X - W + 0.27 + i * 0.495, 0.14, Z + 0.32), i % 2 ? wood : dark);
    for (const x of [-W - 0.02, W + 0.02]) for (const [z, h] of [[-0.95, 2.62], [0.36, 2.28]] as const) g.add(box(0.1, h, 0.1, 0.02).move(X + x, 0, Z + z), dark); yield;
    for (let i = 0; i < 8; i++) { const w = (W * 2 + 0.4) / 8, x = X - W - 0.2 + (i + 0.5) * w, c = i % 2 ? cloth('#3f7f6a', '#1c3a36') : cloth('#dccb9e', '#8f7d5c'); g.add(box(w, 0.03, 1.62, 0.005, 5).map((a, b, q) => [a, b - 0.07 * Math.cos((q / 1.62) * PI), q]).rotX(0.23).move(x, 2.46, Z - 0.28), c); g.add(box(w * 0.96, 0.2, 0.02, 0.005).move(x, 2.06, Z + 0.5), c); }
    // Ware: Laibe, Käse, Krüge, Waage, Münzstapel; Schild und Körbe an der Rückwand
    const loaf = (x: number, z: number, a: number, q = 1) => { g.add(ico(1, 2).scale(0.17 * q, 0.085 * q, 0.1 * q).rotY(a).move(x, Y + 0.07 * q, z), { c: '#c08a4c', lo: '#7a4d28', surf: SURF.plain, smooth: true, vivid: true }); for (let i = 0; i < 3; i++) g.add(box(0.012, 0.012, 0.09 * q).move((i - 1) * 0.08 * q, 0.145 * q, 0).rotY(a).move(x, Y, z), { c: '#e2b878', surf: SURF.plain }); };
    loaf(4.02, -3.5, 0.3); loaf(4.3, -3.34, -0.5, 0.86); g.add(lathe([[0.15, 0], [0.16, 0.02], [0.16, 0.1], [0.14, 0.12], [0, 0.12]], 14).move(3.86, Y, -3.2), { c: '#d9b45c', lo: '#94702e', vivid: true, surf: SURF.plain, smooth: true });
    for (const [x, z, n] of [[4.72, -3.26, 6], [4.8, -3.32, 4], [4.7, -3.36, 3]] as const) for (let i = 0; i < n; i++) g.add(lathe([[0.034, 0], [0.036, 0.004], [0.036, 0.01], [0.034, 0.013], [0, 0.013]], 10).move(x + Math.sin(i * 3) * 0.004, Y + i * 0.0135, z), k.metal({ c: '#d9ab4f' }));
    g.add(lathe([[0.11, 0], [0.1, 0.015], [0.035, 0.03], [0.026, 0.09], [0.05, 0.12], [0.16, 0.135], [0.185, 0.165], [0.172, 0.168], [0.14, 0.15], [0, 0.146]], 18).move(DISH[0], DISH[1], DISH[2]), { ...k.metal({ c: '#b9b0a4' }), smooth: true });
    g.add(box(W * 2, 0.06, 0.3, 0.02).move(X, 1.34, Z - 1.3), wood); for (const x of [-1.6, 0, 1.6]) g.add(box(0.08, 1.34, 0.08).move(X + x, 0, Z - 1.3), dark); for (let i = 0; i < 9; i++) { const x = X - 1.55 + i * 0.39, c = ['#54647a', '#84694e', '#5f7a5a', '#8a5a4a'][i % 4]!; g.add(lathe([[0.07, 0], [0.12, 0.1], [0.12, 0.2], [0.06, 0.27], [0.075, 0.31], [0, 0.31]], 10).move(x, 1.4, Z - 1.3), { c, lo: '#2a2a34', surf: SURF.plain, smooth: true }); }
    this.prop('crate', 0, X + W + 0.45, 0, Z + 0.1, 0.2, 0.85, T, this.stall); this.prop('barrel', 0, X - W - 0.6, 0, Z - 0.2, 0, 0.9, T, this.stall); g.add(lathe([[0.02, 0], [0.09, 0.02], [0.1, 0.2], [0.05, 0.27], [0.015, 0.32]], 8).move(X + 0.95, 1.86, Z + 0.32), { ...k.glow('#ffc46a', 1), c: '#ffc46a' }); g.add(tube([[X + 0.95, 2.18, Z + 0.32], [X + 0.95, 2.3, Z + 0.33]], [0.008, 0.008], 4), k.metal()); for (const y of [1.84, 2.12]) g.add(lathe([[0.105, 0], [0.12, 0.02], [0.03, 0.06], [0, 0.06]], 8).move(X + 0.95, y, Z + 0.32), k.metal({ c: '#6d5c4c' })); st.mesh(g, this.stall); yield;
    // Tisch mit Buch, Tintenfass, Kerze und Bücherstapeln
    const q = kit(T, 6), h = q.g, t = DESK; for (let i = 0; i < 4; i++) h.add(box(t.w * 2, 0.06, 0.25, 0.012).move(t.x, t.y - 0.06, t.z + (i - 1.5) * 0.252), i % 2 ? dark : wood); for (const x of [-1, 1]) for (const z of [-1, 1]) h.add(box(0.1, t.y - 0.06, 0.1, 0.02).move(t.x + x * (t.w - 0.12), 0, t.z + z * (t.d - 0.1)), dark); h.add(box(t.w * 2 - 0.2, 0.12, 0.03).move(t.x, t.y - 0.18, t.z + t.d - 0.07), dark);
    h.add(box(1.02, 0.022, 0.68, 0.008).rotY(-0.06).move(BOOK[0], BOOK[1], BOOK[2]), cloth('#7a2f3a', '#3d1824')); for (const sx of [-1, 1]) for (let j = 0; j < 3; j++) h.add(box(0.47, 0.016, 0.62, 0.004, 6).map((a, b, c) => [a + sx * 0.243, b + 0.022 + j * 0.016 + 0.018 * Math.cos(((a * sx) / 0.47) * 2.6), c]).rotY(-0.06).move(BOOK[0], BOOK[1], BOOK[2]), { c: j % 2 ? '#d9cba2' : '#f0e6c8', lo: '#b0a484', vary: 0.03, surf: SURF.plain, smooth: true });
    for (const sx of [-1, 1]) for (let j = 0; j < 9; j++) if (sx > 0 || j < 8) h.add(box(0.34 - (j % 3) * 0.05, 0.002, 0.011, 0).move(sx * 0.25 - (j % 3) * 0.022, 0.0885, -0.24 + j * 0.056).rotY(-0.06).move(BOOK[0], BOOK[1], BOOK[2]), { c: '#5a4a5c', surf: SURF.plain, noAo: true });
    for (const [x, z, n] of [[-6.18, -3.42, 4], [-4.62, -3.52, 3]] as const) for (let i = 0; i < n; i++) { h.add(box(0.3, 0.07, 0.22, 0.012).rotY(i * 0.7 + x).move(x, t.y + i * 0.072, z), cloth(['#3f5a7a', '#7a4a3a', '#4f6a4a', '#8a6a3a'][(i + n) % 4]!, '#2a2430')); h.add(box(0.285, 0.05, 0.205, 0).rotY(i * 0.7 + x).move(x + 0.012, t.y + 0.01 + i * 0.072, z + 0.008), { c: '#e8dcb8', surf: SURF.plain }); }
    h.add(lathe([[0.05, 0], [0.056, 0.03], [0.05, 0.06], [0.026, 0.066], [0.03, 0.085], [0.02, 0.085], [0.02, 0.05], [0, 0.05]], 12).move(-5.98, t.y, -2.98), { c: '#2f3a5a', lo: '#151a2c', gloss: 0.6, surf: SURF.plain, smooth: true }); q.candle(-6.2, t.y + 0.29, -3.42, 0.17); h.add(lathe([[0.1, 0], [0.11, 0.02], [0.05, 0.028], [0, 0.028]], 10).move(-6.2, t.y + 0.276, -3.42), q.metal({ c: '#b08a4a' })); st.mesh(h, this.desk); yield;
    // Decke der Kater, das Tuch und die kleine Wurst
    this.prop('cat_bed', 0, BED[0], 0.02, BED[1], 0, 1, T, this.bed); const plaid = [cloth('#3f7f78', '#1f3f46'), cloth('#d9c9a2', '#8f7d5c'), cloth('#8c3a3e', '#43192a')]; this.quilt = new Sheet(st, this.bed, 40, 34, WIDE, 0.95, (v) => (v > 0.94 ? plaid[1]! : v > 0.88 ? plaid[2]! : v > 0.84 ? plaid[1]! : Math.floor(v * 17) % 5 === 1 ? plaid[1]! : plaid[0]!));
    const w = new Geo(2), path: V3[] = [[-0.085, 0.012, 0], [-0.05, 0, 0.012], [0, -0.005, 0.017], [0.05, 0, 0.012], [0.085, 0.012, 0]]; w.add(tube(path, [0.016, 0.027, 0.029, 0.027, 0.016], 9), { c: '#a5522f', lo: '#6a2c1c', surf: SURF.plain, smooth: true, vivid: true, gloss: 0.4 }); for (const x of [-1, 1]) w.add(tube([[x * 0.083, 0.012, 0], [x * 0.104, 0.022, -0.004]], [0.009, 0.005], 5), { c: '#d8b48a', surf: SURF.plain }); this.wurst = st.mesh(w, this.group); yield;
  }
  private *people(): Steps {
    const { st } = this, cats = yield* filmCats(st, this.group); this.kuschel = cats.kuschel; this.gizmo = cats.gizmo; this.cast.push(this.kuschel, this.gizmo);
    const local = (p: Puppet, v: THREE.Vector3) => p.root.worldToLocal(v), coin = (c: ExtraCtx, k: number) => { const i = c.rig.id('x_coin'); /* er fängt sie auf und behält sie in der Hand */ if (k <= 0) c.S.s[i] = 1e-4; else if (k < 1) { this.e.copy(c.S.p[i]!); c.S.follow(i); c.S.p[i]!.lerp(this.e, k); } };
    const trade = acting(TRADE, (P) => breathe(P, this.air, 1.1, 0.26)), kneel = acting(TUCK, (P, t) => breathe(P, this.air, 1.1 + 1.2 * smooth(0.2, 0.7, t) * smooth(2, 1.5, t), 0.24));
    const seller: Role = { soft: 0.6, play: (P, t, dt, me) => (this.cut === 'h_kater_5' ? kneel : trade)!(P, t, dt, me), hands: (t, o: Hands) => { if (this.cut === 'h_kater_5') return this.tuck(t, o); const k = smooth(4.7, 5.5, t) * smooth(8.6, 7.7, t); if (k <= 0) return; const pat = 0.05 * (smooth(5.75, 5.95, t) * smooth(6.15, 5.95, t) + smooth(6.2, 6.38, t) * smooth(6.56, 6.38, t)); this.a.set(DISH[0] - 0.05 + 0.07 * smooth(6.1, 6.3, t), DISH[1] + 0.245 - pat, DISH[2] - 0.12); o.L = local(this.corvin, this.a); o.kL = k; },
      after: (c, t) => { const five = this.cut === 'h_kater_5'; coin(c, five ? 0 : mix(1, 0.001, smooth(5.9, 6.3, t))); if (five) { const q = smooth(4.3, 5, t) * smooth(8, 7.4, t); press(c, 'R', [0.05, -0.45, 1], Math.max(0.75, q)); press(c, 'L', [-0.05, -0.45, 1], 0.75); } else press(c, 'L', [0.35, -0.25, 1], smooth(4.8, 5.5, t) * smooth(8.4, 7.8, t)); },
      mien: (t) => (this.cut === 'h_kater_5' ? { lids: Math.max(blink(t, [2.6, 5.6, 8.9]), 0.42 * smooth(0.5, 1, t) * smooth(1.9, 1.4, t), 0.22), talk: 0.22 * smooth(0.7, 1, t) * smooth(1.7, 1.2, t), smile: 0.05 + 0.6 * smooth(3.8, 5.4, t), look: [0, -0.6] as [number, number], brows: 0.5 * smooth(0.2, 0.7, t) * smooth(2, 1.4, t), tilt: 0.6 } : { lids: blink(t, [1.4, 3.9, 6.75, 8.2], 0.12), smile: 0.4 - 0.5 * smooth(6.8, 7.1, t) + 0.55 * smooth(7.9, 8.5, t), smirk: smooth(7.9, 8.4, t), look: [t < 6.7 ? -0.5 : 0.5, t > 6.8 && t < 7.8 ? -0.6 : 0] as [number, number], brows: 0.2 + 0.9 * smooth(6.8, 7.05, t) * smooth(8.6, 7.9, t), talk: 0.14 * smooth(6.9, 7.1, t) * smooth(7.9, 7.6, t) }) };
    this.corvin = this.puppet(asActor(yield* named('npc_corvin', 1)), seller); yield;
    const hide = (c: ExtraCtx) => { c.S.s[c.rig.id('wpnL')] = 1e-4; };
    this.ysolde = this.puppet(asActor(yield* named('npc_ysolde', 1)), { soft: 0.6, play: acting(WRITE, (P) => breathe(P, this.air, 1, 0.27)), hands: (t, o) => { o.R = local(this.ysolde, this.nib(t, this.a)); // die Linke liegt neben dem Buch auf dem Tisch
        this.b.set(-5.56, DESK.y + 0.075, -3.6); o.L = local(this.ysolde, this.b); },
      after: (c) => { hide(c); press(c, 'L', [0.1, 0, 1]); }, mien: (t) => ({ lids: Math.max(blink(t, [0.9, 2.35, 3.8, 6.9]), 0.85 * smooth(5.05, 5.25, t) * smooth(5.8, 5.5, t), 0.08), smile: 0.05 + 0.75 * smooth(5.9, 6.7, t), brows: 0.9 * smooth(1.8, 2.05, t) * smooth(5, 4.7, t), look: [0.45 * smooth(1.7, 2, t), -0.35 + 0.35 * smooth(1.7, 2, t)] as [number, number], tilt: 0.4, talk: 0.2 * smooth(5.2, 5.4, t) * smooth(5.9, 5.6, t) }) }); yield;
  }
  /** Federspitze: schreibt Zeile um Zeile nach rechts und hält vor Gizmos Fell an */
  private nib(t: number, o: THREE.Vector3) { const w = Math.min(t, 1.7), k = w / 1.7, up = smooth(1.75, 2.2, t); o.set(BOOK[0] - 0.46 + 0.2 * k + 0.005 * Math.sin(w * 31), BOOK[1] + 0.15 + 0.006 * Math.sin(w * 23), BOOK[2] - 0.17); this.e.set(-5.93, DESK.y + 0.085, -3.4); o.lerp(this.e, up); o.y += 0.06 * Math.sin(up * PI); return o; }
  /** Wie weit das Tuch hochgezogen ist (z der Oberkante) */ private edge(t: number) { return BED[1] + mix(-0.22, 0.2, smooth(1.7, 3.6, t)); }
  /** Corvins Hände an der Kante des Tuchs, danach streicht die rechte Kuschel zweimal über den Nacken, die linke liegt auf dem Knie */
  private tuck(t: number, o: Hands) {
    const { a, b } = this, off = smooth(3.9, 4.6, t); for (const [v, g] of [[a, -1], [b, 1]] as const) { this.quiltAt(0.5 + (g * GRIP) / WIDE, 1, t, v); v.y += 0.02 + 0.05 * Math.sin(off * PI); v.z -= 0.075; }
    // Streichen: vom Hinterkopf den Rücken hinunter, im Bogen zurück
    const s = (t - 5) / 1.35, n = Math.min(1, Math.max(0, Math.floor(s))), u = Math.min(1, Math.max(0, s - n)), down = smooth(0, 0.68, u), back = n < 1 ? smooth(0.72, 1, u) : 0, q = down * (1 - back); this.c.set(BED[0] - 0.3 + 0.01, 0.4 + 0.07 * Math.sin(back * PI) - 0.02 * q, BED[1] + 0.13 - 0.26 * q); const go = smooth(4.1, 4.95, t); a.lerp(this.c, go); a.y += 0.1 * Math.sin(go * PI);
    const end = smooth(7.6, 8.6, t), R = this.corvin.root.worldToLocal(a), L = this.corvin.root.worldToLocal(b); R.lerp(this.c.set(-0.22, 0.54, 0.44), end); L.lerp(this.c.set(0.24, 0.54, mix(0.6, 0.44, end)), off); /* zuletzt ruhen beide auf den Knien, vor dem Wams statt darin */ o.R = R; o.L = L;
  }
  enter(cut: string) {
    this.cut = cut; const { st, kuschel, gizmo, corvin, ysolde } = this, on = (p: Puppet, yes: boolean) => { p.root.visible = yes; }, eye: V3 = [5.4, 1.35, 0.6];
    on(kuschel, cut !== 'h_kater_3'); on(gizmo, cut !== 'h_kater_1' && cut !== 'h_kater_2'); on(corvin, cut !== 'h_kater_3' && cut !== 'h_kater_4'); on(ysolde, cut === 'h_kater_3'); this.quilt.mesh.visible = cut === 'h_kater_5'; this.wurst.visible = cut !== 'h_kater_3' && cut !== 'h_kater_5'; for (const p of [corvin, ysolde]) { p.reset(); wake(p.fig); } corvin.at(...CORVIN, 0); ysolde.at(...YSOLDE, 0.12); this.wurst.rotation.set(0, 0.3, 0); this.wurst.position.set(DISH[0], DISH[1] + 0.182, DISH[2]);
    if (cut === 'h_kater_1') { kuschel.perform({ from: [3.1, 1.2, 2.6], keys: [{ t: 0, pose: 'stand', glad: 1, see: [DISH[0], 1.2, DISH[2]] }, { t: 2.6, pose: 'sit' }], legs: [{ t: 0, way: [[4.6, -0.9], [5.9, -2.1]], rot: 3.25 }], floor }); st.reach(4.6, 0.6, -1.8, 4); }
    if (cut === 'h_kater_2') { kuschel.perform({ from: [DISH[0] + 1.5, DISH[2], -PI / 2], keys: [{ t: 0, pose: 'stand', glad: 1, see: DISH }, { t: 1.75, act: 'sniff', see: null }, { t: 2.75, act: '' }, { t: 3.5, see: eye }, { t: 5.2, see: null }], legs: [{ t: 0, way: [[DISH[0] + 0.535, DISH[2]]], rot: -PI / 2 }, { t: 3.1, way: [], rot: -0.1 }, { t: 5.2, way: [[DISH[0] + 1.62, DISH[2] - 0.02]], rot: PI / 2 }], floor: () => STALL.y }); st.reach(5.5, 1.2, -3.5, 2.4); }
    if (cut === 'h_kater_3') { gizmo.perform({ from: [BOOK[0] + 0.21, BOOK[2] + 0.05, -0.62], keys: [{ t: 0, pose: 'sit', see: [-4.6, 0.9, -1] }, { t: 1.95, see: [YSOLDE[0] + 0.1, 1.4, YSOLDE[2] + 0.4] }, { t: 2.7, act: 'blink' }, { t: 4.1, act: 'meow', cry: 0.65 }, { t: 4.85, act: '', pose: 'loaf', see: [-5.2, 1.4, -0.8] }, { t: 6.4, act: 'blink' }], floor: () => BOOK[1] + 0.09 }); st.reach(-5.3, 1.1, -3.3, 2.2); }
    if (cut === 'h_kater_4') { gizmo.perform({ from: [BED[0] + 0.34, BED[1] + 0.02, -0.5], keys: [{ t: 0, pose: 'sit', see: [BED[0] - 1, 0.5, BED[1] + 0.2] }, { t: 2.2, see: [BED[0] - 0.12, 0.1, BED[1] + 0.3] }, { t: 3, act: 'sniff' }], floor: MAT }); kuschel.perform({ from: [BED[0] - 1.75, BED[1] + 0.35, 1.5], keys: [{ t: 0, pose: 'stand', glad: 1, see: [BED[0] + 0.34, 0.6, BED[1]] }, { t: 1.9, act: 'sniff', see: null }, { t: 2.8, act: '' }, { t: 2.75, pose: 'sit', see: [BED[0] + 0.34, 0.6, BED[1]] }], legs: [{ t: 0, way: [[BED[0] - 0.52, BED[1] + 0.16]], rot: 1.35 }], floor: MAT }); st.reach(BED[0], 0.4, BED[1], 2.4); }
    if (cut === 'h_kater_5') {
      kuschel.perform({ from: [BED[0] - 0.3, BED[1], 0.1], keys: [{ t: 0, pose: 'loaf', doze: 1 }, { t: 5, pet: 1 }, { t: 7.4, pet: 0 }], floor: MAT }); gizmo.perform({ from: [BED[0] + 0.3, BED[1] - 0.02, -0.12], keys: [{ t: 0, pose: 'loaf', doze: 1 }], floor: MAT }); corvin.at(BED[0], 0, BED[1] - 0.64, 0); st.reach(BED[0], 0.5, BED[1] - 0.2, 2.2);
      for (const c of [kuschel, gizmo]) c.tick(0, 1 / 60); if (!this.drape) { this.drape = new Drape(BED[0] - 1, BED[1] - 1, 0.025, 81, 61); for (const c of [kuschel, gizmo]) this.drape.add(c.fig as never, /head|jaw|neck2|ear|eye|lid|low|tongue|whisk/); this.drape.settle(1.05); }
    }
  }
  /** Punkt des Tuchs: Was noch nicht hochgezogen ist, liegt in Falten; wo Corvin zieht, hebt sich die Kante */
  private quiltAt(u: number, v: number, t: number, o: THREE.Vector3) {
    const z1 = this.edge(t), z0 = BED[1] - 0.44, slack = Math.max(0, 1 - (z1 - z0) / 0.61), up = 0.1 * smooth(0.9, 1.6, t) * smooth(4.05, 3.5, t), x = BED[0] + (u - 0.5) * WIDE * (1 + 0.012 * Math.sin(v * 9)), z = mix(z0, z1 + 0.012 * Math.sin(u * 11), v), grip = Math.exp(-(((x - BED[0] + GRIP) / 0.16) ** 2)) + Math.exp(-(((x - BED[0] - GRIP) / 0.16) ** 2)), h = Math.max(this.drape!.at(x, z), MAT(x, z), 0.012), pet = 0; void pet;
    return o.set(x, h + 0.018 + 0.008 * Math.sin(u * 23 + v * 5) * Math.sin(v * 7) + slack * 0.2 * (0.5 + 0.5 * Math.sin(v * 34 + 0.8 * Math.sin(u * 7))) * smooth(0.02, 0.2, v) * smooth(1, 0.9, v) + up * smooth(0.7, 1, v) * (0.35 + 0.65 * Math.min(1, grip)), z);
  }
  update({ cut, t, dt, live }: Shot) {
    if (cut === 'h_kater_4' && !this.drape) wakeNets([bodyOf(this.kuschel), bodyOf(this.gizmo)]); // gleich wird die Decke über sie gelegt: Ruhten ihre Netze noch gepackt, stünde der Schnitt rund 80 ms
    const { st, kuschel } = this, puls = 0.92 + 0.08 * Math.sin(live * 7.3) * Math.sin(live * 3.1); st.mood(COURT); this.air = live; this.flame.scale.set(1.05, 1.05 * (0.97 + 0.03 * puls), 1.05); for (const p of this.cast) if (p.root.visible) p.tick(t, dt);
    st.lampA.color.set('#ffae58'); st.lampB.color.set('#ffc46a'); st.lights.set(12, 0, 1.3, 0, 2, '#ff9a3c', 0.28 * puls); const fire = () => { st.lampA.position.set(0, 1.4, 0); st.lampA.distance = 13; st.lampA.intensity = 30 * puls; };
    if (cut === 'h_kater_1' || cut === 'h_kater_2') { fire(); st.lampB.position.set(STALL.x + 0.95, 2, STALL.z + 0.6); st.lampB.distance = 7; st.lampB.intensity = 9; st.lights.set(1, STALL.x + 0.95, 2.02, STALL.z + 0.36, 0.55, '#ffc860', 0.7); if (cut === 'h_kater_2') { st.lampA.position.set(4.2, 1.9, -1); st.lampA.distance = 6; st.lampA.intensity = 6; } }
    if (cut === 'h_kater_3') { st.lampA.position.set(-4.2, 1.9, -1.4); st.lampA.distance = 6; st.lampA.intensity = 7 * puls; st.lampB.position.set(-6.1, 1.5, -3.2); st.lampB.distance = 4; st.lampB.intensity = 3 * puls; st.lights.set(1, -6.2, 1.36, -3.42, 0.35, '#ffc860', 0.8 * puls); }
    if (cut === 'h_kater_4' || cut === 'h_kater_5') { fire(); st.lampB.position.set(BED[0] - 0.5, 1.3, BED[1] + 2.1); st.lampB.distance = 6; st.lampB.intensity = 6.5; }
    // Die Wurst: auf der Schale, im Maul, auf der Decke
    if (cut === 'h_kater_2') { const k = smooth(2.45, 2.7, t); if (k > 0) { this.a.set(DISH[0], DISH[1] + 0.182, DISH[2]); this.mouth(-0.75 * smooth(3.95, 3.3, t)); this.wurst.position.lerp(this.a, 1 - k); } }
    if (cut === 'h_kater_4') { this.mouth(0.75); if (t > 2.5) { const k = smooth(2.5, 2.68, t); if (!this.dropped) this.dropped = this.wurst.position.clone(); this.a.set(this.dropped.x, MAT(this.dropped.x, this.dropped.z) + 0.028, this.dropped.z); this.wurst.position.copy(this.dropped).lerp(this.a, k); this.wurst.quaternion.slerp(this.turn.setFromAxisAngle(UP, PI - 0.16), k); } else this.dropped = null; }
    if (cut === 'h_kater_5') this.quilt.shape((u, v, o) => { this.quiltAt(u, v, t, o); });
  }
  /** Er trägt sie schräg im Maul, damit man sie auch von der Seite der Länge nach sieht */
  private mouth(yaw: number) { this.kuschel.carry(this.wurst); this.wurst.quaternion.multiply(this.turn.setFromAxisAngle(UP, yaw)); }
  private turn = new THREE.Quaternion(); private dropped: THREE.Vector3 | null = null;
}
const Y1 = new THREE.Vector3(0, 1, 0);
export const build: Make = (st) => CatNightSet.build(st);
