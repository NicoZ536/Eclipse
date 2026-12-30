/** Aus „Dateien“ auf die Karte: Was sich aufstellen lässt, steht im Projekt, in einem Schritt, und kommt samt seinen Dateien ins Inhaltspaket. */
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { Docs, memoryShelf } from '../src/editor/core/docs';
import { History } from '../src/editor/core/history';
import type { Ctx } from '../src/editor/core/module';
import { Project } from '../src/editor/core/project';
import { SPRITE_STYLE, standable } from '../src/editor/modules/assets/place';
import type { AssetItem } from '../src/editor/modules/assets/transfer';
import type { Library } from '../src/editor/modules/scene/library';
import { firstSize, placeItem, soundOf } from '../src/editor/modules/scene/place';
import { storeOf } from '../src/editor/modules/scene/store';
import { neededFiles } from '../src/pack/shape/assets';
import { MODEL_FORM, PARTICLES, type SceneData, emptyEdits, isModelRef, make, shape } from '../src/pack/shape/scene';
import { shapeBody } from '../src/pack/sim/scene/place';
import { unit } from '../src/pack/view/scene/models';
import { Enemies } from '../src/sim/registry';

const BASE = { spec: { regionId: 'hub', seed: 1 }, region: 'hub', spawn: { x: 10, z: 10 }, rooms: [], props: [], lights: [], gates: [], uses: [] };
/** Editor ohne Oberfläche: echter Verlauf, echtes Projekt; das Spiel liefert nur, was das Aufstellen fragt */
function bench(o: { size?: [number, number, number]; converted?: boolean } = {}) {
  const docs = new Docs(memoryShelf(), null), history = new History(), project = new Project(docs, history), said: string[] = [];
  const part = { collide: () => 0.7, base: () => BASE, address: (p: string) => `/${p}`, standalone: async () => ({ bytes: o.converted ? new Uint8Array([1, 2, 3]) : null, size: o.size ?? [2, 1, 1] }) };
  const kit = { part: () => part, registry: { Enemies }, world: { map: {} }, catalog: { enemies: [{ id: 'lost', name: 'Verlorener' }] } };
  const bus = { on: () => () => {} }, ctx = { game: { kit, need: () => kit, needWorld: () => kit.world, on: () => () => {}, bus }, history, project, docs, dialogs: { toast: (t: string) => said.push(t) }, log: () => {}, scene: { changed: () => {}, bus } } as unknown as Ctx, store = storeOf(ctx);
  Object.defineProperty(store, 'base', { get: () => BASE }); const lib = { kinds: [{ kind: 'campfire', n: 3 }], loops: ['em_fire'], sounds: ['slam'], load: async () => {} } as unknown as Library;
  const made = () => Object.values((project.raw('scene') as SceneData).scenes).flatMap((e) => Object.entries(e.made)), put = (kind: AssetItem['kind'], ref: string, name = 'Ding') => placeItem(ctx, store, lib, { kind, ref, name }, { x: 12, z: 8 }); return { history, project, said, made, put };
}

