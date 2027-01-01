/** Kapitelenden und Schlussfilm: der Hof der Letzten Glut. Feuer im Ursprung, hinten (−z) die Mauer, dahinter fällt das Land ab; dort geht am Ende die Sonne auf. */
import * as THREE from 'three';
import type { FilmCast, FilmId } from '../../../contracts/film';
import type { FigureLook } from '../../../contracts/sim';
import { noise3 } from '../../core/noise';
import { THEMES } from '../../environment/theme';
import { Geo, SURF } from '../../geo/Geo';
import { blade, box, ico } from '../../geo/Part';
import { B } from '../../figures/core/rig';
import { C, type Pose } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { act, breathe, tremble } from '../act';
import { blink, lowBowl, noLamp } from '../cast/kit';
import { COURT, MORNING } from '../moods';
import { acting, type Hands, type Puppet, type Role } from '../puppet';
import type { FilmStage } from '../stage';
import { kit, mix, named, PI, rng, SetBase, smooth, TAU, type Shot } from './common';
import { lanternGeo } from './dark';
import { frostView } from './pass';

/** vom Feuer zur schwarzen Sonne, wie in der Stimmung COURT */ const TO_SUN = new THREE.Vector3(0.12, 0.42, -1).normalize();
/** so viele Splitter bringt die Gruppe bis zu diesem Kapitel heim */
const WON: Partial<Record<FilmId, number>> = { k_woods: 1, k_valtheris: 2, k_sanctum: 3, k_ashlands: 4 };
/** Mauer und wer dahinter steht */ const WALL = -14, STAND = -12.7, WALL_H = 1.02;
const floor = (x: number, z: number) => { const d = Math.hypot(x, z); return (noise3(x * 0.3, 1, z * 0.3, 3) - 0.5) * 0.5 * smooth(9, 16, d) * smooth(WALL + 1, WALL + 4, z) + (noise3(x * 1.3, 2, z * 1.3, 4) - 0.5) * 0.05 - 7 * smooth(-19, -44, z) + (noise3(x * 0.12, 5, z * 0.12, 6) - 0.5) * 2.4 * smooth(-20, -34, z); };
/** Reesa: hält den Splitter in beiden Händen, gibt ihn frei und sieht ihm nach */
const GIVE = act({ hip: [0, 0, 0], spine: [0.08, 0, 0], chest: [0.12, 0, 0], head: [0.4, 0, 0.02], R: [0.16, -0.5, 0.6], L: [-0.16, -0.5, 0.6], dR: [0.5, 0.4, 0.8], dL: [-0.5, 0.4, 0.8] }, [
  { t: 0 }, { t: 1.6, head: [0.44, 0.02, 0.03], chest: [0.1, 0, 0] }, { t: 2.5, head: [0.3, 0, 0], chest: [0.16, 0, 0], spine: [0.1, 0, 0], hip: [0, -0.03, 0.02] }, { t: 3.3, head: [0.06, 0, 0], chest: [-0.02, 0, 0], spine: [-0.02, 0, 0], hip: [0, 0, 0.05], R: [0.0, -0.1, 0.86], L: [-0.0, -0.1, 0.86] },
  { t: 4.3, R: [-0.3, -0.24, 0.74], L: [0.3, -0.24, 0.74], dR: [-0.1, 0.5, 0.8], dL: [0.1, 0.5, 0.8], head: [0.02, 0, -0.03] }, { t: 5.8, R: [-0.22, -0.74, 0.38], L: [0.22, -0.74, 0.38], dR: [0, -0.2, 1], dL: [0, -0.2, 1], head: [0.05, -0.05, 0.04] }, { t: 16, R: [-0.2, -0.82, 0.26], L: [0.2, -0.82, 0.26], head: [-0.02, 0, 0.03] }]);
