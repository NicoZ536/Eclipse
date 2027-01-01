/** Einstellung 3 und 4a: Die Kette fliegt zur Sonne, die Hüter halten dagegen, der Ruck, das Zerreißen. */
import * as THREE from 'three';
import { line } from '../../../film/curve';
import { SUN_AT, SUN_R } from '../../../film/shots';
import { THEMES } from '../../environment/theme';
import { box, ico, lathe } from '../../geo/Part';
import { C } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { act, breathe, sample, tremble, type Hold } from '../act';
import { keeper } from '../cast/keeper';
import { BLACK, BREAK, HEAVEN, NEEDLES } from '../moods';
import { acting, type Hands, type Puppet } from '../puppet';
import type { FilmStage } from '../stage';
import { layChain, linkGeo, paced, SunBall } from '../sun';
import { kit, mix, own, PI, rng, SetBase, smooth, TAU, type Shot } from './common';

const S = new THREE.Vector3(...SUN_AT), v = new THREE.Vector3(), w = new THREE.Vector3(), LINK = 1.25, RISE = 78, /** Ende der Sonnenkette auf ihrer Bahn */ WAY = 224;
/** Hüter: stemmen sich gegen die Kette, dann reißt es sie zusammen */
const HOLDS = (g: 1 | -1): Hold => ({ hip: [0, -0.12, -0.1], hipR: [-0.1, 0, 0], spine: [-0.14, 0.05 * g, 0], chest: [-0.12, 0.2 * g, 0], head: [0.1, -0.2 * g, 0], R: [-0.1, -0.1, 0.95], L: [0.1, -0.1, 0.95], dR: [0, 1, 0.2], dL: [0, 1, 0.2], fR: [-0.1, 0, -0.3, 0.3, 0], fL: [0.1, 0, 0.3, -0.1, 0] });
const FIGHT = (g: 1 | -1) => act(HOLDS(g), [{ t: 0 }, { t: 0.7, hip: [0, -0.2, -0.2], spine: [-0.26, 0.05 * g, 0], chest: [-0.2, 0.25 * g, 0], head: [-0.05, -0.2 * g, 0] }, { t: 1.4, hip: [0, -0.14, -0.12], spine: [-0.18, 0, 0], head: [0.05, -0.25 * g, 0] },
  { t: 1.75, hip: [0, 0.02, 0.06], spine: [-0.1, 0, 0.1 * g], chest: [-0.3, 0, 0.1 * g], head: [-0.6, 0.1 * g, 0], R: [-0.24, -0.86, -0.1], L: [0.24, -0.86, -0.1], fR: [-0.02, -0.02, -0.1, 0.7, 0], fL: [0.02, -0.02, -0.02, 0.7, 0] }, { t: 2.4, chest: [-0.22, 0.1 * g, -0.08 * g], head: [-0.35, 0.3 * g, 0.1 * g], R: [-0.2, -0.88, 0.06], L: [0.2, -0.88, 0.06] }, { t: 3, head: [0.1, 0.34 * g, 0.14 * g], chest: [-0.05, 0.1 * g, -0.1 * g] }]);
/** Schlussfilm: frei. Sie sehen auf ihre Hände, dann einander an, und heben die Sonne gemeinsam */
const FREE = (g: 1 | -1) => act({ hip: [0, 0, 0], spine: [0.12, 0, 0], chest: [0.12, 0, 0], head: [0.4, 0, 0.05 * g], R: [-0.2, -0.86, 0.12], L: [0.2, -0.86, 0.12], dR: [0, -0.6, 0.6], dL: [0, -0.6, 0.6], fR: [-0.02, -0.02, -0.06, 0.6, 0], fL: [0.02, -0.02, 0.02, 0.6, 0] }, [{ t: 0 }, { t: 1.3, head: [0.3, 0.1 * g, 0] }, { t: 2.4, head: [0, 0.5 * g, 0.04 * g], chest: [0, 0.14 * g, 0], spine: [0.02, 0, 0] }, { t: 3.8, head: [-0.02, 0.52 * g, 0.08 * g] },
  { t: 5.2, head: [-0.14, 0.2 * g, 0], chest: [-0.14, 0, 0], ...(g > 0 ? { L: [0.62, 0.66, 0.16], dL: [0.3, 0.9, 0.1] } : { R: [-0.62, 0.66, 0.16], dR: [-0.3, 0.9, 0.1] }) }, { t: 7.4, head: [-0.16, 0.12 * g, 0], chest: [-0.18, 0, 0] }]);
