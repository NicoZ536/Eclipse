/** Bot spielt Abläufe in echten Aufträgen: `BEAT=winch,nest ART=traces REGION=woods CLS=guardian PARTY=4 PART=1/4 npx vite-node tests/quests.beats.play.ts`. Je Ablauf drei Ziele; `b` = Dauer jedes Ablaufs in s, solange jemand dort ist: Läuft der Bot zwischendurch einem Fund im Nachbarraum nach, zählt das nicht. */
import './helpers';
import { CLASS_IDS, type ClassId, type RegionId } from '../src/contracts/ids';
import type { QuestKind } from '../src/contracts/sim';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { Regions } from '../src/sim/registry';
import { beatAt } from '../src/sim/world/quests/beats';
import { PLACES, kindSpec } from './quests.kinds';
import { playRun } from './world.bot';

usePace(true); const env = process.env, ALL = 'sleepers runner winch clues levers falling nest ally duel lure bridge'.split(' ');
export const textFor = (kind: QuestKind, region: RegionId) => questsOf(CHAPTERS[region]!).find((t) => t.kind === kind) ?? Object.values(CHAPTERS).flatMap(questsOf).find((t) => t.kind === kind);
export function playBeat(beat: string, kind: QuestKind, k: number, o: Partial<Parameters<typeof playRun>[0]> = {}) {
  const [region, site] = PLACES[k]!, t = textFor(kind, region), begun: Record<number, number> = {}, took: Record<number, number> = {}, own = kind === 'hunt' ? { foe: t?.foe } : {};
  // Die Angaben des Textes gehören zu seinen eigenen Abläufen: Ein Name fürs Duell würde hier sonst zur Brut
  const acts = t?.acts; if (t) delete t.acts; let r: ReturnType<typeof playRun>;
  try { r = playRun({ region, seed: 101, cls: 'guardian', maxMin: 14, level: Regions.get(region).level + (k > 1 ? 3 : 1), quest: kindSpec(kind, region, site, { beats: [beat, beat, beat], ...(t ? { id: t.id } : {}), ...own }), ...o, watch: (w, me, ev) => { for (const n of [0, 1, 2]) { const b = beatAt(w, n); if (b?.phase === 'run') { begun[n] ??= 0; if (w.players.some((p) => Math.hypot(p.x - b.room.x, p.z - b.room.z) < b.room.r + 12)) begun[n]! += 1 / 60; } if (b?.phase === 'done' && begun[n] !== undefined) took[n] ??= Math.round(begun[n]!); } o.watch?.(w, me, ev); } }); } finally { if (t && acts) t.acts = acts; }
  return { r, took: Object.values(took) };
}
if (env.BEAT) {
  const [part, parts] = (env.PART ?? '1/1').split('/').map(Number) as [number, number], party = env.PARTY ? CLASS_IDS.slice(0, Number(env.PARTY)) : undefined; let n = 0;
  for (const beat of env.BEAT === 'all' ? ALL : env.BEAT.split(',')) for (const kind of (env.ART ?? 'traces').split(',') as QuestKind[]) PLACES.forEach(([region], k) => {
    if ((env.REGION && !env.REGION.split(',').includes(region)) || n++ % parts !== part - 1) return; const { r, took } = playBeat(beat, kind, k, party ? { party } : { cls: (env.CLS as ClassId) ?? 'guardian' }), q = r.w.state.run.quest!;
    console.log([beat.padEnd(9), kind.padEnd(8), region.padEnd(10), r.phase.padEnd(8), `${r.minutes} min`, `${q.done}/${q.need}`, `b ${took.join(' ')}`, `Stürze ${r.downs}`, `meiste ${r.most}`, r.stuck].join(' | '));
  });
}
