/** Seife, Leuchtfeuer, Karawanserei, Spiegelsaal: mit jeder Klasse bis zum Portal, und der Höhepunkt kommt. */
import { describe, expect, it } from 'vitest';
import './helpers';
import type { SimEvent } from '../src/contracts/sim';
import { CLASS_IDS } from '../src/contracts/ids';
import { usePace } from '../src/data/pace';
import { questOf } from '../src/sim/world/quests';
import { MISSIONS, specOf } from './missions.rules';
import { playWon } from './world.bot';

usePace(true);
const SIGN: Record<string, RegExp> = { valtheris_soap: /Der Hof schäumt/, sanctum_seamarks: /Ihr Licht wandert im Kreis/, ash_caravan: /Ein Aschesturm fegt/, cit_mirrors: /Die Spiegel sind wieder klar/ };
describe.each(Object.keys(SIGN))('%s', (id) => {
  it.each(CLASS_IDS)('%s', { timeout: 90_000 }, (cls) => {
    const m = MISSIONS.find((o) => o.id === id)!, seen: string[] = []; const r = playWon({ region: m.site.region, seed: 77, cls, level: m.level + 4, companion: cls === 'guardian' ? 'c_healer' : 'c_guardian', maxMin: 25, quest: specOf(m, 77).quest, watch: (_w, _p, ev) => { for (const e of ev as SimEvent[]) if (e.type === 'toast') seen.push(e.text); } }, () => { seen.length = 0; });
    expect(r.phase, `${r.stuck} ${seen.join(' / ')}`).toBe('victory'); expect(questOf(r.w).complete).toBe(true); expect(seen.some((t) => SIGN[id]!.test(t)), seen.join(' / ')).toBe(true);
  });
});
