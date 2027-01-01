/** Schlussbild (Etappe 8): der Garten des Sommerhauses mit Linns Laterne und, bei z = −60, der Hügel darüber, auf dem alle aus der Zuflucht den Sonnenaufgang sehen. */
import '../../props/parts/plan_morning';
import * as THREE from 'three';
import type { FilmCast } from '../../../contracts/film';
import type { FigureLook } from '../../../contracts/sim';
import { noise3 } from '../../core/noise';
import { THEMES } from '../../environment/theme';
import { Geo, SURF } from '../../geo/Geo';
import { blade } from '../../geo/Part';
import { C, type Pose } from '../../figures/anim/pose';
import type { Steps } from '../../figures/core/tables';
import { breathe } from '../act';
import { asActor, lowBowl, noLamp } from '../cast/kit';
import { Tread } from '../cast/tread';
import { DAWN, MORNING } from '../moods';
import type { Puppet, Role } from '../puppet';
import type { FilmStage } from '../stage';
import { mix, named, PI, rng, SetBase, smooth, TAU, type Shot } from './common';
import { lanternGeo } from './dark';

const T = THEMES.morningland, TOP = -60, HIGH = 5.6;
/** Garten eben, dahinter steigt das Land zum Hügel an und fällt nach Osten wieder ab */
const land = (x: number, z: number) => { const d = z - TOP, hill = HIGH * Math.exp(-(x * x) / 420 - (d * d) / (d > 0 ? 190 : 120)); return hill - 12 * smooth(TOP - 12, TOP - 70, z) + (noise3(x * 0.2, 1, z * 0.2, 4) - 0.5) * 0.35 * smooth(7, 14, Math.hypot(x, z)) * smooth(2, 9, Math.abs(d)); };
/** Vor dem Sonnenaufgang: blaugrau mit warmem Rand, keine schwarze Sonne mehr am Himmel */
const GREY = { ...DAWN, sky: { ...DAWN.sky, zen: '#3d4a78', mid: '#8a86ac', hor: '#e8a98a', sun: '#ffc27a', r: 0.05, halo: 0.45, stars: 0.35, clouds: 0.5, lit: '#e9b8a8', rays: 0.1 }, disc: [0.02, -0.06, -1] as [number, number, number], keyC: '#c9cdf0', keyI: 1.7, amb: '#a4a8d4', ambG: '#7d7486', ambI: 1.05, fog: '#a295ae', near: 30, far: 170 };
const SUN = { ...MORNING, disc: [0.02, 0.1, -1] as [number, number, number] };

