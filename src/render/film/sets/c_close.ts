/**
 * Schauplatz `c_close`: der Kopf des großen Nagels über den Wolken, kurz vor Sonnenaufgang. Vorn (−z) hört das Eisen auf, dort hängt das Ende der Kette.
 * Der Nagel bleibt stecken und die Kette hängt weiter daran: Arnulf und Frauke legen nur ihre Hämmer weg, und Frauke macht das letzte Glied wieder los.
 * Weit daneben liegen der Fall durch die Wolken (x = 400) und das leere Feld, auf dem das Glied landet (x = −400).
 */
import * as THREE from 'three';
import type { FilmCast } from '../../../contracts/film';
import { ease, line } from '../../../film/curve';
import { noise3 } from '../../core/noise';
import { THEMES } from '../../environment/theme';
import { Geo, SURF } from '../../geo/Geo';
import { blade, box, ico, lathe, tube } from '../../geo/Part';
import { C, type Pose } from '../../figures/anim/pose';
import type { V3 } from '../../figures/core/rig';
import type { Steps } from '../../figures/core/tables';
import type { FigureModel } from '../../figures/model';
import { CHAIN_MODELS } from '../../figures/models/chain';
import { blinkAt, type Mien } from '../../figures/parts/fineface';
import { act, breathe, sample, shift, tremble, type Act } from '../act';
import { EASY, Fingers, GRIP, mixHold, OPEN, type Hold } from '../cast/fingers';
import { boneAt, filmOnly, reindex } from '../cast/trim';
import { blendGrab, Touch, way, type Grab, type Plan } from '../cast/touch';
import { DAWN, FIELD, MORNING } from '../moods';
import type { Puppet, Role } from '../puppet';
import type { FilmStage, Mood } from '../stage';
import { layChain, linkGeo } from '../sun';
import { kit, own, PI, rng, SetBase, smooth, TAU, type FilmSet, type Shot } from './common';

const T = THEMES.skychain;
/** Vorderkante des Nagelkopfs */ const EDGE = -4.25;
/** Fall durch die Wolken, leeres Feld */ const FALL = 400, LAND = -400; /** Unter null verschluckt der Tiefennebel der Welt alles, darum liegt der Fall hoch */ const HIGH = 300;
/** Größe eines Kettenglieds; so hoch liegt seine Mitte über seinem unteren Rand */ const LINK = 0.42, HALF = LINK * 0.71;

// ---------------------------------------------------------------- Licht
/** letzte Stunde der Nacht: blau, Sterne, ganz unten ein erster warmer Streifen */
const NIGHT: Mood = { ...FIELD, sky: { ...FIELD.sky, zen: '#111738', mid: '#3a4478', hor: '#a98198', line: '#0c0d22', sun: '#ffc27a', r: 0, halo: 0.12, dark: 0, clouds: 0.35, lit: '#a99cc8', stars: 0.9, rays: 0 }, disc: [0.03, -0.12, -1], key: [-0.55, 0.62, 0.62], keyC: '#aebcf4', keyI: 2.1, amb: '#7f8cc8', ambG: '#5d5470', ambI: 0.95, fog: '#6d6b98', near: 26, far: 190, wind: 0.9, exposure: 1.03, lo: '#0f1130', hi: '#f0eaff', sat: 1.02, drift: null };
/** kurz vor der Sonne, dann ihr erstes Licht flach von vorn */
const GREY: Mood = { ...DAWN, sky: { ...DAWN.sky, zen: '#4a5a92', mid: '#a894b8', hor: '#f3b48c', sun: '#ffc27a', r: 0.062, halo: 0.55, stars: 0.25, clouds: 0.42, lit: '#f6c8b0', rays: 0.15 }, disc: [0.03, -0.075, -1], key: [0.1, 0.4, -1], keyC: '#d3cdf0', keyI: 1.7, amb: '#aab0dc', ambG: '#8a7c90', ambI: 1.1, fog: '#c39fae', near: 34, far: 230, wind: 0.8, drift: null };
const SUN: Mood = { ...MORNING, sky: { ...MORNING.sky, zen: '#7fa3cc', mid: '#f1c79a', hor: '#ffd894', r: 0.062, clouds: 0.38, rays: 0.7 }, disc: [0.03, 0.06, -1], key: [0.1, 0.34, -1], keyI: 3.1, fog: '#f2cfa0', near: 40, far: 260, wind: 0.8, drift: { vel: [0.4, 0.05, 0.3], size: 0.011, color: '#ffe9ac', box: 9, sway: 0.3, light: 1, k: 0.5, long: 1, n: 0.25 } };
/** in der Nähe streift das Licht die Gesichter von der Seite, damit sie Form behalten */
const GREY_NEAR: Mood = { ...GREY, key: [-0.3, 0.42, -1], keyI: 1.7, ambI: 0.8 }, SUN_NEAR: Mood = { ...SUN, key: [-0.3, 0.38, -1], keyI: 2.2, ambI: 0.72 };
/** Blick nach unten in die blaue Tiefe */
const DEEP: Mood = { ...GREY, sky: { ...GREY.sky, zen: '#8f98cf', mid: '#8f98cf', hor: '#8d92c6', clouds: 0, stars: 0, r: 0, halo: 0 }, key: [0.5, 0.8, 0.4], keyC: '#ffe2c4', keyI: 2.4, amb: '#b9bfe8', ambG: '#8088b8', fog: '#8d92c6', near: 40, far: 430 };
const MEADOW: Mood = { ...GREY, disc: [0.5, 0.02, -1], sky: { ...GREY.sky, halo: 0.35 }, near: 24, far: 120, keyI: 1.9, key: [-0.4, 0.62, 0.5] };

// ---------------------------------------------------------------- Darsteller
/** Arnulf ohne den Hammer, der im Spiel fest neben seinem Fuß steht: Der Film führt einen eigenen */
function* arnulf(): Steps<FigureModel> {
  const m = yield* own(() => CHAIN_MODELS.npc_arnulf!(null as never, 1), 'npc_arnulf'), p = m.geometry.getAttribute('position'), of = boneAt(m), tool = (i: number) => p.getX(i) < -0.3 && of(i) === 'footR';
  reindex(m.geometry, (a, b, c) => tool(a) && tool(b) && tool(c)); return m;
}

