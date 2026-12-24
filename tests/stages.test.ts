/** Reihenfolge der Etappen: Die Frostkrone ist die Fortsetzung nach der Zitadelle, danach kommen die Türen. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { HUB_NPCS } from '../src/data/npcs';
import { withPace } from '../src/data/pace';
import { CHAPTERS } from '../src/data/chapters';
import { newProfile } from '../src/meta/profile';
import { canEnter, entryHint, updateUnlocks } from '../src/meta/run';
import { Regions } from '../src/sim/registry';

describe('Fortsetzung nach dem Ende', () => {
  it('die Frostkrone öffnet sich erst mit dem Herz der Eclipse und nennt vorher den Grund', () => {
    const p = newProfile(); for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant'] as const) p.story.bosses[b] = 'wanderer'; updateUnlocks(p, 30); expect(canEnter(p, 'frostcrown', 'wanderer')).toBe(false); expect(entryHint(p, 'frostcrown', 'wanderer')).toContain('Zitadelle');
    p.story.bosses.eclipse_heart = 'wanderer'; expect(updateUnlocks(p, 30).join()).toContain('Frostkrone'); expect(canEnter(p, 'frostcrown', 'wanderer')).toBe(true);
  });
  it('sie liegt in beiden Stellungen knapp über dem Ende der Zitadelle', () => {
    withPace(false, () => expect(Regions.get('frostcrown').level - Regions.get('citadel').level).toBe(1)); withPace(true, () => expect(Regions.get('frostcrown').level - CHAPTERS.citadel!.bossLevel).toBe(1));
  });
  it('Reesa bittet nach dem ersten Morgen darum, die Türen folgen auf Edda', () => {
    const veyra = HUB_NPCS.find((n) => n.id === 'veyra')!, of = (id: string) => veyra.talks.find((t) => t.id === id)!; expect(of('talk_veyra_frostway').needs).toEqual(['boss_eclipse_heart', 'talk_veyra_after_heart']); expect(of('talk_veyra_doors').needs).toContain('boss_frost_nurse');
    const ids = veyra.talks.map((t) => t.id); expect(ids.indexOf('talk_veyra_frostway')).toBeGreaterThan(ids.indexOf('talk_veyra_after_heart'));
  });
});
