/** Gemeinsamer Aufbau für world.chapter2/3.test.ts: Der Bot spielt jeden Auftrag eines Kapitels auf echten Karten vom Aufbruch bis zum Portal. */
import { describe, expect, it } from 'vitest';
import './helpers';
import { playRun } from './world.bot';
import { CLASS_IDS, type ClassId, type RegionId } from '../src/contracts/ids';
import type { QuestSpec } from '../src/contracts/sim';
import { CHAPTERS, questsOf, type QuestText } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { siteOf } from '../src/sim/world/gen/sites';

export function playChapter(region: RegionId) {
  usePace(true); const c = CHAPTERS[region]!, texts = questsOf(c), levelOf = (t: QuestText) => c.stages.find((s) => s.story === t)?.level ?? (t === c.boss ? c.bossLevel : c.stages[1]!.level);
  const specOf = (t: QuestText, site: string): QuestSpec => ({ id: t.id, kind: t.kind, step: 'free', stage: 0, level: levelOf(t), site, ...(t.foe ? { foe: t.foe } : {}) });
  /** Zwei bis drei Level über dem Auftrag, wie in den gemessenen Laufbahnen. Ein Bot darf einen Kampf verlieren, aber nie festhängen: Erst drei Niederlagen auf verschiedenen Karten gelten als nicht zu schaffen. */
  const finish = (t: QuestText, k: number, party: ClassId[]) => {
    for (let n = 0; n < 3; n++) { const site = t.sites[(k + n) % t.sites.length]!, seen: string[] = [], r = playRun({ region: siteOf(site)!.region, seed: 11 + k * 7 + n * 101, party, level: levelOf(t) + 3, maxMin: 20, quest: specOf(t, site), watch: (w) => { const o = w.state.run.objective, g = w.state.interactables.find((i) => i.kind === 'exit_portal'); if (seen.at(-1) !== o) seen.push(o); if (t.keep?.portal && g && !w.state.run.quest!.complete) { expect(g.prompt, `${t.id}: Portal zu früh benutzbar`).toBe(''); expect(w.mem.hold?.lit).toBe(true); } } }), q = r.w.state.run.quest!, at = `${t.id} ${site} ${party} ${r.stuck} ${seen.at(-1)}`; expect(r.stuck, at).toBe(''); expect(['victory', 'failed'], at).toContain(r.phase); if (r.phase === 'failed') continue; expect(q.complete, at).toBe(true); expect(!!r.w.state.run.bossDown, at).toBe(t.kind === 'boss'); return; }
    throw new Error(`${t.id}: dreimal verloren (${party})`);
  };
  describe(`Kapitel ${region} im Lauf`, () => {
    it.each(texts.map((t, k) => [t.id, t, k] as const))('%s ist allein zu schaffen', (_id, t, k) => finish(t, k, [CLASS_IDS[k % 4]!]), 150000);
    it.each([...c.stages.map((s) => s.story), c.boss].map((t, k) => [t.id, t, k] as const))('%s ist zu viert zu schaffen', (_id, t, k) => finish(t, k + 1, [...CLASS_IDS]), 150000);
  });
}
