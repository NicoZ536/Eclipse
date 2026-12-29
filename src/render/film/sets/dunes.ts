/** Ende des Wüstenkapitels: der Fuß des Leuchtturms, davor der Lampenweg durch die Dünen. Der Turm steht bei −z, der Weg führt nach +z. */
import * as THREE from 'three';
import type { FilmCast } from '../../../contracts/film';
import type { FigureLook } from '../../../contracts/sim';
import { noise3 } from '../../core/noise';
import '../../environment/beam'; // Linse des Turms
import { THEMES } from '../../environment/theme';
import { SURF, type Paint } from '../../geo/Geo';
import { box } from '../../geo/Part';
import { C } from '../../figures/anim/pose';
import { B } from '../../figures/core/rig';
import type { Steps } from '../../figures/core/tables';
import { PropDefs } from '../../props/kit';
import '../../props/parts/plan_desert';
import { LENS_Y } from '../../props/towerLens';
import { SANDS_DAWN, SANDS_NIGHT } from '../moods';
import type { Puppet } from '../puppet';
import type { FilmStage } from '../stage';
import { kit, mix, named, PI, rng, SetBase, smooth, type Shot } from './common';

const T = THEMES.lightsands, SAND: Paint = { c: '#dab77a', lo: '#8a6250', vary: 0.04, surf: SURF.leaf, vivid: true };
/** Gelände: in der Mitte der Weg, links und rechts Dünen, je weiter weg, desto höher */
const duneAt = (x: number, z: number) => { const side = smooth(3.2, 12, Math.abs(x)), back = smooth(-9, -30, z); return side * (0.5 + 2.8 * noise3(x * 0.07, 1, z * 0.09, 5)) + back * 2.2 + (noise3(x * 0.5, 2, z * 0.8, 6) - 0.5) * 0.14; };
/** Lampen am Weg, vom Turm weg */
const LAMPS: [number, number][] = [[-2.5, 3], [2.5, 7], [-2.5, 11.4], [2.6, 16], [-2.6, 21], [2.6, 26], [-2.8, 31], [2.8, 36], [-2.8, 41]];
const TOWER: [number, number] = [-0.6, -9.6], NESRIN: [number, number] = [0, -3.4], TARIK: [number, number] = [1.6, 10.6];

