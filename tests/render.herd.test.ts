/** Rudelschatten: gleiche Figuren in einem Aufruf, keine doppelt und keine vergessen. */
import './packs.all';
import './modelle.dateien';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Actor } from '../src/contracts/sim';
import '../src/sim/content';
import { createFigure } from '../src/render/figures';
import { BONE_SLOT } from '../src/render/figures/core/bonePalette';
import { Herd } from '../src/render/figures/core/herd';
import { IDLE_ACTOR, type RiggedFigure } from '../src/render/figures/figure';
import { qualityFor } from '../src/render/quality';

const q = qualityFor('medium'), make = (defId: string, x: number) => { const f = createFigure({ ...IDLE_ACTOR, kind: 'enemy', team: 'foes', defId } as unknown as Actor, q) as RiggedFigure; f.root.position.set(x, 0, 0); f.root.updateMatrixWorld(true); return f; };
const light = new THREE.OrthographicCamera(-20, 20, 20, -20, 0.1, 80); light.position.set(5, 30, 5); light.lookAt(0, 0, 0); light.updateMatrixWorld(true); const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse));
type Batch = THREE.SkinnedMesh & { count: number; row: number };
let places: Float32Array, sent = 0; const gl = { initTexture: (t: THREE.DataTexture) => { places = t.image.data as Float32Array; sent++; } } as unknown as THREE.WebGLRenderer;
function pack(figs: RiggedFigure[]) {
  const scene = new THREE.Scene(), herd = new Herd(() => figs.map((f) => f.shadow)); scene.add(herd, ...figs.map((f) => f.root)); const batches = () => (herd.children as Batch[]).filter((m) => m.visible), single = () => figs.filter((f) => f.shadow!.layers.isEnabled(0) && f.shadow!.visible && f.shadow!.castShadow);
  return { herd, batches, single, gather: () => herd.gather(gl, light, frustum) };
}
describe('Schatten im Rudel', () => {
  it('fasst gleiche Arten zusammen; wer allein ist, wirft selbst', () => {
    const figs = [make('lost', 0), make('mist_witch', 1), make('lost', 2), make('lost', -2)], t = pack(figs); t.gather(); const [b] = t.batches(); expect(t.batches().length).toBe(1); expect(b!.count).toBe(3); expect(b!.geometry).toBe(figs[0]!.shadow!.geometry); expect(t.single()).toEqual([figs[1]]);
    // Lage im Raum der Lampe und erster Knochen wie beim Einzelnen
    const row = b!.row * 512, at = [figs[0]!, figs[2]!, figs[3]!], want = new THREE.Matrix4(); at.forEach((f, i) => { const got = places.slice(row + i * 16, row + i * 16 + 16); want.multiplyMatrices(light.matrixWorldInverse, f.root.matrixWorld); expect(got[BONE_SLOT]).toBe(f.shadow!.bindMatrixInverse.elements[BONE_SLOT]); got[BONE_SLOT] = 0; expect([...got]).toEqual([...new Float32Array(want.elements)]); });
    expect(sent).toBe(1); expect(new Set(at.map((_, i) => places[row + i * 16 + BONE_SLOT])).size).toBe(3);
  });
  it('behält je Art seine Zeile, auch wenn Three.js die Szene durchrechnet', () => {
    const t = pack([make('lost', 0), make('lost', 1), make('mist_witch', 2), make('mist_witch', 3)]); t.herd.parent!.updateMatrixWorld(true); t.gather(); const l = t.batches(); expect(l.length).toBe(2); expect(l.map((b) => b.bindMatrixInverse.elements[BONE_SLOT])).toEqual(l.map((b) => b.row)); expect(new Set(l.map((b) => b.row)).size).toBe(2);
  });
  it('lässt aus, was keinen Schatten wirft: außerhalb der Lampe, zerfallen, zu weit weg oder verborgen', () => {
    const figs = [make('lost', 0), make('lost', 2), make('lost', 500), make('lost', 1), make('lost', -1), make('lost', 3)], t = pack(figs); figs[3]!.shadow!.castShadow = false; figs[4]!.shadow!.visible = false; figs[5]!.root.visible = false; t.gather(); expect(t.batches().map((b) => b.count)).toEqual([2]);
  });
  it('gibt den Einzelnen ihren Schatten zurück, nach dem Durchgang, sobald das Rudel sich auflöst und wenn die Karte wechselt', () => {
    const figs = [make('lost', 0), make('lost', 2)], t = pack(figs); t.gather(); expect(t.single()).toEqual([]); t.herd.scatter(); expect(t.batches()).toEqual([]); expect(t.single()).toEqual(figs); t.gather(); figs[1]!.shadow!.castShadow = false; t.gather(); expect(t.batches()).toEqual([]); expect(t.single()).toEqual([figs[0]]);
    figs[1]!.shadow!.castShadow = true; t.gather(); expect(t.batches().length).toBe(1); const g = figs[0]!.shadow!.geometry; t.herd.forget(); expect(t.single().length).toBe(2); expect((t.herd.children as Batch[]).some((m) => m.geometry === g)).toBe(false);
  });
  it('bleibt bei mehr Arten als Netzen vollständig: Der Rest wirft einzeln', () => {
    const ids = ['lost', 'mist_witch', 'thorn_beast', 'ruin_archer', 'cursed_knight', 'shadow_hunter', 'soul_eater', 'drowned', 'ash_fiend', 'eclipse_knight'], figs = ids.flatMap((id) => { try { return [make(id, 0), make(id, 1)]; } catch { return []; } }).filter((f) => f.shadow), t = pack(figs);
    for (let i = 0; i < 3; i++) { t.gather(); expect(t.batches().length).toBeLessThanOrEqual(8); expect(t.batches().reduce((n, b) => n + b.count, 0) + t.single().length).toBe(figs.length); }
  });
});
