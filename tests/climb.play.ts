/**
 * Misst freie Aufstiege: Zeit je Glied und Aufgabe, dazu die Zeit eines Menschen (tests/human.ts).
 * `CLS=guardian,shade SEEDS=1,2 MAX=20 HOME=10 BOOST=1.5 VITE_ETAPPEN=5 npx vite-node tests/climb.play.ts`
 */
import './helpers';
import type { ClassId } from '../src/contracts/ids';
import { usePace } from '../src/data/pace';
import { climb } from './climb.bot';
import { EXTRA, NORMAL } from './human';

usePace(true); const env = process.env, classes = (env.CLS ?? 'guardian,arcanist').split(',') as ClassId[], party = env.PARTY?.split(',') as ClassId[] | undefined;
for (const seed of (env.SEEDS ?? '1').split(',').map(Number)) for (const cls of classes) {
  let boons = 0, was = -1; const kinds: string[] = [], r = climb({ seed: seed * 101, party: party ?? [cls], home: env.HOME ? Number(env.HOME) : undefined, gear: Number(env.BOOST ?? 1.5), maxMin: Number(env.MAX ?? 25), bot: env.EXPERT ? {} : NORMAL, watch: (w, ev) => { for (const e of ev) if (e.type === 'dialog' && e.dialog.kind === 'boon') boons++; const m = w.mem.climb; if (m.phase === 'fight' && m.at !== was) { was = m.at; kinds.push(m.at % 6 === 5 ? 'Amboss' : m.task); } } });
  const human = r.minutes * EXTRA.slow + (boons * EXTRA.boon) / (party?.length ?? 1) + EXTRA.run + r.height * EXTRA.room;
  console.log(`${seed} ${(party ? party.join('+') : cls).padEnd(10)} ${r.phase.padEnd(8)} ${r.height} Glieder, Bot ${r.minutes} min, Mensch ${human.toFixed(1)} min, Stürze ${r.downs}, Züge ${r.held}/${r.pulls} ${r.stuck}\n    ${r.pace.map((s, i) => `${kinds[i]} ${s}s`).join(' · ')}`);
}
