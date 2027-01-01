/** Figuren wechseln beim Näherkommen ihr Netz. Liegt das neue noch gepackt im Speicher, darf der Wechsel das Bild nicht anhalten (docs/befunde/opt12-p20.md). */
import './packs.all';
import * as THREE from 'three';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import '../src/sim/content';
import type { Actor } from '../src/contracts/sim';
import { createFigure } from '../src/render/figures';
import { forgetView } from '../src/render/figures/core/stages';
import { IDLE_ACTOR, type RiggedFigure } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';

const packed = new Set<unknown>(), woken: unknown[] = [], state = { off: false };
vi.mock('../src/render/core/rest', async (real) => ({ ...(await real<object>()), rest: state_(), asleep: (g: unknown) => packed.has(g), wake: (l: unknown[]) => { woken.push(...l); } }));
function state_() { return new Proxy({} as Record<string, unknown>, { get: (_t, k) => (k === 'off' ? state.off : undefined), set: () => true }); }

describe('Netzwechsel einer Figur', () => {
  const q = qualityFor('medium'), no = null as never; beforeAll(() => { vi.stubGlobal('innerWidth', 852); vi.stubGlobal('innerHeight', 393); });
  /** Wer nicht geht, hält einen der zwei Plätze zum Überblenden */ const all: RiggedFigure[] = []; afterEach(() => { for (const f of all.splice(0)) f.dispose(); });
  const figure = () => { for (const f of all.splice(0)) f.dispose(); forgetView(); packed.clear(); woken.length = 0; const a = { ...IDLE_ACTOR, id: 5, kind: 'enemy', team: 'foes', defId: 'lost', x: 0, z: 0, stats: { maxHp: 1 } } as unknown as Actor, f = createFigure(a, q) as RiggedFigure; all.push(f); return { f, m: f.model, step(dist: number) { const c = new THREE.PerspectiveCamera(30, 852 / 393, 0.1, 200); c.position.set(0, dist * 0.7, dist * 0.7); c.lookAt(0, 0, 0); c.updateMatrixWorld(); f.update(a, 1 / 60, null); f.mesh.onBeforeRender(no, no, c, f.mesh.geometry, no, no); f.mesh.onAfterRender(no, no, c, f.mesh.geometry, no, no); return f.mesh.geometry; } }; };
  it('behält das bisherige, bis das neue nebenher ausgepackt ist', () => {
    const { m, step } = figure(); for (let i = 0; i < 40; i++) step(26); const near = step(26); let far = near; for (let i = 0; i < 60 && far === near; i++) far = step(160); expect(far, 'ausgepackt: wechselt').toBe(m.far); expect(woken).toHaveLength(0);
    const b = figure(); for (let i = 0; i < 40; i++) b.step(26); const own = b.step(26); packed.add(b.m.far); b.m.far!.dispose(); /* liegt auch nicht mehr auf der Grafikkarte */ for (let i = 0; i < 20; i++) expect(b.step(160), 'noch gepackt').toBe(own); expect(woken).toContain(b.m.far);
    packed.clear(); let g = own; for (let i = 0; i < 60 && g === own; i++) g = b.step(160); expect(g, 'jetzt').toBe(b.m.far);
  });
  it('wartet nicht, wenn das Netz schon einmal dran war oder niemand nebenher auspackt', () => {
    const { m, step } = figure(); for (let i = 0; i < 40; i++) step(26); for (let i = 0; i < 90; i++) step(160); expect(step(160)).toBe(m.far); for (let i = 0; i < 90; i++) step(26); packed.add(m.far); let g = step(160); for (let i = 0; i < 60 && g !== m.far; i++) g = step(160); expect(g, 'liegt schon auf der Grafikkarte').toBe(m.far);
    const b = figure(); for (let i = 0; i < 40; i++) b.step(26); packed.add(b.m.far); b.m.far!.dispose(); state.off = true; let h = b.step(160); for (let i = 0; i < 60 && h !== b.m.far; i++) h = b.step(160); state.off = false; expect(h, 'ohne Helfer wie früher').toBe(b.m.far);
  });
});
