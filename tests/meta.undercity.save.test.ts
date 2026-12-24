/** Spielstände von vor der Unterstadt laden unverändert, und das Gebiet geht auf, sobald die Zitadelle geschafft ist. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), UNDERCITY_READY: true }));
import { repairProfile } from '../src/meta/saving/repair';
import { updateUnlocks } from '../src/meta/run';
import { hero } from './meta.helpers';

/** So sah ein Spielstand vor dieser Etappe aus: ohne Glockenmessing und ohne Zähler der Gänge */
function before() { const { p } = hero({ cls: 'guardian', level: 30 }), raw = JSON.parse(JSON.stringify(p)); delete raw.resources.bellbrass; raw.resources.gold = 321; raw.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; for (const b of ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart', 'fleet_captain']) raw.story.bosses[b] = 'wanderer'; return raw; }
describe('Alte Spielstände', () => {
  it('laden ohne Verlust und ohne Hinweis', () => {
    const raw = before(), { profile, issues } = repairProfile(raw); expect(issues).toEqual([]); expect(profile.resources.bellbrass).toBe(0); expect(profile.resources.gold).toBe(321); expect(profile.characters).toEqual(raw.characters); expect(profile.story.bosses).toEqual(raw.story.bosses);
  });
  it('öffnen die Unterstadt nach dem Nebelmeer', () => { const { profile } = repairProfile(before()); updateUnlocks(profile, 30); expect(profile.story.unlockedRegions).toContain('undercity'); });
});
