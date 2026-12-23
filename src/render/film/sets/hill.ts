/** Einstellung 1 und 4: Kornfeld, Hügel, Valtheris am Horizont. */
import * as THREE from 'three';
import { HILL_TOP } from '../../../film/shots';
import { line } from '../../../film/curve';
import { noise3 } from '../../core/noise';
import { THEMES } from '../../environment/theme';
import { Geo, SURF, type Paint } from '../../geo/Geo';
import { blade, box, ico, lathe, Part } from '../../geo/Part';
import { act, breathe, shift, type Hold } from '../act';
import { blink } from '../cast/kit';
import { girl, GIRL } from '../cast/girl';
import { DAWN, DUSK } from '../moods';
import { acting, type Puppet } from '../puppet';
import type { FilmStage } from '../stage';
import { C } from '../../figures/anim/pose';
import { kit, own, PI, rng, SetBase, smooth, TAU, type Shot } from './common';
import type { Steps } from '../../figures/core/tables';

/** Höhe des Geländes: Hügel um den Ursprung, dahinter fällt das Land zur Ebene */
export const hillAt = (x: number, z: number) => { const back = z < 0 ? smooth(0, -70, z) : 0; return HILL_TOP * Math.exp(-(x * x) / 260 - (z * z) / (z > 0 ? 150 : 420)) - 9 * back + (noise3(x * 0.045, 1, z * 0.045, 5) - 0.5) * 1.6 * smooth(6, 24, Math.hypot(x, z)) + (noise3(x * 0.4, 2, z * 0.4, 6) - 0.5) * 0.12; };
const REST: Hold = { hip: [0, -0.01, 0], spine: [0.02, 0, 0], chest: [0.02, 0, 0], head: [-0.04, 0, 0], R: [-0.24, -0.9, 0.1], dR: [-0.2, -0.9, 0.35], L: [0.24, -0.9, 0.1], dL: [0.2, -0.9, 0.35] };
/** Lauf den Hang hinauf, Auslaufen in zwei Schritten, Nachatmen, Lachen, Arme zur Sonne */
const RUN = act({ ...REST, spine: [0.16, 0, 0], chest: [0.1, 0, 0], head: [-0.2, 0, 0], R: [-0.34, -0.62, 0.22], L: [0.34, -0.62, 0.22] }, [
  { t: 0 }, { t: 2.2, head: [-0.22, 0.3, 0.06], chest: [0.1, 0.1, 0] }, { t: 3.2, head: [-0.24, -0.12, 0], chest: [0.1, -0.05, 0] }, { t: 4.5, spine: [0.16, 0, 0], R: [-0.36, -0.6, 0.22], L: [0.36, -0.6, 0.22] },
  { t: 5.3, spine: [-0.05, 0, 0], chest: [-0.06, 0, 0], hip: [0, -0.04, 0.01], R: [-0.5, -0.66, -0.06], L: [0.52, -0.62, -0.02], head: [-0.1, 0, 0] }, { t: 5.9, spine: [0.08, 0, 0], hip: [0, -0.03, 0] }, { t: 6.4, spine: [0.02, 0, 0], chest: [0.05, 0, 0], R: [-0.3, -0.86, 0.1], L: [0.3, -0.86, 0.12], head: [-0.12, 0.05, 0] },
  { t: 7.4, head: [-0.12, 0.08, 0.05], chest: [0.02, 0.05, 0] }, { t: 8.1, head: [-0.3, -0.02, -0.07], chest: [-0.09, 0, 0], spine: [-0.04, 0, 0] }, { t: 8.8, head: [-0.12, -0.12, 0.06], chest: [0.06, 0, 0], R: [-0.32, -0.84, 0.14], L: [0.32, -0.84, 0.16] }, { t: 9.3, R: [-0.36, -0.8, 0.1], L: [0.36, -0.8, 0.1] },
  { t: 10.3, R: [-0.86, -0.12, 0.34], dR: [-0.5, 0.3, 0.8], L: [0.86, -0.08, 0.34], dL: [0.5, 0.3, 0.8], head: [-0.26, 0, 0], chest: [-0.12, 0, 0], hipR: [0, 0, 0] }, { t: 10.9, head: [-0.28, 0.02, 0.02] }]);
