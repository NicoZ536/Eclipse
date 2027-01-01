/** Räume eigener Gebiete als Drehort, Vorschläge für den Bossfilm, neue Bewegung einer Fähigkeit. */
import { afterEach, describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { LANDS } from '../src/data/lands';
import { landPlaces } from '../src/editor/modules/cutscene/game/lands';
import { castFor } from '../src/editor/modules/cutscene/simple/start';
import { TEMPLATES, compose } from '../src/editor/modules/cutscene/simple/templates';
import { floorAt, placeOf, setLands } from '../src/editor/modules/cutscene/simple/places';
import { starter } from '../src/editor/modules/cutscene/model';
import { landSet } from '../src/pack/motion/landset';
import { landMap, landOf, landSpot } from '../src/pack/motion/landspot';
import { LAND_MAP, landCut, readLandCut, setOf, shape } from '../src/pack/shape/cutscenes';
import { finishSteps } from '../src/render/figures/core/tables';
import type { FilmStage } from '../src/render/film/stage';
import { Geo } from '../src/render/geo/Geo';
import { clear, handLand, pack, put, region } from './pack.story.kit';

const p = pack(), land = (o: object = {}) => { put(p, 'regions', { own: { x_hain: region({ hand: handLand({ boss: true }), boss: 'fallen_guardian', ...o }) }, changed: {} }); return LANDS.get('x_hain')!; };
afterEach(() => { clear(p); setLands([]); });

describe('Drehort in einem eigenen Gebiet', () => {
  it('jeder Raum mit genug Platz steht zur Wahl, mit Namen', () => { land(); const l = landPlaces(() => 'Nebelhain'); expect(l.map((x) => x.name)).toEqual(['Anfang', 'Lichtung', 'Ende', 'Keller']); expect(l.every((x) => x.region === 'Nebelhain' && x.wide >= 1.2 && x.cam >= 2.5)).toBe(true); });
  it('die Figuren stehen frei, und der Weg zur Kamera ist frei', () => {
    const m = landMap(land()); for (const r of m.rooms) { const s = landSpot(m, r.id)!, a = (s.turn / 180) * Math.PI, open = (x: number, z: number) => !m.solid[Math.floor(z) * m.w + Math.floor(x)]; expect(Math.hypot(s.x - r.x, s.z - r.z)).toBeLessThan(r.r + 1); for (let d = 0; d < Math.min(s.cam, 8); d += 0.5) expect(open(s.x + Math.sin(a) * d, s.z + Math.cos(a) * d), `${r.name} ${d}`).toBe(true); }
  });
  it('ein Film nennt ihn, übersteht die Prüfung, und ohne das Gebiet bleibt er heil', () => {
    land(); const [first] = setLands(landPlaces((id) => id)), place = placeOf(first!.id); expect(place.id).toBe('x_hain.0'); expect(Math.abs(floorAt(place, 0, 0))).toBeLessThan(0.01); let n = 0;
    const { reel } = compose({ template: 'talk', place, cast: [{ ref: 'hero', name: 'Held' }, { ref: 'mate', name: 'Begleiter' }] as never, id: () => `x_i${n++}`, sounds: { utter: () => null, music: () => true, cue: () => true, bed: () => true } });
    expect(reel.cuts.every((c) => c.film === 'stage' && c.cut === 'x_hain.0')).toBe(true); expect(shape.check({ films: { x_f: { own: true, name: 'F', reel } } }).films.x_f!.reel.cuts![0]!.cut).toBe('x_hain.0'); expect(setOf(reel.cuts[0]!, 'x_f')).toBe('stage@x_hain.0');
    expect(landOf('x_hain.0')?.room).toBe(0); clear(p); expect(landOf('x_hain.0')).toBeNull(); expect(starter('x_hain.0', () => 'x_a').cuts[0]!.cut).toBe('x_hain.0'); expect(starter('quatsch', () => 'x_a').cuts[0]!.cut).toBe('meadow'); expect(readLandCut('meadow')).toBeNull();
  });
  it('gewürfelte Gebiete: Die Zahl wählt die Karte, ohne Angabe gilt die bisherige', () => {
    const rolled = { length: 6, sides: 2, seals: 1, camp: true, secret: false, loops: 1, room: 1, kinds: ['treasure', 'shrine'], modules: [], drafts: [], only: false }; put(p, 'regions', { own: { x_wurf: region({ rolled }) }, changed: {} }); const own = LANDS.get('x_wurf')!, names = (seed?: number) => landPlaces((id) => id, seed === undefined ? {} : { x_wurf: seed }).map((x) => `${x.name}/${x.cam}/${x.wide}`).join();
    expect(readLandCut('x_wurf.3')).toEqual({ region: 'x_wurf', room: 3, map: LAND_MAP }); expect(landCut('x_wurf', 3, 31)).toBe('x_wurf.3~31'); expect(landCut('x_wurf', 3, LAND_MAP)).toBe('x_wurf.3'); expect(landOf('x_wurf.3~31')).toMatchObject({ room: 3, map: 31 }); expect(readLandCut('x_wurf.3~')).toBeNull(); expect(readLandCut('x_wurf.3~1e9')).toBeNull();
    let n = 0; expect(names()).toBe(names(LAND_MAP)); expect(names(31)).toBe(names(31)); expect(names(31)).not.toBe(names()); expect(landMap(own, 31)).toBe(landMap(own, 31)); expect(landMap(own)).not.toBe(landMap(own, 31));
    land(); expect(landPlaces((id) => id, { x_hain: 31 }).every((x) => x.map === null && !x.cut.includes('~'))).toBe(true); expect(shape.check({ films: { x_f: { own: true, name: 'F', reel: starter('x_wurf.3~31', () => `x_a${n++}`) } } }).films.x_f!.reel.cuts![0]!.cut).toBe('x_wurf.3~31');
  }, 60000);
  it('die Kulisse entsteht aus der Karte: Boden, Ränder, Requisiten, vorn frei', () => {
    const own = land(), scene = new THREE.Scene(), made: { n: number }[] = [], meshes: THREE.BufferGeometry[] = [];
    const st = { scene, u: {}, mat: new THREE.MeshBasicMaterial(), d: { q: { tier: 'low', shadows: false, detail: 0, particles: 0 }, tex: {} }, reach() { /* Schatten */ }, mood() { /* Licht */ }, mesh: (g: Geo | THREE.BufferGeometry, parent: THREE.Object3D) => { const b = g instanceof Geo ? g.build() : g; meshes.push(b); const m = new THREE.Mesh(b); parent.add(m); return m; }, flock: (_g: unknown, _p: unknown, at: THREE.Matrix4[]) => { made.push({ n: at.length }); for (const q of at) { const d = Math.hypot(q.elements[12]!, q.elements[14]!); expect(d).toBeGreaterThanOrEqual(1.4); expect(d).toBeLessThan(30); } } } as unknown as FilmStage;
    const set = finishSteps(landSet(st, own, 1)); expect(scene.children).toContain(set.group); expect(meshes).toHaveLength(1); meshes[0]!.computeBoundingBox(); expect(meshes[0]!.boundingBox!.max.x).toBeCloseTo(30); expect(made.reduce((s, x) => s + x.n, 0)).toBeGreaterThan(20); set.enter('x'); set.update({} as never); set.dispose(); expect(scene.children).toHaveLength(0);
  }, 60000);
});
describe('Neuer Bossfilm', () => {
  const t = TEMPLATES.find((x) => x.id === 'boss')!, folk = [{ id: 'hero', name: 'Held', group: 'Deine Gruppe' }, { id: 'mate', name: 'Begleiter', group: 'Deine Gruppe' }, { id: 'fallen_guardian', name: 'Wächter', group: 'Bosse' }];
  it('schlägt den eigenen Boss vor, im eigenen Gebiet dessen Boss, sonst wie bisher', () => {
    expect(castFor(t, folk)).toEqual(['hero', 'mate', 'fallen_guardian']); const mine = [...folk, { id: 'x_ulmar', name: 'Ulmar', group: 'Bosse', own: true }, { id: 'x_olga', name: 'Olga', group: 'Bosse', own: true }]; expect(castFor(t, mine)).toEqual(['hero', 'mate', 'x_olga']); expect(castFor(t, mine, 'x_ulmar')).toEqual(['hero', 'mate', 'x_ulmar']); expect(castFor(t, mine, 'fallen_guardian')).toEqual(['hero', 'mate', 'fallen_guardian']);
    expect(castFor(TEMPLATES.find((x) => x.id === 'talk')!, mine)).not.toContain('x_olga');
  });
});