/** Gliedabstand der Kette, die die Hüter einschnürt */ export const BOND = LINK * 0.92;
/** So weit stehen beide samt Kette vor der Sonne; der Ruck reißt sie noch weiter vor. Näher steckten ihre Köpfe in der Kugel und die Sonnenkette in ihren Kleidern */
const jerk = (t: number) => mix(1.1, 2, smooth(1.25, 1.65, t));
/** Ihre Bahn: steigt zwischen beiden auf, dann Windungen nebeneinander nach unten, die sich mit `pull` zuziehen. `stem` = Länge bis zur ersten Windung */
export function binding(t: number, pull: number) {
  const rx = mix(5, 3.0, pull), rz = mix(2.05, 1.5, pull), /* so weit vorn, dass keine Schlinge hinten in die Sonne taucht */ mid = mix(-49.5, -50.6, pull) + jerk(t), turns = mix(1.2, 2.9, smooth(0.2, 2.1, t)), top = mix(46.4, 45.9, pull), low = 33.6, drop = mix(1.5, 1.24, pull), up = 0.3, sway = 0.1 * Math.sin(t * 1.9);
  const path = paced((q, o) => {
    const k = Math.min(1, q / up); o.set(Math.sin(k * 4) * 0.25 * (1 - pull) * (1 - k), low + (top - low) * k + sway, -49.6 + jerk(t)); if (q <= up) return;
    const a = ((q - up) / (1 - up)) * turns * TAU, out = smooth(0, 1.1, a); o.set(mix(o.x, Math.sin(a) * rx, out), o.y - (a / TAU) * drop, mix(o.z, mid + Math.cos(a) * rz, out));
  });
  return { ...path, stem: top - low };
}
export class HeavenSet extends SetBase {
  private ball = new SunBall(); private chain!: THREE.InstancedMesh; private wrap!: THREE.InstancedMesh; private twins: Puppet[] = []; private hook = new THREE.Group(); private keep = new THREE.Group(); private clouds = new THREE.Group(); private bits: THREE.Mesh[] = []; private down = 0;
  static *build(st: FilmStage): Steps<HeavenSet> {
    const s = new HeavenSet(st), link = st.own(linkGeo(0.1).build()), mk = (n: number) => { const m = new THREE.InstancedMesh(link, st.mat, n); m.frustumCulled = false; s.group.add(m); st.own(m); return m; }; st.own(s.ball); s.group.add(s.ball.mesh, s.hook, s.keep, s.clouds); s.chain = mk(230); s.wrap = mk(120);
    const h = kit(THEMES.ashlands, 3), glow = h.metal({ c: '#d8a468', lo: '#7a4a34', glow: 0.15, vivid: true }); h.g.add(lathe([[0.02, 2.2], [0.5, 0.9], [0.34, 0], [0.26, -0.9]].reverse() as [number, number][], 6).rotX(PI / 2), glow); for (let i = 0; i < 3; i++) h.g.add(box(0.2, 1.6, 0.26, 0.05).taper(0, 1.6, 1, 0.1).rotX(-2.5).move(0, 0.5, 0.9).rotZ((i / 3) * TAU), glow); s.hook.add(new THREE.Mesh(st.own(h.g.build()), st.mat)); yield;
    s.keep.add(new THREE.Mesh(st.own(citadel()), st.mat)); yield;
    const c = kit(THEMES.hub, 8), r = rng(12); for (let i = 0; i < 34; i++) { const a = r.range(-1.3, 1.3), d = r.range(30, 90), y = r.range(-34, 26), q = r.range(3, 8), x = Math.sin(a) * d * 1.2 + Math.sign(a) * 17, z = -d * Math.cos(a) * 0.7 + 10; for (let j = 0; j < 4; j++) c.g.add(ico(1, 1).scale(q * r.range(0.8, 1.7), q * r.range(0.22, 0.4), q * 0.8).rough(0.4, 0.7, i + j).move(x + (j - 1.5) * q * 0.9, y + r.range(-0.6, 0.6), z), { c: '#e8c49a', lo: '#8a5e6a', y0: y - q * 0.4, y1: y + q * 0.4, vary: 0.05, noAo: true, smooth: true }); } s.clouds.add(new THREE.Mesh(st.own(c.g.build()), st.mat)); yield;
    for (const sister of [false, true]) { const g = sister ? 1 : -1, free = FREE(g as 1 | -1); s.twins.push(s.puppet(yield* own(() => keeper(sister, 1), sister ? 'film_keeper_s' : 'film_keeper_b'), { scale: 3.2, soft: 0.7, play: acting(FIGHT(g as 1 | -1), (P, t) => { if (s.free) { sample(free, t, P); breathe(P, t, 1.4, 0.3); P[C.hip + 1]! += 0.03 * Math.sin(t * 1.6 + g); return; } breathe(P, t, 1.4, 0.5); tremble(P, t, 1.6); P[C.hip + 1]! += 0.03 * Math.sin(t * 2 + g); }), hands: (t: number, o: Hands) => { if (s.free) { const near = smooth(1.9, 3.1, t), p = (g > 0 ? v : w).set(g * 0.1, s.twins[0]!.root.position.y + 3.5, -49.7); s.twins[g > 0 ? 1 : 0]!.root.worldToLocal(p); if (g > 0) { o.R = p; o.kR = near; } else { o.L = p; o.kL = near; } return; } const k = smooth(1.75, 1.5, t), near = smooth(1.95, 2.45, t); o.kR = o.kL = k; o.R = s.grip(g, 0.35, t, v); o.L = s.grip(g, -0.1, t, w); if (near > 0) { /* die inneren Hände finden sich über den Schlingen */ const p = (g > 0 ? v : w).set(g * 0.12, 46.0 - 0.5 * (1 - near), -49.2 + jerk(t)); s.twins[g > 0 ? 1 : 0]!.root.worldToLocal(p); if (g > 0) { o.R = p; o.kR = near; } else { o.L = p; o.kL = near; } } } })); }
    for (let i = 0; i < 5; i++) { const b = kit(THEMES.hub, 40 + i); b.g.add(ico(1, 0).scale(0.9, 2.1, 0.7).rough(0.35, 1.2, i), b.glow('#ffc65a', 1)); b.g.add(ico(1, 0).scale(1.05, 1.5, 0.85).rough(0.4, 1.1, i + 9).move(0.25, -0.3, -0.15), { c: '#2a2440', lo: '#120e24', edge: 0.6 }); const m = new THREE.Mesh(st.own(b.g.build()), st.mat); s.group.add(m); s.bits.push(m); } return s;
  }
  /** Griff an der Kette, die zwischen den beiden aufsteigt, im Raum der Figur */
  private grip(g: number, y: number, t: number, o: THREE.Vector3) { const p = this.twins[g > 0 ? 1 : 0]!; const d = 0.12 * Math.sin(t * 1.9); o.set(0, 45.1 + y * 3 + d, -49.6 + jerk(t)); return p.root.worldToLocal(o); }
  /** Schlussfilm: Die Hüter sind frei */ private free = false;
  enter(cut: string) {
    const { st, ball } = this, c = cut === '3c' || cut === 's2'; this.free = cut === 's2'; st.reach(0, 45, -52, 12); this.keep.visible = cut === '3e' || cut === '3b' || cut === 'za'; this.clouds.visible = cut !== '4a' && cut !== 's1'; for (const p of this.twins) { p.root.visible = c; p.reset(); } this.twins[0]!.at(-2.5, 41.6, -50.6, PI * 0.44); this.twins[1]!.at(2.5, 41.6, -50.6, -PI * 0.44); this.wrap.visible = cut !== '3b'; for (const b of this.bits) b.visible = cut === '4a'; ball.u.uCrack.value = ball.u.uDark.value = 0; ball.u.uGlow.value = 1; this.hook.visible = cut === '3b'; this.down = 0;
  }
  /** Bahn der Kette: vom Turm in weitem Bogen zur Sonne, dann in Schlingen um sie herum */
  private path = (s: number, o: THREE.Vector3) => { const near = Math.abs(s - RISE + 4); if (near > 9) return this.line(s, o); /* der Knick am Ansatz wird zum Bogen */ const d = 4.5 * (1 - near / 9); let x = 0, y = 0, z = 0; for (const [q, k] of [[-1, 0.25], [-0.5, 0.25], [0.5, 0.25], [1, 0.25]] as const) { this.line(s + d * q, o); x += o.x * k; y += o.y * k; z += o.z * k; } o.set(x, y, z); };
  private line = (s: number, o: THREE.Vector3) => { const R = SUN_R * 1.07, y0 = -2; if (s < RISE - 4) { const k = s / (RISE - 4), e = k * k * (3 - 2 * k), bx = Math.sin(k * PI) * 3.4 * this.slack, y = S.y - this.down; o.set(bx, mix(y0, y - R * 0.72, k * 0.55 + e * 0.45), mix(0, S.z + R * 0.72, k * 0.3 + e * 0.7) + Math.sin(k * PI) * 7 * this.slack); return; }
    const q = s - (RISE - 4), lat = Math.min(1, q / 150), la = mix(-0.8, 0.75, lat), a = (q / R) * 1.02; o.set(S.x + Math.sin(a) * Math.cos(la) * R, S.y - this.down + Math.sin(la) * R, S.z + Math.cos(a) * Math.cos(la) * R); };
  private slack = 1;
  /** Legt die Kette bis zur Stelle `end` der Bahn, Glied an Glied nach Metern: Unten an der Sonne ist der Umlauf kürzer, dort steckten sie sonst ineinander */
  private lay(m: THREE.InstancedMesh, end = WAY) { const p = paced((q, o) => this.path(q * WAY, o)); layChain(m, p.at, 0, p.upTo(end / WAY), LINK, 0); }
  /** Schwarze Sonne oder Sonne mit Hof: Der Himmel folgt der Kugel, `dark` 1 = Korona */
  private corona(dark: number, halo: number) { const { st, ball } = this, u = st.sky, s = u.uS.value.copy(ball.mesh.position).sub(st.camera.position), d = s.length(), R = ball.mesh.scale.x; s.normalize(); u.uSX.value.crossVectors(s, v.set(0, 1, 0)).normalize(); u.uSY.value.crossVectors(u.uSX.value, s); u.uA.value.x = (R / Math.sqrt(d * d - R * R)) * 0.995; u.uA.value.y = halo; u.uA.value.z = dark; }
  private burst = new THREE.Matrix4(); private spin = new THREE.Matrix4();
  /** Die Glieder fliegen auseinander: `k` Sekunden nach dem Riss */
  private shatter(m: THREE.InstancedMesh, k: number, end: number) { this.lay(m, end); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, this.burst); const e = this.burst.elements; w.set(e[12]!, e[13]!, e[14]!); v.copy(w).sub(this.ball.mesh.position); const d = v.length() || 1, f = (5 + (i * 7) % 5) * k * Math.exp(-Math.max(0, d - 12) * 0.05); v.multiplyScalar(f / d); this.spin.makeRotationFromEuler(new THREE.Euler(k * (1 + (i % 3)), k * (0.6 + (i % 4) * 0.5), k * (i % 5) * 0.4)); this.burst.multiply(this.spin); const q = this.burst.elements; q[12] = w.x + v.x + Math.sin(i * 2.4) * k; q[13] = w.y + v.y - 2.6 * k * k; q[14] = w.z + v.z + 2 * k; m.setMatrixAt(i, this.burst); } m.instanceMatrix.needsUpdate = true; }
  /** Kapitelende Aschelande und die ersten beiden Einstellungen des Schlussfilms */
  private closing(cut: string, t: number, dt: number) {
    const { st, ball } = this, u = ball.u; this.wrap.count = 0; this.chain.visible = true; this.chain.count = this.chain.instanceMatrix.count;
    if (cut === 'za') { this.down = 6 + 0.25 * Math.sin(t * 0.8); this.slack = 0.12; ball.mesh.position.y = S.y - this.down; st.mood(NEEDLES); this.lay(this.chain); u.uDark.value = 1; u.uCrack.value = 0.16; u.uGlow.value = 1; this.corona(1, 0.6); return; }
    if (cut === 's1') {
      this.down = 8; this.slack = 0.08; const k = t - 2.6, day = smooth(2.7, 6.4, t); ball.mesh.position.y = S.y - 8; st.mood(BLACK, HEAVEN, day); if (k < 0) { ball.mesh.position.x = 0.12 * Math.sin(t * 31) * smooth(0.3, 2.4, t); this.lay(this.chain); } else if (k < 4.5) this.shatter(this.chain, k, 224); else this.chain.visible = false;
      u.uDark.value = 1 - day; u.uCrack.value = 0.3 + 0.35 * smooth(0.2, 2.6, t) - 0.65 * smooth(3.2, 7.6, t); u.uGlow.value = 1 + 0.35 * Math.exp(-Math.max(0, t - 5) * 0.8) * day; this.corona(1 - day, 0.5 + 0.5 * day); return;
    }
    this.chain.visible = false; st.mood(HEAVEN); this.down = 0; u.uGlow.value = 1; const rise = 1.5 * smooth(3.6, 7.4, t), near = 0.75 * smooth(1.4, 3, t); this.twins.forEach((p, i) => { const g = i ? 1 : -1; p.root.position.set(g * (2.25 - near), 41.7 + rise + 0.08 * Math.sin(t * 1.3 + i), -50.4); p.root.rotation.y = -g * mix(0.5, 0.18, smooth(4, 5.4, t)); p.tick(t, dt); }); ball.mesh.position.y = S.y + rise * 1.3;
  }
  update({ cut, t, dt, live }: Shot) {
    const { st, ball } = this; ball.u.uTime.value = live; ball.mesh.position.copy(S); ball.mesh.scale.setScalar(SUN_R); ball.mesh.rotation.set(0.1, live * 0.02, 0); if (cut === 'za' || cut === 's1' || cut === 's2') return this.closing(cut, t, dt);
    if (cut === '3b') { st.mood(HEAVEN); this.slack = 1; const e = line([0, 5], [0.35, 14], [1.6, 62], [2.1, 80], [2.7, 128], [3.7, 222])(t); this.lay(this.chain, e); this.path(e, v); this.path(e + 0.8, w); this.hook.position.copy(v); this.hook.lookAt(w); }
    else if (cut === '3c') {
      st.mood(HEAVEN); this.slack = 0.3; this.lay(this.chain); for (const p of this.twins) p.tick(t, dt); const pull = smooth(1.45, 1.85, t), x = 2.5 - 1.0 * pull; this.twins[0]!.root.position.x = -x; this.twins[1]!.root.position.x = x; for (const p of this.twins) p.root.position.z = -50.6 + jerk(t); this.twins[0]!.root.rotation.y = mix(PI * 0.44, 0.25, pull); this.twins[1]!.root.rotation.y = mix(-PI * 0.44, -0.25, pull);
      // Vorgezogener Strang: steigt zwischen ihnen auf und schnürt sie in Schlingen ein
      const cord = binding(t, pull); layChain(this.wrap, cord.at, 0, cord.stem + (cord.length - cord.stem) * smooth(0.1, 1.7, t), BOND, 0);
    } else if (cut === '3e') {
      st.mood(HEAVEN); this.slack = mix(1, 0.05, smooth(0.1, 0.32, t)); this.down = line([0.26, 0], [0.42, 5.4], [0.62, 4.6], [1.3, 5], [1.5, 8.2], [1.75, 7.6], [2.1, 8])(t); ball.mesh.position.y = S.y - this.down; ball.mesh.scale.set(SUN_R * (1 - 0.03 * smooth(0.26, 0.4, t)), SUN_R * (1 + 0.05 * smooth(0.26, 0.4, t)), SUN_R); this.lay(this.chain); ball.u.uCrack.value = 0.1 * smooth(1.45, 1.6, t); this.wrap.count = 0;
    } else {
      this.down = 8; ball.mesh.position.y = S.y - 8; const dark = smooth(1.5, 3.1, t); st.mood(BREAK, BLACK, dark); st.sky.uS.value.copy(ball.mesh.position).sub(st.camera.position).normalize(); const d = ball.mesh.position.distanceTo(st.camera.position); st.sky.uSX.value.crossVectors(st.sky.uS.value, v.set(0, 1, 0)).normalize(); st.sky.uSY.value.crossVectors(st.sky.uSX.value, st.sky.uS.value); st.sky.uA.value.x = (SUN_R / Math.sqrt(d * d - SUN_R * SUN_R)) * 0.995; st.sky.uA.value.y = mix(1, 0.5, dark); st.sky.uA.value.z = dark; ball.u.uCrack.value = 0.24 + 0.2 * smooth(0, 0.25, t) + 0.3 * smooth(0.9, 2.2, t); ball.u.uDark.value = smooth(1.3, 3.0, t) * 0.98 + 0.02 * smooth(3, 3.4, t); ball.u.uGlow.value = 1 + 0.5 * Math.exp(-t * 3) - 0.1 * smooth(0.4, 1.3, t); this.chain.count = 0; this.wrap.count = 0;
      // die fünf Stücke lösen sich zögernd, dann stürzen sie auseinander
      this.bits.forEach((b, i) => { const a = -PI / 2 + (i - 2) * 0.62, k = Math.max(0, t - 2.1 - Math.abs(i - 2) * 0.1), f = 0.5 * k + 4.4 * k * k * k, r = SUN_R * 0.78; b.visible = k > 0; b.position.set(S.x + Math.cos(a) * (r + f), S.y - 8 + Math.sin(a) * (r + f * 0.8) - 0.5 * k * k, S.z + SUN_R * 0.75 + k * 3); b.rotation.set(k * (1 + i * 0.3), k * 1.4, a + PI / 2); b.scale.setScalar(0.7); st.lights.set(i, b.position.x, b.position.y, b.position.z + 1, 7, '#ffc65a', b.visible ? Math.min(1, k * 2) : 0); });
    }
    if (cut !== '4a') this.chain.count = this.chain.instanceMatrix.count; if (cut === '3c') this.wrap.count = this.wrap.instanceMatrix.count; this.chain.visible = cut !== '4a';
  }
}
/** Zitadelle von weit: ein Bündel schwarzer Nadeln, unten Schmiedeglut */
function citadel() {
  const k = kit(THEMES.citadel, 2), g = k.g, r = rng(8), wall = k.stone({ c: '#5a4a62', lo: '#2a1e34', topAmt: 0.1 }), fire = k.glow('#ff8a34', 1, { flicker: true }); const needle = (x: number, z: number, w: number, y0: number, y1: number) => { const h = y1 - y0; g.add(lathe([[w * 1.5, 0], [w * 1.1, h * 0.2], [w * 0.9, h * 0.72], [w * 1.2, h * 0.76], [w * 0.7, h * 0.84], [0.04, h]], 7).move(x, y0, z), wall); for (let i = 1; i < 5; i++) g.add(box(w * 0.3, h * 0.035, 0.3).move(x + (i % 2 ? w * 0.25 : -w * 0.25), y0 + h * (0.14 * i), z + w * 1.0), fire); };
  g.add(lathe([[3.2, 0], [2.7, 6], [2.3, 20], [2.2, 33], [3.1, 34], [3.1, 35.4], [2.6, 35.4], [2.6, 34.6], [0, 34.6]], 10).move(0, -38, 0), wall); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.add(box(0.7, 1.3, 0.5).rotY(a).move(Math.sin(a) * 2.8, -2.7, Math.cos(a) * 2.8), wall); }
  for (let i = 0; i < 22; i++) { const a = r.range(0, TAU), d = r.range(4, 22); needle(Math.sin(a) * d, Math.cos(a) * d * 0.8, r.range(0.9, 2), -40, -40 + r.range(12, 34) * (1.1 - d / 34)); } g.add(ico(1, 2).scale(60, 9, 40).rough(3, 0.12, 4).move(0, -44, 0), { c: '#4a3c4e', lo: '#241a2e' }); for (let i = 0; i < 16; i++) { const a = r.range(0, TAU), d = r.range(5, 20); g.add(ico(r.range(0.5, 1.2), 0).move(Math.sin(a) * d, -35 + r.range(-1, 2), Math.cos(a) * d * 0.8 + 3), fire); } return g.build();
}
