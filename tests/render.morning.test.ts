import './packs.all';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import '../src/sim/content';
import '../src/render/environment/objects/models2';
import { GROUND, SOLID, type RegionId } from '../src/contracts/ids';
import type { GameSession } from '../src/contracts/app';
import type { Interactable, LevelMap, PropPlacement, Zone } from '../src/contracts/sim';
import { bodiesOf, bodyDist } from '../src/sim/colliders';
import { generateLevel } from '../src/sim/world/generator';
import { stepSound } from '../src/audio/steps';
import { createWorldUniforms } from '../src/render/core/world';
import { createBorders } from '../src/render/environment/borders';
import { buildField } from '../src/render/environment/field';
import { createGates } from '../src/render/environment/gates';
import { createGrass } from '../src/render/environment/grass';
import { createInteractables } from '../src/render/environment/interactables';
import { WATER_TONE } from '../src/render/environment/liquids';
import { createMaterials } from '../src/render/environment/objects/materials';
import { createView } from '../src/render/environment/objects/kinds';
import { clothPose, FALL, morningSamples } from '../src/render/environment/objects/morningKinds';
import { Occluders } from '../src/render/environment/occluders';
import { dawnCurve, HIGH, LOW, MORNING_SKY, shareOf, sunHeight, Sunrise, type Sky } from '../src/render/environment/sunrise';
import { THEMES } from '../src/render/environment/theme';
import type { EnvCtx } from '../src/render/environment/types';
import { createWeather } from '../src/render/environment/weather';
import { MORNING_FX } from '../src/render/fx/recipes/morning';
import { hasZoneLook, zoneLook } from '../src/render/fx/zonesLooks';
import { drawMorning, inView } from '../src/render/fx/zonesMorning';
import { propCache, propGeometry } from '../src/render/props';
import { qualityFor } from '../src/render/quality';
import { spec } from './helpers';

const ctxOf = (map: LevelMap, tier: 'low' | 'medium' = 'low'): EnvCtx => ({ root: new THREE.Group(), map, field: buildField(map), theme: THEMES[map.regionId], q: qualityFor(tier), u: createWorldUniforms(), tex: { detail: { texture: new THREE.Texture() } }, occluders: new Occluders(), place() {}, light() {}, material: () => new THREE.MeshLambertMaterial() }) as unknown as EnvCtx;
/** kleine Karte: Rasenplatz, dessen Rand jede Füllung einmal zeigt */
function yard(regionId: RegionId, more: Partial<LevelMap> = {}): LevelMap {
  const w = 48, h = 48, n = w * h, m = { regionId, seed: 3, w, h, solid: new Uint8Array(n).fill(1), fill: new Uint8Array(n), ground: new Uint8Array(n).fill(GROUND.grass), rooms: [], props: [], lights: [], spawn: { x: 24, z: 24, facing: 0 }, interactables: [], gates: [], arena: null, ...more } as unknown as LevelMap, F = [SOLID.void, SOLID.cliff, SOLID.wall, SOLID.forest, SOLID.water, SOLID.lava, SOLID.ruin];
  for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) { const i = z * w + x, a = Math.atan2(z - 24, x - 24) + Math.PI; m.fill[i] = F[Math.min(6, Math.floor((a / (Math.PI * 2)) * 7))]!; if (Math.hypot(x - 24, z - 24) < 13) { m.solid[i] = 0; m.fill[i] = 0; if (x > 30) m.ground[i] = GROUND.field; } } return m;
}
const thing = (kind: Interactable['kind'], state = 0): Interactable => ({ id: 1, kind, x: 24, z: 24, rot: 0, radius: 0.9, state, prompt: state ? '' : 'x', hold: 0.8, roomId: 0, progress: 0, data: {} });

