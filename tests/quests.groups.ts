/**
 * Misst jede Auftragsart je Gebiet mit 1, 2, 3 und 4 Bots und mit viermal derselben Klasse, auf den echten Aufträgen und Schauplätzen der Kapitel.
 * Von Hand: `N=12 PART=1/4 KIND=traces,free REGION=ashlands SIZE=1,4,same npx vite-node tests/quests.groups.ts >> messung.csv`; danach `node tests/quests.groups.sum.mjs messung.csv`.
 */
import './helpers';
import { CLASS_IDS, type ClassId, type RegionId } from '../src/contracts/ids';
import type { QuestKind } from '../src/contracts/sim';
import { CHAPTERS, questsOf } from '../src/data/chapters';
import { usePace } from '../src/data/pace';
import { playRun } from './world.bot';

usePace(true);
const list = (v: string | undefined, d: string[]) => v?.split(',') ?? d, n = Number(process.env.N ?? 4), from = Number(process.env.FROM ?? 0), [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number) as [number, number];
const kinds = list(process.env.KIND, ['traces', 'free', 'seals', 'hunt', 'escort', 'hold', 'salvage', 'dark', 'boss']) as QuestKind[], regions = list(process.env.REGION, Object.keys(CHAPTERS)) as RegionId[], sizes = list(process.env.SIZE, ['1', '2', '3', '4', 'same']);
/** Gruppe des k-ten Laufs: Jede Klasse kommt gleich oft vor */
const party = (size: string, k: number): ClassId[] => (size === 'same' ? Array.from({ length: 4 }, () => CLASS_IDS[k % 4]!) : size === '3' ? CLASS_IDS.filter((_, i) => i !== k % 4) : size === '2' ? [CLASS_IDS[k % 4]!, CLASS_IDS[(k + 1 + (Math.floor(k / 4) % 3)) % 4]!] : size === '4' ? [0, 1, 2, 3].map((i) => CLASS_IDS[(i + k) % 4]!) : [CLASS_IDS[k % 4]!]);
let job = 0;
for (let k = from; k < from + n; k++) for (const kind of kinds) for (const region of regions) {
  const c = CHAPTERS[region]!, texts = questsOf(c).filter((t) => t.kind === kind); if (!texts.length) continue; const t = texts[k % texts.length]!, site = t.sites[(k + Math.floor(k / texts.length)) % t.sites.length]!, level = c.stages.find((s) => s.story === t)?.level ?? (t === c.boss ? c.bossLevel : c.stages[1]!.level);
  for (const size of sizes) {
    if (job++ % parts !== part - 1) continue; const who = party(size, k), r = playRun({ region, seed: 1000 + k * 37, party: who, level: level + 1, maxMin: 25, quest: { id: t.id, kind, step: 'free', stage: 0, level, site, ...(t.foe ? { foe: t.foe } : {}) } }), q = r.w.state.run.quest!;
    console.log([kind, region, size, k, t.id, site, who.join('+'), r.phase, r.minutes, `${q.done}/${q.need}`, r.downs, who.length, r.stuck.replace(/,/g, ';'), Math.round(r.xps.reduce((a, b) => a + b, 0) / r.xps.length)].join(','));
  }
}
