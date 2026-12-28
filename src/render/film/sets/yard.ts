/** Einstellung 2: verschneiter Hof der Zitadelle. Karhaz hält Linn. */
import * as THREE from 'three';
import type { RegionId } from '../../../contracts/ids';
import { noise3 } from '../../core/noise';
import { THEMES, type Theme } from '../../environment/theme';
import { SURF, type Paint } from '../../geo/Geo';
import { box, ico, lathe } from '../../geo/Part';
import { C } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { act, breathe, tremble, type Hold } from '../act';
import { girl, GIRL } from '../cast/girl';
import { karhaz } from '../cast/karhaz';
import type { ExtraCtx } from '../../figures/model';
import { blink, carry, setBrows, setLids } from '../cast/kit';
import { WINTER, WINTER_SUN } from '../moods';
import { acting, type Hands, type Puppet } from '../puppet';
import type { FilmStage } from '../stage';
import { kit, own, PI, rng, SetBase, smooth, TAU, type Shot } from './common';

export const SNOWY: Theme = { ...THEMES.valtheris, id: 'film_winter' as RegionId, stone: '#9b9fb0', stoneLo: '#4c5068', moss: '#f6f8fc', mossAmt: 1.2, bark: '#6a6470', barkLo: '#2e2c3a', wood: '#7a6a68', rock: '#8c90a4' };
/** Knien auf dem rechten Knie, das Kind auf dem linken Oberschenkel */
const KNEEL: Hold = { hip: [0, -0.47, 0], hipR: [0.06, 0, 0], spine: [0.2, 0.05, 0], chest: [0.24, 0.22, -0.06], head: [0.42, 0.34, -0.12], R: [0.2, -0.5, 0.7], L: [0.1, -0.5, 0.7], dR: [0.8, 0.2, 0.3], dL: [-0.8, 0.2, 0.3], fR: [0.02, 0.07, -0.56, 1.25, 0], fL: [0.03, 0, 0.3, 0, 0.1] };
const GRIEF = act(KNEEL, [
  { t: 0 }, { t: 1.4, chest: [0.27, 0.24, -0.08], head: [0.5, 0.38, -0.14] }, { t: 3.3, spine: [0.22, 0.05, 0], chest: [0.26, 0.23, -0.07], head: [0.46, 0.36, -0.13] },
  { t: 4.6, chest: [0.12, 0.18, -0.03], head: [0.2, 0.26, -0.06], spine: [0.14, 0.04, 0] }, { t: 5.9, chest: [0.0, 0.08, 0], head: [-0.16, 0.04, 0.02], spine: [0.05, 0, 0] }, { t: 6.8, chest: [-0.02, 0.06, 0], head: [-0.24, -0.02, 0.02] },
  // Schwur: Schulter zieht zurück, die Faust steigt gegen die Sonne und bleibt zitternd stehen
  { t: 7.4, R: [0.05, -0.62, 0.42], dR: [0.3, 0.6, 0.6], chest: [0.05, -0.12, 0.02], head: [-0.3, 0.1, 0] }, { t: 8.05, R: [-0.3, -0.25, 0.5], dR: [0.1, 0.9, 0.3], chest: [0, -0.2, 0.03] }, { t: 8.75, R: [-0.42, 0.78, 0.36], dR: [0.6, 0.5, -0.6], chest: [-0.12, 0.2, 0.05], spine: [-0.04, 0.05, 0], head: [-0.42, -0.1, 0.02], hip: [0, -0.44, 0] }, { t: 9.1, R: [-0.42, 0.72, 0.34], chest: [-0.09, 0.16, 0.04] }, { t: 12, R: [-0.4, 0.76, 0.36], head: [-0.45, -0.12, 0.02] }]);
