/** Figuren, die beim Laufen ins Bild kommen, halten es nicht an (docs/befunde/opt15-p26.md) */
import './packs.all';
import './modelle.dateien';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { GameSession } from '../src/contracts/app';
import { createWorldUniforms } from '../src/render/core/world';
import { figureModelSteps, hasNpc, npcMeasured } from '../src/render/figures';
import { bulkKnown, bulkOf } from '../src/render/figures/anim/bulk';
import { shadowGeometry } from '../src/render/figures/core/shadow';
import { finishSteps } from '../src/render/figures/core/tables';
import { qualityFor } from '../src/render/quality';
import { FigureStage } from '../src/render/stage';
import { world } from './helpers';

const stand = () => { const { w, p } = world({ empty: true }), q = qualityFor('low'), stage = new FigureStage(new THREE.Scene(), createWorldUniforms(), () => q), s = { localId: p.id, state: w.state, map: w.map, alpha: 1, role: 'solo' } as unknown as GameSession; return { w, p, q, stage, s, step: () => { w.state.tick++; stage.sync(s, 1 / 60); } }; };
describe('Figuren beim Laufen', () => {
  it('eine neue Gruppe Gegner bekommt ihre Figuren nacheinander, alle binnen weniger Bilder, und keine geht verloren', () => {
    const { w, p, stage, step } = stand(); w.state.tick = 100; step(); const before = stage.figs.size, ids = [0, 1, 2, 3].map((i) => w.spawnEnemy('lost', p.x + 4 + i, p.z, { level: 3, roomId: -1 }).id), got = () => ids.filter((id) => stage.figs.has(id)).length, seen: number[] = [];
    for (let n = 0; n < 7; n++) { step(); seen.push(got()); } expect(seen).toEqual([0, 1, 2, 3, 4, 4, 4]); w.state.actors.splice(w.state.actors.findIndex((a) => a.id === ids[1]), 1); step(); expect(got()).toBe(3); expect(stage.figs.size).toBe(before + 3);
  });
  it('was die ersten Schritte der Welt hinstellen, steht sofort, noch hinter dem Ladebild', () => { const { w, p, stage, step } = stand(); step(); const ids = [0, 1, 2].map((i) => w.spawnEnemy('lost', p.x + 4 + i, p.z, { level: 3, roomId: -1 }).id); step(); for (const id of ids) expect(stage.figs.has(id)).toBe(true); });
  it('wechselt die Welt unter dem Bild, stehen alle sofort wieder da', () => {
    const { w, p, stage, s, step } = stand(); w.spawnEnemy('lost', p.x + 4, p.z, { level: 3, roomId: -1 }); step(); step(); const moved = { ...s, state: { ...w.state, actors: w.state.actors.map((a) => (a.id === p.id ? a : { ...a, id: a.id + 500 })) } } as unknown as GameSession; stage.sync(moved, 1 / 60); for (const a of moved.state.actors) expect(stage.figs.has(a.id)).toBe(true);
  });
  it('ein Bewohner gilt erst als bereit, wenn auch Schattennetz und Maße stehen', () => {
    const q = { ...qualityFor('medium') }, id = 'merchant'; const m = finishSteps(figureModelSteps('npc_' + id, null, 0.78)); expect(hasNpc(id, q)).toBe(true); expect(npcMeasured(id, q)).toBe(false); shadowGeometry(m.solid ?? m.geometry, m.height); expect(npcMeasured(id, q)).toBe(false); expect(bulkKnown(m)).toBe(false);
    bulkOf(m); expect(npcMeasured(id, q)).toBe(true); expect(bulkOf(m)).toBe(bulkOf(m));
  });
});
