import './packs.all';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import type { GameSession } from '../src/contracts/app';
import { Companions } from '../src/sim/registry';
import { createWorldUniforms } from '../src/render/core/world';
import { createMaterials, type FxMat } from '../src/render/environment/objects/materials';
import type { EnvCtx } from '../src/render/environment/types';
import { HERO_MODELS, MODELS } from '../src/render/figures/models';
import { IDLE_ACTOR, type RiggedFigure } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';
import { FigureStage } from '../src/render/stage';
import { primerGeometry, STAGED } from '../src/render/geo/primer';
import { propGeometry, propStages } from '../src/render/props';
import { SightContour } from '../src/render/sightContour';
import { THEMES } from '../src/render/environment/theme';
import { Herd } from '../src/render/figures/core/herd';
import { createFigure } from '../src/render/figures';
import type { Actor } from '../src/contracts/sim';

describe('Nichts entsteht erst mitten im Spiel', () => {
  it('im Raum stehen alle Begleiter bereit, bevor ein Mitspieler geht', () => {
    const built: string[] = [], put: (() => void)[] = []; for (const { id } of Companions.all()) for (const T of [MODELS, HERO_MODELS] as Record<string, (...a: never[]) => unknown>[]) { const f = T[id]; if (f) { T[id] = (...a) => { built.push(id); return f(...a); }; put.push(() => { T[id] = f; }); } }
    const stage = new FigureStage(new THREE.Scene(), createWorldUniforms(), () => qualityFor('medium')), hero = { ...IDLE_ACTOR, id: 1, kind: 'player', defId: 'shade' }, s = { role: 'client', localId: 1, alpha: 1, state: { mood: { eclipse: 0, danger: 0, arena: 0 }, actors: [hero, { ...hero, id: 2, defId: 'guardian' }] } } as unknown as GameSession;
    try {
      stage.sync(s, 0.016); expect(built.sort()).toEqual(Companions.all().map((c) => c.id).sort()); built.length = 0;
      s.state.actors.pop(); for (const c of Companions.all()) s.state.actors.push({ ...IDLE_ACTOR, id: 10 + s.state.actors.length, kind: 'companion', defId: c.id, look: c.look } as never); stage.sync(s, 0.016); expect(stage.figs.size).toBe(1 + Companions.all().length); expect(built).toEqual([]);
    } finally { for (const f of put) f(); }
  });
  it('Effektflächen der Objekte werden ohne Normalen vorgewärmt, so wie sie später gezeichnet werden', () => {
    const u = createWorldUniforms(), M = createMaterials({ u, q: { shadows: true }, material: () => new THREE.MeshLambertMaterial() } as unknown as EnvCtx), fx = (M.warm.children as THREE.Mesh[]).filter((m) => (m.material as THREE.ShaderMaterial).isShaderMaterial);
    expect(fx.length).toBe(6); for (const m of fx) expect(m.geometry.hasAttribute('normal')).toBe(false); expect((M.fx('bed', '#fff', '#fff') as FxMat).mat).toBe(fx.at(-1)!.material);
  });
  /* Safari legt den Zeichenzustand eines Programms je Feldformat an. Weicht der Vertreter ab, entsteht der richtige erst im Kampf (gemessen: e2e/umlauf.mjs --shader) */
  const layout = (g: THREE.BufferGeometry, names = Object.keys(g.attributes)) => Object.fromEntries(names.sort().map((n) => { const a = g.getAttribute(n) as THREE.BufferAttribute | undefined; return [n, a ? `${a.array.constructor.name} ${a.itemSize}${a.normalized ? ' n' : ''}` : 'fehlt']; }));
  it('die Vertreter beim Vorwärmen haben dieselben Felder wie die Dinge der Welt', () => {
    const real = propStages(propGeometry('crate', 0, THEMES.woods), 'medium'); expect(layout(primerGeometry(STAGED))).toEqual(layout(real));
    const M = createMaterials({ u: createWorldUniforms(), q: { shadows: true }, material: () => new THREE.MeshLambertMaterial() } as unknown as EnvCtx), solid = (M.warm.children as THREE.Mesh[]).filter((m) => !(m.material as THREE.ShaderMaterial).isShaderMaterial); expect(solid.length).toBe(3); for (const m of solid) expect(layout(m.geometry)).toEqual(layout(real));
    const scene = new THREE.Scene(), u = createWorldUniforms(); new SightContour(scene, u); const masks = scene.children.filter((o): o is THREE.Mesh => o instanceof THREE.Mesh); expect(masks.length).toBeGreaterThan(8); for (const m of masks) { const l = layout(m.geometry); expect(l).toEqual(layout(real, Object.keys(l))); expect(Object.keys(l)).toEqual(expect.arrayContaining(['aMid', 'aFar'])); }
  });
  it('der Vertreter des Rudelschattens hat dieselben Felder wie die Schattennetze', () => {
    const foe = createFigure({ ...IDLE_ACTOR, kind: 'enemy', defId: 'lost' } as Actor, qualityFor('medium')) as RiggedFigure, real = layout(foe.shadow!.geometry); for (const m of new Herd(() => []).children as THREE.Mesh[]) expect(layout(m.geometry, Object.keys(real))).toEqual(real);
  });
});
