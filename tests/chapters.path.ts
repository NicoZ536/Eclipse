/** Ein Weg durch die Kapitel ohne Kämpfe: Stand eines Helden, der hierher gespielt hat, und das Verbuchen eines Auftrags. */
import type { CharacterSave, ProfileSave } from '../src/contracts/meta';
import { EXPEDITION_REGIONS, type RegionId } from '../src/contracts/ids';
import type { QuestSpec, RunState } from '../src/contracts/sim';
import { CHAPTERS } from '../src/data/chapters';
import { applyRunResult } from '../src/meta/run';

/** Trägt die Kapitel davor als gespielt ein: In der Regel bleiben in den Wäldern drei Aufträge liegen, in jedem späteren Kapitel zwei. */
export function playedBefore(p: ProfileSave, region: RegionId) {
  const before = EXPEDITION_REGIONS.slice(0, EXPEDITION_REGIONS.indexOf(region)), last = before.at(-1);
  for (const r of before) { const c = CHAPTERS[r]; if (!c) continue; const done = c.pool.slice(0, r === last ? c.pool.length - (r === 'woods' ? 3 : 2) : undefined); (p.story.chapters ??= {})[r] = { stage: c.stages.length, free: 0, have: 0, fails: 0, n: done.length, log: done.map((t) => ({ id: t.id, site: `q_${t.id}` })) }; }
}
export function bookRun(p: ProfileSave, c: CharacterSave, region: RegionId, q: QuestSpec, complete = true) {
  /* Den Sieg über die Schmiede trägt im Spiel schon der Lauf ein */ if (complete && q.id === 'chain_frauke') p.story.flags.boss_chain_daughter = 1; if (complete && q.id === 'chain_nail') p.story.flags.boss_chain_father = p.story.flags.boss_chain_daughter = 1;
  const need = q.kind === 'boss' ? 1 : 3; return applyRunResult(p, c, { regionId: region, difficulty: 'wanderer', seed: 1, time: 700, cleared: [1, 2], secrets: 0, quest: { ...q, need, done: complete ? need : 0, complete, marks: [], what: '' }, ...(q.kind === 'boss' && complete ? { bossDown: true } : {}) } as unknown as RunState, { xp: 50, resources: {}, items: [], kills: 3, damage: 1, healing: 0, downs: 0 }, complete);
}
