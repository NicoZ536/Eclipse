/** Kuschel und Gizmo als Filmdarsteller (src/render/film/cast/cats.ts): Auftritte folgen allein der Schnittzeit, Wege haben keine Sprünge, jede Einstellung beginnt in ihrer Haltung. */
import './packs.all';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { figureModel } from '../src/render/figures';
import { qualityFor } from '../src/render/quality';
import { FilmCat, type CatName, type CatPart } from '../src/render/film/cast/cats';

const make = (name: CatName) => new FilmCat(figureModel(`npc_cat_${name}`, null, 0.8), qualityFor('low'), name);
const WALK: CatPart = { from: [0, 0, 0.5], keys: [{ t: 0, pose: 'sit' }, { t: 1, glad: 1 }, { t: 8.5, pose: 'loaf' }], legs: [{ t: 1, way: [[1, 1.2], [2.4, 1.4]], rot: -0.4 }], floor: (x) => 0.1 * x };
describe.each(['kuschel', 'gizmo'] as const)('%s', (name) => {
  it('geht ohne Sprung zum Ziel, dreht sich dorthin und bleibt auf dem Boden der Einstellung', () => {
    const c = make(name), was = new THREE.Vector3(); c.perform(WALK); c.tick(0, 1 / 60); was.copy(c.root.position); let turn = c.root.rotation.y;
    for (let t = 1 / 60; t < 10; t += 1 / 60) { c.tick(t, 1 / 60); const p = c.root.position; expect(p.distanceTo(was) * 60, `Tempo bei ${t.toFixed(2)}`).toBeLessThan(1.1); expect(Math.abs(c.root.rotation.y - turn) * 60, `Drehung bei ${t.toFixed(2)}`).toBeLessThan(2.6); if (t < 1.5) expect(p.x, 'erst aufstehen').toBeCloseTo(0, 5); expect(p.y).toBeCloseTo(0.1 * p.x, 5); was.copy(p); turn = c.root.rotation.y; }
    expect(c.root.position.x).toBeCloseTo(2.4, 1); expect(c.root.position.z).toBeCloseTo(1.4, 1); expect(Math.cos(c.root.rotation.y + 0.4)).toBeCloseTo(1, 3); expect(c.walking).toBe(false); expect(c.mood.pose).toBe('loaf'); expect(c.arrives).toBeLessThan(8); c.dispose();
  });
  it('steht zu einer Zeit immer am selben Platz, gleich mit welcher Bildfolge', () => { const at = (fps: number) => { const c = make(name); c.perform(WALK); for (let t = 0; t < 3; t += 1 / fps) c.tick(t, 1 / fps); c.tick(3, 1 / fps); const p = c.root.position.clone(); c.dispose(); return p; }; expect(at(60).distanceTo(at(17))).toBeLessThan(1e-6); });
  it('beginnt jede Einstellung schon in der Haltung, ohne Übergang aus der vorigen', () => {
    const c = make(name), low = () => { c.tick(0, 1 / 60); return c.fig.S.p[c.fig.model.rig.id('head')]!.y; }; c.perform({ from: [0, 0, 0], keys: [{ t: 0, pose: 'sit' }] }); const sit = low(); for (let i = 0; i < 60; i++) c.tick(i / 60, 1 / 60); c.perform({ from: [0, 0, 0], keys: [{ t: 0, pose: 'curl', doze: 1 }] }); expect(low()).toBeLessThan(sit * 0.75); c.dispose();
  });
});
