/**
 * Spielroboter über viele Startwerte und Klassen: Ein einzelner Lauf sagt nichts, der Roboter ist chaotisch.
 * `WAS=cit_dark,cit_treasure,frei:sanctum KLASSEN=guardian,shade VON=1 BIS=6 [ZU=4] [GENAU=1 (Zeit je Kampf)] npx vite-node tests/karten.viele.ts` · mehrere Aufrufe nebeneinander teilen sich die Startwerte
 */
import './helpers';
import type { ClassId, RegionId } from '../src/contracts/ids';
import { usePace } from '../src/data/pace';
import { MISSIONS, specOf } from './missions.rules';
import { playRun, type RunReport } from './world.bot';

usePace(true); const env = process.env, PARTY: ClassId[] = ['guardian', 'shade', 'arcanist', 'soulcaller'], classes = (env.KLASSEN ?? PARTY.join(',')).split(',') as ClassId[], many = Number(env.ZU ?? 1);
for (const id of env.WAS!.split(',')) for (let seed = Number(env.VON ?? 1); seed <= Number(env.BIS ?? 4); seed++) for (const cls of many > 1 ? [classes[0]!] : classes) {
  const free = id.startsWith('frei:'), m = MISSIONS.find((o) => o.id === id), who = many > 1 ? { party: PARTY.slice(0, many) as never } : { cls, companion: 'c_healer' as const };
  const r: RunReport = playRun({ region: (free ? id.slice(5) : m!.site.region) as RegionId, seed, ...who, level: free ? Number(env.STUFE ?? 30) : m!.level + 3, maxMin: 30, ...(free ? {} : { quest: specOf(m!, seed).quest }) });
  console.log([id, seed, many > 1 ? `zu${many}` : cls, r.phase, r.minutes, `Stürze ${r.downs}`, `Räume ${r.rooms}`, `Gegner ${r.kills}`, r.stuck && `HÄNGT ${r.stuck}`].join('\t')); if (env.GENAU) for (const f of r.fights) console.log(`    ${f.sec} s  ${f.room} (${f.kind})`);
}
