/** Ein Raum eines eigenen Gebiets als Kulisse: Boden, Ränder und Requisiten der echten Karte, im Licht des Films. Der Platz der Figuren liegt im Ursprung, die freie Seite des Raums zeigt nach +z zur Kamera. */
import * as THREE from 'three';
import { MAKER_MS, mapMaker } from '../../app/charts';
import type { LevelMap } from '../../contracts/sim';
import { GROUND } from '../../contracts/ids';
import type { EnvDeps } from '../../render/environment';
import { borderSteps } from '../../render/environment/borders';
import { type Field, fieldSteps, propY } from '../../render/environment/field';
import { Occluders } from '../../render/environment/occluders';
import { type Theme, themeOf } from '../../render/environment/theme';
import type { EnvCtx, Placed } from '../../render/environment/types';
import * as MOODS from '../../render/film/moods';
import type { FilmSet } from '../../render/film/sets/common';
import type { FilmStage, Mood } from '../../render/film/stage';
import { type Steps, waitFor } from '../../render/figures/core/tables';
import { Geo, SURF } from '../../render/geo/Geo';
import { Part } from '../../render/geo/Part';
import { findDef, propGeometry } from '../../render/props';
import { propFiles } from '../../render/props/imported';
import { plansFor, planSteps } from '../../render/props/plans';
import type { Land } from '../../data/lands';
import { landMap, landReady, landSpot } from './landspot';

/** So weit reicht die Kulisse vom Platz der Figuren (m), Raster des Bodens (m) */ const REACH = 30, FINE = 0.75;
/** Stimmung des Films je Vorbild */ const MOOD: Record<string, Mood> = { woods: MOODS.FIELD, valtheris: MOODS.COURT, sanctum: MOODS.DEEP, ashlands: MOODS.THRONE, citadel: MOODS.TOWER, frostcrown: { ...MOODS.WINTER, drift: null }, lightsands: MOODS.SANDS_DAWN, skychain: MOODS.HEAVEN, mistsea: MOODS.ROAD, undercity: MOODS.GLADE, morningland: MOODS.MORNING };
const STONY: ReadonlySet<number> = new Set([GROUND.path, GROUND.stone, GROUND.tile, GROUND.slab, GROUND.ice]);

/** Boden nach Arten getrennt: je Bodenart ein Farbpaar des Gebiets */
function ground(f: Field, t: Theme, cx: number, cz: number, y0: number): Geo {
  const n = Math.round((REACH * 2) / FINE), parts = new Map<number, { p: Part; seen: Map<number, number> }>(), at = (i: number) => -REACH + i * FINE, g = new Geo(3);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const kind = f.kindAt(cx + at(i) + FINE / 2, cz + at(j) + FINE / 2); let q = parts.get(kind); if (!q) parts.set(kind, (q = { p: new Part(), seen: new Map() })); const { p, seen } = q;
    const v = (a: number, b: number) => { const key = b * (n + 1) + a; let k = seen.get(key); if (k === undefined) { k = seen.size; seen.set(key, k); p.vert(at(a), f.heightAt(cx + at(a), cz + at(b)) - y0, at(b)); } return k; };
    p.quad(v(i, j), v(i, j + 1), v(i + 1, j + 1), v(i + 1, j));
  }
  for (const [kind, { p }] of parts) { const [lo, c] = t.ground[kind] ?? t.ground[0]!; g.add(p, { c, lo, smooth: true, noAo: true, vary: 0.12, surf: STONY.has(kind) ? SURF.stone : SURF.leaf }); } return g;
}
export function* landSet(st: FilmStage, land: Land, room: number, seed?: number): Steps<FilmSet> {
  const group = new THREE.Group(); group.visible = false; st.scene.add(group); yield* waitFor(() => landReady(land, seed, (spec) => { mapMaker.fetch()?.fetchParts(spec); }), MAKER_MS); const map: LevelMap = landMap(land, seed), s = landSpot(map, room) ?? landSpot(map, map.rooms[0]!.id)!; group.rotation.y = (-s.turn / 180) * Math.PI; yield;
  const theme = themeOf(map), field = yield* fieldSteps(map), y0 = field.heightAt(s.x, s.z), placed: Placed[] = []; yield* planSteps(plansFor(map));
  for (const p of map.props) if (!p.hidden) placed.push({ kind: p.kind, variant: p.variant, x: p.x, z: p.z, rot: p.rot, scale: p.scale, y: propY(field, p) });
  const { d } = st, ctx = { root: group, map, field, theme, q: d.q, u: st.u, tex: (d as EnvDeps).tex, occluders: new Occluders(), place: (p: Placed) => { placed.push(p); }, probe() { /* nur zum Vergleichen gebaut */ }, light() { /* Licht macht der Film */ }, material: () => st.mat } as EnvCtx;
  const borders = yield* borderSteps(ctx);
  const a = (s.turn / 180) * Math.PI, near = placed.filter((p) => { const x = p.x - s.x, z = p.z - s.z, ahead = x * Math.sin(a) + z * Math.cos(a), beside = Math.abs(x * Math.cos(a) - z * Math.sin(a)); /* Platz der Figuren und Weg der Kamera bleiben frei */ return Math.hypot(x, z) < REACH && !(Math.hypot(x, z) < 1.4) && !(ahead > 0 && ahead < s.cam + 0.5 && beside < 1.2 + ahead * 0.35); });
  yield* propFiles(near, theme.id); const stacks = new Map<THREE.BufferGeometry, THREE.Matrix4[]>(), o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  for (const p of near) { if (!findDef(p.kind)) continue; const g = propGeometry(p.kind, p.variant, theme), k = p.scale ?? 1; o.position.set(p.x - s.x, (p.y ?? field.heightAt(p.x, p.z)) - y0, p.z - s.z); o.rotation.set(p.tx ?? 0, p.rot, p.tz ?? 0); o.scale.set(k, p.sy ?? k, k); o.updateMatrix(); const l = stacks.get(g); if (l) l.push(o.matrix.clone()); else stacks.set(g, [o.matrix.clone()]); yield; }
  st.mesh(ground(field, theme, s.x, s.z, y0), group, false); yield; for (const [g, l] of stacks) { st.flock(g, group, l, 9, true); yield; }
  const mood = MOOD[land.base] ?? MOODS.FIELD; return { group, enter: () => st.reach(0, 1, 0, 9), update: () => st.mood(mood), dispose: () => { borders.dispose(); st.scene.remove(group); } };
}