/** Reesa an der Mauer: Augen zu, ein Atemzug, dann sieht sie auf; die Hand geht an die Brust */
const MORN = act({ hip: [0, 0, 0], spine: [0.04, 0, 0], chest: [0.06, 0, 0], head: [0.2, 0.08, 0.03], R: [-0.16, -0.72, 0.46], L: [0.22, -0.72, 0.42], dR: [0, 0, 1], dL: [0, 0, 1] }, [
  { t: 0 }, { t: 2, head: [0.24, 0.05, 0.03], chest: [0.1, 0, 0] }, { t: 3.4, head: [0.02, 0, 0], chest: [-0.04, 0, 0], spine: [0, 0, 0] }, { t: 4.6, head: [-0.1, -0.02, -0.03] }, { t: 6.2, head: [-0.08, -0.05, 0.06], chest: [0, 0, 0] }, { t: 8, head: [-0.12, 0.02, 0.08] }, { t: 11, head: [-0.1, 0, 0.05] }]);
/** Zeit in `MORN` für die Nahaufnahme: Solange Reesa erzählt, hält sie die Augen zu; danach sieht sie auf und sagt „Da ist sie“ */
const wake = (t: number) => (t < 2 ? t : t < 9 ? 2 + (0.6 * (t - 2)) / 7 : t - 6.4);
/** Verlorener vor der Mauer: das Licht trifft ihn, er wendet sich ab */
const SHY = act({ hip: [0, -0.1, 0], spine: [0.34, 0, 0], chest: [0.24, 0, 0], head: [0.05, 0, 0.15], R: [-0.12, -0.2, 0.9], L: [0.14, -0.34, 0.8], dR: [0, 0, 1], dL: [0, 0, 1] }, [{ t: 0 }, { t: 0.4, R: [0.4, 0.42, 0.55], L: [-0.36, 0.3, 0.6], dR: [0.6, 0.6, 0], dL: [-0.6, 0.6, 0], head: [0.3, 0.45, 0.2], spine: [-0.1, -0.2, 0], chest: [-0.1, -0.3, 0], hip: [0, -0.16, -0.12] }, { t: 1.8, spine: [0.1, -0.3, 0], head: [0.4, 0.6, 0.1] }, { t: 6, R: [0.42, 0.36, 0.5], head: [0.45, 0.65, 0.1], hip: [0, -0.2, -0.1] }]);

type Who = 'veyra' | 'brannoc' | 'talla' | 'maera' | 'corvin' | 'ysolde';
/** Platz am Feuer (x, z) und an der Mauer (x) */
const FOLK: Record<Who, { fire: [number, number]; wall: number }> = { veyra: { fire: [2.15, 0.35], wall: 0 }, talla: { fire: [-3.1, -0.4], wall: -2.2 }, brannoc: { fire: [-2.6, -2.1], wall: 3.0 }, maera: { fire: [-3.0, 2.5], wall: -3.6 }, corvin: { fire: [3.6, -1.6], wall: 4.4 }, ysolde: { fire: [4.9, 1.3], wall: -1.1 } };
/** Plätze der Gruppe am Feuer und im Schlussbild an der Mauer */
const PARTY: [number, number][] = [[-0.9, -2.7], [0.8, -2.9], [2.3, -2.6], /* in der Lücke zwischen Talla und Brannoc: weiter rechts verdeckte der Stab des ersten Helden das Gesicht */ [-4.1, -3]], EDGE = [1.85, -4.9, 5.7, -6.1];
/** Neigt die Haltung des Spiels: Blick und Brust heben sich, ein Arm geht hoch */
const lift = (P: Pose, k: number, arm = 0) => { P[C.head]! -= 0.22 * k; P[C.chest]! -= 0.1 * k; if (arm > 0) { const a = Math.min(1, arm), to = [0.32, 0.86 + 0.1 * (arm - a), 0.24]; P[C.two] = P[C.two]! * (1 - a); for (let i = 0; i < 3; i++) P[C.L + i] = P[C.L + i]! + (to[i]! - P[C.L + i]!) * a; } };