/** Arnulf: stützt sich auf den Stiel, lehnt ihn an den Amboss und sieht seine leere Hand an */
const REST_ARNULF = act({ hip: [0, 0, 0], hipR: [0, 0, 0], spine: [0.06, 0, 0], chest: [0.05, 0, 0], head: [0.1, 0, 0], R: [-0.2, -0.86, 0.14], L: [0.2, -0.88, 0.12], dR: [0, 0, 1], dL: [0, 0, 1] }, [{ t: 0 }]);
const LAY_DOWN = act({ hip: [-0.03, -0.05, 0.03], hipR: [0.05, -0.1, 0], spine: [0.16, -0.04, -0.03], chest: [0.12, -0.08, -0.03], head: [0.14, -0.12, 0.02], R: [-0.2, -0.5, 0.6], L: [0.24, -0.86, 0.1], dR: [0, 0, 1], dL: [0, -0.2, 1] }, [
  { t: 0, hip: [-0.02, -0.02, 0.02], spine: [0.1, -0.02, 0], chest: [0.06, -0.06, 0] },
  { t: 0.5, hip: [-0.03, -0.07, 0.05], spine: [0.2, -0.04, -0.03], chest: [0.16, -0.08, -0.03], head: [0.15, -0.14, 0.02] },
  { t: 1.25, hip: [-0.02, -0.05, 0.03], spine: [0.16, -0.04, -0.02], chest: [0.12, -0.08, -0.02], head: [0.14, -0.12, 0.03], L: [0.24, -0.87, 0.06] },
  { t: 1.5, hip: [0.0, -0.05, 0.05], hipR: [0.04, -0.04, 0.02], spine: [0.12, 0.04, 0.03], chest: [0.1, 0, 0.03], head: [0.13, -0.24, 0.02] },
  { t: 2.45, hip: [-0.17, -0.1, 0.1], hipR: [0.05, -0.3, -0.03], spine: [0.16, -0.14, -0.07], chest: [0.14, -0.18, -0.07], head: [0.11, -0.26, -0.04], L: [0.3, -0.82, 0.2], fL: [0, 0, 0, 0, 0] },
  { t: 2.95, hip: [-0.15, -0.08, 0.08], hipR: [0.03, -0.26, -0.02], spine: [0.1, -0.12, -0.05], chest: [0.06, -0.14, -0.05], head: [0.12, -0.24, -0.02] },
  { t: 4.0, hip: [0, -0.02, 0], hipR: [0, -0.06, 0], spine: [0.06, -0.02, 0], chest: [0.06, 0, 0], head: [0.19, -0.1, 0.04], L: [0.22, -0.87, 0.1] },
  { t: 5.0, spine: [0.03, 0, 0], chest: [0, 0.02, 0], head: [0.16, -0.08, 0.07] },
  { t: 5.9, spine: [0.02, 0.04, 0], chest: [-0.03, 0.08, 0], head: [0.02, 0.34, 0.03] },
]);
/** Frauke im Hintergrund: legt ihren kleineren Hammer quer auf den Amboss am Rand */
const PUT_BACK = act({ hip: [0, 0, 0], spine: [0.04, 0, 0], chest: [0.04, 0, 0], head: [0.16, 0, 0], R: [-0.18, -0.72, 0.42], L: [0.22, -0.84, 0.16], dR: [0.9, 0, 0.3], dL: [0, 0, 1] }, [
  { t: 0 }, { t: 1.2, head: [0.2, 0.05, 0] }, { t: 2.2, hip: [0, -0.04, 0.03], spine: [0.18, 0, 0], chest: [0.12, 0.08, 0], head: [0.24, 0, 0] },
  { t: 3.0, hip: [0, -0.02, 0.02], spine: [0.1, 0, 0], chest: [0.06, 0.04, 0] }, { t: 3.8, hip: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], head: [0.05, -0.2, 0.02] }, { t: 6, head: [0, -0.34, 0.03] },
]);
/** Frauke am Haken: anpacken, mit dem Rücken heben, ansehen, hinausstrecken, loslassen */
const UNHOOK = act({ hip: [0, -0.02, 0.02], hipR: [0.04, 0, 0], spine: [0.12, 0, 0], chest: [0.12, 0, 0], head: [0.06, 0, 0], R: [-0.1, -0.4, 0.7], L: [0.1, -0.4, 0.7], dR: [0, 1, 0.1], dL: [0, 1, 0.1], fR: [-0.02, 0, -0.16, 0.12, 0], fL: [0.02, 0, 0.1, 0, 0] }, [
  { t: 0, head: [-0.04, 0.02, 0] }, { t: 0.55, head: [0.1, 0, 0], hip: [0, -0.03, 0.03] }, { t: 1.0, hip: [0, -0.1, 0.03], spine: [0.2, 0, 0], chest: [0.16, 0, 0], head: [0.02, 0, 0] },
  { t: 1.45, hip: [0, -0.01, 0.0], hipR: [-0.02, 0, 0], spine: [-0.08, 0, 0], chest: [-0.08, 0, 0], head: [0.02, 0, 0] }, { t: 1.8, hip: [0, -0.14, -0.06], hipR: [0.03, 0, 0.03], spine: [-0.06, 0, 0.02], chest: [0.04, 0, 0.03], head: [0.2, 0.02, 0.03] }, { t: 2.2, hip: [0, -0.07, -0.09], spine: [-0.17, 0, 0], chest: [-0.1, 0, 0], head: [0.36, 0.02, 0.02] },
  { t: 3.0, hip: [0.02, -0.06, -0.08], spine: [-0.15, 0, 0.02], chest: [-0.08, 0, 0], head: [0.38, -0.04, 0.05] }, { t: 3.4, hip: [0, -0.09, -0.08], spine: [-0.13, 0, 0], head: [0.16, 0, 0] },
  { t: 4.0, hip: [-0.02, -0.08, -0.02], spine: [0.03, 0, 0], chest: [0.04, 0, 0], head: [0.24, 0, 0] }, { t: 4.4, hip: [-0.02, -0.08, -0.02], spine: [0.04, 0, 0], chest: [0.04, 0, 0], head: [0.28, 0, 0] },
  { t: 4.75, hip: [0, -0.04, -0.05], spine: [0.0, 0, 0], chest: [0.02, 0, 0], head: [0.42, 0, 0], R: [-0.24, -0.36, 0.8], L: [0.24, -0.36, 0.8] }, { t: 5.6, spine: [0.03, 0, 0], chest: [0.05, 0, 0], head: [0.52, 0.02, 0.03], R: [-0.24, -0.62, 0.5], L: [0.24, -0.62, 0.5] },
]);
const WATCH_HER = act({ hip: [0, 0, 0], spine: [0.05, 0, 0], chest: [0.05, 0, 0], head: [0.08, 0, 0.02], R: [-0.2, -0.86, 0.14], L: [0.2, -0.88, 0.12], dR: [0, 0, 1], dL: [0, 0, 1] }, [
  { t: 0 }, { t: 1.6, hip: [0.02, 0, 0.01], head: [0.12, 0.05, 0.02] }, { t: 3.6, head: [0.1, 0.02, 0.04], hip: [-0.01, -0.01, 0.02] }, { t: 4.5, spine: [0.1, 0, 0], head: [0.2, 0.04, 0] }, { t: 5.6, spine: [0.12, 0, 0], head: [0.26, 0.06, 0.02] },
]);
/** Frauke wartet auf den Sturz: Schultern hoch, Knie weich, Kopf eingezogen; später atmet sie aus */
const BRACE = act({ hip: [0, -0.05, -0.02], hipR: [0.02, 0, 0], spine: [0.08, 0, 0], chest: [0.06, 0, 0], head: [-0.02, 0, 0], R: [-0.3, -0.66, 0.34], L: [0.3, -0.66, 0.34], dR: [0.3, 0, 1], dL: [-0.3, 0, 1] }, [
  { t: 0 }, { t: 2, hip: [0, -0.07, -0.05], spine: [0.03, 0, 0], chest: [0, 0, 0], head: [-0.05, 0, 0], R: [-0.3, -0.58, 0.44], L: [0.3, -0.58, 0.44] }, { t: 4.4, hip: [0, -0.065, -0.06], spine: [0.02, 0, 0], head: [-0.06, 0.02, 0] },
]);
const EXHALE = act({ hip: [0, -0.06, -0.05], spine: [0.02, 0, 0], chest: [-0.05, 0, 0], head: [-0.05, 0, 0], R: [-0.3, -0.58, 0.44], L: [0.3, -0.58, 0.44], dR: [0.3, 0, 1], dL: [-0.3, 0, 1] }, [
  { t: 0 }, { t: 1.4, chest: [-0.07, 0, 0], head: [-0.07, 0.02, 0] }, { t: 2.1, chest: [-0.1, 0, 0], head: [-0.09, 0, 0], hip: [0, -0.05, -0.05] },
  { t: 3.0, hip: [0, -0.02, 0], spine: [0.07, 0, 0], chest: [0.1, 0, 0], head: [0.12, 0, 0.02], R: [-0.2, -0.86, 0.12], L: [0.2, -0.86, 0.12], dR: [0, 0, 1], dL: [0, 0, 1] },
  { t: 3.8, hip: [0.01, 0, 0], spine: [0.02, 0, 0], chest: [0.02, 0, 0], head: [-0.04, 0.04, 0.03] }, { t: 4.7, hip: [0.02, 0, 0], head: [-0.02, 0.34, 0.06], chest: [0.01, 0.06, 0] }, { t: 5.6, head: [0, 0.4, 0.07] },
]);
const CALM = act({ hip: [0, -0.05, 0], spine: [0.02, 0, 0], chest: [0, 0, 0], head: [-0.03, 0, 0], R: [-0.2, -0.87, 0.08], L: [0.2, -0.87, 0.08], dR: [0, 0, 1], dL: [0, 0, 1] }, [{ t: 0 }]);

