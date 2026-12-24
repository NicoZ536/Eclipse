/** Dinge der Aufträge in den neuen Kapiteln: Jedes Modell baut sich, bleibt im Rahmen und ersetzt seinen Platzhalter nur im richtigen Auftrag. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import '../src/render/environment/objects/kinds';
import { THEMES } from '../src/render/environment/theme';
import { ExtraDefs, propGeometry } from '../src/render/props';
import type { GameSession } from '../src/contracts/app';
import type { Interactable, LevelMap } from '../src/contracts/sim';
import { questText } from '../src/data/chapters';
import { createWorldUniforms } from '../src/render/core/world';
import { createMaterials } from '../src/render/environment/objects/materials';
import { createView } from '../src/render/environment/objects/kinds';
import { swapOf } from '../src/render/environment/objects/questKinds';
import { Occluders } from '../src/render/environment/occluders';
import type { EnvCtx } from '../src/render/environment/types';
import { generateLevel } from '../src/sim/world/generator';
import { spec } from './helpers';

const MODELS = Object.keys(ExtraDefs).filter((k) => k.startsWith('q_'));
describe('Modelle der Auftragsdinge', () => {
  it('bauen sich in jedem Gebiet ohne kaputte Punkte und bleiben sparsam', () => {
    expect(MODELS.length).toBeGreaterThan(12);
    for (const k of MODELS) for (let v = 0; v < ExtraDefs[k]!.n; v++) for (const t of ['frostcrown', 'lightsands', 'mistsea', 'undercity', 'morningland'] as const) {
      const g = propGeometry(k, v, THEMES[t]), p = g.attributes.position!.array as Float32Array; expect(p.every(Number.isFinite), `${k}/${v}`).toBe(true); expect(g.index!.count / 3, `${k}/${v} Dreiecke`).toBeLessThan(3200); expect(g.index!.count).toBeGreaterThan(0);
      g.computeBoundingBox(); const s = g.boundingBox!.getSize(new THREE.Vector3()); expect(Math.max(s.x, s.y, s.z), `${k}/${v} Größe`).toBeLessThan(8);
    }
  });
});

describe('Darstellung der Auftragsdinge', () => {
  const view = (quest: string, data: Interactable['data'], o: Partial<Interactable> = {}) => {
    const ctx = { root: new THREE.Group(), map: { regionId: 'frostcrown', quest, interactables: [] } as unknown as LevelMap, field: { heightAt: () => 0, sdAt: () => -3 }, theme: THEMES.frostcrown, q: { tier: 'medium', shadows: true }, u: createWorldUniforms(), occluders: new Occluders(), material: () => new THREE.MeshLambertMaterial() } as unknown as EnvCtx;
    const i = { id: 1, kind: 'quest', x: 5, z: 5, rot: 0, radius: 1, state: 0, prompt: 'x', hold: 1, roomId: 0, progress: 0, data, ...o } as Interactable, v = createView(ctx, createMaterials(ctx), i)!, s = { alpha: 1, localId: 1, state: { actors: [{ id: 1, x: 8, z: 5, px: 8, pz: 5 }], run: {} } } as unknown as GameSession, cam = new THREE.PerspectiveCamera();
    const geo = (k: string, n = 0) => propGeometry(k, n, THEMES.frostcrown), part = (k: string, n = 0) => v.parts.find((p) => p.mesh.geometry === geo(k, n))?.mesh; return { i, v, part, step: (sec: number) => { for (let k = 0; k < sec * 30; k++) v.draw(i, 1 / 30, k / 30, s, cam); } };
  };
  it('der Schlitten zeigt Glut, Rauch, Holz und Seil nach seinem Zustand und trägt die Ladung seines Auftrags', () => {
    const { i, part, step, v } = view('frost_sled', { sled: true, look: 'sled', heat: 10, wood: 3 }); step(1); expect(part('q_load', 0)).toBeTruthy(); expect(part('q_load', 1)).toBeUndefined(); expect(part('q_stove_smoke')!.visible).toBe(true); expect(v.parts.filter((p) => [0, 1].some((n) => p.mesh.geometry === propGeometry('q_billet', n, THEMES.frostcrown)) && p.mesh.visible)).toHaveLength(3); expect(part('i_rope')!.visible).toBe(false); expect(part('q_spray')!.visible).toBe(false);
    i.data.heat = 0; i.data.pull = 1; for (let k = 0; k < 40; k++) { i.x += 0.12; step(1 / 30); } expect(part('i_rope')!.visible).toBe(true); expect(part('q_spray')!.visible).toBe(true); step(3); expect(part('q_stove_smoke')!.visible).toBe(false); expect(view('frost_soup', { sled: true, look: 'sled', heat: 10, wood: 0 }).part('q_load', 1)).toBeTruthy();
  });
  it('die Schneewehe wird Schaufel für Schaufel flacher und lässt die Mitte frei', () => {
    const { i, part, step } = view('frost_sled', { look: 'snow_drift', shovel: true, goal: true, scale: 1.9 }); step(0.5); const full = part('q_drift')!.scale.y; for (let k = 1; k <= 8; k++) { i.progress = k / 10; step(0.1); } expect(part('q_drift')!.scale.y).toBeLessThan(full * 0.7); expect(part('q_drift_fly')!.visible).toBe(true); i.state = 2; i.progress = 0; step(3); expect(part('q_drift')!.visible).toBe(false); expect(part('q_drift_dug')!.visible).toBe(true);
    const g = propGeometry('q_drift_dug', 0, THEMES.frostcrown).attributes.position!; for (let k = 0; k < g.count; k++) if (g.getY(k) > 0.25) expect(Math.abs(g.getX(k))).toBeGreaterThan(0.85);
  });
  it('die Fahne liegt, richtet sich beim Benutzen auf und steht danach', () => { const { i, part, step } = view('frost_flags', { look: 'banner_torn', scale: 1.5, lit: true }); step(1); expect(Math.abs(part('q_flag')!.rotation.z)).toBeGreaterThan(1.2); i.state = 2; step(3); expect(Math.abs(part('q_flag')!.rotation.z)).toBeLessThan(0.05); });
  it('Ausgegrabenes hinterlässt eine Kuhle', () => { const { i, part, step } = view('frost_bells', { look: 'snow_drift' }); step(0.2); expect([part('q_bells', 0)!.visible, part('q_bells', 1)!.visible]).toEqual([true, false]); i.state = 2; step(0.2); expect([part('q_bells', 0)!.visible, part('q_bells', 1)!.visible]).toEqual([false, true]); });
  it('jeder Auftrag ersetzt nur seinen eigenen Platzhalter, und die Karte nennt ihren Auftrag', () => {
    expect(swapOf('frost_things', { data: { look: 'crate', n: 1 } })).toMatchObject({ model: 'q_trunk', v: 1 }); expect(swapOf('ash_sled', { data: { look: 'crate' } })).toBeNull(); expect(swapOf(undefined, { data: { look: 'crate' } })).toBeNull(); expect(swapOf('frost_things', { data: { look: 'cage' } })).toBeNull();
    const t = questText('frost_things'); expect(t?.mark?.look).toBe('crate'); expect(generateLevel({ ...spec('frostcrown', 3), quest: { id: 'frost_things', kind: 'salvage', step: 'free', stage: 0, level: 27, site: t!.sites[0]! } } as never).quest).toBe('frost_things'); expect(generateLevel(spec('woods', 3)).quest).toBeUndefined();
  }, 60000);
});