describe('Das Land im Morgen kennt jede Tabelle der Umgebung', () => {
  it('jedes Gebiet baut Ränder aller Füllungen, Tore, Gras, Wetter und Rohstoff', () => {
    for (const id of Object.keys(THEMES) as RegionId[]) {
      const map = yard(id, { interactables: [{ ...thing('resource'), prompt: '' }], gates: [{ x: 24, z: 14, rot: 0, len: 4, roomId: 0, closed: true, look: 'thorns' }] as unknown as LevelMap['gates'] }), ctx = ctxOf(map), kinds = new Set<string>(); ctx.place = (p) => { kinds.add(p.kind); propGeometry(p.kind, p.variant, ctx.theme); };
      for (const f of [createBorders, createGates, createGrass, createWeather, (c: EnvCtx) => createInteractables(c, id !== 'hub')]) expect(() => f(ctx), `${id}: ${f.name}`).not.toThrow();
      expect(kinds.size, id).toBeGreaterThan(8); expect(WATER_TONE[id]).toHaveLength(2); expect(THEMES[id].ground).toHaveLength(Object.keys(GROUND).length); for (const m of ['bw_seg', 'bw_post', 'bw_back']) for (let v = 0; v < 10; v++) expect(propGeometry(m, v, THEMES[id]).index!.count, `${id} ${m} ${v}`).toBeGreaterThan(60);
      if (id === 'morningland') { expect(kinds.has('bm_orchard')).toBe(true); expect(kinds.has('bm_hedge')).toBe(true); for (const k of kinds) expect(k, 'Ruinen gehören nicht hierher').not.toMatch(/^bh_|statue_broken|pillar_broken/); }
    }
  }, 120000);
  it('Acker klingt wie Erde', () => { expect(stepSound({ w: 1, ground: new Uint8Array([GROUND.field]) }, 0, 0)).toBe('foot_dirt'); });
  it('Tuch und Zaunteile halten auf, durch das Gartentor kommt man', () => {
    const p = (kind: string, variant: number) => ({ kind, variant, x: 0, z: 0, rot: 0, scale: 1, collide: 1 }) as PropPlacement; for (const v of [0, 1]) for (let z = -2.5; z <= 2.5; z += 0.1) expect(bodiesOf(p('sun_gate', v)).every((b) => bodyDist(b, 0, z) > 0.47), `Tor ${v} bei ${z.toFixed(1)}`).toBe(true);
    expect(bodiesOf(p('farmhouse', 0)).some((b) => bodyDist(b, 2, 1) < 0)).toBe(true); expect(bodiesOf({ ...p('wheat', 0), collide: 0 })).toEqual([]);
  });
});

