/** Schauplätze aller fünf Gebiete für die Auftragsarten Geleit, Feuer halten, Bergen und Dunkle Stunde, unabhängig von den Kapiteln. Von Hand: `KIND=hold REGION=ashlands SEEDS=1,2 CLS=shade npx vite-node tests/quests.kinds.ts` */
import './helpers';
import type { ClassId, RegionId } from '../src/contracts/ids';
import type { QuestKind, QuestSpec } from '../src/contracts/sim';
import { usePace } from '../src/data/pace';
import { Regions } from '../src/sim/registry';
import { addSite } from '../src/sim/world/gen/sites';
import { playRun } from './world.bot';

usePace(true);
addSite('t_valtheris', 'valtheris', 'Königsstraße', 'Probe', { keep: 'S A B C D E F H I', start: 'S', marks: 'C D F', end: 'A' });
addSite('t_sanctum', 'sanctum', 'Kaskade', 'Probe', { keep: 'S A B C D E F H I', start: 'S', marks: 'C F H', end: 'A' });
addSite('t_ashlands', 'ashlands', 'Kraterrand', 'Probe', { keep: 'S A B C D E F N', start: 'S', marks: 'C E F', end: 'A' });
addSite('t_citadel', 'citadel', 'Doppelhelix', 'Probe', { keep: 'S A B C D E F G H I', start: 'S', marks: 'D F H', end: 'A' });
export const NEW_KINDS = ['escort', 'hold', 'salvage', 'dark'] as const satisfies QuestKind[];
export const PLACES: [RegionId, string][] = [['woods', 'w_hoefe'], ['valtheris', 't_valtheris'], ['sanctum', 't_sanctum'], ['ashlands', 't_ashlands'], ['citadel', 't_citadel']];
export const kindSpec = (kind: QuestKind, region: RegionId, site: string, o: Partial<QuestSpec> = {}): QuestSpec => ({ id: `probe_${kind}`, kind, step: 'free', stage: 0, level: Regions.get(region).level, site, ...o });
if (process.env.KIND) {
  const seeds = (process.env.SEEDS ?? '1').split(',').map(Number), classes = (process.env.CLS ?? 'guardian,shade,arcanist,soulcaller').split(',') as ClassId[];
  for (const kind of process.env.KIND.split(',') as QuestKind[]) for (const [region, site] of PLACES) if (!process.env.REGION || process.env.REGION.split(',').includes(region)) for (const seed of seeds) for (const cls of classes) {
    const seen: string[] = [], r = playRun({ region, seed: seed * 101, cls, maxMin: 20, quest: kindSpec(kind, region, site), ...(process.env.HOME_ ? { bot: { home: true } } : {}), watch: (w) => { const o = w.state.run.objective.replace(/\d+ %/g, '%'); if (seen.at(-1) !== o) seen.push(o); } }), q = r.w.state.run.quest!;
    console.log([kind.padEnd(8), region.padEnd(10), String(seed), cls.padEnd(10), r.phase.padEnd(8), `${r.minutes} min`, `${q.done}/${q.need}${q.complete ? ' fertig' : ''}`, `XP ${r.xp}`, `Funde ${r.items}`, `Segen ${r.boons}`, `Stürze ${r.downs}`, q.guard ? `Reserve ${q.guard.spare}` : q.danger ? `Gefahr ${q.danger}` : '', r.stuck].join(' | ')); if (process.env.WHY) console.log('   ', seen.slice(-14).join(' > '));
  }
}
