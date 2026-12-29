/** Filme der Frostkrone: der verschneite Pass mit Feuerschalen, Linns Schlitten und der Burg am Ende des Wegs. Der Weg steigt nach −z an. */
import * as THREE from 'three';
import type { FilmCast, FilmId } from '../../../contracts/film';
import type { FigureLook } from '../../../contracts/sim';
import { noise3 } from '../../core/noise';
import '../../environment/objects/models'; // Feuerschale
import { THEMES } from '../../environment/theme';
import { SURF, type Paint } from '../../geo/Geo';
import { box, lathe } from '../../geo/Part';
import { B } from '../../figures/core/rig';
import { C } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { propGeometry } from '../../props';
import { mound } from '../../props/frost';
import { FROST_DAY, FROST_NIGHT } from '../moods';
import type { Puppet, Role } from '../puppet';
import type { FilmStage } from '../stage';
import { kit, mix, named, PI, rng, SetBase, smooth, TAU, type Shot } from './common';
import { lanternGeo } from './dark';

const T = THEMES.frostcrown, SNOW: Paint = { c: '#e6edf6', lo: '#9aa9ca', vary: 0.03, surf: SURF.leaf, vivid: true };
/** Höhe des Geländes: der Weg in der Mitte, links und rechts Schneewände, hinten der Burgberg */
const passAt = (x: number, z: number) => { const up = 5.2 * smooth(8, -46, z), side = smooth(3.4, 8.5, Math.abs(x)); return up + side * (1.6 + 2.4 * noise3(x * 0.12, 1, z * 0.12, 5)) + (noise3(x * 0.7, 2, z * 0.7, 6) - 0.5) * 0.16 * smooth(0.6, 2, Math.abs(x)); };
/** Feuerschalen den Weg hinauf */
const BOWLS: [number, number][] = [[-2.7, 5], [2.7, 1], [-2.7, -4], [2.3, -11.4], [-2.8, -16], [2.8, -20], [-2.8, -26], [2.8, -31], [-2.6, -37], [2.6, -40]];
/** Schlitten und Edda; die Schale neben dem Schlitten ist die vierte */ const SLED: [number, number] = [-0.7, -12.4], NURSE: [number, number] = [1.7, -15.6];
const WALK = 0.95;