describe('Tücher und Läden', () => {
  const run = (kind: 'sun_cloth' | 'sun_shutter') => { const ctx = ctxOf(yard('woods')), i = thing(kind), v = createView(ctx, createMaterials(ctx), i)!, cam = new THREE.PerspectiveCamera(); return { i, v, step: (t: number) => { for (let k = 0; k < Math.round(t * 60); k++) v.draw(i, 1 / 60, k / 60, null as unknown as GameSession, cam); }, shown: () => v.root.children.flatMap((c) => (c instanceof THREE.Group ? c.children : [c])).filter((c) => c.visible).length }; };
  it('sind verdeckt bedienbar, mit Bodenring, offen nicht mehr', () => { for (const k of ['sun_cloth', 'sun_shutter'] as const) { const { i, v } = run(k); expect(v.ring).toBeGreaterThan(1); expect(v.usable(i)).toBe(true); expect(v.usable({ ...i, state: 1 })).toBe(false); } });
  it('das Tuch fällt in unter einer Sekunde und bleibt als Haufen liegen; zugehängt hängt es wieder', () => {
    const { i, v, step } = run('sun_cloth'); step(0.1); const top = v.root.children.find((c) => c instanceof THREE.Group)!, [sheet] = top.children, heap = v.root.children.filter((c) => c instanceof THREE.Mesh)[1]!; const y = top.position.y; expect(heap.visible).toBe(false); i.state = 1; step(FALL * 0.55); expect(top.position.y).toBeLessThan(y - 0.5); step(FALL); expect(sheet!.visible).toBe(false); expect(heap.visible).toBe(true); i.state = 0; step(1); expect(sheet!.visible).toBe(true); expect(heap.visible).toBe(false); expect(top.position.y).toBeCloseTo(y, 3);
    let last = 2; for (let a = 0; a <= 1; a += 0.02) { const p = clothPose(a); expect(p.y).toBeLessThanOrEqual(last); last = p.y; }
  });
  it('die Läden klappen nach vorn auf und zu', () => { const { i, v, step } = run('sun_shutter'), [l, r] = v.root.children.filter((c) => c instanceof THREE.Group); step(0.1); expect(Math.abs(l!.rotation.y)).toBeLessThan(0.05); i.state = 1; step(1.2); expect(l!.rotation.y).toBeLessThan(-2.4); expect(r!.rotation.y).toBeGreaterThan(2.4); i.state = 0; step(1.2); expect(Math.abs(l!.rotation.y)).toBeLessThan(0.1); });
  it('werden beim Laden als Muster gebaut, auch in alten Gebieten am frühen Morgen', () => {
    expect(morningSamples({ regionId: 'morningland', interactables: [] })).toHaveLength(2); expect(morningSamples({ regionId: 'woods', interactables: [] })).toHaveLength(0); expect(morningSamples({ regionId: 'woods', early: true, interactables: [] })).toHaveLength(2); expect(morningSamples({ regionId: 'woods', interactables: [thing('sun_cloth')] })).toHaveLength(2);
    for (const k of [...propCache.keys()]) if (k.includes('i_cloth') || k.includes('i_shutter')) propCache.delete(k); createInteractables(ctxOf(yard('ashlands', { early: true })), true); for (const m of ['i_cloth_sheet/0', 'i_cloth_heap/0', 'i_shutter_leaf/1', 'i_shutter_wall/0']) expect(propCache.has(`ashlands/${m}`), m).toBe(true);
    expect(generateLevel({ ...spec('woods', 3), early: true }).early).toBe(true); expect(generateLevel(spec('woods', 3)).early).toBeUndefined();
  }, 60000);
});

describe('Helle Plätze', () => {
  const zone = (look: string) => ({ look, element: 'fire', tags: ['mark', 'daylight'], team: 'heroes' }) as unknown as Zone;
  it('haben ein eigenes, ruhiges Aussehen ohne Rot', () => { for (const l of ['daylight_pool', 'daylight_beam']) { expect(hasZoneLook(l)).toBe(true); const q = zoneLook(zone(l)); expect(q).toMatchObject({ ground: 'day', pal: 'gold', calm: true, still: true }); expect(q.up ?? q.solid ?? q.dome).toBeUndefined(); } });
  it('sind billig: wenige Strahlen je Platz, außer Sicht nichts', () => {
    let n = 0; const up = (_k: number, x: number, _y: number, z: number) => { n++; expect(Math.hypot(x - 10, z - 10)).toBeLessThan(17); }, v = { x: 10, y: 0, z: 10, rot: 1, seed: 0.4, reach: 8, age: 3 }; drawMorning({ ...v, shape: { k: 'circle', r: 8 } }, 'pool', 1, 0, up); expect(n).toBeLessThanOrEqual(4); drawMorning({ ...v, shape: { k: 'rect', l: 16, w: 4 } }, 'beam', 1, 0, up); expect(n).toBeLessThanOrEqual(8);
    expect(25 * 4, 'auch 25 auf einmal passen in den Vorrat').toBeLessThan(260); expect(inView(v, { x: 12, z: 8 })).toBe(true); expect(inView(v, { x: 90, z: 8 })).toBe(false);
  });
  it('jedes Ereignis der Lichtregel hat ein Rezept', () => { for (const f of ['cloth_torn', 'shutter_open', 'cover_closed', 'laid_to_rest']) expect(typeof MORNING_FX[f]).toBe('function'); });
});

