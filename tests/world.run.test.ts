import { BOSSED } from './helpers';
import { describe, expect, it } from 'vitest';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import type { ClassId } from '../src/contracts/ids';
import { playRun } from './world.bot';

/** Ganze Läufe mit Bots: Wegweiser, Tore, Wellen, Boss und Portal greifen ineinander. */
describe('Vollständige Läufe', () => {
  const solo: ClassId[] = ['guardian', 'shade', 'arcanist', 'soulcaller', 'guardian'];
  it.each(BOSSED.map((r, i) => [r, solo[i]!] as const))('%s: allein mit Begleiter, jeden Raum besucht', (region, cls) => {
    const r = playRun({ region, seed: 11, cls, full: true, boost: 1.8 }); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); expect(r.fights.length).toBeGreaterThan(6); expect(r.kills).toBeGreaterThan(20); expect(r.xp).toBeGreaterThan(500); expect(r.minutes).toBeGreaterThan(3); expect(r.minutes).toBeLessThan(region === 'mistsea' ? 25 : 15);
  }, 60000);
  it('zu zweit bis zum Portal', () => { const r = playRun({ region: 'valtheris', seed: 12, cls: 'guardian', cls2: 'arcanist', boost: 1.8 }); expect(r.stuck).toBe(''); expect(r.phase).toBe('victory'); }, 60000);
});