export class PassSet extends SetBase {
  private party: Puppet[] = []; private nurse!: Puppet; private flames: THREE.Mesh[] = []; private windows!: THREE.Mesh; private lamp!: THREE.Mesh; private e = new THREE.Vector3(); private bow = 0; private rise = 0;
  static *build(st: FilmStage, cast: FilmCast, film: FilmId): Steps<PassSet> {
    const s = new PassSet(st), r = rng(31), k = kit(T, 13), g = k.g; st.mesh(st.land(passAt, -30, 30, -62, 22, 58, 78, SNOW), s.group, false); yield;
    // Trittspur und Steine am Weg
    for (let i = 0; i < 60; i++) { const z = 18 - i * 1.02, x = (i % 2 ? 0.55 : -0.5) + r.range(-0.12, 0.12), y = passAt(x, z); g.add(box(0.9, 0.08, 0.7, 0.03).rough(0.03, 2, i).rotY(r.range(-0.4, 0.4)).move(x, y - 0.045, z), k.stone({ topAmt: 0.5 })); }
    for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, z = r.range(-44, 14), x = side * r.range(3.5, 6.5), q = r.range(0.4, 1.1); g.add(mound(q * 1.4, q * 0.7, q, i, { lee: 0.2 }).rotY(r.range(0, TAU)).move(x, passAt(x, z) - 0.1, z), SNOW); } st.mesh(g, s.group); yield;
    s.castle(); yield;
    for (const [kd, v, x, z, a, q] of [['tree_pine', 0, -7.5, 4, 0, 1.4], ['tree_pine', 1, 8, 0, 1, 1.5], ['tree_pine', 0, -8.6, -9, 2, 1.5], ['tree_pine', 1, 8.4, -14, 0, 1.5], ['tree_dead', 0, 6.4, 7, 1, 1.2], ['ice_spire', 0, -5.4, -12, 0, 1.1], ['ice_spire', 1, 5.6, -6, 0.5, 1], ['ice_spire', 2, 5.2, -22, 1, 1.3], ['firewood', 0, 3.7, -14.2, 0.4, 1], ['snow_drift', 0, -3.4, -8.6, 0.5, 1.2], ['snow_drift', 1, 2.4, -5.4, 1.2, 1.1], ['banner_torn', 0, -4, -30, 0.2, 1.3], ['banner_torn', 1, 4.1, -34, -0.2, 1.3]] as const) { s.prop(kd, v, x, passAt(x, z) - 0.06, z, a, q, T); yield; }
    s.prop('sledge', 0, SLED[0], passAt(...SLED) - 0.02, SLED[1], 0.75, 1.25, T); yield;
    if (film === 'f_close') { const x = 1.95, z = -13.2, y = passAt(x, z); s.prop('sled', 0, x, y, z, 1.25, 1.2, T); s.prop('crate', 0, x + 0.3, y + 0.55, z + 0.1, 1.35, 0.5, T); s.prop('crate', 1, x - 0.4, y + 0.55, z - 0.12, 0.9, 0.42, T); yield; } // Linns kleiner Schlitten mit ihren Sachen ist angekommen
    const f = kit(T, 3); for (let i = 0; i < 6; i++) { const a = i * 2.4, d = i ? 0.2 : 0; f.flame(Math.sin(a) * d, 0, Math.cos(a) * d, i ? 0.28 : 0.46, i % 2 ? '#ff9a34' : '#ffc258'); } f.sparks(6, 0, 0.3, 0, { r: 0.24, h: 1.8, s: 0.02 }); const fire = st.own(f.g.build());
    for (const [x, z] of BOWLS) { const y = passAt(x, z); s.prop('i_firebowl', 0, x, y, z, x, 1, T); const m = new THREE.Mesh(fire, st.mat); m.position.set(x, y + 0.95, z); m.rotation.y = z; s.group.add(m); s.flames.push(m); } void propGeometry; yield;
    yield* s.people(cast, film === 'f_open'); s.lamp = new THREE.Mesh(st.own(lanternGeo().build()), st.mat); s.lamp.scale.setScalar(1.25); s.group.add(s.lamp); return s;
  }
  /** Die Frostkrone: Mauer, Tor und Türme wie Zacken einer Krone; die Fenster sind ein eigenes Netz, damit sie angehen können */
  private castle() {
    const k = kit(T, 7), g = k.g, w = kit(T, 8), wall = k.stone({ topAmt: 0.8 }), roof: Paint = { ...SNOW, c: '#d6e1f0' }, Z = -52, Y = passAt(0, -46) - 0.4, lit = w.glow('#ffb84e', 1, { flicker: true });
    k.masonry(34, 5.4, 1.6, wall, { z: Z, y: Y, bh: 0.7, bw: 1.4, hole: (x, y) => Math.abs(x) < 2 && y < 3.4 }); for (let i = 0; i < 17; i++) g.add(box(1, 0.9, 1.7, 0.05).move(-16 + i * 2, Y + 5.4, Z), wall);
    const tower = (x: number, z: number, R: number, h: number) => { g.add(lathe([[R * 1.15, 0], [R, 1], [R * 0.92, h], [R * 1.2, h + 0.6], [R * 1.2, h + 1.6]], 9).move(x, Y, z), wall); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.add(box(R * 0.5, 2.2, 0.4).taper(0, 2.2, 1, 0.1).rotY(a).move(x + Math.sin(a) * R * 1.1, Y + h + 1.5, z + Math.cos(a) * R * 1.1), roof); } g.add(lathe([[R * 1.05, 0], [R * 0.4, R * 1.5], [0.05, R * 3]], 9).move(x, Y + h + 1.4, z), roof); for (let i = 0; i < Math.floor(h / 3); i++) w.g.add(box(0.55, 1.2, 0.2).move(x + (i % 2 ? 0.4 : -0.4) * R * 0.6, Y + 2 + i * 3, z + R * 0.98), lit); };
    tower(-15, Z, 2.6, 9); tower(15, Z, 2.6, 9); tower(-6.4, Z - 4, 2.2, 13); tower(6.4, Z - 4, 2.2, 13); tower(0, Z - 9, 3.2, 19); tower(-11, Z - 8, 1.9, 15); tower(11, Z - 8, 1.9, 15);
    for (const x of [-2.9, 2.9]) w.g.add(box(0.5, 0.9, 0.3).move(x, Y + 2.6, Z + 0.95), lit); this.st.mesh(g, this.group, false); this.windows = this.st.mesh(w.g, this.group, false);
  }
  private *people(cast: FilmCast, climb: boolean): Steps {
    const role: Role = { soft: 0.3, scale: 2.1, play: (P, t) => { P[C.R]! -= 0.34; P[C.R + 1]! -= 0.1; /* Laterne weit neben dem Gesicht */ P[C.L]! += 0.06; P[C.L + 1]! += 0.05; P[C.L + 2]! += 0.3; /* Decke frei vor dem Rock, sonst sticht er hindurch */ P[C.head]! += 0.5 * this.bow; P[C.chest]! += 0.16 * this.bow; P[C.hip + 1]! -= 0.1 * this.bow; P[C.head + 1]! += 0.5 * (1 - this.rise) + 0.06 * Math.sin(t * 0.7); P[C.head]! -= 0.12 * this.rise; } };
    this.nurse = this.puppet(yield* named('frost_nurse', 0.9), role); yield; if (!climb) return; // im Abschluss stehen die Helden hinter der Kamera
    const all: { id: string; look: FigureLook }[] = [{ id: cast.hero.classId, look: cast.hero.look }, ...(cast.mate ? [{ id: cast.mate.defId, look: cast.mate.look }] : []), ...(cast.more ?? []).map((m) => ({ id: m.classId, look: m.look }))].slice(0, 4);
    for (const [i, m] of all.entries()) { this.party.push(this.puppet(yield* named(m.id, 0.9, m.look), { tint: m.look.tint, soft: 0, play: (P, t) => { P[C.spine]! += 0.14; P[C.head]! += 0.08 - 0.22 * smooth(3.4, 5, t); P[C.head + 1]! += 0.12 * Math.sin(t * 0.8 + i * 2); } })); yield; }
  }
  enter(cut: string) {
    const { st, nurse } = this; for (const p of this.cast) p.reset(); for (const p of this.party) p.root.visible = cut === 'p1'; nurse.root.visible = cut === 'p3' || cut === 'p4'; nurse.at(NURSE[0], passAt(...NURSE), NURSE[1], 0.1);
    if (cut === 'p1') st.reach(0, 1.4, 4, 9); else if (cut === 'p5') st.reach(0, 2, -6, 15); else st.reach(0.4, 3, -13, 6.5); this.lamp.visible = cut === 'p4'; this.lamp.position.set(SLED[0] - 0.5, passAt(...SLED) + 1.44, SLED[1] - 0.52); /* auf dem Sitz */
  }
  update({ cut, t, dt, live }: Shot) {
    const { st, e, nurse } = this, close = cut === 'p4' || cut === 'p5', day = cut === 'p5' ? smooth(2.6, 6.4, t) : 0, puls = 0.92 + 0.08 * Math.sin(live * 7.1) * Math.sin(live * 3.3); st.mood(FROST_NIGHT, FROST_DAY, day); if (cut === 'p4' || cut === 'p5') st.flakes.set({ ...FROST_NIGHT.drift!, vel: [0.5, -0.7, 0.3], k: 0.8 * (1 - day), n: 0.5 });
    // Welche Feuer brennen: im Auftakt nur das am Schlitten, bis es erlischt; im Abschluss eins nach dem anderen
    this.flames.forEach((m, i) => { const k = cut === 'p5' ? smooth(0.4 + i * 0.36, 0.9 + i * 0.36, t) : i === 3 && cut === 'p2' ? 1 - smooth(2, 2.7, t) : 0, w = i === 3 && cut === 'p2' ? 1 + 0.25 * Math.sin(live * 13) * smooth(0.8, 2, t) : 1; m.visible = k > 0.02; m.scale.set(k * w, k * puls * w, k * w); if (i < 10) st.lights.set(i, m.position.x, m.position.y + 0.45, m.position.z, 1.5, '#ffb04a', 0.5 * k * puls); });
    this.windows.visible = close && cut === 'p5' && t > 3; if (this.windows.visible) for (let i = 0; i < 5; i++) st.lights.set(12 + i, [-15, -6.4, 0, 6.4, 15][i]!, passAt(0, -46) + [7, 9, 14, 9, 7][i]!, -49, 5, '#ffb84e', 0.6 * smooth(3 + i * 0.25, 3.8 + i * 0.25, t));
    st.lampA.color.set('#ffb35c'); st.lampB.color.set('#ffb35c'); st.lampA.intensity = st.lampB.intensity = 0;
    if (cut === 'p1') { this.party.forEach((p, i) => { const x = (i % 2 ? 0.95 : -0.35) + (i > 1 ? 0.2 : 0), z = 9.6 + (i >> 1) * 1.9 + (i % 2) * 0.7 - WALK * t; p.root.rotation.y = PI; p.root.position.set(x, passAt(x, z), z); p.tick(t, dt); }); }
    else if (cut === 'p2') { const k = 1 - smooth(2, 2.7, t), [x, z] = BOWLS[3]!; st.lampA.position.set(x - 0.2, passAt(x, z) + 1.9, z - 0.3); st.lampA.distance = 11; st.lampA.intensity = 34 * k * puls; /* danach nähert sich von hinten ein anderes Licht */ st.lampB.position.set(1.4, passAt(...NURSE) + 3.4, -17.5); st.lampB.distance = 12; st.lampB.intensity = 30 * smooth(3, 4.8, t); }
    else if (cut === 'p3' || cut === 'p4') {
      this.rise = cut === 'p3' ? smooth(1.6, 3.8, t) : 1 - smooth(0.6, 2.6, t); this.bow = cut === 'p4' ? smooth(0.6, 3, t) : 0; nurse.root.rotation.y = cut === 'p3' ? mix(-1.6, -0.34, smooth(0.8, 3.2, t)) /* über links: sonst zieht die Laterne vor dem Gesicht vorbei */ : -0.34; nurse.tick(live, dt, { boss: { phase: 1 } } as never); nurse.fig.boneWorld(nurse.fig.model.rig.id('x_lampe'), e, 0, 0, 0);
      const fade = cut === 'p4' ? 1 - 0.75 * smooth(3, 6.4, t) : 1; st.lampA.position.set(e.x, e.y, e.z + 0.5); st.lampA.distance = 13; st.lampA.intensity = 46 * puls * fade; st.lights.set(18, e.x, e.y, e.z, 2.4, '#ffb04a', 0.55 * puls * fade);
      if (cut === 'p4') { const L = this.lamp.position, on = smooth(2.6, 4.6, t); st.lights.set(19, L.x, L.y - 0.29, L.z, 0.9, '#ffc860', on * puls); st.lampB.position.set(L.x + 0.3, L.y, L.z + 0.8); st.lampB.distance = 7; st.lampB.intensity = 9 * on * puls; /* ein Funke wandert aus der großen in die kleine Laterne */ const q = smooth(2.2, 4.4, t); if (q > 0 && q < 1) { e.lerp(this.lamp.position, q); e.y += 0.7 * Math.sin(q * PI); st.lights.set(20, e.x, e.y, e.z, 0.5, '#ffd27a', 0.9); } }
    } void B;
  }
}
/** Blick vom Hof auf den Pass: weißer Berg mit der Burg, davor Schneefelder bis an die Mauer. `melt(k)`: 0 = verschneit, 1 = getaut */
export function frostView(st: FilmStage): { root: THREE.Group; melt(k: number, live: number): void } {
  const root = new THREE.Group(), k = kit(T, 21), g = k.g, r = rng(9), X = -26, Z = -92, wall = k.stone({ c: '#a3aec4', topAmt: 0.6 });
  g.add(lathe([[52, -22], [30, -3], [17, 7], [9.5, 14], [5.6, 16.6], [0.001, 17.2]], 11, 0.1).rough(3.4, 0.085, 5).move(X, 0, Z), { ...SNOW, noAo: true }); for (const [x, z, R, h] of [[-48, -104, 24, 12], [-2, -112, 26, 10]] as const) g.add(lathe([[R * 1.6, -22], [R * 0.66, h * 0.3], [R * 0.24, h * 0.84], [0.001, h]], 9, 0.1).rough(3, 0.1, x).move(x, 0, z), { ...SNOW, noAo: true });
  for (const [x, w, h] of [[0, 1.5, 9], [-2.9, 1.1, 6.4], [2.9, 1.1, 6.4], [-5, 0.9, 4.4], [5, 0.9, 4.4]] as const) { g.add(lathe([[w * 1.1, 0], [w, h * 0.7], [w * 1.2, h * 0.76], [w * 0.4, h * 0.94], [0.04, h * 1.2]], 8).move(X + x, 16.4, Z + 2), wall); } g.add(box(11, 3, 2).move(X, 16.2, Z + 2.4), wall); st.mesh(g, root, false);
  const fields: THREE.Mesh[] = []; for (let i = 0; i < 9; i++) { const q = kit(T, 40 + i), R = r.range(2.2, 4.6), x = -11 + (i % 5) * 4.6 + r.range(-1, 1), z = -16.6 - Math.floor(i / 5) * 5 - r.range(0, 2); q.g.add(mound(R, 0.5, R * 0.6, i, { sides: 18, lee: 0.15 }), SNOW); const m = st.mesh(q.g, root, false); m.position.set(x, -0.12 - 7 * smooth(-19, -44, z), z); m.rotation.y = r.range(-0.5, 0.5); fields.push(m); }
  return { root, melt(q, live) { fields.forEach((m, i) => { const k = Math.max(0.001, 1 - q * (0.8 + (i % 3) * 0.12)); m.scale.set(0.35 + 0.65 * k, k, 0.35 + 0.65 * k); m.visible = k > 0.03; }); /* Schneetreiben um den Gipfel */ const s = 1 - q; for (let i = 0; i < 6; i++) { const a = live * (0.12 + i * 0.02) + i * 1.05; st.lights.set(i, X + Math.sin(a) * 13, 20 + Math.sin(i * 2.1) * 4, Z + 8 + Math.cos(a) * 5, 13, '#dfe9ff', 0.16 * s); } } };
}