describe('Sonnenaufgang', () => {
  const session = (sun?: number, early?: true) => ({ state: { run: { sun }, spec: { early } } }) as unknown as GameSession;
  function scene(id: RegionId, sun?: number, early?: true) {
    const t = THEMES[id], u = createWorldUniforms(), moon = new THREE.DirectionalLight(t.moon, t.moonI), hemi = new THREE.HemisphereLight(t.ambSky, t.ambGround, t.ambI), sc = new THREE.Scene(); sc.fog = new THREE.Fog(t.fog); sc.background = new THREE.Color(t.fogDeep); u.uFogCol.value.set(t.fog); let el = 0; const rise = new Sunrise({ regionId: id }, t), sky: Sky = { u, moon, hemi, scene: sc, aim: (e) => { el = e; }, gloom: 0 }; rise.update(0.016, session(sun, early), sky); return { rise, u, moon, hemi, sc, el: () => el, t };
  }
  it('die Kurve steigt stetig von 0 auf 1 und verträgt fehlende Werte', () => { expect(dawnCurve(undefined)).toBe(0); expect(dawnCurve(0)).toBe(0); expect(dawnCurve(1)).toBe(1); expect(dawnCurve(7)).toBe(1); let l = -1; for (let s = 0; s <= 1.0001; s += 0.05) { const k = dawnCurve(s); expect(k).toBeGreaterThan(l); l = k; } expect(dawnCurve(0.5)).toBeGreaterThan(0.3); expect(dawnCurve(0.5)).toBeLessThan(0.55); });
  it('ohne run.sun ändert sich nichts, in gewöhnlichen Gebieten auch nicht mit', () => { for (const [id, sun] of [['morningland', undefined], ['woods', 1]] as const) { const q = scene(id, sun); expect(q.moon.intensity).toBe(q.t.moonI); expect(q.u.uFogCol.value.getHexString()).toBe(new THREE.Color(q.t.fog).getHexString()); expect(q.rise.fresh()).toBeNull(); expect(q.rise.tint).toEqual(q.t); expect(q.u.uEast.value.r).toBe(0); expect(q.el()).toBe(0); } });
  it('bis zum vollen Morgen: heller, wärmer, Schatten kürzer, Osten verglüht', () => { const a = scene('morningland', 0), b = scene('morningland', 0.5), c = scene('morningland', 1); expect(a.moon.intensity).toBeLessThan(b.moon.intensity); expect(b.moon.intensity).toBeLessThan(c.moon.intensity); expect(c.moon.intensity).toBeCloseTo(MORNING_SKY.moonI, 3); expect(c.sc.background).toEqual(c.u.uFogDeep.value); const warm = (q: typeof a) => q.moon.color.r - q.moon.color.b; expect(warm(a)).toBeLessThan(0.1); expect(warm(c)).toBeGreaterThan(0.4); expect(a.el()).toBeCloseTo(LOW, 1); expect(c.el()).toBe(HIGH); expect(a.u.uEast.value.r).toBeGreaterThan(c.u.uEast.value.r); expect(c.rise.fresh()!.gradeHi).toBe(MORNING_SKY.gradeHi); expect(c.rise.fresh()).toBeNull(); expect(sunHeight(0.5)).toBeCloseTo((LOW + HIGH) / 2); });
  it('alte Gebiete am frühen Morgen werden nur zur Hälfte hell', () => { expect(shareOf('ashlands', true)).toBe(0.5); expect(shareOf('ashlands', false)).toBe(0); const q = scene('ashlands', 1, true), t = q.t; expect(q.moon.intensity).toBeCloseTo((t.moonI + MORNING_SKY.moonI) / 2, 3); expect(q.rise.tint.gradeHi).not.toBe(MORNING_SKY.gradeHi); });
  it('ein Sprung der Sonne blendet weich', () => { const q = scene('morningland', 0), sky: Sky = { u: q.u, moon: q.moon, hemi: q.hemi, scene: q.sc, aim() {}, gloom: 0 }; q.moon.intensity = q.t.moonI; q.rise.update(1 / 60, session(1), sky); expect(q.moon.intensity - q.t.moonI).toBeLessThan(0.1); });
});