/** Der Schatten kommt: Blick nach oben, Zurückweichen, Arme an die Brust */
const FEAR = act({ ...REST, head: [-0.22, 0, 0] }, [
  { t: 0, L: [0.3, -0.84, 0.14], R: [-0.3, -0.84, 0.14] }, { t: 0.9, head: [-0.3, 0.1, 0.03] }, { t: 1.5, head: [-0.5, 0.02, 0], chest: [-0.08, 0, 0], R: [-0.24, -0.74, 0.3], L: [0.24, -0.72, 0.3], fR: [0, 0, 0, 0, 0] }, { t: 1.85, fR: [-0.03, 0.09, -0.12, 0.2, -0.1] },
  { t: 2.15, hip: [0, -0.05, -0.08], fR: [-0.05, 0, -0.26, 0, -0.15], spine: [0.1, 0, 0], chest: [0.12, -0.08, 0], R: [0.3, -0.34, 0.5], dR: [0.5, 0.75, 0.3], L: [-0.26, -0.36, 0.52], dL: [-0.5, 0.75, 0.3], head: [-0.36, 0, 0] }, { t: 2.9, head: [-0.08, -0.12, -0.04], spine: [0.14, 0, 0] }, { t: 3.7, head: [0.0, -0.16, -0.05], hip: [0, -0.07, -0.09] }]);

