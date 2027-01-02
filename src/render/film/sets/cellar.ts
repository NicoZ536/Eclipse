/** Abschluss der Unterstadt: die große Kellertür. Innen (+z) warten die Leute im Kerzenlicht, außen (−z) steigt eine Treppe in den Morgen über Valtheris. */
import * as THREE from 'three';
import { THEMES } from '../../environment/theme';
import { SURF } from '../../geo/Geo';
import { box, lathe } from '../../geo/Part';
import { C } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { breathe } from '../act';
import { CELLAR_DAY, CELLAR_NIGHT } from '../moods';
import type { Puppet, Role } from '../puppet';
import type { FilmStage } from '../stage';
import { kit, mix, named, PI, rng, SetBase, smooth, type Shot } from './common';

const T = THEMES.undercity, V = THEMES.valtheris;
/** halbe Breite und Höhe des Türlochs */ const HALF = 1.75, HIGH = 3.7;
/** Die Treppe nach oben: beginnt vor der Tür, so viele Stufen, so tief und hoch */ const STEP = { from: -1.6, n: 14, d: 0.62, h: 0.2 };
const climb = (z: number) => (z > STEP.from ? 0 : Math.min(STEP.n, (STEP.from - z) / STEP.d) * STEP.h);
/** Wer wo wartet: x, z; der Letzte ist Greta. `kid` geht zwischen den Ersten */
const CROWD: [who: string, x: number, z: number, lag: number][] = [['npc_woodcutter_cellar', -0.75, 2.3, 0], ['npc_kid_cellar', 0.05, 2.1, 0.1], ['npc_woodcutter_cellar1', 0.85, 2.5, 0.2], ['npc_woodcutter_cellar2', -1.5, 3.7, 1.1], ['npc_woodcutter_cellar', 0.2, 3.9, 1.3], ['npc_woodcutter_cellar1', 1.6, 4, 1.5], ['npc_greta', -0.6, 5.2, 2.3]];
const PACE = 0.92;

