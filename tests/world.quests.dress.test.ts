/** Szenen an den Zielen der Aufträge: vorhanden, platziert, frei zugänglich und mit passend gekleideten Leuten. */
import './packs.all';
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { tradeOf } from '../src/data/chapters/folk';
import type { MapSpec, QuestSpec } from '../src/contracts/sim';
import { MODELS } from '../src/render/figures/models';
import { generateLevel } from '../src/sim/world/generator';
import { hasVignette } from '../src/sim/world/quests/dress';
import { siteOf } from '../src/sim/world/gen/sites';
import { spec } from './helpers';

const chapters = Object.values(CHAPTERS).map((c) => [(c!.region === 'doors' ? 'woods' : c!.region) /* Türen: Der Abschnitt nennt das Gebiet */, questsOf(c!).filter((q) => q.kind !== 'boss')] as const);
const mapOf = (region: MapSpec['regionId'], q: (typeof chapters)[number][1][number], site: string, seed = 7) => generateLevel({ ...spec(siteOf(site)?.region ?? region /* Rückwege spielen in ihrem alten Gebiet */, seed), quest: { id: q.id, kind: q.kind, step: 'free', stage: 1, level: 5, site, ...(q.foe ? { foe: q.foe } : {}) } as QuestSpec });

describe.each(chapters)('Zielplätze %s', (region, quests) => {
  it('jeder Auftrag erzählt am Ziel seine Geschichte', () => { expect(quests.filter((q) => !hasVignette(q.id)).map((q) => q.id)).toEqual([]); });
  it('jedes feste Ziel steht mit Körper da, Tragbares ohne, und nichts steckt darin', () => {
    for (const q of quests) if (q.mark) for (const site of q.sites) {
      const m = mapOf(region, q, site), goals = m.interactables.filter((i) => i.kind === 'quest'), at = `${q.id}@${site}`; expect(goals.length, at).toBe(3);
      for (const g of goals) {
        const body = m.props.find((p) => p.hidden && Math.hypot(p.x - g.x, p.z - g.z) < 0.01); if (q.kind === 'salvage') expect(body, `${at}: Die Last wird weggetragen, ein Körper bliebe unsichtbar stehen`).toBeUndefined(); else expect(body, at).toBeTruthy();
        expect(m.props.filter((p) => p !== body && p.collide > 0.3 && Math.hypot(p.x - g.x, p.z - g.z) < p.collide + 0.3).map((p) => p.kind), at).toEqual([]);
        // Kein Baum hängt von der Kamera aus vor dem Ziel
        expect(m.props.filter((p) => /^tree_(giant|pine|twisted|dead)$/.test(p.kind) && Math.abs(p.x - p.z - g.x + g.z) < 1.4 && p.x + p.z > g.x + g.z && p.x + p.z < g.x + g.z + 4), at).toEqual([]);
      }
    }
  });
  it('gleiche Angaben ergeben dieselbe Karte', () => { const q = quests[1]!; expect(JSON.stringify(mapOf(region, q, q.sites[0]!).props)).toBe(JSON.stringify(mapOf(region, q, q.sites[0]!).props)); });
});
it('Gefangene tragen Kleidung, zu der es ein Modell gibt', () => {
  for (const [, quests] of chapters) for (const q of quests) { const t = tradeOf(q.id); if (!t) continue; expect(['free', 'pilot', 'bell'], q.id).toContain(q.kind); for (const n of ['', 1, 2]) expect(`npc_woodcutter_${t}${n}` in MODELS, `${t}${n}`).toBe(true); }
});