/** Dämmerung ohne Streiflicht: Das Land liegt im Dunkeln */ const FAR = { ...DUSK, keyI: 0.2 };
export class HillSet extends SetBase {
  private child!: Puppet; private awe!: Puppet; private mill = new THREE.Group(); /** Korn weiter hinten: mitten hindurch fährt nur die erste Einstellung, danach ist es Hintergrund */ private deep = new THREE.Group(); private plain = new THREE.Group(); private shard: THREE.Vector3[] = []; private head = new THREE.Vector3(); private tail = new THREE.Vector3();
  static *build(st: FilmStage): Steps<HillSet> {
    const s = new HillSet(st), r = rng(77), T = THEMES.woods, dirt: Paint = { c: '#a98b52', lo: '#7a5c34', top: '#b99c58', topAmt: 0.6, vary: 0.1, surf: SURF.leaf };
    s.group.add(s.mill); s.mesh(st.land(hillAt, -46, 46, -70, 46, 64, 80, dirt)); yield;
    // Ebene mit Feldstreifen bis zur Stadt
    const far = new Geo(5), field = ['#c9a552', '#a88f48', '#d8b867', '#8f8a48', '#bf9a4e']; for (let i = 0; i < 46; i++) { const z = -78 - r.range(0, 190), x = r.range(-190, 190), w = r.range(26, 60), d = r.range(8, 20), p = new Part(), y = -9.2 + i * 0.012; p.quad(p.vert(x - w / 2, y, z - d / 2), p.vert(x - w / 2 + 3, y, z + d / 2), p.vert(x + w / 2 + 3, y, z + d / 2), p.vert(x + w / 2, y, z - d / 2)); far.add(p, { c: field[i % 5]!, vary: 0.05, surf: SURF.leaf, noAo: true }); }
    st.land((x, z) => -9.4 + (noise3(x * 0.02, 0, z * 0.02, 9) - 0.5) * 1.2 - smooth(-60, -72, z) * 0, -260, 260, -420, -66, 30, 24, { c: '#b89a56', lo: '#8c7440', vary: 0.12, surf: SURF.leaf }, far);
    for (let i = 0; i < 60; i++) { const z = -r.range(80, 260), x = r.range(-170, 170), k = r.range(1.6, 3.6); far.add(ico(1, 1).scale(k * r.range(1, 2.2), k, k).rough(0.3, 1, i).move(x, -9 + k * 0.5, z), { c: '#7d7a40', lo: '#3f4224', vary: 0.1, surf: SURF.leaf, noAo: true }); } s.mesh(far, false); yield;
    s.mesh(city(r), false); yield; s.mountains(r); yield;
    // Mühle auf dem Nachbarhügel
    const m = kit(T, 4), g = m.g; g.add(lathe([[2.3, 0], [2.1, 1.2], [1.6, 5.4], [1.5, 6.2]], 12), m.stone({ c: '#d8c6a0', topAmt: 0 })); g.add(lathe([[1.8, 6.1], [1.5, 7], [0.1, 8.4]], 12), m.wood({ c: '#7a4a34' })); g.add(box(0.8, 1.6, 0.3).move(0, 0, 2.2), m.wood()); const mill = s.mesh(g, true); mill.position.set(-21, hillAt(-21, -15) - 0.3, -15); mill.rotation.y = 0.5;
    const w = kit(T, 6); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU, arm = new Part(); arm.add(box(0.16, 5.2, 0.12).move(0, 0.2, 0)); for (let k = 0; k < 7; k++) arm.add(box(1.1, 0.07, 0.06).move(0.5, 1.2 + k * 0.62, 0)); w.g.add(arm.rotZ(a), w.wood({ c: '#6a4a34' })); const sail = new Part(); sail.quad(sail.vert(0.1, 1.1, 0.05), sail.vert(1.05, 1.1, 0.12), sail.vert(1.05, 5.1, 0.12), sail.vert(0.1, 5.1, 0.05)); w.g.add(sail.rotZ(a), w.cloth({ c: '#efe2c0', lo: '#c8b48a' })); } const sails = new THREE.Mesh(st.own(w.g.build()), st.mat); sails.castShadow = true; s.mill.add(sails); s.mill.position.copy(mill.position).add(new THREE.Vector3(Math.sin(0.5) * 2, 6.4, Math.cos(0.5) * 2)); s.mill.rotation.y = 0.5; yield;
    // Korn: dichte Büschel links und rechts der Trittspur, auf der Kuppe kurzes Gras
    // am Weg volle Ähren, weiter draußen genügen wenige grobe
    const corn = (stalks: number, fine: boolean, plain = false) => { const corn = new Geo(8); for (let i = 0; i < stalks; i++) { const a = i * 2.4, x = Math.sin(a) * 0.13 * (0.4 + (i % 3) * 0.4), z = Math.cos(a) * 0.13 * (0.4 + (i % 3) * 0.4), h = 0.62 + (i % 4) * 0.08, p = new Part(); p.add(blade(h, fine ? 0.024 : 0.032, 0.16, fine ? 2 : 1).rotY(a).move(x, 0, z)); corn.add(p, { c: '#d9b45c', lo: '#8f6f34', surf: SURF.leaf, noAo: true, sway: 0.16, y0: 0, y1: 0.8, vivid: true }); for (const q of plain ? [0, 1.57] : [0]) corn.add((plain ? blade(0.18, 0.026, 0, 1).rotY(q).move(0, -0.09, 0) : lathe([[0.004, -0.09], [0.013, -0.03], [0.003, 0.09]], 3)).rotX(0.3).rotY(a).move(x + Math.sin(a) * 0.07, h + 0.02, z + Math.cos(a) * 0.07), { c: '#efcb72', lo: '#b88d42', surf: SURF.leaf, noAo: true, sway: 0.17, vivid: true }); } return corn; };
    const at: { x: number; y: number; z: number; r: number; s: number; h?: number }[] = [], n = Math.round(2300 * (0.55 + 0.45 * st.d.q.detail)); while (at.length < n) { const z = r.range(3.6, 40), x = (r.next() + r.next() - 1) * (7 + z * 0.55), lane = 0.42 + 0.12 * Math.sin(z * 1.3); if (Math.abs(x - 0.35 * Math.sin(z * 0.22)) < lane || Math.hypot(x, z) < 4.6) continue; at.push({ x, y: hillAt(x, z) - 0.03, z, r: r.range(0, TAU), s: r.range(0.85, 1.3) * smooth(3.4, 7.5, Math.hypot(x, z)) + 0.12 }); } const near = (p: { x: number }) => Math.abs(p.x) < 3.4; const deep = (p: { z: number }) => p.z > 11; s.group.add(s.deep, s.plain);
    s.st.spread(corn(7, true), s.group, at.filter((p) => near(p) && !deep(p))); s.st.spread(corn(5, false), s.group, at.filter((p) => !near(p) && !deep(p))); s.st.spread(corn(7, true), s.deep, at.filter((p) => near(p) && deep(p))); s.st.spread(corn(5, false), s.deep, at.filter((p) => !near(p) && deep(p)));
    s.st.spread(corn(7, true, true), s.plain, at.filter((p) => near(p) && deep(p))); s.st.spread(corn(5, false, true), s.plain, at.filter((p) => !near(p) && deep(p))); yield;
    const grass = new Geo(9); for (let i = 0; i < 6; i++) { const a = i * 1.9; grass.add(blade(0.2 + (i % 3) * 0.07, 0.024, 0.7, 2).rotY(a).move(Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09), { c: '#b7a552', lo: '#6c6430', surf: SURF.leaf, noAo: true, sway: 0.08, y0: 0, y1: 0.28 }); } const g2: typeof at = []; for (let i = 0; i < 620; i++) { const a = r.range(0, TAU), d = Math.sqrt(r.next()) * 8.5, x = Math.sin(a) * d, z = Math.cos(a) * d - 1.6; g2.push({ x, y: hillAt(x, z) - 0.02, z, r: a * 7, s: r.range(0.7, 1.5) }); } s.st.spread(grass, s.group, g2); yield;
    const role = { scale: GIRL, soft: 0.8 }; s.child = s.puppet(yield* own(() => girl('veyra', 1)), { ...role, gait: { swing: 1.3, swingR: 1.3 }, pace: line([0, 3.1], [4.4, 3.1], [5.5, 0.7], [5.95, 0]),
      play: acting(RUN, (P, t, dt) => { const pant = smooth(4.6, 5.6, t) * (1 - 0.6 * smooth(7, 10.5, t)); breathe(P, t, 0.4 + 2.2 * pant, 0.3 + 0.75 * pant); const ha = smooth(7.7, 8.1, t) * smooth(9.4, 8.9, t); P[C.chest]! += 0.03 * ha * Math.sin(t * 27); P[C.head]! += 0.035 * ha * Math.sin(t * 27 - 0.8); if (t > 6) shift(P, t, 0.5); void dt; }), mien: (t) => { const ha = smooth(7.7, 8.1, t) * smooth(9.6, 9, t); return { lids: blink(t, [6.9, 9.05], 0.25 * ha), smile: 0.7 + 0.3 * ha, talk: 0.35 * smooth(4.6, 5.6, t) * (0.6 + 0.4 * Math.sin(t * 9)) * smooth(9, 7, t), brows: 0.4 }; } });
    s.awe = s.puppet(yield* own(() => girl('awe', 1)), { ...role, play: acting(FEAR, (P, t) => { breathe(P, t, 1 + 1.4 * smooth(1.6, 2.4, t), 0.55); }), mien: (t) => ({ lids: blink(t, [0.7, 2.45]), talk: 0.45 * smooth(0.9, 2, t), brows: 0.6 * smooth(0.6, 1.8, t), tilt: smooth(0.4, 1.8, t), look: [0, 0.4] }) });
    for (let i = 0; i < 5; i++) s.shard.push(new THREE.Vector3([-120, -46, 18, 74, 150][i]!, 0, [-250, -200, -300, -180, -260][i]!)); return s;
  }
  private mesh(g: Geo, cast = true) { return this.st.mesh(g, this.group, cast); }
  /** blasse Bergzüge hinter der Stadt */
  private mountains(r: ReturnType<typeof rng>) { const g = new Geo(12); for (const [z, h, c, n] of [[-520, 46, '#b79a86', 30], [-430, 26, '#a98a70', 26]] as const) { const p = new Part(); let x = -620, a = p.vert(x, -30, z), b = p.vert(x, h * 0.4, z); for (let i = 0; i < n; i++) { x += 1240 / n; const y = h * (0.35 + 0.65 * r.next()) * (0.55 + 0.45 * Math.min(1, Math.abs(x) / 160)), c2 = p.vert(x, -30, z), d = p.vert(x, y, z); p.quad(a, c2, d, b); a = c2; b = d; } g.add(p, { c, lo: '#e8c493', y0: -10, y1: h, noAo: true, surf: SURF.stone }); } this.mesh(g, false); }
  enter(cut: string) {
    this.deep.visible = cut === '1a'; this.plain.visible = cut !== '1a';
    const { st, child, awe } = this; child.root.visible = cut === '1a' || cut === '1b'; awe.root.visible = cut === '4c'; st.front.value.set(0, 1, -1e5, 6); st.lampA.intensity = st.lampB.intensity = 0; child.root.scale.setScalar(GIRL);
    if (cut === '1a') { child.reset(); child.at(0, hillAt(0, 15.95), 15.95, PI); st.reach(0, 2, 6, 14); } if (cut === '1b') { child.at(0, hillAt(0, 0), child.root.position.z, PI); st.reach(0, 4, 0, 2.6); }
    if (cut === '4c') { awe.reset(); awe.at(0, hillAt(0, 0), 0, PI); st.reach(0, 4, 0, 2.6); } if (cut === '4b' || cut === 'zw' || cut === 's3') st.reach(0, 2, 6, 12);
  }
  update({ cut, t, dt, live }: Shot) {
    const { st, child, awe } = this; this.mill.children[0]!.rotation.z = -live * 0.35;
    if (cut === '1a' || cut === '1b') {
      st.mood(DAWN); const T = cut === '1a' ? t : t + 6.7; child.tick(T, dt); const p = child.root.position; p.x = 0.35 * Math.sin(p.z * 0.22) * smooth(2, 6, p.z); p.y = hillAt(p.x, p.z);
    } else if (cut === 'zw') { // Kapitelende im Wald: Der Splitter weist über das dunkle Land nach Valtheris
      st.mood(FAR); st.front.value.set(0, 1, 1e5, 6); const k = smooth(0.2, 3.6, t), a = this.head.set(1.5, 5.2, 4), b = this.tail.set(6, 14, -250); b.lerpVectors(a, b, k); st.streaks.set(0, b, a, 1.1 + 1.6 * k, '#ffc45e', 0.75 * smooth(0.1, 0.8, t) * (1 - 0.45 * smooth(4, 6.8, t))); st.lights.set(0, b.x, b.y, b.z, 3 + 9 * k, '#ffd27a', smooth(0.1, 0.6, t)); const hit = smooth(3.3, 3.9, t); st.lights.set(1, 6, 12, -246, 14 + 20 * hit * Math.exp(-Math.max(0, t - 3.6)), '#ffcf7a', hit * 0.9);
    } else if (cut === 's3') { // Schlussfilm: Das Licht kommt vom Horizont her über Stadt und Felder
      const k = smooth(0.4, 4.6, t); st.mood(DUSK, DAWN, k); st.sky.uA.value.z = 1 - smooth(0.2, 1.4, t); st.front.value.set(-0.12, -1, -(-330 + 390 * smooth(0.5, 6.4, t)), 12);
    } else if (cut === '4b') {
      st.mood(DAWN, DUSK, 0.72 + 0.28 * smooth(0.5, 5.5, t)); st.sky.uA.value.z = 1; const z = -360 + 392 * smooth(0.9, 6.1, t) ** 1.15; st.front.value.set(0.12, 1, z, 9 + Math.max(0, -z) * 0.05);
      const from = this.head.set(8, 34, -330); this.shard.forEach((to, i) => { const a = 0.15 + i * 0.42, k = Math.min(1, Math.max(0, (t - a) / (3.1 + (i % 2) * 0.5))), e = k * k * 0.75 + k * 0.25, y0 = 8 + 26, w = new THREE.Vector3().lerpVectors(from, to, e); w.y = y0 + Math.sin(e * PI) * (14 + i * 3) * (1 - e * 0.3) - e * 43; const q = Math.max(0, e - 0.17), b = this.tail.lerpVectors(from, to, q); b.y = y0 + Math.sin(q * PI) * (14 + i * 3) * (1 - q * 0.3) - q * 43; const on = k > 0 && k < 1 ? 1 : 0; st.streaks.set(i, w, b, 1.5, '#ffc45e', on); st.lights.set(i, w.x, w.y, w.z, 11, '#ffd27a', on); const hit = k >= 1 ? Math.exp(-(t - a - 3.1 - (i % 2) * 0.5) * 1.6) : 0; if (k >= 1) st.lights.set(i, to.x, -7, to.z, 26 * (0.5 + hit), '#ffcf7a', Math.min(1, hit * 1.6)); });
    } else {
      const k = smooth(0.7, 2.1, t); st.mood(DAWN, DUSK, 0.45 + 0.55 * k); st.sky.uA.value.z = 1; st.front.value.set(0.25, 1, -9 + 20 * smooth(0.5, 2.5, t), 1.6); st.hemi.intensity *= 1 - 0.25 * k; awe.tick(t, dt);
    }
  }
}
/** Valtheris: Mauerring, Dächer, Domtürme; Fenster leuchten */
function city(r: ReturnType<typeof rng>): Geo {
  const k = kit(THEMES.valtheris, 21), g = k.g, wall = k.stone({ c: '#c9a98c', lo: '#8a6a68', topAmt: 0, vary: 0.12 }), roof = k.stone({ c: '#7d5a62', lo: '#5a4152', topAmt: 0 }), lit = k.glow('#ffcf7a', 0.9), X = 6, Z = -262, Y = -10;
  const tower = (x: number, z: number, w: number, h: number, s = 6, spire = 1.6) => { g.add(lathe([[w * 1.12, 0], [w, h * 0.12], [w * 0.92, h], [w * 1.12, h * 1.02], [w * 1.12, h * 1.07]], s).move(X + x, Y, Z + z), wall); g.add(lathe([[w * 1.2, 0], [w * 0.5, h * 0.2 * spire], [0.05, h * 0.42 * spire]], s).move(X + x, Y + h * 1.07, Z + z), roof); for (let i = 0; i < Math.max(1, h / 7); i++) g.add(box(w * 0.32, 1.5, 0.3).move(X + x + (i % 2 ? 0.3 : -0.3) * w, Y + h * (0.3 + (0.6 * i) / Math.max(1, h / 7)), Z + z + w), lit); };
  for (let i = -8; i <= 8; i++) { const x = i * 9, z = 22 - (i * i) * 0.42; g.add(box(9.4, 8 + (i % 2) * 0.6, 3).move(X + x, Y, Z + z), wall); if (i % 2 === 0) tower(x, z + 1, 2.4, 14, 8, 0.8); }
  for (let i = 0; i < 110; i++) { const a = r.range(0, TAU), d = Math.sqrt(r.next()), x = Math.sin(a) * d * 62, z = Math.cos(a) * d * 22 - 6, w = r.range(3, 6), h = r.range(6, 13) + (1 - Math.abs(x) / 62) * 10; g.add(box(w, h, w).move(X + x, Y, Z + z), wall); g.add(box(w * 1.15, w * 0.8, w * 1.15).taper(0, w * 0.8, 1, 0.08).move(X + x, Y + h, Z + z), roof); if (i % 2) for (let q = 0; q < 2; q++) g.add(box(0.7, 1.1, 0.3).move(X + x + (q - 0.5) * w * 0.5, Y + h * r.range(0.45, 0.8), Z + z + w / 2), lit); }
  tower(0, 0, 5, 46, 8, 1.3); tower(-9, 3, 3.2, 34, 8, 1.3); tower(9, 3, 3.2, 36, 8, 1.3); tower(-24, -4, 2.8, 28); tower(26, -2, 3, 30); tower(-42, -4, 2.4, 20); tower(44, -6, 2.6, 23); tower(17, -10, 2.2, 38, 6, 1.8); tower(-16, -10, 2, 33, 6, 1.8); g.add(box(22, 24, 12).move(X, Y, Z + 2), wall); g.add(box(23, 7, 13).taper(0, 7, 1, 0.1).move(X, Y + 24, Z + 2), roof); return g;
}