export class CellarSet extends SetBase {
  private folk: Puppet[] = []; private osric!: Puppet; private leaves: THREE.Group[] = []; private glare!: THREE.Mesh; private inside = new THREE.Group(); private outside = new THREE.Group(); private away = 0; private look = 0;
  static *build(st: FilmStage): Steps<CellarSet> {
    const s = new CellarSet(st), r = rng(17), k = kit(T, 23), g = k.g, stone = k.stone({ topAmt: 0 }); s.group.add(s.inside, s.outside);
    // Halle: Boden aus Platten, die Wand mit dem Türloch, zwei Pfeiler
    for (let i = 0; i < 11; i++) for (let j = 0; j < 10; j++) g.add(box(1.36, 0.12, 1.36, 0.03).move((i - 5) * 1.4 + r.range(-0.02, 0.02), -0.12 + r.range(-0.015, 0.015), j * 1.4 - 0.4), stone);
    k.masonry(15.4, 6.4, 1.1, stone, { z: 0, y: 0, bh: 0.62, bw: 1.2, hole: (x, y) => Math.abs(x) < HALF + 0.1 && y < HIGH });
    // Seitenwände: Im breiten Bild endete die Halle sonst frei vor dem Himmel
    for (const x of [-1, 1]) k.masonry(10, 6.4, 0.8, stone, { x: x * 7.5, z: 5.2, ry: (-x * PI) / 2, bh: 0.62, bw: 1.6 });
    for (const x of [-1, 1]) { g.add(box(0.5, HIGH + 0.3, 1.4, 0.06).move(x * (HALF + 0.25), 0, 0), stone); g.add(lathe([[0.5, 0], [0.42, 0.3], [0.36, 4.6], [0.5, 5]], 9).move(x * 4.1, 0, 1.5), stone); } g.add(box(HALF * 2 + 1.4, 0.7, 1.4, 0.08).move(0, HIGH, 0), stone); st.mesh(g, s.inside); yield;
    // Zwei Flügel mit Bändern aus Messing; der Drehpunkt sitzt am Rahmen
    for (const side of [-1, 1]) { const q = kit(T, 5), leaf = new THREE.Group(), wood = q.wood({ c: '#7a5434', lo: '#3e2818' }), brass = q.metal({ c: '#c79a4c' }); for (let i = 0; i < 4; i++) q.g.add(box(HALF / 4 - 0.02, HIGH, 0.2, 0.02).move(-side * (HALF / 8 + (i * HALF) / 4), 0, 0), wood); for (const y of [0.5, 1.8, 3.1]) q.g.add(box(HALF * 0.94, 0.17, 0.27, 0.03).move((-side * HALF) / 2, y, 0), brass); q.g.add(lathe([[0.16, 0], [0.12, 0.05], [0.04, 0.09]], 10).rotX(PI / 2).move(-side * (HALF - 0.24), 1.35, 0.13), brass); st.mesh(q.g, leaf); leaf.position.set(side * HALF, 0, 0); s.group.add(leaf); s.leaves.push(leaf); } yield;
    for (const [kd, v, x, z, a, q] of [['candle_wall', 0, -3.2, 0.9, 0, 1.1], ['candle_wall', 1, 3.2, 0.9, 0, 1.1], ['chalk_wall', 0, -5.3, 1.2, 0.3, 1.1], ['chalk_wall', 1, 5.4, 1.2, -0.3, 1.1], ['barrel', 0, 4.7, 3, 0, 1], ['sacks', 0, -4.8, 3.2, 0.5, 1]] as const) { s.prop(kd, v, x, 0, z, a, q, T, s.inside); yield; }
    // Draußen: Stufen zwischen Mauern, oben die Straße und die Ruinen im Morgenlicht
    const o = kit(V, 9), og = o.g, step = o.stone({ topAmt: 0.15 }); for (let i = 0; i < STEP.n; i++) og.add(box(4.6, 0.6, STEP.d + 0.06, 0.03).rough(0.012, 2, i).move(0, (i + 1) * STEP.h - 0.6, STEP.from - (i + 0.5) * STEP.d), step); og.add(box(4.6, 0.3, 1.9, 0.02).move(0, -0.3, STEP.from + 0.95), step);
    for (const x of [-1, 1]) for (let i = 0; i < 7; i++) og.add(box(0.8, 3.7 - r.range(0, 0.25), 1.5, 0.05).rough(0.03, 2, i + 9 * x).move(x * 2.75, -0.4, -0.9 - i * 1.5), step);
    // Dahinter bleibt es dunkel: Die Normalen zeigen nach unten, sonst macht die Morgensonne aus dem Türloch eine glatte graue Wand
    const dark = og.nor.length; og.add(box(7, 5.6, 0.2).move(0, -1, 1.1), { c: '#14141f', lo: '#0b0b14', noAo: true, surf: SURF.stone }); for (let i = dark; i < og.nor.length; i += 3) { og.nor[i] = 0; og.nor[i + 1] = -1; og.nor[i + 2] = 0; }
    // Türsturz auch von außen, sonst endet das dunkle Loch oben frei in der Luft
    og.add(box(HALF * 2 + 2.6, 0.75, 1.5, 0.08).rough(0.03, 2, 41).move(0, HIGH, 0.6), step); for (const [x, w, h] of [[-1.7, 1.5, 0.6], [-0.1, 1.5, 0.66], [1.5, 1.5, 0.45]] as const) og.add(box(w, h, 1.2, 0.06).rough(0.03, 2, 50 + x).move(x, HIGH + 0.74, 0.6), step);
    const top = STEP.n * STEP.h; st.mesh(st.land((x, z) => (Math.abs(x) < 3 && z > -10.4 ? -1.2 : top - 0.05 + 0.08 * Math.sin(x * 1.7 + z) * Math.cos(z * 1.3)), -26, 26, -40, 0.4, 52, 40, { ...o.stone({ topAmt: 0.2 }), surf: SURF.stone }), s.outside, false); st.mesh(og, s.outside); yield;
    for (const [kd, v, x, z, a, q] of [['house_ruin', 0, -8.4, -5.4, 0.5, 1.2], ['house_ruin', 1, 8.8, -5, -0.6, 1.2], ['wall_ruin', 0, 4.6, -1.5, 0, 1.3], ['wall_ruin', 1, -4.9, -1.6, 0, 1.3], ['arch_broken', 0, 0.4, 3.8 /* hinter der dunklen Wand: Davor hing sein Fuß frei in der Türöffnung */, 0, 1.5], ['pillar_broken', 0, 4.2, -9.6, 0.3, 1], ['rubble', 0, -4.1, -9.4, 0.8, 1], ['bush', 0, 5.2, -7.6, 0, 1], ['bush', 1, -5.6, -7.4, 0, 1.1], ['tower_ruin', 0, -14, 2, 0, 1.4]] as const) { s.prop(kd, v, x, top - 0.05, z, a, q, V, s.outside); yield; }
    // Morgenlicht hinter der Tür, solange die Kamera drinnen steht
    const w = kit(T, 4); w.g.add(box(HALF * 2 + 0.4, HIGH + 0.4, 0.1).move(0, -0.2, -1.3), w.glow('#ffd488', 0.62)); s.glare = st.mesh(w.g, s.inside, false); yield;
    yield* s.people(); return s;
  }
  private *people(): Steps {
    for (const [i, [id, , , lag]] of CROWD.entries()) { this.folk.push(this.puppet(yield* named(id, 0.8), { soft: 0.5, gait: { stride: 0.8, swing: 0.5, sway: 0.7 }, pace: () => (this.away > lag ? PACE * smooth(lag, lag + 0.7, this.away) * (1 + 0.04 * Math.sin(i * 2.3)) : 0), play: (P, t) => { breathe(P, t + i * 1.7, 1, 0.3); const k = this.look; P[C.head]! += 0.22 - 0.42 * k * smooth(i * 0.12, 0.6 + i * 0.12, k * 1.8); P[C.head + 1]! += 0.12 * Math.sin(t * 0.6 + i * 2.1) * (1 - k * 0.6); P[C.head + 2]! += 0.1 * Math.sin(i * 5) * (1 - k); } } satisfies Role)); yield; }
    this.osric = this.puppet(yield* named('npc_osric', 0.9), { soft: 0.3, scale: 1.02, play: (P, t) => { breathe(P, t, 1.2, 0.3); P[C.head]! += 0.34 - 0.2 * this.look; P[C.chest]! += 0.08; } });
  }
  enter(cut: string) {
    for (const p of this.cast) p.reset(); this.away = 0; this.look = 0; const up = cut === 'u2', last = cut === 'u3'; this.inside.visible = !up; this.outside.visible = up; this.osric.root.visible = !up;
    this.folk.forEach((p, i) => { const [, x, z] = CROWD[i]!; if (up) { const q = -3.4 + i * 0.95; p.at(x * 0.75, climb(q), q, PI); p.root.visible = true; } else { p.at(x, 0, z, PI); p.root.visible = !last || i === CROWD.length - 1; } });
    if (last) this.folk.at(-1)!.at(-0.55, 0, 1.5, PI / 2 + 0.1); this.osric.at(last ? 1.15 : 2.45, 0, last ? 1.7 : 1.75 /* frei vor den Kerzen */, last ? -1.75 : -2.1); if (up) this.st.reach(0, 2, -5.5, 8); else this.st.reach(0, 1.4, 2.6, 6);
  }
  update({ cut, t, dt, live }: Shot) {
    const { st } = this, up = cut === 'u2', last = cut === 'u3', open = up || last ? 1 : smooth(2.7, 5.8, t), flick = 0.9 + 0.1 * Math.sin(live * 9.3) * Math.sin(live * 4.1); st.mood(up ? CELLAR_DAY : CELLAR_NIGHT);
    this.leaves.forEach((l, i) => { l.rotation.y = (i ? -1 : 1) * 1.72 * open * (up ? 0.94 : 1); }); this.glare.visible = !up && open > 0.004;
    st.lampA.color.set('#ffb35c'); st.lampA.distance = 10; st.lampB.color.set('#ffdca0'); st.lampB.distance = 15;
    if (up) { st.lampA.intensity = 0; st.lampB.intensity = 0; } else { st.lampA.position.set(-2.8, 1.9, 2); st.lampA.intensity = 26 * flick * (1 - 0.5 * open); st.lampB.position.set(0, 2.2, 0.4); st.lampB.intensity = (last ? 46 : 95) * open; for (const [i, x] of [-3.2, 3.2].entries()) st.lights.set(i, x, 1.5, 1.2, 1.4, '#ffb04a', 0.4 * flick); st.lights.set(2, 0, 1.9, -1.1, last ? 3.4 : 4.6, '#ffe2a4', (last ? 0.22 : 0.5) * open); }
    this.look = up ? smooth(1.2, 4.5, t) : last ? smooth(0.8, 3, t) : smooth(3.2, 6, t);
    if (last) { // Greta geht vor, wartet, und er kommt nach
      const greta = this.folk.at(-1)!, go = smooth(4.2, 7.6, t); greta.root.rotation.y = mix(PI / 2 + 0.1, PI, smooth(3.4, 4.4, t)); greta.root.position.set(mix(-0.55, -0.4, go), 0, mix(1.5, -0.7, go)); this.osric.root.position.set(mix(1.15, 0.65, go), 0, mix(1.7, -0.1, go)); this.osric.root.rotation.y = mix(-1.75, -PI, smooth(3.6, 4.8, t));
      greta.cast({ pace: (x) => (x > 4.3 && x < 7.4 ? 0.65 : 0) }); greta.tick(t, dt); const at = greta.root.position; at.set(mix(-0.55, -0.4, go), 0, mix(1.5, -0.7, go)); this.osric.cast({ pace: (x) => (x > 4.3 && x < 7.4 ? 0.55 : 0) }); this.osric.tick(t, dt); this.osric.root.position.set(mix(1.15, 0.65, go), 0, mix(1.7, -0.1, go)); return;
    }
    this.away = up ? 5 : Math.max(0, t - 5.4); this.folk.forEach((p) => { p.tick(t, dt); p.root.position.y = up ? climb(p.root.position.z) : 0; }); if (!up) this.osric.tick(t, dt);
  }
}
