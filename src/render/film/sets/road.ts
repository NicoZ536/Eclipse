/** Einstellung 8 und „Die Laterne“: die alte Straße aus den Requisiten der Missionskarte. Der Weg führt nach −z; bei (0, 0) steht der Held, wenn das Spiel beginnt. */
import * as THREE from 'three';
import type { FilmCast, FilmId } from '../../../contracts/film';
import { line } from '../../../film/curve';
import { noise3 } from '../../core/noise';
import { THEMES } from '../../environment/theme';
import { Geo, SURF } from '../../geo/Geo';
import { blade, Part } from '../../geo/Part';
import { B } from '../../figures/core/rig';
import { C } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { propGeometry, propLod } from '../../props';
import { act, breathe, tremble, type Hold } from '../act';
import { ROAD } from '../moods';
import { acting, type Hands, type Puppet } from '../puppet';
import type { FilmStage, Mood } from '../stage';
import { kit, mix, named, PI, rng, SetBase, smooth, TAU, type Shot } from './common';
import { blink, noLamp } from '../cast/kit';
import { lanternGeo } from './dark';

/** Wegmitte zur Strecke u nach vorn, wie in der Karte */
const bend = line([-30, -3], [-9, -1], [0, 0], [8, 0.6], [15, 3.6], [21, 4.4], [28, 0.6], [44, -3]), HALF = 3.2;
const ROADY = (x: number, z: number) => { const d = Math.abs(x - bend(-z)), out = smooth(HALF - 0.3, HALF + 3, d); return -0.28 * smooth(HALF - 0.6, HALF + 0.5, d) * smooth(HALF + 1.7, HALF + 0.7, d) + out * (0.25 + 0.9 * noise3(x * 0.16, 1, z * 0.16, 5)) + (noise3(x * 1.1, 2, z * 1.1, 6) - 0.5) * 0.09 * smooth(0.8, 2.4, Math.hypot(x, z)); };
type P2 = [number, number];
/** Unregelmäßige Platten wie im Pflaster der Karte: Zellen um gestreute Punkte, außen lückenhaft */
function flags(r: ReturnType<typeof rng>) {
  const D = 1.22, sites: { x: number; z: number; q: number; n: number }[] = [], out: { x: number; z: number; n: number; ring: P2[] }[] = []; let n = 0; for (let i = -16; i < 42; i++) for (let q = -3; q <= 3; q++) { const u = i * D * 0.95 + (q & 1) * 0.55 + r.range(-0.3, 0.3); sites.push({ x: bend(u) + q * D * 0.8 + r.range(-0.27, 0.27), z: -u, q, n: n++ }); }
  for (const s of sites) {
    if (Math.abs(s.q) === 3 || (Math.abs(s.q) === 2 && r.next() < 0.45) || r.next() < 0.05) continue; let ring: P2[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const o of sites) { const dx = o.x - s.x, dz = o.z - s.z, l = Math.hypot(dx, dz); if (o === s || l > 2.8) continue; const nx = dx / l, nz = dz / l, lim = l / 2 - 0.035, d = (p: P2) => p[0] * nx + p[1] * nz - lim, next: P2[] = []; ring.forEach((a, i) => { const b = ring[(i + 1) % ring.length]!, da = d(a), db = d(b); if (da <= 0) next.push(a); if (da * db < 0) { const k = da / (da - db); next.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } }); ring = next; if (ring.length < 3) break; }
    if (ring.length > 2) out.push({ x: s.x, z: s.z, n: s.n, ring });
  } return out;
}
/** Platte mit gebrochener Kante über einem Umriss */
function slab(ring: P2[], h: number, bevel: number): Part {
  const p = new Part(), n = ring.length, row = (y: number, k: number) => ring.map(([x, z]) => { const l = Math.hypot(x, z) || 1; return p.vert(x * (1 - k / l), y, z * (1 - k / l)); }), a = row(0, 0), b = row(h - bevel * 0.6, 0), c = row(h, bevel), m = p.vert(0, h + 0.004, 0);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.quad(a[i]!, b[i]!, b[j]!, a[j]!); p.quad(b[i]!, c[i]!, c[j]!, b[j]!); p.tri(m, c[j]!, c[i]!); } return p;
}
const CREEP: Hold = { hip: [0, -0.12, 0], spine: [0.32, 0, 0], chest: [0.22, 0, 0], head: [0.0, 0, 0.12], R: [-0.14, -0.3, 0.86], L: [0.18, -0.5, 0.7], dR: [0, 0, 1], dL: [0, 0, 1], fR: [-0.05, 0, -0.1], fL: [0.05, 0, 0.12] };
/** Licht trifft sie: Arm vors Gesicht, Abwenden, Zusammensinken */
const CREEP_ON = act(CREEP, [{ t: 0 }]);
const BURN = act(CREEP, [{ t: 0 }, { t: 0.5, R: [-0.1, -0.2, 0.9] }, { t: 0.95, R: [0.42, 0.44, 0.5], L: [-0.36, 0.3, 0.6], dR: [0.6, 0.6, 0], dL: [-0.6, 0.6, 0], head: [0.2, 0.5, 0.2], spine: [-0.12, -0.2, 0], chest: [-0.14, -0.35, 0], hip: [0, -0.14, 0.1] }, { t: 2, spine: [0.2, -0.3, 0], hip: [0, -0.34, 0.05], head: [0.5, 0.5, 0.1] }, { t: 3, hip: [0, -0.5, 0], spine: [0.5, -0.2, 0] }]);
/** Der Held kniet: ein Knie am Boden, Waffe stützt, er hebt mühsam den Kopf */
const DOWN = act({ hip: [0, -0.46, 0], hipR: [0.12, 0, 0], spine: [0.3, 0, 0.04], chest: [0.3, 0, 0], head: [0.4, 0, 0.06], R: [-0.12, -0.55, 0.62], dR: [0.78, -0.3, 0.55], L: [0.24, -0.86, 0.4], dL: [0, -0.8, 0.5], fR: [0.02, 0.07, -0.54, 1.25, 0], fL: [0.03, 0, 0.3, 0, 0.1] }, [{ t: 0 }, { t: 1.2, head: [0.1, -0.3, 0] }, { t: 2.2, head: [0.05, 0.35, 0], chest: [0.24, 0.1, 0] }, { t: 3.4, head: [0.36, 0.1, 0.08], chest: [0.36, 0, 0], hip: [0, -0.48, 0] }, { t: 4.8, head: [0.34, 0, 0.05] }, { t: 5.6, head: [-0.16, 0, 0], chest: [0.16, 0, 0], spine: [0.22, 0, 0] }, { t: 9, head: [-0.24, 0, 0] }, { t: 16, head: [-0.3, 0, 0] }]);
/** Erst liegt er, wie ihn die Mission zurücklässt; dann stemmt er sich auf ein Knie */ const RISE_AT = 1.1, RISEN = 2.9, lying = new Float32Array(C.N);
const getUp = (P: Float32Array, t: number, me: Puppet, dt: number, next: NonNullable<ReturnType<typeof acting>>) => { if (t <= RISE_AT) return; if (t >= RISEN) return next(P, t, dt, me); lying.set(P); next(P, t, dt, me); const k = smooth(RISE_AT, RISEN, t); for (let j = 0; j < C.N; j++) P[j] = mix(lying[j]!, P[j]!, k); };
/** Reesa schreitet, die Laterne hoch, bleibt stehen, beugt sich und sieht einen an */
const COME = act({ hip: [0, 0, 0], spine: [0.02, 0, 0], chest: [0.02, -0.1, 0], head: [0.04, 0, 0], R: [-0.24, 0.1, 0.74], dR: [0, 0, 1], L: [0.2, -0.86, 0.2], dL: [0, -0.4, 0.9] }, [{ t: 0 }, { t: 6, R: [-0.24, 0.12, 0.74] }, { t: 8.8, R: [-0.26, 0.06, 0.72], head: [0.1, 0, 0] }, { t: 10, R: [-0.34, 0.34, 0.66], chest: [0.12, -0.08, 0], spine: [0.12, 0, 0], head: [0.24, 0, 0.03] }, { t: 11.6, head: [0.2, 0.02, 0.07], L: [0.12, -0.5, 0.72], dL: [0, 0.2, 1] }, { t: 13.2, L: [0.06, -0.34, 0.86], chest: [0.18, -0.02, 0] }, { t: 16.4, L: [0.05, -0.32, 0.88], head: [0.2, 0, 0.05] }]);
/** Mund zu den vier Sätzen, Lider und Blick; Zeiten wie im Drehbuch */
const SPEAK = (t: number) => { const on = (a: number, b: number) => smooth(a, a + 0.12, t) * smooth(b, b - 0.15, t), say = Math.max(on(9, 9.78), on(10.02, 10.9), on(11.15, 13.18), on(13.64, 15.25)); return { lids: blink(t, [6.6, 8.9, 10.98, 13.4], 0.05), smile: 0.34 + 0.24 * smooth(8.6, 9.4, t) * smooth(11.9, 10.9, t) - 0.14 * smooth(10.9, 11.6, t) + 0.12 * smooth(15, 15.6, t), talk: say * (0.18 + 0.5 * Math.abs(Math.sin(t * 9.2) * Math.sin(t * 5.7 + 0.6))), look: [0, -0.35 * smooth(9, 10, t)] as [number, number], tilt: 0.75, brows: 0.35 + 0.2 * smooth(9, 9.6, t) + 0.2 * say * Math.sin(t * 3) }; };
/** letzter Schritt vor dem Stand: Tempo nach vorn über die Zeit */
const WALK = line([0, 1.55], [3.9, 1.55], [4.9, 0.5], [5.35, 0]);
const RING: [number, number, number][] = [[-1.9, -2.9, 0.1], [-0.3, -3.3, 0.5], [1.5, -3.0, 0.3], [2.9, -1.5, 0.7], [-3.1, -1.1, 0.6], [3.5, 1.7, 0.9], [-2.6, 1.7, 1], [-1.8, 3, 1.2], [-1.0, -5, 0], [1.9, -5.3, 0.2]];
/** am Boden, wie im Spiel; die Zeit läuft im Clip weiter */ const FALLEN = (t: number) => ({ downed: true, anim: { clip: 'downed', t: 5 + t, dur: 0.7, seq: 1 } }) as never;
const RISE = acting(DOWN, (P, t) => { breathe(P, t, 2.4, 0.55); tremble(P, t, 0.8); })!;
/** Die Menge dahinter: Ort und Eigenart. Sie rückt nach und weicht vor dem Licht zurück. */
/** Wohin sie vor dem Licht weichen, wenn hinter ihnen Zaun oder Baum steht; sonst geradewegs nach außen */ const AWAY: Record<number, [number, number]> = { 0: [-4.9, -0.4] };
const CROWD: [number, number][] = [[-4.6, -3.4], [-3.4, 3.4], [-1.7, 4.4], [0.5, 4.9], [2.4, 4.2], [4.2, 2.8], [4.7, 0.4], [-4.9, 0.8], [-2.9, 6.1], [1.6, 6.4], [3.7, 5.6], [-4.9, 5], [-0.6, 6.9], [5.3, 4.6]];
export class RoadSet extends SetBase {
  private hero!: Puppet; private mate: Puppet | null = null; private lurk!: Puppet; private veyra: Puppet | null = null; private ring: Puppet[] = []; private crowd: Puppet[] = []; private lamp: THREE.Mesh | null = null; private e = new THREE.Vector3(); private o = new THREE.Vector3(); private seen = { x: 0, z: 0 };
  static *build(st: FilmStage, cast: FilmCast, film: FilmId): Steps<RoadSet> {
    // Boden wie in der Karte: Erde als Bett, darüber wächst von den Rändern Gras herein
    const s = new RoadSet(st), T = THEMES.woods, r = rng(19); st.mesh(st.land(ROADY, -9, 10, -56, 18, 26, 74, { c: '#91848a', lo: '#4a4048', vary: 0.1, surf: SURF.stone }), s.group, false); yield;
    const rim = (x: number, z: number) => Math.abs(x - bend(-z)) - 2.5 - 1.5 * noise3(x * 0.35 + 9, 3, z * 0.35, 8); st.mesh(st.land((x, z) => ROADY(x, z) + Math.max(-0.4, Math.min(0.035, rim(x, z) * 0.14)), -26, 26, -56, 18, 78, 100, { c: '#848c6c', lo: '#3c4434', top: '#7d8a66', topAmt: 0.35, vary: 0.12, surf: SURF.leaf }), s.group, false); yield;
    const k = kit(T, 7), g = k.g; for (const c of flags(r)) { const y = ROADY(c.x, c.z); g.add(slab(c.ring, 0.09, 0.035).move(c.x, y - 0.065 + r.range(0, 0.018), c.z), k.stone({ c: ['#b0a4ae', '#a3989f', '#b9afb2'][c.n % 3]!, lo: '#5e5864', topAmt: c.n % 4 ? 0 : 0.25, vary: 0.16 })); } st.mesh(g, s.group, false); yield;
    // Wald: dieselben Modelle wie am Kartenrand, je Modell ein Aufruf
    const kinds: [string, number, number][] = [['tree_pine', 0, 1.15], ['tree_pine', 1, 1.2], ['tree_dead', 0, 1.2], ['tree_twisted', 0, 1.2], ['bush', 0, 1.2], ['fern', 0, 1.1], ['fern', 1, 1.1], ['rock', 0, 1]], o = new THREE.Object3D(), spots: THREE.Matrix4[][] = kinds.map(() => []);
    for (let i = 0; i < 176; i++) { const u = r.range(-14, 52), side = i % 2 ? 1 : -1, low = i % 5 < 2, d = low ? HALF + r.range(0.5, 4.5) : HALF + 2.6 + r.next() ** 1.4 * 13, n = low ? 4 + (i % 4) : [0, 1, 0, 2, 1, 3][i % 6]!; const x = bend(u) + side * d, z = -u; if (z > 1 && z < 14 && Math.abs(x) < 6.5 && !low) continue; o.position.set(x, ROADY(x, z) - 0.1, z); o.rotation.y = r.range(0, TAU); o.scale.setScalar(kinds[n]![2] * r.range(0.75, 1.35)); o.updateMatrix(); spots[n]!.push(o.matrix.clone()); }
    // Nur was nah am Geschehen steht, wirft Schatten und zeigt jede Kleinigkeit; dahinter genügen die einfachen Fassungen.
    kinds.forEach(([kd, v], i) => { const g = propGeometry(kd, v, T); for (const [from, to, fine, cell] of [[0, 11, 0, 12], [11, 17, 0.12, 12], [17, 24, 0.2, 26], [24, 99, 0.45, 26]] as const) st.flock(fine ? propLod(g, fine, true) : g, s.group, spots[i]!.filter((q) => { const d = Math.hypot(q.elements[12]!, q.elements[14]!); return d >= from && d < to; }), cell, to <= 17); }); yield;
    for (const [kd, v, u, x, a, q] of [['gravestone', 0, 12, 7.4, -0.3, 1.2], ['candles', 0, 11.8, 8.2, 0, 1], ['fence', 0, 5, -5, 1.5, 1], ['fence', 0, 8.4, -4.6, 1.45, 1], ['fence', 0, -3.4, 4.8, 1.6, 1], ['fence', 0, 0, 5, 1.55, 1], ['lantern', 0, 10.6, -4.1, 0, 1], ['log', 0, 17, -0.6, 0.5, 1], ['banner_torn', 0, 18.4, 8.6, -0.2, 1], ['bones', 0, 16.6, 0.8, 0, 1], ['cart', 1, 28.2, 0.1, 1.25, 1], ['lantern', 0, 31.8, 7.6, -0.4, 1]] as const) s.prop(kd, v, x, ROADY(x, -u) - 0.02, -u, a, q, T); yield;
    const tuft = (bends: number) => { const grass = new Geo(9); for (let i = 0; i < 6; i++) { const a = i * 1.9; grass.add(blade(0.24 + (i % 3) * 0.09, 0.022, 0.75, bends).rotY(a).move(Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09), { c: '#7d8258', lo: '#33382a', surf: SURF.leaf, noAo: true, sway: 0.07, y0: 0, y1: 0.34 }); } return grass; }; const at: { x: number; y: number; z: number; r: number; s: number }[] = []; for (let i = 0; i < 900; i++) { const u = r.range(-14, 30), x = bend(u) + (i % 2 ? 1 : -1) * (HALF - 0.4 + r.next() ** 1.6 * 6); at.push({ x, y: ROADY(x, -u) - 0.03, z: -u, r: i, s: r.range(0.6, 1.5) }); } for (const far of [false, true]) st.spread(tuft(far ? 1 : 2), s.group, at.filter((q) => (Math.hypot(q.x, q.z) > 10) === far)); yield;
    const lantern = film === 'laterne';
    s.hero = s.puppet(yield* named(cast.hero.classId, 1, cast.hero.look), { tint: cast.hero.look.tint, soft: lantern ? 0.7 : 0, play: lantern ? (P, t, dt, me) => getUp(P, t, me, dt, RISE) : (P, t) => { const k = smooth(4.9, 5.7, t) * s.wake; P[C.head + 1]! += -0.55 * k; P[C.chest + 1]! += -0.16 * k; P[C.head]! += 0.06 * k; } });
    if (cast.mate) s.mate = s.puppet(yield* named(cast.mate.defId, 1, cast.mate.look), { soft: 0, ...(lantern ? {} : { play: (P: Float32Array, t: number) => { const g2 = smooth(1.2, 1.9, t) * smooth(3.4, 2.7, t), k = smooth(5.1, 5.9, t) * s.wake; P[C.head + 1]! += 0.5 * g2 - 0.62 * k; P[C.chest + 1]! += 0.1 * g2 - 0.2 * k; } }) });
    const lost = yield* named('lost', 0.65); s.lurk = s.puppet(lost, { soft: 0.8, play: acting(act(CREEP, [{ t: 0 }]), (P, t) => { breathe(P, t, 1.4, 0.4); P[C.head + 1]! += 0.5 * Math.sin(t * 1.1); }) });
    if (lantern) {
      const few = yield* named('lost', 0.3); RING.forEach(([, z], i) => s.ring.push(s.puppet(z < -4 ? few : lost, { soft: 0.8, play: acting(BURN, (P, t) => { breathe(P, t + i, 1.3, 0.4); tremble(P, t + i, 0.8); P[C.head + 2]! += 0.08 * Math.sin(t * 1.3 + i * 2); }) })));
      CROWD.forEach((_, i) => { const p = s.puppet(few, { soft: 0.6, scale: 0.94 + (i % 4) * 0.05, play: acting(CREEP_ON, (P, t) => { breathe(P, t + i, 1.2, 0.4); P[C.head + 2]! += 0.12 * Math.sin(t * 0.9 + i * 1.7); P[C.spine + 2]! += 0.06 * Math.sin(t * 0.7 + i); }) }); p.root.traverse((o) => { if (o.castShadow) o.visible = false; }); /* das Schattennetz; an und aus schaltet es sonst die Figur selbst */ s.crowd.push(p); }); yield;
      // Die Sperre aus der Mission: umgeworfene Wagen quer hinter dem Helden; ein weiterer liegt am Weg, den das Licht kommt
      for (const [kd, v, x, z, a, q] of [['cart', 1, -5.6, 8.4, 0.35, 1.15], ['cart', 0, -2.2, 9.6, 1.35, 1.15], ['cart', 1, 2.3, 9.4, -1.2, 1.15], ['cart', 1, 5.6, 8, -0.4, 1.15], ['fence', 0, 0.2, 8.6, 0, 1.1], ['banner_torn', 0, -4, 8.8, 0.1, 1.1], ['banner_torn', 0, 4.1, 8.7, -0.1, 1.1], ['cart', 1, -3.1, -7.4, 0.9, 1.1]] as const) s.prop(kd, v, x, ROADY(x, z) - 0.02, z, a, q, T); yield;
      s.lamp = new THREE.Mesh(st.own(lanternGeo().build()), st.mat); s.lamp.scale.setScalar(1.25); s.group.add(s.lamp); s.veyra = s.puppet(yield* named('npc_veyra', 0.95), { soft: 0.7, gait: { sway: 0.6, bob: 0.6, swing: 0.25, swingR: 0.02, stride: 0.75, lift: 0.6 }, play: acting(COME, (P, t) => breathe(P, t, 1.2, 0.25)), hands: (_t: number, _o: Hands) => {}, after: noLamp, mien: SPEAK, pace: line([0, 0], [4.3, 0], [4.5, 1.15], [8.6, 1.15], [9.3, 0]) });
    } return s;
  }
  private wake = 1;
  enter(cut: string) {
    const { hero, mate, lurk } = this; for (const p of this.cast) { p.reset(); p.root.visible = true; } lurk.root.visible = false;
    if (cut === '8') { let len = 0; for (let t = 0; t < 5.4; t += 1 / 60) len += WALK(t) / 60; this.seen = { x: 0, z: len }; this.wake = 1; hero.at(-0.05, 0, len, PI); mate?.at(0.99, 0, 0.99 + len + 0.12, PI); lurk.root.visible = true; lurk.at(-4.6, -1.8, -6.2, 0.7); this.st.reach(0, 1, 0, 9); }
    else { hero.at(0, 0, 0, PI); mate?.at(1.5, 0, 0.7, 1.9); this.st.reach(0, 1, -1, 6); this.ring.forEach((p, i) => { const [x, z] = RING[i]!; p.at(x, 0, z, Math.atan2(-x, -z)); }); this.crowd.forEach((p, i) => { const [x, z] = CROWD[i]!; p.at(x, 0, z, Math.atan2(-x, -z)); p.root.visible = cut !== 'L3'; }); if (this.veyra) { this.veyra.at(cut === 'L3' ? 0.1 : 0.62, 0, cut === 'L3' ? -1.75 : -7.2, 0); this.veyra.root.visible = cut !== 'L1'; } if (this.lamp) this.lamp.visible = cut !== 'L1'; if (cut === 'L3') { /* mit den Augen des Helden */ for (const p of this.ring) p.root.visible = false; hero.root.visible = false; if (mate) mate.root.visible = false; } }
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
    const T = cut === 'L1' ? t : cut === 'L2' ? t + 4.2 : t + 8.8; hero.tick(T, dt, T < RISEN ? FALLEN(T) : undefined); mate?.tick(T, dt, FALLEN(T));
    this.ring.forEach((p, i) => { if (!p.root.visible) return; const [x, z, d] = RING[i]!; if (cut === 'L1') { const k = 1 - 0.26 * smooth(0, 4.2, t); p.root.position.set(x * k, 0, z * k); p.tick(0.2 * Math.sin(t + i), dt); } else { const q = t - d * 0.9 - 0.2, k = 0.74 + 0.1 * smooth(0.6, 1.6, q); p.root.position.set(x * k, 0, z * k); p.tick(Math.max(0, q), dt, q > 0.9 ? { dead: true, deadT: 0.95 + (q - 0.9) * 0.75, kind: 'enemy', team: 'foes' } as never : undefined); if (q > 2.8) p.root.visible = false; } });
    this.crowd.forEach((p, i) => { if (!p.root.visible) return; const [x, z] = CROWD[i]!, k = cut === 'L1' ? 1 - 0.12 * smooth(0, 4.2, t) : 0.88 + 0.5 * smooth(0.5 + (i % 5) * 0.25, 4.6, t); let X = x * k, Z = z * k; const to = cut === 'L1' ? undefined : AWAY[i]; if (to) { const q = smooth(0.5 + (i % 5) * 0.25, 4.6, t); X = mix(x * 0.88, to[0], q); Z = mix(z * 0.88, to[1], q); } p.root.position.set(X, ROADY(X, Z), Z); p.tick(live + i, dt); });
    if (this.veyra && this.lamp && cut !== 'L1') { const v = this.veyra; v.tick(T, dt); v.fig.boneWorld(B.handR, e, 0, -0.07, 0.02); this.lamp.position.copy(e); this.lamp.position.y += 0.03; this.lamp.rotation.set(0.1 * Math.sin(live * 1.9), 0, 0.12 * Math.sin(live * 1.5 + 1)); this.o.copy(e).y -= 0.27; const on = cut === 'L2' ? smooth(0, 0.7, t) : 1, w = 0.94 + 0.06 * Math.sin(live * 2.7); st.lights.set(8, this.o.x, this.o.y, this.o.z, mix(3.2, 0.75, cut === 'L3' ? 1 : smooth(1.5, 4.6, t)), '#ffd07a', on * w); st.lampB.color.set('#ffc76e'); st.lampB.distance = 16; st.lampB.position.copy(this.o); st.lampB.position.z += cut === 'L3' ? 0.25 : 0.1; st.lampB.intensity = cut === 'L3' ? 5 * w : 60 * on * w; }
    st.lampA.intensity *= cut === 'L3' ? 0.4 : 1; void B;
  }
}
