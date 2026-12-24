/** Wüste eingeschaltet: Der Weg hängt an elf Kettengliedern und Jorids letztem Gespräch. */
import { describe, expect, it } from 'vitest';
import '../src/sim/content';
import { EXPEDITION_REGIONS } from '../src/contracts/ids';
import { GOALS } from '../src/data/goals';
import { Regions } from '../src/sim/registry';
import { newProfile } from '../src/meta/profile';
import { canEnter, entryHint, updateUnlocks } from '../src/meta/run';
import { recordStory } from '../src/meta/story';
import { bestiary } from '../src/ui/panels/buildings/library';
import { PLACES, TALL, WIDE, marchTo, realmSvg } from '../src/ui/panels/buildings/realm';

describe('Wüste eingeschaltet', () => {
  it('öffnet sich mit Merkern statt mit einem Boss und nennt die Bedingung in Klartext', () => {
    const p = newProfile(); p.story.bosses.eclipse_heart = p.story.bosses.frost_nurse = 'eclipse'; updateUnlocks(p, 30); expect(canEnter(p, 'lightsands', 'wanderer')).toBe(false); expect(entryHint(p, 'lightsands', 'wanderer')).toMatch(/elf Kettenglieder.*Jorid/);
    recordStory(p, 'links_11'); expect(canEnter(p, 'lightsands', 'wanderer')).toBe(false); recordStory(p, 'talk_jorid_done'); expect(canEnter(p, 'lightsands', 'wanderer')).toBe(true); expect(entryHint(p, 'lightsands', 'wanderer')).toBeNull(); expect(p.story.unlockedRegions).toEqual(['woods', 'frostcrown', 'lightsands'].filter((r) => p.story.unlockedRegions.includes(r as never)));
  });
  it('liegt zwei Level über der Frostkrone, steht auf der Karte und im Archiv', () => {
    expect(EXPEDITION_REGIONS).toContain('lightsands'); expect(Regions.get('lightsands').level - Regions.get('frostcrown').level).toBe(2); expect(PLACES).toContain('lightsands'); expect(marchTo('lightsands')).toEqual(['lightsands']);
    for (const l of [WIDE, TALL]) expect(realmSvg(l, EXPEDITION_REGIONS)).not.toMatch(/NaN|undefined/);
    const p = newProfile(), here = () => bestiary(p, true).filter((b) => b.regions.includes('lightsands')).length; expect(here()).toBe(0); p.story.bosses.eclipse_heart = 'wanderer'; expect(here()).toBe(9); // vor dem Ende der Haupthandlung steht nichts davon da
    expect(GOALS.filter((g) => /^g_(keeper|keeper_dark|marshal|cool|cranks)$/.test(g.id))).toHaveLength(5);
  });
});