const add = (a: number, b: number, k: number) => a + (b - a) * k;
const v = new THREE.Vector3(), w = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();

class NailSet extends SetBase implements FilmSet {
  private deck = new THREE.Group(); private sky = new THREE.Group(); private field = new THREE.Group();
  private father!: Puppet; private girl!: Puppet; private fatherHands = new Touch((t) => this.fatherPlan(t), 0.22); private girlHands = new Touch((t) => this.girlPlan(t));
  private fatherFingers!: Fingers; private girlFingers!: Fingers;
  private chain!: THREE.InstancedMesh; private hookEnd = new THREE.Group(); private loose!: THREE.Mesh; private big!: THREE.Mesh; private small!: THREE.Mesh; private crow = new THREE.Group(); private hat!: THREE.Mesh; private puffs!: THREE.InstancedMesh; private below!: THREE.Mesh; private dust: THREE.Mesh[] = []; private cut = '';

  static *build(st: FilmStage, _cast: FilmCast): Steps<NailSet> {
    const s = new NailSet(st); s.group.add(s.deck, s.sky, s.field);
    yield* s.buildDeck(); yield* s.buildSky(); yield* s.buildField();
    s.loose = new THREE.Mesh(st.own(freshLink()), st.mat); s.loose.scale.setScalar(LINK); s.loose.castShadow = true; s.group.add(s.loose);
    s.father = s.fatherHands.bind(s.puppet((s.fatherFingers = new Fingers(st, filmOnly(st, yield* arnulf()), ['R', 'L'], 1.28)).model, s.fatherHands.role({ soft: 0.6, play: (P, t, dt) => s.playFather(P, t, dt), mien: (t) => s.fatherFace(t) }))); yield;
    s.girl = s.girlHands.bind(s.puppet((s.girlFingers = new Fingers(st, filmOnly(st, yield* own(() => CHAIN_MODELS.npc_frauke!(null as never, 1), 'npc_frauke')), ['R', 'L'], 1.18)).model, s.girlHands.role({ soft: 0.6, play: (P, t, dt) => s.playGirl(P, t, dt), mien: (t) => s.girlFace(t) }))); yield;
    return s;
  }

