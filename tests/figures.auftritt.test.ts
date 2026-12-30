/** Wer in einem Auftrag auftritt, ist hinter dem Ladebild schon gebaut, und zwar genau in der Stufe, in der er im Spiel steht. */
import './packs.all';
import './modelle.dateien';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { EXPEDITION_REGIONS, type EnemyId } from '../src/contracts/ids';
import { CHAPTERS, type QuestText } from '../src/data/chapters';
import type { GameSession } from '../src/contracts/app';
import { createWorldUniforms } from '../src/render/core/world';
import { cachedModels } from '../src/render/figures';
import { questCast } from '../src/render/questCast';
import { qualityFor } from '../src/render/quality';
import { FigureStage, castOf } from '../src/render/stage';
import { finishSteps } from '../src/render/figures/core/tables';
import { Enemies } from '../src/sim/registry';
import { NAMED } from '../src/sim/world/quests/named';

const quests = Object.values(CHAPTERS).flatMap((c) => [...c.stages.map((s) => s.story), c.boss, ...c.pool, ...(c.back ?? []), ...(c.wish ? [c.wish.quest] : [])]);
const specOf = (t: QuestText) => ({ regionId: 'woods' as const, quest: { id: t.id, kind: t.kind, step: 'free' as const, stage: 0, level: 1, site: t.sites[0]!, ...(t.foe ? { foe: t.foe } : {}) } });
/** wie `spawnNamed` */ const model = (id: string) => (Enemies.find(id as EnemyId) ? id : NAMED[id]?.stand);

describe('Aufgebot der Aufträge', () => {
  it('nennt jeden Gegner, den der Text nennt', () => {
    expect(quests.length).toBeGreaterThan(100);
    for (const t of quests) { const { foes } = questCast(specOf(t)); for (const f of [t.foe, t.chief, ...(t.acts ?? []).map((a) => a?.foe)]) if (typeof f === 'string' && model(f)) expect(foes, `${t.id}: ${f}`).toContain(model(f)); }
  });
  it('die Zuflucht braucht niemanden', () => expect(questCast({ regionId: 'hub' })).toEqual({ foes: [], later: [] }));
  it.each([...EXPEDITION_REGIONS])('%s: jedes Modell entsteht nur einmal', (region) => {
    const q = qualityFor('medium'), stage = new FigureStage(new THREE.Scene(), createWorldUniforms(), () => q), had = new Set(cachedModels()), figs = stage.preload(region);
    const made = [...cachedModels()].filter((m) => !had.has(m)).map((m) => m.key); /* `beat_friend` trägt den Leib des Verlorenen, ist aber eine eigene Figur */ expect(made.filter((k, i) => k !== 'lost' && made.indexOf(k) !== i)).toEqual([]); expect(made.filter((k) => k === 'lost').length).toBeLessThanOrEqual(2);
    expect(figs.length).toBeGreaterThanOrEqual(new Set(castOf(region, null)).size); for (const f of figs) f.dispose();
  });
  it('mit Auftrag steht sein Zwischengegner bereit', () => {
    const q = qualityFor('medium'), stage = new FigureStage(new THREE.Scene(), createWorldUniforms(), () => q), t = quests.find((x) => x.foe === 'chain_smith')!, s = { state: { spec: specOf(t), actors: [], interactables: [] } } as unknown as GameSession;
    const figs = finishSteps(stage.preloading('ashlands', false, s)); expect([...cachedModels()].filter((m) => m.key === 'chain_smith')).toHaveLength(1); for (const f of figs) f.dispose();
  });
});