describe('Aufstellen aus „Dateien“', () => {
  it('Requisite, Gegner, Partikelbild und Klänge werden je ein Objekt des Projekts in einem Schritt', async () => {
    for (const [kind, ref, want] of [['prop', 'campfire', { kind: 'prop', p: { kind: 'campfire', collide: 0.7 } }], ['figure', 'lost', { kind: 'spawn', p: { enemy: 'lost', count: 1 } }], ['sprite', 'flame', { kind: 'particles', p: { style: 'embers' } }], ['soundname', 'em_fire', { kind: 'sound', p: { name: 'em_fire', every: 0 } }], ['sound', 'public/audio/sfx/slam_1.mp3', { kind: 'sound', p: { name: 'slam', every: 6 } }]] as const) {
      const b = bench(), out = await b.put(kind, ref); expect(b.made(), ref).toHaveLength(1); const [id, m] = b.made()[0]!; expect(out).toBe(`made:${id}`); expect(m).toMatchObject(want); expect([m.at[0], m.at[2]]).toEqual([12, 8]); expect(b.history.entries).toHaveLength(1); expect(shape.check(b.project.raw('scene'))).toEqual(b.project.raw('scene')); await b.history.undo(); expect(b.made()).toHaveLength(0);
    }
  });
  it('was sich nicht aufstellen lässt, sagt warum und ändert nichts', async () => {
    for (const [kind, ref, why] of [['sprite', 'claw', /gehört zu Angriffen/], ['sound', 'public/audio/music/boss.mp3', /Musik gehört zum Gebiet/], ['sound', 'public/audio/ambience/woods.mp3', /Atmosphäre/], ['sound', 'public/audio/voice/talla/a_1.mp3', /Stimmen/], ['soundname', 'gibtsnicht', /nicht als Geräusch/], ['prop', 'gibtsnicht', /nicht einzeln/], ['model', 'i_chest', /benutzbaren Dings/], ['model', 'asset:fehlt', /nicht mehr zum Projekt/]] as const) { const b = bench(); await expect(b.put(kind, ref), ref).rejects.toThrow(why); expect(b.history.entries, ref).toHaveLength(0); }
    for (const [kind, ref] of [['figure', 'gibtsnicht'], ['clip', 'fx:slam'], ['font', 'x.woff2']] as const) expect(await bench().put(kind, ref), ref).toBeNull();
  });
  it('fremdes Maß kommt auf 2 m, glaubhaftes bleibt; keine Kante verschwindet', () => { expect(firstSize([2, 1, 1])).toEqual({ size: [2, 1, 1], fitted: false }); expect(firstSize([90, 180, 45])).toEqual({ size: [1, 2, 0.5], fitted: true }); expect(firstSize([0.01, 0.02, 0.01])).toEqual({ size: [1, 2, 1], fitted: true }); expect(firstSize([3, 0, 3]).size[1]).toBe(0.01); });
  it('liest den Klangnamen aus dem Pfad', () => { expect(soundOf('public/audio/sfx/em_fire_1.mp3')).toBe('em_fire'); expect(soundOf('public/audio/sfx/gong.mp3')).toBe('gong'); expect(soundOf('public/audio/music/boss.mp3')).toBeNull(); });
  it('„In die Szene stellen“ steht nur da, wo es etwas bewirkt', () => { const can = (kind: AssetItem['kind'], ref: string) => standable({ kind, ref, name: '' }); expect([can('prop', 'crate'), can('sound', 'asset:a1b'), can('model', 'asset:a1b'), can('sprite', 'flame')]).toEqual([true, true, true, true]); expect([can('sound', 'public/audio/music/x.mp3'), can('model', 'i_chest'), can('sprite', 'claw'), can('font', 'x'), can('image', 'x'), can('clip', 'run')]).toEqual([false, false, false, false, false, false]); });
  it('jedes Partikelbild mit Quelle führt zu einer vorhandenen Art', () => { const known = PARTICLES.map(([id]) => id as string); for (const s of Object.values(SPRITE_STYLE)) expect(known).toContain(s); });
});

describe('Eigenes Modell auf der Karte', () => {
  const at: [number, number, number] = [4, 0.5, 4], m = () => make('shape', at, { form: MODEL_FORM, file: 'asset:asset-klotz' }, { size: [2, 2, 1] });
  it('hält auf wie ein Körper gleicher Größe', () => { expect(shapeBody(m(), [4, 1, 4])).toEqual(shapeBody(make('shape', at, { form: 'box' }, { size: [2, 2, 1] }), [4, 1, 4])); });
  it('nimmt nur eingeführte Dateien und Modelle des Spiels an, keine fremde Adresse', () => { expect(isModelRef('asset:asset-klotz')).toBe(true); expect(isModelRef('src/render/imported/data/lost.bin')).toBe(true); for (const bad of ['https://fremd.example/x.bin', '//fremd.example/x.bin', 'src/render/imported/data/../../x.bin', 'public/andenken/1.webp', '', null, 3]) expect(isModelRef(bad), String(bad)).toBe(false); });
  it('Datei und eigener Klang kommen ins Inhaltspaket', () => {
    const file = (id: string, kind: 'model' | 'sound') => ({ name: id, kind, mime: '', ext: kind === 'model' ? 'bin' : 'wav', bytes: 3, parts: [id], info: {} }), scene: SceneData = { scenes: { woods: { ...emptyEdits(), made: { a: m(), b: make('sound', at, { name: 'asset:asset-summen', lufs: -20 }) } } }, layers: {} };
    const n = neededFiles({ scene: shape.check(JSON.parse(JSON.stringify(scene))), assets: { files: { 'asset-klotz': file('asset-klotz', 'model'), 'asset-summen': file('asset-summen', 'sound'), 'asset-rest': file('asset-rest', 'sound') }, swaps: {} } }); expect(n.files.map((f) => f.id).sort()).toEqual(['asset-klotz', 'asset-summen']); expect(n.missing).toEqual([]);
  });
  it('ein Netz kommt auf 1 m, seine Richtungen stimmen nach dem Vergrößern wieder', () => {
    const g = new THREE.ConeGeometry(1, 4, 8), was = g.clone(), size = new THREE.Vector3(); was.computeBoundingBox(); was.boundingBox!.getSize(size); unit(THREE, g); const b = g.boundingBox!; expect(b.min.toArray().map((v) => +v.toFixed(5))).toEqual([-0.5, -0.5, -0.5]); expect(b.max.toArray().map((v) => +v.toFixed(5))).toEqual([0.5, 0.5, 0.5]);
    const n = g.getAttribute('normal'), o = was.getAttribute('normal'), v = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i < n.count; i++) { v.fromBufferAttribute(n, i).multiply(size).normalize(); w.fromBufferAttribute(o, i).normalize(); if (w.length()) expect(v.distanceTo(w)).toBeLessThan(1e-4); }
  });
});
