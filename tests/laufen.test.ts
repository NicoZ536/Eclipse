/** Was Laufen zusätzlich kostete (docs/befunde/opt12-p20.md): jeder Posten mit einer Probe */
import './packs.all';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import type { GameSession } from '../src/contracts/app';
import type { Interactable } from '../src/contracts/sim';
import { World } from '../src/sim/World';
import { buildField } from '../src/render/environment/field';
import { createInteractables } from '../src/render/environment/interactables';
import { modelIdOf, npcFigure, useNpcs, whoIs } from '../src/render/environment/objects/npc';
import { Occluders } from '../src/render/environment/occluders';
import { THEMES } from '../src/render/environment/theme';
import type { EnvCtx } from '../src/render/environment/types';
import { createWorldUniforms } from '../src/render/core/world';
import { createNpcFigure, hasNpc, npcModelSteps } from '../src/render/figures';
import { hasFigure } from '../src/render/figures/packs';
import { spec } from './helpers';

afterEach(() => { vi.unstubAllGlobals(); useNpcs({ has: hasFigure, make: createNpcFigure, prepare: npcModelSteps, ready: hasNpc }); });

describe('Leute, denen man entgegenläuft', () => {
  const made: string[] = []; let ready = false; const source = { has: hasFigure, ready: () => ready, make: (id: string) => { made.push(id); return { root: new THREE.Group(), update() {} }; } };
  const setup = (region: 'woods' | 'hub') => {
    made.length = 0; ready = false; useNpcs(source); const w = new World(spec(region, 4)), ctx = { root: new THREE.Group(), map: { ...w.map, interactables: [] }, field: buildField(w.map), theme: THEMES[region], q: { tier: 'medium', shadows: true, detail: 1 }, u: createWorldUniforms(), occluders: new Occluders(), place() {}, light() {}, material: () => new THREE.MeshLambertMaterial() } as unknown as EnvCtx;
    const soul = { id: 900, kind: 'lost_soul', x: 50, z: 50, rot: 0, radius: 1, state: 0, prompt: 'x', hold: 0, roomId: 0, progress: 0, data: {} } as unknown as Interactable; w.state.interactables = [soul];
    const mod = createInteractables(ctx, region !== 'hub'), s = { role: 'solo', state: w.state, map: w.map, localId: 1, alpha: 1 } as unknown as GameSession, cam = new THREE.PerspectiveCamera(); return { look: (z: number) => { cam.position.set(50, 12, z); cam.lookAt(50, 1, 50); cam.updateMatrixWorld(); }, at: (d: number) => { mod.update!(0.02, new THREE.Vector3(50 + d, 0, 50), s, cam); return made.length; }, end: () => mod.dispose() };
  };
  it('entstehen weit weg erst, wenn ihr Modell bereitliegt, und spätestens, bevor sie ins Bild kommen', () => {
    const a = setup('woods'); expect(a.at(45)).toBe(0); expect(a.at(36), 'außer Sicht und noch nicht gebaut: warten').toBe(0); expect(a.at(27), 'gleich im Bild').toBe(1); a.end();
    const b = setup('woods'); expect(b.at(36)).toBe(0); ready = true; expect(b.at(36), 'inzwischen fertig').toBe(1); expect(b.at(36)).toBe(1); b.end();
    const far = setup('woods'); expect(far.at(36)).toBe(0); far.look(80); expect(far.at(36), 'weit weg, aber im geöffneten Ausschnitt').toBe(1); far.end();
    const c = setup('hub'); expect(c.at(36), 'in der Zuflucht liegt alles bereit, dort bleibt die Reihenfolge').toBe(1); c.end();
  });
  it('heißen wie die Gestalt, die dann wirklich entsteht', () => {
    useNpcs(source); made.length = 0; for (const [kind, data, id] of [['lost_soul', {}, 'lost_soul'], ['merchant', {}, 'merchant'], ['npc', { npc: 'swantje' }, 'swantje']] as const) { const who = whoIs({ kind, data }, []); expect(who).toBe(id); npcFigure(who!, { tier: 'medium' } as never); } expect(made).toEqual(['lost_soul', 'merchant', 'swantje']); expect(whoIs({ kind: 'chest' }, [])).toBeNull();
    // Gefangene tragen die Kleidung ihres Gewerbes, das am Käfig steht
    const cage = [{ kind: 'quest', data: { folk: 'miner' } }], all = new Set(['npc_woodcutter', 'npc_woodcutter1', 'npc_woodcutter_miner', 'npc_woodcutter_miner2']); useNpcs({ ...source, has: (id) => all.has(id) }); const caged = (n: number, others = cage) => whoIs({ kind: 'npc', data: { npc: 'woodcutter', n } }, others);
    expect([caged(0), caged(2), caged(1)]).toEqual(['woodcutter_miner', 'woodcutter_miner2', 'woodcutter1']); expect([caged(1, []), caged(2, [])]).toEqual(['woodcutter1', 'woodcutter']); expect(modelIdOf({ kind: 'npc', data: { npc: 'woodcutter', n: 2 } }, cage)).toBe('npc_woodcutter_miner2');
  });
});

describe('Finger am Joystick', () => {
  it('meldet sich öfter, als gezeichnet wird: Gemalt wird einmal je Bild, gelenkt sofort', async () => {
    let writes = 0; const element = () => { const kids: unknown[] = [], on = new Set<string>(), style = new Proxy({ setProperty() {} } as Record<string, unknown>, { set(t, k, v) { writes++; t[k as string] = v; return true; } }); return { kids, style, className: '', get lastElementChild() { return kids.at(-1); }, appendChild: (k: unknown) => kids.push(k), classList: { contains: (c: string) => on.has(c), toggle: (c: string, v: boolean) => { if (v) on.add(c); else on.delete(c); } }, on }; };
    class Node {} vi.stubGlobal('Node', Node); vi.stubGlobal('document', { createElement: () => Object.assign(Object.create(Node.prototype) as object, {}) && Object.setPrototypeOf(element(), Node.prototype), createTextNode: () => new Node() }); vi.stubGlobal('innerWidth', 852); vi.stubGlobal('innerHeight', 393);
    const { Stick } = await import('../src/input/touch/stick'), s = new Stick(); s.place({ x: 90, y: 300, r: 54 }, true); s.begin(1, 120, 280); writes = 0;
    s.move(160, 280); s.move(161, 281); expect(writes, 'noch nichts gemalt').toBe(0); expect(s.x).toBeGreaterThan(0.5); s.paint(); const once = writes; expect(once).toBeGreaterThan(0); s.paint(); expect(writes, 'nichts Neues').toBe(once);
    s.move(200, 280); s.end(); const after = writes; s.paint(); expect(writes, 'losgelassen: kein alter Stand').toBe(after); expect(s.len).toBe(0);
  });
});
