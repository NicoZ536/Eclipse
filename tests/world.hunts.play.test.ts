/** Ganze Jagden vom Start bis zum Kettenglied, vom Laufbot gespielt: jeder Zettel allein mit Begleiter, die Kämpfe auch zu zweit und zu viert. */
import { describe, expect, it } from 'vitest';
import { CAPTAIN_IDS, type ClassId, type HuntPick } from '../src/contracts/ids';
import { World } from '../src/sim/World';
import { hero } from './ai.bot';
import { missionOf } from './hunts.kit';
import { spec } from './helpers';
import { specOf } from './missions.rules';
import { playRun } from './world.bot';

/** Wer hier steht, hat fünf Kapitel, Frostkrone und Türen gespielt. Gemessen (e2e/jagdkurve.mjs) trägt so ein Held das Vier- bis Achtfache der Rüstung dieser gebauten Helden und trifft öfter kritisch; das gleicht der Zuschlag auf Leben und Kraft aus. Erspielte Helden gewinnen 47 von 48 Jagden (docs/befunde/kapitel-jagdbrett.md) */ const EARNED = 1.9;
const PARTY: ClassId[] = ['guardian', 'arcanist', 'shade', 'soulcaller'], PICKS: HuntPick[] = [...CAPTAIN_IDS, 'last_camp'];
function play(id: HuntPick, n: number, k: number) {
  const m = missionOf(id), s = specOf(m, 500 + k), probe = new World(spec(m.site.region)), l = n === 1 ? [PARTY[k % 4]!] : PARTY.slice(0, n), r = playRun({ region: m.site.region, seed: s.seed, setups: l.map((c) => hero(probe, c, 27, EARNED).setup!) as never, companion: l[0] === 'guardian' ? 'c_healer' : 'c_guardian', maxMin: 14, quest: s.quest });
  process.stdout.write(`${id} zu ${n}: ${r.phase} ${r.minutes} min, Stürze ${r.downs}\n`); return r;
}
describe('Ganze Jagd', () => {
  it.each(PICKS.map((id, k) => [id, k] as const))('%s: allein mit Begleiter gewonnen, das Glied ist geholt', (id, k) => { const r = play(id, 1, k); expect(r.phase, r.stuck).toBe('victory'); expect(r.w.state.run).toMatchObject({ hunted: true }); expect(r.w.state.run.bossDown).toBeFalsy(); }, 240_000);
  it.each([['cap_shield', 2], ['cap_drummer', 4], ['cap_twins', 3], ['last_camp', 4]] as const)('%s zu %i', (id, n) => { expect(play(id, n, 7).phase).toBe('victory'); }, 240_000);
});
