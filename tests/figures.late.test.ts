/** Figurenpakete, bevor sie da sind. Eigene Datei: Hier darf nichts sie vorher laden. */
import './modelle.dateien';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { GameSession } from '../src/contracts/app';
import { createWorldUniforms } from '../src/render/core/world';
import { figureModel } from '../src/render/figures';
import { figureReady, packOf, patienceFor } from '../src/render/figures/packs';
import { qualityFor } from '../src/render/quality';
import { FigureStage } from '../src/render/stage';
import { world } from './helpers';

describe('Figuren, die erst nachgeladen werden', () => {
  it('nichts, was am Stück gebaut wird, wartet auf ein Paket: Statt des Hauptfadens steht höchstens ein Stellvertreter', async () => {
    const t = performance.now(); expect(packOf('frost_nurse')).toBe('frost');
    expect(figureModel('frost_nurse', null, 0.5).key).toBe('lost'); expect(performance.now() - t).toBeLessThan(4000); const a = patienceFor('glacier'); expect(patienceFor('ice_hound')).toBeLessThanOrEqual(a);
    await vi.waitFor(() => { expect(figureReady('frost_nurse')).toBe(true); }, 20_000); expect(figureModel('frost_nurse', null, 0.5).key, 'der Stellvertreter wird nicht behalten').toBe('frost_nurse');
  });
  it('wer verschwindet, bleibt nicht als Geist stehen, während die Figur eines Neuen noch unterwegs ist', () => {
    const { w, p } = world({ empty: true }), q = qualityFor('low'), scene = new THREE.Scene(), stage = new FigureStage(scene, createWorldUniforms(), () => q), s = { localId: p.id, state: w.state, map: w.map, alpha: 1 } as unknown as GameSession;
    const old = w.spawnEnemy('lost', p.x + 3, p.z, { level: 1 }); stage.sync(s, 1 / 60); const root = stage.figs.get(old.id)!.root; expect(root.parent).toBe(scene);
    w.state.actors.splice(w.state.actors.indexOf(old), 1); const fresh = w.spawnEnemy('tomb_guard', p.x + 3, p.z, { level: 1 }); expect(figureReady('tomb_guard'), 'das Paket fehlt noch').toBe(false);
    stage.sync(s, 1 / 60); expect(stage.figs.has(fresh.id)).toBe(false); expect(stage.figs.has(old.id)).toBe(false); expect(root.parent).toBeNull();
  });
});