/** Reihe auf dem Hügel: Reesa in der Mitte, die anderen links und rechts */
const ROW: [id: string, x: number, z: number][] = [['npc_brannoc', -4.7, 0.3], ['npc_maera', -3.2, 0.1], ['npc_talla', -1.7, 0.25], ['npc_veyra', 0, -0.5], ['npc_corvin', 1.9, 0.2], ['npc_ysolde', 3.4, 0.1], ['npc_guest_shepherd', 5, 0.5]];
/** Freunde aus den Kapiteln dazwischen, eine eigene Reihe: Jorid, Tarik, Swantje, Frauke, Greta */
const FRIENDS: [id: string, x: number, z: number][] = [['npc_guest_lodge', -3.6, 0.1], ['npc_tarik', -1.9, 0.3], ['npc_swantje', 0, 0], ['npc_frauke', 1.7, 0.25], ['npc_greta', 3.6, 0]];
/** Plätze der Gruppe dahinter */ const BACK: [number, number][] = [[-0.9, 1.9], [0.9, 2], [2.6, 2.1], [-2.5, 2.1]];
/** In der zweiten Fahrt (m5) die Lücken dort: Sonst verschwand der Zweite hinter Corvin, sein Stab ragte aus dessen Hut */ const BACK_M5: [number, number][] = [[-0.9, 1.9], [2.5, 2], [4.4, 2.1], [-2.5, 2.1]];
/** Auf der großen Gartenbank: Gestalt, Größe, Platz (x) am Anfang und am Ende. Edda und Halvar rücken auseinander, Albrecht setzt sich in die Mitte */
const BENCH: [id: string, size: number, from: number, to: number][] = [['npc_albrecht', 1.25, 0.62, 0.62], ['frost_nurse', 1.1, -0.02, -0.42], ['snow_warden', 1.15, 1.42, 1.8]];
/** Oberkante der Sitzfläche und wo die Füße davor stehen (m) */ const SEAT = 0.93, TOES = -2.12, MID = -2.76;
/** Wann Albrecht sich setzt (s) */ const SIT = [3.6, 5.2] as const;
export class GardenSet extends SetBase {
  private garden = new THREE.Group(); private hill = new THREE.Group(); private row: Puppet[] = []; private friends: Puppet[] = []; private party: Puppet[] = []; private bench: Puppet[] = []; private feet: Tread[] = []; private air = 0; private lamp!: THREE.Mesh; private glad = 0; private greta = 0;
  static *build(st: FilmStage, cast: FilmCast): Steps<GardenSet> {
    const s = new GardenSet(st), r = rng(41); s.group.add(s.garden, s.hill);
    st.mesh(st.land(land, -46, 46, -190, 18, 74, 120, { c: '#93a463', lo: '#5d6f45', top: '#b9b469', topAmt: 0.35, vary: 0.12, surf: SURF.leaf }), s.group, false); yield;
    const put = (kind: string, v: number, x: number, z: number, a: number, q: number, on: THREE.Group) => s.prop(kind, v, x, land(x, z) - 0.02, z, a, q, T, on);
    for (const [k, v, x, z, a, q] of [['farmhouse', 0, 7.5, -9, -0.5, 1.5], ['farmhouse', 1, -8.5, -9.5, 0.5, 1.4], ['sun_gate', 0, -0.4, -7.2, 0, 1.5], ['garden_bench', 0, 0.6, -3, 0, 1.9], ['garden_bench', 1, -3.4, -0.6, 1.1, 1.1], ['apple_tree', 0, -5.4, -4.6, 0, 1.3], ['apple_tree', 1, 5.6, -4.4, 1, 1.25], ['sundial', 0, 3.6, 0.2, 0.3, 1]] as const) { put(k, v, x, z, a, q, s.garden); yield; }
    for (const [x, z, a, v] of [[-1.5, -0.5, 0.2, 0], [1.5, -0.6, -0.2, 1], [-2.7, -1.9, 0.4, 1], [3.2, -1.8, -0.5, 0], [-4.4, 1.4, 1.2, 0], [4.6, 1.9, -1, 1]] as const) put('flower_bed', v, x, z, a, 0.95, s.garden);
    put('stump', 0, 0, 0, 0, 0.62, s.garden); s.lamp = new THREE.Mesh(st.own(lanternGeo().build()), st.mat); s.lamp.scale.setScalar(1.35); s.lamp.position.set(0, 1.02, 0); s.garden.add(s.lamp); yield;
    for (const [k, v, x, z, a, q] of [['apple_tree', 0, -10, TOP + 5, 0, 1.4], ['apple_tree', 1, 10.5, TOP + 6, 2, 1.5], ['fence', 0, -7.5, TOP - 0.5, 0.2, 1.1], ['fence', 1, 8, TOP - 0.4, -0.2, 1.1], ['flower_bed', 0, -5.8, TOP - 1.6, 0, 0.9], ['flower_bed', 1, 6.4, TOP - 1.4, 0, 0.9], ['haystack', 0, 12, TOP - 24, 0, 1.6], ['farmhouse', 0, -20, TOP - 46, 0.6, 1.8], ['farmhouse', 1, 17, TOP - 58, -0.4, 1.8], ['apple_tree', 0, 6, TOP - 40, 0, 1.8], ['apple_tree', 1, -9, TOP - 36, 0, 1.8]] as const) put(k, v, x, z, a, q, s.hill); yield;
    const grass = new Geo(9); for (let i = 0; i < 6; i++) { const a = i * 1.9; grass.add(blade(0.24 + (i % 3) * 0.08, 0.024, 0.75, 2).rotY(a).move(Math.sin(a) * 0.09, 0, Math.cos(a) * 0.09), { c: '#a7b765', lo: '#55673c', surf: SURF.leaf, noAo: true, sway: 0.08, y0: 0, y1: 0.3 }); }
    const tuft = (n: number, cz: number, wide: number, deep: number, bare: (x: number, z: number) => boolean) => Array.from({ length: n }, () => { const x = r.range(-wide, wide), z = cz + r.range(-deep, deep); return { x, y: land(x, z) - 0.02, z, r: r.range(0, TAU), s: r.range(0.8, 1.3) }; }).filter((p) => !bare(p.x, p.z));
    const thick = 0.5 + 0.5 * st.d.q.detail; st.spread(grass, s.garden, tuft(Math.round(420 * thick), -1, 10, 7, (x, z) => Math.hypot(x, z) < 0.7)); st.spread(grass, s.hill, tuft(Math.round(700 * thick), TOP, 13, 9, () => false)); yield;
    yield* s.people(cast); return s;
  }
  private *people(cast: FilmCast): Steps {
    const lift = (P: Pose, k: number) => { P[C.head]! -= 0.16 * k; P[C.chest]! -= 0.08 * k; };
    for (const [i, [id, scale, from, to]] of BENCH.entries()) {
      const m = asActor(yield* named(id, 0.85)), { body } = m.rig, LL = body.legU + body.legL, y = land(from, TOES), wide = 0.16 * scale, spot = (x: number, f: 'R' | 'L') => ({ x: x + (f === 'L' ? wide : -wide), y, z: TOES + (f === 'L' ? 0.06 : 0), a: f === 'L' ? 0.16 : -0.16 }), first = to < from ? 'R' as const : 'L' as const, then = first === 'R' ? 'L' as const : 'R' as const;
      const feet = new Tread({ R: spot(from, 'R'), L: spot(from, 'L') }, from === to ? [] : [{ f: first, t: 1.1 + i * 0.25, d: 0.5, to: spot(to, first) }, { f: then, t: 1.55 + i * 0.25, d: 0.5, to: spot(to, then) }], body, scale); this.feet.push(feet);
      const role: Role = { scale, soft: 0.5, play: (P, t, _dt, me) => {
        const q = i ? 1 : smooth(SIT[0], SIT[1], t), going = 4 * q * (1 - q); breathe(P, this.air + i, 0.9, 0.25); P[C.head]! += 0.3 * (1 - this.glad); P[C.head + 1]! += 0.07 * Math.sin(this.air * 0.5 + i * 2) + (i ? (i === 1 ? 0.4 : -0.4) * smooth(2.6, 3.4, t) * smooth(6.4, 5.4, t) : 0); lift(P, this.glad);
        feet.plant(P, me.root, t, 0); P[C.hip + 1] = (q * ((SEAT - y) / scale + 0.1 - body.hipH)) / LL; P[C.hip + 2] = (q * (MID - TOES)) / scale / LL; P[C.hipR] = 0.04 + 0.3 * going; P[C.spine]! += 0.2 * going; if (i === 1) { P[C.R]! -= 0.2; P[C.R + 1]! -= 0.16; } } };
      this.bench.push(this.puppet(m, role, this.garden)); yield;
    }
    for (const [i, [id]] of ROW.entries()) { const me = id === 'npc_veyra', role: Role = { soft: me ? 0.7 : 0.45, ...(me ? { after: noLamp } : {}), play: (P, t) => { breathe(P, t + i, 1.1, me ? 0.3 : 0.2); if (id === 'npc_maera') lowBowl(P); lift(P, this.glad * (me ? 1.2 : 1)); P[C.head + 1]! += 0.1 * Math.sin(t * 0.55 + i * 1.7) * (1 - 0.7 * this.glad); } }; this.row.push(this.puppet(yield* named(id, me ? 1 : 0.85), role, this.hill)); yield; }
    for (const [i, [id]] of FRIENDS.entries()) { this.friends.push(this.puppet(yield* named(id, 0.8), { soft: 0.45, play: (P, t) => { breathe(P, t + i, 1.1, 0.2); lift(P, this.glad + (id === 'npc_greta' ? 1.1 * this.greta : 0)); P[C.head + 1]! += 0.1 * Math.sin(t * 0.55 + i * 1.7) * (id === 'npc_greta' ? 0.2 : 1); } }, this.hill)); yield; }
    const all: { id: string; look: FigureLook }[] = [{ id: cast.hero.classId, look: cast.hero.look }, ...(cast.mate ? [{ id: cast.mate.defId, look: cast.mate.look }] : []), ...(cast.more ?? []).map((m) => ({ id: m.classId, look: m.look }))].slice(0, 4);
    for (const [i, m] of all.entries()) { this.party.push(this.puppet(yield* named(m.id, 0.8, m.look), { tint: m.look.tint, soft: 0, ease: true, play: (P, t) => { lift(P, 0.7 * this.glad); P[C.head + 1]! += 0.09 * Math.sin(t * 0.5 + i * 2); } }, this.hill)); yield; }
  }
  enter(cut: string) {
    const { st } = this, below = cut === 'm1' || cut === 'm2'; for (const p of this.cast) p.reset(); this.garden.visible = below; this.hill.visible = !below; for (const p of this.bench) p.root.visible = cut === 'm2'; const late = cut === 'm7'; for (const p of [...this.row, ...this.party]) p.root.visible = !late; for (const p of this.friends) p.root.visible = late; st.front.value.set(0, 1, -1e5, 6); st.lampA.intensity = st.lampB.intensity = 0;
    this.bench.forEach((p, i) => this.feet[i]!.place(p.root, 0)); ROW.forEach(([, x, z], i) => this.row[i]!.at(x, land(x, TOP + z), TOP + z, PI)); FRIENDS.forEach(([, x, z], i) => this.friends[i]!.at(x, land(x, TOP + z), TOP + z, PI)); this.party.forEach((p, i) => { const [x, z] = (cut === 'm5' ? BACK_M5 : BACK)[i]!; p.at(x, land(x, TOP + z), TOP + z, PI); });
    if (cut === 'm1') st.reach(0, 0.8, 0, 3); else if (cut === 'm2') st.reach(0.4, 1.2, -2.6, 5); else st.reach(0, HIGH + 0.8, TOP, cut === 'm3' ? 9 : 7);
  }
  update({ cut, t, dt, live }: Shot) {
    const { st, row } = this, below = cut === 'm1' || cut === 'm2', up = cut === 'm6' ? smooth(1.2, 9, t) : 0, puls = 0.93 + 0.07 * Math.sin(live * 6.1) * Math.sin(live * 2.7); this.glad = cut === 'm2' ? smooth(4.5, 8, t) : cut === 'm6' ? smooth(1.5, 5, t) : cut === 'm4' || cut === 'm5' || cut === 'm7' ? 0.55 : 0.2; this.greta = cut === 'm7' ? smooth(9.4, 11.4, t) : 0;
    st.mood(GREY, SUN, below ? (cut === 'm2' ? 0.25 + 0.2 * smooth(3, 9, t) : 0.2) : cut === 'm6' ? up : cut === 'm7' ? 0.34 + 0.08 * smooth(9, 13, t) : cut === 'm5' ? 0.3 : cut === 'm4' ? 0.22 : 0.08);
    // Reesa kommt als Erste oben an, mit den letzten Schritten rennt sie
    const me = row[3]!, run = cut === 'm3' ? 1 - smooth(0, 3.6, t) : 0, z = TOP + ROW[3]![2] + 10 * run; me.root.position.set(0, land(0, z), z);
    if (cut === 'm3') row.forEach((p, i) => { if (p === me) return; const [, x, dz] = ROW[i]!, q = 1 - smooth(1.4 + (i % 3) * 0.4, 6.2 + (i % 3) * 0.4, t), zz = TOP + dz + 24 * q; /* kommen hinter der Kamera hervor */ p.root.position.set(x, land(x, zz), zz); });
    if (cut === 'm3') this.party.forEach((p, i) => { const [x, dz] = BACK[i]!, zz = TOP + dz + 26 * (1 - smooth(1.8, 7, t)); p.root.position.set(x, land(x, zz), zz); });
    this.air = live; if (cut === 'm2') this.bench.forEach((p, i) => { this.feet[i]!.place(p.root, t); p.tick(t, dt); });
    for (const p of this.cast) if (p.root.visible && p.root.parent?.visible && !this.bench.includes(p)) p.tick(live, dt);
    st.lampA.color.set('#ffc46a'); if (below) { const L = this.lamp.position; st.lampA.position.set(L.x, L.y + 0.35, L.z + 0.3); st.lampA.distance = 8; st.lampA.intensity = 9 * puls; st.lights.set(0, L.x, L.y - 0.3, L.z, 0.75, '#ffc860', 0.95 * puls); this.lamp.rotation.y = 0.3 + 0.04 * Math.sin(live); }
    else { const f = cut === 'm4' || cut === 'm5' || cut === 'm7'; st.lampA.color.set('#ffcf94'); st.lampA.position.set(cut === 'm5' ? 3 : -3, HIGH + 3.2, TOP - 7); st.lampA.distance = 18; st.lampA.intensity = f ? 34 : mix(4, 26, up); }
  }
}
