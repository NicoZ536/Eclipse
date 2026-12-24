/** Ausreißer unter den Einzelstücken im echten Kampf. Alles messen: siehe docs/BEUTE.md, Abschnitt „Im Kampf gemessen“. */
import { UNDERCITY_READY } from '../src/data/stages';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { ClassId } from '../src/contracts/ids';
import { usePace } from '../src/data/pace';
import { KITS, bossTrial } from './loot.trial.bench';

beforeAll(() => usePace(true)); afterAll(() => usePace());
/** Zuwachs an Schaden je Sekunde gegen beide Bosse in Prozent */
const gain = (id: string, cls: ClassId, seeds = 14) => { const kit = KITS.find((k) => k.id === id)!, sum = (bare: boolean) => { let s = 0; for (let n = 1; n <= seeds; n++) for (const b of kit.bosses) s += bossTrial(kit, cls, b, n, bare).dps; return s; }; return (sum(false) / sum(true) - 1) * 100; };
it('misst jedes Einzelstück und jedes Set', () => { expect(new Set(KITS.map((k) => k.id)).size).toBe(110); });
it.each([['lg_needle_thread', 'shade'], ['lg_judges_hood', 'guardian']] as [string, ClassId][])('%s hilft gegen Bosse, ohne alles andere überflüssig zu machen', (id, cls) => { const g = gain(id, cls); expect(g).toBeGreaterThan(5); /* gemessen +21, je nach Werdegang des Helden bis +28 */ expect(g).toBeLessThan(30); }, 60_000);