export class CourtSet extends SetBase {
  private folk = {} as Record<Who, Puppet>; private party: Puppet[] = []; private lost: Puppet[] = []; private flame!: THREE.Mesh; private shards: THREE.Mesh[] = []; private lamp!: THREE.Mesh; private won = 0; private night = new THREE.Group(); private e = new THREE.Vector3(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private cut = '';
  static *build(st: FilmStage, cast: FilmCast, film: FilmId): Steps<CourtSet> {
    const s = new CourtSet(st), T = THEMES.hub, r = rng(23), end = film === 'k_citadel' || film.startsWith('f_'); s.won = WON[film] ?? 0; s.group.add(s.night);
    st.mesh(st.land(floor, -34, 34, -60, 14, 60, 66, { c: '#8b7f6c', lo: '#4a4048', top: '#8f8a58', topAmt: 0.3, vary: 0.12, surf: SURF.leaf }), s.group, false); yield;
    // Pflaster um das Feuer, ausgetretener Weg zur Mauer
    const k = kit(T, 11), g = k.g; for (let ring = 0; ring < 7; ring++) { const R = 2.1 + ring * 0.92, n = Math.round((TAU * R) / 1.02); for (let i = 0; i < n; i++) { if (ring > 4 && r.next() < 0.18 * (ring - 3)) continue; const a = (i / n) * TAU + ring * 0.7 + r.range(-0.04, 0.04), x = Math.sin(a) * R, z = Math.cos(a) * R; g.add(box(0.92, 0.09, 0.84, 0.03).rough(0.03, 2, i + ring * 40).rotY(a + r.range(-0.08, 0.08)).move(x, floor(x, z) - 0.045 + r.range(0, 0.016), z), k.stone({ c: ['#b39a80', '#a68f7a', '#bca58a'][i % 3]!, topAmt: 0, vary: 0.16 })); } }
    for (let i = 0; i < 26; i++) { const z = -8.6 - i * 0.17, x = r.range(-1.7, 1.7); g.add(box(0.8, 0.08, 0.7, 0.03).rough(0.03, 2, i).rotY(r.range(0, 3)).move(x, floor(x, z) - 0.05, z), k.stone({ topAmt: 0.1 })); }
    k.masonry(26, WALL_H, 0.62, k.stone({ topAmt: 0.35 }), { z: WALL, y: -0.05, bh: 0.34, bw: 0.72 }); for (let i = 0; i < 22; i++) g.add(box(1.2, 0.13, 0.78, 0.04).rough(0.02, 2, i).move(-12.6 + i * 1.2, WALL_H - 0.06, WALL), k.stone({ topAmt: 0.5 })); for (const x of [-9.4, 9.4]) { k.masonry(1.5, 3.1, 1.5, k.stone({ topAmt: 0.3 }), { x, z: WALL, bh: 0.45, bw: 0.75 }); g.add(box(1.9, 0.3, 1.9, 0.06).move(x, 3.05, WALL), k.stone()); } st.mesh(g, s.group); yield;
    s.prop('campfire', 0, 0, 0, 0, -0.85, 1.7, T); yield; const f = kit(T, 3); for (let i = 0; i < 8; i++) { const a = i * 2.4, d = i ? 0.34 : 0; f.flame(Math.sin(a) * d, 0, Math.cos(a) * d, i ? 0.24 + (i % 3) * 0.07 : 0.5, i % 2 ? '#ff9a34' : '#ffc258'); } f.sparks(26, 0, 0.4, 0, { r: 0.5, h: 4.4, s: 0.024 }); s.flame = st.mesh(f.g, s.group, false); s.flame.position.y = 0.3; yield;
    // Der Hof ringsum: Portal, Zelte, Vorräte. In der Blickachse zur Mauer bleibt es frei.
    for (const [kd, v, x, z, a, q] of [['b_portal', 1, -8.6, -7.2, 0.75, 0.8], ['tent', 0, 8.4, -7, -0.7, 1.15], ['tent', 1, -8.2, 3.6, 1.5, 1.1], ['tent', 2, 8.6, 4.2, -1.5, 1.1], ['banner', 0, -5.2, -10.4, 0.2, 1.2], ['banner', 1, 5.4, -10.4, -0.2, 1.2], ['lantern', 0, -4.4, -7.2, 0, 1], ['lantern', 0, 4.6, -7, 0, 1], ['crate', 0, 6, -5, 0.3, 1], ['barrel', 0, 6.8, -4.6, 0, 1], ['log', 0, -4.8, 4.8, 0.9, 1], ['table', 0, 5.4, 5.6, 0.4, 1], ['tree_pine', 0, -13, -10, 0, 1.3], ['tree_pine', 1, 13, -11, 1, 1.35], ['tree_pine', 0, -15, 0, 2, 1.4], ['tree_pine', 1, 15.5, -2, 0, 1.4], ['tree_dead', 0, -7, -21, 1, 1.4], ['tree_dead', 1, 9, -23, 2, 1.5], ['rock_large', 0, 7, -18.6, 0.4, 0.8], ['bush', 0, -3.4, -18, 0, 1]] as const) { s.prop(kd, v, x, floor(x, z) - 0.04, z, a, q, T); yield; }
    const grass = new Geo(9); for (let i = 0; i < 6; i++) { const a = i * 1.9; grass.add(blade(0.22 + (i % 3) * 0.08, 0.022, 0.75, 2).rotY(a).move(Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09), { c: '#8f8a58', lo: '#3f4230', surf: SURF.leaf, noAo: true, sway: 0.07, y0: 0, y1: 0.32 }); } const at: { x: number; y: number; z: number; r: number; s: number }[] = []; for (let i = 0; i < 620; i++) { const x = r.range(-13, 13), z = r.range(-26, 8); if (Math.hypot(x, z) < 7.8 || Math.abs(z - WALL) < 0.6 || (Math.abs(x) < 2 && z > WALL && z < -7)) continue; at.push({ x, y: floor(x, z) - 0.03, z, r: i, s: r.range(0.6, 1.4) }); } st.spread(grass, s.group, at); yield;
    if (film.startsWith('f_')) { s.pass = frostView(st); s.group.add(s.pass.root); yield; }
    // Splitter: der von Reesa und die heimgebrachten
    for (let i = 0; i <= s.won; i++) { const p = kit(T, 30 + i); p.g.add(ico(1, 0).scale(0.045, 0.125, 0.038).rough(0.014, 20, i + 3), p.glow('#ffd27a', 1)); const m = new THREE.Mesh(st.own(p.g.build()), st.mat); s.night.add(m); s.shards.push(m); }
    yield* s.people(cast, end); return s;
  }
  private *people(cast: FilmCast, end: boolean): Steps {
    const { st } = this, mine = (id: string, role: Role, detail: number, look?: FigureLook) => named(id, detail, look), add = (m: Parameters<typeof this.puppet>[0], role: Role) => this.puppet(m, role), now = () => this.now, on = () => this.glad;
    const reesa: Role = { soft: 0.7, after: noLamp, play: (P, t, dt, me) => { (end ? this.dawn : this.give)!(P, t, dt, me); }, hands: (t: number, o: Hands) => { if (end) { const k = smooth(5, 6.6, t) * Number(this.cut === 's6'); o.L = this.b.set(-0.02, 1.16, 0.17); o.kL = k; return; } const k = smooth(4.2, 3.4, t); o.kR = o.kL = k; this.palm(t, this.a); this.b.copy(this.a); this.a.x -= 0.07; this.a.y -= 0.05; this.b.x += 0.07; this.b.y -= 0.06; o.R = this.a; o.L = this.b; },
      mien: (t) => (end ? { lids: this.cut === 's6' ? Math.max(blink(t, [5.4, 8.1], 0.06), smooth(3.3, 2.6, t) * 0.98) : blink(t, [3, 6], 0.1), smile: 0.2 + 0.75 * smooth(3.4, 7, t), brows: 0.3 + 0.3 * smooth(3, 4.4, t), tilt: 0.9, talk: Math.max(0.16 * smooth(3.2, 4, t) * smooth(6.4, 5.2, t), this.cut === 's6' ? smooth(4.02, 4.14, t) * smooth(4.98, 4.84, t) * (0.18 + 0.5 * Math.abs(Math.sin(t * 9.2))) : 0) } : { lids: blink(t, [1.3, 4.6, 6.2], 0.28 * smooth(3, 2.4, t)), smile: 0.25 + 0.5 * smooth(3.6, 5.6, t), look: [0, -0.6 * smooth(3, 2.4, t)] as [number, number], brows: 0.3, tilt: 0.7 }) };
    this.give = acting(GIVE, (P, t) => { breathe(P, t, 1.2, 0.25); tremble(P, t, 0.2 * smooth(3.4, 2.6, t)); }); this.dawn = acting(MORN, (P) => breathe(P, this.air, 1.5, 0.22)); this.folk.veyra = add(yield* mine('npc_veyra', reesa, 1), reesa);
    // Die anderen behalten ihre eigene Haltung aus dem Spiel und heben den Blick, wenn es hell wird
    const n = (id: Who, arm: (t: number) => number = () => 0, low = 0): Role => ({ soft: 0.4, play: (P, t) => { const k = on(); lift(P, k, arm(now())); P[C.head]! += low * (1 - k); if (id === 'maera') lowBowl(P); P[C.head + 1]! += 0.12 * Math.sin(t * 0.6 + id.length); } });
    for (const [id, role] of [['talla', n('talla', (t) => (1 + 0.8 * Math.max(0, Math.sin(t * 7))) * smooth(1.7, 2.3, t) * smooth(6.6, 5.4, t)) /* bei „Ihr seid die Ersten“ */], ['brannoc', n('brannoc', undefined, 0.3)], ['maera', n('maera', undefined, 0.34)], ['corvin', n('corvin')], ['ysolde', n('ysolde')]] as const) { this.folk[id] = add(yield* mine('npc_' + id, role, end || id === 'maera' ? 0.8 : 0.6), role); yield; }
    const all = [{ id: cast.hero.classId as string, look: cast.hero.look }, ...(cast.mate ? [{ id: cast.mate.defId, look: cast.mate.look }] : []), ...(cast.more ?? []).map((m) => ({ id: m.classId as string, look: m.look }))].slice(0, 4);
    for (const [i, m] of all.entries()) { const role: Role = { tint: m.look.tint, soft: 0, ease: true, play: (P, t) => { lift(P, on() * 0.7); P[C.head + 1]! += 0.1 * Math.sin(t * 0.5 + i * 2); } }; this.party.push(add(yield* mine(m.id, role, 0.8, m.look), role)); yield; }
    if (this.won === 2) { const m = yield* named('lost', 0.65); for (let i = 0; i < 5; i++) this.lost.push(add(m, { soft: 0.8, play: acting(SHY, (P, t) => { breathe(P, t + i, 1.2, 0.4); tremble(P, t + i, 0.8); }) })); }
    if (end) { this.lamp = new THREE.Mesh(st.own(lanternGeo().build()), st.mat); this.lamp.scale.setScalar(1.15); this.group.add(this.lamp); }
  }
  /** Der verschneite Pass hinter der Mauer, nur in den Filmen der Frostkrone */ private pass: ReturnType<typeof frostView> | null = null;
  private give: Role['play']; private dawn: Role['play']; /** Zeit in der Antwort des Hofs; vorher negativ */ private now = -9; /** wie weit das Licht die Gesichter erreicht hat */ private glad = 0; /** Schnittzeit für den Atem */ private air = 0;
  /** Splitter in Reesas Händen, im Raum ihrer Figur */
  private palm(t: number, o: THREE.Vector3) { const k = smooth(2.2, 3.3, t); return o.set(0, 1.12 + 0.2 * k + 0.006 * Math.sin(t * 2), 0.4 + 0.12 * k); }
  enter(cut: string) {
    this.cut = cut; const { folk, party, st } = this, end = cut[0] === 's', wall = end; for (const p of this.cast) { p.reset(); p.root.visible = true; } this.night.visible = !end;
    for (const id of Object.keys(folk) as Who[]) { const f = FOLK[id], p = folk[id]; if (wall) p.at(f.wall, floor(f.wall, STAND), STAND - (id === 'veyra' ? 0.12 : 0), PI + f.wall * 0.04); else p.at(f.fire[0], 0, f.fire[1], Math.atan2(-f.fire[0], -f.fire[1])); }
    if (!wall) folk.veyra.root.rotation.y = -PI / 2 + 0.42; party.forEach((p, i) => { if (wall) p.at(EDGE[i]!, 0, STAND + 0.1 + (cut === 's6' && !i ? 1.7 /* einen Schritt dahinter, sonst schneidet die Nahaufnahme von Veyra dem großen Helden den Kopf ab */ : 0), PI); else { const [x, z] = PARTY[i]!; p.at(x, 0, z, Math.atan2(-x, -z)); } });
    this.lost.forEach((p, i) => { p.root.visible = cut === 'g3v'; const x = -4.4 + i * 2.2 + (i % 2) * 0.5, z = -17.2 - (i % 3) * 1.5; p.at(x, floor(x, z), z, 0.1 * (i - 2)); }); if (this.lamp) this.lamp.position.set(0.62, WALL_H + 0.46, WALL + 0.12);
    if (this.pass) this.pass.root.visible = cut === 's8' || cut === 's9';
    if (cut === 's6') st.reach(0, 1.2, STAND, 3); else if (end) st.reach(0, 0.6, STAND, 8); else if (cut === 'g3v') st.reach(0, 0.5, -16, 9); else st.reach(0, 1, -0.4, 6);
  }
  update({ cut, t, dt, live }: Shot) {
    const { st, e, folk } = this, puls = 0.9 + 0.1 * Math.sin(live * 7.3) * Math.sin(live * 3.1), end = cut[0] === 's', T = cut === 'g1' ? t : cut === 'g2' ? t + 7 : t + 10.2, flare = end ? 0 : smooth(8.3, 8.8, T), surge = 1 + 0.45 * flare + 0.6 * flare * Math.exp(-Math.max(0, T - 8.6) * 1.4);
    if (this.pass) this.pass.melt(cut === 's9' ? smooth(0.8, 6.5, t) : 0, live);
    const W = cut === 's6' ? wake(t) : t; this.air = t; this.now = cut.startsWith('g3') ? t : cut === 'g2' ? -1 : -9; this.glad = end ? smooth(0, 2, t) * 0.5 : smooth(8.4, 9.6, T) * (cut === 'g3s' ? smooth(1.2, 3, t) : 1);
    st.mood(end ? MORNING : COURT); this.flame.scale.set(0.8 + 0.25 * surge, 0.8 * surge * (0.97 + 0.03 * puls), 0.8 + 0.25 * surge);
    for (const p of this.cast) if (p.root.visible && !this.lost.includes(p)) p.tick(p === folk.veyra ? (end ? W : T) : live, dt);
    st.lampA.color.set('#ffae58'); st.lampA.position.set(0, 1.5 + 0.5 * flare, 0); st.lampA.distance = 13 + 11 * flare; st.lampA.intensity = (end ? 4 : 26 + 62 * flare) * puls; st.lampB.intensity = 0;
    if (!end) {
      this.shine(cut, t, T, live); st.lights.set(12, 0, 1.2 + 0.3 * surge, 0, 2.2 * surge, '#ff9a3c', 0.28 * puls); if (cut === 'g1') { st.lampB.color.set('#ffc46a'); st.lampB.distance = 5; st.lampB.position.copy(this.shards[this.won]!.position); st.lampB.position.z += 0.25; st.lampB.intensity = 3.2 * smooth(5, 3.4, t); }
      // Das Licht läuft vom Feuer aus über die Mauer hinaus
      if (cut === 'g3v') { const F = -11.5 - 15 * smooth(0.3, 3.6, t); st.front.value.set(0, 1, F, 1.6); st.lampB.color.set('#ffb869'); st.lampB.position.set(0.5, 5, -12); st.lampB.distance = 22; st.lampB.intensity = 90 * smooth(0.2, 2.4, t); this.lost.forEach((p, i) => { const z0 = -17.2 - (i % 3) * 1.5, q = t - (0.7 + (i % 3) * 0.5), back = 2.6 * smooth(0.3, 4, q); p.root.position.z = z0 - back; p.root.position.y = floor(p.root.position.x, z0 - back); p.tick(Math.max(0, q), dt); for (const g of [0, 1]) { p.fig.boneWorld(B.head, e, (g ? 1 : -1) * 0.035, 0.1, 0.1); st.lights.set(14 + i * 2 + g, e.x, e.y, e.z, 0.2, '#8dffe6', smooth(0.9, 0, q)); } }); }
      return;
    }
    const L = this.lamp.position, dim = cut === 's6' ? 1 - 0.75 * smooth(2.8, 6, W) : cut === 's5' ? 0.7 : 0.2; st.lights.set(0, L.x, L.y - 0.27, L.z, 0.5, '#ffc860', dim * puls); this.lamp.rotation.y = 0.3; if (cut === 's6') { st.lampB.color.set('#ffd9a0'); st.lampB.position.set(0.3, 1.9, -15.4); st.lampB.distance = 7; st.lampB.intensity = 2 + 5 * smooth(2.6, 4.6, W); }
  }
  /** Weg der Splitter: Händen entgleiten, ins Feuer steigen, dort umeinander kreisen; im vierten Kapitel gemeinsam zum Himmel */
  private shine(cut: string, t: number, T: number, live: number) {
    const { st, e, shards, won, folk } = this, join = smooth(7.3, 8.5, T), up = cut === 'g3a' ? smooth(0.4, 3.6, t) ** 2 : 0;
    shards.forEach((m, i) => {
      const a = (i / shards.length) * TAU + live * (0.7 + 1.4 * join), R = mix(0.52, 0.2, join) * (1 + 1.6 * up), y = 1.95 + 0.05 * Math.sin(live * 1.9 + i) + 0.15 * join; e.set(Math.sin(a) * R, y, Math.cos(a) * R).addScaledVector(TO_SUN, 48 * up);
      if (i === won) { const k = smooth(3.25, 6.6, T); if (k < 1) { this.palm(T, this.b).y += 0.05; folk.veyra.root.updateMatrixWorld(true); folk.veyra.root.localToWorld(this.b); this.b.lerp(e, k); this.b.y += 0.5 * Math.sin(k * PI); e.copy(this.b); } }
      const big = cut === 'g3a' ? 1 : 1 - 0.6 * smooth(8.5, 9.4, T); m.position.copy(e); m.rotation.set(0.15, live + i, 0.1); m.scale.setScalar(big); m.visible = cut === 'g3a' || T < 10.2 || !cut.startsWith('g3'); st.lights.set(i, e.x, e.y, e.z, (i === won ? 0.62 : 0.5) * (1 + 0.8 * join + 2 * up), '#ffc860', m.visible ? 0.9 * big : 0);
      if (up > 0) { this.a.copy(e).addScaledVector(TO_SUN, -Math.min(48 * up, 9)); st.streaks.set(i, e, this.a, 0.22, '#ffd27a', Math.min(1, up * 6)); }
    });
    if (cut === 'g3a') { const k = smooth(1.6, 3.6, t); this.a.set(0, 1.6, 0); this.b.set(7.2, 1.6 + 25.2, -60).lerp(this.a, 1 - k); st.streaks.set(6, this.b, this.a, 1.3, '#ffc45e', 0.9 * k); st.streaks.set(7, this.a, this.b, 0.5, '#ffd58a', 0.9 * k); st.lights.set(11, 7.2, 26.8, -60, 26 * smooth(2.8, 4.2, t), '#ffc45e', 0.8 * smooth(2.8, 4.2, t)); }
  }
}