const LIMP = act({ hip: [0, 0, 0], hipR: [-0.1, 0, 0], spine: [-0.08, 0, 0], chest: [-0.06, 0, 0.05], head: [-0.2, 0.45, 0.05], R: [0.2, -0.56, 0.17], dR: [0.6, -0.5, -0.4], L: [-0.14, -0.5, 0.2], dL: [-0.6, -0.5, -0.4], fR: [0, 0.05, 0.04, 0.5, 0.1], fL: [0.02, 0.03, 0, 0.6, 0] }, [{ t: 0 }]);
export class YardSet extends SetBase {
  private stand = new THREE.Group(); private lord!: Puppet; private oath!: Puppet; private linn!: Puppet;
  static *build(st: FilmStage): Steps<YardSet> {
    const s = new YardSet(st), r = rng(31), k = kit(SNOWY, 9), g = k.g, snow: Paint = { c: '#eef2f8', lo: '#b9c3da', vary: 0.03, surf: SURF.leaf, vivid: true }, wall = k.stone({ topAmt: 1 }); s.group.add(s.stand);
    const h = (x: number, z: number) => { const d = Math.hypot(x, z); return (noise3(x * 0.35, 1, z * 0.35, 3) - 0.5) * 0.35 * smooth(1.2, 5, d) + (noise3(x * 1.6, 2, z * 1.6, 4) - 0.5) * 0.07 + 0.9 * smooth(6.5, 9.5, Math.max(Math.abs(x), -z)) - 0.05 * Math.exp(-d * d * 0.9); }; s.st.mesh(st.land(h, -16, 16, -13, 9, 60, 44, snow), s.group, false); yield;
    const top = (x: number) => 3.6 + (noise3(x * 0.5, 0, 0, 5) - 0.5) * 1.2; k.masonry(22, 5, 0.9, wall, { z: -8.4, bh: 0.55, bw: 1.05, top, hole: (x, y) => Math.hypot(x + 3.4, Math.max(0, y - 1.9)) < 1.25 }); for (const x of [-9.6, 9.8]) k.masonry(15, 4.4, 0.9, wall, { x, z: -1.5, ry: PI / 2, bh: 0.55, bw: 1.05, top }); yield;
    for (const [x, z, hh, w] of [[5.4, -11, 11, 1.7], [-8.6, -11.5, 14, 2], [0.4, -15, 17, 2.4]] as const) { g.add(lathe([[w * 1.25, 0], [w * 0.6, hh * 0.18], [0.05, hh * 0.42]], 10).move(x, hh + 1, z), k.stone({ c: '#6c6f86', topAmt: 1.2 })); g.add(lathe([[w * 1.15, 0], [w, 1], [w * 0.92, hh], [w * 1.15, hh + 0.3], [w * 1.15, hh + 1]], 10).move(x, 0, z), k.stone({ topAmt: 0.8 })); }
    // Fenster ohne Licht, Schneewehen auf Simsen, Eiszapfen am Bogen
    for (let i = 0; i < 18; i++) { const a = (i / 17) * PI, x = -3.4 + Math.cos(a) * 1.2, y = 1.9 + Math.sin(a) * 1.2, l = r.range(0.15, 0.5); g.add(ico(1, 0).scale(0.035, l, 0.035).move(x, y - l * 0.6, -7.95), { c: '#e6f2fb', lo: '#a8c4dc', vivid: true, gloss: 1 }); } for (let i = 0; i < 22; i++) { const x = r.range(-9, 9), z = r.range(-7.6, -5.4), q = r.range(0.4, 1.1); g.add(ico(1, 1).scale(q * 1.5, q * 0.45, q).rough(0.1, 2, i).move(x, 0.5, z), snow); } g.add(box(1.7, 0.2, 0.5, 0.05).move(3.1, 0.45, -3.6), k.stone()); g.add(box(0.2, 0.45, 0.45).move(2.5, 0, -3.6), k.stone()); g.add(box(0.2, 0.45, 0.45).move(3.7, 0, -3.6), k.stone()); g.add(box(1.6, 0.1, 0.46, 0.04, 2).move(3.1, 0.65, -3.6), snow); s.st.mesh(g, s.group); yield;
    s.prop('tree_dead', 0, -5.2, 0.1, -4.6, 0.6, 1.25, SNOWY); s.prop('tree_dead', 1, -8.4, 0.2, -1.4, 2.1, 1.1, SNOWY); s.prop('statue', 0, 7.2, 0.1, -2.4, -0.7, 1.1, SNOWY); s.prop('banner_torn', 0, -7.4, 0.5, -6.8, 0.3, 1.2, SNOWY); yield;
    const mat = (cry: number) => (P: Float32Array, t: number) => { breathe(P, t, 1.2, 0.32); const sob = cry * smooth(3.9, 3.2, t) * Math.max(0, Math.sin(t * 2.1)) ** 2; P[C.chest]! += 0.02 * sob * Math.sin(t * 21); P[C.head]! += 0.018 * sob * Math.sin(t * 21 - 1); tremble(P, t, 0.5 + 1.6 * smooth(8.6, 9.2, t)); }, hold = (t: number, o: Hands) => { o.L = s.gripL; o.R = s.gripR; o.kR = smooth(7.55, 7, t); }, cradle = (c: ExtraCtx, t: number) => { carry(c, 'L', [-0.35, 0.2, 0.9]); carry(c, 'R', [0.3, 0.2, 0.9], smooth(7.55, 7, t)); }; // seine Hände liegen unter Kopf und Knien
    s.lord = s.puppet(yield* own(() => karhaz(false, 1), 'film_karhaz'), { soft: 0.6, play: acting(GRIEF, mat(1)), hands: hold, mien: (t) => ({ lids: Math.max(smooth(4.6, 3.8, t) * 0.96, blink(t, [5.3]), 0.24), smile: -0.35, talk: 0.12 * smooth(4.4, 5.2, t), look: [0, 0.25 * smooth(4.6, 6, t)] }), after: (c, t) => { cradle(c, t); setBrows(c, 0.34); } }, s.stand);
    s.oath = s.puppet(yield* own(() => karhaz(true, 1), 'film_karhaz'), { soft: 0.6, play: acting(GRIEF, mat(0)), hands: hold, mien: (t) => ({ lids: blink(t, [7.1]), smile: -0.45, talk: 0.35 * smooth(7.4, 8.3, t) }), after: (c, t) => { cradle(c, t); setBrows(c, 0.34 * smooth(7.9, 7, t)); } }, s.stand);
    s.linn = s.puppet(yield* own(() => girl('linn', 1), 'film_linn'), { scale: GIRL, soft: 0, play: acting(LIMP), after: (c) => setLids(c, 1) }, s.stand); return s;
  }
  private gripL = new THREE.Vector3(0.36, 0.78, 0.44); private gripR = new THREE.Vector3(-0.26, 0.62, 0.52);
  enter(cut: string) {
    const b = cut === '2b'; this.lord.root.visible = !b; this.oath.root.visible = b; for (const p of this.cast) { p.reset(); p.at(0, 0.02, 0, 0); } this.st.reach(0, 0.8, 0, 4); this.stand.rotation.y = b ? (118 * PI) / 180 : 0;
    const feet = new THREE.Vector3(-0.62, 0.62, 0.44), y = new THREE.Vector3(0.98, 0.3, -0.08).normalize(), z = new THREE.Vector3(0, 0.95, -0.3), x = new THREE.Vector3().crossVectors(y, z).normalize(); z.crossVectors(x, y); const l = this.linn.root; l.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); l.position.copy(feet); void TAU;
  }
  update({ cut, t, dt }: Shot) { this.st.mood(cut === '2b' ? WINTER_SUN : WINTER); const T = cut === '2b' ? t + 6.6 : t; (cut === '2b' ? this.oath : this.lord).tick(T, dt); this.linn.tick(T, dt); }
}