  // ---------------------------------------------------------------- Bauten
  private *buildDeck(): Steps {
    const { st, deck } = this, k = kit(T, 51), g = k.g, r = rng(5), iron = k.metal({ c: '#8f8a9a', lo: '#3a3648', vary: 0.12, edge: 0.7 }), worn = k.metal({ c: '#a39db0', lo: '#575068', vary: 0.1, edge: 0.6 }), brass = k.metal({ c: '#c59a55', lo: '#6a4a2a', vivid: true });
    // Kopf des Nagels: schwere Platte, deren Rand von den Hammerschlägen breitgeklopft ist
    g.add(box(11.6, 1.3, 9.4, 0.3, 6).rough(0.05, 1.1, 3).move(0, -1.36, EDGE + 4.62), iron); g.add(lathe([[3.2, -14], [3.5, -1.3]], 4).rotY(PI / 4).move(0, 0, EDGE + 4.62), iron);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) g.add(box(1.82, 0.09, 1.76, 0.035, 2).rough(0.012, 2, i * 7 + j).rotY(r.range(-0.012, 0.012)).move(-4.65 + i * 1.86, -0.09 + r.range(-0.006, 0.006), EDGE + 0.98 + j * 1.8), (i + j) % 3 ? worn : iron);
    for (let i = 0; i < 6; i++) for (const o of [-0.72, 0.72]) g.add(ico(0.055, 1).scale(1, 0.5, 1).move(-4.65 + i * 1.86 + o, 0, EDGE + 0.26), brass);
    // Kran am Rand: Pfosten, Strebe, Ausleger; über seine Rolle läuft das Ende der Kette hinaus
    const wood = k.wood({ c: '#8a6a4c', lo: '#3a2a2c' }); g.add(box(0.24, 2.7, 0.24, 0.04, 3).move(...POST), wood); g.add(tube([[2.42, 1.5, -2.52], [2.02, 2.5, -3.3]], [0.075], 5), wood); g.add(tube([[2.56, 2.6, -2.2], [1.46, 2.68, -4.74]], [0.1], 6), wood); g.add(box(0.5, 0.16, 0.5, 0.04).move(...POST), iron);
    st.mesh(g, deck); yield;
    this.prop('anvil', 0, -1.66, 0.02, 0.66, 0.1, 1.05, T, deck); this.prop('anvil', 0, SIDE[0], 0.2, SIDE[1], 0, 0.95, T, deck); this.prop('stump', 0, SIDE[0], -0.02, SIDE[1], 0.6, 0.62, T, deck); yield;
    this.prop('brazier', 1, -3.3, 0, -1.0, 0, 0.95, T, deck); yield; this.prop('brazier', 0, 4.4, 0, 1.4, 0, 0.8, T, deck); yield; this.prop('coal_heap', 0, -4.6, 0, -2.4, 0.4, 0.7, T, deck); yield; this.prop('lantern', 0, -4.7, 0, 2.2, 0.4, 0.95, T, deck); this.prop('crate', 0, -3.4, 0, 2.9, 0.3, 0.9, T, deck); this.prop('barrel', 0, -4.5, 0, 0.7, 0, 0.85, T, deck); yield;
    this.big = new THREE.Mesh(st.own(hammer(STAFF, 0.24, 0.036)), st.mat); this.small = new THREE.Mesh(st.own(hammer(0.72, 0.13, 0.022)), st.mat); for (const m of [this.big, this.small]) { m.castShadow = m.receiveShadow = true; deck.add(m); }
    this.chain = st.own(new THREE.InstancedMesh(st.own(linkGeo().build()), st.mat, 52)); this.chain.frustumCulled = false; this.chain.castShadow = this.chain.receiveShadow = true; deck.add(this.chain); layChain(this.chain, onChain, 0, CHAIN_LEN + 0.001, LINK, CHAIN_LEN % LINK);
    // Haken am Ende der Kette, hängt an seinem obersten Punkt
    const h = kit(T, 9); h.g.add(tube([[0, 0.06, 0], [0, -0.1, 0], [0.01, -0.2, 0.02], [0, -0.28, 0.07], [0, -0.27, 0.13], [0, -0.2, 0.15]], [0.034, 0.034, 0.034, 0.032, 0.026, 0.014], 7), h.metal({ c: '#9a95a6', lo: '#474256' })); h.g.add(tube([[-0.05, 0.07, 0], [0, 0.12, 0], [0.05, 0.07, 0], [0, 0.02, 0], [-0.05, 0.07, 0]], [0.022], 5), h.metal({ c: '#9a95a6', lo: '#474256' }));
    this.hookEnd.add(st.mesh(h.g, this.hookEnd)); this.hookEnd.position.set(...HOOK); deck.add(this.hookEnd); yield;
    // Wolkenmeer bis zum Horizont
    const at: THREE.Matrix4[] = [], o = new THREE.Object3D(); for (let i = 0; i < 210; i++) { const a = i < 130 ? r.range(-1.3, 1.3) : r.range(1.3, TAU - 1.3), d = 16 + 190 * r.next() ** 1.5, y = -9 - 2.2 * r.next() - d * 0.012, z = 3.2 + d * 0.055; o.position.set(Math.sin(a) * d, y, -Math.cos(a) * d); o.rotation.set(0, r.range(0, TAU), 0); o.scale.set(z * r.range(0.9, 1.5), z * r.range(0.5, 0.85), z * r.range(0.8, 1.2)); o.updateMatrix(); at.push(o.matrix.clone()); }
    st.flock(st.own(cloudGeo('#dcd6ea', '#8f87b4')), deck, at, 90); st.mesh(st.land((x, z) => -11.5 - 0.012 * Math.hypot(x, z) + noise3(x * 0.05, 1, z * 0.05, 4) * 2, -260, 260, -260, 260, 34, 34, { c: '#d3cde6', lo: '#8f87b4', vary: 0.03, surf: SURF.leaf, smooth: true }), deck, false); yield;
  }
  private *buildSky(): Steps {
    const { st, sky } = this; sky.position.set(FALL, HIGH, 0); this.puffs = st.own(new THREE.InstancedMesh(st.own(cloudGeo('#f3eaf2', '#a9a4cc')), st.mat, PUFFS.length)); this.puffs.frustumCulled = false; sky.add(this.puffs); yield;
    // tief unten das Land: Wiesen, Äcker, ein Fluss
    const r = rng(14), g = new Geo(6); for (let i = -11; i <= 11; i++) for (let j = -11; j <= 11; j++) { if ((i * 5 + j * 3 + 70) % 9 === 0) continue; const wide = r.range(9, 23), deep = r.range(8, 20); g.add(box(wide, 0.4, deep, 0.1).rotY(0.35 * Math.sin(i * 0.5 + j * 0.3) + r.range(-0.08, 0.08)).move(i * 21 + 6 * Math.sin(j * 1.3) + r.range(-3, 3), r.range(-0.1, 0.1), j * 20 + 6 * Math.sin(i * 0.8) + r.range(-3, 3)), { c: ['#8fa05c', '#b0a662', '#84985f', '#9c8d5c', '#7a915c'][r.int(0, 4)]!, lo: '#5a6a48', vary: 0.05, noAo: true, surf: SURF.leaf }); }
    g.add(box(1400, 0.3, 1400, 0.1).move(0, -0.4, 0), { c: '#6d8258', lo: '#4e5e48', noAo: true, surf: SURF.leaf }); g.add(tube(Array.from({ length: 24 }, (_, i): V3 => [-230 + i * 20, 0.2, 26 * Math.sin(i * 0.7) + 8]), [2.6], 4).scale(1, 0.15, 1), { c: '#8fb4d8', lo: '#5f7fb0', noAo: true }); this.below = st.mesh(g, sky, false); yield;
  }
  private *buildField(): Steps {
    const { st, field } = this, r = rng(77), F = THEMES.morningland; field.position.x = LAND;
    st.mesh(st.land(meadow, -34, 34, -70, 12, 60, 70, { c: '#9aa066', lo: '#59623f', top: '#b3a660', topAmt: 0.35, vary: 0.1, surf: SURF.leaf }), field, false); yield;
    this.crow.position.set(-1.35, meadow(-1.35, -0.6) - 0.02, -0.6); this.crow.rotation.order = 'YXZ'; st.mesh(scarecrow(), this.crow); this.hat = st.mesh(strawHat(), this.crow, false); field.add(this.crow); yield;
    for (const [kind, n, x, z, a, s] of [['fence', 0, -6.6, -7.2, 0.12, 1], ['fence', 0, -3.2, -7.7, 0.04, 1], ['fence', 0, 0.2, -7.7, -0.05, 1], ['fence', 0, 3.6, -7.3, -0.16, 1], ['haystack', 0, 6.4, -11, 0.5, 1.3], ['farmhouse', 0, -15, -42, 0.5, 1.5], ['tree_pine', 0, -9.5, -17, 0, 1.3], ['tree_pine', 1, 11, -23, 1, 1.5]] as const) { this.prop(kind, n, x, meadow(x, z) - 0.05, z, a, s, F, field); yield; }
    const grass = new Geo(9); for (let i = 0; i < 6; i++) { const a = i * 1.9; grass.add(blade(0.24 + (i % 3) * 0.08, 0.024, 0.75, 2).rotY(a).move(Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09), { c: '#a7b06a', lo: '#5b6440', surf: SURF.leaf, noAo: true, sway: 0.08, y0: 0, y1: 0.3 }); }
    const spots = []; for (let i = 0; i < Math.round(520 * (0.5 + 0.5 * st.d.q.detail)); i++) { const x = r.range(-13, 13), z = r.range(-20, 4.5); if (Math.hypot(x - GX, z - GZ) < 0.75 || Math.hypot(x + 1.35, z + 0.6) < 0.3) continue; spots.push({ x, y: meadow(x, z) - 0.02, z, r: r.range(0, TAU), s: r.range(0.7, 1.25) }); } st.spread(grass, field, spots); yield;
    for (let i = 0; i < 9; i++) { const d = kit(F, 90 + i); d.g.add(ico(1, 1).rough(0.16, 1.6, i), { c: '#ab9f84', lo: '#ab9f84', vary: 0.04, edge: 0, glow: 0.35, noAo: true, smooth: true, surf: SURF.air }); const m = st.mesh(d.g, field, false); m.visible = false; this.dust.push(m); } yield;
  }

  // ---------------------------------------------------------------- Bahnen
  /** Großer Hammer: Fuß und Neigung nach rechts (Arnulfs Seite), bis der Stiel am Amboss lehnt */
  private bigHammer(t: number) {
    const drop = 0.13 * (1 - ease(0, 0.42, t)), f = Math.max(0, t - 2.4), lean = 0.01 + 0.265 * ease(1.5, 2.4, t) - 0.016 * Math.exp(-f * 7) * Math.sin(f * 24), c = Math.cos(lean), n = Math.sin(lean);
    // Der Kopf kippt über seine untere Kante
    const x = FOOT[0] - 0.255 + 0.255 * c - 0.147 * n, y = 0.009 + drop + 0.255 * n + 0.147 * c; return { x, y, z: FOOT[1], lean, top: [x - n * STAFF, y + c * STAFF, FOOT[1]] as V3 };
  }
  /** Weg des Glieds in Fraukes Händen, danach fällt es */
  private linkAt(t: number, o: THREE.Object3D) {
    const p = CARRY(Math.min(t, LET_GO)); o.position.set(...p); const sway = 0.05 * Math.sin(t * 2.6) * (1 - ease(0.4, 0.9, t));
    e.set(PI / 2 + LEAN(t), 0, 0, 'YXZ'); o.quaternion.setFromEuler(e); if (sway) o.rotateX(sway);
    const f = t - LET_GO; if (f > 0) { o.position.y -= 4.6 * f * f; o.position.z -= 0.12 * f; o.rotateX(-1.5 * f); o.rotateZ(0.5 * f); }
  }
  private fatherPlan(t: number): ReturnType<Plan> {
    if (this.cut === 'c_close_hammer') { // Hand liegt oben auf dem Stiel, führt ihn zum Amboss, löst sich und dreht sich vor ihm auf
      const { top } = this.bigHammer(t), on: Grab = { at: [top[0], top[1] + 0.028, top[2]], fingers: [0.72, -0.42, 0.55], palm: [-0.25, -0.95, 0.05], hollow: 0.045 };
      const look: Grab = { at: PALM(t), fingers: [0.62, 0.2, 0.75], palm: [-0.25, 0.9, -0.35], hollow: 0 }, k = ease(2.75, 3.9, t);
      const g = blendGrab(on, look, k); if (k > 0 && k < 1) g.at = [g.at[0] + 0.02 * Math.sin(k * PI), g.at[1] + 0.09 * Math.sin(k * PI), g.at[2] + 0.12 * Math.sin(k * PI)]; g.k = 1 - ease(5.2, 6, t); return { R: g };
    }
    if (HOLDING.has(this.cut)) return { R: this.clasp(t, 'father') };
    return {};
  }
  private girlPlan(t: number): ReturnType<Plan> {
    if (this.cut === 'c_close_hammer') { const s = this.smallHammer(t), k = 1 - ease(2.75, 3.3, t); return { R: { at: s.grip, fingers: [0.2, -0.75, -0.62], palm: [-0.45, -0.7, 0.5], k, hollow: 0.02 } }; }
    if (this.cut === 'c_close_link') {
      const take = ease(0, 0.42, t), open = ease(LET_GO - 0.04, LET_GO + 0.2, t), off = 1 - ease(LET_GO + 0.25, LET_GO + 1, t), p = CARRY(Math.min(t, LET_GO)), lean = LEAN(Math.min(t, LET_GO));
      // Von außen um die beiden Längsseiten des Glieds, Daumen oben; beim Loslassen drehen sich die Hände nach außen und öffnen sich
      const side = (g: 1 | -1): Grab => ({ at: [p[0] + g * (0.113 + 0.13 * open + 0.1 * (1 - take)), p[1] - 0.02 - 0.09 * HIGH_UP(t) + 0.05 * open - 0.1 * (1 - take), p[2] + 0.03 * open + 0.06 * (1 - take)], fingers: [g * 0.12 * open - g * 0.1 * (1 - open), -0.05 + 0.1 * lean + 0.12 * open, -1], palm: [-g, 0.75 * open, -0.05], hollow: 0.03, k: off });
      return { R: side(1), L: side(-1) };
    }
    if (HOLDING.has(this.cut)) return { L: this.clasp(t, 'girl') };
    return {};
  }
  /** Hand in Hand: er hält seine offen hin (Handfläche nach vorn), ihre legt sich von vorn hinein; die Finger liegen über Kreuz und schließen sich um die andere Hand */
  private clasp(t: number, who: 'father' | 'girl'): Grab {
    const near = this.cut === 'c_close_hand', close = near ? ease(0.25, 1.15, t) : 1, squeeze = this.squeeze(t), live = this.live, swing = near ? 0 : 0.012 * Math.sin(live * 0.9), mid: V3 = [MEET[0] + swing, MEET[1] + 0.02 * squeeze + 0.004 * Math.sin(live * 1.7), MEET[2]];
    if (who === 'father') return { at: [mid[0] + 0.02, mid[1] - 0.03, mid[2] + 0.006], fingers: [0.62, -0.78, 0.06], palm: [0.05, 0.02, -1], hollow: 0.03 };
    const away = 1 - close; return { at: [mid[0] - 0.02 + 0.2 * away, mid[1] - 0.03 + 0.03 * away - 0.03 * Math.sin(close * PI), mid[2] - 0.006 - 0.05 * Math.sin(close * PI) - 0.03 * away], fingers: [-0.62 + 0.45 * away, -0.78, -0.06], palm: [-0.05 - 0.4 * away, 0.02, 1], hollow: 0.03 };
  }
  private squeeze(t: number) { return this.cut === 'c_close_hand' ? 0.5 * ease(1.3, 1.6, t) + 0.5 * ease(1.9, 2.2, t) : 1; }
  /** Was die Finger tun: greifen, loslassen, Hand in Hand */
  private pose(t: number) {
    const { cut } = this, idle: Hold = { ...EASY, spread: 0.1 }; let fR = idle, gR = idle, gL = idle;
    if (cut === 'c_close_link') { const grab = mixHold(OPEN, AROUND_LINK, ease(0.15, 0.45, t)), free = ease(LET_GO - 0.12, LET_GO + 0.1, t), k = ease(LET_GO + 0.5, LET_GO + 1.1, t); gR = gL = mixHold(mixHold(grab, { ...OPEN, spread: 0.9 }, free), idle, k); }
    else if (cut === 'c_close_hammer') { fR = mixHold(mixHold({ curl: 0.62, thumb: 0.5 }, { curl: 0.16, spread: 0.45, out: 0.5 }, ease(2.75, 3.7, t)), idle, ease(5.2, 6, t)); gR = mixHold(GRIP, idle, ease(2.75, 3.3, t)); }
    else if (HOLDING.has(cut)) { const c = cut === 'c_close_hand' ? ease(0.75, 1.3, t) : 1, q = this.squeeze(t), /* weiter gekrümmt stäche seine Fingerspitze durch ihren Handschuh */ hold: Hold = { curl: 0.34 + 0.06 * q, joints: [1.0, 1.0, 0.5], thumb: 0.4, out: 0 }; fR = mixHold({ curl: [0.16, 0.18, 0.2, 0.24], spread: 0.35, out: 0.5 }, hold, c); gL = mixHold({ curl: [0.14, 0.16, 0.18, 0.2], spread: 0.35, out: 0.5 }, { ...hold, curl: 0.44 + 0.1 * q, thumb: 0.6 }, c); }
    this.fatherFingers.set('R', fR); this.girlFingers.set('R', gR); this.girlFingers.set('L', gL);
  }
  private smallHammer(t: number) { const p = SMALL(t), flat = ease(0.9, 2.5, t); return { at: p, grip: [p[0], p[1], p[2]] as V3, roll: 0.5 * (1 - flat) }; }

  // ---------------------------------------------------------------- Spiel
  private live = 0;
  private playFather(P: Pose, t: number, dt: number) {
    const a: Act = this.cut === 'c_close_hammer' ? LAY_DOWN : this.cut === 'c_close_link' ? WATCH_HER : this.cut === 'c_close_sun' ? REST_ARNULF : CALM; sample(a, t, P); breathe(P, this.live, this.cut === 'c_close_hammer' ? 1.7 - 0.8 * ease(1, 5, t) : 1, 0.23); shift(P, this.live + 1, 0.55);
    if (this.cut === 'c_close_hand') { P[C.head]! += 0.34 * ease(0.9, 1.6, t); P[C.head + 1]! -= 0.3 * ease(0.9, 1.6, t); }
    if (this.cut === 'c_close_end') { const k = ease(0.4, 1.6, t) * (1 - ease(3, 4.2, t)); P[C.head + 1]! -= 0.5 * k; P[C.head]! += 0.05 * k; P[C.head + 2]! -= 0.05 * ease(3.4, 5, t); }
    if (this.cut === 'c_close_face') { P[C.head + 1]! -= 0.62 * ease(3.3, 4.2, t); P[C.head]! -= 0.06; }
    if (this.cut === 'c_close_sun') { P[C.head]! -= 0.12 * ease(0.5, 2.5, t); P[C.chest]! -= 0.05 * ease(0.5, 2.5, t); }
    this.fatherHands.lean(P, dt);
  }
  private playGirl(P: Pose, t: number, dt: number) {
    const face = this.cut === 'c_close_face', a: Act = this.cut === 'c_close_hammer' ? PUT_BACK : this.cut === 'c_close_link' ? UNHOOK : this.cut === 'c_close_sun' ? BRACE : face ? EXHALE : CALM; sample(a, t, P);
    // Sie hält den Atem an, bis klar ist, dass nichts fällt; danach geht er tief
    const held = this.cut === 'c_close_sun' ? 0.25 : face ? 0.12 + 1.5 * ease(2.4, 3.2, t) : 1; breathe(P, this.live, held, face ? 0.34 : 0.28); shift(P, this.live + 4, face ? 0.4 : 0.6); if (this.cut === 'c_close_sun' || (face && t < 2.4)) tremble(P, this.live, 0.35);
    if (this.cut === 'c_close_link') { const load = ease(0.8, 1.2, t) * (1 - ease(LET_GO - 0.1, LET_GO + 0.1, t)); tremble(P, this.live, 0.6 * load); }
    if (this.cut === 'c_close_hand') { P[C.head + 1]! += 0.4; P[C.head]! += 0.18; }
    if (this.cut === 'c_close_end') { const k = 1 - ease(2.2, 3.6, t); P[C.head + 1]! += 0.42 * k; P[C.head + 2]! += 0.1 * ease(3.2, 5, t); P[C.chest + 2]! += 0.03 * ease(3.2, 5, t); }
    this.girlHands.lean(P, dt);
  }
  private fatherFace(t: number): Mien {
    const lids = blinkAt(this.live, 2.2); switch (this.cut) {
      case 'c_close_hammer': return { lids: Math.max(lids, 0.12 - 0.12 * ease(3.6, 4.6, t)), smile: -0.15 + 0.75 * ease(4.1, 5.4, t), brows: -0.2 + 0.7 * ease(3.6, 4.4, t), tilt: 0.7 * ease(3.4, 4.6, t), talk: 0.12 * ease(0.5, 0.9, t) * (1 - ease(1.2, 1.7, t)), look: [-0.3 + 0.1 * ease(3.4, 4, t) + 0.9 * ease(5.0, 5.3, t), 0.02] };
      case 'c_close_link': return { lids, smile: 0.1 + 0.4 * ease(4.6, 5.4, t), brows: 0.3 + 0.4 * ease(4.2, 4.6, t), tilt: 0.6, look: [0.2, 0.1 - 0.35 * ease(LET_GO, LET_GO + 0.3, t)] };
      case 'c_close_sun': return { lids, brows: 0.3 };
      case 'c_close_face': return { lids, smile: 0.25 + 0.5 * ease(3.4, 4.6, t), brows: 0.4, tilt: 0.7, look: [-0.5 * ease(3.1, 3.6, t), 0] };
      default: return { lids, smile: 0.75, brows: 0.35, tilt: 0.6 };
    }
  }
  private girlFace(t: number): Mien {
    const lids = blinkAt(this.live, 5.3); switch (this.cut) {
      case 'c_close_link': return { lids: Math.max(lids, 0.3 * ease(0.9, 1.1, t) * (1 - ease(1.4, 1.7, t))), smile: -0.1 - 0.15 * ease(0.9, 1.2, t) + 0.4 * ease(3, 3.5, t) + 0.2 * ease(4.6, 5.2, t), brows: -0.3 + 0.8 * ease(2, 2.9, t), tilt: -0.5 + 1.2 * ease(1.8, 2.8, t), look: [0, -0.5 * ease(1.7, 2.1, t) * (1 - ease(3.1, 3.4, t)) - 0.7 * ease(LET_GO + 0.1, LET_GO + 0.4, t)], talk: 0.12 * ease(0.9, 1.1, t) * (1 - ease(1.5, 1.8, t)) };
      case 'c_close_face': { const out = ease(2.35, 3.0, t); return { lids: Math.max(t > 1.2 && t < 1.7 ? 0 : lids * (t > 2.1 ? 1 : 0.6), 0.9 * ease(2.55, 2.85, t) * (1 - ease(3.25, 3.6, t))), brows: 1 - 0.55 * out, tilt: 0.95 - 0.35 * out, smile: -0.3 + 0.3 * out + 0.95 * ease(3.3, 4.3, t), talk: 0.26 + 0.12 * ease(1.2, 2.1, t) + 0.3 * Math.exp(-(((t - 2.75) / 0.28) ** 2)) - 0.32 * ease(3, 3.5, t), look: [0.1 - 0.05 * t + 0.75 * ease(3.9, 4.25, t), 0.1 + 0.28 * ease(0.2, 2, t) - 0.2 * ease(3.7, 4.1, t)] }; }
      case 'c_close_sun': return { lids, brows: 0.9, tilt: 0.8, talk: 0.2 };
      default: return { lids: Math.max(lids, 0.1), smile: 0.85, brows: 0.3, tilt: 0.4 };
    }
  }

  // ---------------------------------------------------------------- Bild
  enter(cut: string) {
    const { st, father, girl } = this; this.cut = cut; for (const p of this.cast) { p.reset(); p.fig.rest(); } this.fatherHands.reset(); this.girlHands.reset(); const fall = cut === 'c_close_fall', land = cut === 'c_close_field', top = !fall && !land; this.deck.visible = top; this.sky.visible = fall; this.field.visible = land; for (const p of this.cast) p.root.visible = top; this.loose.visible = cut === 'c_close_link' || cut === 'c_close_hammer' || fall || land; this.hookEnd.rotation.set(0, 0, 0);
    if (cut === 'c_close_hammer') { father.at(-0.4, 0, 0.4, 0.14); girl.at(SIDE[0] + 0.76, 0, SIDE[1] + 0.05, -PI / 2); st.reach(0.4, 0.8, 0, 4.6); }
    else if (cut === 'c_close_link') { girl.at(1.5, 0, -4.0, PI); father.at(1.25, 0, -2.0, PI + 0.1); st.reach(1.2, 0.8, -3.4, 3.4); }
    else if (land) st.reach(LAND, 0.8, -0.6, 5); else if (fall) st.reach(FALL, HIGH, 0, 5);
    else { father.at(FATHER[0], 0, FATHER[1], PI); girl.at(GIRL[0], 0, GIRL[1], PI); st.reach(0, 1, -3.4, 3.6); }
    this.settle();
  }
  /** Der Schnitt zeigt sie mitten in der Haltung: ein paar Schritte ohne Bild, dann sitzen Hände, Haar und Schürze */
  private settle() { for (let i = 0; i < 14; i++) for (const p of this.cast) if (p.root.visible) p.tick(0, 1 / 30); }
  update({ cut, t, dt, live }: Shot) {
    const { st, loose, big, small } = this; this.live = live;
    const h = this.bigHammer(cut === 'c_close_hammer' ? t : 99); big.position.set(h.x, h.y, h.z); big.rotation.set(0, 0, h.lean); const s = this.smallHammer(cut === 'c_close_hammer' ? t : 99); small.rotation.set(0, 0.06, -PI / 2 + s.roll, 'YXZ'); small.position.set(...s.at).sub(v.set(0, 0.52, 0).applyEuler(small.rotation));
    this.pose(t); for (const p of this.cast) if (p.root.visible) p.tick(t, dt);
    if (cut === 'c_close_hammer') { this.linkAt(0, loose); this.night(live, 0.12); }
    else if (cut === 'c_close_link') { this.linkAt(t, loose); const f = Math.max(0, t - 1.45); this.hookEnd.rotation.x = 0.34 * Math.exp(-f * 0.9) * Math.sin(f * 5.2) * (f > 0 ? 1 : 0); this.night(live, 0.3 + 0.12 * ease(0, 5.6, t)); }
    else if (cut === 'c_close_fall') this.falling(t, live);
    else if (cut === 'c_close_field') this.landing(t, live);
    else this.morning(cut, t, live);
  }
  private night(live: number, day: number) {
    const { st } = this, f = 0.92 + 0.08 * Math.sin(live * 8.3) * Math.sin(live * 3.1); st.mood(NIGHT, GREY, day);
    st.lampA.color.set('#ffa552'); st.lampA.position.set(-3.0, 1.7, 2.1); st.lampA.distance = 11; st.lampA.intensity = 26 * f; st.lampB.color.set('#ff9a48'); st.lampB.position.set(4.0, 1.7, 0.6); st.lampB.distance = 9; st.lampB.intensity = 20 * f;
  }
  private morning(cut: string, t: number, live: number) {
    const { st } = this, near = cut === 'c_close_face' || cut === 'c_close_hand', day = cut === 'c_close_sun' ? 0.02 + 0.44 * smooth(0.6, 4.6, t) : cut === 'c_close_face' ? 0.46 + 0.2 * smooth(0, 5.6, t) : cut === 'c_close_hand' ? 0.7 : 0.72 + 0.28 * smooth(0, 6, t); st.mood(near ? GREY_NEAR : GREY, near ? SUN_NEAR : SUN, day);
    // Die Sonne steht vor ihnen; ein warmes Licht aus ihrer Richtung holt die Gesichter aus dem Schatten der Schraffur
    st.lampA.color.set('#ffcf94'); st.lampA.position.set(0.7, 2.2, -7); st.lampA.distance = 9; st.lampA.intensity = near ? 0 : 12 * smooth(0.1, 0.6, day); st.lampB.color.set('#ff9a48'); st.lampB.position.set(4.0, 1.7, 0.6); st.lampB.distance = 7; st.lampB.intensity = 7 * (0.92 + 0.08 * Math.sin(live * 8.3)) * (1 - day);
  }
  private falling(t: number, live: number) {
    const { st, puffs, loose } = this; st.mood(DEEP); this.below.position.y = -210 + 24 * t + 9 * t * t; loose.position.set(FALL + 0.08 * Math.sin(t * 2.1), HIGH + 0.06 * Math.sin(t * 3.3), 0); loose.rotation.set(0.5 - 2.5 * t, 0.4 + 0.9 * t, 0.3 + 0.5 * t);
    const run = 14 * t + 4.5 * t * t; PUFFS.forEach(([x, y, z, k, a], i) => { v.set(x, ((y + run + 30) % 62) - 34, z); q.setFromAxisAngle(w.set(0, 1, 0), a); mt.compose(v, q, w.set(k * 1.25, k * 0.72, k)); puffs.setMatrixAt(i, mt); }); puffs.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 6; i++) { const y = HIGH + ((i * 1.7 + t * 17) % 9) - 4.5, a = i * 2.4, d = 0.9 + (i % 3) * 0.5; st.streaks.set(i, v.set(FALL + Math.sin(a) * d, y, Math.cos(a) * d), w.set(FALL + Math.sin(a) * d, y - 1.5, Math.cos(a) * d), 0.018, '#dfe4ff', 0.45); } st.lampA.intensity = st.lampB.intensity = 0; void live;
  }
  private landing(t: number, live: number) {
    const { st, loose, crow, dust } = this, hit = 0.95; st.mood(MEADOW); st.lampA.intensity = st.lampB.intensity = 0; const gx = GX, gz = GZ, g = meadow(gx, gz);
    // Es schlägt hochkant ein, hüpft einmal, kippelt und fällt um wie eine Münze
    const f = t - hit; if (f < 0) { loose.position.set(LAND + gx - 0.1 + 0.1 * (t / hit), g + HALF + 15 * -f + 4.6 * f * f, gz); loose.rotation.set(PI / 2 + 0.1 - 4.5 * f, 0, 0.2); }
    else { const up = f < 0.46 ? 0.42 * Math.sin((f / 0.46) * PI) : 0, tip = f < 0.46 ? 0.1 + 0.5 * f : 0.33 + (PI / 2 - 0.33) * Math.min(1, ((f - 0.46) / 0.75) ** 2.2), bounce = f > 1.21 ? 0.09 * Math.exp(-(f - 1.21) * 7) * Math.abs(Math.sin((f - 1.21) * 13)) : 0, side = tip - bounce; loose.position.set(LAND + gx + 0.16 * Math.min(f, 0.46) + 0.16 * ease(0.46, 1.21, f), g - 0.035 + up + Math.max(0.05, Math.cos(side) * LINK * 0.385), gz); loose.rotation.set(0, 0.5 + 0.55 * f * Math.exp(-f * 0.6), 0); loose.rotateZ(PI / 2 - side); }
    // Die Vogelscheuche ist die Einzige, die davon etwas merkt
    const j = Math.max(0, f - 0.03), wob = f > 0 ? 0.17 * Math.exp(-j * 1.7) * Math.sin(j * 9.5) : 0; crow.rotation.z = -wob; crow.rotation.x = 0.4 * wob; crow.rotation.y = 0.35 + 0.012 * Math.sin(live * 1.1);
    // … und ihr rutscht dabei der Hut über die Augen
    const slip = ease(0.12, 0.42, f), tap = 0.05 * Math.exp(-Math.max(0, f - 0.42) * 6) * Math.sin(Math.max(0, f - 0.42) * 22); this.hat.position.set(0, HAT - 0.115 * slip, 0.02 + 0.05 * slip); this.hat.rotation.set(-0.12 + (0.42 + tap) * slip, 0, 0.1 - 0.05 * slip);
    dust.forEach((m, i) => { const a = i * 2.4, k = Math.max(0, f - (i % 3) * 0.02), o = 1 - Math.exp(-k * 3.4), z = (0.035 + 0.016 * (i % 4)) * Math.sin(Math.min(1, k / 1.1) * PI) ** 0.6; m.visible = f > 0 && k < 1.1; m.position.set(gx + Math.sin(a) * (0.15 + 0.75 * o), g + 0.06 + 0.35 * o * (0.5 + (i % 3) * 0.3), gz + Math.cos(a) * (0.15 + 0.6 * o)); m.scale.set(Math.max(0.001, z * 1.7), Math.max(0.001, z), Math.max(0.001, z * 1.3)); m.rotation.set(i, k * 0.8, i * 2); });
  }
}
const mt = new THREE.Matrix4();
/** Schnitte, in denen sich beide an der Hand halten */ const HOLDING = new Set(['c_close_hand', 'c_close_end']);
/** Plätze an der Kante und Treffpunkt der Hände: Frauke steht rechts, ihr Vater links von ihr */ const GIRL = [0.42, -3.62] as const, FATHER = [-0.42, -3.58] as const, MEET: V3 = [0.0, 0.74, -3.72];
/** Fuß des Krans */ const POST: V3 = [2.45, -0.02, -2.45];
/** Ende der Kette */ const HOOK: V3 = [1.5, 1.72, -4.58];
/** Frauke lässt los */ const LET_GO = 4.3;
/** Finger um den runden Strang des Glieds */ const AROUND_LINK: Hold = { curl: 1, joints: [0.75, 1.05, 0.85], thumb: 0.55, spread: 0.1 };
/** Mitte des Glieds: hängt am Haken, wird ausgehoben, betrachtet, über den Rand gehalten */
const CARRY = way([0, 1.5, 1.27, -4.49], [0.75, 1.5, 1.27, -4.49], [1.0, 1.5, 1.26, -4.49], [1.45, 1.5, 1.425, -4.48], [1.82, 1.44, 1.2, -4.4], [2.3, 1.3, 1.17, -4.35], [3.1, 1.28, 1.15, -4.36], [3.45, 1.28, 1.1, -4.38], [4.05, 1.28, 1.04, -4.43], [LET_GO, 1.28, 1.03, -4.44]);
/** beim Ausheben fassen die Hände tiefer */ const HIGH_UP = line([0, 0.6], [0.8, 1], [1.8, 1], [2.4, 0]);
const LEAN = line([0, 0], [1, 0], [1.7, -0.12], [2.3, -0.42], [3.1, -0.4], [4, -0.05], [LET_GO, 0]);
/** Arnulfs offene Hand vor der Brust */ const PALM = way([2.7, -0.8, 1.08, 1.0], [3.9, -0.6, 1.0, 0.98], [4.8, -0.58, 1.02, 0.98], [6, -0.6, 0.98, 0.95]);
/** Länge von Arnulfs Hammerstiel, Platz des Hammerkopfs */ const STAFF = 0.88, FOOT = [-0.74, 0.95] as const;
/** Fraukes kleiner Amboss und der Griff ihres Hammers bis hinunter darauf */ const SIDE = [0.95, -1.9] as const, SMALL = way([0, 1.36, 1.0, -1.8], [1.0, 1.34, 1.02, -1.8], [2.1, 1.34, 0.95, -1.86], [2.5, 1.34, 0.885, -1.86]);
/** Kette: liegt in einem Bogen auf dem Eisen, steigt am Pfosten hoch, läuft über die Rolle und hängt über dem Rand */
const RUN = (() => { const pts = [[-5.2, 0.1, 3.4], [-3.2, 0.1, -2.3], [-0.6, 0.1, -1.1], [2.1, 0.1, -1.5], [2.85, 0.14, -1.95], [2.72, 1.4, -2.24], [2.66, 2.62, -2.3], [2.4, 2.84, -2.75], [1.62, 2.88, -4.36], [1.52, 2.7, -4.58], [1.5, 2.4, -4.58], [1.5, 2.03, -4.58]].map((p) => new THREE.Vector3(...(p as V3))); return new THREE.CatmullRomCurve3(pts, false, 'centripetal'); })();
const CHAIN_LEN = RUN.getLength(); const onChain = (s: number, o: THREE.Vector3) => { RUN.getPointAt(Math.min(1, Math.max(0, s / CHAIN_LEN)), o); if (s > CHAIN_LEN) o.y -= s - CHAIN_LEN; };
/** Wolken beim Fall: Ort, Größe, Drehung; dicht an der Bahn nur kleine */
const PUFFS: [number, number, number, number, number][] = (() => { const r = rng(31); return Array.from({ length: 30 }, (_, i) => { const a = r.range(0, TAU), d = i < 6 ? r.range(2.2, 4) : r.range(6, 26), k = i < 6 ? r.range(0.6, 1) : 1.2 + d * 0.13; return [Math.sin(a) * d, r.range(0, 62), Math.cos(a) * d, k, r.range(0, TAU)] as [number, number, number, number, number]; }); })();
/** Acker mit flachen Furchen */
const meadow = (x: number, z: number) => (noise3(x * 0.12, 2, z * 0.12, 6) - 0.5) * 0.7 * smooth(3, 12, Math.hypot(x, z)) + 0.045 * Math.sin(x * 3.1 + 0.3 * Math.sin(z * 0.4)) * smooth(-4.6, -3.2, z) + 1.6 * smooth(-22, -60, z);
/** Das Glied, das noch an die Kette sollte: frisch geschmiedet, darum heller als die alten */
function freshLink() { const g = linkGeo().build(), c = g.getAttribute('aCol') as THREE.BufferAttribute | undefined; if (c) for (let i = 0; i < c.count; i++) c.setXYZ(i, Math.min(1, c.getX(i) * 1.25 + 0.16), Math.min(1, c.getY(i) * 1.2 + 0.1), Math.min(1, c.getZ(i) * 1.05 + 0.03)); return g; }
/** Bauschige Wolke, etwa 2 m breit */
function cloudGeo(c: string, lo: string) { const g = new Geo(12), r = rng(4); for (const [x, y, z, k] of [[0, 0, 0, 0.72], [0.72, -0.08, 0.1, 0.5], [-0.74, -0.06, -0.08, 0.54], [0.3, 0.3, -0.1, 0.46], [-0.32, 0.26, 0.12, 0.44], [1.15, -0.18, -0.05, 0.3], [-1.2, -0.18, 0.06, 0.3]] as const) g.add(ico(k, 1).scale(1.1, 0.86, 1).rough(0.05, 1.5, r.range(0, 99) | 0).move(x, y, z), { c, lo, y0: -0.7, y1: 0.7, vary: 0.03, noAo: true, smooth: true, surf: SURF.leaf }); return g.build(); }
/** Hier landet das Glied */ const GX = 0.12, GZ = 0.2;
/** Höhe des Huts */ const HAT = 1.84;
/** Vogelscheuche: Kreuz aus Stangen, altes Hemd, Sackkopf mit gestickter Miene */
function scarecrow() {
  const k = kit(THEMES.morningland, 61), g = k.g, pole = k.wood({ c: '#9a7a52', lo: '#4a3828' }), shirt = k.cloth({ c: '#7f93ad', lo: '#43506e' }), patch = k.cloth({ c: '#c2653f', lo: '#7a3a2a' }), sack = k.cloth({ c: '#f4e2b8', lo: '#e2c894', y0: 0.6, y1: 1.6, vary: 0.04 }), straw = k.wood({ c: '#e2c05c', lo: '#94752e', vary: 0.2 }), ink = { c: '#1a1220', glow: 0.51, vary: 0, noAo: true };
  g.add(tube([[0, -0.2, 0], [0.02, 0.8, 0], [0, 1.6, 0]], [0.045], 6), pole); g.add(tube([[-0.86, 1.27, 0], [0, 1.33, 0], [0.86, 1.36, 0]], [0.036], 6), pole);
  g.add(lathe([[0.27, 0.66], [0.25, 0.9], [0.24, 1.2], [0.2, 1.38], [0.09, 1.46]], 14).scale(1, 1, 0.66).rough(0.02, 4, 3), { ...shirt, smooth: true }); for (const q of [1, -1]) g.add(tube([[q * 0.12, 1.36, 0], [q * 0.42, 1.31 + q * 0.02, 0], [q * 0.72, 1.24 + q * 0.03, 0.01]], [0.11, 0.1, 0.115], 8), shirt);
  g.add(box(0.15, 0.15, 0.02, 0.005).rotZ(0.15).move(0.09, 0.86, 0.155), patch); g.add(box(0.012, 0.09, 0.02, 0).move(0.04, 1.12, 0.15), ink); g.add(box(0.05, 0.05, 0.02, 0.005).move(-0.06, 1.12, 0.15), k.metal({ c: '#c59a55' }));
  g.add(ico(0.17, 2).scale(1, 1.12, 0.95).rough(0.012, 5, 2).move(0, 1.62, 0.01), { ...sack, smooth: true }); g.add(lathe([[0.1, 1.42], [0.075, 1.46], [0.11, 1.5]], 9), patch);
  for (const q of [1, -1]) { for (const a of [0.7, -0.7]) g.add(box(0.017, 0.075, 0.012, 0).move(0, -0.0375, 0).rotZ(a).move(q * 0.062, 1.655, 0.186), ink); } g.add(tube([[-0.085, 1.572, 0.158], [-0.04, 1.548, 0.178], [0.04, 1.546, 0.178], [0.09, 1.576, 0.156]], [0.008], 4), ink); for (const x of [-0.05, 0, 0.05]) g.add(box(0.008, 0.032, 0.012, 0).move(x, 1.532, 0.175), ink);
  const tuft = (x: number, y: number, z: number, dx: number, dy: number, n: number) => { for (let i = 0; i < n; i++) { const a = i * 2.4, b = 0.05; g.add(tube([[x, y, z], [x + dx * 0.1 + Math.sin(a) * b, y + dy * 0.1 + Math.cos(a) * b, z + Math.cos(a * 1.7) * b], [x + dx * 0.19 + Math.sin(a) * b * 1.9, y + dy * 0.19 + Math.cos(a) * b * 1.7 - 0.02, z + Math.cos(a * 1.7) * b * 1.8]], [0.011, 0.009, 0.004], 3), straw); } };
  tuft(0.72, 1.27, 0, 1, -0.2, 9); tuft(-0.72, 1.2, 0, -1, -0.2, 9); tuft(0, 0.68, 0.02, 0, -1, 12); tuft(0.02, 1.47, 0.07, 0, 0.1, 5); return g;
}
function strawHat() { const k = kit(THEMES.morningland, 62); k.g.add(lathe([[0.31, -0.02], [0.3, -0.005], [0.17, 0.0], [0.155, 0.1], [0.1, 0.17], [0, 0.18]], 16).rough(0.014, 5, 2), { ...k.wood({ c: '#dcb85a', lo: '#8f6f30' }), smooth: false }); k.g.add(lathe([[0.176, 0.0], [0.172, 0.045]], 16, 0, false), k.cloth({ c: '#b2483a', lo: '#6a2a2a' })); return k.g; }
/** Schmiedehammer: Kopf unten (Mitte bei y = Halbhöhe), Stiel nach oben bis `len` */
function hammer(len: number, half: number, shaft: number) {
  const k = kit(T, 21), g = k.g, h = half * 0.56, steel = k.metal({ c: '#8b8794', lo: '#403c4c' }), face = k.metal({ c: '#c4c0c8', lo: '#77727f' }), brass = k.metal({ c: '#d0a050', lo: '#6d4a22', vivid: true });
  g.add(tube([[0, h, 0], [0.004, len * 0.5, 0.002], [0, len, 0]], [shaft, shaft * 0.94, shaft], 8), k.wood({ c: '#a5764a', lo: '#4d3322' })); g.add(lathe([[shaft * 1.05, len - 0.02], [shaft * 1.28, len], [shaft * 1.1, len + 0.022], [0, len + 0.026]], 8), brass); g.add(lathe([[shaft * 1.12, len * 0.66], [shaft * 1.12, len * 0.93]], 8, 0, false), k.wood({ c: '#54392c', lo: '#2a1c1a' }));
  g.add(box(half * 1.5, h * 2, half * 1.02, 0.02).move(0, 0, 0), steel); for (const s of [1, -1]) { g.add(box(half * 0.42, h * 2.18, half * 1.14, 0.02).move(s * half * 0.8, -h * 0.09, 0), face); g.add(box(half * 0.12, h * 2.12, half * 1.1, 0.008).move(s * half * 0.52, -h * 0.06, 0), brass); } return g.build();
}
export const build = (st: FilmStage, cast: FilmCast): Steps<FilmSet> => NailSet.build(st, cast);
