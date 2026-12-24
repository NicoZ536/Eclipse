/** So erscheint Etappe 1: Frostkrone an, Türen und Jagdbrett aus. Und Stände aus der heutigen Fassung kommen gut an. */
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/data/stages', async (load) => ({ ...(await load<object>()), FROST_READY: true, DOORS_READY: false, HUNTS_READY: false, CHAIN_READY: false }));
import '../src/sim/content';
import { EXPEDITION_REGIONS, type BossId } from '../src/contracts/ids';
import { GOALS } from '../src/data/goals';
import { LEGENDARIES } from '../src/data/legendaryIds';
import { HUB_NPCS } from '../src/data/npcs';
import { usePace, withPace } from '../src/data/pace';
import { exchangeable } from '../src/meta/hub';
import { newCharacter, newProfile } from '../src/meta/profile';
import { gateOpen } from '../src/data/story/types';
import { canEnter, updateUnlocks } from '../src/meta/run';
import { repairProfile } from '../src/meta/saving/repair';
import { sourcesOf } from '../src/sim/loot';
import { World } from '../src/sim/World';
import { generateLevel } from '../src/sim/world/generator';
import { judge } from '../src/ui/panels/buildings/travel';
import { bestiary, loreGroups } from '../src/ui/panels/buildings/library';

const HINT = /vereiste(n|r)? Tür|Jagdbrett|Hauptleute|Kettenglied|\bJorid\b/i, STORY: BossId[] = ['hollow_stag', 'fallen_guardian', 'drowned_oracle', 'ash_tyrant', 'eclipse_heart'];
/** Stand der heutigen Fassung: kennt weder Frostkrone noch Wintersilber */
const old = (bosses: BossId[], level = 21) => { const p = newProfile(), c = newCharacter('Alt', 'guardian'); c.level = level; p.characters.push(c); p.activeCharacter = c.id; p.story.unlockedRegions = ['woods', 'valtheris', 'sanctum', 'ashlands', 'citadel']; for (const b of bosses) p.story.bosses[b] = 'wanderer'; const raw = JSON.parse(JSON.stringify(p)); delete raw.resources.wintersilver; return raw; };

describe('Nur Etappe 1', () => {
  it('zeigt die Frostkrone, aber keine Tür und keine Jagd', () => {
    expect(EXPEDITION_REGIONS).toContain('frostcrown');
    for (const n of HUB_NPCS) { for (const t of n.talks) { expect(/doors|^talk_hunt|board|guest/.test(t.id), t.id).toBe(false); expect(HINT.test(JSON.stringify(t)), t.id).toBe(false); } for (const l of n.idle) expect(HINT.test(l.text), l.text).toBe(false); }
    expect(GOALS.filter((g) => HINT.test(`${g.name} ${g.desc}`)).map((g) => g.id)).toEqual([]); const p = newProfile(); expect(bestiary(p, true).filter((b) => HINT.test(`${b.def.name} ${b.tale?.tale ?? ''}`) || /^cap_|^sol_|war_hound/.test(b.def.id)).map((b) => b.def.id)).toEqual([]); expect(loreGroups(p).filter((g) => HINT.test(g.name))).toEqual([]);
  });
  it('kein Gebiet hat eine Tür oder eine Spur, und nichts fällt daraus', () => {
    for (const regionId of EXPEDITION_REGIONS) for (const seed of [3, 11, 27]) { const spec = { regionId, seed, difficulty: 'wanderer' as const, buildings: { smithy: 3, archive: 3, sanctuary: 3, market: 3, training: 3, portal: 3 } }, m = generateLevel(spec); expect(m.interactables.some((i) => i.kind === 'ice_door' || i.kind.startsWith('hunt_'))).toBe(false); expect(m.rooms.some((r) => r.tags.includes('annex'))).toBe(false); const w = new World(spec, m); for (let i = 0; i < 60; i++) w.step(); expect(w.state.run.hunt).toBeUndefined(); expect(w.state.interactables.some((i) => i.kind.startsWith('hunt_'))).toBe(false); expect(sourcesOf(regionId)).not.toContain('doors'); }
    expect(LEGENDARIES.some((l) => l.from === 'doors')).toBe(true); // es gibt sie, nur nicht zu finden
  });
});
describe('Alte Stände', () => {
  it.each([false, true])('wer das Herz besiegt hat, kann nach dem Laden aufbrechen (Kapitel %s)', (chapters) => withPace(chapters, () => {
    const p = repairProfile(old(STORY)).profile; expect(canEnter(p, 'frostcrown', 'wanderer')).toBe(true); expect(p.resources.wintersilver).toBe(0); expect(p.story.unlockedRegions).toEqual(EXPEDITION_REGIONS); expect(exchangeable(p, 'wintersilver')).toBe(true); expect(repairProfile(JSON.parse(JSON.stringify(p))).profile.story).toEqual(p.story);
  }));
  it('wer noch davor steht, sieht den Pass verschlossen', () => { usePace(true); const p = repairProfile(old(STORY.slice(0, 4))).profile; expect(canEnter(p, 'frostcrown', 'wanderer')).toBe(false); expect(exchangeable(p, 'wintersilver')).toBe(false); usePace(false); });
});
it('die Reisekarte schreckt nach Kapitel 5 niemanden ab: mit Level 20 gewagt, mit 13 tödlich', () => { withPace(true, () => { expect(judge(20, 27).text).toBe('gewagt'); expect(judge(13, 27).text).toBe('tödlich'); }); withPace(false, () => { expect(judge(18, 22).text).toBe('gewagt'); expect(judge(17, 22).text).toBe('tödlich'); }); });
it('wer Edda als Gast vor dem Ende besiegt, hört die Gespräche darüber erst nach dem Herz der Eclipse', () => {
  const all = HUB_NPCS.flatMap((n) => n.talks).filter((t) => /_frost$/.test(t.id)), early = new Set(['boss_hollow_stag', 'boss_frost_nurse']); expect(all).toHaveLength(6); for (const t of all) { expect(gateOpen(t, early, early), t.id).toBe(false); expect(gateOpen(t, new Set([...early, 'boss_eclipse_heart']), early), t.id).toBe(true); }
  const p = newProfile(); p.story.bosses.frost_nurse = 'wanderer'; updateUnlocks(p, 30); expect(p.story.unlockedRegions).not.toContain('frostcrown');
});