export class DuneSet extends SetBase {
  private party: Puppet[] = []; private nesrin!: Puppet; private tarik!: Puppet; private lamps: { lit: THREE.Mesh; dark: THREE.Mesh; at: [number, number, number] }[] = []; private lens!: THREE.Mesh; private bow = 0;
  static *build(st: FilmStage, cast: FilmCast): Steps<DuneSet> {
    const s = new DuneSet(st), r = rng(17), k = kit(T, 9), g = k.g; st.mesh(st.land(duneAt, -34, 34, -40, 50, 60, 78, SAND), s.group, false); yield;
    // Versandete Platten des alten Wegs
    for (let i = 0; i < 70; i++) { const z = -5 + i * 0.72, x = r.range(-1.5, 1.5), y = duneAt(x, z); if (r.next() < 0.25) continue; g.add(box(r.range(0.8, 1.3), 0.1, r.range(0.5, 0.8), 0.03).rough(0.03, 2, i).rotY(r.range(-0.3, 0.3)).move(x, y - 0.03, z), k.stone({ topAmt: 0.5 })); } st.mesh(g, s.group); yield;
    s.prop('lighthouse', 0, TOWER[0], duneAt(...TOWER) - 0.1, TOWER[1], 0, 1, T); yield; s.lens = s.prop('i_tower_lens', 0, TOWER[0], duneAt(...TOWER) + LENS_Y - 0.1, TOWER[1], 0, 1, T); yield;
    for (const [kd, v, x, z, a, q] of [['wind_stone', 0, -7, -2, 0.4, 1.2], ['wind_stone', 1, 7.4, 1, 1.2, 1.1], ['dune_tent', 0, 6.4, 11.6, -0.9, 1.1], ['dead_palm', 0, -6.4, 8, 0, 1.2], ['dead_palm', 1, 8.6, 19, 1, 1.1], ['blind_mirror', 0, 4.4, -4.6, -0.7, 1.3], ['blind_mirror', 0, -5, -5.4, 0.8, 1.3], ['urn', 0, 3, 10, 0, 1], ['crate', 0, 2.75, 11.3, 0.4, 0.8], ['crate', 1, 2.5, 10.1, 0.9, 0.6]] as const) { s.prop(kd, v, x, duneAt(x, z) - 0.05, z, a, q, T); yield; }
    // Jede Lampe steht zweimal da, einmal dunkel und einmal brennend
    const off = kit(T, 3); off.glow = () => ({ c: '#5d5140', lo: '#3a3230', vary: 0.1, edge: 0.3 }); PropDefs.brass_lamp!.build(off, 0); const cold = st.own(off.g.build());
    for (const [x, z] of LAMPS) { const y = duneAt(x, z), lit = s.prop('brass_lamp', 0, x, y, z, x, 1.15, T), dark = new THREE.Mesh(cold, st.mat); dark.position.copy(lit.position); dark.rotation.copy(lit.rotation); dark.scale.copy(lit.scale); dark.castShadow = dark.receiveShadow = true; s.group.add(dark); s.lamps.push({ lit, dark, at: [x + 0.575 * Math.cos(x), y + 1.85, z - 0.575 * Math.sin(x)] }); } yield;
    s.nesrin = s.puppet(yield* named('light_keeper', 0.9), { soft: 0.3, scale: 1.7, play: (P, t) => { P[C.head]! += 0.34 * s.bow; P[C.chest]! += 0.2 * s.bow; P[C.head + 1]! += 0.05 * Math.sin(t * 0.7); } }); yield;
    s.tarik = s.puppet(yield* named('npc_tarik', 0.9), { soft: 0.2, play: (P, t) => { P[C.head + 1]! += 0.4 * smooth(2.6, 3.8, t) + 0.05 * Math.sin(t); P[C.spine]! += 0.1 * (1 - smooth(1.4, 2.8, t)); } }); yield;
    const all: { id: string; look: FigureLook }[] = [{ id: cast.hero.classId, look: cast.hero.look }, ...(cast.mate ? [{ id: cast.mate.defId, look: cast.mate.look }] : []), ...(cast.more ?? []).map((m) => ({ id: m.classId, look: m.look }))].slice(0, 4);
    for (const [i, m] of all.entries()) { s.party.push(s.puppet(yield* named(m.id, 0.9, m.look), { tint: m.look.tint, soft: 0, ease: true, play: (P, t) => { P[C.head]! -= 0.16; P[C.head + 1]! += 0.05 * Math.sin(t * 0.8 + i * 2); } })); yield; } void B; return s;
  }
  enter(cut: string) {
    const { st, nesrin, tarik } = this; for (const p of this.cast) p.reset(); nesrin.root.visible = cut !== 'l2'; tarik.root.visible = cut === 'l3'; for (const p of this.party) p.root.visible = cut === 'l1';
    nesrin.at(NESRIN[0], duneAt(...NESRIN), NESRIN[1], 0.1); tarik.at(TARIK[0], duneAt(...TARIK), TARIK[1], 0.5); // sie blickt den Weg hinunter, er zum Lager
    this.party.forEach((p, i) => { const x = [-1.5, 2.7, -2.6, 3.5][i]!, z = [0, -0.9, 0.9, -1.9][i]!; p.at(x, duneAt(x, z), z, Math.atan2(NESRIN[0] - x, NESRIN[1] - z)); }); // rechts neben ihr, nicht davor: Die Kamera schaut von dort herüber
    if (cut === 'l1') st.reach(0, 1.8, -3, 7); else if (cut === 'l2') st.reach(0, 1, 14, 15); else st.reach(0.6, 2, 8, 9);
  }
  update({ cut, t, dt, live }: Shot) {
    const { st, nesrin, tarik } = this, day = cut === 'l3' ? smooth(2, 6, t) : 0, pulse = 0.94 + 0.06 * Math.sin(live * 6.7) * Math.sin(live * 3.1); st.mood(SANDS_NIGHT, SANDS_DAWN, day);
    // Eine Lampe nach der anderen, vom Turm weg; danach bleiben sie an
    this.lamps.forEach(({ lit, dark, at }, i) => { const k = cut === 'l2' ? smooth(0.5 + i * 0.62, 0.9 + i * 0.62, t) : cut === 'l3' ? 1 : 0; lit.visible = k > 0.1; dark.visible = !lit.visible; st.lights.set(i, ...at, 1.4, '#ffc05a', (0.6 * k + 0.7 * k * (1 - k) * 4) * pulse); }); // beim Angehen kurz heller
    this.lens.rotation.y = live * 0.35; st.lights.set(12, TOWER[0], LENS_Y + 0.4, TOWER[1], 3.4, '#ffe9b0', 0.8);
    st.lampA.color.set('#ffdca0'); st.lampB.color.set('#ffb95c'); st.lampA.intensity = st.lampB.intensity = 0;
    if (cut === 'l1') {
      this.bow = smooth(4.2, 5.6, t) * (1 - 0.7 * smooth(6.8, 8, t)); const step = smooth(0, 2.4, t), z = mix(NESRIN[1] - 2.4, NESRIN[1], step); nesrin.root.position.set(NESRIN[0], duneAt(NESRIN[0], z), z); nesrin.tick(live, dt, { boss: { phase: 1 } } as never); for (const p of this.party) p.tick(live, dt);
      st.lampA.position.set(1.6, 4.4, -1.4); st.lampA.distance = 13; st.lampA.intensity = 34; st.lampB.position.set(-2.6, 2.6, 2.2); st.lampB.distance = 10; st.lampB.intensity = 14 * pulse;
    } else if (cut === 'l2') { const i = Math.min(LAMPS.length - 1, Math.max(0, Math.floor((t - 0.6) / 0.62))), [x, z] = LAMPS[i]!; st.lampA.position.set(x, duneAt(x, z) + 2, z); st.lampA.distance = 12; st.lampA.intensity = 22 * smooth(0.5, 1.2, t) * pulse; st.lampB.position.set(-2.2, 2, 3.4); st.lampB.distance = 9; st.lampB.intensity = 16 * smooth(0.5, 1.2, t) * pulse; }
    else { this.bow = 0; nesrin.tick(live, dt, { boss: { phase: 1 } } as never); tarik.tick(live, dt); st.lampA.position.set(TARIK[0] + 1, 2.6, TARIK[1] + 1.8); st.lampA.distance = 9; st.lampA.intensity = 22; st.lampB.position.set(-1.6, 2, 9); st.lampB.distance = 9; st.lampB.intensity = 12 * pulse; }
  }
}
